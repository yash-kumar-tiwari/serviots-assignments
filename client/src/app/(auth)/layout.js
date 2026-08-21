import Link from "next/link";

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background md:flex-row">
      <aside className="relative hidden min-h-full w-[42%] shrink-0 flex-col justify-between overflow-hidden border-r border-border type-visual-desk p-8 text-primary-foreground md:flex lg:w-[46%] lg:p-10">
        <div className="absolute inset-0 bg-primary/20" aria-hidden="true" />
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center bg-primary-foreground text-xs font-bold text-primary">
              S
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight">Serviots</span>
          </Link>
        </div>
        <div className="relative z-10 max-w-sm space-y-3">
          <p className="text-sm font-medium opacity-90">Coworking, clarified</p>
          <h2 className="font-heading text-3xl font-semibold tracking-tight lg:text-4xl">
            Book desks and rooms with live availability.
          </h2>
          <p className="text-sm leading-relaxed opacity-85">
            A calm, squared interface for finding space, checking the day, and managing your
            bookings.
          </p>
        </div>
        <p className="relative z-10 text-xs opacity-70">Serviots workspace booking</p>
      </aside>

      <div className="flex min-h-full flex-1 flex-col page-atmosphere">
        <header className="border-b border-border/80 bg-background/90 backdrop-blur-md md:hidden">
          <div className="mx-auto flex h-14 max-w-lg items-center gap-2.5 px-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="brand-mark" aria-hidden="true">
                S
              </span>
              <span className="font-heading text-base font-semibold tracking-tight">Serviots</span>
            </Link>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">{children}</main>
      </div>
    </div>
  );
}
