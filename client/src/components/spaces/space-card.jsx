import Link from "next/link";
import { Users, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AmenitiesChips } from "@/components/spaces/amenities-display";
import { cn } from "@/lib/utils";

const typeLabel = {
  desk: "Desk",
  meeting_room: "Meeting room",
};

export function SpaceCard({ space, className }) {
  const isMeeting = space.type === "meeting_room";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-none border border-border bg-card shadow-sm transition-soft hover:border-primary/40 hover:shadow-[0_8px_30px_-12px_oklch(0.35_0.04_160_/_0.22)]",
        "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-transparent before:transition-soft group-hover:before:bg-primary",
        className
      )}
    >
      <div
        className={cn(
          "relative flex h-28 items-end p-4 text-primary-foreground",
          isMeeting ? "type-visual-meeting" : "type-visual-desk"
        )}
      >
        <Badge className="border-0 bg-background/95 text-foreground shadow-sm">
          {typeLabel[space.type] || space.type}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-3 min-w-0">
          <h3 className="truncate font-heading text-lg font-semibold tracking-tight">
            {space.name}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            Up to {space.capacity}
          </p>
        </div>

        {space.description ? (
          <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
            {space.description}
          </p>
        ) : (
          <div className="mb-4 flex-1" />
        )}

        <AmenitiesChips amenities={space.amenities} limit={3} className="mb-4" />

        <Button className="mt-auto h-11 w-full justify-between" asChild>
          <Link href={`/spaces/${space._id || space.id}`}>
            View details
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
