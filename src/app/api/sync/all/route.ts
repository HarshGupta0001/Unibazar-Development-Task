import { NextResponse } from "next/server";
import { z } from "zod";
import { syncAllMarketplaces } from "@/services/sync";

export const dynamic = "force-dynamic";

const SyncBodySchema = z
  .object({
    forceFullSync: z.boolean().optional(),
  })
  .optional();

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = SyncBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sync options" }, { status: 400 });
    }

    const results = await syncAllMarketplaces(parsed.data ?? {});
    const bothFailed =
      results.amazon.log.status === "FAILED" &&
      results.flipkart.log.status === "FAILED";

    return NextResponse.json(
      {
        ...results,
        message: `${results.amazon.message} | ${results.flipkart.message}`,
      },
      { status: bothFailed ? 502 : 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync all failed" },
      { status: 500 }
    );
  }
}
