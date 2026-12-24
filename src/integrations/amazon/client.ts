import { getEnv, resolveMarketplaceMode } from "@/lib/config/env";
import {
  MarketplaceApiError,
  MarketplaceAuthError,
  MarketplaceRateLimitError,
  fetchWithRetry,
  parseRetryAfterMs,
  readJsonSafe,
} from "@/lib/errors/marketplace-error";
import { amazonLwaAuth } from "./auth";
import { fetchAmazonOrdersMock } from "./mock";
import type {
  AmazonFetchOrdersParams,
  AmazonFetchOrdersResult,
  AmazonGetOrderItemsResponse,
  AmazonGetOrdersResponse,
  AmazonOrder,
  AmazonOrderItem,
} from "./types";

export interface AmazonClientOptions {
  sellerAccountId?: string;
}

export class AmazonSpApiClient {
  private readonly sellerAccountId: string;

  constructor(options?: AmazonClientOptions) {
    const env = getEnv();
    this.sellerAccountId = options?.sellerAccountId ?? env.AMAZON_SELLER_ACCOUNT_ID;
  }

  private async request<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
    const env = getEnv();
    const base = env.AMAZON_SP_API_ENDPOINT.replace(/\/$/, "");
    const url = new URL(`${base}${path}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, value);
        }
      }
    }

    const executeRequest = async (accessToken: string) =>
      fetchWithRetry({
        marketplace: "AMAZON",
        url: url.toString(),
        init: {
          method: "GET",
          headers: {
            "x-amz-access-token": accessToken,
            Accept: "application/json",
            "User-Agent": "UnibazarMarketplacePrototype/0.1 (Language=TypeScript)",
          },
        },
        timeoutMs: env.API_TIMEOUT_MS,
        maxRetries: env.API_MAX_RETRIES,
        onUnauthorized: async () => {
          amazonLwaAuth.invalidate(this.sellerAccountId);
          return false; // Outer retry replaces token header
        },
      });

    let accessToken = await amazonLwaAuth.getAccessToken({
      sellerAccountId: this.sellerAccountId,
    });
    let response = await executeRequest(accessToken);

    if (response.status === 401 || response.status === 403) {
      amazonLwaAuth.invalidate(this.sellerAccountId);
      accessToken = await amazonLwaAuth.getAccessToken({
        sellerAccountId: this.sellerAccountId,
        forceRefresh: true,
      });
      response = await executeRequest(accessToken);
    }

    const payload = (await readJsonSafe(response)) as T & {
      errors?: Array<{ code?: string; message?: string; details?: string }>;
    };

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response.headers);
      const message =
        payload?.errors?.[0]?.message ?? "Amazon SP-API rate limit exceeded (QuotaExceeded)";
      throw new MarketplaceRateLimitError("AMAZON", message, retryAfterMs, {
        code: payload?.errors?.[0]?.code,
      });
    }

    if (response.status === 401 || response.status === 403) {
      const message =
        payload?.errors?.[0]?.message ??
        `Amazon SP-API authorization denied (HTTP ${response.status})`;
      throw new MarketplaceAuthError("AMAZON", message, {
        statusCode: response.status,
        code: payload?.errors?.[0]?.code ?? "UNAUTHORIZED",
      });
    }

    if (!response.ok || (payload?.errors && payload.errors.length > 0)) {
      const firstError = payload?.errors?.[0];
      throw new MarketplaceApiError({
        marketplace: "AMAZON",
        code: firstError?.code ?? `HTTP_${response.status}`,
        message: firstError?.message ?? `Amazon SP-API request failed (HTTP ${response.status})`,
        statusCode: response.status,
        retryable: response.status >= 500,
        details: firstError?.details ? { details: firstError.details } : undefined,
      });
    }

    return payload;
  }

  public async getOrderItems(amazonOrderId: string): Promise<AmazonOrderItem[]> {
    const items: AmazonOrderItem[] = [];
    let nextToken: string | undefined;

    do {
      const response = await this.request<AmazonGetOrderItemsResponse>(
        `/orders/v0/orders/${encodeURIComponent(amazonOrderId)}/orderItems`,
        nextToken ? { NextToken: nextToken } : undefined
      );

      if (response.payload?.OrderItems?.length) {
        items.push(...response.payload.OrderItems);
      }
      nextToken = response.payload?.NextToken;
    } while (nextToken);

    return items;
  }

  public async fetchOrders(params: AmazonFetchOrdersParams = {}): Promise<AmazonFetchOrdersResult> {
    const env = getEnv();
    const { mode } = resolveMarketplaceMode("AMAZON", { env });

    if (mode === "mock") {
      return fetchAmazonOrdersMock(params);
    }

    const marketplaceId = params.marketplaceId ?? env.AMAZON_MARKETPLACE_ID;
    const maxPages = params.maxPages ?? env.SYNC_MAX_PAGES;
    const orders: AmazonOrder[] = [];
    let pagesFetched = 0;
    let nextToken: string | undefined = params.nextToken;
    let lastUpdatedBefore: string | undefined;

    do {
      const query: Record<string, string | undefined> = nextToken
        ? { NextToken: nextToken, MarketplaceIds: marketplaceId }
        : {
            MarketplaceIds: marketplaceId,
            LastUpdatedAfter: params.lastUpdatedAfter,
            CreatedAfter: !params.lastUpdatedAfter ? params.createdAfter : undefined,
            MaxResultsPerPage: String(params.maxResultsPerPage ?? 50),
            OrderStatuses: params.orderStatuses?.length
              ? params.orderStatuses.join(",")
              : undefined,
          };

      const response = await this.request<AmazonGetOrdersResponse>("/orders/v0/orders", query);
      pagesFetched += 1;

      const batch = response.payload?.Orders ?? [];
      orders.push(...batch);
      if (response.payload?.LastUpdatedBefore) {
        lastUpdatedBefore = response.payload.LastUpdatedBefore;
      }

      nextToken = response.payload?.NextToken;
    } while (nextToken && pagesFetched < maxPages);

    // Isolate per-order item errors so one failure doesn't drop the batch
    const itemErrors: AmazonFetchOrdersResult["itemErrors"] = [];
    const enriched = await Promise.all(
      orders.map(async (order) => {
        try {
          const items = await this.getOrderItems(order.AmazonOrderId);
          return { order, items, isMock: false };
        } catch (err) {
          const message = err instanceof Error ? err.message : "Failed to fetch order items";
          const code = err instanceof MarketplaceApiError ? err.code : "ORDER_ITEMS_ERROR";
          itemErrors.push({
            externalId: order.AmazonOrderId,
            stage: "enrich",
            message,
            code,
          });
          return { order, items: [] as AmazonOrderItem[], itemFetchError: message, isMock: false };
        }
      })
    );

    return {
      orders: enriched,
      pagesFetched,
      nextToken,
      lastUpdatedBefore,
      isMock: false,
      itemErrors,
    };
  }
}
