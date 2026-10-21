import type { ComponentType } from "react";
import type { ServiceId } from "@/lib/services";
import { IconBucket, IconIroning, IconPackage, IconShovel, IconSpray, IconTool, IconWindow } from "./icons";

const ICONS: Record<ServiceId, ComponentType<{ size?: number; className?: string; stroke?: number }>> = {
  cleaning: IconSpray,
  "deep-clean": IconBucket,
  ironing: IconIroning,
  handyman: IconTool,
  assembly: IconPackage,
  gardening: IconShovel,
  windows: IconWindow,
};

/** The line icon for a service's tab and card. Category icons only; none of them is the brand. */
export function ServiceIcon({ id, size = 24, className }: { id: ServiceId; size?: number; className?: string }) {
  const Icon = ICONS[id];
  return <Icon size={size} stroke={1.5} className={className} aria-hidden />;
}
