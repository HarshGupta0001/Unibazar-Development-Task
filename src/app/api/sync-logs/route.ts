import { NextResponse } from "next/server";
import { getRepository } from "@/lib/database";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limitRaw = Number(url.searchParams.get("limit") ?? "25");
    const limit = Number.isFinite(limitRaw)
      ? Math.min(100, Math.max(1, Math.floor(limitRaw)))
      : 25;

    const repo = getRepository();
    const [logs, syncStates] = await Promise.all([
      repo.listSyncLogs(limit),
      repo.getSyncStates(),
    ]);

    return NextResponse.json({ logs, syncStates });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load sync logs" },
      { status: 500 }
    );
  }
}
