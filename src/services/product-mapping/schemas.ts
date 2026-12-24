import type { Marketplace, ProductCategory } from "@/lib/types/domain";

export interface AttributeFieldDefinition {
  key: string;
  label: string;
  required: boolean;
  description: string;
  example?: string;
}

export interface CategoryMappingSchema {
  category: ProductCategory;
  label: string;
  amazonProductType: string;
  amazonBrowseNode: string;
  flipkartVertical: string;
  amazonFields: AttributeFieldDefinition[];
  flipkartFields: AttributeFieldDefinition[];
}

export const CATEGORY_SCHEMAS: Record<ProductCategory, CategoryMappingSchema> = {
  electronics: {
    category: "electronics",
    label: "Electronics & Audio",
    amazonProductType: "HEADPHONES",
    amazonBrowseNode: "1388921031",
    flipkartVertical: "headset",
    amazonFields: [
      { key: "item_name", label: "Item Name", required: true, description: "Customer-facing Amazon title" },
      { key: "brand", label: "Brand Name", required: true, description: "Registered brand on Amazon IN" },
      { key: "external_product_id", label: "EAN / UPC / GTIN", required: true, description: "Barcode or GTIN exemption", example: "8901234567890" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory Legal Metrology field on Amazon.in", example: "IN" },
      { key: "maximum_retail_price", label: "MRP (INR)", required: true, description: "Mandatory Legal Metrology MRP" },
      { key: "bullet_point", label: "Bullet Points", required: false, description: "Up to 5 key feature bullets" },
      { key: "warranty_description", label: "Warranty Description", required: true, description: "Manufacturer warranty duration & type", example: "1 Year Manufacturer Warranty" },
      { key: "batteries_required", label: "Batteries Required", required: true, description: "Lithium battery compliance flag" },
      { key: "manufacturer_contact", label: "Importer/Manufacturer Contact", required: false, description: "Mandatory for pre-packaged goods in India" },
    ],
    flipkartFields: [
      { key: "product_title", label: "Product Title", required: true, description: "Flipkart structured title" },
      { key: "brand", label: "Brand", required: true, description: "Flipkart approved brand name" },
      { key: "fsn", label: "FSN", required: false, description: "Flipkart Serial Number (assigned post-listing)" },
      { key: "hsn", label: "HSN Code", required: true, description: "8-digit GST HSN code", example: "85183000" },
      { key: "mrp", label: "MRP (INR)", required: true, description: "Maximum Retail Price" },
      { key: "selling_price", label: "Selling Price (INR)", required: true, description: "Listing price <= MRP" },
      { key: "procurement_sla", label: "Procurement SLA (days)", required: true, description: "Dispatch SLA in business days", example: "2" },
      { key: "model_id", label: "Model Name / ID", required: true, description: "Unique model identifier for electronics" },
      { key: "connectivity_type", label: "Connectivity", required: true, description: "e.g., Bluetooth 5.3, Wired" },
      { key: "domestic_warranty", label: "Domestic Warranty", required: true, description: "e.g., 1 Year" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory India compliance field" },
    ],
  },
  apparel: {
    category: "apparel",
    label: "Apparel & Fashion",
    amazonProductType: "SHIRT",
    amazonBrowseNode: "1968094031",
    flipkartVertical: "tshirt",
    amazonFields: [
      { key: "item_name", label: "Item Name", required: true, description: "Title including brand, fit, material, color" },
      { key: "brand", label: "Brand Name", required: true, description: "Apparel brand name" },
      { key: "size", label: "Apparel Size", required: true, description: "Standardized IN size (S, M, L, XL)", example: "L" },
      { key: "color", label: "Color", required: true, description: "Color name + color map" },
      { key: "department_name", label: "Department", required: true, description: "Mens, Womens, Unisex, Kids", example: "mens" },
      { key: "material_type", label: "Fabric / Material", required: true, description: "Primary fabric composition", example: "100% Cotton" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory Legal Metrology field" },
      { key: "maximum_retail_price", label: "MRP (INR)", required: true, description: "Mandatory MRP" },
      { key: "care_instructions", label: "Care Instructions", required: false, description: "e.g., Machine Wash" },
    ],
    flipkartFields: [
      { key: "product_title", label: "Product Title", required: true, description: "Flipkart fashion listing title" },
      { key: "brand", label: "Brand", required: true, description: "Flipkart brand" },
      { key: "hsn", label: "HSN Code", required: true, description: "GST HSN code", example: "61051010" },
      { key: "mrp", label: "MRP (INR)", required: true, description: "Maximum Retail Price" },
      { key: "selling_price", label: "Selling Price (INR)", required: true, description: "Listing price <= MRP" },
      { key: "size", label: "Size", required: true, description: "S / M / L / XL / XXL" },
      { key: "ideal_for", label: "Ideal For", required: true, description: "Men / Women / Boys / Girls", example: "Men" },
      { key: "fabric", label: "Fabric", required: true, description: "Primary fabric", example: "Pure Cotton" },
      { key: "fit", label: "Fit Type", required: true, description: "Regular / Slim / Oversized", example: "Regular" },
      { key: "procurement_sla", label: "Procurement SLA (days)", required: true, description: "Dispatch SLA" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory origin" },
    ],
  },
  home_kitchen: {
    category: "home_kitchen",
    label: "Home & Kitchen",
    amazonProductType: "HOME_AND_KITCHEN",
    amazonBrowseNode: "4951860031",
    flipkartVertical: "electric_kettle",
    amazonFields: [
      { key: "item_name", label: "Item Name", required: true, description: "Descriptive product title" },
      { key: "brand", label: "Brand Name", required: true, description: "Brand" },
      { key: "material", label: "Body Material", required: true, description: "e.g., Stainless Steel" },
      { key: "capacity", label: "Capacity", required: true, description: "e.g., 1.5 Liters" },
      { key: "wattage", label: "Wattage", required: false, description: "Power rating if electrical" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory India compliance field" },
      { key: "maximum_retail_price", label: "MRP (INR)", required: true, description: "Mandatory MRP" },
      { key: "bis_certification", label: "BIS / ISI Mark Number", required: true, description: "Required for electrical kitchen appliances in India" },
    ],
    flipkartFields: [
      { key: "product_title", label: "Product Title", required: true, description: "Flipkart listing title" },
      { key: "brand", label: "Brand", required: true, description: "Flipkart brand" },
      { key: "hsn", label: "HSN Code", required: true, description: "GST HSN code", example: "85167990" },
      { key: "mrp", label: "MRP (INR)", required: true, description: "Maximum Retail Price" },
      { key: "selling_price", label: "Selling Price (INR)", required: true, description: "Listing price <= MRP" },
      { key: "body_material", label: "Body Material", required: true, description: "e.g., Stainless Steel" },
      { key: "capacity", label: "Capacity", required: true, description: "e.g., 1.5 L" },
      { key: "procurement_sla", label: "Procurement SLA (days)", required: true, description: "Dispatch SLA" },
      { key: "sales_package", label: "Sales Package", required: true, description: "Contents in box", example: "1 Kettle, 1 Base, Manual" },
      { key: "country_of_origin", label: "Country of Origin", required: true, description: "Mandatory origin" },
    ],
  },
};

export function getRequiredFields(
  category: ProductCategory,
  marketplace: Marketplace
): AttributeFieldDefinition[] {
  const schema = CATEGORY_SCHEMAS[category] ?? CATEGORY_SCHEMAS.electronics;
  const list = marketplace === "AMAZON" ? schema.amazonFields : schema.flipkartFields;
  return list.filter((f) => f.required);
}

export function isAttributeFilled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}
