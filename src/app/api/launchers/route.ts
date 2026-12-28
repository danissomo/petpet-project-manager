import { NextResponse } from "next/server";
import { getDb, getLaunchers, saveLaunchers } from "@/lib/db";

export async function GET() {
  return NextResponse.json({ launchers: getLaunchers() });
}

export async function PUT(req: Request) {
  const body = await req.json();
  if (!Array.isArray(body.launchers)) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }
  const launchers = body.launchers
    .filter((l: unknown) => {
      const x = l as { id?: string; name?: string; command?: string };
      return x && typeof x.id === "string" && typeof x.name === "string" && typeof x.command === "string";
    })
    .map((l: { id: string; name: string; command: string }) => ({
      id: l.id,
      name: l.name.trim(),
      command: l.command.trim(),
    }));
  saveLaunchers(launchers);
  return NextResponse.json({ launchers });
}