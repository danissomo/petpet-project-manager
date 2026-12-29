<p align="center">
  <img src="src-tauri/icons/icon.png" alt="Pet Pet Project Manager" width="96">
</p>

<h1 align="center">Pet Pet Project Manager</h1>

<p align="center">
  Локальный менеджер персональных проектов: директории как проекты, ишью, заметки,<br>
  канбан-доски, группы проектов и глобальная доска по всем проектам.
</p>

<p align="center">
  <a href="README.en.md"><b>English</b></a> · <b>Русский</b>
</p>

<p align="center">
  <a href="https://github.com/danissomo/petpet-project-manager/tags"><img src="https://img.shields.io/github/v/tag/danissomo/petpet-project-manager?sort=semver&label=version&color=blue" alt="Version"></a>
  <a href="https://github.com/danissomo/petpet-project-manager/releases/latest"><img src="https://img.shields.io/github/v/release/danissomo/petpet-project-manager?label=release&color=success" alt="Latest release"></a>
  <a href="https://github.com/danissomo/petpet-project-manager/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/danissomo/petpet-project-manager/release.yml?branch=main&label=build%20%26%20release" alt="Build & Release"></a>
  <img src="https://img.shields.io/badge/platform-Linux%20%7C%20Windows-lightgrey" alt="Platforms">
</p>

## 🖥️ Скриншоты

**Дашборд — все проекты**

![Дашборд](docs/screenshots/dashboard-ru.png)

**Общая канбан-доска**

![Канбан-доска](docs/screenshots/board-ru.png)

**Страница проекта**

![Страница проекта](docs/screenshots/project-ru.png)

## ⬇️ Скачать

Готовые пакеты — в [релизах](https://github.com/danissomo/petpet-project-manager/releases/latest)
(собираются автоматически по тегу `v*`):

| Платформа | Пакеты |
|-----------|--------|
| **Linux** | `.deb` · `.rpm` · `.AppImage` · `.pkg.tar.zst` (Arch) |
| **Windows** | `.msi` · NSIS `.exe` |
| **macOS** | `.dmg` — при сборке на macOS-раннере |

## 🛠️ Стек

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS 4** — тёмная тема
- **SQLite** (`better-sqlite3`) — единый файл `data.db` в корне проекта
- **dnd-kit** — drag & drop канбан
- **TanStack Query** — кэш и обновление данных
- **react-markdown** — заметки с Markdown и предпросмотром

## 🚀 Запуск (веб)

```bash
pnpm install            # (или npm install для веб-режима)
npm run dev             # веб: http://localhost:3000
# или продакшн:
npm run build && npm start   # http://localhost:3117
```

## 🖥️ Desktop-приложение (Tauri v2)

Настольная обёртка: Tauri (Rust/webview) запускает встроенный **sidecar** — standalone
Next.js сервер на `127.0.0.1:3117`; UI загружается в webview с него. Данные хранятся
в `app_data_dir` (env `PPM_DATA_DIR`), а не в корне репозитория.

```bash
# dev (нужен Rust + pnpm):
pnpm desktop:dev        # tauri dev — поднимет next dev + окно

# пакеты под систему:
pnpm desktop:build      # deb/rpm/AppImage (Linux), msi/nsis (Windows)
# Windows: серверный sidecar собирается как server.exe из node.exe
```

Скрипт `scripts/build-sidecar.sh` собирает:
- `src-tauri/binaries/server-<triple>` — node-рантайм (sidecar),
- `src-tauri/binaries/server-dist/` — standalone-tree (server.js + .next + node_modules
  + prebuilds better-sqlite3),
- `out/index.html` — редирект-заглушка для webview до готовности сервера.

## 🔄 CI/CD (GitHub Actions)

Workflow [Build & Release](https://github.com/danissomo/petpet-project-manager/actions/workflows/release.yml)
(`.github/workflows/release.yml`):
- **Push/PR в main** — сборка на матрице: linux-x64, windows-x64.
- **Arch-пакет** — перепакoвка AppImage через `makepkg` в контейнере `archlinux`.
- **Тег `v*`** — единый авторелиз с артефактами (deb/rpm/AppImage/pkg.tar.zst/msi/nsis).

```bash
git tag v0.1.3 && git push origin v0.1.3   # триггер авторелиза
```

## ✨ Возможности

- **Проекты = директории.** Добавляются через файловый навигатор или вставкой пути.
- **Сканирование директории** (`/api/scan`) — автоматический поиск проектов в выбранной
  директории (глубина настраивается): проект определяется по наличию `.git` или `README*`,
  результаты добавляются в менеджер массово (с чекбоксами для исключения).
- **Группы** — цветные метки, переименование, перемещение проектов между группами.
- **В проекте (5 вкладок):**
  - **Канбан** — 5 колонок (Backlog → К выполнению → Ревью → Готово), drag & drop.
    Карточки имеют название и описание (диалог создания/редактирования). Карточки
    создаются автоматически из ишью; перетаскивание карточки синхронизирует статус ишью.
  - **Ишью** — заголовок, описание, приоритет, дедлайн, статус.
  - **Заметки** — Markdown с предпросмотром.
- **Интеграция с Obsidian** — настраивается на `/settings` (путь к vault):
  экспорт заметок в Markdown в `<vault>/PPM/<проект>/<заметка>.md` с frontmatter
  (`ppm-note-id`, `ppm-project-path`), обратный импорт из vault, и кнопки
  «Открыть в Obsidian» / «Экспорт в Obsidian» в панели заметок (через URI `obsidian://`).
  - **README** — автоматическая подгрузка `README.md` из корня проекта (Markdown-рендер).
  - **Файлы** — встроенный файловый менеджер: навигация по директориям проекта
    и предпросмотр текстовых файлов (с защитой от выхода за пределы проекта).
- **Кнопки-лаунчеры:**
  - «Открыть в VS Code» (и другие редакторы — настраиваются на `/settings`),
  - «Открыть в терминале» — автодетект эмулятора в PATH (konsole, gnome-terminal,
    xterm, alacritty, kitty…) с открытием в директории проекта,
  - «Открыть в файловом менеджере» — автодетект (nautilus, dolphin, thunar…),
  - «Открыть в браузере» — появляется автоматически при наличии git-remote `origin`
    (поддерживаются HTTPS и SSH-форматы remote).
- **Общая канбан-доска** (`/board`) — карточки всех проектов с фильтром по проекту.
- **Единый поиск** (`/search`) — по проектам, ишью, заметкам и карточкам с фильтрами
  по типу и группе; результаты кликабельны и ведут прямо в объект.
- **i18n** — переключатель RU/EN в sidebar (сохраняется в localStorage).

## 📁 Структура

```
src/
├── app/
│   ├── page.tsx            # дашборд «Все проекты» (+ фильтр ?group=id, скан)
│   ├── board/              # общая канбан-доска
│   ├── search/             # единый поиск с фильтрами
│   ├── projects/[id]/      # проект: канбан / ишью / заметки / README / файлы
│   ├── settings/           # настройка лаунчеров
│   └── api/                # REST-руты (groups, projects, issues, notes, cards,
│                           #  browse, scan, search, launch, launchers, obsidian,
│                           #  projects/[id]/{fs,readme,launch})
├── components/             # UI: sidebar, канбан, панели, диалоги
└── lib/                    # db.ts, git.ts, launch.ts, i18n.ts, types.ts
```

## 📝 Примечания

- База данных `data.db` создаётся автоматически при первом запросе (исключена из git).
- Удаление проекта из менеджера **не удаляет файлы** на диске.
- Лаунчеры запускаются detached-процессами (`code <path>` и т.п.) — работают с любыми
  GUI-редакторами, чьи CLI-команды есть в PATH.