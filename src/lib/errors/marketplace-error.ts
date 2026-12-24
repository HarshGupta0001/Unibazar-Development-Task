import type { Marketplace } from "@/lib/types/domain";
import { sleep } from "@/lib/utils";

export class MarketplaceApiError extends Error {
  public readonly marketplace: Marketplace;
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly retryable: boolean;
  public readonly retryAfterMs?: number;
  public readonly details?: Record<string, unknown>;

  constructor(params: {
    marketplace: Marketplace;
    code: string;
    message: string;
    statusCode?: number;
    retryable?: boolean;
    retryAfterMs?: number;
    details?: Record<string, unknown>;
    cause?: unknown;
  }) {
    super(params.message, params.cause ? { cause: params.cause } : undefined);
    this.name = "MarketplaceApiError";
    this.marketplace = params.marketplace;
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.retryable = Boolean(params.retryable);
    this.retryAfterMs = params.retryAfterMs;
    this.details = params.details;
  }
}

export class MarketplaceAuthError extends MarketplaceApiError {
  constructor(
    marketplace: Marketplace,
    message: string,
    options?: { statusCode?: number; code?: string; details?: Record<string, unknown> }
  ) {
    super({
      marketplace,
      code: options?.code ?? "AUTH_ERROR",
      message,
      statusCode: options?.statusCode ?? 401,
      retryable: false,
      details: options?.details,
    });
    this.name = "MarketplaceAuthError";
  }
}

export class MarketplaceRateLimitError extends MarketplaceApiError {
  constructor(
    marketplace: Marketplace,
    message: string,
    retryAfterMs?: number,
    details?: Record<string, unknown>
  ) {
    super({
      marketplace,
      code: "RATE_LIMITED",
      message,
      statusCode: 429,
      retryable: true,
      retryAfterMs,
      details,
    });
    this.name = "MarketplaceRateLimitError";
  }
}

export function parseRetryAfterMs(headers: Headers): number | undefined {
  const retryAfter = headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (!Number.isNaN(seconds) && seconds >= 0) {
      return Math.ceil(seconds * 1000);
    }
    const dateMs = Date.parse(retryAfter);
    if (!Number.isNaN(dateMs)) {
      return Math.max(0, dateMs - Date.now());
    }
  }
  const amazonRateLimit = headers.get("x-amzn-ratelimit-limit");
  if (amazonRateLimit) {
    const rps = Number(amazonRateLimit);
    if (!Number.isNaN(rps) && rps > 0) {
      return Math.min(10000, Math.ceil(1000 / rps));
    }
  }
  return undefined;
}

export interface RetryRequestOptions {
  marketplace: Marketplace;
  url: string;
  init: RequestInit;
  timeoutMs: number;
  maxRetries: number;
  onUnauthorized?: () => Promise<boolean>;
}

export async function fetchWithRetry(options: RetryRequestOptions): Promise<Response> {
  const { marketplace, url, init, timeoutMs, maxRetries, onUnauthorized } = options;
  let attempt = 0;
  let refreshedOnce = false;

  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      if ((response.status === 401 || response.status === 403) && onUnauthorized && !refreshedOnce) {
        refreshedOnce = true;
        const canRetry = await onUnauthorized();
        if (canRetry) {
          continue;
        }
      }

      if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
        if (attempt < maxRetries) {
          attempt += 1;
          const headerDelay = parseRetryAfterMs(response.headers);
          const backoff = Math.min(15000, 500 * Math.pow(2, attempt - 1));
          const jitter = Math.floor(Math.random() * 250);
          await sleep(headerDelay ?? backoff + jitter);
          continue;
        }
      }

      return response;
    } catch (error) {
      clearTimeout(timer);
      const isAbort = error instanceof Error && error.name === "AbortError";
      if (attempt < maxRetries) {
        attempt += 1;
        const backoff = Math.min(10000, 400 * Math.pow(2, attempt - 1));
        await sleep(backoff);
        continue;
      }
      throw new MarketplaceApiError({
        marketplace,
        code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
        message: isAbort
          ? `${marketplace} API request timed out after ${timeoutMs}ms`
          : `${marketplace} API network error: ${error instanceof Error ? error.message : String(error)}`,
        retryable: true,
        cause: error,
      });
    }
  }
}

export async function readJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { rawText: text.slice(0, 500) };
  }
}
