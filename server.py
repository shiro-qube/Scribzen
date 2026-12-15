#!/usr/bin/env python3
"""
Scribzen Server (Zero-dependency Python Standard Library)
Hardened for single-instance safety (OS mutex + lockfile), writable data dir
fallback, multi-tab lifecycle, clean shutdown, bulk SQL serialization,
archived Done pagination, and history rotation.
"""

import ctypes
from datetime import datetime, timedelta, timezone
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import locale
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
from urllib.parse import parse_qs, quote, urlparse
from urllib.request import ProxyHandler, build_opener
import webbrowser

if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

if getattr(sys, "frozen", False):
    RESOURCE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(sys.executable)))
    APP_DIR = os.path.dirname(os.path.abspath(sys.executable))
else:
    RESOURCE_DIR = os.path.dirname(os.path.abspath(__file__))
    APP_DIR = RESOURCE_DIR

STATIC_DIR = os.path.join(RESOURCE_DIR, "static")


def show_error_dialog(title: str, message: str) -> None:
    """--noconsole 環境でも致命的エラーをユーザーへ通知する"""
    try:
        sys.stderr.write(f"[{title}] {message}\n")
        sys.stderr.flush()
    except Exception:
        pass

    if sys.platform == "win32":
        try:
            MB_OK = 0x00000000
            MB_ICONERROR = 0x00000010
            MB_TOPMOST = 0x00040000
            ctypes.windll.user32.MessageBoxW(
                0, str(message), str(title), MB_OK | MB_ICONERROR | MB_TOPMOST
            )
        except Exception:
            pass


def _is_dir_writable(target_dir: str) -> bool:
    try:
        os.makedirs(target_dir, exist_ok=True)
        probe_path = os.path.join(
            target_dir, f".write_probe_{os.getpid()}_{threading.get_ident()}.tmp"
        )
        with open(probe_path, "w", encoding="utf-8") as f:
            f.write("ok")
        os.remove(probe_path)
        return True
    except Exception:
        return False


def resolve_data_dir() -> str:
    """
    原則として実行ファイルと同階層の ./data を使用するが、
    Program Files 配下や ZIP 未展開の一時フォルダ等で書き込み権限がない場合は
    ユーザーローカル領域 (%LOCALAPPDATA%\Scribzen\data) へ自動フォールバックする。
    """
    portable_dir = os.path.join(APP_DIR, "data")
    if _is_dir_writable(portable_dir):
        return portable_dir

    if sys.platform == "win32":
        local_app_data = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
        fallback_dir = os.path.join(local_app_data, "Scribzen", "data")
    else:
        xdg_data = os.environ.get("XDG_DATA_HOME") or os.path.join(
            os.path.expanduser("~"), ".local", "share"
        )
        fallback_dir = os.path.join(xdg_data, "Scribzen", "data")

    if _is_dir_writable(fallback_dir):
        return fallback_dir

    raise RuntimeError(
        f"Cannot create writable data directory.\n"
        f"Tried:\n - {portable_dir}\n - {fallback_dir}"
    )


try:
    DATA_DIR = resolve_data_dir()
except Exception as _dir_exc:
    show_error_dialog(
        "Scribzen - Startup Error",
        "データ保存フォルダを作成できませんでした。書き込み権限のあるフォルダへ移動して再実行してください。\n"
        "Failed to initialize a writable data directory. Please move Scribzen to a writable folder.\n\n"
        f"{_dir_exc}",
    )
    sys.exit(1)

BACKUP_DIR = os.path.join(DATA_DIR, "backups")
DB_PATH = os.path.join(DATA_DIR, "kanban.db")
LOCK_PATH = os.path.join(DATA_DIR, "server.lock")

VALID_STATUSES = [
    "On hold",
    "Backlog",
    "Todo",
    "In progress",
    "In review",
    "Done",
]
VALID_PRIORITIES = ["P0", "P1", "P2", "P3"]
PRIORITY_RANK = {"P0": 0, "P1": 1, "P2": 2, "P3": 3}

# バックアップ・履歴ローテーション・初期ロード制限設定
MAX_AUTO_BACKUPS = 5
DEBOUNCE_BACKUP_SECONDS = 600     # 10分
PERIODIC_BACKUP_SECONDS = 1800    # 30分
STARTUP_BACKUP_MIN_AGE = 86400    # 24時間以上バックアップがない場合のみ起動時作成
MAX_HISTORY_ROWS = 300000         # 履歴テーブルの最大保持件数
INITIAL_DONE_FETCH_LIMIT = 100    # 起動時に一括取得する完了済みタスクの上限

# マルチタブ対応ウィンドウ終了検知・自動シャットダウン設定
RELOAD_GRACE_SECONDS = 8.0        # 高負荷時のリロード再接続を待つ十分な猶予
HEARTBEAT_TIMEOUT_SECONDS = 120.0  # ブラウザ省電力スロットリングで誤終了しない猶予
INITIAL_CONNECT_TIMEOUT = 45.0

db_lock = threading.RLock()
dirty_flag = False
last_mutation_time = 0.0
last_backup_time = 0.0

lifecycle_lock = threading.Lock()
server_start_time = time.time()
ever_connected = False
active_clients: dict[str, float] = {}
shutdown_deadline = None
is_shutting_down = False


class SingleInstanceThreadingHTTPServer(ThreadingHTTPServer):
    # Windows等で別プロセスが同一ポートに二重バインドするのを防ぐため False に設定
    allow_reuse_address = False
    daemon_threads = True


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def detect_os_language() -> str:
    if sys.platform == "win32":
        try:
            lang_id = ctypes.windll.kernel32.GetUserDefaultUILanguage()
            if (lang_id & 0x3FF) == 0x11:
                return "ja"
            return "en"
        except Exception:
            pass

    try:
        loc = locale.getlocale()[0] or os.environ.get("LANG", "")
        if loc and loc.lower().startswith("ja"):
            return "ja"
    except Exception:
        pass

    return "en"


# ==========================================================================
# Single-Instance Process Guard (OS Mutex + Lock File)
# ==========================================================================

class SingleInstanceMutex:
    """Windows 名前付きミューテックスにより、ダブルクリック連打時の多重起動レースを防止する"""

    def __init__(self, data_dir: str):
        self.handle = None
        self.already_exists = False
        if sys.platform != "win32":
            return

        try:
            dir_hash = hashlib.sha256(
                os.path.abspath(data_dir).lower().encode("utf-8")
            ).hexdigest()[:16]
            mutex_name = f"Local\\Scribzen_Instance_{dir_hash}"

            kernel32 = ctypes.windll.kernel32
            kernel32.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_bool, ctypes.c_wchar_p]
            kernel32.CreateMutexW.restype = ctypes.c_void_p
            kernel32.GetLastError.argtypes = []
            kernel32.GetLastError.restype = ctypes.c_ulong

            ERROR_ALREADY_EXISTS = 183
            handle = kernel32.CreateMutexW(None, False, mutex_name)
            last_err = kernel32.GetLastError()
            if handle:
                self.handle = handle
                if last_err == ERROR_ALREADY_EXISTS:
                    self.already_exists = True
        except Exception:
            pass

    def release(self) -> None:
        if sys.platform == "win32" and self.handle:
            try:
                ctypes.windll.kernel32.CloseHandle(self.handle)
            except Exception:
                pass
            self.handle = None


def is_pid_running(pid: int) -> bool:
    if not isinstance(pid, int) or pid <= 0:
        return False
    if sys.platform == "win32":
        try:
            PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
            STILL_ACTIVE = 259
            kernel32 = ctypes.windll.kernel32
            handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
            if not handle:
                return False
            try:
                exit_code = ctypes.c_ulong()
                if kernel32.GetExitCodeProcess(handle, ctypes.byref(exit_code)):
                    return exit_code.value == STILL_ACTIVE
                return False
            finally:
                kernel32.CloseHandle(handle)
        except Exception:
            return False
    else:
        try:
            os.kill(pid, 0)
            return True
        except ProcessLookupError:
            return False
        except PermissionError:
            return True
        except Exception:
            return False


def check_existing_instance() -> int | None:
    """既に稼働中のサーバーがあればそのポート番号を返す。なければ None。"""
    if not os.path.isfile(LOCK_PATH):
        return None
    try:
        with open(LOCK_PATH, "r", encoding="utf-8") as f:
            info = json.load(f)
        pid = int(info.get("pid", 0))
        port = int(info.get("port", 0))
        if pid == os.getpid():
            return None
        if pid > 0 and port > 0 and is_pid_running(pid):
            health_url = f"http://127.0.0.1:{port}/api/health"
            opener = build_opener(ProxyHandler({}))
            with opener.open(health_url, timeout=1.2) as resp:
                if resp.status == 200:
                    return port
    except Exception:
        pass
    return None


def wait_for_existing_instance(timeout_seconds: float = 10.0) -> int | None:
    """先行プロセスが起動処理中の場合、server.lock とヘルスチェック応答を待機する"""
    deadline = time.time() + timeout_seconds
    while time.time() < deadline:
        port = check_existing_instance()
        if port is not None:
            return port
        time.sleep(0.25)
    return None


def write_instance_lock(port: int) -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp_path = f"{LOCK_PATH}.{os.getpid()}.tmp"
    payload = {
        "pid": os.getpid(),
        "port": port,
        "started_at": utc_now_iso(),
    }
    try:
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(payload, f)
        os.replace(tmp_path, LOCK_PATH)
    except Exception:
        try:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
        except OSError:
            pass


def remove_instance_lock() -> None:
    try:
        if not os.path.isfile(LOCK_PATH):
            return
        with open(LOCK_PATH, "r", encoding="utf-8") as f:
            info = json.load(f)
        if int(info.get("pid", 0)) == os.getpid():
            os.remove(LOCK_PATH)
    except Exception:
        pass


# ==========================================================================
# Database Connections, Read-Only Verification & Maintenance
# ==========================================================================

def get_db_connection(db_file: str = None) -> sqlite3.Connection:
    conn = sqlite3.connect(db_file or DB_PATH, timeout=15.0, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = FULL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 10000;")
    return conn


def get_readonly_db_connection(db_file: str) -> sqlite3.Connection:
    """バックアップ検証専用：WALやSHMサイドカーを生成しない完全読み取り専用接続"""
    abs_path = os.path.abspath(db_file).replace("\\", "/")
    encoded = quote(abs_path, safe="/:")
    uri = f"file:///{encoded.lstrip('/')}?mode=ro"
    conn = sqlite3.connect(uri, uri=True, timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn


def cleanup_backup_sidecars() -> None:
    if not os.path.isdir(BACKUP_DIR):
        return
    for fname in os.listdir(BACKUP_DIR):
        if fname.endswith("-wal") or fname.endswith("-shm"):
            try:
                os.remove(os.path.join(BACKUP_DIR, fname))
            except OSError:
                pass


def create_sqlite_backup(prefix: str = "auto") -> str:
    global last_backup_time
    os.makedirs(BACKUP_DIR, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"{prefix}_{ts}.db"
    dest_path = os.path.join(BACKUP_DIR, filename)
    counter = 1
    while os.path.exists(dest_path):
        filename = f"{prefix}_{ts}_{counter}.db"
        dest_path = os.path.join(BACKUP_DIR, filename)
        counter += 1

    with db_lock:
        src_conn = get_db_connection(DB_PATH)
        try:
            src_conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            dst_conn = sqlite3.connect(dest_path)
            try:
                src_conn.backup(dst_conn)
                # バックアップ単体ファイルとして自己完結させ、RO検証時にWAL/SHMが生成されないようDELETEモードへ変換
                dst_conn.execute("PRAGMA journal_mode = DELETE;")
                dst_conn.commit()
            finally:
                dst_conn.close()
        finally:
            src_conn.close()

        last_backup_time = time.time()
        prune_old_backups()
        cleanup_backup_sidecars()

    return filename


def prune_old_backups() -> None:
    if not os.path.isdir(BACKUP_DIR):
        return
    auto_files = sorted(
        [
            f
            for f in os.listdir(BACKUP_DIR)
            if f.endswith(".db") and (f.startswith("auto_") or f.startswith("startup_"))
        ]
    )
    if len(auto_files) > MAX_AUTO_BACKUPS:
        for old_file in auto_files[: len(auto_files) - MAX_AUTO_BACKUPS]:
            try:
                os.remove(os.path.join(BACKUP_DIR, old_file))
            except OSError:
                pass


def should_create_startup_backup() -> bool:
    if not os.path.isdir(BACKUP_DIR):
        return True
    existing = [f for f in os.listdir(BACKUP_DIR) if f.endswith(".db")]
    if not existing:
        return True
    newest_mtime = max(
        os.path.getmtime(os.path.join(BACKUP_DIR, f)) for f in existing
    )
    return (time.time() - newest_mtime) >= STARTUP_BACKUP_MIN_AGE


def trim_old_history(conn: sqlite3.Connection, max_rows: int = MAX_HISTORY_ROWS) -> int:
    """履歴テーブルが上限件数を超えた場合、古いレコードを削除してDB肥大化を防止する"""
    total_row = conn.execute("SELECT COUNT(*) AS cnt FROM task_history;").fetchone()
    total = int(total_row["cnt"]) if total_row else 0
    if total <= max_rows:
        return 0

    cutoff_row = conn.execute(
        "SELECT id FROM task_history ORDER BY id DESC LIMIT 1 OFFSET ?;",
        (max_rows,),
    ).fetchone()
    if not cutoff_row:
        return 0

    cutoff_id = cutoff_row["id"]
    cur = conn.execute("DELETE FROM task_history WHERE id <= ?;", (cutoff_id,))
    return cur.rowcount or 0


def mark_data_dirty() -> None:
    global dirty_flag, last_mutation_time
    dirty_flag = True
    last_mutation_time = time.time()


# ==========================================================================
# Multi-Tab Client Lifecycle & Clean Shutdown
# ==========================================================================

def prune_stale_clients_locked(now: float) -> None:
    stale_ids = [
        cid
        for cid, last_seen in active_clients.items()
        if (now - last_seen) >= HEARTBEAT_TIMEOUT_SECONDS
    ]
    for cid in stale_ids:
        active_clients.pop(cid, None)


def record_client_activity(client_id: str = None) -> None:
    global ever_connected, shutdown_deadline
    now = time.time()
    with lifecycle_lock:
        ever_connected = True
        prune_stale_clients_locked(now)
        cid = (client_id or "").strip() or "_default"
        active_clients[cid] = now
        shutdown_deadline = None


def handle_client_shutdown(client_id: str = None) -> bool:
    """
    特定タブが閉じられたときの通知処理。
    他のアクティブなタブが残っていればシャットダウンを予約しない。
    全タブが閉じられた場合のみ猶予付きシャットダウンを予約する。
    """
    global shutdown_deadline
    now = time.time()
    with lifecycle_lock:
        cid = (client_id or "").strip()
        if cid:
            active_clients.pop(cid, None)
        else:
            active_clients.clear()

        prune_stale_clients_locked(now)
        if len(active_clients) == 0:
            shutdown_deadline = now + RELOAD_GRACE_SECONDS
            return True
        return False


def trigger_server_shutdown(httpd: ThreadingHTTPServer) -> None:
    global is_shutting_down
    with lifecycle_lock:
        if is_shutting_down:
            return
        is_shutting_down = True

    # serve_forever() ループを別スレッドから安全に停止（進行中リクエストの完了を待機）
    threading.Thread(target=httpd.shutdown, daemon=True).start()


def lifecycle_watchdog(httpd: ThreadingHTTPServer) -> None:
    global shutdown_deadline
    while True:
        time.sleep(0.5)
        now = time.time()
        should_stop = False

        with lifecycle_lock:
            if is_shutting_down:
                return

            prune_stale_clients_locked(now)

            if shutdown_deadline is not None and now >= shutdown_deadline:
                should_stop = True
            elif ever_connected and len(active_clients) == 0 and shutdown_deadline is None:
                shutdown_deadline = now + RELOAD_GRACE_SECONDS
            elif not ever_connected and (now - server_start_time >= INITIAL_CONNECT_TIMEOUT):
                should_stop = True

        if should_stop:
            trigger_server_shutdown(httpd)
            return


def backup_worker() -> None:
    global dirty_flag
    while True:
        time.sleep(15)
        with lifecycle_lock:
            if is_shutting_down:
                return
        try:
            now = time.time()
            should_backup = False
            if dirty_flag and (now - last_mutation_time >= DEBOUNCE_BACKUP_SECONDS):
                should_backup = True
            elif dirty_flag and (now - last_backup_time >= PERIODIC_BACKUP_SECONDS):
                should_backup = True

            if should_backup:
                with db_lock:
                    if dirty_flag:
                        conn = get_db_connection(DB_PATH)
                        try:
                            conn.execute("BEGIN IMMEDIATE;")
                            trim_old_history(conn, MAX_HISTORY_ROWS)
                            conn.execute("COMMIT;")
                        except Exception:
                            if conn.in_transaction:
                                conn.execute("ROLLBACK;")
                        finally:
                            conn.close()

                        create_sqlite_backup(prefix="auto")
                        dirty_flag = False
        except Exception as exc:
            print(f"[Backup Warning] {exc}", file=sys.stderr)


# ==========================================================================
# DB Initialization & Recovery
# ==========================================================================

def verify_or_recover_db() -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(BACKUP_DIR, exist_ok=True)
    cleanup_backup_sidecars()

    if not os.path.exists(DB_PATH):
        return

    try:
        conn = get_db_connection(DB_PATH)
        row = conn.execute("PRAGMA integrity_check;").fetchone()
        conn.close()
        if row and row[0] == "ok":
            return
    except Exception as exc:
        print(f"[DB Open Error] {exc}", file=sys.stderr)

    backups = sorted(
        [f for f in os.listdir(BACKUP_DIR) if f.endswith(".db")],
        reverse=True,
    )
    for b_file in backups:
        b_path = os.path.join(BACKUP_DIR, b_file)
        try:
            test_conn = get_readonly_db_connection(b_path)
            res = test_conn.execute("PRAGMA integrity_check;").fetchone()
            test_conn.close()
            if res and res[0] == "ok":
                corrupt_save = f"{DB_PATH}.corrupt_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
                shutil.move(DB_PATH, corrupt_save)
                for ext in ("-wal", "-shm"):
                    if os.path.exists(DB_PATH + ext):
                        os.remove(DB_PATH + ext)
                shutil.copy2(b_path, DB_PATH)
                return
        except Exception:
            continue


def init_db() -> None:
    verify_or_recover_db()
    with db_lock:
        conn = get_db_connection(DB_PATH)
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS tags (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    color TEXT NOT NULL DEFAULT '#3b82f6',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    memo TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'Backlog',
                    priority TEXT NOT NULL DEFAULT 'P2',
                    position REAL NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS task_tags (
                    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
                    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                    PRIMARY KEY (task_id, tag_id)
                );

                CREATE TABLE IF NOT EXISTS task_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
                    task_title_snapshot TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    old_value TEXT,
                    new_value TEXT,
                    detail TEXT,
                    created_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_tasks_status_pos ON tasks(status, position);
                CREATE INDEX IF NOT EXISTS idx_tasks_done_updated ON tasks(status, updated_at DESC, id DESC);
                CREATE INDEX IF NOT EXISTS idx_history_task_id ON task_history(task_id, id ASC);
                CREATE INDEX IF NOT EXISTS idx_history_created ON task_history(id DESC);
                """
            )

            conn.execute("BEGIN IMMEDIATE;")
            lang_row = conn.execute(
                "SELECT value FROM settings WHERE key = 'language';"
            ).fetchone()
            if not lang_row:
                detected_lang = detect_os_language()
                conn.execute(
                    "INSERT INTO settings (key, value) VALUES ('language', ?);",
                    (detected_lang,),
                )

            trim_old_history(conn, MAX_HISTORY_ROWS)
            conn.execute("COMMIT;")
        except Exception:
            if conn.in_transaction:
                conn.execute("ROLLBACK;")
            raise
        finally:
            conn.close()

    if should_create_startup_backup():
        create_sqlite_backup(prefix="startup")


# ==========================================================================
# Bulk Task Serialization & Server-Side Stats (No N+1 Queries)
# ==========================================================================

def serialize_tasks_bulk(conn: sqlite3.Connection, rows: list) -> list:
    if not rows:
        return []

    task_ids = [r["id"] for r in rows]
    tags_by_task: dict[int, list] = {tid: [] for tid in task_ids}

    # SQLiteのパラメータ上限対策として500件ずつチャンクで一括取得
    chunk_size = 500
    for i in range(0, len(task_ids), chunk_size):
        chunk = task_ids[i : i + chunk_size]
        placeholders = ",".join("?" for _ in chunk)
        tag_rows = conn.execute(
            f"""
            SELECT tt.task_id, t.id, t.name, t.color
            FROM tags t
            INNER JOIN task_tags tt ON tt.tag_id = t.id
            WHERE tt.task_id IN ({placeholders})
            ORDER BY t.name COLLATE NOCASE ASC;
            """,
            tuple(chunk),
        ).fetchall()
        for tr in tag_rows:
            tags_by_task[tr["task_id"]].append(
                {
                    "id": tr["id"],
                    "name": tr["name"],
                    "color": tr["color"],
                }
            )

    result = []
    for row in rows:
        tid = row["id"]
        result.append(
            {
                "id": tid,
                "title": row["title"],
                "memo": row["memo"],
                "status": row["status"],
                "priority": row["priority"],
                "position": row["position"],
                "created_at": row["created_at"],
                "updated_at": row["updated_at"],
                "tags": tags_by_task.get(tid, []),
            }
        )
    return result


def serialize_task(conn: sqlite3.Connection, row: sqlite3.Row) -> dict:
    return serialize_tasks_bulk(conn, [row])[0]


def compute_board_stats(conn: sqlite3.Connection) -> dict:
    status_counts = {st: 0 for st in VALID_STATUSES}
    for r in conn.execute("SELECT status, COUNT(*) AS cnt FROM tasks GROUP BY status;").fetchall():
        if r["status"] in status_counts:
            status_counts[r["status"]] = int(r["cnt"])

    total_tasks = sum(status_counts.values())
    done_count = status_counts.get("Done", 0)
    active_count = total_tasks - done_count
    in_progress_count = status_counts.get("In progress", 0) + status_counts.get("In review", 0)

    high_prio_row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM tasks WHERE status != 'Done' AND priority IN ('P0', 'P1');"
    ).fetchone()
    high_priority_open = int(high_prio_row["cnt"]) if high_prio_row else 0

    seven_days_ago_iso = (
        datetime.now(timezone.utc).astimezone() - timedelta(days=7)
    ).isoformat(timespec="seconds")
    recent_done_row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM tasks WHERE status = 'Done' AND updated_at >= ?;",
        (seven_days_ago_iso,),
    ).fetchone()
    recent_done_count = int(recent_done_row["cnt"]) if recent_done_row else 0

    untagged_row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM tasks t WHERE NOT EXISTS (SELECT 1 FROM task_tags tt WHERE tt.task_id = t.id);"
    ).fetchone()
    untagged_count = int(untagged_row["cnt"]) if untagged_row else 0

    tag_counts = {}
    for r in conn.execute("SELECT tag_id, COUNT(*) AS cnt FROM task_tags GROUP BY tag_id;").fetchall():
        tag_counts[str(r["tag_id"])] = int(r["cnt"])

    hist_row = conn.execute("SELECT COUNT(*) AS cnt FROM task_history;").fetchone()
    history_total_count = int(hist_row["cnt"]) if hist_row else 0

    return {
        "status_counts": status_counts,
        "total_tasks": total_tasks,
        "active_count": active_count,
        "done_count": done_count,
        "in_progress_count": in_progress_count,
        "high_priority_open": high_priority_open,
        "recent_done_count": recent_done_count,
        "untagged_count": untagged_count,
        "tag_counts": tag_counts,
        "history_total_count": history_total_count,
        "history_max_rows": MAX_HISTORY_ROWS,
    }


def list_backups() -> list:
    if not os.path.isdir(BACKUP_DIR):
        return []
    result = []
    for fname in sorted(os.listdir(BACKUP_DIR), reverse=True):
        if not fname.endswith(".db"):
            continue
        fpath = os.path.join(BACKUP_DIR, fname)
        try:
            stat = os.stat(fpath)
            result.append(
                {
                    "filename": fname,
                    "size_bytes": stat.st_size,
                    "modified_at": datetime.fromtimestamp(stat.st_mtime)
                    .astimezone()
                    .isoformat(timespec="seconds"),
                }
            )
        except OSError:
            continue
    return result


# ==========================================================================
# HTTP Request Handler
# ==========================================================================

class KanbanRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def send_json(self, data: dict, status_code: int = 200) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)
        self.close_connection = True

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw else {}

    def get_client_id(self, body: dict = None) -> str:
        if body and isinstance(body, dict) and body.get("client_id"):
            return str(body["client_id"])
        header_cid = self.headers.get("X-Client-Id")
        if header_cid:
            return header_cid
        return ""

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self.send_json({"ok": True, "pid": os.getpid()})
            return

        record_client_activity(self.get_client_id())

        try:
            if path == "/api/bootstrap":
                self.handle_bootstrap()
                return
            if path == "/api/stats":
                self.handle_stats()
                return
            if path == "/api/tasks/done":
                self.handle_done_tasks(parsed.query)
                return
            if path == "/api/history":
                self.handle_global_history(parsed.query)
                return
            m_hist = re.match(r"^/api/tasks/(\d+)/history$", path)
            if m_hist:
                self.handle_task_history(int(m_hist.group(1)))
                return
            if path == "/api/export/json":
                self.handle_export_json()
                return
        except ValueError as ve:
            self.send_json({"error": str(ve)}, 400)
            return
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)
            return

        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            data = self.read_json_body()
        except Exception:
            data = {}

        cid = self.get_client_id(data)

        if path == "/api/shutdown":
            scheduled = handle_client_shutdown(cid)
            self.send_json({"ok": True, "shutdown_scheduled": scheduled})
            return

        record_client_activity(cid)

        try:
            if path == "/api/heartbeat":
                self.send_json({"ok": True})
                return

            if path == "/api/tasks":
                self.handle_create_task(data)
            elif path == "/api/tasks/reorder":
                self.handle_reorder_tasks(data)
            elif path == "/api/tasks/sort-priority":
                self.handle_sort_priority(data)
            elif path == "/api/tags":
                self.handle_create_tag(data)
            elif path == "/api/backup/now":
                fname = create_sqlite_backup(prefix="manual")
                self.send_json({"ok": True, "filename": fname, "backups": list_backups()})
            elif path == "/api/backup/restore":
                self.handle_restore_backup(data)
            elif path == "/api/history/prune":
                self.handle_prune_history(data)
            else:
                self.send_json({"error": "Not found"}, 404)
        except ValueError as ve:
            self.send_json({"error": str(ve)}, 400)
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def do_PUT(self):
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            data = self.read_json_body()
            record_client_activity(self.get_client_id(data))

            m_task = re.match(r"^/api/tasks/(\d+)$", path)
            if m_task:
                self.handle_update_task(int(m_task.group(1)), data)
                return

            m_tag = re.match(r"^/api/tags/(\d+)$", path)
            if m_tag:
                self.handle_update_tag(int(m_tag.group(1)), data)
                return

            if path == "/api/settings":
                self.handle_update_settings(data)
                return

            self.send_json({"error": "Not found"}, 404)
        except ValueError as ve:
            self.send_json({"error": str(ve)}, 400)
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def do_DELETE(self):
        record_client_activity(self.get_client_id())
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            m_task = re.match(r"^/api/tasks/(\d+)$", path)
            if m_task:
                self.handle_delete_task(int(m_task.group(1)))
                return

            m_tag = re.match(r"^/api/tags/(\d+)$", path)
            if m_tag:
                self.handle_delete_tag(int(m_tag.group(1)))
                return

            self.send_json({"error": "Not found"}, 404)
        except ValueError as ve:
            self.send_json({"error": str(ve)}, 400)
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def handle_bootstrap(self):
        with db_lock:
            conn = get_db_connection()
            try:
                settings_rows = conn.execute("SELECT key, value FROM settings;").fetchall()
                settings = {r["key"]: r["value"] for r in settings_rows}

                tag_rows = conn.execute(
                    "SELECT id, name, color, created_at FROM tags ORDER BY name COLLATE NOCASE ASC;"
                ).fetchall()
                tags = [dict(r) for r in tag_rows]

                active_rows = conn.execute(
                    "SELECT * FROM tasks WHERE status != 'Done' ORDER BY status ASC, position ASC, id ASC;"
                ).fetchall()
                done_rows = conn.execute(
                    "SELECT * FROM tasks WHERE status = 'Done' ORDER BY updated_at DESC, id DESC LIMIT ?;",
                    (INITIAL_DONE_FETCH_LIMIT,),
                ).fetchall()

                all_loaded_rows = list(active_rows) + list(done_rows)
                tasks = serialize_tasks_bulk(conn, all_loaded_rows)
                stats = compute_board_stats(conn)

                total_done = stats["done_count"]
                loaded_done = len(done_rows)

                self.send_json(
                    {
                        "statuses": VALID_STATUSES,
                        "priorities": VALID_PRIORITIES,
                        "settings": settings,
                        "tags": tags,
                        "tasks": tasks,
                        "stats": stats,
                        "done_pagination": {
                            "loaded_count": loaded_done,
                            "total_done_count": total_done,
                            "has_more": total_done > loaded_done,
                        },
                        "backups": list_backups(),
                        "db_path": DB_PATH,
                    }
                )
            finally:
                conn.close()

    def handle_stats(self):
        with db_lock:
            conn = get_db_connection()
            try:
                self.send_json({"stats": compute_board_stats(conn)})
            finally:
                conn.close()

    def handle_done_tasks(self, query_str: str):
        params = parse_qs(query_str)
        offset = max(0, int(params.get("offset", ["0"])[0]))
        limit = max(1, min(int(params.get("limit", ["50"])[0]), 200))
        q = (params.get("q", [""])[0] or "").strip().lower()
        prio = (params.get("priority", [""])[0] or "").strip()
        tag_filter = (params.get("tag_id", [""])[0] or "").strip()

        where_clauses = ["t.status = 'Done'"]
        sql_params = []

        if prio:
            where_clauses.append("t.priority = ?")
            sql_params.append(prio)

        if tag_filter == "UNTAGGED":
            where_clauses.append(
                "NOT EXISTS (SELECT 1 FROM task_tags tt WHERE tt.task_id = t.id)"
            )
        elif tag_filter and tag_filter != "ALL":
            where_clauses.append(
                "EXISTS (SELECT 1 FROM task_tags tt WHERE tt.task_id = t.id AND tt.tag_id = ?)"
            )
            sql_params.append(int(tag_filter))

        if q:
            like_pat = f"%{q}%"
            where_clauses.append(
                """(
                    LOWER(t.title) LIKE ?
                    OR LOWER(t.memo) LIKE ?
                    OR EXISTS (
                        SELECT 1 FROM task_tags tt
                        INNER JOIN tags tg ON tg.id = tt.tag_id
                        WHERE tt.task_id = t.id AND LOWER(tg.name) LIKE ?
                    )
                )"""
            )
            sql_params.extend([like_pat, like_pat, like_pat])

        where_sql = "WHERE " + " AND ".join(where_clauses)

        with db_lock:
            conn = get_db_connection()
            try:
                total_row = conn.execute(
                    f"SELECT COUNT(*) AS cnt FROM tasks t {where_sql};",
                    tuple(sql_params),
                ).fetchone()
                total = int(total_row["cnt"]) if total_row else 0

                rows = conn.execute(
                    f"""
                    SELECT t.*
                    FROM tasks t
                    {where_sql}
                    ORDER BY t.updated_at DESC, t.id DESC
                    LIMIT ? OFFSET ?;
                    """,
                    tuple(sql_params + [limit, offset]),
                ).fetchall()

                tasks = serialize_tasks_bulk(conn, rows)
                self.send_json(
                    {
                        "tasks": tasks,
                        "total": total,
                        "has_more": (offset + len(tasks)) < total,
                    }
                )
            finally:
                conn.close()

    def handle_create_task(self, data: dict):
        title = (data.get("title") or "").strip()
        if not title:
            raise ValueError("Title is required")

        memo = (data.get("memo") or "").strip()
        status = data.get("status") or "Backlog"
        priority = data.get("priority") or "P2"
        tag_ids = data.get("tag_ids") or []

        if status not in VALID_STATUSES:
            raise ValueError("Invalid status")
        if priority not in VALID_PRIORITIES:
            raise ValueError("Invalid priority")

        now = utc_now_iso()
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                max_pos_row = conn.execute(
                    "SELECT COALESCE(MAX(position), -1) AS max_pos FROM tasks WHERE status = ?;",
                    (status,),
                ).fetchone()
                next_pos = float(max_pos_row["max_pos"]) + 1.0

                cur = conn.execute(
                    """
                    INSERT INTO tasks (title, memo, status, priority, position, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?);
                    """,
                    (title, memo, status, priority, next_pos, now, now),
                )
                task_id = cur.lastrowid

                for tid in set(int(x) for x in tag_ids):
                    conn.execute(
                        "INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?);",
                        (task_id, tid),
                    )

                conn.execute(
                    """
                    INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                    VALUES (?, ?, 'created', NULL, ?, ?, ?);
                    """,
                    (task_id, title, status, f"Priority: {priority}", now),
                )
                conn.execute("COMMIT;")
                mark_data_dirty()

                row = conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)).fetchone()
                task_obj = serialize_task(conn, row)
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "task": task_obj, "stats": stats}, 201)
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_update_task(self, task_id: int, data: dict):
        now = utc_now_iso()

        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                existing = conn.execute(
                    "SELECT * FROM tasks WHERE id = ?;", (task_id,)
                ).fetchone()
                if not existing:
                    if conn.in_transaction:
                        conn.execute("ROLLBACK;")
                    self.send_json({"error": "Task not found"}, 404)
                    return

                new_title = (
                    data["title"].strip() if "title" in data else existing["title"]
                )
                if not new_title:
                    raise ValueError("Title cannot be empty")

                new_memo = data["memo"].strip() if "memo" in data else existing["memo"]
                new_status = data.get("status", existing["status"])
                new_priority = data.get("priority", existing["priority"])

                if new_status not in VALID_STATUSES:
                    raise ValueError("Invalid status")
                if new_priority not in VALID_PRIORITIES:
                    raise ValueError("Invalid priority")

                new_position = existing["position"]
                if new_status != existing["status"]:
                    max_pos_row = conn.execute(
                        "SELECT COALESCE(MAX(position), -1) AS max_pos FROM tasks WHERE status = ?;",
                        (new_status,),
                    ).fetchone()
                    new_position = float(max_pos_row["max_pos"]) + 1.0

                conn.execute(
                    """
                    UPDATE tasks
                    SET title = ?, memo = ?, status = ?, priority = ?, position = ?, updated_at = ?
                    WHERE id = ?;
                    """,
                    (
                        new_title,
                        new_memo,
                        new_status,
                        new_priority,
                        new_position,
                        now,
                        task_id,
                    ),
                )

                if new_status != existing["status"]:
                    conn.execute(
                        """
                        INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                        VALUES (?, ?, 'status_changed', ?, ?, NULL, ?);
                        """,
                        (task_id, new_title, existing["status"], new_status, now),
                    )

                if new_priority != existing["priority"]:
                    conn.execute(
                        """
                        INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                        VALUES (?, ?, 'priority_changed', ?, ?, NULL, ?);
                        """,
                        (task_id, new_title, existing["priority"], new_priority, now),
                    )

                if new_title != existing["title"] or new_memo != existing["memo"]:
                    conn.execute(
                        """
                        INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                        VALUES (?, ?, 'updated', ?, ?, NULL, ?);
                        """,
                        (task_id, new_title, existing["title"], new_title, now),
                    )

                if "tag_ids" in data and data["tag_ids"] is not None:
                    conn.execute("DELETE FROM task_tags WHERE task_id = ?;", (task_id,))
                    for tid in set(int(x) for x in data["tag_ids"]):
                        conn.execute(
                            "INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?);",
                            (task_id, tid),
                        )

                conn.execute("COMMIT;")
                mark_data_dirty()

                row = conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)).fetchone()
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "task": serialize_task(conn, row), "stats": stats})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_delete_task(self, task_id: int):
        now = utc_now_iso()
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                existing = conn.execute(
                    "SELECT * FROM tasks WHERE id = ?;", (task_id,)
                ).fetchone()
                if not existing:
                    if conn.in_transaction:
                        conn.execute("ROLLBACK;")
                    self.send_json({"error": "Task not found"}, 404)
                    return

                conn.execute(
                    """
                    INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                    VALUES (?, ?, 'deleted', ?, NULL, NULL, ?);
                    """,
                    (task_id, existing["title"], existing["status"], now),
                )
                conn.execute("DELETE FROM tasks WHERE id = ?;", (task_id,))
                conn.execute("COMMIT;")
                mark_data_dirty()
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "stats": stats})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_reorder_tasks(self, data: dict):
        task_id = int(data["task_id"])
        target_status = data["target_status"]
        ordered_ids = [int(x) for x in data.get("ordered_task_ids", [])]

        if target_status not in VALID_STATUSES:
            raise ValueError("Invalid target_status")

        now = utc_now_iso()
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                task_row = conn.execute(
                    "SELECT * FROM tasks WHERE id = ?;", (task_id,)
                ).fetchone()
                if not task_row:
                    if conn.in_transaction:
                        conn.execute("ROLLBACK;")
                    self.send_json({"error": "Task not found"}, 404)
                    return

                old_status = task_row["status"]
                if old_status != target_status:
                    conn.execute(
                        "UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?;",
                        (target_status, now, task_id),
                    )
                    conn.execute(
                        """
                        INSERT INTO task_history (task_id, task_title_snapshot, event_type, old_value, new_value, detail, created_at)
                        VALUES (?, ?, 'status_changed', ?, ?, NULL, ?);
                        """,
                        (task_id, task_row["title"], old_status, target_status, now),
                    )

                for idx, tid in enumerate(ordered_ids):
                    conn.execute(
                        "UPDATE tasks SET status = ?, position = ? WHERE id = ?;",
                        (target_status, float(idx), tid),
                    )

                conn.execute("COMMIT;")
                mark_data_dirty()

                row = conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)).fetchone()
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "task": serialize_task(conn, row), "stats": stats})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_sort_priority(self, data: dict):
        target_status = data.get("status")
        statuses_to_sort = (
            [target_status]
            if target_status
            else [st for st in VALID_STATUSES if st != "Done"]
        )

        for st in statuses_to_sort:
            if st not in VALID_STATUSES:
                raise ValueError("Invalid status")

        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                updated_positions = {}
                for st in statuses_to_sort:
                    rows = conn.execute(
                        "SELECT id, priority, position FROM tasks WHERE status = ? ORDER BY position ASC, id ASC;",
                        (st,),
                    ).fetchall()
                    sorted_rows = sorted(
                        rows,
                        key=lambda r: PRIORITY_RANK.get(r["priority"], 99),
                    )
                    for idx, r in enumerate(sorted_rows):
                        new_pos = float(idx)
                        conn.execute(
                            "UPDATE tasks SET position = ? WHERE id = ?;",
                            (new_pos, r["id"]),
                        )
                        updated_positions[str(r["id"])] = new_pos
                conn.execute("COMMIT;")
                mark_data_dirty()
                self.send_json({"ok": True, "positions": updated_positions})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_task_history(self, task_id: int):
        with db_lock:
            conn = get_db_connection()
            try:
                rows = conn.execute(
                    "SELECT * FROM task_history WHERE task_id = ? ORDER BY id ASC;",
                    (task_id,),
                ).fetchall()
                self.send_json({"history": [dict(r) for r in rows]})
            finally:
                conn.close()

    def handle_global_history(self, query_str: str):
        params = parse_qs(query_str)
        limit = max(1, min(int(params.get("limit", ["30"])[0]), 100))
        before_id_raw = params.get("before_id", [None])[0]
        status_only = params.get("status_only", ["0"])[0] in ("1", "true", "True")
        tag_filter = params.get("tag_id", [None])[0]

        where_clauses = []
        sql_params = []

        if before_id_raw is not None and before_id_raw != "":
            where_clauses.append("h.id < ?")
            sql_params.append(int(before_id_raw))

        if status_only:
            where_clauses.append("h.event_type IN ('created', 'status_changed')")

        if tag_filter == "UNTAGGED":
            where_clauses.append(
                "h.task_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM task_tags tt WHERE tt.task_id = h.task_id)"
            )
        elif tag_filter not in (None, "", "ALL"):
            where_clauses.append(
                "EXISTS (SELECT 1 FROM task_tags tt WHERE tt.task_id = h.task_id AND tt.tag_id = ?)"
            )
            sql_params.append(int(tag_filter))

        where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
        sql_params.append(limit + 1)

        with db_lock:
            conn = get_db_connection()
            try:
                rows = conn.execute(
                    f"""
                    SELECT h.*
                    FROM task_history h
                    {where_sql}
                    ORDER BY h.id DESC
                    LIMIT ?;
                    """,
                    tuple(sql_params),
                ).fetchall()
                has_more = len(rows) > limit
                sliced = [dict(r) for r in rows[:limit]]
                next_before_id = sliced[-1]["id"] if (has_more and sliced) else None
                self.send_json(
                    {
                        "history": sliced,
                        "has_more": has_more,
                        "next_before_id": next_before_id,
                    }
                )
            finally:
                conn.close()

    def handle_prune_history(self, data: dict):
        keep_rows = max(100, min(int(data.get("keep_rows", 1000)), MAX_HISTORY_ROWS))
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                deleted = trim_old_history(conn, keep_rows)
                conn.execute("COMMIT;")
                if deleted > 0:
                    mark_data_dirty()
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "deleted_count": deleted, "stats": stats})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_create_tag(self, data: dict):
        name = (data.get("name") or "").strip()
        color = (data.get("color") or "#3b82f6").strip()
        if not name:
            raise ValueError("Tag name is required")
        if not re.match(r"^#[0-9a-fA-F]{6}$", color):
            color = "#3b82f6"

        now = utc_now_iso()
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                cur = conn.execute(
                    "INSERT INTO tags (name, color, created_at) VALUES (?, ?, ?);",
                    (name, color, now),
                )
                tag_id = cur.lastrowid
                conn.execute("COMMIT;")
                mark_data_dirty()
                row = conn.execute("SELECT * FROM tags WHERE id = ?;", (tag_id,)).fetchone()
                self.send_json({"ok": True, "tag": dict(row)}, 201)
            except sqlite3.IntegrityError:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise ValueError("同じ名前のタグが既に存在します / Tag already exists")
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_update_tag(self, tag_id: int, data: dict):
        name = (data.get("name") or "").strip()
        color = (data.get("color") or "").strip()
        if not name:
            raise ValueError("Tag name is required")
        if not re.match(r"^#[0-9a-fA-F]{6}$", color):
            raise ValueError("Invalid hex color")

        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                cur = conn.execute(
                    "UPDATE tags SET name = ?, color = ? WHERE id = ?;",
                    (name, color, tag_id),
                )
                if cur.rowcount == 0:
                    if conn.in_transaction:
                        conn.execute("ROLLBACK;")
                    self.send_json({"error": "Tag not found"}, 404)
                    return
                conn.execute("COMMIT;")
                mark_data_dirty()
                row = conn.execute("SELECT * FROM tags WHERE id = ?;", (tag_id,)).fetchone()
                self.send_json({"ok": True, "tag": dict(row)})
            except sqlite3.IntegrityError:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise ValueError("同じ名前のタグが既に存在します / Tag already exists")
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_delete_tag(self, tag_id: int):
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                conn.execute("DELETE FROM tags WHERE id = ?;", (tag_id,))
                conn.execute("COMMIT;")
                mark_data_dirty()
                stats = compute_board_stats(conn)
                self.send_json({"ok": True, "stats": stats})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_update_settings(self, data: dict):
        with db_lock:
            conn = get_db_connection()
            try:
                conn.execute("BEGIN IMMEDIATE;")
                if "language" in data:
                    lang = data["language"]
                    if lang not in ("ja", "en"):
                        raise ValueError("Unsupported language")
                    conn.execute(
                        "INSERT INTO settings (key, value) VALUES ('language', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;",
                        (lang,),
                    )
                if "theme" in data:
                    theme = data["theme"]
                    if theme not in ("dark", "light"):
                        raise ValueError("Unsupported theme")
                    conn.execute(
                        "INSERT INTO settings (key, value) VALUES ('theme', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;",
                        (theme,),
                    )
                conn.execute("COMMIT;")
                mark_data_dirty()
                self.send_json({"ok": True})
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

    def handle_restore_backup(self, data: dict):
        filename = os.path.basename(data.get("filename") or "")
        backup_path = os.path.join(BACKUP_DIR, filename)
        if not filename or not os.path.isfile(backup_path):
            raise ValueError("Backup file not found")

        # 読み取り専用接続で検証し、backups/ 内に -wal / -shm を生成させない
        test_conn = get_readonly_db_connection(backup_path)
        try:
            res = test_conn.execute("PRAGMA integrity_check;").fetchone()
            if not res or res[0] != "ok":
                raise ValueError("Selected backup failed integrity check")
        finally:
            test_conn.close()

        create_sqlite_backup(prefix="pre_restore")

        with db_lock:
            src = get_readonly_db_connection(backup_path)
            dst = get_db_connection(DB_PATH)
            try:
                src.backup(dst)
                dst.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            finally:
                dst.close()
                src.close()

        self.send_json({"ok": True})

    def handle_export_json(self):
        with db_lock:
            conn = get_db_connection()
            try:
                settings = {
                    r["key"]: r["value"]
                    for r in conn.execute("SELECT key, value FROM settings;").fetchall()
                }
                tags = [
                    dict(r)
                    for r in conn.execute("SELECT * FROM tags ORDER BY id ASC;").fetchall()
                ]
                task_rows = conn.execute("SELECT * FROM tasks ORDER BY id ASC;").fetchall()
                tasks = serialize_tasks_bulk(conn, task_rows)
                history = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT * FROM task_history ORDER BY id ASC;"
                    ).fetchall()
                ]
                payload = {
                    "exported_at": utc_now_iso(),
                    "settings": settings,
                    "tags": tags,
                    "tasks": tasks,
                    "history": history,
                }
                body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
                fname = f"scribzen_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header(
                    "Content-Disposition", f'attachment; filename="{fname}"'
                )
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Connection", "close")
                self.end_headers()
                self.wfile.write(body)
                self.close_connection = True
            finally:
                conn.close()


# ==========================================================================
# Server Startup & Browser Window Launcher
# ==========================================================================

def bind_server_on_free_port(preferred: int = 8765) -> tuple[SingleInstanceThreadingHTTPServer, int]:
    for port in range(preferred, preferred + 50):
        try:
            srv = SingleInstanceThreadingHTTPServer(("127.0.0.1", port), KanbanRequestHandler)
            return srv, port
        except OSError:
            continue
    srv = SingleInstanceThreadingHTTPServer(("127.0.0.1", 0), KanbanRequestHandler)
    return srv, srv.server_address[1]


def open_app_window(url: str) -> None:
    if sys.platform == "win32":
        candidates = [
            os.path.join(
                os.environ.get("ProgramFiles(x86)", ""),
                "Microsoft",
                "Edge",
                "Application",
                "msedge.exe",
            ),
            os.path.join(
                os.environ.get("ProgramFiles", ""),
                "Microsoft",
                "Edge",
                "Application",
                "msedge.exe",
            ),
            os.path.join(
                os.environ.get("ProgramFiles", ""),
                "Google",
                "Chrome",
                "Application",
                "chrome.exe",
            ),
            os.path.join(
                os.environ.get("ProgramFiles(x86)", ""),
                "Google",
                "Chrome",
                "Application",
                "chrome.exe",
            ),
            os.path.join(
                os.environ.get("LocalAppData", ""),
                "Google",
                "Chrome",
                "Application",
                "chrome.exe",
            ),
        ]
        for exe in candidates:
            if exe and os.path.isfile(exe):
                try:
                    subprocess.Popen([exe, f"--app={url}", "--start-maximized"])
                    return
                except Exception:
                    pass
    webbrowser.open(url)


def main():
    global dirty_flag

    mutex = SingleInstanceMutex(DATA_DIR)
    try:
        # 二重起動チェック（OSミューテックス + lockfile ポーリング）
        if mutex.already_exists:
            existing_port = wait_for_existing_instance(timeout_seconds=10.0)
            if existing_port is not None:
                open_app_window(f"http://127.0.0.1:{existing_port}/")
            return

        existing_port = check_existing_instance()
        if existing_port is not None:
            open_app_window(f"http://127.0.0.1:{existing_port}/")
            return

        init_db()

        server, port = bind_server_on_free_port(8765)
        write_instance_lock(port)
        url = f"http://127.0.0.1:{port}/"

        threading.Thread(target=backup_worker, daemon=True).start()
        threading.Thread(target=lifecycle_watchdog, args=(server,), daemon=True).start()
        threading.Timer(0.3, lambda: open_app_window(url)).start()

        try:
            server.serve_forever(poll_interval=0.25)
        except KeyboardInterrupt:
            pass
        finally:
            # 進行中のHTTPハンドラが完了した後に安全に最終バックアップ・クローズを実施
            try:
                with db_lock:
                    if dirty_flag and os.path.exists(DB_PATH):
                        create_sqlite_backup(prefix="auto")
                        dirty_flag = False
            except Exception:
                pass

            try:
                server.server_close()
            except Exception:
                pass

            remove_instance_lock()
    except Exception as exc:
        lang = detect_os_language()
        if lang == "ja":
            show_error_dialog(
                "Scribzen - 起動エラー",
                f"Scribzen の起動中に予期しないエラーが発生しました。\n\n詳細: {exc}",
            )
        else:
            show_error_dialog(
                "Scribzen - Startup Error",
                f"An unexpected error occurred while starting Scribzen.\n\nDetails: {exc}",
            )
        sys.exit(1)
    finally:
        mutex.release()


if __name__ == "__main__":
    main()
