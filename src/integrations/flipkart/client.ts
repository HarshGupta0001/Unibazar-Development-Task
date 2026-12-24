import { getEnv, resolveMarketplaceMode } from "@/lib/config/env";
import {
  MarketplaceApiError,
  MarketplaceAuthError,
  MarketplaceRateLimitError,
  fetchWithRetry,
  parseRetryAfterMs,
  readJsonSafe,
} from "@/lib/errors/marketplace-error";
import { flipkartOAuth } from "./auth";
import { fetchFlipkartShipmentsMock } from "./mock";
import {
  FLIPKART_STATES_BY_TYPE,
  type FlipkartDispatchType,
  type FlipkartFetchShipmentsParams,
  type FlipkartFetchShipmentsResult,
  type FlipkartProcessedShipment,
  type FlipkartShipmentDetailsResponse,
  type FlipkartShipmentFilterPayload,
  type FlipkartShipmentFilterResponse,
  type FlipkartTokenBundle,
} from "./types";

export interface FlipkartClientOptions {
  sellerAccountId?: string;
}

export class FlipkartSellerApiClient {
  private readonly sellerAccountId: string;

  constructor(options?: FlipkartClientOptions) {
    const env = getEnv();
    this.sellerAccountId = options?.sellerAccountId ?? env.FLIPKART_SELLER_ACCOUNT_ID;
  }

  private resolveAbsoluteUrl(pathOrUrl: string): string {
    const env = getEnv();
    if (/^https?:\/\//i.test(pathOrUrl)) {
      return pathOrUrl;
    }
    const base = env.FLIPKART_API_BASE_URL.replace(/\/$/, "");
    if (pathOrUrl.startsWith("/sellers/")) {
      const origin = new URL(base).origin;
      return `${origin}${pathOrUrl}`;
    }
    const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
    return `${base}${normalizedPath}`;
  }

  private async request<T>(options: {
    pathOrUrl: string;
    method: "GET" | "POST";
    body?: unknown;
    storedAccessToken?: string | null;
    storedRefreshToken?: string | null;
    onTokensRefreshed?: (tokens: FlipkartTokenBundle) => Promise<void>;
  }): Promise<T> {
    const env = getEnv();
    const url = this.resolveAbsoluteUrl(options.pathOrUrl);

    const doFetch = async (accessToken: string) =>
      fetchWithRetry({
        marketplace: "FLIPKART",
        url,
        init: {
          method: options.method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json",
            ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
          },
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        },
        timeoutMs: env.API_TIMEOUT_MS,
        maxRetries: env.API_MAX_RETRIES,
        onUnauthorized: async () => {
          flipkartOAuth.invalidate(this.sellerAccountId);
          return false;
        },
      });

    let accessToken = await flipkartOAuth.getValidAccessToken({
      sellerAccountId: this.sellerAccountId,
      storedAccessToken: options.storedAccessToken,
      storedRefreshToken: options.storedRefreshToken,
      onTokensRefreshed: options.onTokensRefreshed,
    });

    let response = await doFetch(accessToken);

    if (response.status === 401) {
      flipkartOAuth.invalidate(this.sellerAccountId);
      accessToken = await flipkartOAuth.getValidAccessToken({
        sellerAccountId: this.sellerAccountId,
        storedAccessToken: null,
        storedRefreshToken: options.storedRefreshToken,
        forceRefresh: true,
        onTokensRefreshed: options.onTokensRefreshed,
      });
      response = await doFetch(accessToken);
    }

    const payload = (await readJsonSafe(response)) as T & {
      errors?: Array<{ type?: string; code?: string; message?: string }>;
      error?: string;
      error_description?: string;
    };

    if (response.status === 429) {
      throw new MarketplaceRateLimitError(
        "FLIPKART",
        payload?.errors?.[0]?.message ?? "Flipkart Seller API rate limit exceeded",
        parseRetryAfterMs(response.headers)
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new MarketplaceAuthError(
        "FLIPKART",
        payload?.error_description ||
          payload?.errors?.[0]?.message ||
          `Flipkart Seller API authentication failed (HTTP ${response.status})`,
        { statusCode: response.status, code: payload?.errors?.[0]?.code ?? "UNAUTHORIZED" }
      );
    }

    if (!response.ok) {
      throw new MarketplaceApiError({
        marketplace: "FLIPKART",
        code: payload?.errors?.[0]?.code ?? `HTTP_${response.status}`,
        message:
          payload?.errors?.[0]?.message ||
          payload?.error_description ||
          `Flipkart Seller API request failed (HTTP ${response.status})`,
        statusCode: response.status,
        retryable: response.status >= 500,
      });
    }

    return payload;
  }

  public async getShipmentDetails(
    shipmentIds: string[],
    authCtx: {
      storedAccessToken?: string | null;
      storedRefreshToken?: string | null;
      onTokensRefreshed?: (tokens: FlipkartTokenBundle) => Promise<void>;
    }
  ): Promise<FlipkartShipmentDetailsResponse> {
    const query = `shipmentIds=${encodeURIComponent(shipmentIds.join(","))}`;
    return this.request<FlipkartShipmentDetailsResponse>({
      pathOrUrl: `/v3/shipments?${query}`,
      method: "GET",
      ...authCtx,
    });
  }

  public async fetchShipments(
    params: FlipkartFetchShipmentsParams = {}
  ): Promise<FlipkartFetchShipmentsResult> {
    const env = getEnv();
    const { mode } = resolveMarketplaceMode("FLIPKART", {
      env,
      hasStoredFlipkartToken: Boolean(params.storedAccessToken || params.storedRefreshToken),
    });

    if (mode === "mock") {
      return fetchFlipkartShipmentsMock(params);
    }

    const dispatchTypes: FlipkartDispatchType[] = params.dispatchTypes?.length
      ? params.dispatchTypes
      : ["preDispatch", "postDispatch", "cancelled"];
    const pageSize = Math.min(20, Math.max(1, params.pageSize ?? env.FLIPKART_PAGE_SIZE));
    const maxPages = params.maxPages ?? env.SYNC_MAX_PAGES;
    const processed: FlipkartProcessedShipment[] = [];
    const itemErrors: FlipkartFetchShipmentsResult["itemErrors"] = [];
    let pagesFetched = 0;
    let hasMoreOverall = false;
    let lastNextPageUrl: string | null = null;

    const authCtx = {
      storedAccessToken: params.storedAccessToken,
      storedRefreshToken: params.storedRefreshToken,
      onTokensRefreshed: params.onTokensRefreshed,
    };

    for (const dispatchType of dispatchTypes) {
      let nextPageUrl: string | null = null;
      let bucketPage = 0;

      do {
        try {
          let response: FlipkartShipmentFilterResponse;

          if (nextPageUrl) {
            response = await this.request<FlipkartShipmentFilterResponse>({
              pathOrUrl: nextPageUrl,
              method: "POST",
              body: {},
              ...authCtx,
            });
          } else {
            const payload: FlipkartShipmentFilterPayload = {
              filter: {
                type: dispatchType,
                states: FLIPKART_STATES_BY_TYPE[dispatchType],
                ...(params.modifiedAfter
                  ? {
                      modifiedDate: {
                        fromDate: params.modifiedAfter,
                        toDate: new Date().toISOString(),
                      },
                    }
                  : params.orderDateFrom
                    ? {
                        orderDate: {
                          fromDate: params.orderDateFrom,
                          toDate: params.orderDateTo ?? new Date().toISOString(),
                        },
                      }
                    : {}),
              },
              pagination: { pageSize },
              sort: { field: "orderDate", order: "desc" },
            };

            response = await this.request<FlipkartShipmentFilterResponse>({
              pathOrUrl: "/v3/shipments/filter/",
              method: "POST",
              body: payload,
              ...authCtx,
            });
          }

          pagesFetched += 1;
          bucketPage += 1;

          const shipments = response.shipments ?? [];
          for (const shipment of shipments) {
            processed.push({
              shipmentId: shipment.shipmentId,
              dispatchType,
              shipment,
              buyerName: null,
              orderItems: shipment.orderItems ?? [],
              isMock: false,
            });
          }

          if (response.hasMore && response.nextPageUrl) {
            nextPageUrl = response.nextPageUrl;
            lastNextPageUrl = response.nextPageUrl;
          } else {
            nextPageUrl = null;
          }

          if (nextPageUrl && pagesFetched >= maxPages) {
            hasMoreOverall = true;
            break;
          }
        } catch (err) {
          if (err instanceof MarketplaceAuthError) throw err;
          itemErrors.push({
            externalId: `bucket:${dispatchType}:page:${bucketPage + 1}`,
            stage: "fetch",
            message: err instanceof Error ? err.message : "Failed to fetch Flipkart shipment bucket",
            code: err instanceof MarketplaceApiError ? err.code : "BUCKET_FETCH_ERROR",
          });
          break;
        }
      } while (nextPageUrl && pagesFetched < maxPages);
    }

    // Enrich shipment details in chunks of 25 without dropping the batch on failure
    const detailChunkSize = 25;
    for (let i = 0; i < processed.length; i += detailChunkSize) {
      const chunk = processed.slice(i, i + detailChunkSize);
      const ids = chunk.map((s) => s.shipmentId).filter(Boolean);
      if (ids.length === 0) continue;

      try {
        const details = await this.getShipmentDetails(ids, authCtx);
        const detailMap = new Map(
          (details.shipments ?? []).map((d) => [d.shipmentId, d])
        );
        for (const entry of chunk) {
          const detail = detailMap.get(entry.shipmentId);
          if (!detail) continue;
          entry.shipment = { ...entry.shipment, ...detail };
          if (detail.orderItems?.length) {
            entry.orderItems = detail.orderItems;
          }
          const fn = detail.buyerDetails?.firstName ?? detail.deliveryAddress?.firstName;
          const ln = detail.buyerDetails?.lastName ?? detail.deliveryAddress?.lastName;
          if (fn || ln) {
            entry.buyerName = [fn, ln].filter(Boolean).join(" ").trim();
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Shipment details enrichment failed";
        for (const entry of chunk) {
          entry.detailFetchError = message;
        }
        itemErrors.push({
          externalId: ids.join(","),
          stage: "enrich",
          message,
          code: err instanceof MarketplaceApiError ? err.code : "DETAIL_ENRICH_ERROR",
        });
      }
    }

    return {
      shipments: processed,
      pagesFetched,
      hasMore: hasMoreOverall,
      nextPageUrl: hasMoreOverall ? lastNextPageUrl : null,
      isMock: false,
      itemErrors,
    };
  }
}
