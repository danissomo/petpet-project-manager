import { NextResponse } from "next/server";
import { getVaultPath, setVaultPath } from "@/lib/obsidian";

/** Настройка пути к vault Obsidian. */
export async function GET() {
  const vault = getVaultPath();
  return NextResponse.json({ vault, configured: Boolean(vault) });
}

export async function PUT(req: Request) {
  const body = await req.json();
  const vault = typeof body.vault === "string" ? body.vault.trim() : "";
  setVaultPath(vault); // пустая строка очищает настройку
  const current = getVaultPath();
  return NextResponse.json({ vault: current, configured: Boolean(current) });
}