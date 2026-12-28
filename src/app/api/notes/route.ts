import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: Request) {
  const projectId = new URL(req.url).searchParams.get("projectId");
  const db = getDb();
  const notes = projectId
    ? db.prepare("SELECT * FROM notes WHERE project_id = ? ORDER BY updated_at DESC").all(Number(projectId))
    : db.prepare("SELECT * FROM notes ORDER BY updated_at DESC").all();
  return NextResponse.json(notes);
}

export async function POST(req: Request) {
  const body = await req.json();
  const projectId = typeof body.project_id === "number" ? body.project_id : Number(body.project_id);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content : "";
  if (!projectId) return NextResponse.json({ error: "required_fields" }, { status: 400 });
  const db = getDb();
  const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(projectId);
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const info = db
    .prepare("INSERT INTO notes (project_id, title, content) VALUES (?, ?, ?)")
    .run(projectId, title, content);
  return NextResponse.json(db.prepare("SELECT * FROM notes WHERE id = ?").get(Number(info.lastInsertRowid)), { status: 201 });
}