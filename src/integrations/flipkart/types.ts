export type FlipkartDispatchType = "preDispatch" | "postDispatch" | "cancelled";

export interface FlipkartOrderItemPriceComponents {
  sellingPrice?: number;
  totalPrice?: number;
  shippingCharge?: number;
  customerPrice?: number;
  flipkartDiscount?: number;
}

export interface FlipkartOrderItem {
  orderItemId: string;
  orderId: string;
  cancellationGroupId?: string;
  orderDate: string;
  cancellationDate?: string | null;
  paymentType?: "PREPAID" | "COD" | string;
  status: string;
  cancellationReason?: string | null;
  cancellationSubReason?: string | null;
  courierReturn?: boolean;
  quantity: number;
  fsn?: string;
  sku: string;
  listingId?: string;
  hsn?: string;
  title: string;
  packageIds?: string[];
  priceComponents?: FlipkartOrderItemPriceComponents;
  serviceProfile?: string;
  is_replacement?: boolean;
  subItems?: Array<{
    subItemId?: string;
    sku?: string;
    title?: string;
    quantity?: number;
  }>;
}

export interface FlipkartShipmentSummary {
  shipmentId: string;
  dispatchByDate?: string;
  dispatchAfterDate?: string;
  updatedAt?: string;
  locationId?: string;
  hold?: boolean;
  mps?: boolean;
  packagingPolicy?: string;
  shipmentType?: string;
  orderItems: FlipkartOrderItem[];
  forms?: Array<{ name?: string; link?: string; automated?: boolean }>;
  subShipments?: Array<Record<string, unknown>>;
}

export interface FlipkartShipmentFilterPayload {
  filter: {
    type: FlipkartDispatchType;
    states: string[];
    sku?: string[];
    orderDate?: {
      fromDate?: string;
      toDate?: string;
    };
    modifiedDate?: {
      fromDate?: string;
      toDate?: string;
    };
    dispatchByDate?: {
      fromDate?: string;
      toDate?: string;
    };
  };
  pagination?: {
    pageSize?: number;
  };
  sort?: {
    field: "orderDate" | "dispatchByDate" | "modifiedDate";
    order: "asc" | "desc";
  };
}

export interface FlipkartShipmentFilterResponse {
  hasMore?: boolean;
  nextPageUrl?: string | null;
  shipments?: FlipkartShipmentSummary[];
  errors?: Array<{
    type?: string;
    code?: string;
    message?: string;
  }>;
}

export interface FlipkartShipmentDetailsResponse {
  shipments?: Array<
    FlipkartShipmentSummary & {
      deliveryAddress?: {
        firstName?: string;
        lastName?: string;
        city?: string;
        state?: string;
        pincode?: string;
      };
      billingAddress?: {
        firstName?: string;
        lastName?: string;
      };
      buyerDetails?: {
        firstName?: string;
        lastName?: string;
      };
    }
  >;
}

export interface FlipkartProcessedShipment {
  shipmentId: string;
  dispatchType: FlipkartDispatchType;
  shipment: FlipkartShipmentSummary;
  buyerName?: string | null;
  orderItems: FlipkartOrderItem[];
  detailFetchError?: string;
  isMock: boolean;
}

export interface FlipkartFetchShipmentsParams {
  modifiedAfter?: string;
  orderDateFrom?: string;
  orderDateTo?: string;
  dispatchTypes?: FlipkartDispatchType[];
  pageSize?: number;
  maxPages?: number;
  storedAccessToken?: string | null;
  storedRefreshToken?: string | null;
  onTokensRefreshed?: (tokens: FlipkartTokenBundle) => Promise<void>;
}

export interface FlipkartTokenBundle {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresInSec: number;
  refreshTokenExpiresInSec?: number;
  scope?: string;
  expiresAt: string;
  refreshTokenExpiresAt?: string;
}

export interface FlipkartFetchShipmentsResult {
  shipments: FlipkartProcessedShipment[];
  pagesFetched: number;
  hasMore: boolean;
  nextPageUrl?: string | null;
  isMock: boolean;
  itemErrors: Array<{
    externalId: string;
    stage: "fetch" | "enrich";
    message: string;
    code?: string;
  }>;
}

export const FLIPKART_STATES_BY_TYPE: Record<FlipkartDispatchType, string[]> = {
  preDispatch: ["APPROVED", "PACKING_IN_PROGRESS", "FORM_FAILED", "PACKED", "READY_TO_DISPATCH"],
  postDispatch: ["DELIVERED", "SHIPPED", "IN_TRANSIT", "RETURNED", "PICKUP_COMPLETE"],
  cancelled: ["CANCELLED", "CANCELLED_BY_BUYER", "CANCELLED_BY_SELLER"],
};
