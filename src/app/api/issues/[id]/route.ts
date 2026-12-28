import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { IssueStatus } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = getDb();
  const issue = db.prepare("SELECT * FROM issues WHERE id = ?").get(Number(id));
  if (!issue) return NextResponse.json({ error: "issue_not_found" }, { status: 404 });
  const i = issue as {
    id: number; project_id: number; title: string; description: string;
    status: string; priority: string; due_date: string | null;
  };
  const body = await req.json();
  const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : i.title;
  const description = typeof body.description === "string" ? body.description : i.description;
  const status: IssueStatus = ["backlog", "todo", "inprogress", "review", "done"].includes(body.status)
    ? body.status
    : (i.status as IssueStatus);
  const priority = ["low", "medium", "high"].includes(body.priority) ? body.priority : i.priority;
  const dueDate = "due_date" in body ? body.due_date : i.due_date;
  db.prepare(
    "UPDATE issues SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(title, description, status, priority, dueDate, i.id);
  // Синхронизируем связанную канбан-карточку
  if (status !== i.status) {
    db.prepare("UPDATE cards SET board_column = ? WHERE issue_id = ?").run(status, i.id);
  }
  return NextResponse.json(db.prepare("SELECT * FROM issues WHERE id = ?").get(i.id));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  getDb().prepare("DELETE FROM issues WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}