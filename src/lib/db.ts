import Database from "better-sqlite3";
import path from "path";
import { DEFAULT_LAUNCHERS } from "./types";

let db: Database.Database | null = null;

function migrate(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#6366f1',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      path TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'backlog',
      priority TEXT NOT NULL DEFAULT 'medium',
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      issue_id INTEGER REFERENCES issues(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      board_column TEXT NOT NULL DEFAULT 'backlog',
      sort_order REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Миграция: поле description у карточек канбан
  const cardCols = db.prepare("PRAGMA table_info(cards)").all() as { name: string }[];
  if (!cardCols.some((c) => c.name === "description")) {
    db.exec("ALTER TABLE cards ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  }
  const row = db.prepare("SELECT value FROM settings WHERE key = 'launchers'").get() as
    | { value: string }
    | undefined;
  if (!row) {
    db.prepare("INSERT INTO settings (key, value) VALUES ('launchers', ?)").run(
      JSON.stringify(DEFAULT_LAUNCHERS)
    );
  }
}

export function getDb(): Database.Database {
  if (!db) {
    const dir = process.env.PPM_DATA_DIR ?? process.cwd();
    db = new Database(path.join(dir, "data.db"));
    migrate(db);
  }
  return db;
}

export function getLaunchers() {
  const row = getDb()
    .prepare("SELECT value FROM settings WHERE key = 'launchers'")
    .get() as { value: string } | undefined;
  try {
    return row ? (JSON.parse(row.value) as typeof DEFAULT_LAUNCHERS) : DEFAULT_LAUNCHERS;
  } catch {
    return DEFAULT_LAUNCHERS;
  }
}

export function saveLaunchers(launchers: typeof DEFAULT_LAUNCHERS) {
  getDb()
    .prepare(
      "INSERT INTO settings (key, value) VALUES ('launchers', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    )
    .run(JSON.stringify(launchers));
}