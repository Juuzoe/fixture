import { Skeleton } from "@/components/skeleton";

export default function CleanerLoading() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <Skeleton shape="text" rows={8} />
      <Skeleton shape="form" rows={3} />
    </div>
  );
}
