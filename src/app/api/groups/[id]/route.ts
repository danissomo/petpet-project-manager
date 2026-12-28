import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const db = getDb();
  const group = db.prepare("SELECT * FROM groups WHERE id = ?").get(Number(id)) as
    | { name: string; color: string; sort_order: number }
    | undefined;
  if (!group) return NextResponse.json({ error: "group_not_found" }, { status: 404 });
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : group.name;
  const color = typeof body.color === "string" && body.color ? body.color : group.color;
  const sortOrder = typeof body.sort_order === "number" ? body.sort_order : group.sort_order;
  db.prepare("UPDATE groups SET name = ?, color = ?, sort_order = ? WHERE id = ?").run(name, color, sortOrder, Number(id));
  return NextResponse.json(db.prepare("SELECT * FROM groups WHERE id = ?").get(Number(id)));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = getDb();
  db.prepare("UPDATE projects SET group_id = NULL WHERE group_id = ?").run(Number(id));
  db.prepare("DELETE FROM groups WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}