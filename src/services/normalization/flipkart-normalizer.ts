import type {
  FlipkartOrderItem,
  FlipkartProcessedShipment,
} from "@/integrations/flipkart/types";
import { computeContentHash } from "@/lib/security/encryption";
import type {
  NormalizedOrder,
  NormalizedOrderItem,
  NormalizedOrderStatus,
} from "@/lib/types/domain";

const FLIPKART_STATUS_MAP: Record<string, NormalizedOrderStatus> = {
  APPROVED: "NEW",
  PACKING_IN_PROGRESS: "PROCESSING",
  FORM_FAILED: "PROCESSING",
  PACKED: "PROCESSING",
  READY_TO_DISPATCH: "PROCESSING",
  PICKUP_COMPLETE: "SHIPPED",
  SHIPPED: "SHIPPED",
  IN_TRANSIT: "SHIPPED",
  DELIVERED: "DELIVERED",
  RETURNED: "RETURNED",
  CANCELLED: "CANCELLED",
  CANCELLED_BY_BUYER: "CANCELLED",
  CANCELLED_BY_SELLER: "CANCELLED",
};

export function mapFlipkartStatus(rawStatus: string): NormalizedOrderStatus {
  return FLIPKART_STATUS_MAP[rawStatus.trim().toUpperCase()] ?? "UNKNOWN";
}

function aggregateOrderStatus(items: FlipkartOrderItem[]): {
  rawStatus: string;
  normalized: NormalizedOrderStatus;
} {
  if (items.length === 0) {
    return { rawStatus: "UNKNOWN", normalized: "UNKNOWN" };
  }
  const primary = items[0].status;
  return { rawStatus: primary, normalized: mapFlipkartStatus(primary) };
}

export function normalizeFlipkartShipment(
  processed: FlipkartProcessedShipment,
  sellerAccountId: string
): NormalizedOrder[] {
  const { shipment, orderItems, dispatchType, buyerName, detailFetchError, isMock } = processed;

  if (!orderItems || orderItems.length === 0) {
    return [];
  }

  const byOrderId = new Map<string, FlipkartOrderItem[]>();
  for (const item of orderItems) {
    const existing = byOrderId.get(item.orderId) ?? [];
    existing.push(item);
    byOrderId.set(item.orderId, existing);
  }

  const results: NormalizedOrder[] = [];

  for (const [orderId, groupedItems] of byOrderId.entries()) {
    const normalizedItems: NormalizedOrderItem[] = groupedItems.map((item) => {
      const qty = item.quantity || 1;
      const total =
        item.priceComponents?.totalPrice ??
        (item.priceComponents?.sellingPrice ?? 0) * qty;
      const unitPrice =
        item.priceComponents?.sellingPrice ??
        (qty > 0 ? Number((total / qty).toFixed(2)) : total);

      return {
        externalItemId: item.orderItemId,
        externalProductId: item.fsn ?? null,
        sellerSku: item.sku,
        productName: item.title,
        quantity: qty,
        unitPrice: Number(unitPrice.toFixed(2)),
        itemTotal: Number(total.toFixed(2)),
        taxAmount: null,
        currency: "INR",
        rawItemStatus: item.status,
        rawItemPayload: item as unknown as Record<string, unknown>,
      };
    });

    const first = groupedItems[0];
    const { rawStatus, normalized: orderStatus } = aggregateOrderStatus(groupedItems);
    const totalQuantity = normalizedItems.reduce((sum, i) => sum + i.quantity, 0);
    const totalAmount = normalizedItems.reduce((sum, i) => sum + i.itemTotal, 0);

    const lastUpdatedAt =
      shipment.updatedAt ??
      first.cancellationDate ??
      first.orderDate;

    const serviceProfile = first.serviceProfile ?? "SELLER_FULFILLED";
    const fulfillmentType =
      serviceProfile === "FBF"
        ? "Flipkart Assured (FBF)"
        : serviceProfile === "FBF_LITE"
          ? "FBF Lite"
          : serviceProfile === "SELLER_FULFILLED"
            ? "Seller Fulfilled (Non-FBF)"
            : serviceProfile;

    const normalized: NormalizedOrder = {
      marketplace: "FLIPKART",
      sellerAccountId,
      externalOrderId: orderId,
      externalShipmentId: shipment.shipmentId,
      orderDate: first.orderDate,
      lastUpdatedAt,
      orderStatus,
      rawStatus,
      customerName: buyerName ?? null,
      hasCustomerPii: Boolean(buyerName),
      primaryProductName: normalizedItems[0].productName,
      primarySellerSku: normalizedItems[0].sellerSku,
      totalQuantity,
      totalAmount: Number(totalAmount.toFixed(2)),
      currency: "INR",
      fulfillmentType,
      marketplaceMetadata: {
        shipmentId: shipment.shipmentId,
        dispatchType,
        dispatchByDate: shipment.dispatchByDate ?? null,
        dispatchAfterDate: shipment.dispatchAfterDate ?? null,
        locationId: shipment.locationId ?? null,
        hold: Boolean(shipment.hold),
        mps: Boolean(shipment.mps),
        shipmentType: shipment.shipmentType ?? null,
        paymentType: first.paymentType ?? null,
        serviceProfile,
        fsns: normalizedItems.map((i) => i.externalProductId).filter(Boolean),
        listingIds: groupedItems.map((i) => i.listingId).filter(Boolean),
        hsnCodes: groupedItems.map((i) => i.hsn).filter(Boolean),
        cancellationReason: first.cancellationReason ?? null,
        detailFetchError: detailFetchError ?? null,
        piiNotice: buyerName
          ? "Buyer details provided via shipment enrichment"
          : "Hidden — Flipkart Seller API v3 restricts customer PII",
      },
      rawPayload: {
        shipment,
        orderItems: groupedItems,
        dispatchType,
        isMock,
      },
      items: normalizedItems,
      isMock,
    };

    normalized.contentHash = computeContentHash({
      orderStatus: normalized.orderStatus,
      rawStatus: normalized.rawStatus,
      externalShipmentId: normalized.externalShipmentId,
      lastUpdatedAt: normalized.lastUpdatedAt,
      totalQuantity: normalized.totalQuantity,
      totalAmount: normalized.totalAmount,
      fulfillmentType: normalized.fulfillmentType,
      hold: Boolean(shipment.hold),
      items: normalized.items.map((i) => ({
        id: i.externalItemId,
        sku: i.sellerSku,
        qty: i.quantity,
        total: i.itemTotal,
        rawStatus: i.rawItemStatus,
      })),
    });

    results.push(normalized);
  }

  return results;
}
