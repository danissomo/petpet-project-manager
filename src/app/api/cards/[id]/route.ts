import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { IssueStatus } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = getDb();
  const card = db.prepare("SELECT * FROM cards WHERE id = ?").get(Number(id));
  if (!card) return NextResponse.json({ error: "card_not_found" }, { status: 404 });
  const c = card as { id: number; issue_id: number | null; title: string; board_column: string };
  const body = await req.json();
  const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : c.title;
  const description = typeof body.description === "string" ? body.description : undefined;
  const column: IssueStatus = ["backlog", "todo", "inprogress", "review", "done"].includes(body.board_column)
    ? body.board_column
    : (c.board_column as IssueStatus);
  const sortOrder = typeof body.sort_order === "number" ? body.sort_order : 0;
  db.prepare("UPDATE cards SET title = ?, board_column = ?, sort_order = ?, description = ? WHERE id = ?").run(
    title,
    column,
    sortOrder,
    description ?? (c as { description?: string }).description ?? "",
    c.id
  );
  // Синхронизируем статус связанного ишью
  if (c.issue_id && column !== c.board_column) {
    db.prepare("UPDATE issues SET status = ?, updated_at = datetime('now') WHERE id = ?").run(column, c.issue_id);
  }
  return NextResponse.json(db.prepare("SELECT * FROM cards WHERE id = ?").get(c.id));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  getDb().prepare("DELETE FROM cards WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}