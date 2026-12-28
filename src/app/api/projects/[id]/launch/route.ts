import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { getDb, getLaunchers } from "@/lib/db";
import { getRemoteUrl } from "@/lib/git";
import { FILE_MANAGER_CANDIDATES, TERMINAL_CANDIDATES, findCommand } from "@/lib/launch";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const project = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  if (!project) return NextResponse.json({ error: "project_not_found" }, { status: 404 });
  const p = project as { id: number; path: string };

  if (body.kind === "browser") {
    const url = await getRemoteUrl(p.path);
    if (!url) return NextResponse.json({ error: "no_remote" }, { status: 400 });
    const opener = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
    opener.on("error", () => {});
    opener.unref();
    return NextResponse.json({ ok: true, url });
  }

  if (body.kind === "terminal") {
    const cmd = findCommand(TERMINAL_CANDIDATES);
    if (!cmd) return NextResponse.json({ error: "no_terminal" }, { status: 400 });
    const child = spawn(cmd, [], { detached: true, stdio: "ignore", cwd: p.path });
    child.on("error", () => {});
    child.unref();
    return NextResponse.json({ ok: true, launcher: cmd });
  }

  if (body.kind === "files") {
    const cmd = findCommand(FILE_MANAGER_CANDIDATES);
    if (!cmd) return NextResponse.json({ error: "no_files" }, { status: 400 });
    const child = spawn(cmd, [p.path], { detached: true, stdio: "ignore" });
    child.on("error", () => {});
    child.unref();
    return NextResponse.json({ ok: true, launcher: cmd });
  }

  const launcherId = typeof body.launcherId === "string" ? body.launcherId : "vscode";
  const launcher = getLaunchers().find((l) => l.id === launcherId) ?? getLaunchers()[0];
  if (!launcher) return NextResponse.json({ error: "launcher_not_found" }, { status: 404 });
  try {
    const child = spawn(launcher.command, [p.path], { detached: true, stdio: "ignore" });
    child.on("error", () => {}); // команда не найдена — не роняем сервер
    child.unref();
    return NextResponse.json({ ok: true, launcher: launcher.name });
  } catch {
    return NextResponse.json({ error: "launch_failed" }, { status: 500 });
  }
}