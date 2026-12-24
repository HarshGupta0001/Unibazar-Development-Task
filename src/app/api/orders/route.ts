import { NextResponse } from "next/server";
import { getRepository } from "@/lib/database";
import type { Marketplace, NormalizedOrderStatus } from "@/lib/types/domain";

export const dynamic = "force-dynamic";

const VALID_MARKETPLACES = new Set<Marketplace>(["AMAZON", "FLIPKART"]);
const VALID_STATUSES = new Set<NormalizedOrderStatus>([
  "PENDING",
  "NEW",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
  "UNKNOWN",
]);

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const mpParam = url.searchParams.get("marketplace")?.toUpperCase() as
      | Marketplace
      | undefined;
    const statusParam = url.searchParams.get("status")?.toUpperCase() as
      | NormalizedOrderStatus
      | undefined;
    const search = url.searchParams.get("search") ?? undefined;

    const repo = getRepository();
    const orders = await repo.listOrders({
      marketplace:
        mpParam && VALID_MARKETPLACES.has(mpParam) ? mpParam : undefined,
      status: statusParam && VALID_STATUSES.has(statusParam) ? statusParam : undefined,
      search,
    });

    return NextResponse.json({ orders, total: orders.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders" },
      { status: 500 }
    );
  }
}
