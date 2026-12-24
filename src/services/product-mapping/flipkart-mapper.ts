import type { ProductRecord } from "@/lib/types/domain";
import type { MappingValidationResult } from "./amazon-mapper";
import { CATEGORY_SCHEMAS, getRequiredFields, isAttributeFilled } from "./schemas";

export interface FlipkartMappingInput {
  externalIdentifier?: string | null;
  marketplaceSku?: string;
  attributes?: Record<string, unknown>;
}

export function mapProductToFlipkart(
  product: ProductRecord,
  overrides: FlipkartMappingInput = {}
): MappingValidationResult {
  const schema = CATEGORY_SCHEMAS[product.category] ?? CATEGORY_SCHEMAS.electronics;
  const attrs = overrides.attributes ?? {};

  const mapped: Record<string, unknown> = {
    vertical: schema.flipkartVertical,
    product_title: attrs.product_title ?? product.name,
    brand: attrs.brand ?? product.brand,
    description: attrs.description ?? product.description,
    color: attrs.color ?? product.color,
    hsn: attrs.hsn ?? product.hsnCode ?? null,
    mrp: attrs.mrp ?? product.mrp ?? product.price,
    selling_price: attrs.selling_price ?? product.price,
    currency: product.currency || "INR",
    stock_count: product.stock,
    image_urls: product.images,
    package_weight_grams: product.weightGrams,
    fsn: overrides.externalIdentifier ?? attrs.fsn ?? null,
    ...attrs,
  };

  const requiredFields = getRequiredFields(product.category, "FLIPKART");
  const missingRequiredFields: string[] = [];
  const validationErrors: string[] = [];

  for (const field of requiredFields) {
    if (!isAttributeFilled(mapped[field.key])) {
      missingRequiredFields.push(field.key);
    }
  }

  const mrp = Number(mapped.mrp);
  const sellingPrice = Number(mapped.selling_price);
  if (Number.isFinite(mrp) && Number.isFinite(sellingPrice) && sellingPrice > mrp) {
    validationErrors.push("Selling price cannot exceed MRP on Flipkart.");
  }

  const hsn = String(mapped.hsn ?? "").trim();
  if (hsn && !/^\d{4,8}$/.test(hsn)) {
    validationErrors.push("HSN code must be 4 to 8 numeric digits for GST compliance.");
  }

  const suggestedStatus =
    validationErrors.some((e) => e.includes("cannot exceed") || e.includes("HSN"))
      ? "ERROR"
      : missingRequiredFields.length > 0
        ? "INCOMPLETE"
        : "ACTIVE";

  return {
    marketplaceSku: overrides.marketplaceSku ?? `${product.sku}-FK`,
    externalIdentifier: overrides.externalIdentifier ?? null,
    categoryNode: schema.flipkartVertical,
    marketplaceAttributes: mapped,
    missingRequiredFields,
    validationErrors,
    suggestedStatus,
  };
}
