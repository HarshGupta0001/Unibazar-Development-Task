"use client";

import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  OverviewStats,
  SyncLogRecord,
  SyncStateRecord,
} from "@/lib/types/domain";
import { formatDateTime } from "@/lib/utils";
import { MarketplaceBadge, SyncStatusBadge } from "./status-badges";

interface SyncActivityPanelProps {
  latestSummary: OverviewStats["latestSyncSummary"];
  syncStates: SyncStateRecord[];
  logs: SyncLogRecord[];
}

export function SyncActivityPanel({
  latestSummary,
  syncStates,
  logs,
}: SyncActivityPanelProps) {
  const summaryMetrics = [
    { label: "Total Fetched", value: latestSummary.totalFetched },
    { label: "New Records", value: latestSummary.newRecords, accent: "text-blue-700" },
    { label: "Updated Records", value: latestSummary.updatedRecords, accent: "text-indigo-700" },
    { label: "Duplicate Skipped", value: latestSummary.duplicateSkipped, accent: "text-slate-700" },
    {
      label: "Failed Records",
      value: latestSummary.failedRecords,
      accent: latestSummary.failedRecords > 0 ? "text-red-600" : "text-slate-700",
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Latest Sync Summary</CardTitle>
              <CardDescription>
                Metrics from the most recent synchronization run (idempotent
                SHA-256 hash comparison prevents duplicates).
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>Last sync: {formatDateTime(latestSummary.lastSyncAt)}</span>
              {latestSummary.lastStatus && (
                <SyncStatusBadge status={latestSummary.lastStatus} />
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {summaryMetrics.map((m) => (
              <div
                key={m.label}
                className="rounded-md border border-slate-200 bg-slate-50/60 p-3"
              >
                <div className="text-[11px] text-slate-500">{m.label}</div>
                <div
                  className={`mt-1 text-2xl font-semibold tabular-nums ${m.accent ?? "text-slate-900"}`}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Incremental Sync Cursors</CardTitle>
          <CardDescription>
            Maintained independently per marketplace and seller account. Cursors
            advance only after successful batch processing; an overlap window
            prevents missing delayed updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {syncStates.length === 0 ? (
            <p className="text-xs text-slate-500">
              No sync cursors initialized yet. Run a sync to establish the
              baseline timestamp.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {syncStates.map((state) => (
                <div
                  key={`${state.marketplace}:${state.sellerAccountId}`}
                  className="rounded-md border border-slate-200 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MarketplaceBadge marketplace={state.marketplace} />
                      <span className="font-mono text-[11px] text-slate-500">
                        {state.sellerAccountId}
                      </span>
                    </div>
                    <SyncStatusBadge status={state.lastStatus} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Cursor (Last Success)</span>
                      <div className="font-medium text-slate-900">
                        {formatDateTime(state.lastSuccessfulSyncAt)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Overlap Window</span>
                      <div className="font-medium text-slate-900">
                        {state.overlapMinutes} minutes
                      </div>
                    </div>
                  </div>
                  {state.lastError && (
                    <div className="mt-2 flex items-start gap-1.5 rounded bg-red-50 p-2 text-[11px] text-red-700">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{state.lastError}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sync History</CardTitle>
          <CardDescription>
            Audit log of manual incremental and full resync runs.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <div className="border-t border-slate-100 px-5 py-10 text-center text-xs text-slate-500">
              No synchronization runs recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-slate-100">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="bg-slate-50/80 font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Timestamp</th>
                    <th className="px-3 py-2.5">Marketplace</th>
                    <th className="px-3 py-2.5">Type / Mode</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Fetched</th>
                    <th className="px-3 py-2.5 text-right">New</th>
                    <th className="px-3 py-2.5 text-right">Updated</th>
                    <th className="px-3 py-2.5 text-right">Skipped</th>
                    <th className="px-3 py-2.5 text-right">Failed</th>
                    <th className="px-5 py-2.5">Cursor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 whitespace-nowrap">
                        {formatDateTime(log.completedAt ?? log.startedAt)}
                      </td>
                      <td className="px-3 py-2.5">
                        <MarketplaceBadge marketplace={log.marketplace} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="capitalize">{log.syncType}</span>
                          <Badge variant={log.mode === "live" ? "green" : "amber"}>
                            {log.mode === "live" ? "Live" : "Mock"}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <SyncStatusBadge status={log.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {log.totalFetched}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-blue-700">
                        {log.newRecords}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-indigo-700">
                        {log.updatedRecords}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                        {log.duplicateSkipped}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right tabular-nums ${log.failedRecords > 0 ? "font-medium text-red-600" : "text-slate-500"}`}
                      >
                        {log.failedRecords}
                      </td>
                      <td className="px-5 py-2.5">
                        {log.cursorAdvanced ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Advanced
                          </span>
                        ) : (
                          <span className="text-slate-400">Held</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
