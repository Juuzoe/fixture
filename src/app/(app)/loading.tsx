import { Bone, SkeletonFrame } from "@/components/skeleton";
import { IntroductionCardSkeleton } from "@/features/introductions/introduction-card";

/** Laid out as Home, the page most often behind it: the heading, then a section of introduction cards. */
export default function AppLoading() {
  return (
    <SkeletonFrame className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Bone className="h-9 w-56" />
        <Bone className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        <Bone className="h-6 w-48" />
        <IntroductionCardSkeleton />
        <IntroductionCardSkeleton />
      </div>
    </SkeletonFrame>
  );
}
