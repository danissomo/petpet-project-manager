import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { IssuePriority, IssueStatus } from "@/lib/types";

export async function GET(req: Request) {
  const projectId = new URL(req.url).searchParams.get("projectId");
  const db = getDb();
  const issues = projectId
    ? db
        .prepare("SELECT * FROM issues WHERE project_id = ? ORDER BY updated_at DESC")
        .all(Number(projectId))
    : db.prepare("SELECT * FROM issues ORDER BY updated_at DESC").all();
  return NextResponse.json(issues);
}

export async function POST(req: Request) {
  const body = await req.json();
  const projectId = typeof body.project_id === "number" ? body.project_id : Number(body.project_id);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!projectId || !title) {
    return NextResponse.json({ error: "required_fields" }, { status: 400 });
  }
  const db = getDb();
  const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(projectId);
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const status: IssueStatus = ["backlog", "todo", "inprogress", "review", "done"].includes(body.status)
    ? body.status
    : "backlog";
  const priority: IssuePriority = ["low", "medium", "high"].includes(body.priority) ? body.priority : "medium";
  const description = typeof body.description === "string" ? body.description : "";
  const dueDate = typeof body.due_date === "string" && body.due_date ? body.due_date : null;
  const info = db
    .prepare("INSERT INTO issues (project_id, title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?, ?)")
    .run(projectId, title, description, status, priority, dueDate);
  // Автоматически создаём карточку на канбане
  const col = status === "todo" ? "todo" : status === "inprogress" ? "inprogress" : status === "review" ? "review" : status === "done" ? "done" : "backlog";
  db.prepare("INSERT INTO cards (project_id, issue_id, title, board_column) VALUES (?, ?, ?, ?)").run(
    projectId,
    Number(info.lastInsertRowid),
    title,
    col
  );
  return NextResponse.json(db.prepare("SELECT * FROM issues WHERE id = ?").get(Number(info.lastInsertRowid)), { status: 201 });
}