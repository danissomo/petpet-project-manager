import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/** Единый поиск по проектам, группам, ишью, заметкам и карточкам. */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const q = (params.get("q") ?? "").trim();
  if (!q) return NextResponse.json({ results: [] });
  const groupId = params.get("groupId");
  const type = params.get("type"); // projects | issues | notes | cards
  const limit = Math.min(Number(params.get("limit")) || 100, 200);
  const like = `%${q.replace(/[%_]/g, (m) => "\\" + m)}%`;
  const db = getDb();
  const results: { type: string; id: number; title: string; subtitle: string; project_id: number }[] = [];
  const gFilter = groupId ? `AND group_id = ${Number(groupId)}` : "";

  if (!type || type === "projects") {
    const rows = db
      .prepare(
        `SELECT p.id, p.name, p.path, g.name AS group_name
         FROM projects p LEFT JOIN groups g ON g.id = p.group_id
         WHERE (p.name LIKE ? ESCAPE '\\' OR p.path LIKE ? ESCAPE '\\') ${gFilter}
         ORDER BY p.name LIMIT ?`
      )
      .all(like, like, limit) as { id: number; name: string; path: string; group_name: string | null }[];
    for (const r of rows) {
      results.push({ type: "projects", id: r.id, title: r.name, subtitle: r.path, project_id: r.id });
    }
  }
  if (!type || type === "issues") {
    const rows = db
      .prepare(
        `SELECT i.id, i.title, i.description, p.name AS project_name, p.id AS project_id
         FROM issues i JOIN projects p ON p.id = i.project_id
         LEFT JOIN groups g ON g.id = p.group_id
         WHERE (i.title LIKE ? ESCAPE '\\' OR i.description LIKE ? ESCAPE '\\') ${gFilter}
         ORDER BY i.updated_at DESC LIMIT ?`
      )
      .all(like, like, limit) as { id: number; title: string; description: string; project_name: string; project_id: number }[];
    for (const r of rows) {
      results.push({ type: "issues", id: r.id, title: r.title, subtitle: `${r.project_name}: ${r.description.slice(0, 80)}`, project_id: r.project_id });
    }
  }
  if (!type || type === "notes") {
    const rows = db
      .prepare(
        `SELECT n.id, n.title, n.content, p.name AS project_name, p.id AS project_id
         FROM notes n JOIN projects p ON p.id = n.project_id
         LEFT JOIN groups g ON g.id = p.group_id
         WHERE (n.title LIKE ? ESCAPE '\\' OR n.content LIKE ? ESCAPE '\\') ${gFilter}
         ORDER BY n.updated_at DESC LIMIT ?`
      )
      .all(like, like, limit) as { id: number; title: string; content: string; project_name: string; project_id: number }[];
    for (const r of rows) {
      results.push({ type: "notes", id: r.id, title: r.title || "(без названия)", subtitle: `${r.project_name}: ${r.content.slice(0, 80)}`, project_id: r.project_id });
    }
  }
  if (!type || type === "cards") {
    const rows = db
      .prepare(
        `SELECT c.id, c.title, c.description, p.name AS project_name, p.id AS project_id
         FROM cards c JOIN projects p ON p.id = c.project_id
         LEFT JOIN groups g ON g.id = p.group_id
         WHERE (c.title LIKE ? ESCAPE '\\' OR c.description LIKE ? ESCAPE '\\') ${gFilter}
         ORDER BY c.created_at DESC LIMIT ?`
      )
      .all(like, like, limit) as { id: number; title: string; description: string; project_name: string; project_id: number }[];
    for (const r of rows) {
      results.push({ type: "cards", id: r.id, title: r.title, subtitle: `${r.project_name}`, project_id: r.project_id });
    }
  }
  return NextResponse.json({ results: results.slice(0, limit) });
}