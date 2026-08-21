import {
  Monitor,
  Plug,
  Presentation,
  Video,
  Headphones,
  Tv,
  Phone,
  PenLine,
  Wifi,
  Coffee,
  AirVent,
  Armchair,
  Printer,
  Lock,
  Sparkles,
  Cable,
  Sun,
  Volume2,
  Table2,
  DoorOpen,
  Accessibility,
  Car,
  Bike,
  Droplets,
  UtensilsCrossed,
  Webcam,
  ArrowUpFromLine,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getAmenityById } from "@/lib/space-amenities";

const AMENITY_ICONS = {
  wifi: Wifi,
  power_outlet: Plug,
  usb_c_charging: Plug,
  ethernet: Cable,
  monitor: Monitor,
  dual_monitors: Monitor,
  tv_screen: Tv,
  projector: Presentation,
  video_conferencing: Video,
  speakerphone: Phone,
  sound_system: Volume2,
  webcam: Webcam,
  ergonomic_chair: Armchair,
  standing_desk: ArrowUpFromLine,
  air_conditioning: AirVent,
  natural_light: Sun,
  window_view: Sun,
  noise_cancelling_headphones: Headphones,
  headphones: Headphones,
  whiteboard: Presentation,
  flipchart: PenLine,
  meeting_table: Table2,
  phone_booth: DoorOpen,
  printer: Printer,
  lockers: Lock,
  coffee: Coffee,
  kitchen_access: UtensilsCrossed,
  water_dispenser: Droplets,
  restroom_nearby: DoorOpen,
  wheelchair_accessible: Accessibility,
  parking: Car,
  bike_storage: Bike,
};

export function resolveAmenity(raw) {
  const key = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  const catalog = getAmenityById(key);
  const Icon = AMENITY_ICONS[key] || Sparkles;
  if (catalog) {
    return { key, label: catalog.label, icon: Icon, category: catalog.category };
  }
  return {
    key: key || raw,
    label: String(raw || "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase()),
    icon: Icon,
    category: null,
  };
}

/** Compact chips for space cards / dense lists */
export function AmenitiesChips({ amenities = [], limit = 3, className }) {
  const items = amenities.map(resolveAmenity);
  const shown = typeof limit === "number" ? items.slice(0, limit) : items;
  const extra = items.length - shown.length;

  if (shown.length === 0) return null;

  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Amenities">
      {shown.map((item) => {
        const Icon = item.icon;
        return (
          <li
            key={item.key}
            className="inline-flex max-w-full items-center gap-1.5 border border-border/80 bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground"
          >
            <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </li>
        );
      })}
      {extra > 0 ? (
        <li className="inline-flex items-center border border-border/80 bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
          +{extra} more
        </li>
      ) : null}
    </ul>
  );
}

/** Feature grid for space detail — customer-facing amenities panel */
export function AmenitiesPanel({ amenities = [], className }) {
  const items = amenities.map(resolveAmenity);
  if (items.length === 0) return null;

  return (
    <section
      className={cn("surface-elevated overflow-hidden", className)}
      aria-labelledby="amenities-heading"
    >
      <div className="border-b border-border bg-accent/35 px-4 py-3 sm:px-5">
        <p className="eyebrow mb-1">Included</p>
        <h2
          id="amenities-heading"
          className="font-heading text-base font-semibold tracking-tight sm:text-lg"
        >
          Amenities
        </h2>
      </div>
      <ul className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
        {items.map((item, index) => {
          const Icon = item.icon;
          const isLastOdd = items.length % 2 === 1 && index === items.length - 1;
          return (
            <li
              key={item.key}
              className={cn(
                "flex items-start gap-3 bg-card px-4 py-4 transition-soft hover:bg-accent/25 sm:px-5",
                isLastOdd && "sm:col-span-2"
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center border border-primary/15 bg-accent text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="font-medium leading-snug text-foreground">{item.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.category || "Available in this space"}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
