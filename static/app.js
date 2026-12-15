/* ==========================================================================
   Scribzen - Frontend Application
   ========================================================================== */

const STATUS_LIST = [
  "On hold",
  "Backlog",
  "Todo",
  "In progress",
  "In review",
  "Done",
];

const ACTIVE_STATUSES = [
  "On hold",
  "Backlog",
  "Todo",
  "In progress",
  "In review",
];

const STATUS_THEMES_DARK = {
  "On hold": {
    color: "#ef4444",
    bg: "rgba(239, 68, 68, 0.16)",
    border: "rgba(239, 68, 68, 0.45)",
    text: "#fca5a5",
  },
  "Backlog": {
    color: "#64748b",
    bg: "rgba(100, 116, 139, 0.18)",
    border: "rgba(100, 116, 139, 0.45)",
    text: "#cbd5e1",
  },
  "Todo": {
    color: "#3b82f6",
    bg: "rgba(59, 130, 246, 0.16)",
    border: "rgba(59, 130, 246, 0.45)",
    text: "#93c5fd",
  },
  "In progress": {
    color: "#eab308",
    bg: "rgba(234, 179, 8, 0.16)",
    border: "rgba(234, 179, 8, 0.45)",
    text: "#fde047",
  },
  "In review": {
    color: "#a855f7",
    bg: "rgba(168, 85, 247, 0.16)",
    border: "rgba(168, 85, 247, 0.45)",
    text: "#d8b4fe",
  },
  "Done": {
    color: "#10b981",
    bg: "rgba(16, 185, 129, 0.16)",
    border: "rgba(16, 185, 129, 0.45)",
    text: "#6ee7b7",
  },
};

const STATUS_THEMES_LIGHT = {
  "On hold": {
    color: "#dc2626",
    bg: "rgba(220, 38, 38, 0.12)",
    border: "rgba(220, 38, 38, 0.35)",
    text: "#b91c1c",
  },
  "Backlog": {
    color: "#64748b",
    bg: "rgba(100, 116, 139, 0.14)",
    border: "rgba(100, 116, 139, 0.35)",
    text: "#334155",
  },
  "Todo": {
    color: "#2563eb",
    bg: "rgba(37, 99, 235, 0.12)",
    border: "rgba(37, 99, 235, 0.35)",
    text: "#1d4ed8",
  },
  "In progress": {
    color: "#ca8a04",
    bg: "rgba(202, 138, 4, 0.14)",
    border: "rgba(202, 138, 4, 0.38)",
    text: "#a16207",
  },
  "In review": {
    color: "#9333ea",
    bg: "rgba(147, 51, 234, 0.12)",
    border: "rgba(147, 51, 234, 0.35)",
    text: "#7e22ce",
  },
  "Done": {
    color: "#059669",
    bg: "rgba(5, 150, 105, 0.12)",
    border: "rgba(5, 150, 105, 0.35)",
    text: "#047857",
  },
};

function getStatusTheme(status) {
  const map = state.theme === "light" ? STATUS_THEMES_LIGHT : STATUS_THEMES_DARK;
  return map[status] || map["Backlog"];
}

const TAG_SWATCHES = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#a855f7", "#ec4899", "#06b6d4", "#84cc16",
];

const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };
const HISTORY_PAGE_SIZE = 30;
const DONE_INITIAL_LIMIT = 20;
const DONE_PAGE_STEP = 30;
const DONE_FETCH_BATCH = 50;

// タブ固有の識別子を生成（タブ複製時にも別IDとなり、マルチタブ誤終了を防止）
function getTabClientId() {
  try {
    let cid = sessionStorage.getItem("scribzen_client_id");
    if (!cid) {
      cid =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
      sessionStorage.setItem("scribzen_client_id", cid);
    }
    return cid;
  } catch (_) {
    return `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }
}

const CLIENT_ID = getTabClientId();

const I18N = {
  ja: {
    appTitle: "Scribzen",
    navBoard: "ボード",
    navTags: "タグ・状況",
    searchPlaceholder: "検索...",
    allPriorities: "全重要度",
    allTags: "全タグ",
    sortAll: "重要度順",
    sortAllHint: "重要度順に並べ替え",
    sortColHint: "重要度順に並べ替え",
    addTask: "タスク追加",
    settings: "設定",
    globalStatusOverview: "ステータス状況",
    tagManagement: "タグ",
    newTagPlaceholder: "タグ名...",
    createTag: "追加",
    allTasksLabel: "すべて",
    untaggedTasksLabel: "タグなし",
    tagTaskListTitle: "タスク一覧",
    globalHistoryTitle: "移動履歴",
    statusChangesOnly: "移動・作成のみ",
    filterBySelectedTag: "選択タグのみ",
    loadMoreHistory: "さらに読み込む",
    loadingHistory: "読み込み中...",
    newTaskHeading: "新規タスク",
    editTaskHeading: "タスク編集",
    fieldTitle: "タイトル *",
    titlePlaceholder: "タイトルを入力...",
    fieldStatus: "ステータス",
    fieldPriority: "重要度",
    fieldTags: "タグ",
    quickTagPlaceholder: "新規タグ...",
    addTagBtn: "追加",
    fieldMemo: "メモ",
    memoPlaceholder: "メモ...",
    deleteTask: "削除",
    cancel: "キャンセル",
    saveTask: "保存",
    taskHistoryHeading: "移動履歴",
    otherEditsHeading: "編集履歴",
    editTagHeading: "タグ編集",
    tagNameLabel: "タグ名",
    tagColorLabel: "カラー",
    save: "保存",
    settingsHeading: "設定",
    themeSettingTitle: "テーマ / Theme",
    themeDark: "ダークモード",
    themeLight: "ライトモード",
    languageSettingTitle: "言語 / Language",
    backupSettingTitle: "バックアップ",
    backupNowBtn: "スナップショット作成",
    exportJsonBtn: "JSONエクスポート",
    savedBackupsHeading: "バックアップ一覧",
    historyMaintenanceTitle: "履歴データ管理",
    pruneHistoryBtn: "古い履歴を整理 (最新30,000件保持)",
    confirmPruneHistory: "古い履歴を削除し、最新30,000件のみ残しますか？",
    toastHistoryPruned: "{n} 件の古い履歴を整理しました",
    shortcutsTitle: "ショートカット",
    shortcutNew: "新規タスク作成",
    shortcutSave: "保存",
    shortcutClose: "閉じる",
    kpiActiveTasks: "未完了",
    kpiActiveTasksSub: "Done 以外",
    kpiInProgress: "進行中",
    kpiHighPriority: "高重要度 (P0/P1)",
    kpiRecentDone: "直近7日の完了",
    kpiAllTimeDoneSub: "累計: {n} 件",
    overviewSummary: "未完了: {active} / 完了: {done}",
    doneExcludedLegend: "Done: {n} 件",
    confirmDeleteTask: "このタスクを削除しますか？",
    confirmDeleteTag: "このタグを削除しますか？",
    confirmRestore: "このバックアップから復元しますか？",
    toastSaved: "保存しました",
    toastDeleted: "削除しました",
    toastSorted: "並べ替えました",
    toastBackupCreated: "バックアップを作成しました",
    toastRestored: "復元しました",
    noTasksInTag: "タスクなし",
    noHistory: "履歴なし",
    createdAtLabel: "作成",
    updatedAtLabel: "更新",
    restoreBtn: "復元",
    editBtn: "編集",
    createdBadge: "作成",
    showMoreDone: "さらに表示 (+{n}件)",
    loadingMoreDone: "読み込み中...",
    loadMoreTagDone: "完了済みタスクをさらに読み込む (+{n}件)",
  },
  en: {
    appTitle: "Scribzen",
    navBoard: "Board",
    navTags: "Tags & Status",
    searchPlaceholder: "Search...",
    allPriorities: "All Priorities",
    allTags: "All Tags",
    sortAll: "Sort by Priority",
    sortAllHint: "Sort by priority",
    sortColHint: "Sort by priority",
    addTask: "New Task",
    settings: "Settings",
    globalStatusOverview: "Status Overview",
    tagManagement: "Tags",
    newTagPlaceholder: "Tag name...",
    createTag: "Add",
    allTasksLabel: "All",
    untaggedTasksLabel: "Untagged",
    tagTaskListTitle: "Tasks",
    globalHistoryTitle: "Status History",
    statusChangesOnly: "Moves & creations only",
    filterBySelectedTag: "Selected tag only",
    loadMoreHistory: "Load more",
    loadingHistory: "Loading...",
    newTaskHeading: "New Task",
    editTaskHeading: "Edit Task",
    fieldTitle: "Title *",
    titlePlaceholder: "Task title...",
    fieldStatus: "Status",
    fieldPriority: "Priority",
    fieldTags: "Tags",
    quickTagPlaceholder: "New tag...",
    addTagBtn: "Add",
    fieldMemo: "Memo",
    memoPlaceholder: "Memo...",
    deleteTask: "Delete",
    cancel: "Cancel",
    saveTask: "Save",
    taskHistoryHeading: "Status Timeline",
    otherEditsHeading: "Edit History",
    editTagHeading: "Edit Tag",
    tagNameLabel: "Tag Name",
    tagColorLabel: "Color",
    save: "Save",
    settingsHeading: "Settings",
    themeSettingTitle: "Theme",
    themeDark: "Dark Mode",
    themeLight: "Light Mode",
    languageSettingTitle: "Language",
    backupSettingTitle: "Backup",
    backupNowBtn: "Create Snapshot",
    exportJsonBtn: "Export JSON",
    savedBackupsHeading: "Saved Backups",
    historyMaintenanceTitle: "History Maintenance",
    pruneHistoryBtn: "Prune Old History (Keep Latest 30,000)",
    confirmPruneHistory: "Delete older history records and keep only the latest 30,000?",
    toastHistoryPruned: "Pruned {n} old history records",
    shortcutsTitle: "Shortcuts",
    shortcutNew: "New task",
    shortcutSave: "Save",
    shortcutClose: "Close",
    kpiActiveTasks: "Active",
    kpiActiveTasksSub: "Excl. Done",
    kpiInProgress: "In Progress",
    kpiHighPriority: "High Priority (P0/P1)",
    kpiRecentDone: "Done (7d)",
    kpiAllTimeDoneSub: "Total: {n}",
    overviewSummary: "Active: {active} / Done: {done}",
    doneExcludedLegend: "Done: {n}",
    confirmDeleteTask: "Delete this task?",
    confirmDeleteTag: "Delete this tag?",
    confirmRestore: "Restore from this backup?",
    toastSaved: "Saved",
    toastDeleted: "Deleted",
    toastSorted: "Sorted",
    toastBackupCreated: "Backup created",
    toastRestored: "Restored",
    noTasksInTag: "No tasks",
    noHistory: "No history",
    createdAtLabel: "Created",
    updatedAtLabel: "Updated",
    restoreBtn: "Restore",
    editBtn: "Edit",
    createdBadge: "Created",
    showMoreDone: "Show more (+{n})",
    loadingMoreDone: "Loading...",
    loadMoreTagDone: "Load more completed tasks (+{n})",
  },
};

const state = {
  lang: "ja",
  theme: "dark",
  activeView: "board",
  tags: [],
  tasks: [],
  stats: null,
  donePagination: {
    loadedCount: 0,
    totalDoneCount: 0,
    hasMore: false,
  },
  loadingMoreDone: false,
  history: [],
  historyHasMore: false,
  historyNextBeforeId: null,
  historyLoading: false,
  backups: [],
  dbPath: "",
  filters: {
    search: "",
    priority: "",
    tagId: "",
  },
  doneRenderLimit: DONE_INITIAL_LIMIT,
  selectedTagView: "ALL",
  selectedModalTagIds: new Set(),
  draggedTaskId: null,
  suppressShutdownUntil: 0,
};

function t(key) {
  const dict = I18N[state.lang] || I18N.ja;
  return dict[key] || I18N.ja[key] || key;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateOnly(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr.slice(0, 10);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

function formatTimeOnly(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function applyTheme(theme) {
  const normalized = theme === "light" ? "light" : "dark";
  state.theme = normalized;
  document.documentElement.dataset.theme = normalized;
  try {
    localStorage.setItem("scribzen_theme", normalized);
  } catch (_) {}
}

function renderStatusBadge(status) {
  const theme = getStatusTheme(status);
  const styleAttr = `--st-bg:${theme.bg};--st-border:${theme.border};--st-text:${theme.text};--st-dot:${theme.color};`;
  return `
    <span class="status-badge-colored" style="${styleAttr}">
      <span class="status-badge-dot"></span>
      <span>${escapeHtml(status)}</span>
    </span>
  `;
}

let toastTimer = null;
function showToast(msg, type = "info") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.toggle("toast-error", type === "error");
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), type === "error" ? 4000 : 2400);
}

async function apiFetch(url, options = {}) {
  const { silentError, headers: customHeaders, ...restOptions } = options;
  const reqOpts = {
    headers: {
      "Content-Type": "application/json",
      "X-Client-Id": CLIENT_ID,
      ...(customHeaders || {}),
    },
    ...restOptions,
  };

  try {
    let res;
    try {
      res = await fetch(url, reqOpts);
    } catch (_) {
      // 瞬断・ソケットクローズ時は1回リトライ
      await new Promise((r) => setTimeout(r, 150));
      try {
        res = await fetch(url, reqOpts);
      } catch (_) {
        throw new Error(
          state.lang === "ja"
            ? "ローカルサーバーと通信できませんでした。アプリを再起動してください。"
            : "Cannot connect to local server. Please restart Scribzen."
        );
      }
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err) {
    if (!silentError) {
      showToast(err.message, "error");
    }
    throw err;
  }
}

/* ==========================================================================
   Maximize Window on Startup
   ========================================================================== */

function ensureMaximizedWindow() {
  try {
    window.moveTo(0, 0);
    window.resizeTo(screen.availWidth, screen.availHeight);
  } catch (_) {}
}

/* ==========================================================================
   Task Array & Stats Helpers (Incremental Updates + Done Archive Fetch)
   ========================================================================== */

function upsertTaskInState(taskObj) {
  if (!taskObj) return;
  const idx = state.tasks.findIndex((tk) => tk.id === taskObj.id);
  if (idx >= 0) {
    state.tasks[idx] = taskObj;
  } else {
    state.tasks.push(taskObj);
  }
  recomputeDonePagination();
}

function removeTaskFromState(taskId) {
  state.tasks = state.tasks.filter((tk) => tk.id !== taskId);
  recomputeDonePagination();
}

function mergeDoneTasks(newDoneTasks) {
  if (!Array.isArray(newDoneTasks) || newDoneTasks.length === 0) return;
  const existingMap = new Map(state.tasks.map((tk) => [tk.id, tk]));
  for (const tk of newDoneTasks) {
    existingMap.set(tk.id, tk);
  }
  state.tasks = Array.from(existingMap.values());
  recomputeDonePagination();
}

function recomputeDonePagination() {
  const loadedDone = state.tasks.filter((tk) => tk.status === "Done").length;
  const totalDone =
    state.stats && typeof state.stats.done_count === "number"
      ? Math.max(state.stats.done_count, loadedDone)
      : loadedDone;
  state.donePagination = {
    loadedCount: loadedDone,
    totalDoneCount: totalDone,
    hasMore: loadedDone < totalDone,
  };
}

async function refreshStatsOnly() {
  const res = await apiFetch("/api/stats", { silentError: true });
  if (res && res.stats) {
    state.stats = res.stats;
    recomputeDonePagination();
  }
}

async function fetchMoreDoneTasks(filterOpts = {}) {
  if (state.loadingMoreDone) return [];
  state.loadingMoreDone = true;
  try {
    const params = new URLSearchParams();
    params.set("offset", String(filterOpts.offset ?? state.donePagination.loadedCount));
    params.set("limit", String(filterOpts.limit ?? DONE_FETCH_BATCH));
    if (filterOpts.q) params.set("q", filterOpts.q);
    if (filterOpts.priority) params.set("priority", filterOpts.priority);
    if (filterOpts.tagId) params.set("tag_id", filterOpts.tagId);

    const res = await apiFetch(`/api/tasks/done?${params.toString()}`);
    const fetched = res.tasks || [];
    mergeDoneTasks(fetched);
    return fetched;
  } finally {
    state.loadingMoreDone = false;
  }
}

function isBoardFilterActive() {
  return Boolean(
    state.filters.search.trim() ||
      state.filters.priority ||
      state.filters.tagId
  );
}

/* ==========================================================================
   Bootstrap & I18N
   ========================================================================== */

async function loadBootstrap() {
  const data = await apiFetch("/api/bootstrap");
  state.lang = data.settings.language || "ja";
  applyTheme(data.settings.theme || localStorage.getItem("scribzen_theme") || "dark");
  state.tags = data.tags || [];
  state.tasks = data.tasks || [];
  state.stats = data.stats || null;
  state.backups = data.backups || [];
  state.dbPath = data.db_path || "";

  if (data.done_pagination) {
    state.donePagination = {
      loadedCount: data.done_pagination.loaded_count,
      totalDoneCount: data.done_pagination.total_done_count,
      hasMore: Boolean(data.done_pagination.has_more),
    };
  } else {
    recomputeDonePagination();
  }

  applyTranslations();
  populateTagFilterDropdown();
  renderBoard();

  if (state.activeView === "tags") {
    renderOverviewAndTagList();
    await loadGlobalHistory(true);
  }
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  document.title = t("appTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    el.placeholder = t(key);
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    el.title = t(key);
  });
}

function populateTagFilterDropdown() {
  const sel = document.getElementById("filter-tag");
  const prev = sel.value;
  sel.innerHTML = `<option value="">${escapeHtml(t("allTags"))}</option>`;
  state.tags.forEach((tag) => {
    const opt = document.createElement("option");
    opt.value = String(tag.id);
    opt.textContent = tag.name;
    sel.appendChild(opt);
  });
  sel.value = prev;
}

/* ==========================================================================
   Kanban Board Rendering & Drag-and-Drop
   ========================================================================== */

function getFilteredTasks() {
  const q = state.filters.search.trim().toLowerCase();
  const prio = state.filters.priority;
  const tagId = state.filters.tagId;

  return state.tasks.filter((tk) => {
    if (prio && tk.priority !== prio) return false;
    if (tagId && !tk.tags.some((tg) => String(tg.id) === tagId)) return false;
    if (q) {
      const inTitle = tk.title.toLowerCase().includes(q);
      const inMemo = (tk.memo || "").toLowerCase().includes(q);
      const inTags = tk.tags.some((tg) => tg.name.toLowerCase().includes(q));
      if (!inTitle && !inMemo && !inTags) return false;
    }
    return true;
  });
}

function renderBoard() {
  const boardEl = document.getElementById("kanban-board");
  const filtered = getFilteredTasks();
  const filtering = isBoardFilterActive();
  const boardFragment = document.createDocumentFragment();

  STATUS_LIST.forEach((status) => {
    const isDoneCol = status === "Done";
    const colTasks = filtered
      .filter((tk) => tk.status === status)
      .sort((a, b) => {
        if (isDoneCol) {
          const timeA = Date.parse(a.updated_at || a.created_at) || 0;
          const timeB = Date.parse(b.updated_at || b.created_at) || 0;
          return timeB - timeA || b.id - a.id;
        }
        return a.position - b.position || a.id - b.id;
      });

    const visibleTasks = isDoneCol
      ? colTasks.slice(0, state.doneRenderLimit)
      : colTasks;

    // フィルタ未適用時はサーバー上の全Done総数を基準に未表示件数を計算
    const totalDoneInCol =
      isDoneCol && !filtering && state.stats
        ? Math.max(colTasks.length, state.stats.status_counts["Done"] || 0)
        : colTasks.length;
    const hiddenCount = Math.max(0, totalDoneInCol - visibleTasks.length);

    const theme = getStatusTheme(status);
    const colEl = document.createElement("section");
    colEl.className = "kanban-column";
    colEl.dataset.status = status;

    const sortBtnHtml = isDoneCol
      ? ""
      : `<button type="button" class="icon-btn btn-col-sort" title="${escapeHtml(t("sortColHint"))}">⇅</button>`;

    colEl.innerHTML = `
      <div class="column-header">
        <div class="column-title-group">
          <span class="column-accent-bar" style="background: ${theme.color};"></span>
          <span class="column-title">${escapeHtml(status)}</span>
          <span class="column-count">${totalDoneInCol}</span>
        </div>
        <div class="column-actions">
          ${sortBtnHtml}
          <button type="button" class="icon-btn btn-col-add" title="${escapeHtml(t("addTask"))}">＋</button>
        </div>
      </div>
      <div class="column-cards" data-status="${escapeHtml(status)}"></div>
    `;

    const sortBtn = colEl.querySelector(".btn-col-sort");
    if (sortBtn) {
      sortBtn.addEventListener("click", async () => {
        try {
          const res = await apiFetch("/api/tasks/sort-priority", {
            method: "POST",
            body: JSON.stringify({ status }),
          });
          if (res && res.positions) {
            state.tasks.forEach((tk) => {
              const newPos = res.positions[String(tk.id)];
              if (newPos !== undefined) tk.position = newPos;
            });
          }
          renderBoard();
          showToast(t("toastSorted"));
        } catch (_) {}
      });
    }

    colEl.querySelector(".btn-col-add").addEventListener("click", () => {
      openCreateTaskModal(status);
    });

    const cardsContainer = colEl.querySelector(".column-cards");
    const cardsFragment = document.createDocumentFragment();
    visibleTasks.forEach((tk) => {
      cardsFragment.appendChild(createTaskCardElement(tk));
    });

    // Done列の超過分はオンデマンド描画＆サーバー追加フェッチ（DOM・メモリ軽量化）
    if (isDoneCol && hiddenCount > 0) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "column-more-btn";
      moreBtn.textContent = t("showMoreDone").replace("{n}", String(hiddenCount));
      moreBtn.addEventListener("click", async () => {
        const nextLimit = state.doneRenderLimit + DONE_PAGE_STEP;
        // メモリ上のロード済み件数を超える場合のみサーバーからアーカイブ分を取得
        if (nextLimit > colTasks.length && state.donePagination.hasMore) {
          moreBtn.disabled = true;
          moreBtn.textContent = t("loadingMoreDone");
          try {
            await fetchMoreDoneTasks({
              offset: state.donePagination.loadedCount,
              limit: DONE_FETCH_BATCH,
            });
          } catch (_) {
            moreBtn.disabled = false;
            moreBtn.textContent = t("showMoreDone").replace("{n}", String(hiddenCount));
            return;
          }
        }
        state.doneRenderLimit = nextLimit;
        renderBoard();
      });
      cardsFragment.appendChild(moreBtn);
    }

    cardsContainer.appendChild(cardsFragment);
    setupColumnDragAndDrop(colEl, cardsContainer, status);
    boardFragment.appendChild(colEl);
  });

  boardEl.innerHTML = "";
  boardEl.appendChild(boardFragment);
}

function createTaskCardElement(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.taskId = String(task.id);

  const tagsHtml = task.tags
    .map(
      (tg) => `
      <span class="tag-pill" style="border-color: ${escapeHtml(tg.color)}66; background: ${escapeHtml(tg.color)}22;">
        <span class="tag-dot" style="background: ${escapeHtml(tg.color)};"></span>
        ${escapeHtml(tg.name)}
      </span>`
    )
    .join("");

  card.innerHTML = `
    <div class="card-top-row">
      <span class="priority-badge priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
      <span class="card-id">#${task.id}</span>
    </div>
    <div class="card-title">${escapeHtml(task.title)}</div>
    ${task.memo ? `<div class="card-memo-preview">${escapeHtml(task.memo)}</div>` : ""}
    ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ""}
  `;

  card.addEventListener("click", () => {
    openEditTaskModal(task.id);
  });

  card.addEventListener("dragstart", (e) => {
    state.draggedTaskId = task.id;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(task.id));
  });

  card.addEventListener("dragend", () => {
    state.draggedTaskId = null;
    card.classList.remove("dragging");
    document.querySelectorAll(".kanban-column").forEach((c) => c.classList.remove("drag-over"));
    document.querySelectorAll(".drop-placeholder").forEach((p) => p.remove());
  });

  return card;
}

function setupColumnDragAndDrop(colEl, cardsContainer, status) {
  colEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    colEl.classList.add("drag-over");

    const draggingEl = document.querySelector(".task-card.dragging");
    if (!draggingEl) return;

    const afterEl = getDragAfterElement(cardsContainer, e.clientY);
    if (afterEl == null) {
      const moreBtn = cardsContainer.querySelector(".column-more-btn");
      if (moreBtn) {
        cardsContainer.insertBefore(draggingEl, moreBtn);
      } else {
        cardsContainer.appendChild(draggingEl);
      }
    } else {
      cardsContainer.insertBefore(draggingEl, afterEl);
    }
  });

  colEl.addEventListener("dragleave", (e) => {
    if (!colEl.contains(e.relatedTarget)) {
      colEl.classList.remove("drag-over");
    }
  });

  colEl.addEventListener("drop", async (e) => {
    e.preventDefault();
    colEl.classList.remove("drag-over");
    const taskId = state.draggedTaskId || Number(e.dataTransfer.getData("text/plain"));
    if (!taskId) return;

    const orderedIds = Array.from(cardsContainer.querySelectorAll(".task-card")).map((el) =>
      Number(el.dataset.taskId)
    );
    if (!orderedIds.includes(taskId)) {
      orderedIds.push(taskId);
    }

    // Done列で非表示の過去カードがある場合は完了日時降順で末尾に維持
    if (status === "Done") {
      const allDoneIds = state.tasks
        .filter((tk) => tk.status === "Done")
        .sort((a, b) => {
          const timeA = Date.parse(a.updated_at || a.created_at) || 0;
          const timeB = Date.parse(b.updated_at || b.created_at) || 0;
          return timeB - timeA || b.id - a.id;
        })
        .map((tk) => tk.id);
      for (const hidId of allDoneIds) {
        if (!orderedIds.includes(hidId)) {
          orderedIds.push(hidId);
        }
      }
    }

    try {
      const res = await apiFetch("/api/tasks/reorder", {
        method: "POST",
        body: JSON.stringify({
          task_id: taskId,
          target_status: status,
          ordered_task_ids: orderedIds,
        }),
      });

      orderedIds.forEach((id, idx) => {
        const tk = state.tasks.find((item) => item.id === id);
        if (tk) {
          tk.status = status;
          tk.position = idx;
        }
      });
      if (res && res.task) {
        upsertTaskInState(res.task);
      }
      if (res && res.stats) {
        state.stats = res.stats;
        recomputeDonePagination();
      }
      renderBoard();
    } catch (_) {
      // 通信失敗時は楽観的に移動したDOMを元の状態へロールバック
      renderBoard();
    }
  });
}

function getDragAfterElement(container, y) {
  const draggableElements = [
    ...container.querySelectorAll(".task-card:not(.dragging)"),
  ];

  return draggableElements.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY, element: null }
  ).element;
}

/* ==========================================================================
   Task Modal (Create / Edit + 6-Column Kanban Status Movement Timeline)
   ========================================================================== */

function renderModalTagSelector() {
  const box = document.getElementById("task-tag-selector");
  box.innerHTML = "";

  if (state.tags.length === 0) {
    box.innerHTML = `<span class="muted-text">${state.lang === "ja" ? "タグなし" : "No tags"}</span>`;
    return;
  }

  state.tags.forEach((tag) => {
    const selected = state.selectedModalTagIds.has(tag.id);
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `tag-choice-chip ${selected ? "selected" : ""}`;
    chip.innerHTML = `
      <span class="tag-dot" style="background: ${escapeHtml(tag.color)};"></span>
      <span>${escapeHtml(tag.name)}</span>
    `;
    chip.addEventListener("click", () => {
      if (state.selectedModalTagIds.has(tag.id)) {
        state.selectedModalTagIds.delete(tag.id);
      } else {
        state.selectedModalTagIds.add(tag.id);
      }
      renderModalTagSelector();
    });
    box.appendChild(chip);
  });
}

function openCreateTaskModal(defaultStatus = "Backlog") {
  document.getElementById("modal-task-heading").textContent = t("newTaskHeading");
  document.getElementById("task-id").value = "";
  document.getElementById("task-title").value = "";
  document.getElementById("task-status").value = defaultStatus;
  document.getElementById("task-priority").value = "P2";
  document.getElementById("task-memo").value = "";
  document.getElementById("quick-tag-name").value = "";

  state.selectedModalTagIds = new Set();
  if (state.filters.tagId) {
    state.selectedModalTagIds.add(Number(state.filters.tagId));
  }
  renderModalTagSelector();

  document.getElementById("btn-delete-task").classList.add("hidden");
  document.getElementById("task-timestamps").classList.add("hidden");
  document.getElementById("task-history-pane").classList.add("hidden");
  document.querySelector(".task-modal-grid").classList.remove("with-history");

  openModal("modal-task");
  setTimeout(() => {
    document.getElementById("task-title").focus();
  }, 15);
}

async function openEditTaskModal(taskId) {
  const task = state.tasks.find((tk) => tk.id === taskId);
  if (!task) return;

  document.getElementById("modal-task-heading").textContent = `${t("editTaskHeading")} (#${task.id})`;
  document.getElementById("task-id").value = String(task.id);
  document.getElementById("task-title").value = task.title;
  document.getElementById("task-status").value = task.status;
  document.getElementById("task-priority").value = task.priority;
  document.getElementById("task-memo").value = task.memo || "";
  document.getElementById("quick-tag-name").value = "";

  state.selectedModalTagIds = new Set(task.tags.map((tg) => tg.id));
  renderModalTagSelector();

  document.getElementById("btn-delete-task").classList.remove("hidden");
  const tsEl = document.getElementById("task-timestamps");
  tsEl.textContent = `${t("createdAtLabel")}: ${formatDateTime(task.created_at)}  |  ${t("updatedAtLabel")}: ${formatDateTime(task.updated_at)}`;
  tsEl.classList.remove("hidden");

  document.getElementById("task-history-pane").classList.remove("hidden");
  document.querySelector(".task-modal-grid").classList.add("with-history");

  openModal("modal-task");

  try {
    const histData = await apiFetch(`/api/tasks/${task.id}/history`);
    renderTaskKanbanHistory(histData.history || [], task);
  } catch (_) {
    renderTaskKanbanHistory([], task);
  }
}

function renderTaskKanbanHistory(historyItems, task) {
  const container = document.getElementById("task-kanban-history");
  const otherWrap = document.getElementById("task-other-history-wrap");
  const otherList = document.getElementById("task-other-history-list");

  const ordered = [...historyItems].sort((a, b) => a.id - b.id);

  const statusSteps = [];
  const otherEdits = [];

  ordered.forEach((item) => {
    if (item.event_type === "created" || item.event_type === "status_changed") {
      statusSteps.push(item);
    } else {
      otherEdits.push(item);
    }
  });

  if (statusSteps.length === 0 && task) {
    statusSteps.push({
      event_type: "created",
      new_value: task.status,
      created_at: task.created_at,
    });
  }

  const headerHtml = STATUS_LIST.map((st) => {
    const theme = getStatusTheme(st);
    return `
      <div class="tkh-col-head" title="${escapeHtml(st)}">
        <span class="tkh-col-bar" style="background:${theme.color};"></span>
        <span class="tkh-col-label">${escapeHtml(st)}</span>
      </div>
    `;
  }).join("");

  const laneGuidesHtml = STATUS_LIST.map(() => `<div class="tkh-lane-guide"></div>`).join("");

  const rowsHtml = statusSteps
    .map((step) => {
      if (step.event_type === "created") {
        const st = STATUS_LIST.includes(step.new_value) ? step.new_value : "Backlog";
        const idx = STATUS_LIST.indexOf(st);
        const theme = getStatusTheme(st);
        const centerPct = ((idx + 0.5) / 6) * 100;
        let alignTransform = "translate(-50%, -50%)";
        if (idx === 0) alignTransform = "translate(-15%, -50%)";
        if (idx === 5) alignTransform = "translate(-85%, -50%)";

        return `
          <div class="tkh-step-row">
            <div class="tkh-origin-badge" style="left:${centerPct}%; transform:${alignTransform};">
              <span class="tkh-caption-pill">
                <strong style="color:${theme.text};">${escapeHtml(t("createdBadge"))}: ${escapeHtml(st)}</strong>
                <span class="tkh-caption-time"> · ${escapeHtml(formatDateTime(step.created_at))}</span>
              </span>
              <span class="tkh-node-dot" style="background:${theme.color}; color:${theme.color};"></span>
            </div>
          </div>
        `;
      }

      const fromSt = STATUS_LIST.includes(step.old_value) ? step.old_value : "Backlog";
      const toSt = STATUS_LIST.includes(step.new_value) ? step.new_value : "Backlog";
      const fromIdx = STATUS_LIST.indexOf(fromSt);
      const toIdx = STATUS_LIST.indexOf(toSt);

      const fromTheme = getStatusTheme(fromSt);
      const toTheme = getStatusTheme(toSt);

      const fromPct = ((fromIdx + 0.5) / 6) * 100;
      const toPct = ((toIdx + 0.5) / 6) * 100;
      const leftPct = Math.min(fromPct, toPct);
      const widthPct = Math.max(Math.abs(toPct - fromPct), 2);
      const midPct = (fromPct + toPct) / 2;
      const movingRight = toIdx >= fromIdx;

      let labelTransform = "translateX(-50%)";
      if (midPct < 18) labelTransform = "translateX(-15%)";
      else if (midPct > 82) labelTransform = "translateX(-85%)";

      return `
        <div class="tkh-step-row">
          <div class="tkh-move-label" style="left:${midPct}%; transform:${labelTransform}; border-color:${toTheme.border};">
            <span style="color:${fromTheme.text}; font-weight:700;">${escapeHtml(fromSt)}</span>
            <span style="color:var(--text-secondary);">→</span>
            <span style="color:${toTheme.text}; font-weight:700;">${escapeHtml(toSt)}</span>
            <span class="tkh-caption-time">${escapeHtml(formatDateTime(step.created_at))}</span>
          </div>

          <div class="tkh-node-ring" style="position:absolute; top:39.5px; left:${fromPct}%; transform:translate(-50%, -50%); color:${fromTheme.color}; z-index:3;"></div>

          <div class="tkh-arrow-track" style="left:${leftPct}%; width:${widthPct}%; background: linear-gradient(90deg, ${movingRight ? fromTheme.color : toTheme.color}, ${movingRight ? toTheme.color : fromTheme.color});">
            <span class="tkh-arrow-head ${movingRight ? "dir-right" : "dir-left"}" style="color:${toTheme.color};">
              ${movingRight ? "▶" : "◀"}
            </span>
          </div>

          <div class="tkh-node-dot" style="position:absolute; top:39.5px; left:${toPct}%; transform:translate(-50%, -50%); background:${toTheme.color}; color:${toTheme.color}; z-index:3;"></div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="tkh-header">${headerHtml}</div>
    <div class="tkh-body">
      <div class="tkh-lanes-bg">${laneGuidesHtml}</div>
      ${rowsHtml}
    </div>
  `;

  if (otherEdits.length > 0) {
    otherWrap.classList.remove("hidden");
    otherList.innerHTML = otherEdits
      .slice()
      .reverse()
      .map((item) => {
        const desc =
          item.event_type === "priority_changed"
            ? `${state.lang === "ja" ? "重要度" : "Priority"}: ${item.old_value} → ${item.new_value}`
            : state.lang === "ja"
            ? "内容更新"
            : "Edited";
        return `
          <div class="other-history-item">
            <span>${escapeHtml(desc)}</span>
            <span class="tkh-caption-time">${escapeHtml(formatDateTime(item.created_at))}</span>
          </div>
        `;
      })
      .join("");
  } else {
    otherWrap.classList.add("hidden");
    otherList.innerHTML = "";
  }
}

/* ==========================================================================
   View 2: Overview, Tag Management & Paginated History
   ========================================================================== */

function renderOverviewAndTagList() {
  renderOverviewStats();
  renderTagList();
  renderTagTaskList();
}

function renderOverviewStats() {
  // サーバー側SQLで集計済みの正確な全件統計を優先利用（未ロードDoneタスクがあっても正確）
  let counts = {};
  let totalAll = 0;
  let doneCount = 0;
  let activeCount = 0;
  let inProgressCount = 0;
  let highPrioOpen = 0;
  let recentDoneCount = 0;

  if (state.stats) {
    counts = { ...state.stats.status_counts };
    totalAll = state.stats.total_tasks;
    doneCount = state.stats.done_count;
    activeCount = state.stats.active_count;
    inProgressCount = state.stats.in_progress_count;
    highPrioOpen = state.stats.high_priority_open;
    recentDoneCount = state.stats.recent_done_count;
  } else {
    totalAll = state.tasks.length;
    STATUS_LIST.forEach((st) => (counts[st] = 0));
    state.tasks.forEach((tk) => {
      counts[tk.status] = (counts[tk.status] || 0) + 1;
    });
    doneCount = counts["Done"] || 0;
    activeCount = totalAll - doneCount;
    inProgressCount = (counts["In progress"] || 0) + (counts["In review"] || 0);
    highPrioOpen = state.tasks.filter(
      (tk) => tk.status !== "Done" && (tk.priority === "P0" || tk.priority === "P1")
    ).length;

    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    recentDoneCount = state.tasks.filter((tk) => {
      if (tk.status !== "Done") return false;
      const tMs = Date.parse(tk.updated_at || tk.created_at);
      return !Number.isNaN(tMs) && tMs >= sevenDaysAgoMs;
    }).length;
  }

  document.getElementById("overview-summary-text").textContent = t("overviewSummary")
    .replace("{active}", String(activeCount))
    .replace("{done}", String(doneCount));

  const kpiGrid = document.getElementById("kpi-grid");
  kpiGrid.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">${escapeHtml(t("kpiActiveTasks"))}</div>
      <div class="kpi-value">${activeCount}</div>
      <div class="kpi-sub">${escapeHtml(t("kpiActiveTasksSub"))}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${escapeHtml(t("kpiInProgress"))}</div>
      <div class="kpi-value" style="color: #eab308;">${inProgressCount}</div>
      <div class="kpi-sub">${activeCount ? Math.round((inProgressCount / activeCount) * 100) : 0}%</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${escapeHtml(t("kpiHighPriority"))}</div>
      <div class="kpi-value" style="color: #ef4444;">${highPrioOpen}</div>
      <div class="kpi-sub">P0 + P1</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${escapeHtml(t("kpiRecentDone"))}</div>
      <div class="kpi-value" style="color: #10b981;">${recentDoneCount}</div>
      <div class="kpi-sub">${escapeHtml(t("kpiAllTimeDoneSub").replace("{n}", String(doneCount)))}</div>
    </div>
  `;

  const barEl = document.getElementById("global-status-bar");
  const legendEl = document.getElementById("global-status-legend");
  barEl.innerHTML = "";
  legendEl.innerHTML = "";

  ACTIVE_STATUSES.forEach((st) => {
    const c = counts[st] || 0;
    const pct = activeCount > 0 ? (c / activeCount) * 100 : 0;
    const theme = getStatusTheme(st);
    if (pct > 0) {
      const seg = document.createElement("div");
      seg.className = "status-bar-segment";
      seg.style.width = `${pct}%`;
      seg.style.background = theme.color;
      seg.title = `${st}: ${c} (${pct.toFixed(1)}%)`;
      barEl.appendChild(seg);
    }

    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `
      <span class="tag-dot" style="background: ${theme.color};"></span>
      <span>${escapeHtml(st)}: <strong>${c}</strong> (${pct.toFixed(0)}%)</span>
    `;
    legendEl.appendChild(item);
  });

  const donePill = document.createElement("div");
  donePill.className = "legend-done-pill";
  donePill.textContent = t("doneExcludedLegend").replace("{n}", String(doneCount));
  legendEl.appendChild(donePill);
}

function renderTagList() {
  const totalAll = state.stats ? state.stats.total_tasks : state.tasks.length;
  const untaggedCount = state.stats
    ? state.stats.untagged_count
    : state.tasks.filter((tk) => tk.tags.length === 0).length;

  document.getElementById("count-tag-all").textContent = String(totalAll);
  document.getElementById("count-tag-untagged").textContent = String(untaggedCount);

  document.querySelectorAll("[data-tag-select]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tagSelect === String(state.selectedTagView));
  });

  const listEl = document.getElementById("tag-list");
  listEl.innerHTML = "";

  state.tags.forEach((tag) => {
    const count =
      state.stats && state.stats.tag_counts
        ? state.stats.tag_counts[String(tag.id)] || 0
        : state.tasks.filter((tk) => tk.tags.some((tg) => tg.id === tag.id)).length;
    const isActive = String(state.selectedTagView) === String(tag.id);

    const row = document.createElement("div");
    row.className = `tag-list-item ${isActive ? "active" : ""}`;
    row.innerHTML = `
      <span class="tag-dot" style="background: ${escapeHtml(tag.color)};"></span>
      <span class="tag-name">${escapeHtml(tag.name)}</span>
      <span class="tag-count">${count}</span>
      <div class="tag-item-actions">
        <button type="button" class="icon-btn btn-tag-edit" title="${escapeHtml(t("editBtn"))}">✎</button>
        <button type="button" class="icon-btn btn-tag-del" title="${escapeHtml(t("deleteTask"))}">✕</button>
      </div>
    `;

    row.addEventListener("click", (e) => {
      if (e.target.closest(".tag-item-actions")) return;
      state.selectedTagView = tag.id;
      renderTagList();
      renderTagTaskList();
      if (document.getElementById("chk-history-selected-tag").checked) {
        loadGlobalHistory(true);
      }
    });

    row.querySelector(".btn-tag-edit").addEventListener("click", () => {
      document.getElementById("edit-tag-id").value = String(tag.id);
      document.getElementById("edit-tag-name").value = tag.name;
      document.getElementById("edit-tag-color").value = tag.color;
      openModal("modal-edit-tag");
    });

    row.querySelector(".btn-tag-del").addEventListener("click", async () => {
      if (!confirm(t("confirmDeleteTag"))) return;
      try {
        const res = await apiFetch(`/api/tags/${tag.id}`, { method: "DELETE" });
        state.tags = state.tags.filter((tg) => tg.id !== tag.id);
        state.tasks.forEach((tk) => {
          tk.tags = tk.tags.filter((tg) => tg.id !== tag.id);
        });
        if (res && res.stats) {
          state.stats = res.stats;
        }
        if (String(state.selectedTagView) === String(tag.id)) {
          state.selectedTagView = "ALL";
        }
        populateTagFilterDropdown();
        renderOverviewAndTagList();
        showToast(t("toastDeleted"));
      } catch (_) {}
    });

    listEl.appendChild(row);
  });
}

function renderTagTaskList() {
  const badgeEl = document.getElementById("selected-tag-badge");
  const listEl = document.getElementById("tag-task-list");
  let matching = [];
  let expectedTotalCount = null;

  if (state.selectedTagView === "ALL") {
    badgeEl.textContent = t("allTasksLabel");
    badgeEl.style.borderColor = "#64748b";
    badgeEl.style.background = "rgba(100,116,139,0.2)";
    matching = [...state.tasks];
    if (state.stats) expectedTotalCount = state.stats.total_tasks;
  } else if (state.selectedTagView === "UNTAGGED") {
    badgeEl.textContent = t("untaggedTasksLabel");
    badgeEl.style.borderColor = "#64748b";
    badgeEl.style.background = "transparent";
    matching = state.tasks.filter((tk) => tk.tags.length === 0);
    if (state.stats) expectedTotalCount = state.stats.untagged_count;
  } else {
    const tag = state.tags.find((tg) => String(tg.id) === String(state.selectedTagView));
    if (tag) {
      badgeEl.innerHTML = `<span class="tag-dot" style="background:${escapeHtml(tag.color)};"></span> ${escapeHtml(tag.name)}`;
      badgeEl.style.borderColor = tag.color;
      badgeEl.style.background = `${tag.color}22`;
      matching = state.tasks.filter((tk) => tk.tags.some((tg) => tg.id === tag.id));
      if (state.stats && state.stats.tag_counts) {
        expectedTotalCount = state.stats.tag_counts[String(tag.id)] || 0;
      }
    }
  }

  matching.sort(
    (a, b) =>
      STATUS_LIST.indexOf(a.status) - STATUS_LIST.indexOf(b.status) ||
      (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9)
  );

  const displayCount =
    expectedTotalCount !== null ? Math.max(matching.length, expectedTotalCount) : matching.length;
  document.getElementById("selected-tag-task-count").textContent = String(displayCount);

  const unloadedInTag = Math.max(0, displayCount - matching.length);

  if (matching.length === 0 && unloadedInTag === 0) {
    listEl.innerHTML = `<p class="muted-text">${escapeHtml(t("noTasksInTag"))}</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  matching.forEach((tk) => {
    const row = document.createElement("div");
    row.className = "tag-task-row";
    row.innerHTML = `
      <div class="tag-task-row-left">
        <span class="priority-badge priority-${escapeHtml(tk.priority)}">${escapeHtml(tk.priority)}</span>
        ${renderStatusBadge(tk.status)}
        <span class="tag-task-row-title">#${tk.id} ${escapeHtml(tk.title)}</span>
      </div>
      <span class="muted-text">${escapeHtml(formatDateTime(tk.updated_at))}</span>
    `;
    row.addEventListener("click", () => openEditTaskModal(tk.id));
    fragment.appendChild(row);
  });

  if (unloadedInTag > 0 && state.donePagination.hasMore) {
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "column-more-btn";
    moreBtn.textContent = t("loadMoreTagDone").replace("{n}", String(unloadedInTag));
    moreBtn.addEventListener("click", async () => {
      moreBtn.disabled = true;
      moreBtn.textContent = t("loadingMoreDone");
      try {
        await fetchMoreDoneTasks({
          offset: 0,
          limit: 100,
          tagId: String(state.selectedTagView),
        });
        renderTagTaskList();
      } catch (_) {
        moreBtn.disabled = false;
        moreBtn.textContent = t("loadMoreTagDone").replace("{n}", String(unloadedInTag));
      }
    });
    fragment.appendChild(moreBtn);
  }

  listEl.innerHTML = "";
  listEl.appendChild(fragment);
}

async function loadGlobalHistory(reset = true) {
  if (state.historyLoading) return;
  state.historyLoading = true;

  const loadMoreBtn = document.getElementById("btn-load-more-history");
  if (loadMoreBtn) {
    loadMoreBtn.disabled = true;
    loadMoreBtn.textContent = t("loadingHistory");
  }

  try {
    const params = new URLSearchParams();
    params.set("limit", String(HISTORY_PAGE_SIZE));

    const statusOnly = document.getElementById("chk-history-status-only").checked;
    if (statusOnly) params.set("status_only", "1");

    const filterByTag = document.getElementById("chk-history-selected-tag").checked;
    if (filterByTag && state.selectedTagView !== "ALL") {
      params.set("tag_id", String(state.selectedTagView));
    }

    if (!reset && state.historyNextBeforeId) {
      params.set("before_id", String(state.historyNextBeforeId));
    }

    const res = await apiFetch(`/api/history?${params.toString()}`);
    if (reset) {
      state.history = res.history || [];
    } else {
      state.history = [...state.history, ...(res.history || [])];
    }
    state.historyHasMore = Boolean(res.has_more);
    state.historyNextBeforeId = res.next_before_id || null;

    renderGlobalHistory();
  } catch (_) {
    // apiFetch がトースト表示済み
  } finally {
    state.historyLoading = false;
    if (loadMoreBtn) {
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = t("loadMoreHistory");
    }
  }
}

function renderGlobalHistory() {
  const container = document.getElementById("global-history-list");
  const loadMoreWrap = document.getElementById("history-load-more-wrap");

  if (state.historyHasMore) {
    loadMoreWrap.classList.remove("hidden");
  } else {
    loadMoreWrap.classList.add("hidden");
  }

  if (state.history.length === 0) {
    container.innerHTML = `<p class="muted-text">${escapeHtml(t("noHistory"))}</p>`;
    return;
  }

  const groups = new Map();
  state.history.forEach((h) => {
    const dateKey = formatDateOnly(h.created_at) || "Unknown";
    if (!groups.has(dateKey)) groups.set(dateKey, []);
    groups.get(dateKey).push(h);
  });

  const fragment = document.createDocumentFragment();
  groups.forEach((items, dateKey) => {
    const groupEl = document.createElement("div");
    groupEl.className = "gh-date-group";
    groupEl.innerHTML = `<div class="gh-date-header">${escapeHtml(dateKey)}</div>`;

    items.forEach((h) => {
      const itemEl = document.createElement("div");
      itemEl.className = "gh-item";

      let transitionHtml = "";
      if (h.event_type === "status_changed") {
        transitionHtml = `
          <div class="gh-transition">
            ${renderStatusBadge(h.old_value)}
            <span class="gh-arrow">→</span>
            ${renderStatusBadge(h.new_value)}
          </div>
        `;
      } else if (h.event_type === "created") {
        transitionHtml = `
          <div class="gh-transition">
            <span class="gh-event-tag">＋ ${escapeHtml(t("createdBadge"))}</span>
            <span class="gh-arrow">→</span>
            ${renderStatusBadge(h.new_value)}
          </div>
        `;
      } else if (h.event_type === "priority_changed") {
        transitionHtml = `<span class="gh-event-tag">${state.lang === "ja" ? "重要度" : "Priority"}: ${escapeHtml(h.old_value)} → ${escapeHtml(h.new_value)}</span>`;
      } else if (h.event_type === "deleted") {
        transitionHtml = `<span class="gh-event-tag" style="color:#fca5a5;">${state.lang === "ja" ? "削除" : "Deleted"} (${escapeHtml(h.old_value)})</span>`;
      } else {
        transitionHtml = `<span class="gh-event-tag">${state.lang === "ja" ? "更新" : "Edited"}</span>`;
      }

      const taskExists = h.task_id && state.tasks.some((tk) => tk.id === h.task_id);
      const taskLabel = `#${h.task_id || "?"} ${h.task_title_snapshot}`;
      const titleHtml = taskExists
        ? `<button type="button" class="gh-task-link" data-open-task="${h.task_id}">${escapeHtml(taskLabel)}</button>`
        : `<span class="gh-task-deleted">${escapeHtml(taskLabel)}</span>`;

      itemEl.innerHTML = `
        <span class="gh-time">${escapeHtml(formatTimeOnly(h.created_at))}</span>
        ${transitionHtml}
        ${titleHtml}
      `;

      const openBtn = itemEl.querySelector("[data-open-task]");
      if (openBtn) {
        openBtn.addEventListener("click", () => openEditTaskModal(Number(openBtn.dataset.openTask)));
      }

      groupEl.appendChild(itemEl);
    });

    fragment.appendChild(groupEl);
  });

  container.innerHTML = "";
  container.appendChild(fragment);
}

/* ==========================================================================
   Settings & Backup Modal
   ========================================================================== */

function updateSettingsHistoryCounter() {
  const el = document.getElementById("settings-history-count");
  if (!el) return;
  const current = state.stats ? state.stats.history_total_count : 0;
  const maxRows = state.stats ? state.stats.history_max_rows : 300000;
  el.textContent =
    state.lang === "ja"
      ? `現在の記録数: ${current.toLocaleString()} / ${maxRows.toLocaleString()} 件`
      : `Records: ${current.toLocaleString()} / ${maxRows.toLocaleString()}`;
}

function openSettingsModal() {
  document.getElementById("settings-db-path").textContent = state.dbPath;
  document.querySelectorAll('input[name="setting-theme"]').forEach((r) => {
    r.checked = r.value === state.theme;
  });
  document.querySelectorAll('input[name="setting-lang"]').forEach((r) => {
    r.checked = r.value === state.lang;
  });
  updateSettingsHistoryCounter();
  renderBackupList();
  openModal("modal-settings");
}

function renderBackupList() {
  const listEl = document.getElementById("backup-list");
  listEl.innerHTML = "";
  if (state.backups.length === 0) {
    listEl.innerHTML = `<p class="muted-text">No backups</p>`;
    return;
  }

  state.backups.forEach((b) => {
    const kb = Math.max(1, Math.round(b.size_bytes / 1024));
    const item = document.createElement("div");
    item.className = "backup-item";
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(b.filename)}</strong>
        <span class="muted-text">(${kb} KB • ${escapeHtml(formatDateTime(b.modified_at))})</span>
      </div>
      <button type="button" class="btn btn-secondary btn-sm">${escapeHtml(t("restoreBtn"))}</button>
    `;
    item.querySelector("button").addEventListener("click", async () => {
      if (!confirm(t("confirmRestore"))) return;
      try {
        await apiFetch("/api/backup/restore", {
          method: "POST",
          body: JSON.stringify({ filename: b.filename }),
        });
        await loadBootstrap();
        renderBackupList();
        updateSettingsHistoryCounter();
        showToast(t("toastRestored"));
      } catch (_) {}
    });
    listEl.appendChild(item);
  });
}

/* ==========================================================================
   Modal Helpers & Global Event Wiring
   ========================================================================== */

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function isAnyModalOpen() {
  return Array.from(document.querySelectorAll(".modal-backdrop")).some(
    (m) => !m.classList.contains("hidden")
  );
}

function initColorSwatches(containerId, inputId) {
  const container = document.getElementById(containerId);
  const input = document.getElementById(inputId);
  container.innerHTML = "";
  TAG_SWATCHES.forEach((hex) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-btn";
    btn.style.background = hex;
    btn.addEventListener("click", () => {
      input.value = hex;
    });
    container.appendChild(btn);
  });
}

async function createNewTag(name, color) {
  const res = await apiFetch("/api/tags", {
    method: "POST",
    body: JSON.stringify({ name, color }),
  });
  return res.tag;
}

let archiveSearchDebounceTimer = null;
function scheduleArchiveSearchSync() {
  clearTimeout(archiveSearchDebounceTimer);
  if (!state.donePagination.hasMore || !isBoardFilterActive()) return;

  archiveSearchDebounceTimer = setTimeout(async () => {
    try {
      await fetchMoreDoneTasks({
        offset: 0,
        limit: 100,
        q: state.filters.search.trim(),
        priority: state.filters.priority,
        tagId: state.filters.tagId,
      });
      renderBoard();
    } catch (_) {}
  }, 250);
}

function bindEvents() {
  // View Switching
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", async () => {
      const view = tab.dataset.view;
      state.activeView = view;
      document.querySelectorAll(".nav-tab").forEach((tEl) => tEl.classList.toggle("active", tEl === tab));
      document.getElementById("view-board").classList.toggle("active", view === "board");
      document.getElementById("view-tags").classList.toggle("active", view === "tags");
      document.getElementById("board-controls").classList.toggle("hidden", view !== "board");

      if (view === "tags") {
        renderOverviewAndTagList();
        await loadGlobalHistory(true);
      } else {
        state.history = [];
        state.historyHasMore = false;
        state.historyNextBeforeId = null;
        state.doneRenderLimit = DONE_INITIAL_LIMIT;
        renderBoard();
      }
    });
  });

  // Board Filters
  document.getElementById("filter-search").addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    state.doneRenderLimit = DONE_INITIAL_LIMIT;
    renderBoard();
    scheduleArchiveSearchSync();
  });
  document.getElementById("filter-priority").addEventListener("change", (e) => {
    state.filters.priority = e.target.value;
    state.doneRenderLimit = DONE_INITIAL_LIMIT;
    renderBoard();
    scheduleArchiveSearchSync();
  });
  document.getElementById("filter-tag").addEventListener("change", (e) => {
    state.filters.tagId = e.target.value;
    state.doneRenderLimit = DONE_INITIAL_LIMIT;
    renderBoard();
    scheduleArchiveSearchSync();
  });

  // Sort All Columns by Priority
  document.getElementById("btn-sort-all").addEventListener("click", async () => {
    try {
      const res = await apiFetch("/api/tasks/sort-priority", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res && res.positions) {
        state.tasks.forEach((tk) => {
          const newPos = res.positions[String(tk.id)];
          if (newPos !== undefined) tk.position = newPos;
        });
      }
      renderBoard();
      showToast(t("toastSorted"));
    } catch (_) {}
  });

  // Top New Task & Settings Buttons
  document.getElementById("btn-new-task").addEventListener("click", () => openCreateTaskModal("Backlog"));
  document.getElementById("btn-settings").addEventListener("click", openSettingsModal);

  // JSON Export link: 一部ブラウザで <a download> クリック時に beforeunload が飛ぶ誤シャットダウン防止
  const exportLink = document.getElementById("link-export-json");
  if (exportLink) {
    exportLink.addEventListener("click", () => {
      state.suppressShutdownUntil = Date.now() + 2500;
    });
  }

  // Close Modal Buttons & Backdrop Clicks
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  // Task Form Submit (Incremental State Sync)
  document.getElementById("form-task").addEventListener("submit", async (e) => {
    e.preventDefault();
    const idVal = document.getElementById("task-id").value;
    const payload = {
      title: document.getElementById("task-title").value.trim(),
      status: document.getElementById("task-status").value,
      priority: document.getElementById("task-priority").value,
      memo: document.getElementById("task-memo").value,
      tag_ids: Array.from(state.selectedModalTagIds),
    };
    if (!payload.title) return;

    try {
      let res;
      if (idVal) {
        res = await apiFetch(`/api/tasks/${idVal}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        res = await apiFetch("/api/tasks", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      if (res && res.task) {
        upsertTaskInState(res.task);
      }
      if (res && res.stats) {
        state.stats = res.stats;
        recomputeDonePagination();
      }

      closeModal("modal-task");
      renderBoard();
      if (state.activeView === "tags") {
        renderOverviewAndTagList();
        await loadGlobalHistory(true);
      }
      showToast(t("toastSaved"));
    } catch (_) {}
  });

  // Delete Task (Incremental State Sync)
  document.getElementById("btn-delete-task").addEventListener("click", async () => {
    const idVal = document.getElementById("task-id").value;
    if (!idVal || !confirm(t("confirmDeleteTask"))) return;
    try {
      const taskIdNum = Number(idVal);
      const res = await apiFetch(`/api/tasks/${taskIdNum}`, { method: "DELETE" });
      removeTaskFromState(taskIdNum);
      if (res && res.stats) {
        state.stats = res.stats;
        recomputeDonePagination();
      }
      closeModal("modal-task");
      renderBoard();
      if (state.activeView === "tags") {
        renderOverviewAndTagList();
        await loadGlobalHistory(true);
      }
      showToast(t("toastDeleted"));
    } catch (_) {}
  });

  // Quick Add Tag Inside Task Modal
  const handleQuickAddTag = async () => {
    const nameInput = document.getElementById("quick-tag-name");
    const colorInput = document.getElementById("quick-tag-color");
    const name = nameInput.value.trim();
    if (!name) return;

    try {
      const tag = await createNewTag(name, colorInput.value);
      nameInput.value = "";
      state.tags.push(tag);
      state.tags.sort((a, b) => a.name.localeCompare(b.name));
      state.selectedModalTagIds.add(tag.id);
      populateTagFilterDropdown();
      renderModalTagSelector();
      showToast(t("toastSaved"));
    } catch (_) {}
  };

  document.getElementById("btn-quick-add-tag").addEventListener("click", handleQuickAddTag);
  document.getElementById("quick-tag-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      handleQuickAddTag();
    }
  });

  // Create Tag Form in Tag View
  document.getElementById("form-create-tag").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("new-tag-name");
    const colorInput = document.getElementById("new-tag-color");
    const name = nameInput.value.trim();
    if (!name) return;

    try {
      const tag = await createNewTag(name, colorInput.value);
      nameInput.value = "";
      state.tags.push(tag);
      state.tags.sort((a, b) => a.name.localeCompare(b.name));
      state.selectedTagView = tag.id;
      populateTagFilterDropdown();
      renderOverviewAndTagList();
      showToast(t("toastSaved"));
    } catch (_) {}
  });

  // Special Tag Filters
  document.querySelectorAll("[data-tag-select]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedTagView = btn.dataset.tagSelect;
      renderTagList();
      renderTagTaskList();
      if (document.getElementById("chk-history-selected-tag").checked) {
        loadGlobalHistory(true);
      }
    });
  });

  // Edit Tag Form
  document.getElementById("form-edit-tag").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tagId = Number(document.getElementById("edit-tag-id").value);
    const name = document.getElementById("edit-tag-name").value.trim();
    const color = document.getElementById("edit-tag-color").value;
    if (!name) return;

    try {
      const res = await apiFetch(`/api/tags/${tagId}`, {
        method: "PUT",
        body: JSON.stringify({ name, color }),
      });
      const updatedTag = res.tag;
      const tIdx = state.tags.findIndex((tg) => tg.id === tagId);
      if (tIdx >= 0) state.tags[tIdx] = updatedTag;
      state.tags.sort((a, b) => a.name.localeCompare(b.name));

      state.tasks.forEach((tk) => {
        tk.tags.forEach((tg) => {
          if (tg.id === tagId) {
            tg.name = updatedTag.name;
            tg.color = updatedTag.color;
          }
        });
      });

      closeModal("modal-edit-tag");
      populateTagFilterDropdown();
      renderBoard();
      renderOverviewAndTagList();
      showToast(t("toastSaved"));
    } catch (_) {}
  });

  // Global History Filter Checkboxes & Load More
  document
    .getElementById("chk-history-status-only")
    .addEventListener("change", () => loadGlobalHistory(true));
  document
    .getElementById("chk-history-selected-tag")
    .addEventListener("change", () => loadGlobalHistory(true));
  document
    .getElementById("btn-load-more-history")
    .addEventListener("click", () => loadGlobalHistory(false));

  // Theme Radio Change
  document.querySelectorAll('input[name="setting-theme"]').forEach((radio) => {
    radio.addEventListener("change", async (e) => {
      const theme = e.target.value;
      try {
        await apiFetch("/api/settings", {
          method: "PUT",
          body: JSON.stringify({ theme }),
        });
        applyTheme(theme);
        renderBoard();
        if (state.activeView === "tags") {
          renderOverviewAndTagList();
          renderGlobalHistory();
        }
        showToast(t("toastSaved"));
      } catch (_) {}
    });
  });

  // Language Radio Change
  document.querySelectorAll('input[name="setting-lang"]').forEach((radio) => {
    radio.addEventListener("change", async (e) => {
      const lang = e.target.value;
      try {
        await apiFetch("/api/settings", {
          method: "PUT",
          body: JSON.stringify({ language: lang }),
        });
        state.lang = lang;
        applyTranslations();
        populateTagFilterDropdown();
        updateSettingsHistoryCounter();
        renderBackupList();
        renderBoard();
        if (state.activeView === "tags") {
          renderOverviewAndTagList();
          renderGlobalHistory();
        }
        showToast(t("toastSaved"));
      } catch (_) {}
    });
  });

  // Manual Backup Now
  document.getElementById("btn-backup-now").addEventListener("click", async () => {
    try {
      const res = await apiFetch("/api/backup/now", { method: "POST", body: "{}" });
      state.backups = res.backups || [];
      renderBackupList();
      showToast(t("toastBackupCreated"));
    } catch (_) {}
  });

  // Prune Old History
  const pruneBtn = document.getElementById("btn-prune-history");
  if (pruneBtn) {
    pruneBtn.addEventListener("click", async () => {
      if (!confirm(t("confirmPruneHistory"))) return;
      try {
        const res = await apiFetch("/api/history/prune", {
          method: "POST",
          body: JSON.stringify({ keep_rows: 30000 }),
        });
        if (res && res.stats) {
          state.stats = res.stats;
        }
        updateSettingsHistoryCounter();
        if (state.activeView === "tags") {
          await loadGlobalHistory(true);
        }
        showToast(t("toastHistoryPruned").replace("{n}", String(res.deleted_count || 0)));
      } catch (_) {}
    });
  }

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    const tag = active ? active.tagName : "";
    const isTypingOrControl =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      tag === "BUTTON" ||
      (active && active.isContentEditable);

    if (e.key === "Escape" && isAnyModalOpen()) {
      document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      if (!document.getElementById("modal-task").classList.contains("hidden")) {
        e.preventDefault();
        document.getElementById("form-task").requestSubmit();
      }
      return;
    }

    if (
      (e.code === "Space" || e.key === " ") &&
      !isTypingOrControl &&
      !isAnyModalOpen() &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      e.stopPropagation();
      openCreateTaskModal("Backlog");
    }
  });
}

/* ==========================================================================
   Multi-Tab Lifecycle Heartbeat & Window Close Shutdown Hook
   ========================================================================== */

function setupLifecycleMonitor() {
  const sendHeartbeat = () => {
    fetch("/api/heartbeat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Id": CLIENT_ID,
      },
      body: JSON.stringify({ client_id: CLIENT_ID }),
      keepalive: true,
    }).catch(() => {});
  };

  sendHeartbeat();
  setInterval(sendHeartbeat, 5000);
  window.addEventListener("focus", sendHeartbeat);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sendHeartbeat();
  });

  let shutdownSent = false;
  const notifyWindowClosed = () => {
    if (Date.now() < state.suppressShutdownUntil) return;
    if (shutdownSent) return;
    shutdownSent = true;

    const payload = JSON.stringify({ client_id: CLIENT_ID });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/shutdown", blob);
    } else {
      fetch("/api/shutdown", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Id": CLIENT_ID,
        },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  };

  window.addEventListener("pagehide", notifyWindowClosed);
  window.addEventListener("beforeunload", notifyWindowClosed);
}

document.addEventListener("DOMContentLoaded", () => {
  ensureMaximizedWindow();
  setupLifecycleMonitor();
  initColorSwatches("tag-color-swatches", "new-tag-color");
  initColorSwatches("edit-tag-swatches", "edit-tag-color");
  bindEvents();
  loadBootstrap().catch(() => {});
});
