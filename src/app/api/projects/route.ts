import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";
import { getRemoteUrl } from "@/lib/git";

export async function GET(req: Request) {
  const groupId = new URL(req.url).searchParams.get("groupId");
  const db = getDb();
  const projects = groupId
    ? db.prepare("SELECT * FROM projects WHERE group_id = ? ORDER BY name").all(Number(groupId))
    : db.prepare("SELECT * FROM projects ORDER BY name").all();
  const list = projects as { id: number; path: string }[];
  const withGit = await Promise.all(
    list.map(async (p) => ({ ...p, git_url: await getRemoteUrl(p.path) }))
  );
  return NextResponse.json(withGit);
}

export async function POST(req: Request) {
  const body = await req.json();
  const rawPath = typeof body.path === "string" ? body.path.trim() : "";
  const expanded = rawPath.startsWith("~")
    ? path.join(process.env.HOME ?? "", rawPath.slice(1))
    : rawPath;
  if (!expanded) return NextResponse.json({ error: "path_required" }, { status: 400 });
  const resolved = path.resolve(expanded);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    return NextResponse.json({ error: "dir_not_found" }, { status: 400 });
  }
  const db = getDb();
  const existing = db.prepare("SELECT id FROM projects WHERE path = ?").get(resolved);
  if (existing) return NextResponse.json({ error: "duplicate" }, { status: 409 });
  const name =
    typeof body.name === "string" && body.name.trim() ? body.name.trim() : path.basename(resolved);
  const groupId = typeof body.group_id === "number" ? body.group_id : null;
  const info = db
    .prepare("INSERT INTO projects (group_id, name, path) VALUES (?, ?, ?)")
    .run(groupId, name, resolved);
  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(Number(info.lastInsertRowid)) as {
    id: number;
    group_id: number | null;
    name: string;
    path: string;
    created_at: string;
  };
  return NextResponse.json({ ...project, git_url: await getRemoteUrl(resolved) }, { status: 201 });
}