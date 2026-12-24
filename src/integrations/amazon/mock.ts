import type {
  AmazonFetchOrdersParams,
  AmazonFetchOrdersResult,
  AmazonOrder,
  AmazonOrderItem,
} from "./types";

const INDIA_MARKETPLACE_ID = "A21TJRUUN4KGV";

interface MockAmazonEntry {
  order: AmazonOrder;
  items: AmazonOrderItem[];
}

function buildMockAmazonDataset(): MockAmazonEntry[] {
  // Keep mock timestamps stable within the current UTC hour
  const anchorMs = Math.floor(Date.now() / 3600_000) * 3600_000;
  const hoursAgo = (h: number) => new Date(anchorMs - h * 3600_000).toISOString();

  return [
    {
      order: {
        AmazonOrderId: "403-8821940-1129403",
        PurchaseDate: hoursAgo(2),
        LastUpdateDate: hoursAgo(1.5),
        OrderStatus: "Unshipped",
        FulfillmentChannel: "MFN",
        SalesChannel: "Amazon.in",
        ShipServiceLevel: "Std IN Dom",
        OrderTotal: { CurrencyCode: "INR", Amount: "3498.00" },
        NumberOfItemsShipped: 0,
        NumberOfItemsUnshipped: 2,
        PaymentMethod: "Other",
        PaymentMethodDetails: ["UPI"],
        MarketplaceId: INDIA_MARKETPLACE_ID,
        ShipmentServiceLevelCategory: "Standard",
        EasyShipShipmentStatus: "PendingSchedule",
        OrderType: "StandardOrder",
        IsPrime: false,
        IsBusinessOrder: false,
      },
      items: [
        {
          ASIN: "B0CXYZ1001",
          SellerSKU: "UBZ-EAR-BLK-01",
          OrderItemId: "68828574383201",
          Title: "SonicWave True Wireless Earbuds (ANC, Matte Black)",
          QuantityOrdered: 2,
          QuantityShipped: 0,
          ItemPrice: { CurrencyCode: "INR", Amount: "3498.00" },
          ItemTax: { CurrencyCode: "INR", Amount: "533.59" },
          ShippingPrice: { CurrencyCode: "INR", Amount: "0.00" },
          ConditionId: "New",
          TaxCollection: { Model: "MarketplaceFacilitator", ResponsibleParty: "Amazon Seller Services Pvt Ltd" },
        },
      ],
    },
    {
      order: {
        AmazonOrderId: "404-2190441-5540219",
        PurchaseDate: hoursAgo(8),
        LastUpdateDate: hoursAgo(4),
        OrderStatus: "Shipped",
        FulfillmentChannel: "AFN",
        SalesChannel: "Amazon.in",
        ShipServiceLevel: "Expedited",
        OrderTotal: { CurrencyCode: "INR", Amount: "1299.00" },
        NumberOfItemsShipped: 1,
        NumberOfItemsUnshipped: 0,
        PaymentMethod: "Other",
        PaymentMethodDetails: ["Standard"],
        MarketplaceId: INDIA_MARKETPLACE_ID,
        ShipmentServiceLevelCategory: "Expedited",
        OrderType: "StandardOrder",
        IsPrime: true,
        IsBusinessOrder: false,
      },
      items: [
        {
          ASIN: "B0CXYZ2002",
          SellerSKU: "UBZ-TSH-NVY-L",
          OrderItemId: "68828574383202",
          Title: "AuraFit Combed Cotton Polo T-Shirt (Navy Blue, Large)",
          QuantityOrdered: 1,
          QuantityShipped: 1,
          ItemPrice: { CurrencyCode: "INR", Amount: "1299.00" },
          ItemTax: { CurrencyCode: "INR", Amount: "139.18" },
          ConditionId: "New",
        },
      ],
    },
    {
      order: {
        AmazonOrderId: "407-6612398-9901832",
        PurchaseDate: hoursAgo(30),
        LastUpdateDate: hoursAgo(12),
        OrderStatus: "Shipped",
        FulfillmentChannel: "AFN",
        SalesChannel: "Amazon.in",
        ShipServiceLevel: "Std IN Dom",
        OrderTotal: { CurrencyCode: "INR", Amount: "2499.00" },
        NumberOfItemsShipped: 1,
        NumberOfItemsUnshipped: 0,
        PaymentMethod: "COD",
        PaymentMethodDetails: ["CashOnDelivery"],
        MarketplaceId: INDIA_MARKETPLACE_ID,
        OrderType: "StandardOrder",
        IsPrime: true,
        IsBusinessOrder: false,
      },
      items: [
        {
          ASIN: "B0CXYZ3003",
          SellerSKU: "UBZ-KTL-STL-15",
          OrderItemId: "68828574383203",
          Title: "VoltBrew Stainless Steel Electric Kettle 1.5L",
          QuantityOrdered: 1,
          QuantityShipped: 1,
          ItemPrice: { CurrencyCode: "INR", Amount: "2499.00" },
          ItemTax: { CurrencyCode: "INR", Amount: "381.20" },
          ConditionId: "New",
        },
      ],
    },
    {
      order: {
        AmazonOrderId: "405-7740129-3318840",
        PurchaseDate: hoursAgo(1),
        LastUpdateDate: hoursAgo(0.5),
        OrderStatus: "Pending",
        FulfillmentChannel: "MFN",
        SalesChannel: "Amazon.in",
        ShipServiceLevel: "Std IN Dom",
        NumberOfItemsShipped: 0,
        NumberOfItemsUnshipped: 1,
        MarketplaceId: INDIA_MARKETPLACE_ID,
        OrderType: "StandardOrder",
        IsPrime: false,
        IsBusinessOrder: true,
      },
      items: [
        {
          ASIN: "B0CXYZ1001",
          SellerSKU: "UBZ-EAR-BLK-01",
          OrderItemId: "68828574383204",
          Title: "SonicWave True Wireless Earbuds (ANC, Matte Black)",
          QuantityOrdered: 1,
          QuantityShipped: 0,
          ConditionId: "New",
        },
      ],
    },
    {
      order: {
        AmazonOrderId: "408-5102938-7746512",
        PurchaseDate: hoursAgo(52),
        LastUpdateDate: hoursAgo(36),
        OrderStatus: "Canceled",
        FulfillmentChannel: "MFN",
        SalesChannel: "Amazon.in",
        OrderTotal: { CurrencyCode: "INR", Amount: "899.00" },
        NumberOfItemsShipped: 0,
        NumberOfItemsUnshipped: 0,
        MarketplaceId: INDIA_MARKETPLACE_ID,
        OrderType: "StandardOrder",
      },
      items: [
        {
          ASIN: "B0CXYZ4004",
          SellerSKU: "UBZ-BTL-SLV-75",
          OrderItemId: "68828574383205",
          Title: "HydroPeak Insulated Steel Bottle 750ml",
          QuantityOrdered: 1,
          QuantityShipped: 0,
          ItemPrice: { CurrencyCode: "INR", Amount: "899.00" },
          ConditionId: "New",
          BuyerRequestedCancel: {
            IsBuyerRequestedCancel: true,
            BuyerCancelReason: "Ordered by mistake",
          },
        },
      ],
    },
    {
      order: {
        AmazonOrderId: "402-9918273-4410293",
        PurchaseDate: hoursAgo(96),
        LastUpdateDate: hoursAgo(20),
        OrderStatus: "Unshipped",
        FulfillmentChannel: "MFN",
        SalesChannel: "Amazon.in",
        OrderTotal: { CurrencyCode: "INR", Amount: "4199.00" },
        NumberOfItemsShipped: 0,
        NumberOfItemsUnshipped: 1,
        PaymentMethod: "Other",
        PaymentMethodDetails: ["CreditCard"],
        MarketplaceId: INDIA_MARKETPLACE_ID,
        EasyShipShipmentStatus: "ReadyForPickup",
        OrderType: "StandardOrder",
        IsBusinessOrder: true,
      },
      items: [
        {
          ASIN: "B0CXYZ5005",
          SellerSKU: "UBZ-MIX-GRY-750",
          OrderItemId: "68828574383206",
          Title: "ChefPro 750W Mixer Grinder with 3 Stainless Jars",
          QuantityOrdered: 1,
          QuantityShipped: 0,
          ItemPrice: { CurrencyCode: "INR", Amount: "4199.00" },
          ItemTax: { CurrencyCode: "INR", Amount: "640.53" },
          ConditionId: "New",
        },
      ],
    },
  ];
}

export async function fetchAmazonOrdersMock(
  params: AmazonFetchOrdersParams
): Promise<AmazonFetchOrdersResult> {
  const dataset = buildMockAmazonDataset();
  const afterMs = params.lastUpdatedAfter ? Date.parse(params.lastUpdatedAfter) : 0;

  const filtered = dataset.filter((entry) => {
    if (afterMs > 0 && Date.parse(entry.order.LastUpdateDate) < afterMs) {
      return false;
    }
    if (params.orderStatuses?.length) {
      return params.orderStatuses.includes(entry.order.OrderStatus);
    }
    return true;
  });

  const pageSize = 3;
  const maxPages = params.maxPages ?? 10;
  let pagesFetched = 0;
  const collected: AmazonFetchOrdersResult["orders"] = [];
  let cursor = 0;

  while (cursor < filtered.length && pagesFetched < maxPages) {
    const slice = filtered.slice(cursor, cursor + pageSize);
    pagesFetched += 1;
    for (const entry of slice) {
      collected.push({
        order: entry.order,
        items: entry.items,
        isMock: true,
      });
    }
    cursor += pageSize;
  }

  return {
    orders: collected,
    pagesFetched: Math.max(1, pagesFetched),
    lastUpdatedBefore: new Date().toISOString(),
    isMock: true,
    itemErrors: [],
  };
}
