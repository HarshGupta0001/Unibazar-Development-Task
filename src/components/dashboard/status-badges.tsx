"use client";

import { Badge } from "@/components/ui/badge";
import type {
  ConnectionStatus,
  ListingStatus,
  Marketplace,
  NormalizedOrderStatus,
  SyncRunStatus,
} from "@/lib/types/domain";

export function MarketplaceBadge({ marketplace }: { marketplace: Marketplace }) {
  if (marketplace === "AMAZON") {
    return (
      <Badge variant="amber" className="font-medium">
        Amazon IN
      </Badge>
    );
  }
  return (
    <Badge variant="blue" className="font-medium">
      Flipkart
    </Badge>
  );
}

export function OrderStatusBadge({ status }: { status: NormalizedOrderStatus }) {
  switch (status) {
    case "NEW":
      return <Badge variant="blue">New</Badge>;
    case "PENDING":
      return <Badge variant="amber">Pending</Badge>;
    case "PROCESSING":
      return <Badge variant="indigo">Processing</Badge>;
    case "SHIPPED":
      return <Badge variant="default">Shipped</Badge>;
    case "DELIVERED":
      return <Badge variant="green">Delivered</Badge>;
    case "CANCELLED":
      return <Badge variant="red">Cancelled</Badge>;
    case "RETURNED":
      return <Badge variant="amber">Returned</Badge>;
    default:
      return <Badge variant="default">Unknown</Badge>;
  }
}

export function ConnectionStatusBadge({
  status,
}: {
  status: ConnectionStatus;
}) {
  switch (status) {
    case "CONNECTED":
      return (
        <Badge variant="green">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Connected
        </Badge>
      );
    case "MOCK_CONNECTED":
      return (
        <Badge variant="amber">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Connected (Mock)
        </Badge>
      );
    case "ERROR":
      return (
        <Badge variant="red">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
          Error
        </Badge>
      );
    default:
      return (
        <Badge variant="default">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Disconnected
        </Badge>
      );
  }
}

export function SyncStatusBadge({ status }: { status: SyncRunStatus | null }) {
  switch (status) {
    case "SUCCESS":
      return <Badge variant="green">Success</Badge>;
    case "PARTIAL":
      return <Badge variant="amber">Partial</Badge>;
    case "FAILED":
      return <Badge variant="red">Failed</Badge>;
    case "RUNNING":
      return <Badge variant="blue">Running</Badge>;
    default:
      return <Badge variant="default">Never run</Badge>;
  }
}

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="green">Active</Badge>;
    case "INCOMPLETE":
      return <Badge variant="amber">Incomplete</Badge>;
    case "ERROR":
      return <Badge variant="red">Error</Badge>;
    case "SUPPRESSED":
      return <Badge variant="red">Suppressed</Badge>;
    default:
      return <Badge variant="default">Draft</Badge>;
  }
}
