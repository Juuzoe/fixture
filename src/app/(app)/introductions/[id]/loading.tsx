import { Bone, SkeletonFrame } from "@/components/skeleton";

/** Laid out as one introduction: who and where it stands, the booking's details, and the price panel. */
export default function IntroductionLoading() {
  return (
    <SkeletonFrame className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <Bone className="h-3 w-24" />
          <Bone className="h-9 w-3/4 max-w-md" />
          <Bone shape="pill" className="h-6 w-28" />
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex gap-8">
              <Bone className="h-4 w-16" />
              <Bone className="h-4 w-48" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex h-fit flex-col gap-4 rounded border border-border p-6">
        <Bone className="h-8 w-40" />
        <Bone className="h-2 w-full" />
        <Bone className="h-4 w-full" />
        <Bone shape="pill" className="h-11 w-full" />
      </div>
    </SkeletonFrame>
  );
}
