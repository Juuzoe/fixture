import { Skeleton } from "@/components/skeleton";

export default function FindLoading() {
  return (
    <div className="flex flex-col gap-8">
      <Skeleton shape="shell" />
      <Skeleton shape="tiles" rows={4} />
    </div>
  );
}
