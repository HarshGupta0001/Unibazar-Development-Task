import { getEnv, hasFlipkartAppCredentials } from "@/lib/config/env";
import {
  MarketplaceApiError,
  MarketplaceAuthError,
  fetchWithRetry,
  readJsonSafe,
} from "@/lib/errors/marketplace-error";
import { signOAuthState, verifyOAuthState } from "@/lib/security/encryption";
import type { FlipkartTokenBundle } from "./types";

interface FlipkartOAuthTokenResponse {
  access_token?: string;
  token_type?: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_token_expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface CachedToken {
  bundle: FlipkartTokenBundle;
  expiresAtMs: number;
}

const EXPIRY_BUFFER_MS = 120_000;

class FlipkartOAuthManager {
  private cache = new Map<string, CachedToken>();

  public buildAuthorizationUrl(sellerAccountId?: string): {
    url: string;
    state: string;
  } {
    const env = getEnv();
    if (!env.FLIPKART_CLIENT_ID) {
      throw new MarketplaceAuthError(
        "FLIPKART",
        "FLIPKART_CLIENT_ID is required to generate the Flipkart OAuth authorization URL",
        { code: "MISSING_CLIENT_ID", statusCode: 400 }
      );
    }

    const state = signOAuthState({
      marketplace: "FLIPKART",
      sellerAccountId: sellerAccountId ?? env.FLIPKART_SELLER_ACCOUNT_ID,
      nonce: Math.random().toString(36).slice(2, 12),
      ts: String(Date.now()),
    });

    const base = env.FLIPKART_OAUTH_BASE_URL.replace(/\/$/, "");
    const url = new URL(`${base}/authorize`);
    url.searchParams.set("client_id", env.FLIPKART_CLIENT_ID);
    url.searchParams.set("redirect_uri", env.FLIPKART_REDIRECT_URI);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", env.FLIPKART_OAUTH_SCOPE);
    url.searchParams.set("state", state);

    return { url: url.toString(), state };
  }

  public verifyState(state: string): { sellerAccountId: string } | null {
    const decoded = verifyOAuthState(state);
    if (!decoded || decoded.marketplace !== "FLIPKART") return null;
    const ts = Number(decoded.ts);
    if (Number.isNaN(ts) || Date.now() - ts > 15 * 60_000) return null;
    return { sellerAccountId: decoded.sellerAccountId };
  }

  private buildBasicAuthHeader(): string {
    const env = getEnv();
    if (!hasFlipkartAppCredentials(env)) {
      throw new MarketplaceAuthError(
        "FLIPKART",
        "Missing FLIPKART_CLIENT_ID or FLIPKART_CLIENT_SECRET for HTTP Basic Auth",
        { code: "MISSING_CREDENTIALS", statusCode: 400 }
      );
    }
    const creds = Buffer.from(
      `${env.FLIPKART_CLIENT_ID}:${env.FLIPKART_CLIENT_SECRET}`,
      "utf8"
    ).toString("base64");
    return `Basic ${creds}`;
  }

  private toBundle(payload: FlipkartOAuthTokenResponse, fallbackRefreshToken?: string): FlipkartTokenBundle {
    const expiresInSec = typeof payload.expires_in === "number" ? payload.expires_in : 3600;
    const refreshExpiresInSec =
      typeof payload.refresh_token_expires_in === "number"
        ? payload.refresh_token_expires_in
        : undefined;

    return {
      accessToken: payload.access_token!,
      refreshToken: payload.refresh_token ?? fallbackRefreshToken,
      tokenType: payload.token_type ?? "bearer",
      expiresInSec,
      refreshTokenExpiresInSec: refreshExpiresInSec,
      scope: payload.scope,
      expiresAt: new Date(Date.now() + expiresInSec * 1000).toISOString(),
      refreshTokenExpiresAt: refreshExpiresInSec
        ? new Date(Date.now() + refreshExpiresInSec * 1000).toISOString()
        : undefined,
    };
  }

  public async exchangeAuthorizationCode(code: string): Promise<FlipkartTokenBundle> {
    const env = getEnv();
    const base = env.FLIPKART_OAUTH_BASE_URL.replace(/\/$/, "");
    const url = new URL(`${base}/token`);
    url.searchParams.set("grant_type", "authorization_code");
    url.searchParams.set("code", code);
    url.searchParams.set("redirect_uri", env.FLIPKART_REDIRECT_URI);

    const response = await fetchWithRetry({
      marketplace: "FLIPKART",
      url: url.toString(),
      init: {
        method: "POST",
        headers: {
          Authorization: this.buildBasicAuthHeader(),
          Accept: "application/json",
        },
      },
      timeoutMs: env.API_TIMEOUT_MS,
      maxRetries: Math.min(2, env.API_MAX_RETRIES),
    });

    const payload = (await readJsonSafe(response)) as FlipkartOAuthTokenResponse | null;
    if (!response.ok || !payload?.access_token) {
      throw new MarketplaceAuthError(
        "FLIPKART",
        payload?.error_description ||
          payload?.error ||
          `Flipkart authorization_code exchange failed (HTTP ${response.status})`,
        { statusCode: response.status, code: payload?.error ?? "OAUTH_EXCHANGE_FAILED" }
      );
    }

    const bundle = this.toBundle(payload);
    this.cache.set(env.FLIPKART_SELLER_ACCOUNT_ID, {
      bundle,
      expiresAtMs: Date.parse(bundle.expiresAt),
    });
    return bundle;
  }

  public async refreshAccessToken(
    refreshToken: string,
    sellerAccountId?: string
  ): Promise<FlipkartTokenBundle> {
    const env = getEnv();
    const base = env.FLIPKART_OAUTH_BASE_URL.replace(/\/$/, "");
    const url = new URL(`${base}/token`);
    url.searchParams.set("grant_type", "refresh_token");
    url.searchParams.set("refresh_token", refreshToken);

    const response = await fetchWithRetry({
      marketplace: "FLIPKART",
      url: url.toString(),
      init: {
        method: "POST",
        headers: {
          Authorization: this.buildBasicAuthHeader(),
          Accept: "application/json",
        },
      },
      timeoutMs: env.API_TIMEOUT_MS,
      maxRetries: Math.min(2, env.API_MAX_RETRIES),
    });

    const payload = (await readJsonSafe(response)) as FlipkartOAuthTokenResponse | null;
    if (!response.ok || !payload?.access_token) {
      const msg =
        payload?.error_description ||
        payload?.error ||
        `Flipkart refresh_token exchange failed (HTTP ${response.status})`;
      if (response.status === 400 || response.status === 401) {
        throw new MarketplaceAuthError("FLIPKART", msg, {
          statusCode: response.status,
          code: payload?.error ?? "REFRESH_FAILED",
        });
      }
      throw new MarketplaceApiError({
        marketplace: "FLIPKART",
        code: payload?.error ?? "OAUTH_REFRESH_ERROR",
        message: msg,
        statusCode: response.status,
        retryable: response.status >= 500 || response.status === 429,
      });
    }

    const bundle = this.toBundle(payload, refreshToken);
    const key = sellerAccountId ?? env.FLIPKART_SELLER_ACCOUNT_ID;
    this.cache.set(key, {
      bundle,
      expiresAtMs: Date.parse(bundle.expiresAt),
    });
    return bundle;
  }

  public async getValidAccessToken(options: {
    sellerAccountId?: string;
    storedAccessToken?: string | null;
    storedRefreshToken?: string | null;
    forceRefresh?: boolean;
    onTokensRefreshed?: (tokens: FlipkartTokenBundle) => Promise<void>;
  }): Promise<string> {
    const env = getEnv();
    const accountKey = options.sellerAccountId ?? env.FLIPKART_SELLER_ACCOUNT_ID;

    const cached = this.cache.get(accountKey);
    if (
      !options.forceRefresh &&
      cached &&
      cached.expiresAtMs - EXPIRY_BUFFER_MS > Date.now()
    ) {
      return cached.bundle.accessToken;
    }

    const directAccessToken = options.storedAccessToken ?? env.FLIPKART_ACCESS_TOKEN;
    if (!options.forceRefresh && directAccessToken) {
      return directAccessToken;
    }

    const refreshToken = options.storedRefreshToken ?? env.FLIPKART_REFRESH_TOKEN;
    if (refreshToken && hasFlipkartAppCredentials(env)) {
      const refreshed = await this.refreshAccessToken(refreshToken, accountKey);
      if (options.onTokensRefreshed) {
        await options.onTokensRefreshed(refreshed);
      }
      return refreshed.accessToken;
    }

    throw new MarketplaceAuthError(
      "FLIPKART",
      "No valid Flipkart access token or refresh token available. Authorize via OAuth or configure FLIPKART_ACCESS_TOKEN / FLIPKART_REFRESH_TOKEN.",
      { code: "MISSING_TOKEN", statusCode: 401 }
    );
  }

  public invalidate(sellerAccountId?: string): void {
    const env = getEnv();
    this.cache.delete(sellerAccountId ?? env.FLIPKART_SELLER_ACCOUNT_ID);
  }
}

export const flipkartOAuth = new FlipkartOAuthManager();
