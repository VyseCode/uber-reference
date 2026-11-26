"use client";

import Link from "next/link";
import { RefreshIcon, XIcon } from "@/components/Icons";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-[24px] border border-line bg-surface px-8 py-12 text-center">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <XIcon size={26} />
      </span>
      <h1 className="text-xl font-semibold tracking-tight text-ink">
        Something went wrong on this page
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        The request could not be completed. Try again, or head back to your dashboard.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss"
        >
          <RefreshIcon size={15} /> Try again
        </button>
        <Link href="/rides" className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:border-moss">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
