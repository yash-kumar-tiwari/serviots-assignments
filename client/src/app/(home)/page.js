import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, CalendarCheck, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 page-atmosphere" aria-hidden="true" />
        <div
          className="absolute inset-0 hidden md:block type-visual-desk opacity-[0.18]"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-6xl flex-col px-4 py-14 sm:px-6 sm:py-20 lg:min-h-[min(72vh,640px)] lg:justify-center lg:py-24">
          <div className="max-w-xl space-y-5 sm:space-y-6">
            <p className="font-heading text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
              Serviots
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.08]">
              Find your perfect workspace.
            </h1>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
              Desks and meeting rooms with live availability — book calmly, manage with clarity.
            </p>
            <div className="flex w-full flex-col gap-3 pt-1 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button size="lg" className="h-12 w-full sm:w-auto" asChild>
                <Link href="/spaces">Explore spaces</Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 w-full sm:w-auto" asChild>
                <Link href="/#how-it-works">How it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 max-w-2xl sm:mb-10">
            <p className="eyebrow mb-2">Process</p>
            <h2 className="section-title text-2xl sm:text-3xl">How it works</h2>
            <p className="mt-2 muted-text leading-relaxed">
              Three steps from browsing to a confirmed desk or room.
            </p>
          </div>
          <ol className="grid gap-4 sm:gap-6 sm:grid-cols-3">
            {[
              {
                icon: Search,
                title: "Explore",
                body: "Browse desks and rooms, filter by capacity, and open a space that fits.",
              },
              {
                icon: CalendarCheck,
                title: "Check availability",
                body: "Pick a date, see open slots, and avoid conflicts with bookings or maintenance.",
              },
              {
                icon: Sparkles,
                title: "Book & manage",
                body: "Submit a request, track approval status, and cancel future bookings anytime.",
              },
            ].map((step, i) => (
              <li key={step.title} className="surface-elevated p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center bg-accent text-sm font-semibold text-accent-foreground">
                    {i + 1}
                  </span>
                  <step.icon className="size-5 text-primary" aria-hidden="true" />
                </div>
                <h3 className="font-heading text-base font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-border bg-muted/50 px-4 py-12 sm:px-6 sm:py-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              Ready to reserve a space?
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Create an account or start exploring as a visitor.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button className="h-11 w-full sm:w-auto" asChild>
              <Link href="/spaces">Explore spaces</Link>
            </Button>
            <Button variant="outline" className="h-11 w-full sm:w-auto" asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
