"use client";

import * as React from "react";
import { Eye, Lock, Search } from "lucide-react";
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
} from "@/components/ui/dialog";
import { Input, SelectNative } from "@/components/ui/input";
import type { NormalizedOrder } from "@/lib/types/domain";
import { formatCurrency, formatDateTime, formatShortDate } from "@/lib/utils";
import { MarketplaceBadge, OrderStatusBadge } from "./status-badges";

interface OrdersPanelProps {
  orders: NormalizedOrder[];
  loading: boolean;
  marketplaceFilter: string;
  statusFilter: string;
  searchQuery: string;
  onMarketplaceFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onSearchChange: (value: string) => void;
}

export function OrdersPanel({
  orders,
  loading,
  marketplaceFilter,
  statusFilter,
  searchQuery,
  onMarketplaceFilterChange,
  onStatusFilterChange,
  onSearchChange,
}: OrdersPanelProps) {
  const [selectedOrder, setSelectedOrder] = React.useState<NormalizedOrder | null>(
    null
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Unified Orders</CardTitle>
          <CardDescription>
            Normalized view combining Amazon SP-API Orders v0 and Flipkart Seller
            API v3 shipments without losing marketplace-specific fields.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Order ID, SKU, product..."
              className="h-9 w-52 pl-8 text-xs"
            />
          </div>
          <SelectNative
            value={marketplaceFilter}
            onChange={(e) => onMarketplaceFilterChange(e.target.value)}
            aria-label="Filter by marketplace"
            className="text-xs"
          >
            <option value="">All Marketplaces</option>
            <option value="AMAZON">Amazon IN</option>
            <option value="FLIPKART">Flipkart</option>
          </SelectNative>
          <SelectNative
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by order status"
            className="text-xs"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="RETURNED">Returned</option>
          </SelectNative>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="border-t border-slate-100 px-5 py-14 text-center">
            <p className="text-sm font-medium text-slate-700">
              No orders synced yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use the Sync Controls above to fetch orders from Amazon IN, Flipkart,
              or both marketplaces. Re-running sync demonstrates idempotent
              duplicate skipping.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-3 py-3">Marketplace</th>
                  <th className="px-3 py-3">Order Date</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3 text-right">Qty</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {orders.map((order) => (
                  <tr
                    key={`${order.marketplace}:${order.externalOrderId}`}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3 font-mono text-[11px] font-medium text-slate-900">
                      <div>{order.externalOrderId}</div>
                      {order.externalShipmentId && (
                        <div className="text-[10px] font-normal text-slate-400">
                          Ship: {order.externalShipmentId}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <MarketplaceBadge marketplace={order.marketplace} />
                        {order.isMock && (
                          <span className="text-[10px] text-amber-700">
                            Mock fixture
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {formatShortDate(order.orderDate)}
                    </td>
                    <td className="px-3 py-3">
                      {order.customerName ? (
                        <span className="text-slate-800">{order.customerName}</span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400"
                          title="Customer PII is omitted unless marketplace API permissions (e.g., Amazon RDT) allow access."
                        >
                          <Lock className="h-3 w-3" />
                          Restricted
                        </span>
                      )}
                    </td>
                    <td className="max-w-[260px] px-3 py-3">
                      <div className="truncate font-medium text-slate-900">
                        {order.primaryProductName}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        SKU: {order.primarySellerSku}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {order.totalQuantity}
                    </td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums text-slate-900">
                      {order.orderStatus === "PENDING" && order.totalAmount === 0 ? (
                        <span className="text-[11px] font-normal text-slate-400">
                          Auth pending
                        </span>
                      ) : (
                        formatCurrency(order.totalAmount, order.currency)
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-0.5">
                        <OrderStatusBadge status={order.orderStatus} />
                        <span className="text-[10px] text-slate-400">
                          {order.rawStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="max-w-3xl">
          {selectedOrder && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <MarketplaceBadge marketplace={selectedOrder.marketplace} />
                  <OrderStatusBadge status={selectedOrder.orderStatus} />
                  {selectedOrder.isMock && (
                    <Badge variant="amber">Mock Data (Demo)</Badge>
                  )}
                </div>
                <DialogTitle className="pt-1 font-mono text-sm">
                  {selectedOrder.externalOrderId}
                </DialogTitle>
                <DialogDescription>
                  Ordered {formatDateTime(selectedOrder.orderDate)} · Updated{" "}
                  {formatDateTime(selectedOrder.lastUpdatedAt)} · Fulfillment:{" "}
                  {selectedOrder.fulfillmentType}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-4">
                  <div>
                    <div className="text-slate-500">Raw Status</div>
                    <div className="font-medium text-slate-900">
                      {selectedOrder.rawStatus}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Total Amount</div>
                    <div className="font-medium text-slate-900">
                      {formatCurrency(
                        selectedOrder.totalAmount,
                        selectedOrder.currency
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Quantity</div>
                    <div className="font-medium text-slate-900">
                      {selectedOrder.totalQuantity}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Customer PII</div>
                    <div className="font-medium text-slate-900">
                      {selectedOrder.customerName ?? "Restricted"}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="mb-1.5 font-semibold text-slate-800">
                    Order Line Items ({selectedOrder.items.length})
                  </h4>
                  <div className="divide-y divide-slate-100 rounded-md border border-slate-200">
                    {selectedOrder.items.map((item) => (
                      <div
                        key={item.externalItemId}
                        className="flex items-start justify-between gap-4 p-3"
                      >
                        <div>
                          <div className="font-medium text-slate-900">
                            {item.productName}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                            SKU: {item.sellerSku}
                            {item.externalProductId
                              ? ` · ${selectedOrder.marketplace === "AMAZON" ? "ASIN" : "FSN"}: ${item.externalProductId}`
                              : ""}
                            {` · Item ID: ${item.externalItemId}`}
                          </div>
                        </div>
                        <div className="text-right whitespace-nowrap">
                          <div className="font-medium text-slate-900">
                            {formatCurrency(item.itemTotal, item.currency)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Qty {item.quantity} ×{" "}
                            {formatCurrency(item.unitPrice, item.currency)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-1.5 font-semibold text-slate-800">
                    Preserved Marketplace-Specific Metadata
                  </h4>
                  <pre className="max-h-48 overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-slate-100">
                    {JSON.stringify(selectedOrder.marketplaceMetadata, null, 2)}
                  </pre>
                </div>

                <div>
                  <h4 className="mb-1.5 font-semibold text-slate-800">
                    Original API Payload
                  </h4>
                  <pre className="max-h-56 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
                    {JSON.stringify(selectedOrder.rawPayload, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
