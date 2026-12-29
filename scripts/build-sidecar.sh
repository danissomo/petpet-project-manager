#!/usr/bin/env bash
# Собирает sidecar для Tauri: node-рантайм + server.js standalone-сервера.
# Результат: src-tauri/binaries/server-<triple> (node) и server-<triple>-server.js
set -euo pipefail

TARGET="${1:-$(rustc -vV | sed -n 's|host: ||p')}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STANDALONE="$ROOT/.next/standalone"

cd "$ROOT"
npm run build

[ -d "$STANDALONE" ] || { echo "standalone output not found" >&2; exit 1; }

# Next трассит весь проект (src, src-tauri, scripts...), включая прошлый
# server-dist → рекурсивное разрастание между сборками. Чистим repo-мусор:
for junk in AGENTS.md README.md data.db data.db-shm data.db-wal eslint.config.mjs \
            next.config.ts package-lock.json packaging pnpm-lock.yaml pnpm-workspace.yaml \
            scripts src src-tauri tsconfig.json tsconfig.tsbuildinfo out .git .next/cache; do
  rm -rf "$STANDALONE/$junk"
done
rm -rf "$STANDALONE/.git" 2>/dev/null || true

# static внутрь standalone
cp -r "$ROOT/.next/static" "$STANDALONE/.next/static"
[ -d "$ROOT/public" ] && cp -r "$ROOT/public" "$STANDALONE/public" || true

# prebuilds better-sqlite3 (native) внутрь standalone
mkdir -p "$STANDALONE/node_modules/better-sqlite3"
cp -r "$ROOT/node_modules/better-sqlite3/prebuilds" "$STANDALONE/node_modules/better-sqlite3/prebuilds"

mkdir -p "$ROOT/src-tauri/binaries"
EXT=""
case "$TARGET" in *windows*|*win*) EXT=".exe" ;; esac

# sidecar = копия node-рантайма (Tauri вызывает бинарник без аргументов,
# поэтому server.js передаётся из Rust через .arg())
# rm -f: старый бинарник может быть «занят» (ETXTBSY) запущенным процессом
rm -f "$ROOT/src-tauri/binaries/server-$TARGET$EXT"
cp "$(command -v node)" "$ROOT/src-tauri/binaries/server-$TARGET$EXT"
chmod +x "$ROOT/src-tauri/binaries/server-$TARGET$EXT"

# весь standalone-tree (server.js резолвит .next/static и node_modules от __dirname)
# -L: dereference симлинки (pnpm на Windows/Git Bash их не переносит через cp -r)
rm -rf "$ROOT/src-tauri/binaries/server-dist"
cp -rL "$STANDALONE" "$ROOT/src-tauri/binaries/server-dist"

# Next standalone-трейсинг оставляет стабы пакетов (только package.json,
# без esm/lib файлов). Мержим из корневого node_modules ТОЛЬКО те пакеты,
# которые standalone перечисляет (runtime-зависимости сервера).
# rsync (--ignore-existing ≈ cp -n) — кросс-платформенно; BSD cp без -n.
DIST="$ROOT/src-tauri/binaries/server-dist"
merge_tree() {
  local src="$1" dst="$2"
  if command -v rsync > /dev/null 2>&1; then
    rsync -rlL --ignore-existing "$src/" "$dst/"
  else
    cp -rLn "$src/." "$dst/" 2>/dev/null || true
  fi
}
NM="$STANDALONE/node_modules"
for entry in "$NM"/*; do
  [ -d "$entry" ] || continue
  name="$(basename "$entry")"
  if [[ "$name" == @* ]]; then
    for scoped in "$entry"/*; do
      [ -d "$scoped" ] || continue
      sname="$(basename "$scoped")"
      if [ -d "$ROOT/node_modules/$name/$sname" ]; then
        merge_tree "$ROOT/node_modules/$name/$sname" "$DIST/node_modules/$name/$sname"
      fi
    done
  elif [ -d "$ROOT/node_modules/$name" ]; then
    merge_tree "$ROOT/node_modules/$name" "$DIST/node_modules/$name"
  fi
done
# выкидываем pnpm store (симлинковый бэкенд): после merge пакеты плоские
rm -rf "$DIST/node_modules/.pnpm" 2>/dev/null || true

# musl-пребилды better-sqlite3: linuxdeploy сканирует все ELF и падает на
# libc.musl-x86_64.so.1 (CI-раннеры и Arch — glibc). Нужен только glibc-вариант.
find "$DIST" -name "linuxmusl-*.node" -delete 2>/dev/null || true

# frontendDist: out/index.html — редирект на sidecar-сервер (webview грузит UI с него)
mkdir -p "$ROOT/out"
cat > "$ROOT/out/index.html" << 'HTML'
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Pet Pet Project Manager</title>
    <style>
      body { background: #0b0e14; color: #9aa3b5; font-family: system-ui, sans-serif;
             display: flex; height: 100vh; margin: 0; align-items: center; justify-content: center; }
    </style>
  </head>
  <body>
    <div>Starting…</div>
    <script>
      const url = "http://127.0.0.1:3117/";
      function go() { window.location.replace(url); }
      async function wait() {
        for (let i = 0; i < 60; i++) {
          try {
            await fetch(url, { method: "HEAD", mode: "no-cors" });
            go();
            return;
          } catch {
            await new Promise((r) => setTimeout(r, 500));
          }
        }
        go();
      }
      wait();
    </script>
  </body>
</html>
HTML

echo "sidecar ready: $ROOT/src-tauri/binaries/server-$TARGET$EXT"