import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getRemoteUrl } from "@/lib/git";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const project = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const p = project as { id: number; path: string };
  return NextResponse.json({ ...p, git_url: await getRemoteUrl(p.path) });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const db = getDb();
  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const p = project as { id: number; name: string; group_id: number | null };
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : p.name;
  const groupId =
    body.group_id === null ? null : typeof body.group_id === "number" ? body.group_id : p.group_id;
  db.prepare("UPDATE projects SET name = ?, group_id = ? WHERE id = ?").run(name, groupId, p.id);
  return NextResponse.json(db.prepare("SELECT * FROM projects WHERE id = ?").get(p.id));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  getDb().prepare("DELETE FROM projects WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}