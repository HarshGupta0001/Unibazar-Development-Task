import { NextResponse } from "next/server";
import { flipkartOAuth } from "@/integrations/flipkart";
import { getEnv } from "@/lib/config/env";
import { getRepository } from "@/lib/database";
import { encryptSecret } from "@/lib/security/encryption";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const env = getEnv();
  const reqUrl = new URL(req.url);
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const error = reqUrl.searchParams.get("error");
  const errorDescription = reqUrl.searchParams.get("error_description");

  const redirectToApp = (status: string, message?: string) => {
    const target = new URL("/", env.APP_URL);
    target.searchParams.set("flipkart_oauth", status);
    if (message) target.searchParams.set("message", message);
    return NextResponse.redirect(target.toString());
  };

  if (error) {
    return redirectToApp("error", errorDescription ?? error);
  }

  if (!code || !state) {
    return redirectToApp("error", "Missing OAuth code or state parameter.");
  }

  const verifiedState = flipkartOAuth.verifyState(state);
  if (!verifiedState) {
    return redirectToApp("error", "Invalid or expired OAuth state token.");
  }

  try {
    const tokens = await flipkartOAuth.exchangeAuthorizationCode(code);
    const repo = getRepository();

    await repo.upsertConnection({
      marketplace: "FLIPKART",
      sellerAccountId: verifiedState.sellerAccountId,
      displayName: "Flipkart Seller (API v3)",
      status: "CONNECTED",
      mode: "live",
      encryptedAccessToken: encryptSecret(tokens.accessToken),
      encryptedRefreshToken: tokens.refreshToken
        ? encryptSecret(tokens.refreshToken)
        : null,
      tokenExpiresAt: tokens.expiresAt,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt ?? null,
      scopes: tokens.scope ?? env.FLIPKART_OAUTH_SCOPE,
      metadata: { tokenType: tokens.tokenType },
      lastError: null,
      connectedAt: new Date().toISOString(),
    });

    return redirectToApp("connected", "Flipkart seller account authorized successfully.");
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to exchange authorization code";
    return redirectToApp("error", message);
  }
}
