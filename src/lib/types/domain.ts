export type Marketplace = "AMAZON" | "FLIPKART";

export type ConnectionStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "ERROR"
  | "MOCK_CONNECTED";

export type RuntimeMode = "live" | "mock";

export type NormalizedOrderStatus =
  | "PENDING"
  | "NEW"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED"
  | "UNKNOWN";

export type ListingStatus =
  | "ACTIVE"
  | "DRAFT"
  | "INCOMPLETE"
  | "SUPPRESSED"
  | "ERROR";

export type SyncRunStatus = "RUNNING" | "SUCCESS" | "PARTIAL" | "FAILED";

export type ProductCategory = "electronics" | "apparel" | "home_kitchen";

export interface MarketplaceConnectionRecord {
  id: string;
  marketplace: Marketplace;
  sellerAccountId: string;
  displayName: string;
  status: ConnectionStatus;
  mode: RuntimeMode;
  encryptedAccessToken?: string | null;
  encryptedRefreshToken?: string | null;
  tokenExpiresAt?: string | null;
  refreshTokenExpiresAt?: string | null;
  scopes?: string | null;
  metadata?: Record<string, unknown> | null;
  lastError?: string | null;
  connectedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMarketplaceConnection {
  id: string;
  marketplace: Marketplace;
  sellerAccountId: string;
  displayName: string;
  status: ConnectionStatus;
  mode: RuntimeMode;
  modeReason: string;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  tokenExpiresAt: string | null;
  scopes: string | null;
  endpoint: string;
  oauthAuthorizeAvailable: boolean;
  lastError: string | null;
  connectedAt: string | null;
  updatedAt: string;
}

export interface SyncStateRecord {
  id: string;
  marketplace: Marketplace;
  sellerAccountId: string;
  connectionId?: string | null;
  lastSuccessfulSyncAt: string | null;
  lastCursor: string | null;
  lastMode: RuntimeMode | null;
  lastStatus: SyncRunStatus | null;
  lastError: string | null;
  overlapMinutes: number;
  updatedAt: string;
}

export interface NormalizedOrderItem {
  externalItemId: string;
  externalProductId?: string | null;
  sellerSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  itemTotal: number;
  taxAmount?: number | null;
  currency: string;
  rawItemStatus?: string | null;
  rawItemPayload?: Record<string, unknown> | null;
}

export interface NormalizedOrder {
  id?: string;
  marketplace: Marketplace;
  sellerAccountId: string;
  externalOrderId: string;
  externalShipmentId?: string | null;
  orderDate: string;
  lastUpdatedAt: string;
  orderStatus: NormalizedOrderStatus;
  rawStatus: string;
  customerName: string | null;
  hasCustomerPii: boolean;
  primaryProductName: string;
  primarySellerSku: string;
  totalQuantity: number;
  totalAmount: number;
  currency: string;
  fulfillmentType: string;
  contentHash?: string;
  marketplaceMetadata: Record<string, unknown>;
  rawPayload: Record<string, unknown>;
  items: NormalizedOrderItem[];
  isMock: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SyncItemError {
  externalId: string;
  stage: "fetch" | "enrich" | "normalize" | "persist";
  message: string;
  code?: string;
}

export interface SyncLogRecord {
  id: string;
  marketplace: Marketplace;
  sellerAccountId: string;
  connectionId?: string | null;
  mode: RuntimeMode;
  syncType: "incremental" | "full";
  status: SyncRunStatus;
  startedAt: string;
  completedAt: string | null;
  windowStart: string | null;
  windowEnd: string | null;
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
  itemErrors: SyncItemError[];
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  brand: string;
  description: string;
  category: ProductCategory;
  price: number;
  currency: string;
  mrp: number | null;
  color: string;
  stock: number;
  images: string[];
  hsnCode: string | null;
  weightGrams: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceListingRecord {
  id: string;
  productId: string;
  marketplace: Marketplace;
  marketplaceSku: string;
  externalIdentifier: string | null;
  listingStatus: ListingStatus;
  categoryNode: string | null;
  marketplaceAttributes: Record<string, unknown>;
  missingRequiredFields: string[];
  validationErrors: string[];
  lastMappedAt: string;
  updatedAt: string;
}

export interface ProductWithListings extends ProductRecord {
  listings: {
    AMAZON: MarketplaceListingRecord | null;
    FLIPKART: MarketplaceListingRecord | null;
  };
}

export interface OverviewStats {
  totalOrders: number;
  amazonOrders: number;
  flipkartOrders: number;
  newOrders: number;
  lastSuccessfulSyncAt: string | null;
  storageMode: "prisma" | "memory";
  isAnyMockMode: boolean;
  connections: PublicMarketplaceConnection[];
  syncStates: SyncStateRecord[];
  latestSyncSummary: {
    totalFetched: number;
    newRecords: number;
    updatedRecords: number;
    duplicateSkipped: number;
    failedRecords: number;
    lastSyncAt: string | null;
    lastMarketplace: Marketplace | null;
    lastMode: RuntimeMode | null;
    lastStatus: SyncRunStatus | null;
  };
}

export interface IntegrationErrorPayload {
  code: string;
  message: string;
  marketplace: Marketplace;
  statusCode?: number;
  retryable: boolean;
  retryAfterMs?: number;
  details?: Record<string, unknown>;
}
