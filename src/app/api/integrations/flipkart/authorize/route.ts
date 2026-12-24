import { NextResponse } from "next/server";
import { flipkartOAuth } from "@/integrations/flipkart";
import { hasFlipkartAppCredentials } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!hasFlipkartAppCredentials()) {
    return NextResponse.json(
      {
        error:
          "Flipkart Third-Party Application credentials (FLIPKART_CLIENT_ID / FLIPKART_CLIENT_SECRET) are not configured.",
        configured: false,
      },
      { status: 400 }
    );
  }

  try {
    const { url } = flipkartOAuth.buildAuthorizationUrl();
    const accept = req.headers.get("accept") ?? "";
    const wantJson = new URL(req.url).searchParams.get("format") === "json";

    if (wantJson || accept.includes("application/json")) {
      return NextResponse.json({ authorizeUrl: url });
    }
    return NextResponse.redirect(url);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build OAuth URL" },
      { status: 500 }
    );
  }
}
