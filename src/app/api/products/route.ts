import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/database";
import {
  CATEGORY_SCHEMAS,
  mapProductToAmazon,
  mapProductToFlipkart,
} from "@/services/product-mapping";

export const dynamic = "force-dynamic";

const CreateProductSchema = z.object({
  sku: z.string().trim().min(2).max(64),
  name: z.string().trim().min(2).max(200),
  brand: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(2000),
  category: z.enum(["electronics", "apparel", "home_kitchen"]),
  price: z.coerce.number().positive(),
  mrp: z.coerce.number().positive().nullable().optional(),
  currency: z.string().default("INR"),
  color: z.string().trim().min(1).max(60),
  stock: z.coerce.number().int().min(0),
  images: z.array(z.string()).default([]),
  hsnCode: z.string().trim().nullable().optional(),
  weightGrams: z.coerce.number().int().positive().nullable().optional(),
});

export async function GET() {
  try {
    const repo = getRepository();
    const products = await repo.listProductsWithListings();
    return NextResponse.json({ products, schemas: CATEGORY_SCHEMAS });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const data = parsed.data;
    const product = await repo.upsertProduct({
      sku: data.sku,
      name: data.name,
      brand: data.brand,
      description: data.description,
      category: data.category,
      price: data.price,
      mrp: data.mrp ?? data.price,
      currency: data.currency,
      color: data.color,
      stock: data.stock,
      images: data.images.filter((i) => i.trim().length > 0),
      hsnCode: data.hsnCode ?? null,
      weightGrams: data.weightGrams ?? null,
    });

    const amz = mapProductToAmazon(product);
    const fk = mapProductToFlipkart(product);
    const now = new Date().toISOString();

    await Promise.all([
      repo.upsertListing({
        productId: product.id,
        marketplace: "AMAZON",
        marketplaceSku: amz.marketplaceSku,
        externalIdentifier: amz.externalIdentifier,
        listingStatus: amz.suggestedStatus,
        categoryNode: amz.categoryNode,
        marketplaceAttributes: amz.marketplaceAttributes,
        missingRequiredFields: amz.missingRequiredFields,
        validationErrors: amz.validationErrors,
        lastMappedAt: now,
      }),
      repo.upsertListing({
        productId: product.id,
        marketplace: "FLIPKART",
        marketplaceSku: fk.marketplaceSku,
        externalIdentifier: fk.externalIdentifier,
        listingStatus: fk.suggestedStatus,
        categoryNode: fk.categoryNode,
        marketplaceAttributes: fk.marketplaceAttributes,
        missingRequiredFields: fk.missingRequiredFields,
        validationErrors: fk.validationErrors,
        lastMappedAt: now,
      }),
    ]);

    const updated = await repo.getProductWithListings(product.id);
    return NextResponse.json({ product: updated }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save product" },
      { status: 500 }
    );
  }
}
