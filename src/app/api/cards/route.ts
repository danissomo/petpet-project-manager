import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { IssueStatus } from "@/lib/types";

export async function GET(req: Request) {
  const projectId = new URL(req.url).searchParams.get("projectId");
  const db = getDb();
  const cards = projectId
    ? db
        .prepare(
          `SELECT c.*, p.name AS project_name, g.color AS group_color
           FROM cards c JOIN projects p ON p.id = c.project_id
           LEFT JOIN groups g ON g.id = p.group_id
           WHERE c.project_id = ? ORDER BY c.board_column, c.sort_order`
        )
        .all(Number(projectId))
    : db
        .prepare(
          `SELECT c.*, p.name AS project_name, g.color AS group_color
           FROM cards c JOIN projects p ON p.id = c.project_id
           LEFT JOIN groups g ON g.id = p.group_id
           ORDER BY c.board_column, c.sort_order`
        )
        .all();
  return NextResponse.json(cards);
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
  const column: IssueStatus = ["backlog", "todo", "inprogress", "review", "done"].includes(body.board_column)
    ? body.board_column
    : "backlog";
  const issueId = typeof body.issue_id === "number" ? body.issue_id : null;
  const description = typeof body.description === "string" ? body.description : "";
  const max = (
    db
      .prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM cards WHERE project_id = ? AND board_column = ?")
      .get(projectId, column) as { m: number }
  ).m;
  const info = db
    .prepare(
      "INSERT INTO cards (project_id, issue_id, title, board_column, sort_order, description) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(projectId, issueId, title, column, max + 1, description);
  return NextResponse.json(db.prepare("SELECT * FROM cards WHERE id = ?").get(Number(info.lastInsertRowid)), { status: 201 });
}