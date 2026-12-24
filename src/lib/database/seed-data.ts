import type { ProductRecord } from "@/lib/types/domain";
import { mapProductToAmazon, mapProductToFlipkart } from "@/services/product-mapping";

export interface SeedProductBundle {
  product: Omit<ProductRecord, "id" | "createdAt" | "updatedAt">;
  amazon: {
    externalIdentifier: string | null;
    marketplaceSku: string;
    attributes: Record<string, unknown>;
  };
  flipkart: {
    externalIdentifier: string | null;
    marketplaceSku: string;
    attributes: Record<string, unknown>;
  };
}

export const SEED_PRODUCTS: SeedProductBundle[] = [
  {
    product: {
      sku: "UBZ-EAR-BLK-01",
      name: "SonicWave True Wireless Earbuds (ANC, Matte Black)",
      brand: "SonicWave",
      description:
        "Active Noise Cancelling TWS earbuds with 42h total playback, Bluetooth 5.3, dual-mic ENC, and IPX5 splash resistance.",
      category: "electronics",
      price: 1799,
      currency: "INR",
      mrp: 3999,
      color: "Matte Black",
      stock: 145,
      images: [
        "https://cdn.example.com/unibazar/sonicwave-earbuds-main.jpg",
        "https://cdn.example.com/unibazar/sonicwave-earbuds-case.jpg",
      ],
      hsnCode: "85183000",
      weightGrams: 185,
    },
    amazon: {
      externalIdentifier: "B0CXYZ1001",
      marketplaceSku: "UBZ-EAR-BLK-01-AMZ",
      attributes: {
        external_product_id: "8904123400012",
        country_of_origin: "IN",
        warranty_description: "1 Year Manufacturer Warranty",
        batteries_required: true,
        bullet_point: [
          "32dB Active Noise Cancellation",
          "42 Hours Combined Battery Life with USB-C Fast Charge",
          "IPX5 Water & Sweat Resistant",
        ],
      },
    },
    flipkart: {
      externalIdentifier: "ACCGR9Z8X7W6V5U4",
      marketplaceSku: "UBZ-EAR-BLK-01-FK",
      attributes: {
        procurement_sla: 2,
        model_id: "SW-ANC-2026",
        connectivity_type: "Bluetooth 5.3",
        domestic_warranty: "1 Year",
        country_of_origin: "India",
      },
    },
  },
  {
    product: {
      sku: "UBZ-TSH-NVY-L",
      name: "AuraFit Combed Cotton Polo T-Shirt (Navy Blue, Large)",
      brand: "AuraFit",
      description:
        "Breathable 220 GSM 100% combed cotton pique polo t-shirt with ribbed collar and pre-shrunk finish.",
      category: "apparel",
      price: 1199,
      currency: "INR",
      mrp: 1999,
      color: "Navy Blue",
      stock: 82,
      images: ["https://cdn.example.com/unibazar/aurafit-polo-navy.jpg"],
      hsnCode: "61051010",
      weightGrams: 260,
    },
    amazon: {
      externalIdentifier: "B0CXYZ2002",
      marketplaceSku: "UBZ-TSH-NVY-L-AMZ",
      attributes: {
        size: "L",
        department_name: "mens",
        material_type: "100% Cotton",
        country_of_origin: "IN",
        care_instructions: "Machine Wash Cold",
      },
    },
    flipkart: {
      externalIdentifier: "TSHGP2K9M4N1Q8R2",
      marketplaceSku: "UBZ-TSH-NVY-L-FK",
      attributes: {
        size: "L",
        ideal_for: "Men",
        fabric: "Pure Cotton",
        fit: "Regular",
        country_of_origin: "India",
      },
    },
  },
  {
    product: {
      sku: "UBZ-KTL-STL-15",
      name: "VoltBrew Stainless Steel Electric Kettle 1.5L",
      brand: "VoltBrew",
      description:
        "1500W rapid boil stainless steel electric kettle with auto shut-off, boil-dry protection, and 360-degree swivel base.",
      category: "home_kitchen",
      price: 2299,
      currency: "INR",
      mrp: 3499,
      color: "Brushed Silver",
      stock: 54,
      images: ["https://cdn.example.com/unibazar/voltbrew-kettle-15l.jpg"],
      hsnCode: "85167990",
      weightGrams: 920,
    },
    amazon: {
      externalIdentifier: "B0CXYZ3003",
      marketplaceSku: "UBZ-KTL-STL-15-AMZ",
      attributes: {
        material: "Stainless Steel",
        capacity: "1.5 Liters",
        wattage: "1500W",
        country_of_origin: "IN",
      },
    },
    flipkart: {
      externalIdentifier: "EKTHQ7B3C5D8E1F9",
      marketplaceSku: "UBZ-KTL-STL-15-FK",
      attributes: {
        body_material: "Stainless Steel",
        capacity: "1.5 L",
        procurement_sla: 2,
        sales_package: "1 Electric Kettle, 1 Swivel Base, User Manual",
        country_of_origin: "India",
      },
    },
  },
];

export function buildSeededMappings(product: ProductRecord, bundle: SeedProductBundle) {
  return {
    amazon: mapProductToAmazon(product, bundle.amazon),
    flipkart: mapProductToFlipkart(product, bundle.flipkart),
  };
}
