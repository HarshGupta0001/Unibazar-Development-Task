import type { ListingStatus, ProductRecord } from "@/lib/types/domain";
import { CATEGORY_SCHEMAS, getRequiredFields, isAttributeFilled } from "./schemas";

export interface AmazonMappingInput {
  externalIdentifier?: string | null;
  marketplaceSku?: string;
  attributes?: Record<string, unknown>;
}

export interface MappingValidationResult {
  marketplaceSku: string;
  externalIdentifier: string | null;
  categoryNode: string;
  marketplaceAttributes: Record<string, unknown>;
  missingRequiredFields: string[];
  validationErrors: string[];
  suggestedStatus: ListingStatus;
}

export function mapProductToAmazon(
  product: ProductRecord,
  overrides: AmazonMappingInput = {}
): MappingValidationResult {
  const schema = CATEGORY_SCHEMAS[product.category] ?? CATEGORY_SCHEMAS.electronics;
  const attrs = overrides.attributes ?? {};

  const mapped: Record<string, unknown> = {
    marketplace_id: "A21TJRUUN4KGV",
    product_type: schema.amazonProductType,
    recommended_browse_nodes: schema.amazonBrowseNode,
    item_name: attrs.item_name ?? product.name,
    brand: attrs.brand ?? product.brand,
    product_description: attrs.product_description ?? product.description,
    color: attrs.color ?? product.color,
    maximum_retail_price: attrs.maximum_retail_price ?? product.mrp ?? product.price,
    our_price: attrs.our_price ?? product.price,
    currency: product.currency || "INR",
    fulfillment_availability_quantity: product.stock,
    main_product_image_locator: product.images[0] ?? null,
    other_product_image_locator: product.images.slice(1),
    item_weight_grams: product.weightGrams,
    ...attrs,
  };

  const requiredFields = getRequiredFields(product.category, "AMAZON");
  const missingRequiredFields: string[] = [];
  const validationErrors: string[] = [];

  for (const field of requiredFields) {
    if (!isAttributeFilled(mapped[field.key])) {
      missingRequiredFields.push(field.key);
    }
  }

  const mrp = Number(mapped.maximum_retail_price);
  const price = Number(mapped.our_price);
  if (Number.isFinite(mrp) && Number.isFinite(price) && price > mrp) {
    validationErrors.push("Selling price (our_price) cannot exceed MRP on Amazon India.");
  }

  if (product.images.length === 0) {
    validationErrors.push("At least one main product image URL is recommended for Amazon Buy Box.");
  }

  const suggestedStatus: ListingStatus =
    validationErrors.some((e) => e.includes("cannot exceed"))
      ? "ERROR"
      : missingRequiredFields.length > 0
        ? "INCOMPLETE"
        : "ACTIVE";

  return {
    marketplaceSku: overrides.marketplaceSku ?? `${product.sku}-AMZ`,
    externalIdentifier: overrides.externalIdentifier ?? null,
    categoryNode: `${schema.amazonProductType} (${schema.amazonBrowseNode})`,
    marketplaceAttributes: mapped,
    missingRequiredFields,
    validationErrors,
    suggestedStatus,
  };
}
