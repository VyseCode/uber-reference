import Link from "next/link";
import { Types } from "mongoose";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { listQuerySchema } from "@/lib/schemas";
import { serializeRides, type LeanRide } from "@/lib/queries";
import { money, stamp } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { ArrowIcon, HistoryIcon } from "@/components/Icons";
import { Ride } from "@/models/Ride";

const statuses = ["all", "requested", "accepted", "in_progress", "completed", "cancelled"] as const;

export default async function HistoryPage({
  searchParams,
}: PageProps<"/rides/history">) {
  const params = await searchParams;
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");
  await connectDB();

  const query = listQuerySchema.parse({
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    status: params.status && params.status !== "all" ? params.status : undefined,
    role: params.role ?? "rider",
  });

  const filter: Record<string, unknown> =
    query.role === "driver"
      ? { driver: session.userId }
      : { rider: session.userId };
  if (query.status) filter.status = query.status;

  const [docs, total] = await Promise.all([
    Ride.find(filter)
      .populate("rider", "name")
      .populate("driver", "name")
      .sort({ requestedAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Ride.countDocuments(filter),
  ]);
  const rides = await serializeRides(docs as unknown as LeanRide[], session.userId);
  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  const href = (page: number, status?: string, role?: string) => {
    const search = new URLSearchParams();
    search.set("page", String(page));
    search.set("limit", String(query.limit));
    if (status && status !== "all") search.set("status", status);
    if (role && role !== "rider") search.set("role", role);
    return `/rides/history?${search.toString()}`;
  };

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Archive
        </p>
        <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.045em] text-ink">
          Ride history
        </h1>
        <p className="mt-2 text-sm text-muted">
          Every trip you took or drove, with fare and receipt details.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((status) => {
            const active = (query.status ?? "all") === status;
            return (
              <Link
                key={status}
                href={href(1, status, query.role)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${active ? "border-ink bg-ink text-paper" : "border-line bg-surface text-muted hover:border-moss"}`}
              >
                {status.replace("_", " ")}
              </Link>
            );
          })}
        </div>
        <div className="flex rounded-xl border border-line bg-surface p-1">
          {(["rider", "driver"] as const).map((role) => (
            <Link
              key={role}
              href={href(1, query.status, role)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${query.role === role ? "bg-mint text-moss" : "text-muted hover:text-ink"}`}
            >
              As {role}
            </Link>
          ))}
        </div>
      </div>

      {rides.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon size={22} />}
          title="No rides match these filters"
          body="Try another status or switch between rider and driver history."
          action={
            <Link href="/rides/request" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-moss">
              Request a ride
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
          <div className="hidden grid-cols-[1.6fr_0.7fr_0.7fr_0.7fr_1.6fr] gap-3 border-b border-line bg-paper px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted md:grid">
            <span>Route</span>
            <span>Type</span>
            <span>Date</span>
            <span>Fare</span>
            <span className="text-right">Status / Driver</span>
          </div>
          <div className="divide-y divide-line">
            {rides.map((ride) => (
              <Link
                key={ride.id}
                href={`/rides/${ride.id}`}
                className="grid gap-3 px-5 py-4 transition hover:bg-paper/60 md:grid-cols-[1.6fr_0.7fr_0.7fr_0.7fr_1.6fr] md:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {ride.pickup.address} → {ride.dropoff.address}
                  </p>
                  <p className="text-[11px] text-muted">{ride.distanceKm.toFixed(1)} km · {shortIdSafe(ride.id)}</p>
                </div>
                <span className="text-xs capitalize text-muted">{ride.rideType}</span>
                <span className="text-xs text-muted">{stamp(ride.requestedAt)}</span>
                <span className="text-sm font-semibold text-ink">{money(ride.priceEstimate)}</span>
                <div className="flex items-center justify-between gap-2 md:justify-end">
                  <span className="hidden text-xs text-muted sm:inline">{ride.driverName ?? "Unassigned"}</span>
                  <StatusBadge status={ride.status} />
                  <ArrowIcon size={15} className="text-muted" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>
          Page {query.page} of {totalPages} · {total} ride{total === 1 ? "" : "s"}
        </span>
        <div className="flex gap-2">
          {query.page > 1 && (
            <Link href={href(query.page - 1, query.status, query.role)} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-moss">
              Previous
            </Link>
          )}
          {query.page < totalPages && (
            <Link href={href(query.page + 1, query.status, query.role)} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-moss">
              Next
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function shortIdSafe(id: string): string {
  return id.slice(-6).toUpperCase();
}
