import { Bone, SkeletonFrame } from "@/components/skeleton";
import { ProCardSkeleton } from "@/features/cleaners/pro-card";

/** Laid out as the list it stands in for: the service tabs, the heading, the filters, then pro cards. */
export default function FindLoading() {
  return (
    <SkeletonFrame className="flex flex-col gap-6">
      <Bone className="h-4 w-40" />
      <div className="flex gap-1 overflow-hidden border-b border-border pb-4 pt-2">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex w-28 shrink-0 flex-col items-center gap-2">
            <Bone className="size-8" />
            <Bone className="h-3 w-14" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Bone className="h-9 w-3/4 max-w-lg" />
        <Bone className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr] lg:items-start">
        <div className="hidden h-96 rounded border border-border lg:block" />
        <div className="h-12 rounded border border-border lg:hidden" />
        <div className="flex flex-col gap-4">
          <Bone className="h-4 w-56" />
          <ProCardSkeleton />
          <ProCardSkeleton />
          <ProCardSkeleton />
        </div>
      </div>
    </SkeletonFrame>
  );
}
