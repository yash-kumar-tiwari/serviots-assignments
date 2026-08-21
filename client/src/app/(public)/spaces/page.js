"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { spacesApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { useDebounce } from "@/hooks/use-debounce";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, SkeletonCard } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { AppPagination } from "@/components/shared/app-pagination";
import { SpaceCard } from "@/components/spaces/space-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { SearchIcon, SlidersHorizontal } from "lucide-react";

const SPACE_TYPES = [
  { value: "all", label: "All types" },
  { value: "desk", label: "Desk" },
  { value: "meeting_room", label: "Meeting room" },
];

const CAPACITY_OPTIONS = [
  { value: "all", label: "Any capacity" },
  { value: "1", label: "1+ people" },
  { value: "4", label: "4+ people" },
  { value: "8", label: "8+ people" },
  { value: "12", label: "12+ people" },
];

function FilterControls({ type, capacity, onType, onCapacity }) {
  return (
    <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-end">
      <div className="w-full space-y-1.5 sm:w-44">
        <Label className="text-xs">Type</Label>
        <Select value={type} onValueChange={onType}>
          <SelectTrigger className="h-11 w-full">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            {SPACE_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="w-full space-y-1.5 sm:w-44">
        <Label className="text-xs">Capacity</Label>
        <Select value={capacity} onValueChange={onCapacity}>
          <SelectTrigger className="h-11 w-full">
            <SelectValue placeholder="Any capacity" />
          </SelectTrigger>
          <SelectContent>
            {CAPACITY_OPTIONS.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function SpacesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const debouncedSearch = useDebounce(search, 300);

  const type = searchParams.get("type") || "all";
  const capacity = searchParams.get("capacity") || "all";
  const page = parseInt(searchParams.get("page") || "1", 10);

  const updateParam = useCallback(
    (key, value) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== "page") params.delete("page");
      router.push(`/spaces?${params.toString()}`);
    },
    [router, searchParams]
  );

  const clearFilters = () => {
    setSearch("");
    router.push("/spaces");
  };

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const currentSearch = searchParams.get("search") || "";
    if (debouncedSearch === currentSearch) return;

    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    } else {
      params.delete("search");
    }
    params.delete("page");
    router.replace(`/spaces?${params.toString()}`);
  }, [debouncedSearch, router, searchParams]);

  const queryParams = {};
  if (debouncedSearch) queryParams.search = debouncedSearch;
  if (type !== "all") queryParams.type = type;
  if (capacity !== "all") queryParams.capacity = capacity;
  queryParams.page = page;
  queryParams.limit = 9;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["spaces", queryParams],
    queryFn: () => spacesApi.list(queryParams).then((res) => res.data),
  });

  const spaces = data?.data?.spaces || [];
  const pagination = data?.data?.pagination || {};
  const total = pagination.total ?? spaces.length;
  const totalPages = pagination.totalPages || 1;
  const hasFilters = Boolean(debouncedSearch || type !== "all" || capacity !== "all");

  function buildPageUrl(p) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    return `/spaces?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        eyebrow="Catalog"
        title="Spaces"
        description="Browse desks and meeting rooms. Filter by type and capacity to find the right fit."
      />

      <div className="surface-elevated mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="relative w-full">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search spaces…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 pl-9"
              aria-label="Search spaces"
            />
          </div>

          <div className="hidden w-full sm:block">
            <FilterControls
              type={type}
              capacity={capacity}
              onType={(v) => updateParam("type", v)}
              onCapacity={(v) => updateParam("capacity", v)}
            />
          </div>

          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-11 w-full sm:hidden" aria-label="Open filters">
                <SlidersHorizontal className="size-4" data-icon="inline-start" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-none">
              <SheetHeader className="text-left">
                <SheetTitle className="normal-case tracking-normal">Filters</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-2">
                <FilterControls
                  type={type}
                  capacity={capacity}
                  onType={(v) => updateParam("type", v)}
                  onCapacity={(v) => updateParam("capacity", v)}
                />
              </div>
              <SheetFooter className="gap-2">
                <Button className="h-11 w-full" onClick={() => setFiltersOpen(false)}>
                  Apply
                </Button>
                {hasFilters ? (
                  <Button variant="ghost" className="h-11 w-full" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading…" : `${total} space${total === 1 ? "" : "s"}`}
          </p>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="hidden sm:inline-flex"
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={() => refetch()} />
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && spaces.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No spaces found"
          description="Try adjusting your filters or search terms."
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : null}

      {!isLoading && !isError && spaces.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {spaces.map((space) => (
              <SpaceCard key={space._id} space={space} />
            ))}
          </div>
          <AppPagination
            page={page}
            totalPages={totalPages}
            hrefBuilder={buildPageUrl}
            onPageChange={(p) => updateParam("page", String(p))}
          />
        </>
      ) : null}
    </div>
  );
}

function SpacesFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 space-y-2">
        <div className="h-8 w-32 animate-pulse rounded bg-muted" />
        <div className="h-4 w-64 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export default function SpacesPage() {
  return (
    <Suspense fallback={<SpacesFallback />}>
      <SpacesContent />
    </Suspense>
  );
}
