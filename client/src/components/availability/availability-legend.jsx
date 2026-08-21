import { CheckCircle2, Clock, CircleDot, AlertTriangle } from "lucide-react";

const items = [
  { label: "Available", icon: CheckCircle2, className: "text-success" },
  { label: "Pending", icon: Clock, className: "text-warning-foreground" },
  { label: "Booked", icon: CircleDot, className: "text-destructive" },
  { label: "Maintenance", icon: AlertTriangle, className: "text-warning-foreground" },
];

export function AvailabilityLegend() {
  return (
    <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground" aria-label="Availability legend">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1.5">
          <item.icon className={`size-3.5 ${item.className}`} aria-hidden="true" />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
