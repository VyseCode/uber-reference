import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Brand } from "@/components/Brand";
import { ArrowIcon, CarIcon, PinIcon, ShieldIcon, StarIcon } from "@/components/Icons";

export default async function HomePage() {
  const session = await getSession();

  const features = [
    {
      icon: PinIcon,
      title: "Book with clarity",
      body: "Pick your pickup and drop-off, compare ride types and see the fare before you commit.",
    },
    {
      icon: CarIcon,
      title: "Follow every mile",
      body: "Watch your driver approach on the tracking map with a live ETA and trip timeline.",
    },
    {
      icon: StarIcon,
      title: "Close the loop",
      body: "Rate each other after the trip and keep every receipt in one tidy history.",
    },
    {
      icon: ShieldIcon,
      title: "Safe by design",
      body: "Server-side checks guard trip status, payments and permissions on every action.",
    },
  ];

  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Brand />
        <nav className="flex items-center gap-3">
          {session ? (
            <Link href="/rides" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink">
                Sign in
              </Link>
              <Link href="/register" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
              A working ride-hailing reference
            </p>
            <h1 className="text-[46px] font-semibold leading-[1.02] tracking-[-0.05em] text-ink sm:text-[64px]">
              Your city,
              <br />
              <span className="text-accent">one clean line.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-muted">
              Waypoint is a full-stack reference implementation of a ride-hailing
              product. Real workflows, real permissions, and a local simulation
              layer for maps and payments.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={session ? "/rides/request" : "/register"} className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-dark">
                {session ? "Request a ride" : "Create an account"}
                <ArrowIcon size={16} />
              </Link>
              <Link href={session ? "/rides/history" : "/login"} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink hover:border-moss">
                {session ? "View ride history" : "Sign in"}
              </Link>
            </div>
            <p className="mt-6 text-xs text-muted">
              Demo: <strong className="text-ink">maya@example.com</strong> (rider) or{" "}
              <strong className="text-ink">daniel@example.com</strong> (driver) · password123
            </p>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 rounded-[38px] bg-mint/50 blur-2xl" />
            <div className="relative overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_30px_80px_-50px_rgba(20,37,31,0.6)]">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <p className="text-xs text-muted">Current trip</p>
                  <p className="text-sm font-semibold text-ink">Union Square → Fisherman&apos;s Wharf</p>
                </div>
                <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-semibold text-moss">Arriving</span>
              </div>
              <svg viewBox="0 0 640 400" className="block w-full bg-paper" role="img" aria-label="Illustrated static route map">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M40 0H0V40" fill="none" stroke="#dcded5" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="640" height="400" fill="url(#grid)" />
                <path d="M0 300C140 280 190 220 300 230S470 150 640 130" fill="none" stroke="#cdd8d0" strokeWidth="18" />
                <path d="M120 90C150 180 250 210 320 230S470 280 520 360" fill="none" stroke="#cdd8d0" strokeWidth="14" />
                <path d="M110 320 L200 320 L200 250 L330 250 L330 150 L470 150" fill="none" stroke="#e1542b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="110" cy="320" r="9" fill="#14251f" />
                <circle cx="110" cy="320" r="3" fill="#f6f4ee" />
                <circle cx="470" cy="150" r="9" fill="#e1542b" />
                <circle cx="470" cy="150" r="3" fill="#fff" />
                <circle cx="300" cy="250" r="13" fill="#2e6b59" opacity="0.15" />
                <circle cx="300" cy="250" r="6" fill="#2e6b59" />
              </svg>
              <div className="grid grid-cols-3 divide-x divide-line border-t border-line text-center">
                {[
                  ["2.4 km", "Distance"],
                  ["9 min", "ETA"],
                  ["$8.40", "Fare"],
                ].map(([value, label]) => (
                  <div key={label} className="px-2 py-4">
                    <p className="text-lg font-semibold tracking-tight text-ink">{value}</p>
                    <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article key={feature.title} className="rounded-[20px] border border-line bg-surface p-6">
              <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-moss">
                <feature.icon size={19} />
              </span>
              <h2 className="text-base font-semibold tracking-tight text-ink">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted sm:px-8">
          <span>Waypoint — reference implementation inspired by Uber.</span>
          <span>Maps and payments are simulated locally.</span>
        </div>
      </footer>
    </main>
  );
}
