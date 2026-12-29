import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { exportNote, getVaultPath, obsidianUri } from "@/lib/obsidian";

/** Экспортирует заметку в vault и открывает её в приложении Obsidian (obsidian:// URI). */
export async function POST(req: Request) {
  const body = await req.json();
  const noteId = Number(body.noteId);
  const vault = getVaultPath();
  if (!vault) return NextResponse.json({ error: "vault_not_set" }, { status: 400 });
  const result = exportNote(noteId, vault);
  if (!result) return NextResponse.json({ error: "note_not_found" }, { status: 404 });
  const uri = obsidianUri(vault, result.relativePath);
  try {
    if (process.platform === "win32") {
      const child = spawn("cmd", ["/c", "start", "", uri], { detached: true, stdio: "ignore" });
      child.on("error", () => {}); // URI-протокол недоступен — не роняем сервер
      child.unref();
    } else {
      const opener = process.platform === "darwin" ? "open" : "xdg-open";
      const child = spawn(opener, [uri], { detached: true, stdio: "ignore" });
      child.on("error", () => {});
      child.unref();
    }
  } catch {
    return NextResponse.json({ error: "open_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, uri, file: result.relativePath });
}