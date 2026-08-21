import { cn } from "@/lib/utils";

export function EmptyState({ title, description, icon: Icon, action, className }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-none border border-border bg-muted/30 px-5 py-14 text-center sm:px-8 sm:py-16",
        className
      )}
    >
      <div className="mb-5 h-px w-12 bg-primary/50" aria-hidden="true" />
      {Icon ? (
        <div className="mb-4 rounded-none border border-border bg-card p-3.5 shadow-sm">
          <Icon className="size-6 text-primary" aria-hidden="true" />
        </div>
      ) : null}
      <h3 className="mb-1.5 font-heading text-base font-semibold tracking-tight text-foreground sm:text-lg">
        {title}
      </h3>
      {description ? (
        <p className="mb-5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="w-full max-w-xs sm:w-auto">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-none border border-border bg-card shadow-sm">
      <div className="h-28 bg-muted" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-1/3 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
        <div className="h-3 w-2/3 rounded bg-muted" />
        <div className="mt-4 h-11 w-full rounded-none bg-muted" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-4 flex-1 rounded bg-muted" />
          ))}
        </div>
      ))}
    </div>
  );
}
