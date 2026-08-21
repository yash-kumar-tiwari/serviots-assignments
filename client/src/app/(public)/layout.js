import { MarketingHeader } from "@/components/layout/marketing-header";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
    </div>
  );
}
