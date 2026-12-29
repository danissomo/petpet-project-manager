import { NextResponse } from "next/server";
import { exportAllNotes, getVaultPath } from "@/lib/obsidian";

/** Экспорт заметок в vault. Тело: { projectId?: number } — только заметки проекта. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { projectId?: number | string };
  const projectId =
    typeof body.projectId === "number" ? body.projectId : Number(body.projectId ?? NaN);
  const vault = getVaultPath();
  if (!vault) return NextResponse.json({ error: "vault_not_set" }, { status: 400 });
  const exported = exportAllNotes(vault, Number.isFinite(projectId) && projectId > 0 ? projectId : undefined);
  return NextResponse.json({ ok: true, exported, vault });
}