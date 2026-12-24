import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  Marketplace,
  MarketplaceConnectionRecord,
  MarketplaceListingRecord,
  NormalizedOrder,
  ProductRecord,
  ProductWithListings,
  SyncLogRecord,
  SyncStateRecord,
} from "@/lib/types/domain";
import type {
  MarketplaceRepository,
  OrderFilter,
  UpsertOrderOutcome,
} from "./repository";
import { SEED_PRODUCTS, buildSeededMappings } from "./seed-data";

interface MemorySnapshot {
  connections: MarketplaceConnectionRecord[];
  syncStates: SyncStateRecord[];
  orders: NormalizedOrder[];
  syncLogs: SyncLogRecord[];
  products: ProductRecord[];
  listings: MarketplaceListingRecord[];
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export class MemoryMarketplaceRepository implements MarketplaceRepository {
  public readonly mode = "memory" as const;
  private state: MemorySnapshot;
  private readonly persistPath: string | null;

  constructor(options?: { persistToFile?: boolean; filePath?: string }) {
    const shouldPersist =
      options?.persistToFile ?? process.env.NODE_ENV !== "test";
    this.persistPath = shouldPersist
      ? (options?.filePath ?? path.join(process.cwd(), ".data", "prototype-store.json"))
      : null;

    this.state = this.loadFromDisk() ?? this.createInitialState();
    if (this.state.products.length === 0) {
      this.seedProducts();
    }
  }

  private createInitialState(): MemorySnapshot {
    return {
      connections: [],
      syncStates: [],
      orders: [],
      syncLogs: [],
      products: [],
      listings: [],
    };
  }

  private seedProducts(): void {
    const now = new Date().toISOString();
    for (const bundle of SEED_PRODUCTS) {
      const product: ProductRecord = {
        id: makeId("prod"),
        ...bundle.product,
        createdAt: now,
        updatedAt: now,
      };
      this.state.products.push(product);
      const { amazon, flipkart } = buildSeededMappings(product, bundle);

      this.state.listings.push({
        id: makeId("lst"),
        productId: product.id,
        marketplace: "AMAZON",
        marketplaceSku: amazon.marketplaceSku,
        externalIdentifier: amazon.externalIdentifier,
        listingStatus: amazon.suggestedStatus,
        categoryNode: amazon.categoryNode,
        marketplaceAttributes: amazon.marketplaceAttributes,
        missingRequiredFields: amazon.missingRequiredFields,
        validationErrors: amazon.validationErrors,
        lastMappedAt: now,
        updatedAt: now,
      });

      this.state.listings.push({
        id: makeId("lst"),
        productId: product.id,
        marketplace: "FLIPKART",
        marketplaceSku: flipkart.marketplaceSku,
        externalIdentifier: flipkart.externalIdentifier,
        listingStatus: flipkart.suggestedStatus,
        categoryNode: flipkart.categoryNode,
        marketplaceAttributes: flipkart.marketplaceAttributes,
        missingRequiredFields: flipkart.missingRequiredFields,
        validationErrors: flipkart.validationErrors,
        lastMappedAt: now,
        updatedAt: now,
      });
    }
    this.saveToDisk();
  }

  private loadFromDisk(): MemorySnapshot | null {
    if (!this.persistPath) return null;
    try {
      if (!fs.existsSync(this.persistPath)) return null;
      const raw = fs.readFileSync(this.persistPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<MemorySnapshot>;
      return {
        connections: parsed.connections ?? [],
        syncStates: parsed.syncStates ?? [],
        orders: parsed.orders ?? [],
        syncLogs: parsed.syncLogs ?? [],
        products: parsed.products ?? [],
        listings: parsed.listings ?? [],
      };
    } catch {
      return null;
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.persistPath, JSON.stringify(this.state, null, 2), "utf8");
    } catch {
    }
  }

  public async getConnections(): Promise<MarketplaceConnectionRecord[]> {
    return [...this.state.connections];
  }

  public async getConnection(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<MarketplaceConnectionRecord | null> {
    return (
      this.state.connections.find(
        (c) => c.marketplace === marketplace && c.sellerAccountId === sellerAccountId
      ) ?? null
    );
  }

  public async upsertConnection(
    input: Omit<MarketplaceConnectionRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<MarketplaceConnectionRecord> {
    const now = new Date().toISOString();
    const idx = this.state.connections.findIndex(
      (c) => c.marketplace === input.marketplace && c.sellerAccountId === input.sellerAccountId
    );
    if (idx >= 0) {
      const updated: MarketplaceConnectionRecord = {
        ...this.state.connections[idx],
        ...input,
        updatedAt: now,
      };
      this.state.connections[idx] = updated;
      this.saveToDisk();
      return updated;
    }
    const created: MarketplaceConnectionRecord = {
      id: makeId("conn"),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.state.connections.push(created);
    this.saveToDisk();
    return created;
  }

  public async getSyncStates(): Promise<SyncStateRecord[]> {
    return [...this.state.syncStates];
  }

  public async getSyncState(
    marketplace: Marketplace,
    sellerAccountId: string
  ): Promise<SyncStateRecord | null> {
    return (
      this.state.syncStates.find(
        (s) => s.marketplace === marketplace && s.sellerAccountId === sellerAccountId
      ) ?? null
    );
  }

  public async upsertSyncState(
    input: Omit<SyncStateRecord, "id" | "updatedAt">
  ): Promise<SyncStateRecord> {
    const now = new Date().toISOString();
    const idx = this.state.syncStates.findIndex(
      (s) => s.marketplace === input.marketplace && s.sellerAccountId === input.sellerAccountId
    );
    if (idx >= 0) {
      const updated: SyncStateRecord = {
        ...this.state.syncStates[idx],
        ...input,
        updatedAt: now,
      };
      this.state.syncStates[idx] = updated;
      this.saveToDisk();
      return updated;
    }
    const created: SyncStateRecord = {
      id: makeId("sync"),
      ...input,
      updatedAt: now,
    };
    this.state.syncStates.push(created);
    this.saveToDisk();
    return created;
  }

  public async listOrders(filter?: OrderFilter): Promise<NormalizedOrder[]> {
    let rows = [...this.state.orders];

    if (filter?.marketplace) {
      rows = rows.filter((o) => o.marketplace === filter.marketplace);
    }
    if (filter?.status) {
      rows = rows.filter((o) => o.orderStatus === filter.status);
    }
    if (filter?.search?.trim()) {
      const q = filter.search.trim().toLowerCase();
      rows = rows.filter(
        (o) =>
          o.externalOrderId.toLowerCase().includes(q) ||
          (o.externalShipmentId?.toLowerCase().includes(q) ?? false) ||
          o.primaryProductName.toLowerCase().includes(q) ||
          o.primarySellerSku.toLowerCase().includes(q)
      );
    }

    rows.sort((a, b) => Date.parse(b.orderDate) - Date.parse(a.orderDate));
    return rows;
  }

  public async upsertOrder(order: NormalizedOrder): Promise<UpsertOrderOutcome> {
    const now = new Date().toISOString();
    const idx = this.state.orders.findIndex(
      (existing) =>
        existing.marketplace === order.marketplace &&
        existing.sellerAccountId === order.sellerAccountId &&
        existing.externalOrderId === order.externalOrderId
    );

    if (idx < 0) {
      const created: NormalizedOrder = {
        ...order,
        id: makeId("ord"),
        createdAt: now,
        updatedAt: now,
      };
      this.state.orders.push(created);
      this.saveToDisk();
      return { action: "new", order: created };
    }

    const existing = this.state.orders[idx];
    if (existing.contentHash && order.contentHash && existing.contentHash === order.contentHash) {
      return { action: "skipped", order: existing };
    }

    const updated: NormalizedOrder = {
      ...order,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: now,
    };
    this.state.orders[idx] = updated;
    this.saveToDisk();
    return { action: "updated", order: updated };
  }

  public async createSyncLog(input: Omit<SyncLogRecord, "id">): Promise<SyncLogRecord> {
    const created: SyncLogRecord = { id: makeId("slog"), ...input };
    this.state.syncLogs.unshift(created);
    if (this.state.syncLogs.length > 100) {
      this.state.syncLogs = this.state.syncLogs.slice(0, 100);
    }
    this.saveToDisk();
    return created;
  }

  public async updateSyncLog(
    id: string,
    patch: Partial<Omit<SyncLogRecord, "id">>
  ): Promise<SyncLogRecord> {
    const idx = this.state.syncLogs.findIndex((l) => l.id === id);
    if (idx < 0) throw new Error(`SyncLog ${id} not found`);
    const updated: SyncLogRecord = { ...this.state.syncLogs[idx], ...patch };
    this.state.syncLogs[idx] = updated;
    this.saveToDisk();
    return updated;
  }

  public async listSyncLogs(limit = 30): Promise<SyncLogRecord[]> {
    return this.state.syncLogs.slice(0, limit);
  }

  public async listProductsWithListings(): Promise<ProductWithListings[]> {
    return this.state.products.map((product) => ({
      ...product,
      listings: {
        AMAZON:
          this.state.listings.find(
            (l) => l.productId === product.id && l.marketplace === "AMAZON"
          ) ?? null,
        FLIPKART:
          this.state.listings.find(
            (l) => l.productId === product.id && l.marketplace === "FLIPKART"
          ) ?? null,
      },
    }));
  }

  public async getProductWithListings(id: string): Promise<ProductWithListings | null> {
    const product = this.state.products.find((p) => p.id === id);
    if (!product) return null;
    return {
      ...product,
      listings: {
        AMAZON:
          this.state.listings.find(
            (l) => l.productId === product.id && l.marketplace === "AMAZON"
          ) ?? null,
        FLIPKART:
          this.state.listings.find(
            (l) => l.productId === product.id && l.marketplace === "FLIPKART"
          ) ?? null,
      },
    };
  }

  public async upsertProduct(
    input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<ProductRecord> {
    const now = new Date().toISOString();
    const idx = this.state.products.findIndex((p) => p.sku === input.sku);
    if (idx >= 0) {
      const updated: ProductRecord = {
        ...this.state.products[idx],
        ...input,
        updatedAt: now,
      };
      this.state.products[idx] = updated;
      this.saveToDisk();
      return updated;
    }
    const created: ProductRecord = {
      id: makeId("prod"),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.state.products.unshift(created);
    this.saveToDisk();
    return created;
  }

  public async upsertListing(
    input: Omit<MarketplaceListingRecord, "id" | "updatedAt">
  ): Promise<MarketplaceListingRecord> {
    const now = new Date().toISOString();
    const idx = this.state.listings.findIndex(
      (l) => l.productId === input.productId && l.marketplace === input.marketplace
    );
    if (idx >= 0) {
      const updated: MarketplaceListingRecord = {
        ...this.state.listings[idx],
        ...input,
        updatedAt: now,
      };
      this.state.listings[idx] = updated;
      this.saveToDisk();
      return updated;
    }
    const created: MarketplaceListingRecord = {
      id: makeId("lst"),
      ...input,
      updatedAt: now,
    };
    this.state.listings.push(created);
    this.saveToDisk();
    return created;
  }
}
