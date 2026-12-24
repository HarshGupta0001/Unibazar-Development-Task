import { Prisma, PrismaClient } from "@prisma/client";
import type {
  ConnectionStatus,
  ListingStatus,
  Marketplace,
  MarketplaceConnectionRecord,
  MarketplaceListingRecord,
  NormalizedOrder,
  NormalizedOrderStatus,
  ProductCategory,
  ProductRecord,
  ProductWithListings,
  RuntimeMode,
  SyncItemError,
  SyncLogRecord,
  SyncRunStatus,
  SyncStateRecord,
} from "@/lib/types/domain";
import type {
  MarketplaceRepository,
  OrderFilter,
  UpsertOrderOutcome,
} from "./repository";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export class PrismaMarketplaceRepository implements MarketplaceRepository {
  public readonly mode = "prisma" as const;
  private prisma: PrismaClient;

  constructor(client?: PrismaClient) {
    this.prisma = client ?? getPrismaClient();
  }

  public async getConnections(): Promise<MarketplaceConnectionRecord[]> {
    const rows = await this.prisma.marketplaceConnection.findMany();
    return rows.map((r) => ({
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      displayName: r.displayName,
      status: r.status as ConnectionStatus,
      mode: r.mode as RuntimeMode,
      encryptedAccessToken: r.encryptedAccessToken,
      encryptedRefreshToken: r.encryptedRefreshToken,
      tokenExpiresAt: r.tokenExpiresAt?.toISOString() ?? null,
      refreshTokenExpiresAt: r.refreshTokenExpiresAt?.toISOString() ?? null,
      scopes: r.scopes,
      metadata: (r.metadata as Record<string, unknown> | null) ?? null,
      lastError: r.lastError,
      connectedAt: r.connectedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async getConnection(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<MarketplaceConnectionRecord | null> {
    const r = await this.prisma.marketplaceConnection.findUnique({
      where: { marketplace_sellerAccountId: { marketplace, sellerAccountId } },
    });
    if (!r) return null;
    return {
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      displayName: r.displayName,
      status: r.status as ConnectionStatus,
      mode: r.mode as RuntimeMode,
      encryptedAccessToken: r.encryptedAccessToken,
      encryptedRefreshToken: r.encryptedRefreshToken,
      tokenExpiresAt: r.tokenExpiresAt?.toISOString() ?? null,
      refreshTokenExpiresAt: r.refreshTokenExpiresAt?.toISOString() ?? null,
      scopes: r.scopes,
      metadata: (r.metadata as Record<string, unknown> | null) ?? null,
      lastError: r.lastError,
      connectedAt: r.connectedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  public async upsertConnection(
    input: Omit<MarketplaceConnectionRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<MarketplaceConnectionRecord> {
    const data = {
      displayName: input.displayName,
      status: input.status,
      mode: input.mode,
      encryptedAccessToken: input.encryptedAccessToken ?? null,
      encryptedRefreshToken: input.encryptedRefreshToken ?? null,
      tokenExpiresAt: input.tokenExpiresAt ? new Date(input.tokenExpiresAt) : null,
      refreshTokenExpiresAt: input.refreshTokenExpiresAt
        ? new Date(input.refreshTokenExpiresAt)
        : null,
      scopes: input.scopes ?? null,
      metadata: input.metadata ? toJson(input.metadata) : Prisma.JsonNull,
      lastError: input.lastError ?? null,
      connectedAt: input.connectedAt ? new Date(input.connectedAt) : null,
    };

    const r = await this.prisma.marketplaceConnection.upsert({
      where: {
        marketplace_sellerAccountId: {
          marketplace: input.marketplace,
          sellerAccountId: input.sellerAccountId,
        },
      },
      create: {
        marketplace: input.marketplace,
        sellerAccountId: input.sellerAccountId,
        ...data,
      },
      update: data,
    });

    return {
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      displayName: r.displayName,
      status: r.status as ConnectionStatus,
      mode: r.mode as RuntimeMode,
      encryptedAccessToken: r.encryptedAccessToken,
      encryptedRefreshToken: r.encryptedRefreshToken,
      tokenExpiresAt: r.tokenExpiresAt?.toISOString() ?? null,
      refreshTokenExpiresAt: r.refreshTokenExpiresAt?.toISOString() ?? null,
      scopes: r.scopes,
      metadata: (r.metadata as Record<string, unknown> | null) ?? null,
      lastError: r.lastError,
      connectedAt: r.connectedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  public async getSyncStates(): Promise<SyncStateRecord[]> {
    const rows = await this.prisma.syncState.findMany();
    return rows.map((r) => ({
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      connectionId: r.connectionId,
      lastSuccessfulSyncAt: r.lastSuccessfulSyncAt?.toISOString() ?? null,
      lastCursor: r.lastCursor,
      lastMode: (r.lastMode as RuntimeMode | null) ?? null,
      lastStatus: (r.lastStatus as SyncRunStatus | null) ?? null,
      lastError: r.lastError,
      overlapMinutes: r.overlapMinutes,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async getSyncState(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<SyncStateRecord | null> {
    const r = await this.prisma.syncState.findUnique({
      where: { marketplace_sellerAccountId: { marketplace, sellerAccountId } },
    });
    if (!r) return null;
    return {
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      connectionId: r.connectionId,
      lastSuccessfulSyncAt: r.lastSuccessfulSyncAt?.toISOString() ?? null,
      lastCursor: r.lastCursor,
      lastMode: (r.lastMode as RuntimeMode | null) ?? null,
      lastStatus: (r.lastStatus as SyncRunStatus | null) ?? null,
      lastError: r.lastError,
      overlapMinutes: r.overlapMinutes,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  public async upsertSyncState(
    input: Omit<SyncStateRecord, "id" | "updatedAt">
  ): Promise<SyncStateRecord> {
    const data = {
      connectionId: input.connectionId ?? null,
      lastSuccessfulSyncAt: input.lastSuccessfulSyncAt
        ? new Date(input.lastSuccessfulSyncAt)
        : null,
      lastCursor: input.lastCursor,
      lastMode: input.lastMode,
      lastStatus: input.lastStatus,
      lastError: input.lastError,
      overlapMinutes: input.overlapMinutes,
    };
    const r = await this.prisma.syncState.upsert({
      where: {
        marketplace_sellerAccountId: {
          marketplace: input.marketplace,
          sellerAccountId: input.sellerAccountId,
        },
      },
      create: {
        marketplace: input.marketplace,
        sellerAccountId: input.sellerAccountId,
        ...data,
      },
      update: data,
    });
    return {
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      connectionId: r.connectionId,
      lastSuccessfulSyncAt: r.lastSuccessfulSyncAt?.toISOString() ?? null,
      lastCursor: r.lastCursor,
      lastMode: (r.lastMode as RuntimeMode | null) ?? null,
      lastStatus: (r.lastStatus as SyncRunStatus | null) ?? null,
      lastError: r.lastError,
      overlapMinutes: r.overlapMinutes,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  public async listOrders(filter?: OrderFilter): Promise<NormalizedOrder[]> {
    const where: Prisma.OrderWhereInput = {};
    if (filter?.marketplace) where.marketplace = filter.marketplace;
    if (filter?.status) where.orderStatus = filter.status;
    if (filter?.search?.trim()) {
      const q = filter.search.trim();
      where.OR = [
        { externalOrderId: { contains: q, mode: "insensitive" } },
        { externalShipmentId: { contains: q, mode: "insensitive" } },
        { primaryProductName: { contains: q, mode: "insensitive" } },
        { primarySellerSku: { contains: q, mode: "insensitive" } },
      ];
    }

    const rows = await this.prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { orderDate: "desc" },
    });

    return rows.map((r) => ({
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      externalOrderId: r.externalOrderId,
      externalShipmentId: r.externalShipmentId,
      orderDate: r.orderDate.toISOString(),
      lastUpdatedAt: r.lastUpdatedAt.toISOString(),
      orderStatus: r.orderStatus as NormalizedOrderStatus,
      rawStatus: r.rawStatus,
      customerName: r.customerName,
      hasCustomerPii: r.hasCustomerPii,
      primaryProductName: r.primaryProductName,
      primarySellerSku: r.primarySellerSku,
      totalQuantity: r.totalQuantity,
      totalAmount: Number(r.totalAmount),
      currency: r.currency,
      fulfillmentType: r.fulfillmentType,
      contentHash: r.contentHash,
      marketplaceMetadata: (r.marketplaceMetadata as Record<string, unknown>) ?? {},
      rawPayload: (r.rawPayload as Record<string, unknown>) ?? {},
      isMock: r.isMock,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      items: r.items.map((item) => ({
        externalItemId: item.externalItemId,
        externalProductId: item.externalProductId,
        sellerSku: item.sellerSku,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        itemTotal: Number(item.itemTotal),
        taxAmount: item.taxAmount !== null ? Number(item.taxAmount) : null,
        currency: item.currency,
        rawItemStatus: item.rawItemStatus,
        rawItemPayload: (item.rawItemPayload as Record<string, unknown> | null) ?? null,
      })),
    }));
  }

  public async upsertOrder(order: NormalizedOrder): Promise<UpsertOrderOutcome> {
    const existing = await this.prisma.order.findUnique({
      where: {
        marketplace_sellerAccountId_externalOrderId: {
          marketplace: order.marketplace,
          sellerAccountId: order.sellerAccountId,
          externalOrderId: order.externalOrderId,
        },
      },
      include: { items: true },
    });

    if (
      existing &&
      order.contentHash &&
      existing.contentHash === order.contentHash
    ) {
      return { action: "skipped", order: { ...order, id: existing.id } };
    }

    const orderData = {
      externalShipmentId: order.externalShipmentId ?? null,
      orderDate: new Date(order.orderDate),
      lastUpdatedAt: new Date(order.lastUpdatedAt),
      orderStatus: order.orderStatus,
      rawStatus: order.rawStatus,
      customerName: order.customerName,
      hasCustomerPii: order.hasCustomerPii,
      primaryProductName: order.primaryProductName,
      primarySellerSku: order.primarySellerSku,
      totalQuantity: order.totalQuantity,
      totalAmount: order.totalAmount,
      currency: order.currency,
      fulfillmentType: order.fulfillmentType,
      contentHash: order.contentHash ?? "",
      marketplaceMetadata: toJson(order.marketplaceMetadata),
      rawPayload: toJson(order.rawPayload),
      isMock: order.isMock,
    };

    const saved = await this.prisma.$transaction(async (tx) => {
      const record = existing
        ? await tx.order.update({ where: { id: existing.id }, data: orderData })
        : await tx.order.create({
            data: {
              marketplace: order.marketplace,
              sellerAccountId: order.sellerAccountId,
              externalOrderId: order.externalOrderId,
              ...orderData,
            },
          });

      for (const item of order.items) {
        await tx.orderItem.upsert({
          where: {
            orderId_externalItemId: {
              orderId: record.id,
              externalItemId: item.externalItemId,
            },
          },
          create: {
            orderId: record.id,
            externalItemId: item.externalItemId,
            externalProductId: item.externalProductId ?? null,
            sellerSku: item.sellerSku,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            itemTotal: item.itemTotal,
            taxAmount: item.taxAmount ?? null,
            currency: item.currency,
            rawItemStatus: item.rawItemStatus ?? null,
            rawItemPayload: item.rawItemPayload ? toJson(item.rawItemPayload) : Prisma.JsonNull,
          },
          update: {
            externalProductId: item.externalProductId ?? null,
            sellerSku: item.sellerSku,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            itemTotal: item.itemTotal,
            taxAmount: item.taxAmount ?? null,
            currency: item.currency,
            rawItemStatus: item.rawItemStatus ?? null,
            rawItemPayload: item.rawItemPayload ? toJson(item.rawItemPayload) : Prisma.JsonNull,
          },
        });
      }

      return record;
    });

    return {
      action: existing ? "updated" : "new",
      order: {
        ...order,
        id: saved.id,
        createdAt: saved.createdAt.toISOString(),
        updatedAt: saved.updatedAt.toISOString(),
      },
    };
  }

  public async createSyncLog(input: Omit<SyncLogRecord, "id">): Promise<SyncLogRecord> {
    const r = await this.prisma.syncLog.create({
      data: {
        marketplace: input.marketplace,
        sellerAccountId: input.sellerAccountId,
        connectionId: input.connectionId ?? null,
        mode: input.mode,
        syncType: input.syncType,
        status: input.status,
        startedAt: new Date(input.startedAt),
        completedAt: input.completedAt ? new Date(input.completedAt) : null,
        windowStart: input.windowStart ? new Date(input.windowStart) : null,
        windowEnd: input.windowEnd ? new Date(input.windowEnd) : null,
        previousCursor: input.previousCursor,
        nextCursor: input.nextCursor,
        cursorAdvanced: input.cursorAdvanced,
        pagesFetched: input.pagesFetched,
        totalFetched: input.totalFetched,
        newRecords: input.newRecords,
        updatedRecords: input.updatedRecords,
        duplicateSkipped: input.duplicateSkipped,
        failedRecords: input.failedRecords,
        errorMessage: input.errorMessage,
        itemErrors: toJson(input.itemErrors),
      },
    });
    return this.mapSyncLog(r);
  }

  public async updateSyncLog(
    id: string,
    patch: Partial<Omit<SyncLogRecord, "id">>
  ): Promise<SyncLogRecord> {
    const r = await this.prisma.syncLog.update({
      where: { id },
      data: {
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.completedAt !== undefined
          ? { completedAt: patch.completedAt ? new Date(patch.completedAt) : null }
          : {}),
        ...(patch.nextCursor !== undefined ? { nextCursor: patch.nextCursor } : {}),
        ...(patch.cursorAdvanced !== undefined ? { cursorAdvanced: patch.cursorAdvanced } : {}),
        ...(patch.pagesFetched !== undefined ? { pagesFetched: patch.pagesFetched } : {}),
        ...(patch.totalFetched !== undefined ? { totalFetched: patch.totalFetched } : {}),
        ...(patch.newRecords !== undefined ? { newRecords: patch.newRecords } : {}),
        ...(patch.updatedRecords !== undefined ? { updatedRecords: patch.updatedRecords } : {}),
        ...(patch.duplicateSkipped !== undefined ? { duplicateSkipped: patch.duplicateSkipped } : {}),
        ...(patch.failedRecords !== undefined ? { failedRecords: patch.failedRecords } : {}),
        ...(patch.errorMessage !== undefined ? { errorMessage: patch.errorMessage } : {}),
        ...(patch.itemErrors !== undefined ? { itemErrors: toJson(patch.itemErrors) } : {}),
      },
    });
    return this.mapSyncLog(r);
  }

  public async listSyncLogs(limit = 30): Promise<SyncLogRecord[]> {
    const rows = await this.prisma.syncLog.findMany({
      orderBy: { startedAt: "desc" },
      take: limit,
    });
    return rows.map((r) => this.mapSyncLog(r));
  }

  private mapSyncLog(r: {
    id: string;
    marketplace: string;
    sellerAccountId: string;
    connectionId: string | null;
    mode: string;
    syncType: string;
    status: string;
    startedAt: Date;
    completedAt: Date | null;
    windowStart: Date | null;
    windowEnd: Date | null;
    previousCursor: string | null;
    nextCursor: string | null;
    cursorAdvanced: boolean;
    pagesFetched: number;
    totalFetched: number;
    newRecords: number;
    updatedRecords: number;
    duplicateSkipped: number;
    failedRecords: number;
    errorMessage: string | null;
    itemErrors: Prisma.JsonValue | null;
  }): SyncLogRecord {
    return {
      id: r.id,
      marketplace: r.marketplace as Marketplace,
      sellerAccountId: r.sellerAccountId,
      connectionId: r.connectionId,
      mode: r.mode as RuntimeMode,
      syncType: r.syncType as "incremental" | "full",
      status: r.status as SyncRunStatus,
      startedAt: r.startedAt.toISOString(),
      completedAt: r.completedAt?.toISOString() ?? null,
      windowStart: r.windowStart?.toISOString() ?? null,
      windowEnd: r.windowEnd?.toISOString() ?? null,
      previousCursor: r.previousCursor,
      nextCursor: r.nextCursor,
      cursorAdvanced: r.cursorAdvanced,
      pagesFetched: r.pagesFetched,
      totalFetched: r.totalFetched,
      newRecords: r.newRecords,
      updatedRecords: r.updatedRecords,
      duplicateSkipped: r.duplicateSkipped,
      failedRecords: r.failedRecords,
      errorMessage: r.errorMessage,
      itemErrors: (r.itemErrors as unknown as SyncItemError[]) ?? [],
    };
  }

  public async listProductsWithListings(): Promise<ProductWithListings[]> {
    const rows = await this.prisma.product.findMany({
      include: { listings: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((p) => this.mapProductWithListings(p));
  }

  public async getProductWithListings(id: string): Promise<ProductWithListings | null> {
    const p = await this.prisma.product.findUnique({
      where: { id },
      include: { listings: true },
    });
    return p ? this.mapProductWithListings(p) : null;
  }

  private mapProductWithListings(p: {
    id: string;
    sku: string;
    name: string;
    brand: string;
    description: string;
    category: string;
    price: Prisma.Decimal;
    currency: string;
    mrp: Prisma.Decimal | null;
    color: string;
    stock: number;
    images: string[];
    hsnCode: string | null;
    weightGrams: number | null;
    createdAt: Date;
    updatedAt: Date;
    listings: Array<{
      id: string;
      productId: string;
      marketplace: string;
      marketplaceSku: string;
      externalIdentifier: string | null;
      listingStatus: string;
      categoryNode: string | null;
      marketplaceAttributes: Prisma.JsonValue;
      missingRequiredFields: string[];
      validationErrors: string[];
      lastMappedAt: Date;
      updatedAt: Date;
    }>;
  }): ProductWithListings {
    const mapListing = (
      l: (typeof p.listings)[number] | undefined
    ): MarketplaceListingRecord | null => {
      if (!l) return null;
      return {
        id: l.id,
        productId: l.productId,
        marketplace: l.marketplace as Marketplace,
        marketplaceSku: l.marketplaceSku,
        externalIdentifier: l.externalIdentifier,
        listingStatus: l.listingStatus as ListingStatus,
        categoryNode: l.categoryNode,
        marketplaceAttributes: (l.marketplaceAttributes as Record<string, unknown>) ?? {},
        missingRequiredFields: l.missingRequiredFields,
        validationErrors: l.validationErrors,
        lastMappedAt: l.lastMappedAt.toISOString(),
        updatedAt: l.updatedAt.toISOString(),
      };
    };

    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      description: p.description,
      category: p.category as ProductCategory,
      price: Number(p.price),
      currency: p.currency,
      mrp: p.mrp !== null ? Number(p.mrp) : null,
      color: p.color,
      stock: p.stock,
      images: p.images,
      hsnCode: p.hsnCode,
      weightGrams: p.weightGrams,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      listings: {
        AMAZON: mapListing(p.listings.find((l) => l.marketplace === "AMAZON")),
        FLIPKART: mapListing(p.listings.find((l) => l.marketplace === "FLIPKART")),
      },
    };
  }

  public async upsertProduct(
    input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<ProductRecord> {
    const r = await this.prisma.product.upsert({
      where: { sku: input.sku },
      create: {
        sku: input.sku,
        name: input.name,
        brand: input.brand,
        description: input.description,
        category: input.category,
        price: input.price,
        currency: input.currency,
        mrp: input.mrp,
        color: input.color,
        stock: input.stock,
        images: input.images,
        hsnCode: input.hsnCode,
        weightGrams: input.weightGrams,
      },
      update: {
        name: input.name,
        brand: input.brand,
        description: input.description,
        category: input.category,
        price: input.price,
        currency: input.currency,
        mrp: input.mrp,
        color: input.color,
        stock: input.stock,
        images: input.images,
        hsnCode: input.hsnCode,
        weightGrams: input.weightGrams,
      },
    });
    return {
      id: r.id,
      sku: r.sku,
      name: r.name,
      brand: r.brand,
      description: r.description,
      category: r.category as ProductCategory,
      price: Number(r.price),
      currency: r.currency,
      mrp: r.mrp !== null ? Number(r.mrp) : null,
      color: r.color,
      stock: r.stock,
      images: r.images,
      hsnCode: r.hsnCode,
      weightGrams: r.weightGrams,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  public async upsertListing(
    input: Omit<MarketplaceListingRecord, "id" | "updatedAt">
  ): Promise<MarketplaceListingRecord> {
    const r = await this.prisma.marketplaceListing.upsert({
      where: {
        productId_marketplace: {
          productId: input.productId,
          marketplace: input.marketplace,
        },
      },
      create: {
        productId: input.productId,
        marketplace: input.marketplace,
        marketplaceSku: input.marketplaceSku,
        externalIdentifier: input.externalIdentifier,
        listingStatus: input.listingStatus,
        categoryNode: input.categoryNode,
        marketplaceAttributes: toJson(input.marketplaceAttributes),
        missingRequiredFields: input.missingRequiredFields,
        validationErrors: input.validationErrors,
        lastMappedAt: new Date(input.lastMappedAt),
      },
      update: {
        marketplaceSku: input.marketplaceSku,
        externalIdentifier: input.externalIdentifier,
        listingStatus: input.listingStatus,
        categoryNode: input.categoryNode,
        marketplaceAttributes: toJson(input.marketplaceAttributes),
        missingRequiredFields: input.missingRequiredFields,
        validationErrors: input.validationErrors,
        lastMappedAt: new Date(input.lastMappedAt),
      },
    });
    return {
      id: r.id,
      productId: r.productId,
      marketplace: r.marketplace as Marketplace,
      marketplaceSku: r.marketplaceSku,
      externalIdentifier: r.externalIdentifier,
      listingStatus: r.listingStatus as ListingStatus,
      categoryNode: r.categoryNode,
      marketplaceAttributes: (r.marketplaceAttributes as Record<string, unknown>) ?? {},
      missingRequiredFields: r.missingRequiredFields,
      validationErrors: r.validationErrors,
      lastMappedAt: r.lastMappedAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }
}
