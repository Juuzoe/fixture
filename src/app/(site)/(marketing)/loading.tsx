import { Skeleton } from "@/components/skeleton";

export default function MarketingLoading() {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-3xl py-16">
      <Skeleton shape="shell" />
    </main>
  );
}
