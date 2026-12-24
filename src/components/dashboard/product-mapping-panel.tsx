"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Code2, Plus, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, SelectNative, Textarea } from "@/components/ui/input";
import type {
  Marketplace,
  MarketplaceListingRecord,
  ProductCategory,
  ProductWithListings,
} from "@/lib/types/domain";
import { formatCurrency } from "@/lib/utils";
import type { CategoryMappingSchema } from "@/services/product-mapping/schemas";
import { ListingStatusBadge, MarketplaceBadge } from "./status-badges";

interface ProductMappingPanelProps {
  products: ProductWithListings[];
  schemas: Record<ProductCategory, CategoryMappingSchema>;
  onRefresh: () => Promise<void>;
}

export function ProductMappingPanel({
  products,
  schemas,
  onRefresh,
}: ProductMappingPanelProps) {
  const [selectedId, setSelectedId] = React.useState<string>(
    products[0]?.id ?? ""
  );
  const [addOpen, setAddOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [newError, setNewError] = React.useState<string | null>(null);

  const [formState, setFormState] = React.useState({
    sku: "",
    name: "",
    brand: "",
    description: "",
    category: "electronics" as ProductCategory,
    price: "",
    mrp: "",
    color: "",
    stock: "0",
    hsnCode: "",
    imageUrl: "",
  });

  React.useEffect(() => {
    if (!selectedId && products.length > 0) {
      setSelectedId(products[0].id);
    }
  }, [products, selectedId]);

  const selected = products.find((p) => p.id === selectedId) ?? products[0] ?? null;
  const schema = selected ? schemas[selected.category] : null;

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setNewError(null);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: formState.sku,
          name: formState.name,
          brand: formState.brand,
          description: formState.description,
          category: formState.category,
          price: Number(formState.price),
          mrp: formState.mrp ? Number(formState.mrp) : Number(formState.price),
          color: formState.color,
          stock: Number(formState.stock),
          hsnCode: formState.hsnCode || null,
          images: formState.imageUrl ? [formState.imageUrl] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewError(data.error ?? "Failed to create product");
        return;
      }
      await onRefresh();
      if (data.product?.id) setSelectedId(data.product.id);
      setAddOpen(false);
      setFormState({
        sku: "",
        name: "",
        brand: "",
        description: "",
        category: "electronics",
        price: "",
        mrp: "",
        color: "",
        stock: "0",
        hsnCode: "",
        imageUrl: "",
      });
    } catch (err) {
      setNewError(err instanceof Error ? err.message : "Network error");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Canonical Products &amp; Attribute Mapping</CardTitle>
            <CardDescription>
              One canonical product maps independently to Amazon India and
              Flipkart listings with category-specific mandatory field
              validation.
            </CardDescription>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Canonical Product</DialogTitle>
                <DialogDescription>
                  Automatically initializes separate Amazon IN and Flipkart
                  listing mappings and flags missing mandatory category fields.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
                {newError && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-2.5 text-red-700">
                    {newError}
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">SKU *</span>
                    <Input
                      required
                      value={formState.sku}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, sku: e.target.value }))
                      }
                      placeholder="UBZ-PROD-001"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">Category *</span>
                    <SelectNative
                      className="w-full"
                      value={formState.category}
                      onChange={(e) =>
                        setFormState((s) => ({
                          ...s,
                          category: e.target.value as ProductCategory,
                        }))
                      }
                    >
                      <option value="electronics">Electronics &amp; Audio</option>
                      <option value="apparel">Apparel &amp; Fashion</option>
                      <option value="home_kitchen">Home &amp; Kitchen</option>
                    </SelectNative>
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700">Product Name *</span>
                  <Input
                    required
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    placeholder="Product title"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">Brand *</span>
                    <Input
                      required
                      value={formState.brand}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, brand: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">Color *</span>
                    <Input
                      required
                      value={formState.color}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, color: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700">Description *</span>
                  <Textarea
                    required
                    value={formState.description}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, description: e.target.value }))
                    }
                  />
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">Price (INR) *</span>
                    <Input
                      required
                      type="number"
                      min="1"
                      value={formState.price}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, price: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">MRP (INR)</span>
                    <Input
                      type="number"
                      min="1"
                      value={formState.mrp}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, mrp: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">Stock *</span>
                    <Input
                      required
                      type="number"
                      min="0"
                      value={formState.stock}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, stock: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-700">HSN Code</span>
                    <Input
                      value={formState.hsnCode}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, hsnCode: e.target.value }))
                      }
                      placeholder="85183000"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700">Image URL</span>
                  <Input
                    value={formState.imageUrl}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, imageUrl: e.target.value }))
                    }
                    placeholder="https://..."
                  />
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setAddOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creating}>
                    {creating ? "Saving..." : "Create & Map Product"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <div className="grid gap-2.5 md:grid-cols-3">
            {products.map((product) => {
              const isSelected = selected?.id === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedId(product.id)}
                  className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/40 ring-1 ring-blue-500/30"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-slate-500">
                      {product.sku}
                    </span>
                    <Badge variant="default" className="text-[10px]">
                      {schemas[product.category]?.label ?? product.category}
                    </Badge>
                  </div>
                  <div className="mt-1 line-clamp-1 text-xs font-semibold text-slate-900">
                    {product.name}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-slate-500">AMZ:</span>
                    {product.listings.AMAZON && (
                      <ListingStatusBadge
                        status={product.listings.AMAZON.listingStatus}
                      />
                    )}
                    <span className="ml-1 text-slate-500">FK:</span>
                    {product.listings.FLIPKART && (
                      <ListingStatusBadge
                        status={product.listings.FLIPKART.listingStatus}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {selected && schema && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Common Product Information (Canonical Model)</CardTitle>
              <CardDescription>
                Shared source of truth synced into marketplace-specific schemas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-slate-500">SKU</div>
                  <div className="font-mono font-medium text-slate-900">
                    {selected.sku}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Brand</div>
                  <div className="font-medium text-slate-900">
                    {selected.brand}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Price / MRP</div>
                  <div className="font-medium text-slate-900">
                    {formatCurrency(selected.price, selected.currency)}{" "}
                    {selected.mrp && (
                      <span className="font-normal text-slate-400">
                        / {formatCurrency(selected.mrp, selected.currency)}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Stock &amp; Color</div>
                  <div className="font-medium text-slate-900">
                    {selected.stock} units · {selected.color}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <div className="text-slate-500">Description</div>
                  <div className="text-slate-700">{selected.description}</div>
                </div>
                <div>
                  <div className="text-slate-500">HSN / Images</div>
                  <div className="font-medium text-slate-900">
                    {selected.hsnCode ?? "—"} · {selected.images.length} image(s)
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <MarketplaceMappingCard
              productId={selected.id}
              marketplace="AMAZON"
              listing={selected.listings.AMAZON}
              fields={schema.amazonFields}
              identifierLabel="ASIN"
              onSaved={onRefresh}
            />
            <MarketplaceMappingCard
              productId={selected.id}
              marketplace="FLIPKART"
              listing={selected.listings.FLIPKART}
              fields={schema.flipkartFields}
              identifierLabel="FSN"
              onSaved={onRefresh}
            />
          </div>
        </>
      )}
    </div>
  );
}

interface MarketplaceMappingCardProps {
  productId: string;
  marketplace: Marketplace;
  listing: MarketplaceListingRecord | null;
  fields: CategoryMappingSchema["amazonFields"];
  identifierLabel: string;
  onSaved: () => Promise<void>;
}

function MarketplaceMappingCard({
  productId,
  marketplace,
  listing,
  fields,
  identifierLabel,
  onSaved,
}: MarketplaceMappingCardProps) {
  const [draft, setDraft] = React.useState<Record<string, string>>({});
  const [externalId, setExternalId] = React.useState(
    listing?.externalIdentifier ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [showJson, setShowJson] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    const initial: Record<string, string> = {};
    for (const f of fields) {
      const val = listing?.marketplaceAttributes?.[f.key];
      if (val === undefined || val === null) initial[f.key] = "";
      else if (Array.isArray(val)) initial[f.key] = val.join(" | ");
      else initial[f.key] = String(val);
    }
    setDraft(initial);
    setExternalId(listing?.externalIdentifier ?? "");
    setFeedback(null);
  }, [productId, marketplace, listing, fields]);

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const attributes: Record<string, unknown> = {};
      for (const f of fields) {
        const raw = draft[f.key] ?? "";
        if (f.key === "bullet_point") {
          attributes[f.key] = raw
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);
        } else if (f.key === "batteries_required") {
          attributes[f.key] = raw === "" ? null : raw.toLowerCase() === "true";
        } else if (
          f.key === "maximum_retail_price" ||
          f.key === "mrp" ||
          f.key === "selling_price" ||
          f.key === "procurement_sla"
        ) {
          attributes[f.key] = raw === "" ? null : Number(raw);
        } else {
          attributes[f.key] = raw.trim() === "" ? null : raw.trim();
        }
      }

      const res = await fetch(`/api/products/${productId}/mappings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketplace,
          externalIdentifier: externalId.trim() || null,
          attributes,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setFeedback(data.error ?? "Failed to save mapping");
        return;
      }
      await onSaved();
      setFeedback("Mapping saved & re-validated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Network error");
    } finally {
      setSaving(false);
    }
  }

  const missingSet = new Set(listing?.missingRequiredFields ?? []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MarketplaceBadge marketplace={marketplace} />
            <span className="font-mono text-[11px] text-slate-500">
              {listing?.marketplaceSku ?? "—"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {listing && <ListingStatusBadge status={listing.listingStatus} />}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowJson((v) => !v)}
            >
              <Code2 className="h-3.5 w-3.5" />
              {showJson ? "Form" : "JSON"}
            </Button>
          </div>
        </div>
        <CardDescription>
          Category Node / Vertical:{" "}
          <span className="font-mono text-[11px] text-slate-700">
            {listing?.categoryNode ?? "—"}
          </span>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 text-xs">
        {listing && listing.missingRequiredFields.length > 0 && (
          <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-amber-800">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div>
              <span className="font-medium">
                Missing mandatory {marketplace === "AMAZON" ? "Amazon IN" : "Flipkart"}{" "}
                fields:
              </span>{" "}
              <span className="font-mono text-[11px]">
                {listing.missingRequiredFields.join(", ")}
              </span>
            </div>
          </div>
        )}

        {listing && listing.validationErrors.length > 0 && (
          <div className="space-y-1 rounded-md border border-red-200 bg-red-50 p-2.5 text-red-700">
            {listing.validationErrors.map((err) => (
              <div key={err}>• {err}</div>
            ))}
          </div>
        )}

        {listing &&
          listing.missingRequiredFields.length === 0 &&
          listing.validationErrors.length === 0 && (
            <div className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All required category attributes validated for listing submission.
            </div>
          )}

        {showJson ? (
          <pre className="max-h-96 overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-slate-100">
            {JSON.stringify(listing?.marketplaceAttributes ?? {}, null, 2)}
          </pre>
        ) : (
          <div className="space-y-2.5">
            <label className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:items-center">
              <span className="text-slate-600">{identifierLabel}</span>
              <Input
                className="h-8 font-mono text-xs sm:col-span-2"
                value={externalId}
                onChange={(e) => setExternalId(e.target.value)}
                placeholder={`Optional ${identifierLabel}`}
              />
            </label>

            {fields.map((field) => {
              const isMissing = missingSet.has(field.key);
              return (
                <label
                  key={field.key}
                  className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:items-center"
                >
                  <span
                    className={`flex items-center gap-1 ${isMissing ? "font-medium text-amber-800" : "text-slate-600"}`}
                    title={field.description}
                  >
                    {field.label}
                    {field.required && <span className="text-red-500">*</span>}
                  </span>
                  <Input
                    className={`h-8 text-xs sm:col-span-2 ${isMissing ? "border-amber-300 bg-amber-50/40" : ""}`}
                    value={draft[field.key] ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.example ?? field.description}
                  />
                </label>
              );
            })}

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-emerald-700">
                {feedback ?? ""}
              </span>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? "Validating..." : "Save & Validate"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
