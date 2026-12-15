# Scribzen

[English](#english) | [日本語](#日本語)

---

## English

**Scribzen** is a local-first Kanban task manager for Windows. Organize tasks on a drag-and-drop board, track priorities and tags, and review task activity—all without a cloud account or third-party Python packages.

<img width="1916" height="995" alt="image" src="https://github.com/user-attachments/assets/e32b8b58-fb26-4e94-bb56-a40262723b31" />

### Features

- **Kanban board:** Move tasks between six statuses: `On hold`, `Backlog`, `Todo`, `In progress`, `In review`, and `Done`.
- **Task organization:** Add tags, priorities (`P0`–`P3`), and notes. Search tasks, filter by tag or priority, and sort by priority.
- **Activity history:** Review task status changes and edits, along with an overview of task statuses.
- **Local data and backups:** Data is stored on your computer. Create and restore snapshots, or export your data as JSON.
- **Japanese and English UI:** Switch languages in Settings.
- **No third-party runtime packages:** The source version uses only the Python 3.8+ standard library.

<img width="1916" height="997" alt="image" src="https://github.com/user-attachments/assets/fc7ea496-8cb0-4e9d-8546-8cb7f0f1fb38" />
The time when the status changed is also recorded.

### Download and Run (Windows)

1. Open the [Releases](https://github.com/shiro-qube/Scribzen/releases) page.
2. Download `Scribzen.exe` from the latest release.
3. Double-click `Scribzen.exe` to start Scribzen.

> **Which file should I download?**  
> Download `Scribzen.exe` from **Releases** to run the app. The repository and GitHub's automatically generated “Source code” archives contain the source files, not the ready-to-run app.

### Run from Source

1. Clone this repository:

   ```bash
   git clone https://github.com/shiro-qube/Scribzen.git
   cd Scribzen
   ```

2. Start Scribzen using either method:
   - Double-click `start.vbs`, or
   - Run `python server.py` from a terminal.

Python **3.8 or later** is required. No additional Python packages are needed.

### Build the Windows Executable

1. Install Python **3.8 or later**.
2. Run `build_exe.bat`.
3. When the build completes, find `Scribzen.exe` in the repository folder.

The build script installs PyInstaller in a temporary environment and removes that environment after building.

### Data and Backups

Scribzen stores its database and backups in a `data` folder next to the app when that location is writable. If it is not writable, Scribzen uses:

```text
%LOCALAPPDATA%\Scribzen\data
```

You can view the data folder location, create or restore snapshots, and export JSON from **Settings**. Keep a backup of your data before moving or deleting the data folder.

Scribzen runs a local server bound to `127.0.0.1`; it is designed for local use and does not provide cloud sync or team collaboration.

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space` | Create a new task |
| `Ctrl` + `Enter` | Save the current task |
| `Esc` | Close the current dialog |

### Project Structure

```text
Scribzen/
├── README.md
├── LICENSE
├── build_exe.bat
├── requirements.txt
├── server.py
├── start.vbs
└── static/
    ├── app.js
    ├── index.html
    └── style.css
```

### Contributing

Issues and Pull Requests are welcome! If you encounter a bug, please include the steps to reproduce it and, if applicable, the error message.

### License

[MIT License](LICENSE)

---

## 日本語

**Scribzen** は、Windows向けのローカル完結型カンバン式タスク管理ツールです。ドラッグ＆ドロップでタスクを整理し、重要度やタグを管理できます。クラウドアカウントや追加のPythonパッケージは必要ありません。

<img width="1913" height="999" alt="image" src="https://github.com/user-attachments/assets/b3b343b4-35c9-48aa-970a-c379c21a5c82" />


### 特徴

- **カンバンボード:** `On hold`、`Backlog`、`Todo`、`In progress`、`In review`、`Done` の6つのステータス間でタスクを移動できます。
- **タスクの整理:** タグ、重要度（`P0`〜`P3`）、メモを設定できます。検索やタグ・重要度による絞り込み、重要度順の並べ替えにも対応しています。
- **操作履歴:** タスクのステータス変更や編集履歴を確認でき、全体のステータス状況も把握できます。
- **ローカル保存とバックアップ:** データはPC内に保存されます。スナップショットの作成・復元や、JSON形式でのエクスポートができます。
- **日本語・英語対応:** 設定から表示言語を切り替えられます。
- **追加パッケージ不要:** ソースから実行する場合も、Python 3.8以降の標準ライブラリのみで動作します。

<img width="1919" height="1000" alt="image" src="https://github.com/user-attachments/assets/0c2d52b1-dd43-43bc-bc79-9edc2cf6ae06" />
いつステータスが移動したのかも記録されます。


### ダウンロードと起動（Windows）

1. [Releases](https://github.com/shiro-qube/Scribzen/releases) を開きます。
2. 最新リリースから `Scribzen.exe` をダウンロードします。
3. `Scribzen.exe` をダブルクリックして起動します。

> **どのファイルをダウンロードすればいい？**  
> アプリを使う場合は、**Releases にある `Scribzen.exe`** をダウンロードしてください。リポジトリ内のファイルや、GitHubが自動生成する「Source code」アーカイブにはソースコードが含まれており、そのまま起動するアプリではありません。

### ソースコードから実行

1. リポジトリをクローンします。

   ```bash
   git clone https://github.com/shiro-qube/Scribzen.git
   cd Scribzen
   ```

2. 次のどちらかの方法で起動します。
   - `start.vbs` をダブルクリックする
   - ターミナルから `python server.py` を実行する

Python **3.8以降**が必要です。追加のPythonパッケージは不要です。

### Windows用実行ファイルのビルド

1. Python **3.8以降**をインストールします。
2. `build_exe.bat` を実行します。
3. ビルドが完了すると、リポジトリのフォルダ内に `Scribzen.exe` が作成されます。

ビルドスクリプトは一時環境に PyInstaller をインストールし、ビルド後に一時環境を削除します。

### データとバックアップ

データベースとバックアップは、書き込み可能であればアプリと同じ場所にある `data` フォルダへ保存されます。書き込みできない場合は、次の場所が使われます。

```text
%LOCALAPPDATA%\Scribzen\data
```

保存先の確認、スナップショットの作成・復元、JSONエクスポートは **設定** から行えます。アプリの移動やデータフォルダの削除を行う前に、バックアップを取ってください。

Scribzenは `127.0.0.1` にローカルサーバーを起動して動作します。ローカル利用向けのツールであり、クラウド同期やチームでの共同編集には対応していません。

### キーボードショートカット

| ショートカット | 操作 |
| :--- | :--- |
| `Space` | 新しいタスクを作成 |
| `Ctrl` + `Enter` | タスクを保存 |
| `Esc` | ダイアログを閉じる |

### ディレクトリ構造

```text
Scribzen/
├── README.md
├── LICENSE
├── build_exe.bat
├── requirements.txt
├── server.py
├── start.vbs
└── static/
    ├── app.js
    ├── index.html
    └── style.css
```

### コントリビュート

バグ報告・改善提案・Pull Requestを歓迎します。バグを報告する際は、再現手順や、該当する場合はエラーメッセージを添えてください。

### ライセンス

[MIT License](LICENSE)
