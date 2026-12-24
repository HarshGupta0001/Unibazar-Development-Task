import type {
  Marketplace,
  MarketplaceConnectionRecord,
  MarketplaceListingRecord,
  NormalizedOrder,
  NormalizedOrderStatus,
  ProductRecord,
  ProductWithListings,
  SyncLogRecord,
  SyncStateRecord,
} from "@/lib/types/domain";

export interface UpsertOrderOutcome {
  action: "new" | "updated" | "skipped";
  order: NormalizedOrder;
}

export interface OrderFilter {
  marketplace?: Marketplace;
  status?: NormalizedOrderStatus;
  search?: string;
}

export interface MarketplaceRepository {
  readonly mode: "prisma" | "memory";

  getConnections(): Promise<MarketplaceConnectionRecord[]>;
  getConnection(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<MarketplaceConnectionRecord | null>;
  upsertConnection(
    input: Omit<MarketplaceConnectionRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<MarketplaceConnectionRecord>;

  getSyncStates(): Promise<SyncStateRecord[]>;
  getSyncState(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<SyncStateRecord | null>;
  upsertSyncState(
    input: Omit<SyncStateRecord, "id" | "updatedAt">
  ): Promise<SyncStateRecord>;

  listOrders(filter?: OrderFilter): Promise<NormalizedOrder[]>;
  upsertOrder(order: NormalizedOrder): Promise<UpsertOrderOutcome>;

  createSyncLog(input: Omit<SyncLogRecord, "id">): Promise<SyncLogRecord>;
  updateSyncLog(
    id: string,
    patch: Partial<Omit<SyncLogRecord, "id">>
  ): Promise<SyncLogRecord>;
  listSyncLogs(limit?: number): Promise<SyncLogRecord[]>;

  listProductsWithListings(): Promise<ProductWithListings[]>;
  getProductWithListings(id: string): Promise<ProductWithListings | null>;
  upsertProduct(
    input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<ProductRecord>;
  upsertListing(
    input: Omit<MarketplaceListingRecord, "id" | "updatedAt">
  ): Promise<MarketplaceListingRecord>;
}
