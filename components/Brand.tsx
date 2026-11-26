import Link from "next/link";
import { RouteIcon } from "@/components/Icons";

export function Brand({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-ink text-paper transition group-hover:bg-moss">
        <RouteIcon size={19} />
      </span>
      {!compact && (
        <span className="text-[17px] font-bold tracking-[-0.03em] text-ink">
          waypoint<span className="text-accent">.</span>
        </span>
      )}
    </Link>
  );
}
