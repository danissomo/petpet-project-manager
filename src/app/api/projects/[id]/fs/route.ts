import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

const MAX_PREVIEW = 300 * 1024;
const TEXT_EXT = new Set([
  ".txt", ".md", ".markdown", ".json", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".py", ".go", ".rs", ".c", ".h", ".cpp", ".hpp", ".cs", ".java", ".rb", ".php",
  ".sh", ".bash", ".zsh", ".fish", ".yml", ".yaml", ".toml", ".ini", ".cfg", ".css",
  ".scss", ".html", ".xml", ".sql", ".env", ".gitignore", ".dockerfile", ".log", ".csv",
]);

/** Встроенный файловый менеджер: список директории или текст файла (внутри проекта). */
export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const project = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const p = project as { id: number; path: string };

  const rel = new URL(req.url).searchParams.get("path") ?? "";
  const target = path.resolve(p.path, rel);
  if (target !== p.path && !target.startsWith(p.path + path.sep)) {
    return NextResponse.json({ error: "no_access" }, { status: 403 });
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(target);
  } catch {
    return NextResponse.json({ error: "dir_not_found" }, { status: 404 });
  }

  if (stat.isDirectory()) {
    const entries = fs
      .readdirSync(target, { withFileTypes: true })
      .map((e) => {
        let size = 0;
        try {
          size = fs.statSync(/* turbopackIgnore: true */ path.join(target, e.name)).size;
        } catch {
          /* ignore */
        }
        return { name: e.name, path: path.posix.join(rel, e.name), isDir: e.isDirectory(), size };
      })
      .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name))
      .slice(0, 1000);
    return NextResponse.json({ entries, rel });
  }

  if (!stat.isFile()) return NextResponse.json({ error: "dir_not_found" }, { status: 404 });
  const ext = path.extname(target).toLowerCase();
  const isText = TEXT_EXT.has(ext) || !ext || target.endsWith("Dockerfile") || target.endsWith("Makefile");
  if (stat.size > MAX_PREVIEW || !isText) {
    return NextResponse.json({
      file: { name: path.basename(target), path: rel, size: stat.size, content: null },
    });
  }
  return NextResponse.json({
    file: { name: path.basename(target), path: rel, size: stat.size, content: fs.readFileSync(target, "utf-8") },
  });
}