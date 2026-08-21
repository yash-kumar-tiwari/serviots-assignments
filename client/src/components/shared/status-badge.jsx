import { Clock, CheckCircle2, XCircle, Ban, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const bookingStatus = {
  pending: {
    label: "Pending",
    variant: "warning",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    variant: "success",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    variant: "destructive",
    icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    variant: "muted",
    icon: Ban,
  },
};

const spaceStatus = {
  active: {
    label: "Active",
    variant: "success",
    icon: CircleDot,
  },
  inactive: {
    label: "Inactive",
    variant: "muted",
    icon: Ban,
  },
};

export function StatusBadge({ status, showIcon = true, className }) {
  const config =
    bookingStatus[status] ||
    spaceStatus[status] ||
    bookingStatus.pending;
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={cn("gap-1", className)}>
      {showIcon && Icon ? <Icon aria-hidden="true" /> : null}
      <span>{config.label}</span>
    </Badge>
  );
}

export function BookingStatusBadge({ status, ...props }) {
  return <StatusBadge status={status} {...props} />;
}

export function SpaceStatusBadge({ isActive, ...props }) {
  return <StatusBadge status={isActive ? "active" : "inactive"} {...props} />;
}
