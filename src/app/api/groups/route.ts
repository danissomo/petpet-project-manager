import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const groups = getDb()
    .prepare(
      `SELECT g.*, (SELECT COUNT(*) FROM projects p WHERE p.group_id = g.id) AS project_count
       FROM groups g ORDER BY g.sort_order, g.id`
    )
    .all();
  return NextResponse.json(groups);
}

export async function POST(req: Request) {
  const body = await req.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const color = typeof body.color === "string" ? body.color : "#6366f1";
  if (!name) return NextResponse.json({ error: "name_required" }, { status: 400 });
  const db = getDb();
  const max = (db.prepare("SELECT COALESCE(MAX(sort_order), -1) AS m FROM groups").get() as { m: number }).m;
  const info = db
    .prepare("INSERT INTO groups (name, color, sort_order) VALUES (?, ?, ?)")
    .run(name, color, max + 1);
  const group = db.prepare("SELECT * FROM groups WHERE id = ?").get(Number(info.lastInsertRowid));
  return NextResponse.json(group, { status: 201 });
}