import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/database";
import {
  CATEGORY_SCHEMAS,
  mapProductToAmazon,
  mapProductToFlipkart,
} from "@/services/product-mapping";

export const dynamic = "force-dynamic";

const UpdateMappingSchema = z.object({
  marketplace: z.enum(["AMAZON", "FLIPKART"]),
  marketplaceSku: z.string().trim().min(1).max(100).optional(),
  externalIdentifier: z.string().trim().max(64).nullable().optional(),
  attributes: z.record(z.unknown()).default({}),
  listingStatusOverride: z
    .enum(["ACTIVE", "DRAFT", "INCOMPLETE", "SUPPRESSED", "ERROR"])
    .optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const repo = getRepository();
    const product = await repo.getProductWithListings(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({
      product,
      schema: CATEGORY_SCHEMAS[product.category],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load mappings" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateMappingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid mapping payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const product = await repo.getProductWithListings(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const {
      marketplace,
      marketplaceSku,
      externalIdentifier,
      attributes,
      listingStatusOverride,
    } = parsed.data;

    const existing = product.listings[marketplace];
    const mergedAttributes = {
      ...(existing?.marketplaceAttributes ?? {}),
      ...attributes,
    };

    const result =
      marketplace === "AMAZON"
        ? mapProductToAmazon(product, {
            marketplaceSku: marketplaceSku ?? existing?.marketplaceSku,
            externalIdentifier:
              externalIdentifier !== undefined
                ? externalIdentifier
                : existing?.externalIdentifier,
            attributes: mergedAttributes,
          })
        : mapProductToFlipkart(product, {
            marketplaceSku: marketplaceSku ?? existing?.marketplaceSku,
            externalIdentifier:
              externalIdentifier !== undefined
                ? externalIdentifier
                : existing?.externalIdentifier,
            attributes: mergedAttributes,
          });

    const listing = await repo.upsertListing({
      productId: product.id,
      marketplace,
      marketplaceSku: result.marketplaceSku,
      externalIdentifier: result.externalIdentifier,
      listingStatus: listingStatusOverride ?? result.suggestedStatus,
      categoryNode: result.categoryNode,
      marketplaceAttributes: result.marketplaceAttributes,
      missingRequiredFields: result.missingRequiredFields,
      validationErrors: result.validationErrors,
      lastMappedAt: new Date().toISOString(),
    });

    const updated = await repo.getProductWithListings(product.id);
    return NextResponse.json({ listing, product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update mapping" },
      { status: 500 }
    );
  }
}
