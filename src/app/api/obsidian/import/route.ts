import { NextResponse } from "next/server";
import { getVaultPath, importNotes } from "@/lib/obsidian";

/** Импорт заметок из `<vault>/PPM/**.md` в базу данных. */
export async function POST() {
  const vault = getVaultPath();
  if (!vault) return NextResponse.json({ error: "vault_not_set" }, { status: 400 });
  const result = importNotes(vault);
  return NextResponse.json({ ok: true, ...result });
}