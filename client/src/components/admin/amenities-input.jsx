"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  groupAmenitiesByCategory,
  SPACE_AMENITIES,
  SPACE_AMENITY_IDS,
} from "@/lib/space-amenities";
import { cn } from "@/lib/utils";

function normalizeAmenity(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

export function AmenitiesInput({
  id = "amenities",
  value = [],
  onChange,
  label = "Amenities",
}) {
  const selected = new Set((value || []).map(normalizeAmenity).filter(Boolean));
  const groups = groupAmenitiesByCategory(SPACE_AMENITIES);
  const count = SPACE_AMENITIES.filter((a) => selected.has(a.id)).length;
  const extras = (value || []).filter((v) => {
    const key = normalizeAmenity(v);
    return key && !SPACE_AMENITY_IDS.includes(key);
  });

  function toggle(amenityId, checked) {
    const nextCatalog = new Set(
      SPACE_AMENITY_IDS.filter((aid) => selected.has(aid))
    );
    if (checked) nextCatalog.add(amenityId);
    else nextCatalog.delete(amenityId);

    onChange([
      ...SPACE_AMENITY_IDS.filter((aid) => nextCatalog.has(aid)),
      ...extras.map(normalizeAmenity),
    ]);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <Label htmlFor={`${id}-legend`}>{label}</Label>
        <span className="text-xs text-muted-foreground">{count} selected</span>
      </div>

      <fieldset
        id={`${id}-legend`}
        className="max-h-64 space-y-4 overflow-y-auto border border-border bg-muted/20 p-3 sm:max-h-72 sm:p-4"
      >
        <legend className="sr-only">{label}</legend>
        {groups.map((group) => (
          <div key={group.category} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.category}
            </p>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {group.items.map((amenity) => {
                const checked = selected.has(amenity.id);
                const checkboxId = `${id}-${amenity.id}`;
                return (
                  <li key={amenity.id}>
                    <label
                      htmlFor={checkboxId}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 border border-transparent px-2.5 py-2 transition-soft",
                        "hover:bg-accent/40",
                        checked && "border-primary/20 bg-accent/50"
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onCheckedChange={(state) =>
                          toggle(amenity.id, state === true)
                        }
                      />
                      <span className="text-sm leading-snug text-foreground">
                        {amenity.label}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </fieldset>

      {extras.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Also kept (custom): {extras.map(normalizeAmenity).join(", ")}
        </p>
      ) : null}
    </div>
  );
}
