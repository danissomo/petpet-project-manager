import { NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import path from "path";
import { getDb } from "@/lib/db";

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "build", "target", "__pycache__", ".cache"]);
const MAX_RESULTS = 300;

interface ScanResult {
  path: string;
  name: string;
  hasGit: boolean;
  hasReadme: boolean;
}

/** Рекурсивно сканирует директорию: проект = наличие .git или README*. */
function scanDir(dir: string, depth: number, results: ScanResult[], existing: Set<string>) {
  if (depth <= 0 || results.length >= MAX_RESULTS) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const dirs = entries.filter((e) => e.isDirectory() && !e.name.startsWith(".") && !SKIP_DIRS.has(e.name));
  for (const d of dirs) {
    const full = path.join(dir, d.name);
    const hasGit = fs.existsSync(path.join(full, ".git"));
    const hasReadme = ["README.md", "README.MD", "readme.md", "README", "README.txt"].some((n) =>
      fs.existsSync(path.join(full, n))
    );
    if ((hasGit || hasReadme) && !existing.has(full)) {
      results.push({ path: full, name: d.name, hasGit, hasReadme });
      if (results.length >= MAX_RESULTS) return;
    }
    scanDir(full, depth - 1, results, existing);
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  const raw = typeof body.path === "string" && body.path.trim() ? body.path.trim() : os.homedir();
  const expanded = raw.startsWith("~") ? path.join(process.env.HOME ?? "", raw.slice(1)) : raw;
  const resolved = path.resolve(expanded);
  const depth = Number.isInteger(body.depth) ? Math.min(Math.max(body.depth, 1), 4) : 2;
  try {
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      return NextResponse.json({ error: "dir_not_found" }, { status: 400 });
    }
    const db = getDb();
    const existing = new Set(
      (db.prepare("SELECT path FROM projects").all() as { path: string }[]).map((p) => p.path)
    );
    const results: ScanResult[] = [];
    scanDir(resolved, depth, results, existing);
    return NextResponse.json({ path: resolved, results });
  } catch {
    return NextResponse.json({ error: "no_access" }, { status: 403 });
  }
}