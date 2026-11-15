import { Bone, SkeletonFrame } from "@/components/skeleton";

/** Laid out as Your details and Your profile: the heading, then labelled fields in two columns from tablet width. */
export default function AccountLoading() {
  return (
    <SkeletonFrame className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Bone className="h-9 w-48" />
        <Bone className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bone className="h-4 w-1/3" />
            <Bone className="control-h w-full" />
          </div>
        ))}
      </div>
      <Bone shape="pill" className="h-11 w-40" />
    </SkeletonFrame>
  );
}
