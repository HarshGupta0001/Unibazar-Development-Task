import { NextResponse } from "next/server";
import { z } from "zod";
import { syncMarketplaceOrders } from "@/services/sync";

export const dynamic = "force-dynamic";

const SyncBodySchema = z
  .object({
    forceFullSync: z.boolean().optional(),
    sellerAccountId: z.string().optional(),
  })
  .optional();

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = SyncBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sync options" }, { status: 400 });
    }

    const result = await syncMarketplaceOrders("FLIPKART", parsed.data ?? {});
    const status = result.log.status === "FAILED" ? 502 : 200;
    return NextResponse.json(result, { status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Flipkart sync failed" },
      { status: 500 }
    );
  }
}
