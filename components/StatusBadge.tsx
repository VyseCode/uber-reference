import type { RideStatus } from "@/lib/types";

const styles: Record<RideStatus, string> = {
  requested: "bg-gold/15 text-gold",
  accepted: "bg-mint text-moss",
  in_progress: "bg-accent/15 text-accent-dark",
  completed: "bg-ink/8 text-ink",
  cancelled: "bg-muted/12 text-muted",
};

export function StatusBadge({ status }: { status: RideStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${styles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status.replace("_", " ")}
    </span>
  );
}
