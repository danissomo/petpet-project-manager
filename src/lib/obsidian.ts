import fs from "fs";
import os from "os";
import path from "path";
import { getDb } from "./db";

/** Каталог внутри vault, куда экспортируются заметки менеджера. */
export const OBSIDIAN_EXPORT_DIR = "PPM";

export interface ObsidianExportResult {
  noteId: number;
  /** Путь внутри vault (с расширением .md). */
  relativePath: string;
}

export interface ObsidianImportResult {
  created: number;
  updated: number;
  skipped: number;
}

interface NoteRow {
  id: number;
  project_id: number;
  title: string;
  content: string;
  updated_at: string;
}

interface ProjectRow {
  id: number;
  name: string;
  path: string;
}

/** Раскрывает `~` / `~/...` в домашний каталог. */
export function expandHome(p: string): string {
  const t = p.trim();
  if (t === "~") return os.homedir();
  if (t.startsWith("~/")) return path.join(os.homedir(), t.slice(2));
  return t;
}

export function getVaultPath(): string | null {
  const row = getDb()
    .prepare("SELECT value FROM settings WHERE key = 'obsidian_vault'")
    .get() as { value: string } | undefined;
  const v = row?.value?.trim();
  return v ? expandHome(v) : null;
}

export function setVaultPath(vault: string): void {
  getDb()
    .prepare(
      "INSERT INTO settings (key, value) VALUES ('obsidian_vault', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    )
    .run(expandHome(vault));
}

/** Имя vault = базовое имя каталога (так Obsidian регистрирует хранилище). */
export function vaultName(vaultPath: string): string {
  return path.basename(vaultPath);
}

export function sanitizeName(name: string): string {
  const s = name.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/\s+/g, " ").trim();
  return s || "note";
}

/** URI для открытия заметки в приложении Obsidian (file — путь внутри vault без .md). */
export function obsidianUri(vaultPath: string, relativeMdPath: string): string {
  const file = relativeMdPath.replace(/\.md$/, "");
  return `obsidian://open?vault=${encodeURIComponent(vaultName(vaultPath))}&file=${encodeURIComponent(file)}`;
}

function yamlString(v: string): string {
  return `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function frontmatter(note: NoteRow, project: ProjectRow): string {
  return [
    "---",
    `ppm-note-id: ${note.id}`,
    `ppm-title: ${yamlString(note.title || "")}`,
    `ppm-project-path: ${yamlString(project.path)}`,
    `ppm-project: ${yamlString(project.name)}`,
    `ppm-updated: ${yamlString(note.updated_at)}`,
    "---",
    "",
  ].join("\n");
}

/** Экспортирует одну заметку в vault. Возвращает null, если заметка/проект не найдены. */
export function exportNote(noteId: number, vaultPath: string): ObsidianExportResult | null {
  const db = getDb();
  const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(Number(noteId)) as NoteRow | undefined;
  if (!note) return null;
  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(note.project_id) as ProjectRow | undefined;
  if (!project) return null;
  const projectDir = sanitizeName(project.name);
  const dir = path.join(vaultPath, OBSIDIAN_EXPORT_DIR, projectDir);
  fs.mkdirSync(dir, { recursive: true });
  const slug = sanitizeName(note.title || `note-${note.id}`);
  const fileName = `${slug}-${note.id}.md`;
  fs.writeFileSync(path.join(dir, fileName), frontmatter(note, project) + (note.content ?? "") + "\n", "utf8");
  return { noteId: note.id, relativePath: path.join(OBSIDIAN_EXPORT_DIR, projectDir, fileName) };
}

/** Экспортирует все заметки (опционально — только проекта). Возвращает число экспортированных. */
export function exportAllNotes(vaultPath: string, projectId?: number): number {
  const db = getDb();
  const notes = projectId
    ? (db.prepare("SELECT * FROM notes WHERE project_id = ?").all(projectId) as NoteRow[])
    : (db.prepare("SELECT * FROM notes").all() as NoteRow[]);
  let count = 0;
  for (const n of notes) {
    if (exportNote(n.id, vaultPath)) count++;
  }
  return count;
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!m) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    meta[key] = value;
  }
  return { meta, body: raw.slice(m[0].length) };
}

function walkMd(dir: string, files: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMd(full, files);
    else if (entry.name.endsWith(".md")) files.push(full);
  }
}

/** Импортирует заметки из `<vault>/PPM/**.md` в базу. Файл с ppm-note-id существующей
 *  заметки обновляет её; новый файл создаёт заметку, если проект найден по
 *  ppm-project-path; иначе файл пропускается. */
export function importNotes(vaultPath: string): ObsidianImportResult {
  const result: ObsidianImportResult = { created: 0, updated: 0, skipped: 0 };
  const exportRoot = path.join(vaultPath, OBSIDIAN_EXPORT_DIR);
  if (!fs.existsSync(exportRoot)) return result;
  const files: string[] = [];
  walkMd(exportRoot, files);
  const db = getDb();
  for (const file of files) {
    let raw: string;
    try {
      raw = fs.readFileSync(file, "utf8");
    } catch {
      result.skipped++;
      continue;
    }
    const { meta, body } = parseFrontmatter(raw);
    const content = body.replace(/^\n/, "");
    const noteId = Number(meta["ppm-note-id"]);
    if (Number.isFinite(noteId) && noteId > 0) {
      const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(noteId) as NoteRow | undefined;
      if (note) {
        const title = meta["ppm-title"];
        if ((title && title !== note.title) || content !== note.content) {
          db.prepare(
            "UPDATE notes SET title = COALESCE(?, title), content = ?, updated_at = datetime('now') WHERE id = ?"
          ).run(title ?? null, content, note.id);
          result.updated++;
        }
        continue;
      }
    }
    const projectPath = meta["ppm-project-path"];
    const project = projectPath
      ? (db.prepare("SELECT * FROM projects WHERE path = ?").get(projectPath) as ProjectRow | undefined)
      : undefined;
    if (project) {
      const title = meta["ppm-title"] || path.basename(file, ".md");
      db.prepare("INSERT INTO notes (project_id, title, content) VALUES (?, ?, ?)").run(project.id, title, content);
      result.created++;
    } else {
      result.skipped++;
    }
  }
  return result;
}