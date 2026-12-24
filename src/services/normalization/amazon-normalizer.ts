import type { AmazonOrderWithItems } from "@/integrations/amazon/types";
import { computeContentHash } from "@/lib/security/encryption";
import type {
  NormalizedOrder,
  NormalizedOrderItem,
  NormalizedOrderStatus,
} from "@/lib/types/domain";

const AMAZON_STATUS_MAP: Record<string, NormalizedOrderStatus> = {
  PENDING: "PENDING",
  PENDINGAVAILABILITY: "PENDING",
  INVOICEUNCONFIRMED: "PENDING",
  UNSHIPPED: "NEW",
  PARTIALLYSHIPPED: "PROCESSING",
  SHIPPED: "SHIPPED",
  CANCELED: "CANCELLED",
  CANCELLED: "CANCELLED",
  UNFULFILLABLE: "CANCELLED",
};

export function mapAmazonStatus(rawStatus: string): NormalizedOrderStatus {
  return AMAZON_STATUS_MAP[rawStatus.trim().toUpperCase()] ?? "UNKNOWN";
}

function parseMoney(value?: string): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeAmazonOrder(
  entry: AmazonOrderWithItems,
  sellerAccountId: string
): NormalizedOrder {
  const { order, items, isMock, itemFetchError } = entry;
  const currency =
    order.OrderTotal?.CurrencyCode ||
    items[0]?.ItemPrice?.CurrencyCode ||
    "INR";

  const normalizedItems: NormalizedOrderItem[] = items.map((item) => {
    const qty = item.QuantityOrdered || 1;
    // SP-API ItemPrice.Amount is total price for QuantityOrdered
    const itemTotal = parseMoney(item.ItemPrice?.Amount);
    const unitPrice = qty > 0 ? Number((itemTotal / qty).toFixed(2)) : itemTotal;
    const taxAmount = item.ItemTax?.Amount ? parseMoney(item.ItemTax.Amount) : null;

    return {
      externalItemId: item.OrderItemId,
      externalProductId: item.ASIN,
      sellerSku: item.SellerSKU ?? item.ASIN,
      productName: item.Title ?? `ASIN ${item.ASIN}`,
      quantity: qty,
      unitPrice,
      itemTotal,
      taxAmount,
      currency: item.ItemPrice?.CurrencyCode ?? currency,
      rawItemStatus: item.BuyerRequestedCancel?.IsBuyerRequestedCancel
        ? "BUYER_REQUESTED_CANCEL"
        : order.OrderStatus,
      rawItemPayload: item as unknown as Record<string, unknown>,
    };
  });

  const totalQuantity =
    normalizedItems.length > 0
      ? normalizedItems.reduce((sum, i) => sum + i.quantity, 0)
      : (order.NumberOfItemsShipped ?? 0) + (order.NumberOfItemsUnshipped ?? 0);

  const itemsSum = normalizedItems.reduce((sum, i) => sum + i.itemTotal, 0);
  const totalAmount = order.OrderTotal?.Amount
    ? parseMoney(order.OrderTotal.Amount)
    : itemsSum;

  const primaryItem = normalizedItems[0];
  const customerName =
    order.BuyerInfo?.BuyerName ?? order.ShippingAddress?.Name ?? null;

  const fulfillmentType =
    order.FulfillmentChannel === "AFN"
      ? "FBA (AFN)"
      : order.EasyShipShipmentStatus
        ? `Easy Ship (${order.FulfillmentChannel ?? "MFN"})`
        : order.FulfillmentChannel === "MFN"
          ? "Merchant Fulfilled (MFN)"
          : order.FulfillmentChannel ?? "UNKNOWN";

  const normalized: NormalizedOrder = {
    marketplace: "AMAZON",
    sellerAccountId,
    externalOrderId: order.AmazonOrderId,
    externalShipmentId: null,
    orderDate: order.PurchaseDate,
    lastUpdatedAt: order.LastUpdateDate ?? order.PurchaseDate,
    orderStatus: mapAmazonStatus(order.OrderStatus),
    rawStatus: order.OrderStatus,
    customerName,
    hasCustomerPii: Boolean(customerName),
    primaryProductName:
      primaryItem?.productName ??
      (itemFetchError ? "Order items unavailable (retry pending)" : "Unresolved Amazon Order"),
    primarySellerSku: primaryItem?.sellerSku ?? "N/A",
    totalQuantity,
    totalAmount: Number(totalAmount.toFixed(2)),
    currency,
    fulfillmentType,
    marketplaceMetadata: {
      marketplaceId: order.MarketplaceId ?? "A21TJRUUN4KGV",
      salesChannel: order.SalesChannel ?? "Amazon.in",
      fulfillmentChannel: order.FulfillmentChannel ?? null,
      orderType: order.OrderType ?? null,
      paymentMethod: order.PaymentMethod ?? null,
      paymentMethodDetails: order.PaymentMethodDetails ?? [],
      shipServiceLevel: order.ShipServiceLevel ?? null,
      easyShipShipmentStatus: order.EasyShipShipmentStatus ?? null,
      isPrime: Boolean(order.IsPrime),
      isBusinessOrder: Boolean(order.IsBusinessOrder),
      asins: normalizedItems.map((i) => i.externalProductId).filter(Boolean),
      itemFetchError: itemFetchError ?? null,
      piiNotice: customerName
        ? "Customer name provided under approved RDT/PII role"
        : "Hidden — SP-API Restricted Data Token (RDT) PII role not granted",
    },
    rawPayload: {
      order,
      items,
      isMock,
    },
    items: normalizedItems,
    isMock,
  };

  normalized.contentHash = computeContentHash({
    orderStatus: normalized.orderStatus,
    rawStatus: normalized.rawStatus,
    lastUpdatedAt: normalized.lastUpdatedAt,
    totalQuantity: normalized.totalQuantity,
    totalAmount: normalized.totalAmount,
    currency: normalized.currency,
    fulfillmentType: normalized.fulfillmentType,
    customerName: normalized.customerName,
    items: normalized.items.map((i) => ({
      id: i.externalItemId,
      sku: i.sellerSku,
      qty: i.quantity,
      total: i.itemTotal,
      rawStatus: i.rawItemStatus,
    })),
    easyShipShipmentStatus: order.EasyShipShipmentStatus ?? null,
  });

  return normalized;
}
