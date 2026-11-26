import Link from "next/link";
import { RouteIcon } from "@/components/Icons";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface px-8 py-14 text-center">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-moss">
        <RouteIcon size={26} />
      </span>
      <h1 className="text-xl font-semibold tracking-tight text-ink">We couldn&apos;t find that ride</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        It may have been removed, or you may not have access to it.
      </p>
      <Link href="/rides" className="mt-6 inline-block rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss">
        Back to dashboard
      </Link>
    </div>
  );
}
