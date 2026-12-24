import { getEnv, hasAmazonCredentials } from "@/lib/config/env";
import {
  MarketplaceApiError,
  MarketplaceAuthError,
  fetchWithRetry,
  readJsonSafe,
} from "@/lib/errors/marketplace-error";

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
  tokenType: string;
}

interface LwaTokenResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

const EXPIRY_BUFFER_MS = 60_000;

class AmazonLwaAuthManager {
  private cache = new Map<string, CachedToken>();

  public async getAccessToken(options?: {
    sellerAccountId?: string;
    forceRefresh?: boolean;
  }): Promise<string> {
    const env = getEnv();
    const accountKey = options?.sellerAccountId ?? env.AMAZON_SELLER_ACCOUNT_ID;

    if (!hasAmazonCredentials(env)) {
      throw new MarketplaceAuthError(
        "AMAZON",
        "Missing Amazon LWA credentials (AMAZON_LWA_CLIENT_ID, AMAZON_LWA_CLIENT_SECRET, AMAZON_LWA_REFRESH_TOKEN)",
        { code: "MISSING_CREDENTIALS", statusCode: 400 }
      );
    }

    const cached = this.cache.get(accountKey);
    if (
      !options?.forceRefresh &&
      cached &&
      cached.expiresAtMs - EXPIRY_BUFFER_MS > Date.now()
    ) {
      return cached.accessToken;
    }

    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: env.AMAZON_LWA_REFRESH_TOKEN!,
      client_id: env.AMAZON_LWA_CLIENT_ID!,
      client_secret: env.AMAZON_LWA_CLIENT_SECRET!,
    });

    const response = await fetchWithRetry({
      marketplace: "AMAZON",
      url: env.AMAZON_LWA_TOKEN_URL,
      init: {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: body.toString(),
      },
      timeoutMs: env.API_TIMEOUT_MS,
      maxRetries: Math.min(2, env.API_MAX_RETRIES),
    });

    const payload = (await readJsonSafe(response)) as LwaTokenResponse | null;

    if (!response.ok || !payload?.access_token) {
      const errorDesc =
        payload?.error_description ||
        payload?.error ||
        `HTTP ${response.status} while requesting LWA access token`;

      if (response.status === 400 || response.status === 401) {
        throw new MarketplaceAuthError("AMAZON", `Amazon LWA auth failed: ${errorDesc}`, {
          statusCode: response.status,
          code: payload?.error ?? "LWA_AUTH_FAILED",
        });
      }

      throw new MarketplaceApiError({
        marketplace: "AMAZON",
        code: payload?.error ?? "LWA_TOKEN_ERROR",
        message: `Amazon LWA token exchange failed: ${errorDesc}`,
        statusCode: response.status,
        retryable: response.status >= 500 || response.status === 429,
      });
    }

    const expiresInSec = typeof payload.expires_in === "number" ? payload.expires_in : 3600;
    const tokenEntry: CachedToken = {
      accessToken: payload.access_token,
      tokenType: payload.token_type ?? "bearer",
      expiresAtMs: Date.now() + expiresInSec * 1000,
    };

    this.cache.set(accountKey, tokenEntry);
    return tokenEntry.accessToken;
  }

  public invalidate(sellerAccountId?: string): void {
    const env = getEnv();
    this.cache.delete(sellerAccountId ?? env.AMAZON_SELLER_ACCOUNT_ID);
  }

  public getTokenStatus(sellerAccountId?: string): {
    cached: boolean;
    expiresAt: string | null;
  } {
    const env = getEnv();
    const cached = this.cache.get(sellerAccountId ?? env.AMAZON_SELLER_ACCOUNT_ID);
    if (!cached) return { cached: false, expiresAt: null };
    return {
      cached: cached.expiresAtMs - EXPIRY_BUFFER_MS > Date.now(),
      expiresAt: new Date(cached.expiresAtMs).toISOString(),
    };
  }
}

export const amazonLwaAuth = new AmazonLwaAuthManager();
