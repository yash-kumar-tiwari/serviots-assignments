import { cn } from "@/lib/utils";

export function AuthFormShell({ title, description, children, footer, className }) {
  return (
    <div
      className={cn(
        "surface-elevated w-full max-w-md overflow-hidden",
        className
      )}
    >
      <div className="border-b border-border bg-accent/40 px-5 py-5 sm:px-6">
        <p className="eyebrow mb-2">Serviots</p>
        <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="space-y-4 px-5 py-6 sm:px-6">
        {children}
        {footer ? (
          <div className="pt-1 text-center text-sm text-muted-foreground">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
