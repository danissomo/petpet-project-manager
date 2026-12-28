import { NextResponse } from "next/server";

/** Информация о версии приложения и репозитории (для футера UI). */
export async function GET() {
  return NextResponse.json({
    version: process.env.npm_package_version ?? "0.1.0",
    repo: "https://github.com/danissomo/petpet-project-manager",
    platform: process.platform,
  });
}