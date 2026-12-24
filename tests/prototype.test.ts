import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MemoryMarketplaceRepository } from "../src/lib/database/memory-store";
import {
  computeContentHash,
  decryptSecret,
  encryptSecret,
  signOAuthState,
  verifyOAuthState,
} from "../src/lib/security/encryption";
import {
  normalizeAmazonOrder,
  normalizeFlipkartShipment,
} from "../src/services/normalization";
import {
  mapProductToAmazon,
  mapProductToFlipkart,
} from "../src/services/product-mapping";
import { computeSyncWindowStart } from "../src/services/sync/sync-service";

describe("Security & Encryption helpers", () => {
  it("encrypts and decrypts secrets round-trip with AES-256-GCM", () => {
    const key = "0123456789abcdef0123456789abcdef";
    const secret = "Atzr|IwEBIFakeRefreshTokenForTesting12345";
    const encrypted = encryptSecret(secret, key);

    assert.ok(encrypted.startsWith("v1:"));
    assert.notEqual(encrypted, secret);
    assert.equal(decryptSecret(encrypted, key), secret);
  });

  it("signs and verifies OAuth CSRF state payloads", () => {
    const state = signOAuthState({
      marketplace: "FLIPKART",
      sellerAccountId: "flipkart-in-test",
      ts: String(Date.now()),
    });
    const verified = verifyOAuthState(state);
    assert.equal(verified?.marketplace, "FLIPKART");
    assert.equal(verified?.sellerAccountId, "flipkart-in-test");
    assert.equal(verifyOAuthState(`${state}tampered`), null);
  });

  it("produces deterministic content hashes independent of key order", () => {
    const h1 = computeContentHash({ a: 1, b: { y: 2, x: 3 } });
    const h2 = computeContentHash({ b: { x: 3, y: 2 }, a: 1 });
    assert.equal(h1, h2);
  });
});

describe("Normalization — Amazon IN SP-API & Flipkart Seller API v3", () => {
  it("normalizes Amazon SP-API Orders v0 preserving raw payload and PII restriction", () => {
    const result = normalizeAmazonOrder(
      {
        isMock: true,
        order: {
          AmazonOrderId: "403-1111111-2222222",
          PurchaseDate: "2026-12-20T10:00:00Z",
          LastUpdateDate: "2026-12-20T11:00:00Z",
          OrderStatus: "Unshipped",
          FulfillmentChannel: "AFN",
          MarketplaceId: "A21TJRUUN4KGV",
          OrderTotal: { CurrencyCode: "INR", Amount: "2499.00" },
          IsPrime: true,
        },
        items: [
          {
            ASIN: "B0TEST0001",
            SellerSKU: "SKU-001",
            OrderItemId: "OI-1",
            Title: "Test Product",
            QuantityOrdered: 2,
            ItemPrice: { CurrencyCode: "INR", Amount: "2499.00" },
          },
        ],
      },
      "amazon-in-default"
    );

    assert.equal(result.marketplace, "AMAZON");
    assert.equal(result.orderStatus, "NEW");
    assert.equal(result.customerName, null);
    assert.equal(result.hasCustomerPii, false);
    assert.equal(result.totalQuantity, 2);
    assert.equal(result.totalAmount, 2499);
    assert.equal(result.fulfillmentType, "FBA (AFN)");
    assert.equal(result.marketplaceMetadata.marketplaceId, "A21TJRUUN4KGV");
    assert.equal(result.marketplaceMetadata.isPrime, true);
    assert.ok(result.contentHash);
  });

  it("normalizes Amazon Pending order with missing pricing gracefully", () => {
    const result = normalizeAmazonOrder(
      {
        isMock: true,
        order: {
          AmazonOrderId: "403-3333333-4444444",
          PurchaseDate: "2026-12-20T10:00:00Z",
          LastUpdateDate: "2026-12-20T10:05:00Z",
          OrderStatus: "Pending",
          NumberOfItemsUnshipped: 1,
        },
        items: [],
      },
      "amazon-in-default"
    );

    assert.equal(result.orderStatus, "PENDING");
    assert.equal(result.totalAmount, 0);
    assert.equal(result.totalQuantity, 1);
  });

  it("normalizes Flipkart shipment separating orders by orderId", () => {
    const normalized = normalizeFlipkartShipment(
      {
        shipmentId: "FMPP001",
        dispatchType: "preDispatch",
        buyerName: null,
        isMock: true,
        shipment: {
          shipmentId: "FMPP001",
          updatedAt: "2026-12-21T08:00:00Z",
          locationId: "LOC_BLR",
          orderItems: [],
        },
        orderItems: [
          {
            orderItemId: "OI-A",
            orderId: "OD-100",
            orderDate: "2026-12-21T07:00:00Z",
            status: "APPROVED",
            quantity: 1,
            sku: "SKU-A",
            fsn: "FSNA",
            title: "Item A",
            priceComponents: { sellingPrice: 500, totalPrice: 500 },
          },
          {
            orderItemId: "OI-B",
            orderId: "OD-200",
            orderDate: "2026-12-21T07:10:00Z",
            status: "PACKED",
            quantity: 2,
            sku: "SKU-B",
            fsn: "FSNB",
            title: "Item B",
            priceComponents: { sellingPrice: 300, totalPrice: 600 },
          },
        ],
      },
      "flipkart-in-default"
    );

    assert.equal(normalized.length, 2);
    const od100 = normalized.find((o) => o.externalOrderId === "OD-100");
    const od200 = normalized.find((o) => o.externalOrderId === "OD-200");
    assert.equal(od100?.orderStatus, "NEW");
    assert.equal(od100?.externalShipmentId, "FMPP001");
    assert.equal(od200?.orderStatus, "PROCESSING");
    assert.equal(od200?.totalAmount, 600);
  });
});

describe("Incremental Synchronization & Idempotent Persistence", () => {
  it("applies overlap window on incremental sync and falls back to lookback on first run", () => {
    const now = new Date("2026-12-23T12:00:00.000Z");

    const first = computeSyncWindowStart({
      lastSuccessfulSyncAt: null,
      forceFullSync: false,
      overlapMinutes: 15,
      initialLookbackDays: 7,
      now,
    });
    assert.equal(first.syncType, "full");
    assert.equal(first.windowStart, "2026-12-16T12:00:00.000Z");

    const incremental = computeSyncWindowStart({
      lastSuccessfulSyncAt: "2026-12-23T11:00:00.000Z",
      forceFullSync: false,
      overlapMinutes: 15,
      initialLookbackDays: 7,
      now,
    });
    assert.equal(incremental.syncType, "incremental");
    assert.equal(incremental.windowStart, "2026-12-23T10:45:00.000Z");
  });

  it("classifies upserts as new, skipped (duplicate), and updated when changed", async () => {
    const repo = new MemoryMarketplaceRepository({ persistToFile: false });

    const base = normalizeAmazonOrder(
      {
        isMock: true,
        order: {
          AmazonOrderId: "403-9999999-0000001",
          PurchaseDate: "2026-12-22T10:00:00Z",
          LastUpdateDate: "2026-12-22T10:00:00Z",
          OrderStatus: "Unshipped",
          OrderTotal: { CurrencyCode: "INR", Amount: "1500.00" },
        },
        items: [
          {
            ASIN: "B0IDEM01",
            SellerSKU: "IDEM-SKU",
            OrderItemId: "ITEM-1",
            Title: "Idempotency Item",
            QuantityOrdered: 1,
            ItemPrice: { CurrencyCode: "INR", Amount: "1500.00" },
          },
        ],
      },
      "amazon-in-default"
    );

    const first = await repo.upsertOrder(base);
    assert.equal(first.action, "new");

    const second = await repo.upsertOrder(base);
    assert.equal(second.action, "skipped");

    const changed = normalizeAmazonOrder(
      {
        isMock: true,
        order: {
          AmazonOrderId: "403-9999999-0000001",
          PurchaseDate: "2026-12-22T10:00:00Z",
          LastUpdateDate: "2026-12-22T14:00:00Z",
          OrderStatus: "Shipped",
          OrderTotal: { CurrencyCode: "INR", Amount: "1500.00" },
        },
        items: [
          {
            ASIN: "B0IDEM01",
            SellerSKU: "IDEM-SKU",
            OrderItemId: "ITEM-1",
            Title: "Idempotency Item",
            QuantityOrdered: 1,
            ItemPrice: { CurrencyCode: "INR", Amount: "1500.00" },
          },
        ],
      },
      "amazon-in-default"
    );

    const third = await repo.upsertOrder(changed);
    assert.equal(third.action, "updated");
    assert.equal(third.order.orderStatus, "SHIPPED");
  });
});

describe("Product Attribute Mapping & Validation", () => {
  const sampleProduct = {
    id: "prod_1",
    sku: "SKU-TEST-ELEC",
    name: "Test ANC Headphones",
    brand: "AudioBrand",
    description: "Wireless headphones",
    category: "electronics" as const,
    price: 1999,
    mrp: 2999,
    currency: "INR",
    color: "Black",
    stock: 25,
    images: ["https://cdn.example.com/img.jpg"],
    hsnCode: "85183000",
    weightGrams: 220,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("marks Amazon listing INCOMPLETE when mandatory India fields are missing", () => {
    const res = mapProductToAmazon(sampleProduct);
    assert.equal(res.suggestedStatus, "INCOMPLETE");
    assert.ok(res.missingRequiredFields.includes("country_of_origin"));
    assert.ok(res.missingRequiredFields.includes("external_product_id"));
  });

  it("marks Amazon listing ACTIVE when all mandatory fields are present", () => {
    const res = mapProductToAmazon(sampleProduct, {
      externalIdentifier: "B0ACTIVE01",
      attributes: {
        external_product_id: "8901234567890",
        country_of_origin: "IN",
        warranty_description: "1 Year",
        batteries_required: true,
      },
    });
    assert.equal(res.suggestedStatus, "ACTIVE");
    assert.equal(res.missingRequiredFields.length, 0);
  });

  it("flags Flipkart validation errors when selling_price > mrp or HSN invalid", () => {
    const res = mapProductToFlipkart(sampleProduct, {
      attributes: {
        hsn: "BADHSN",
        selling_price: 3500,
        mrp: 2999,
        procurement_sla: 2,
        model_id: "M1",
        connectivity_type: "Bluetooth 5.3",
        domestic_warranty: "1 Year",
        country_of_origin: "India",
      },
    });
    assert.equal(res.suggestedStatus, "ERROR");
    assert.equal(res.validationErrors.length, 2);
  });
});
