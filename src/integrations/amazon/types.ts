export interface AmazonMoney {
  CurrencyCode?: string;
  Amount?: string;
}

export interface AmazonAddress {
  Name?: string;
  AddressLine1?: string;
  City?: string;
  StateOrRegion?: string;
  PostalCode?: string;
  CountryCode?: string;
}

export interface AmazonBuyerInfo {
  BuyerEmail?: string;
  BuyerName?: string;
  BuyerCounty?: string;
  PurchaseOrderNumber?: string;
}

export interface AmazonOrder {
  AmazonOrderId: string;
  SellerOrderId?: string;
  PurchaseDate: string;
  LastUpdateDate: string;
  OrderStatus:
    | "PendingAvailability"
    | "Pending"
    | "Unshipped"
    | "PartiallyShipped"
    | "Shipped"
    | "InvoiceUnconfirmed"
    | "Canceled"
    | "Unfulfillable"
    | string;
  FulfillmentChannel?: "MFN" | "AFN" | string;
  SalesChannel?: string;
  OrderChannel?: string;
  ShipServiceLevel?: string;
  OrderTotal?: AmazonMoney;
  NumberOfItemsShipped?: number;
  NumberOfItemsUnshipped?: number;
  PaymentMethod?: string;
  PaymentMethodDetails?: string[];
  MarketplaceId?: string;
  ShipmentServiceLevelCategory?: string;
  EasyShipShipmentStatus?: string;
  OrderType?: string;
  EarliestShipDate?: string;
  LatestShipDate?: string;
  EarliestDeliveryDate?: string;
  LatestDeliveryDate?: string;
  IsBusinessOrder?: boolean;
  IsPrime?: boolean;
  IsGlobalExpressEnabled?: boolean;
  IsPremiumOrder?: boolean;
  IsSoldByAB?: boolean;
  BuyerInfo?: AmazonBuyerInfo;
  ShippingAddress?: AmazonAddress;
}

export interface AmazonOrderItem {
  ASIN: string;
  SellerSKU?: string;
  OrderItemId: string;
  Title?: string;
  QuantityOrdered: number;
  QuantityShipped?: number;
  ItemPrice?: AmazonMoney;
  ShippingPrice?: AmazonMoney;
  ItemTax?: AmazonMoney;
  ShippingTax?: AmazonMoney;
  PromotionDiscount?: AmazonMoney;
  CODFee?: AmazonMoney;
  IsGift?: boolean;
  ConditionId?: string;
  ConditionSubtypeId?: string;
  ProductInfo?: {
    NumberOfItems?: string | number;
  };
  TaxCollection?: {
    Model?: string;
    ResponsibleParty?: string;
  };
  BuyerRequestedCancel?: {
    IsBuyerRequestedCancel?: boolean;
    BuyerCancelReason?: string;
  };
}

export interface AmazonGetOrdersResponse {
  payload?: {
    Orders?: AmazonOrder[];
    NextToken?: string;
    LastUpdatedBefore?: string;
    CreatedBefore?: string;
  };
  errors?: Array<{
    code: string;
    message: string;
    details?: string;
  }>;
}

export interface AmazonGetOrderItemsResponse {
  payload?: {
    AmazonOrderId?: string;
    OrderItems?: AmazonOrderItem[];
    NextToken?: string;
  };
  errors?: Array<{
    code: string;
    message: string;
    details?: string;
  }>;
}

export interface AmazonOrderWithItems {
  order: AmazonOrder;
  items: AmazonOrderItem[];
  itemFetchError?: string;
  isMock: boolean;
}

export interface AmazonFetchOrdersParams {
  marketplaceId?: string;
  lastUpdatedAfter?: string;
  createdAfter?: string;
  nextToken?: string;
  maxResultsPerPage?: number;
  orderStatuses?: string[];
  maxPages?: number;
}

export interface AmazonFetchOrdersResult {
  orders: AmazonOrderWithItems[];
  pagesFetched: number;
  nextToken?: string;
  lastUpdatedBefore?: string;
  isMock: boolean;
  itemErrors: Array<{
    externalId: string;
    stage: "enrich";
    message: string;
    code?: string;
  }>;
}
