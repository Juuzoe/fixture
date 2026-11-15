import { Bone, SkeletonFrame } from "@/components/skeleton";

/** Laid out as a profile: the name and stamp, the about text, services, and the booking panel beside or below. */
export default function ProLoading() {
  return (
    <SkeletonFrame className="flex flex-col gap-6">
      <Bone className="h-4 w-56" />
      <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-8">
          <div className="flex items-start gap-4">
            <Bone shape="circle" className="size-24 shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-9 w-48" />
              <Bone className="h-6 w-36" />
              <Bone className="h-5 w-full max-w-md" />
              <Bone className="h-4 w-2/3 max-w-sm" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Bone className="h-4 w-full max-w-2xl" />
            <Bone className="h-4 w-full max-w-2xl" />
            <Bone className="h-4 w-2/3 max-w-xl" />
          </div>
          <div className="flex flex-col gap-3">
            <Bone className="h-6 w-48" />
            <div className="h-40 rounded border border-border" />
          </div>
        </div>
        <div className="flex h-fit flex-col gap-4 rounded border border-border p-6">
          <Bone className="h-8 w-40" />
          <Bone className="h-2 w-full" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-2/3" />
          <Bone shape="pill" className="h-11 w-full" />
        </div>
      </div>
    </SkeletonFrame>
  );
}
