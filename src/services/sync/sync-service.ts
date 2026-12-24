import { AmazonSpApiClient } from "@/integrations/amazon";
import { FlipkartSellerApiClient, type FlipkartTokenBundle } from "@/integrations/flipkart";
import {
  getEnv,
  hasAmazonCredentials,
  hasFlipkartAppCredentials,
  resolveMarketplaceMode,
} from "@/lib/config/env";
import { getRepository, type MarketplaceRepository } from "@/lib/database";
import { decryptSecret, encryptSecret } from "@/lib/security/encryption";
import type {
  Marketplace,
  NormalizedOrder,
  PublicMarketplaceConnection,
  SyncItemError,
  SyncLogRecord,
} from "@/lib/types/domain";
import {
  normalizeAmazonOrder,
  normalizeFlipkartShipment,
} from "@/services/normalization";

export interface SyncOptions {
  forceFullSync?: boolean;
  sellerAccountId?: string;
  repository?: MarketplaceRepository;
}

export interface SyncResultSummary {
  log: SyncLogRecord;
  cursorAdvanced: boolean;
  message: string;
}

export function computeSyncWindowStart(options: {
  lastSuccessfulSyncAt: string | null;
  forceFullSync: boolean;
  overlapMinutes: number;
  initialLookbackDays: number;
  now?: Date;
}): { windowStart: string; syncType: "incremental" | "full" } {
  const now = options.now ?? new Date();

  if (!options.forceFullSync && options.lastSuccessfulSyncAt) {
    const lastMs = Date.parse(options.lastSuccessfulSyncAt);
    if (!Number.isNaN(lastMs)) {
      const overlapped = Math.max(0, lastMs - options.overlapMinutes * 60_000);
      return {
        windowStart: new Date(overlapped).toISOString(),
        syncType: "incremental",
      };
    }
  }

  const lookbackMs = options.initialLookbackDays * 24 * 60 * 60_000;
  return {
    windowStart: new Date(now.getTime() - lookbackMs).toISOString(),
    syncType: "full",
  };
}

async function persistOrdersIdempotently(
  repo: MarketplaceRepository,
  orders: NormalizedOrder[]
): Promise<{
  newRecords: number;
  updatedRecords: number;
  duplicateSkipped: number;
  failedRecords: number;
  errors: SyncItemError[];
}> {
  let newRecords = 0;
  let updatedRecords = 0;
  let duplicateSkipped = 0;
  let failedRecords = 0;
  const errors: SyncItemError[] = [];

  for (const order of orders) {
    try {
      const outcome = await repo.upsertOrder(order);
      if (outcome.action === "new") newRecords += 1;
      else if (outcome.action === "updated") updatedRecords += 1;
      else duplicateSkipped += 1;
    } catch (err) {
      failedRecords += 1;
      errors.push({
        externalId: order.externalOrderId,
        stage: "persist",
        message: err instanceof Error ? err.message : "Database upsert failed",
      });
    }
  }

  return { newRecords, updatedRecords, duplicateSkipped, failedRecords, errors };
}

export async function getPublicConnections(
  repo = getRepository()
): Promise<PublicMarketplaceConnection[]> {
  const env = getEnv();
  const existing = await repo.getConnections();

  const amzRecord = existing.find(
    (c) =>
      c.marketplace === "AMAZON" &&
      c.sellerAccountId === env.AMAZON_SELLER_ACCOUNT_ID
  );
  const fkRecord = existing.find(
    (c) =>
      c.marketplace === "FLIPKART" &&
      c.sellerAccountId === env.FLIPKART_SELLER_ACCOUNT_ID
  );

  const amzMode = resolveMarketplaceMode("AMAZON", { env });
  const fkHasStored = Boolean(
    fkRecord?.encryptedAccessToken || fkRecord?.encryptedRefreshToken
  );
  const fkMode = resolveMarketplaceMode("FLIPKART", {
    env,
    hasStoredFlipkartToken: fkHasStored,
  });

  const amazonPublic: PublicMarketplaceConnection = {
    id: amzRecord?.id ?? "amazon-default",
    marketplace: "AMAZON",
    sellerAccountId: env.AMAZON_SELLER_ACCOUNT_ID,
    displayName: amzRecord?.displayName ?? "Amazon India (SP-API)",
    status:
      amzRecord?.status ??
      (amzMode.mode === "live" && hasAmazonCredentials(env)
        ? "CONNECTED"
        : "DISCONNECTED"),
    mode: amzMode.mode,
    modeReason: amzMode.reason,
    hasAccessToken: false,
    hasRefreshToken: hasAmazonCredentials(env),
    tokenExpiresAt: amzRecord?.tokenExpiresAt ?? null,
    scopes: "Orders v0 (A21TJRUUN4KGV)",
    endpoint: env.AMAZON_SP_API_ENDPOINT,
    oauthAuthorizeAvailable: false,
    lastError: amzRecord?.lastError ?? null,
    connectedAt: amzRecord?.connectedAt ?? null,
    updatedAt: amzRecord?.updatedAt ?? new Date().toISOString(),
  };

  const flipkartPublic: PublicMarketplaceConnection = {
    id: fkRecord?.id ?? "flipkart-default",
    marketplace: "FLIPKART",
    sellerAccountId: env.FLIPKART_SELLER_ACCOUNT_ID,
    displayName: fkRecord?.displayName ?? "Flipkart Seller (API v3)",
    status:
      fkRecord?.status ??
      (fkMode.mode === "live" ? "CONNECTED" : "DISCONNECTED"),
    mode: fkMode.mode,
    modeReason: fkMode.reason,
    hasAccessToken: Boolean(
      fkRecord?.encryptedAccessToken || env.FLIPKART_ACCESS_TOKEN
    ),
    hasRefreshToken: Boolean(
      fkRecord?.encryptedRefreshToken || env.FLIPKART_REFRESH_TOKEN
    ),
    tokenExpiresAt: fkRecord?.tokenExpiresAt ?? null,
    scopes: fkRecord?.scopes ?? env.FLIPKART_OAUTH_SCOPE,
    endpoint: env.FLIPKART_API_BASE_URL,
    oauthAuthorizeAvailable: hasFlipkartAppCredentials(env),
    lastError: fkRecord?.lastError ?? null,
    connectedAt: fkRecord?.connectedAt ?? null,
    updatedAt: fkRecord?.updatedAt ?? new Date().toISOString(),
  };

  return [amazonPublic, flipkartPublic];
}

export async function syncMarketplaceOrders(
  marketplace: Marketplace,
  options: SyncOptions = {}
): Promise<SyncResultSummary> {
  const env = getEnv();
  const repo = options.repository ?? getRepository();
  const sellerAccountId =
    options.sellerAccountId ??
    (marketplace === "AMAZON"
      ? env.AMAZON_SELLER_ACCOUNT_ID
      : env.FLIPKART_SELLER_ACCOUNT_ID);

  const connection = await repo.getConnection(marketplace, sellerAccountId);
  const storedAccessToken = connection?.encryptedAccessToken
    ? decryptSecret(connection.encryptedAccessToken)
    : null;
  const storedRefreshToken = connection?.encryptedRefreshToken
    ? decryptSecret(connection.encryptedRefreshToken)
    : null;

  const { mode } = resolveMarketplaceMode(marketplace, {
    env,
    hasStoredFlipkartToken: Boolean(storedAccessToken || storedRefreshToken),
  });

  const syncState = await repo.getSyncState(marketplace, sellerAccountId);
  const startedAtDate = new Date();
  const startedAt = startedAtDate.toISOString();

  const { windowStart, syncType } = computeSyncWindowStart({
    lastSuccessfulSyncAt: syncState?.lastSuccessfulSyncAt ?? null,
    forceFullSync: Boolean(options.forceFullSync),
    overlapMinutes: env.SYNC_OVERLAP_MINUTES,
    initialLookbackDays: env.SYNC_INITIAL_LOOKBACK_DAYS,
    now: startedAtDate,
  });

  const log = await repo.createSyncLog({
    marketplace,
    sellerAccountId,
    connectionId: connection?.id ?? null,
    mode,
    syncType,
    status: "RUNNING",
    startedAt,
    completedAt: null,
    windowStart,
    windowEnd: startedAt,
    previousCursor: syncState?.lastSuccessfulSyncAt ?? null,
    nextCursor: null,
    cursorAdvanced: false,
    pagesFetched: 0,
    totalFetched: 0,
    newRecords: 0,
    updatedRecords: 0,
    duplicateSkipped: 0,
    failedRecords: 0,
    errorMessage: null,
    itemErrors: [],
  });

  const allErrors: SyncItemError[] = [];
  let pagesFetched = 0;
  const normalizedOrders: NormalizedOrder[] = [];
  let paginationIncomplete = false;
  let nextCursorHint: string | null = null;

  try {
    if (marketplace === "AMAZON") {
      const client = new AmazonSpApiClient({ sellerAccountId });
      const fetched = await client.fetchOrders({
        lastUpdatedAfter: syncType === "incremental" ? windowStart : undefined,
        createdAfter: syncType === "full" ? windowStart : undefined,
        maxPages: env.SYNC_MAX_PAGES,
      });

      pagesFetched = fetched.pagesFetched;
      paginationIncomplete = Boolean(fetched.nextToken);
      nextCursorHint = fetched.lastUpdatedBefore ?? startedAt;
      allErrors.push(...fetched.itemErrors);

      for (const entry of fetched.orders) {
        try {
          normalizedOrders.push(normalizeAmazonOrder(entry, sellerAccountId));
        } catch (err) {
          allErrors.push({
            externalId: entry.order.AmazonOrderId,
            stage: "normalize",
            message: err instanceof Error ? err.message : "Normalization error",
          });
        }
      }
    } else {
      const client = new FlipkartSellerApiClient({ sellerAccountId });
      const persistRefreshedTokens = async (tokens: FlipkartTokenBundle) => {
        await repo.upsertConnection({
          marketplace: "FLIPKART",
          sellerAccountId,
          displayName: connection?.displayName ?? "Flipkart Seller (API v3)",
          status: mode === "live" ? "CONNECTED" : "MOCK_CONNECTED",
          mode,
          encryptedAccessToken: encryptSecret(tokens.accessToken),
          encryptedRefreshToken: tokens.refreshToken
            ? encryptSecret(tokens.refreshToken)
            : connection?.encryptedRefreshToken ?? null,
          tokenExpiresAt: tokens.expiresAt,
          refreshTokenExpiresAt:
            tokens.refreshTokenExpiresAt ?? connection?.refreshTokenExpiresAt ?? null,
          scopes: tokens.scope ?? connection?.scopes ?? env.FLIPKART_OAUTH_SCOPE,
          metadata: connection?.metadata ?? null,
          lastError: null,
          connectedAt: connection?.connectedAt ?? startedAt,
        });
      };

      const fetched = await client.fetchShipments({
        modifiedAfter: syncType === "incremental" ? windowStart : undefined,
        orderDateFrom: syncType === "full" ? windowStart : undefined,
        maxPages: env.SYNC_MAX_PAGES,
        storedAccessToken,
        storedRefreshToken,
        onTokensRefreshed: persistRefreshedTokens,
      });

      pagesFetched = fetched.pagesFetched;
      paginationIncomplete = fetched.hasMore;
      nextCursorHint = startedAt;
      allErrors.push(...fetched.itemErrors);

      for (const shipment of fetched.shipments) {
        try {
          normalizedOrders.push(
            ...normalizeFlipkartShipment(shipment, sellerAccountId)
          );
        } catch (err) {
          allErrors.push({
            externalId: shipment.shipmentId,
            stage: "normalize",
            message: err instanceof Error ? err.message : "Normalization error",
          });
        }
      }
    }

    const persistResult = await persistOrdersIdempotently(repo, normalizedOrders);
    allErrors.push(...persistResult.errors);

    const failedRecords = allErrors.length;
    const hasErrors = failedRecords > 0;

    // Only advance cursor when all pages and records succeeded
    const canAdvanceCursor = !hasErrors && !paginationIncomplete;
    const finalStatus = canAdvanceCursor ? "SUCCESS" : "PARTIAL";
    const completedAt = new Date().toISOString();
    const advancedCursorValue = canAdvanceCursor
      ? (nextCursorHint ?? startedAt)
      : (syncState?.lastSuccessfulSyncAt ?? null);

    const updatedConn = await repo.upsertConnection({
      marketplace,
      sellerAccountId,
      displayName:
        connection?.displayName ??
        (marketplace === "AMAZON"
          ? "Amazon India (SP-API)"
          : "Flipkart Seller (API v3)"),
      status: mode === "live" ? "CONNECTED" : "MOCK_CONNECTED",
      mode,
      encryptedAccessToken: connection?.encryptedAccessToken ?? null,
      encryptedRefreshToken: connection?.encryptedRefreshToken ?? null,
      tokenExpiresAt: connection?.tokenExpiresAt ?? null,
      refreshTokenExpiresAt: connection?.refreshTokenExpiresAt ?? null,
      scopes: connection?.scopes ?? null,
      metadata: connection?.metadata ?? null,
      lastError: null,
      connectedAt: connection?.connectedAt ?? completedAt,
    });

    await repo.upsertSyncState({
      marketplace,
      sellerAccountId,
      connectionId: updatedConn.id,
      lastSuccessfulSyncAt: advancedCursorValue,
      lastCursor: canAdvanceCursor
        ? advancedCursorValue
        : (syncState?.lastCursor ?? null),
      lastMode: mode,
      lastStatus: finalStatus,
      lastError: hasErrors
        ? `${failedRecords} item/enrichment error(s) — cursor held for safe retry`
        : paginationIncomplete
          ? "More pages remain — cursor held to avoid skipping records"
          : null,
      overlapMinutes: env.SYNC_OVERLAP_MINUTES,
    });

    const updatedLog = await repo.updateSyncLog(log.id, {
      status: finalStatus,
      completedAt,
      nextCursor: advancedCursorValue,
      cursorAdvanced: canAdvanceCursor,
      pagesFetched,
      totalFetched: normalizedOrders.length,
      newRecords: persistResult.newRecords,
      updatedRecords: persistResult.updatedRecords,
      duplicateSkipped: persistResult.duplicateSkipped,
      failedRecords,
      errorMessage: hasErrors
        ? `Completed with ${failedRecords} error(s). Valid records were saved; cursor was not advanced.`
        : paginationIncomplete
          ? "Max pages reached before end of stream. Cursor held for continuation."
          : null,
      itemErrors: allErrors,
    });

    const modeTag = mode === "mock" ? " [Mock Mode]" : " [Live API]";
    return {
      log: updatedLog,
      cursorAdvanced: canAdvanceCursor,
      message: `${marketplace === "AMAZON" ? "Amazon IN" : "Flipkart"} sync${modeTag}: ${persistResult.newRecords} new, ${persistResult.updatedRecords} updated, ${persistResult.duplicateSkipped} skipped${failedRecords > 0 ? `, ${failedRecords} failed` : ""}.`,
    };
  } catch (err) {
    const completedAt = new Date().toISOString();
    const errorMessage =
      err instanceof Error ? err.message : "Unknown marketplace sync failure";

    await repo.upsertConnection({
      marketplace,
      sellerAccountId,
      displayName:
        connection?.displayName ??
        (marketplace === "AMAZON"
          ? "Amazon India (SP-API)"
          : "Flipkart Seller (API v3)"),
      status: "ERROR",
      mode,
      encryptedAccessToken: connection?.encryptedAccessToken ?? null,
      encryptedRefreshToken: connection?.encryptedRefreshToken ?? null,
      tokenExpiresAt: connection?.tokenExpiresAt ?? null,
      refreshTokenExpiresAt: connection?.refreshTokenExpiresAt ?? null,
      scopes: connection?.scopes ?? null,
      metadata: connection?.metadata ?? null,
      lastError: errorMessage,
      connectedAt: connection?.connectedAt ?? null,
    });

    await repo.upsertSyncState({
      marketplace,
      sellerAccountId,
      connectionId: connection?.id ?? null,
      lastSuccessfulSyncAt: syncState?.lastSuccessfulSyncAt ?? null,
      lastCursor: syncState?.lastCursor ?? null,
      lastMode: mode,
      lastStatus: "FAILED",
      lastError: errorMessage,
      overlapMinutes: env.SYNC_OVERLAP_MINUTES,
    });

    const failedLog = await repo.updateSyncLog(log.id, {
      status: "FAILED",
      completedAt,
      nextCursor: syncState?.lastSuccessfulSyncAt ?? null,
      cursorAdvanced: false,
      pagesFetched,
      totalFetched: normalizedOrders.length,
      failedRecords: allErrors.length + 1,
      errorMessage,
      itemErrors: allErrors,
    });

    return {
      log: failedLog,
      cursorAdvanced: false,
      message: `${marketplace === "AMAZON" ? "Amazon IN" : "Flipkart"} sync failed: ${errorMessage}`,
    };
  }
}

export async function syncAllMarketplaces(options: SyncOptions = {}) {
  const [amazon, flipkart] = await Promise.all([
    syncMarketplaceOrders("AMAZON", options),
    syncMarketplaceOrders("FLIPKART", options),
  ]);
  return { amazon, flipkart };
}
