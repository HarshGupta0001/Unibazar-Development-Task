import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, resolveMarketplaceMode } from "@/lib/config/env";
import { getRepository } from "@/lib/database";
import { getPublicConnections } from "@/services/sync";

export const dynamic = "force-dynamic";

const ConnectionActionSchema = z.object({
  marketplace: z.enum(["AMAZON", "FLIPKART"]),
  action: z.enum(["connect", "disconnect"]),
});

export async function GET() {
  try {
    const connections = await getPublicConnections();
    return NextResponse.json({ connections });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load connections" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ConnectionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { marketplace, action } = parsed.data;
    const env = getEnv();
    const repo = getRepository();
    const sellerAccountId =
      marketplace === "AMAZON"
        ? env.AMAZON_SELLER_ACCOUNT_ID
        : env.FLIPKART_SELLER_ACCOUNT_ID;

    const existing = await repo.getConnection(marketplace, sellerAccountId);
    const { mode } = resolveMarketplaceMode(marketplace, {
      env,
      hasStoredFlipkartToken: Boolean(
        existing?.encryptedAccessToken || existing?.encryptedRefreshToken
      ),
    });

    if (action === "disconnect") {
      await repo.upsertConnection({
        marketplace,
        sellerAccountId,
        displayName:
          existing?.displayName ??
          (marketplace === "AMAZON"
            ? "Amazon India (SP-API)"
            : "Flipkart Seller (API v3)"),
        status: "DISCONNECTED",
        mode,
        encryptedAccessToken: null,
        encryptedRefreshToken: null,
        tokenExpiresAt: null,
        refreshTokenExpiresAt: null,
        scopes: existing?.scopes ?? null,
        metadata: existing?.metadata ?? null,
        lastError: null,
        connectedAt: null,
      });
    } else {
      await repo.upsertConnection({
        marketplace,
        sellerAccountId,
        displayName:
          existing?.displayName ??
          (marketplace === "AMAZON"
            ? "Amazon India (SP-API)"
            : "Flipkart Seller (API v3)"),
        status: mode === "live" ? "CONNECTED" : "MOCK_CONNECTED",
        mode,
        encryptedAccessToken: existing?.encryptedAccessToken ?? null,
        encryptedRefreshToken: existing?.encryptedRefreshToken ?? null,
        tokenExpiresAt: existing?.tokenExpiresAt ?? null,
        refreshTokenExpiresAt: existing?.refreshTokenExpiresAt ?? null,
        scopes:
          marketplace === "AMAZON"
            ? "Orders v0 (A21TJRUUN4KGV)"
            : env.FLIPKART_OAUTH_SCOPE,
        metadata: existing?.metadata ?? null,
        lastError: null,
        connectedAt: new Date().toISOString(),
      });
    }

    const connections = await getPublicConnections(repo);
    return NextResponse.json({ connections });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update connection" },
      { status: 500 }
    );
  }
}
