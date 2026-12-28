import { NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import path from "path";

/** Навигатор по ФС для выбора директории проекта. Возвращает список поддиректорий. */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("path");
  const resolved = raw ? path.resolve(raw) : os.homedir();
  try {
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      return NextResponse.json({ error: "dir_not_found" }, { status: 400 });
    }
    const entries = fs
      .readdirSync(resolved, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => ({ name: e.name, path: path.join(resolved, e.name) }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 500);
    const parent = path.dirname(resolved);
    return NextResponse.json({
      path: resolved,
      parent: parent === resolved ? null : parent,
      home: os.homedir(),
      dirs: entries,
    });
  } catch {
    return NextResponse.json({ error: "no_access" }, { status: 403 });
  }
}