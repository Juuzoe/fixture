import { Bone, SkeletonFrame } from "@/components/skeleton";
import { IntroductionCardSkeleton } from "@/features/introductions/introduction-card";

/** Laid out as Introductions: the heading and the status filters, then cards on a phone and table rows above it. */
export default function IntroductionsLoading() {
  return (
    <SkeletonFrame className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Bone className="h-9 w-56" />
        <Bone className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex gap-2">
        {["w-12", "w-20", "w-24", "w-20"].map((w, i) => (
          <div key={i} className={`h-10 ${w} rounded border border-border`} />
        ))}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        <IntroductionCardSkeleton />
        <IntroductionCardSkeleton />
        <IntroductionCardSkeleton />
      </div>
      <div className="hidden rounded border border-border md:block">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="row-h flex items-center gap-4 border-t border-border px-3 first:border-t-0">
            <Bone className="h-4 w-1/4" />
            <Bone className="h-4 w-1/6" />
            <Bone className="h-4 w-1/6" />
            <Bone className="ml-auto h-4 w-1/12" />
          </div>
        ))}
      </div>
    </SkeletonFrame>
  );
}
