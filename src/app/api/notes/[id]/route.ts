import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = getDb();
  const note = db.prepare("SELECT * FROM notes WHERE id = ?").get(Number(id));
  if (!note) return NextResponse.json({ error: "note_not_found" }, { status: 404 });
  const n = note as { id: number; title: string; content: string };
  const body = await req.json();
  const title = typeof body.title === "string" ? body.title : n.title;
  const content = typeof body.content === "string" ? body.content : n.content;
  db.prepare("UPDATE notes SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ?").run(title, content, n.id);
  return NextResponse.json(db.prepare("SELECT * FROM notes WHERE id = ?").get(n.id));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  getDb().prepare("DELETE FROM notes WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}