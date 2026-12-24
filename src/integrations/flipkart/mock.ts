import type {
  FlipkartDispatchType,
  FlipkartFetchShipmentsParams,
  FlipkartFetchShipmentsResult,
  FlipkartProcessedShipment,
} from "./types";

function buildMockFlipkartShipments(): FlipkartProcessedShipment[] {
  // Keep mock timestamps stable within the current UTC hour
  const anchorMs = Math.floor(Date.now() / 3600_000) * 3600_000;
  const hoursAgo = (h: number) => new Date(anchorMs - h * 3600_000).toISOString();
  const hoursAhead = (h: number) => new Date(anchorMs + h * 3600_000).toISOString();

  return [
    {
      shipmentId: "FMPP1982047120",
      dispatchType: "preDispatch",
      buyerName: null,
      isMock: true,
      shipment: {
        shipmentId: "FMPP1982047120",
        dispatchByDate: hoursAhead(18),
        dispatchAfterDate: hoursAgo(2),
        updatedAt: hoursAgo(1),
        locationId: "LOC_BLR_01",
        hold: false,
        mps: false,
        packagingPolicy: "STANDARD",
        shipmentType: "EXPRESS",
        orderItems: [
          {
            orderItemId: "429100881234001",
            orderId: "OD332198047120984100",
            orderDate: hoursAgo(3),
            paymentType: "PREPAID",
            status: "APPROVED",
            quantity: 1,
            fsn: "ACCGR9Z8X7W6V5U4",
            sku: "UBZ-EAR-BLK-01",
            listingId: "LSTACCGR9Z8X7W6V5",
            hsn: "85183000",
            title: "SonicWave True Wireless Earbuds (ANC, Matte Black)",
            serviceProfile: "FBF_LITE",
            priceComponents: {
              sellingPrice: 1799,
              totalPrice: 1799,
              shippingCharge: 0,
              customerPrice: 1699,
              flipkartDiscount: 100,
            },
          },
        ],
      },
      orderItems: [
        {
          orderItemId: "429100881234001",
          orderId: "OD332198047120984100",
          orderDate: hoursAgo(3),
          paymentType: "PREPAID",
          status: "APPROVED",
          quantity: 1,
          fsn: "ACCGR9Z8X7W6V5U4",
          sku: "UBZ-EAR-BLK-01",
          listingId: "LSTACCGR9Z8X7W6V5",
          hsn: "85183000",
          title: "SonicWave True Wireless Earbuds (ANC, Matte Black)",
          serviceProfile: "FBF_LITE",
          priceComponents: {
            sellingPrice: 1799,
            totalPrice: 1799,
            shippingCharge: 0,
            customerPrice: 1699,
            flipkartDiscount: 100,
          },
        },
      ],
    },
    {
      shipmentId: "FMPP1982047121",
      dispatchType: "preDispatch",
      buyerName: null,
      isMock: true,
      shipment: {
        shipmentId: "FMPP1982047121",
        dispatchByDate: hoursAhead(30),
        dispatchAfterDate: hoursAgo(4),
        updatedAt: hoursAgo(2.5),
        locationId: "LOC_BLR_01",
        hold: false,
        mps: false,
        packagingPolicy: "STANDARD",
        shipmentType: "REGULAR",
        orderItems: [
          {
            orderItemId: "429100881234002",
            orderId: "OD332198047121552300",
            orderDate: hoursAgo(6),
            paymentType: "COD",
            status: "PACKED",
            quantity: 2,
            fsn: "TSHGP2K9M4N1Q8R2",
            sku: "UBZ-TSH-NVY-L",
            listingId: "LSTTSHGP2K9M4N1Q8",
            hsn: "61051010",
            title: "AuraFit Combed Cotton Polo T-Shirt (Navy Blue, Large)",
            serviceProfile: "SELLER_FULFILLED",
            priceComponents: {
              sellingPrice: 1199,
              totalPrice: 2398,
              shippingCharge: 40,
              customerPrice: 2438,
            },
          },
        ],
      },
      orderItems: [
        {
          orderItemId: "429100881234002",
          orderId: "OD332198047121552300",
          orderDate: hoursAgo(6),
          paymentType: "COD",
          status: "PACKED",
          quantity: 2,
          fsn: "TSHGP2K9M4N1Q8R2",
          sku: "UBZ-TSH-NVY-L",
          listingId: "LSTTSHGP2K9M4N1Q8",
          hsn: "61051010",
          title: "AuraFit Combed Cotton Polo T-Shirt (Navy Blue, Large)",
          serviceProfile: "SELLER_FULFILLED",
          priceComponents: {
            sellingPrice: 1199,
            totalPrice: 2398,
            shippingCharge: 40,
            customerPrice: 2438,
          },
        },
      ],
    },
    {
      shipmentId: "FMPP1982047122",
      dispatchType: "postDispatch",
      buyerName: null,
      isMock: true,
      shipment: {
        shipmentId: "FMPP1982047122",
        dispatchByDate: hoursAgo(12),
        updatedAt: hoursAgo(5),
        locationId: "LOC_DEL_02",
        hold: false,
        shipmentType: "REGULAR",
        orderItems: [
          {
            orderItemId: "429100881234003",
            orderId: "OD332198047122871000",
            orderDate: hoursAgo(38),
            paymentType: "PREPAID",
            status: "SHIPPED",
            quantity: 1,
            fsn: "EKTHQ7B3C5D8E1F9",
            sku: "UBZ-KTL-STL-15",
            listingId: "LSTEKTHQ7B3C5D8E1",
            hsn: "85167990",
            title: "VoltBrew Stainless Steel Electric Kettle 1.5L",
            serviceProfile: "FBF",
            priceComponents: {
              sellingPrice: 2299,
              totalPrice: 2299,
              shippingCharge: 0,
              customerPrice: 2299,
            },
          },
        ],
      },
      orderItems: [
        {
          orderItemId: "429100881234003",
          orderId: "OD332198047122871000",
          orderDate: hoursAgo(38),
          paymentType: "PREPAID",
          status: "SHIPPED",
          quantity: 1,
          fsn: "EKTHQ7B3C5D8E1F9",
          sku: "UBZ-KTL-STL-15",
          listingId: "LSTEKTHQ7B3C5D8E1",
          hsn: "85167990",
          title: "VoltBrew Stainless Steel Electric Kettle 1.5L",
          serviceProfile: "FBF",
          priceComponents: {
            sellingPrice: 2299,
            totalPrice: 2299,
            shippingCharge: 0,
            customerPrice: 2299,
          },
        },
      ],
    },
    {
      shipmentId: "FMPP1982047123",
      dispatchType: "postDispatch",
      buyerName: null,
      isMock: true,
      shipment: {
        shipmentId: "FMPP1982047123",
        dispatchByDate: hoursAgo(90),
        updatedAt: hoursAgo(22),
        locationId: "LOC_DEL_02",
        hold: false,
        shipmentType: "REGULAR",
        orderItems: [
          {
            orderItemId: "429100881234004",
            orderId: "OD332198047123339100",
            orderDate: hoursAgo(110),
            paymentType: "PREPAID",
            status: "DELIVERED",
            quantity: 1,
            fsn: "MIXGR8J2K6L9M1N4",
            sku: "UBZ-MIX-GRY-750",
            listingId: "LSTMIXGR8J2K6L9M1",
            hsn: "85094010",
            title: "ChefPro 750W Mixer Grinder with 3 Stainless Jars",
            serviceProfile: "FBF",
            priceComponents: {
              sellingPrice: 3999,
              totalPrice: 3999,
              shippingCharge: 0,
              customerPrice: 3999,
            },
          },
        ],
      },
      orderItems: [
        {
          orderItemId: "429100881234004",
          orderId: "OD332198047123339100",
          orderDate: hoursAgo(110),
          paymentType: "PREPAID",
          status: "DELIVERED",
          quantity: 1,
          fsn: "MIXGR8J2K6L9M1N4",
          sku: "UBZ-MIX-GRY-750",
          listingId: "LSTMIXGR8J2K6L9M1",
          hsn: "85094010",
          title: "ChefPro 750W Mixer Grinder with 3 Stainless Jars",
          serviceProfile: "FBF",
          priceComponents: {
            sellingPrice: 3999,
            totalPrice: 3999,
            shippingCharge: 0,
            customerPrice: 3999,
          },
        },
      ],
    },
    {
      shipmentId: "FMPP1982047124",
      dispatchType: "cancelled",
      buyerName: null,
      isMock: true,
      shipment: {
        shipmentId: "FMPP1982047124",
        updatedAt: hoursAgo(16),
        locationId: "LOC_BLR_01",
        hold: false,
        orderItems: [
          {
            orderItemId: "429100881234005",
            orderId: "OD332198047124667200",
            orderDate: hoursAgo(44),
            cancellationDate: hoursAgo(16),
            cancellationReason: "BUYER_CANCELLED",
            cancellationSubReason: "price_decreased",
            paymentType: "COD",
            status: "CANCELLED",
            quantity: 1,
            fsn: "BOTJR1P5Q2R9S4T7",
            sku: "UBZ-BTL-SLV-75",
            listingId: "LSTBOTJR1P5Q2R9S4",
            hsn: "96170011",
            title: "HydroPeak Insulated Steel Bottle 750ml",
            serviceProfile: "SELLER_FULFILLED",
            priceComponents: {
              sellingPrice: 849,
              totalPrice: 849,
              shippingCharge: 0,
              customerPrice: 849,
            },
          },
        ],
      },
      orderItems: [
        {
          orderItemId: "429100881234005",
          orderId: "OD332198047124667200",
          orderDate: hoursAgo(44),
          cancellationDate: hoursAgo(16),
          cancellationReason: "BUYER_CANCELLED",
          cancellationSubReason: "price_decreased",
          paymentType: "COD",
          status: "CANCELLED",
          quantity: 1,
          fsn: "BOTJR1P5Q2R9S4T7",
          sku: "UBZ-BTL-SLV-75",
          listingId: "LSTBOTJR1P5Q2R9S4",
          hsn: "96170011",
          title: "HydroPeak Insulated Steel Bottle 750ml",
          serviceProfile: "SELLER_FULFILLED",
          priceComponents: {
            sellingPrice: 849,
            totalPrice: 849,
            shippingCharge: 0,
            customerPrice: 849,
          },
        },
      ],
    },
  ];
}

export async function fetchFlipkartShipmentsMock(
  params: FlipkartFetchShipmentsParams
): Promise<FlipkartFetchShipmentsResult> {
  const dataset = buildMockFlipkartShipments();
  const types: FlipkartDispatchType[] = params.dispatchTypes?.length
    ? params.dispatchTypes
    : ["preDispatch", "postDispatch", "cancelled"];
  const afterMs = params.modifiedAfter ? Date.parse(params.modifiedAfter) : 0;

  const filtered = dataset.filter((entry) => {
    if (!types.includes(entry.dispatchType)) return false;
    const updated = entry.shipment.updatedAt ?? entry.orderItems[0]?.orderDate;
    if (afterMs > 0 && updated && Date.parse(updated) < afterMs) {
      return false;
    }
    return true;
  });

  const activeBuckets = new Set(filtered.map((item) => item.dispatchType));
  return {
    shipments: filtered,
    pagesFetched: Math.max(1, activeBuckets.size),
    hasMore: false,
    nextPageUrl: null,
    isMock: true,
    itemErrors: [],
  };
}
