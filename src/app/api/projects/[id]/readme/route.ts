import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

const README_NAMES = ["README.md", "README.MD", "readme.md", "README.markdown", "README", "README.txt"];
const MAX_SIZE = 512 * 1024;

/** Возвращает содержимое README проекта (если есть в корне директории). */
export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const project = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const p = project as { id: number; path: string };
  for (const name of README_NAMES) {
    const full = path.join(p.path, name);
    try {
      const stat = fs.statSync(/* turbopackIgnore: true */ full);
      if (stat.isFile() && stat.size <= MAX_SIZE) {
        return NextResponse.json({ name, content: fs.readFileSync(/* turbopackIgnore: true */ full, "utf-8") });
      }
    } catch {
      /* continue */
    }
  }
  return NextResponse.json({ name: null, content: null });
}