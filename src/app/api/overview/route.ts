import { NextResponse } from "next/server";
import { getRepository } from "@/lib/database";
import type { OverviewStats } from "@/lib/types/domain";
import { getPublicConnections } from "@/services/sync";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const repo = getRepository();
    const [orders, connections, syncStates, syncLogs] = await Promise.all([
      repo.listOrders(),
      getPublicConnections(repo),
      repo.getSyncStates(),
      repo.listSyncLogs(10),
    ]);

    const amazonOrders = orders.filter((o) => o.marketplace === "AMAZON").length;
    const flipkartOrders = orders.filter((o) => o.marketplace === "FLIPKART").length;
    const newOrders = orders.filter((o) => o.orderStatus === "NEW").length;

    const latestCursorTimestamps = syncStates
      .map((s) => s.lastSuccessfulSyncAt)
      .filter((t): t is string => Boolean(t))
      .sort((a, b) => Date.parse(b) - Date.parse(a));

    const latestLog = syncLogs[0] ?? null;

    const overview: OverviewStats = {
      totalOrders: orders.length,
      amazonOrders,
      flipkartOrders,
      newOrders,
      lastSuccessfulSyncAt: latestCursorTimestamps[0] ?? null,
      storageMode: repo.mode,
      isAnyMockMode: connections.some((c) => c.mode === "mock"),
      connections,
      syncStates,
      latestSyncSummary: latestLog
        ? {
            totalFetched: latestLog.totalFetched,
            newRecords: latestLog.newRecords,
            updatedRecords: latestLog.updatedRecords,
            duplicateSkipped: latestLog.duplicateSkipped,
            failedRecords: latestLog.failedRecords,
            lastSyncAt: latestLog.completedAt ?? latestLog.startedAt,
            lastMarketplace: latestLog.marketplace,
            lastMode: latestLog.mode,
            lastStatus: latestLog.status,
          }
        : {
            totalFetched: 0,
            newRecords: 0,
            updatedRecords: 0,
            duplicateSkipped: 0,
            failedRecords: 0,
            lastSyncAt: null,
            lastMarketplace: null,
            lastMode: null,
            lastStatus: null,
          },
    };

    return NextResponse.json(overview);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load overview" },
      { status: 500 }
    );
  }
}
