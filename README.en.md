<p align="center">
  <img src="src-tauri/icons/icon.png" alt="Pet Pet Project Manager" width="96">
</p>

<h1 align="center">Pet Pet Project Manager</h1>

<p align="center">
  Local manager for personal projects: directories as projects, issues, notes,<br>
  kanban boards, project groups, and a global board across all projects.
</p>

<p align="center">
  <b>English</b> · <a href="README.md"><b>Русский</b></a>
</p>

<p align="center">
  <a href="https://github.com/danissomo/petpet-project-manager/tags"><img src="https://img.shields.io/github/v/tag/danissomo/petpet-project-manager?sort=semver&label=version&color=blue" alt="Version"></a>
  <a href="https://github.com/danissomo/petpet-project-manager/releases/latest"><img src="https://img.shields.io/github/v/release/danissomo/petpet-project-manager?label=release&color=success" alt="Latest release"></a>
  <a href="https://github.com/danissomo/petpet-project-manager/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/danissomo/petpet-project-manager/release.yml?branch=main&label=build%20%26%20release" alt="Build & Release"></a>
  <img src="https://img.shields.io/badge/platform-Linux%20%7C%20Windows-lightgrey" alt="Platforms">
</p>

## 🖥️ Screenshots

![Dashboard](docs/screenshots/dashboard-ru.png)

![Kanban board](docs/screenshots/board-ru.png)

![Project page](docs/screenshots/project-ru.png)

## ⬇️ Download

Prebuilt packages are in the [releases](https://github.com/danissomo/petpet-project-manager/releases/latest)
(built automatically on `v*` tags):

| Platform | Packages |
|----------|----------|
| **Linux** | `.deb` · `.rpm` · `.AppImage` · `.pkg.tar.zst` (Arch) |
| **Windows** | `.msi` · NSIS `.exe` |
| **macOS** | `.dmg` — when built on a macOS runner |

## ✨ Features

- **Projects = directories.** Added via the file navigator or by pasting a path.
- **Directory scanning** (`/api/scan`) — automatic discovery of projects in a chosen
  directory (depth configurable): a project is detected by the presence of `.git` or `README*`;
  results are bulk-added to the manager (with checkboxes to exclude).
- **Groups** — colored labels, renaming, moving projects between groups.
- **Inside a project (5 tabs):**
  - **Kanban** — 5 columns (Backlog → To Do → Review → Done), drag & drop.
    Cards have a title and description (create/edit dialog). Cards are created
    automatically from issues; dragging a card syncs the issue status.
  - **Issues** — title, description, priority, deadline, status.
  - **Notes** — Markdown with preview.
  - **Obsidian integration** — configured at `/settings` (vault path): export notes as
    Markdown to `<vault>/PPM/<project>/<note>.md` with frontmatter (`ppm-note-id`,
    `ppm-project-path`), import back from the vault, plus "Open in Obsidian" /
    "Export to Obsidian" buttons in the notes panel (via the `obsidian://` URI).
  - **README** — automatic loading of `README.md` from the project root (Markdown rendering).
  - **Files** — built-in file manager: directory navigation and text file preview
    (protected against escaping the project root).
- **Launcher buttons:**
  - "Open in VS Code" (and other editors — configurable at `/settings`),
  - "Open in terminal" — auto-detects an emulator in PATH (konsole, gnome-terminal,
    xterm, alacritty, kitty…) and opens it in the project directory,
  - "Open in file manager" — auto-detects (nautilus, dolphin, thunar…),
  - "Open in browser" — appears automatically when a git-remote `origin` exists
    (HTTPS and SSH remote formats supported).
- **Global kanban board** (`/board`) — cards from all projects with a per-project filter.
- **Unified search** (`/search`) — across projects, issues, notes, and cards with type
  and group filters; results are clickable and lead straight to the object.
- **i18n** — RU/EN switcher in the sidebar (persisted in localStorage).

## 🛠️ Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS 4** — dark theme
- **SQLite** (`better-sqlite3`) — a single `data.db` file in the project root
- **dnd-kit** — kanban drag & drop
- **TanStack Query** — data caching and updates
- **react-markdown** — notes with Markdown and preview

## 🚀 Running (web)

```bash
pnpm install            # (or npm install for web mode)
npm run dev             # web: http://localhost:3000
# or production:
npm run build && npm start   # http://localhost:3117
```

## 🖥️ Desktop app (Tauri v2)

The desktop wrapper: Tauri (Rust/webview) launches an embedded **sidecar** — a standalone
Next.js server on `127.0.0.1:3117`; the UI loads into the webview from it. Data is stored
in `app_data_dir` (env `PPM_DATA_DIR`), not in the repository root.

```bash
# dev (requires Rust + pnpm):
pnpm desktop:dev        # tauri dev — spins up next dev + window

# packages for your system:
pnpm desktop:build      # deb/rpm/AppImage (Linux), msi/nsis (Windows)
# Windows: the server sidecar is built as server.exe from node.exe
```

`scripts/build-sidecar.sh` builds:
- `src-tauri/binaries/server-<triple>` — node runtime (sidecar),
- `src-tauri/binaries/server-dist/` — standalone tree (server.js + .next + node_modules
  + better-sqlite3 prebuilds),
- `out/index.html` — redirect stub for the webview until the server is ready.

## 🔄 CI/CD (GitHub Actions)

The [Build & Release](https://github.com/danissomo/petpet-project-manager/actions/workflows/release.yml)
workflow (`.github/workflows/release.yml`):
- **Push/PR to main** — matrix build: linux-x64, windows-x64.
- **Arch package** — AppImage repackaged via `makepkg` in an `archlinux` container.
- **Tag `v*`** — a single automated release with artifacts (deb/rpm/AppImage/pkg.tar.zst/msi/nsis).

```bash
git tag v0.1.3 && git push origin v0.1.3   # triggers the auto-release
```

## 📁 Structure

```
src/
├── app/
│   ├── page.tsx            # "All projects" dashboard (+ ?group=id filter, scan)
│   ├── board/              # global kanban board
│   ├── search/             # unified search with filters
│   ├── projects/[id]/      # project: kanban / issues / notes / README / files
│   ├── settings/           # launcher configuration
│   └── api/                # REST routes (groups, projects, issues, notes, cards,
│                           #  browse, scan, search, launch, launchers, obsidian,
│                           #  projects/[id]/{fs,readme,launch})
├── components/             # UI: sidebar, kanban, panels, dialogs
└── lib/                    # db.ts, git.ts, launch.ts, i18n.ts, types.ts
```

## 📝 Notes

- The `data.db` database is created automatically on the first request (excluded from git).
- Removing a project from the manager **does not delete files** on disk.
- Launchers run as detached processes (`code <path>` etc.) — they work with any GUI
  editors whose CLI commands are in PATH.