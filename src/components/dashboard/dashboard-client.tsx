"use client";

import * as React from "react";
import {
  Activity,
  AlertCircle,
  Boxes,
  CheckCircle2,
  Database,
  ExternalLink,
  Layers,
  Loader2,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  Marketplace,
  NormalizedOrder,
  OverviewStats,
  ProductCategory,
  ProductWithListings,
  SyncLogRecord,
} from "@/lib/types/domain";
import { formatDateTime } from "@/lib/utils";
import type { CategoryMappingSchema } from "@/services/product-mapping/schemas";
import { OrdersPanel } from "./orders-panel";
import { ProductMappingPanel } from "./product-mapping-panel";
import { ConnectionStatusBadge } from "./status-badges";
import { SyncActivityPanel } from "./sync-activity-panel";

type SyncAction = "AMAZON" | "FLIPKART" | "ALL" | null;

interface FeedbackBanner {
  type: "success" | "error" | "info";
  message: string;
}

export function DashboardClient() {
  const [overview, setOverview] = React.useState<OverviewStats | null>(null);
  const [orders, setOrders] = React.useState<NormalizedOrder[]>([]);
  const [logs, setLogs] = React.useState<SyncLogRecord[]>([]);
  const [products, setProducts] = React.useState<ProductWithListings[]>([]);
  const [schemas, setSchemas] = React.useState<
    Record<ProductCategory, CategoryMappingSchema> | null
  >(null);

  const [loadingInitial, setLoadingInitial] = React.useState(true);
  const [ordersLoading, setOrdersLoading] = React.useState(false);
  const [syncing, setSyncing] = React.useState<SyncAction>(null);
  const [connecting, setConnecting] = React.useState<Marketplace | null>(null);
  const [forceFullSync, setForceFullSync] = React.useState(false);
  const [banner, setBanner] = React.useState<FeedbackBanner | null>(null);

  const [marketplaceFilter, setMarketplaceFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");

  const loadOrders = React.useCallback(
    async (opts?: { mp?: string; status?: string; search?: string }) => {
      setOrdersLoading(true);
      try {
        const params = new URLSearchParams();
        const mp = opts?.mp ?? marketplaceFilter;
        const st = opts?.status ?? statusFilter;
        const q = opts?.search ?? searchQuery;
        if (mp) params.set("marketplace", mp);
        if (st) params.set("status", st);
        if (q.trim()) params.set("search", q.trim());

        const res = await fetch(`/api/orders?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok) setOrders(data.orders ?? []);
      } finally {
        setOrdersLoading(false);
      }
    },
    [marketplaceFilter, statusFilter, searchQuery]
  );

  const loadProducts = React.useCallback(async () => {
    const res = await fetch("/api/products", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) {
      setProducts(data.products ?? []);
      if (data.schemas) setSchemas(data.schemas);
    }
  }, []);

  const loadAllData = React.useCallback(async () => {
    const [ovRes, logRes] = await Promise.all([
      fetch("/api/overview", { cache: "no-store" }),
      fetch("/api/sync-logs?limit=25", { cache: "no-store" }),
    ]);
    if (ovRes.ok) setOverview(await ovRes.json());
    if (logRes.ok) {
      const logData = await logRes.json();
      setLogs(logData.logs ?? []);
    }
    await Promise.all([loadOrders(), loadProducts()]);
  }, [loadOrders, loadProducts]);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await loadAllData();
        const params = new URLSearchParams(window.location.search);
        const oauthStatus = params.get("flipkart_oauth");
        const message = params.get("message");
        if (mounted && oauthStatus && message) {
          setBanner({
            type: oauthStatus === "connected" ? "success" : "error",
            message,
          });
          window.history.replaceState({}, "", "/");
        }
      } finally {
        if (mounted) setLoadingInitial(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadAllData]);

  React.useEffect(() => {
    if (loadingInitial) return;
    const handle = setTimeout(() => {
      void loadOrders({
        mp: marketplaceFilter,
        status: statusFilter,
        search: searchQuery,
      });
    }, 150);
    return () => clearTimeout(handle);
  }, [marketplaceFilter, statusFilter, searchQuery, loadingInitial, loadOrders]);

  async function handleSync(target: "AMAZON" | "FLIPKART" | "ALL") {
    setSyncing(target);
    setBanner(null);
    const endpoint =
      target === "AMAZON"
        ? "/api/sync/amazon"
        : target === "FLIPKART"
          ? "/api/sync/flipkart"
          : "/api/sync/all";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceFullSync }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          message: data.message ?? data.error ?? "Synchronization failed.",
        });
      } else {
        setBanner({
          type: "success",
          message: data.message ?? "Synchronization completed.",
        });
      }
      await loadAllData();
    } catch (err) {
      setBanner({
        type: "error",
        message: err instanceof Error ? err.message : "Network error during sync",
      });
    } finally {
      setSyncing(null);
    }
  }

  async function handleConnectionAction(
    marketplace: Marketplace,
    action: "connect" | "disconnect"
  ) {
    setConnecting(marketplace);
    setBanner(null);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketplace, action }),
      });
      if (!res.ok) {
        const data = await res.json();
        setBanner({ type: "error", message: data.error ?? "Failed to update connection" });
      } else {
        setBanner({
          type: "info",
          message: `${marketplace === "AMAZON" ? "Amazon India" : "Flipkart"} marked as ${action === "connect" ? "connected" : "disconnected"}.`,
        });
        await loadAllData();
      }
    } finally {
      setConnecting(null);
    }
  }

  const kpis = [
    { label: "Total Orders", value: overview?.totalOrders ?? 0 },
    { label: "Amazon Orders", value: overview?.amazonOrders ?? 0 },
    { label: "Flipkart Orders", value: overview?.flipkartOrders ?? 0 },
    {
      label: "New Orders",
      value: overview?.newOrders ?? 0,
      accent: "text-blue-700",
    },
    {
      label: "Last Successful Sync",
      value: overview?.lastSuccessfulSyncAt
        ? formatDateTime(overview.lastSuccessfulSyncAt)
        : "Never",
      isText: true,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                Unibazar Seller Hub
              </h1>
              <p className="text-xs text-slate-500">
                Amazon India SP-API &amp; Flipkart Seller API v3 Integration
                Prototype
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {overview?.isAnyMockMode && (
              <Badge variant="amber">
                Mock Mode Active (Add .env keys for live API)
              </Badge>
            )}
            <Badge variant="default" className="gap-1">
              <Database className="h-3 w-3" />
              {overview?.storageMode === "prisma"
                ? "PostgreSQL (Prisma)"
                : "No-DB Memory Mode"}
            </Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {banner && (
          <div
            className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : banner.type === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-blue-200 bg-blue-50 text-blue-800"
            }`}
          >
            <div className="flex items-start gap-2">
              {banner.type === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{banner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-[11px] font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {kpis.map((kpi) => (
            <Card key={kpi.label}>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500">{kpi.label}</div>
                <div
                  className={`mt-1.5 font-semibold ${
                    kpi.isText
                      ? "text-sm text-slate-900"
                      : `text-2xl tabular-nums ${kpi.accent ?? "text-slate-900"}`
                  }`}
                >
                  {loadingInitial ? "-" : kpi.value}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {(overview?.connections ?? []).map((conn) => {
              const isConnected =
                conn.status === "CONNECTED" || conn.status === "MOCK_CONNECTED";
              return (
                <Card key={conn.marketplace}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle>{conn.displayName}</CardTitle>
                      <ConnectionStatusBadge status={conn.status} />
                    </div>
                    <CardDescription className="font-mono text-[11px]">
                      {conn.endpoint}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={conn.mode === "live" ? "green" : "amber"}>
                        {conn.mode === "live" ? "Live API Mode" : "Mock Mode"}
                      </Badge>
                      <Badge variant="default">{conn.scopes}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {conn.modeReason}
                    </p>
                    {conn.lastError && (
                      <div className="rounded bg-red-50 p-2 text-[11px] text-red-700">
                        {conn.lastError}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {conn.marketplace === "FLIPKART" &&
                        conn.oauthAuthorizeAvailable && (
                          <Button variant="outline" size="sm" asChild>
                            <a href="/api/integrations/flipkart/authorize">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Authorize OAuth
                            </a>
                          </Button>
                        )}
                      <Button
                        variant={isConnected ? "secondary" : "default"}
                        size="sm"
                        disabled={connecting === conn.marketplace}
                        onClick={() =>
                          handleConnectionAction(
                            conn.marketplace,
                            isConnected ? "disconnect" : "connect"
                          )
                        }
                      >
                        {connecting === conn.marketplace
                          ? "Updating..."
                          : isConnected
                            ? "Disconnect"
                            : "Connect"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Sync Controls</CardTitle>
              <CardDescription>
                Trigger incremental order sync using per-marketplace cursors
                with overlap window protection.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button
                className="w-full"
                disabled={syncing !== null}
                onClick={() => handleSync("ALL")}
              >
                {syncing === "ALL" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Sync All Marketplaces
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={syncing !== null}
                  onClick={() => handleSync("AMAZON")}
                >
                  {syncing === "AMAZON" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Fetch Amazon
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={syncing !== null}
                  onClick={() => handleSync("FLIPKART")}
                >
                  {syncing === "FLIPKART" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Fetch Flipkart
                </Button>
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceFullSync}
                  onChange={(e) => setForceFullSync(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
                Force full lookback (ignore saved cursor)
              </label>
            </CardContent>
          </Card>
        </section>

        <Tabs defaultValue="orders">
          <TabsList>
            <TabsTrigger value="orders">
              <ShoppingBag className="h-4 w-4" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="sync">
              <Activity className="h-4 w-4" />
              Sync Activity
            </TabsTrigger>
            <TabsTrigger value="products">
              <Boxes className="h-4 w-4" />
              Product Mapping
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders">
            <OrdersPanel
              orders={orders}
              loading={ordersLoading && loadingInitial}
              marketplaceFilter={marketplaceFilter}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              onMarketplaceFilterChange={setMarketplaceFilter}
              onStatusFilterChange={setStatusFilter}
              onSearchChange={setSearchQuery}
            />
          </TabsContent>

          <TabsContent value="sync">
            <SyncActivityPanel
              latestSummary={
                overview?.latestSyncSummary ?? {
                  totalFetched: 0,
                  newRecords: 0,
                  updatedRecords: 0,
                  duplicateSkipped: 0,
                  failedRecords: 0,
                  lastSyncAt: null,
                  lastMarketplace: null,
                  lastMode: null,
                  lastStatus: null,
                }
              }
              syncStates={overview?.syncStates ?? []}
              logs={logs}
            />
          </TabsContent>

          <TabsContent value="products">
            {schemas ? (
              <ProductMappingPanel
                products={products}
                schemas={schemas}
                onRefresh={loadProducts}
              />
            ) : (
              <Card>
                <CardContent className="py-10 text-center text-xs text-slate-500">
                  Loading product mapping schemas...
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
