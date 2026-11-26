import Link from "next/link";
import { Suspense } from "react";
import { Types } from "mongoose";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";
import { Ride } from "@/models/Ride";
import { serializeRides, type LeanRide } from "@/lib/queries";
import { money } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { PageSkeleton } from "@/components/PageSkeleton";
import {
  ArrowIcon,
  CarIcon,
  ClockIcon,
  PinIcon,
  PlusIcon,
  RouteIcon,
  StarIcon,
} from "@/components/Icons";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");
  await connectDB();

  const [user, profile, docs] = await Promise.all([
    User.findById(session.userId).select("name role").lean(),
    DriverProfile.findOne({ user: session.userId }).lean(),
    Ride.find({ $or: [{ rider: session.userId }, { driver: session.userId }] })
      .populate("rider", "name")
      .populate("driver", "name")
      .sort({ requestedAt: -1 })
      .limit(6)
      .lean(),
  ]);
  if (!user) redirect("/login");

  const rides = await serializeRides(docs as unknown as LeanRide[], session.userId);
  const active = rides.find(
    (ride) => ride.status === "accepted" || ride.status === "in_progress",
  );
  const completed = rides.filter((ride) => ride.status === "completed");
  const spent = completed.reduce((sum, ride) => sum + ride.priceEstimate, 0);

  const stats = [
    { label: "Total trips", value: String(rides.length), icon: RouteIcon },
    { label: "Completed", value: String(completed.length), icon: CarIcon },
    { label: "Estimated spend", value: money(spent), icon: ClockIcon },
    {
      label: "Driver rating",
      value: profile ? `${profile.rating.toFixed(1)} / 5` : "—",
      icon: StarIcon,
    },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Your workspace
          </p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.045em] text-ink">
            Good to see you, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-2 text-sm text-muted">
            Here is what is happening across your rides today.
          </p>
        </div>
        <Link
          href="/rides/request"
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark"
        >
          <PlusIcon size={17} />
          Request a ride
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="rounded-[18px] border border-line bg-surface p-5">
            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-moss">
              <stat.icon size={18} />
            </div>
            <p className="text-2xl font-semibold tracking-tight text-ink">{stat.value}</p>
            <p className="mt-1 text-xs text-muted">{stat.label}</p>
          </article>
        ))}
      </section>

      {active ? (
        <section className="overflow-hidden rounded-[22px] border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                Active trip
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
                {active.pickup.address} → {active.dropoff.address}
              </h2>
            </div>
            <StatusBadge status={active.status} />
          </div>
          <div className="grid gap-5 p-5 md:grid-cols-[1.2fr_0.8fr]">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-paper">
                <CarIcon size={19} />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-ink">
                  {active.driverName ?? "Looking for a driver"}
                </p>
                <p className="mt-1 text-muted">
                  {active.driverVehicle
                    ? `${active.driverVehicle.color} ${active.driverVehicle.make} ${active.driverVehicle.model} · ${active.driverVehicle.plate}`
                    : "We will notify you as soon as a driver accepts."}
                </p>
                {active.etaMinutes !== null && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-moss">
                    <ClockIcon size={13} /> {active.etaMinutes} min ETA
                  </p>
                )}
              </div>
            </div>
            <Link
              href={`/rides/${active.id}`}
              className="inline-flex items-center justify-center gap-2 self-center rounded-xl border border-line bg-paper px-4 py-3 text-sm font-semibold text-ink transition hover:border-moss"
            >
              Open live tracking
              <ArrowIcon size={16} />
            </Link>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={<RouteIcon size={22} />}
          title="No active trip right now"
          body="When you request a ride or a driver accepts one, its live status will appear here."
          action={
            <Link href="/rides/request" className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss">
              <PinIcon size={16} /> Plan your next ride
            </Link>
          }
        />
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Recent rides</h2>
          <Link href="/rides/history" className="inline-flex items-center gap-1 text-sm font-semibold text-moss hover:underline">
            View all <ArrowIcon size={14} />
          </Link>
        </div>
        {rides.length === 0 ? (
          <EmptyState
            icon={<RouteIcon size={22} />}
            title="Your ride history starts here"
            body="Booked trips will be listed with their route, status and receipt."
          />
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface">
            {rides.map((ride) => (
              <Link
                key={ride.id}
                href={`/rides/${ride.id}`}
                className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-paper/60"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-moss">
                  <PinIcon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {ride.pickup.address} → {ride.dropoff.address}
                  </p>
                  <p className="mt-0.5 text-xs capitalize text-muted">
                    {ride.rideType} · {ride.distanceKm.toFixed(1)} km
                  </p>
                </div>
                <StatusBadge status={ride.status} />
                <span className="w-16 text-right text-sm font-semibold text-ink">
                  {money(ride.priceEstimate)}
                </span>
                <ArrowIcon size={16} className="text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {profile && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-line bg-ink px-6 py-5 text-paper">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint">
              Driver profile
            </p>
            <p className="mt-1 text-sm text-paper/70">
              {profile.online ? "You are online and ready for requests." : "You are offline. Go online to receive ride requests."}
            </p>
          </div>
          <Link href="/drivers" className="rounded-xl bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mint">
            Open driver hub
          </Link>
        </section>
      )}
    </div>
  );
}
