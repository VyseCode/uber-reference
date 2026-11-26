"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StaticMap } from "@/components/StaticMap";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ArrowIcon,
  CardIcon,
  CarIcon,
  CheckIcon,
  InfoIcon,
  NavigationIcon,
  RefreshIcon,
  StarIcon,
  XIcon,
} from "@/components/Icons";
import { money, stamp, shortId } from "@/lib/format";
import type { RideDTO } from "@/lib/types";

type Props = { ride: RideDTO; viewerId: string; canDrive: boolean };

const inputClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-moss focus:ring-2 focus:ring-moss/15";

const statuses: Array<{ key: string; label: string; hint: string }> = [
  { key: "requested", label: "Requested", hint: "Waiting for a driver" },
  { key: "accepted", label: "Accepted", hint: "Driver is on the way" },
  { key: "in_progress", label: "In progress", hint: "Trip is underway" },
  { key: "completed", label: "Completed", hint: "Receipt is ready" },
];

export function RideWorkspace({ ride: initialRide, viewerId, canDrive }: Props) {
  const router = useRouter();
  const [ride, setRide] = useState(initialRide);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState("");

  const isRider = ride.riderId === viewerId;
  const isMyRide = ride.driverId === viewerId;
  const activeStep = statuses.findIndex((step) => step.key === ride.status);

  async function act(path: string, body?: unknown, method = "POST") {
    setBusy(path);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/rides/${ride.id}/${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = (await response.json()) as {
        ride?: RideDTO;
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "That action could not be completed.");
        return false;
      }
      if (data.ride) setRide(data.ride);
      if (data.message) setNotice(data.message);
      router.refresh();
      return true;
    } catch {
      setError("Unable to reach the server. Please try again.");
      return false;
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/rides" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
            <ArrowIcon size={13} className="rotate-180" /> Back to dashboard
          </Link>
          <h1 className="mt-3 text-[30px] font-semibold tracking-[-0.045em] text-ink">
            {ride.pickup.address} → {ride.dropoff.address}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Trip {shortId(ride.id)} · requested {stamp(ride.requestedAt)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={ride.status} />
          <span className="text-xl font-semibold tracking-tight text-ink">
            {money(ride.priceEstimate)}
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent-dark">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-xl bg-mint px-4 py-3 text-sm font-medium text-moss">
          {notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          <StaticMap pickup={ride.pickup} dropoff={ride.dropoff} driver={ride.driverLocation} height={360} />

          <section className="rounded-[20px] border border-line bg-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Trip progress</h2>
              <span className="text-xs text-muted capitalize">{ride.status.replace("_", " ")}</span>
            </div>
            {ride.status === "cancelled" ? (
              <div className="flex items-start gap-3 rounded-xl bg-muted/10 p-4 text-sm text-muted">
                <XIcon size={17} />
                <div>
                  <p className="font-semibold text-ink">This ride was cancelled</p>
                  <p className="mt-1">{ride.cancelReason || "No reason was provided."}</p>
                </div>
              </div>
            ) : (
              <ol className="grid gap-3 sm:grid-cols-4">
                {statuses.map((step, index) => {
                  const done = index <= activeStep;
                  return (
                    <li key={step.key} className="flex items-start gap-2.5">
                      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${done ? "bg-moss text-white" : "bg-paper text-muted border border-line"}`}>
                        {done ? <CheckIcon size={13} /> : index + 1}
                      </span>
                      <div>
                        <p className={`text-xs font-semibold ${done ? "text-ink" : "text-muted"}`}>{step.label}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{step.hint}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-[20px] border border-line bg-surface p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
              <NavigationIcon size={17} /> Driver location history
            </div>
            {ride.locationHistory.length === 0 ? (
              <p className="text-sm text-muted">
                No location pings yet. Updates will appear here once the trip is accepted.
              </p>
            ) : (
              <ol className="space-y-3">
                {[...ride.locationHistory].reverse().map((ping, index) => (
                  <li key={`${ping.at}-${index}`} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-ink">
                      {ping.lat.toFixed(4)}, {ping.lng.toFixed(4)}
                    </span>
                    <span className="text-muted">{stamp(ping.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-[20px] border border-line bg-surface p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-paper">
                <CarIcon size={20} />
              </span>
              <div>
                <p className="text-xs text-muted">Your driver</p>
                <p className="text-sm font-semibold text-ink">{ride.driverName ?? "Assigning a driver"}</p>
              </div>
            </div>
            {ride.driverVehicle && (
              <div className="mt-4 rounded-xl bg-paper p-3 text-xs text-muted">
                <p className="font-semibold text-ink">
                  {ride.driverVehicle.color} {ride.driverVehicle.make} {ride.driverVehicle.model}
                </p>
                <p className="mt-1">Plate {ride.driverVehicle.plate} · {ride.driverVehicle.seats} seats</p>
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border border-line p-3">
                <p className="text-lg font-semibold text-ink">{ride.distanceKm.toFixed(1)} km</p>
                <p className="text-[11px] text-muted">Distance</p>
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="text-lg font-semibold text-ink">{ride.etaMinutes ?? "—"}</p>
                <p className="text-[11px] text-muted">ETA (min)</p>
              </div>
            </div>
            {ride.driverName && (
              <Link href={`/drivers/${ride.driverId}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-moss hover:underline">
                View driver profile <ArrowIcon size={13} />
              </Link>
            )}
          </section>

          {ride.status !== "cancelled" && ride.status !== "completed" && (
            <section className="rounded-[20px] border border-line bg-surface p-5">
              <h2 className="mb-4 text-sm font-semibold text-ink">Actions</h2>
              <div className="space-y-2.5">
                {ride.status === "requested" && canDrive && !ride.driverId && (
                  <button
                    type="button"
                    disabled={busy !== ""}
                    onClick={() => void act("accept")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-60"
                  >
                    <CheckIcon size={16} /> Accept this ride
                  </button>
                )}
                {ride.status === "accepted" && isMyRide && (
                  <button
                    type="button"
                    disabled={busy !== ""}
                    onClick={() => void act("start")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-60"
                  >
                    <NavigationIcon size={16} /> Start trip
                  </button>
                )}
                {ride.status === "in_progress" && isMyRide && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input aria-label="Current latitude" type="number" step="any" placeholder="Latitude" value={lat} onChange={(e) => setLat(e.target.value)} className={inputClass} />
                      <input aria-label="Current longitude" type="number" step="any" placeholder="Longitude" value={lng} onChange={(e) => setLng(e.target.value)} className={inputClass} />
                    </div>
                    <button
                      type="button"
                      disabled={busy !== "" || !lat || !lng}
                      onClick={() => void act("location", { lat: Number(lat), lng: Number(lng) }, "PATCH")}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-paper px-4 py-3 text-sm font-semibold text-ink transition hover:border-moss disabled:opacity-60"
                    >
                      <RefreshIcon size={16} /> Send location update
                    </button>
                    <button
                      type="button"
                      disabled={busy !== ""}
                      onClick={() => void act("complete")}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-60"
                    >
                      <CheckIcon size={16} /> Complete trip
                    </button>
                  </>
                )}
                {(ride.status === "requested" || ride.status === "accepted") && (
                  <button
                    type="button"
                    disabled={busy !== ""}
                    onClick={() => void act("cancel", { reason: "Cancelled from trip page" })}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm font-semibold text-accent-dark transition hover:bg-accent/10 disabled:opacity-60"
                  >
                    <XIcon size={16} /> Cancel ride
                  </button>
                )}
                {ride.status === "requested" && !ride.driverId && (
                  <p className="flex items-start gap-2 rounded-xl bg-paper p-3 text-xs leading-5 text-muted">
                    <InfoIcon size={15} className="mt-0.5 shrink-0" />
                    No driver is nearby yet. The request stays open until a driver accepts.
                  </p>
                )}
              </div>
            </section>
          )}

          {ride.status === "completed" && (
            <>
              {ride.receipt && (
                <section className="rounded-[20px] border border-line bg-surface p-5">
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
                    <CardIcon size={17} /> Receipt
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>Base fare</span>
                      <span>{money(ride.receipt.breakdown.baseFare)}</span>
                    </div>
                    <div className="flex justify-between text-muted">
                      <span>Distance</span>
                      <span>{money(ride.receipt.breakdown.distanceFare)}</span>
                    </div>
                    <div className="flex justify-between text-muted">
                      <span>Booking fee</span>
                      <span>{money(ride.receipt.breakdown.bookingFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-line pt-2 font-semibold text-ink">
                      <span>Total paid</span>
                      <span>{money(ride.receipt.amount)}</span>
                    </div>
                  </div>
                  <p className="mt-4 rounded-lg bg-paper p-2.5 text-[11px] text-muted">
                    {ride.receipt.transactionId} · simulated payment via local adapter
                  </p>
                </section>
              )}

              <section className="rounded-[20px] border border-line bg-surface p-5">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
                  <StarIcon size={17} /> Rate this trip
                </div>
                {ride.myRating ? (
                  <p className="rounded-xl bg-mint p-3 text-sm text-moss">
                    You rated this ride {ride.myRating} out of 5. Thank you for the feedback.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-1.5" role="group" aria-label="Rating">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          type="button"
                          key={value}
                          onClick={() => setScore(value)}
                          aria-label={`${value} stars`}
                          aria-pressed={score === value}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${value <= score ? "border-accent bg-accent text-white" : "border-line bg-white text-muted hover:border-accent"}`}
                        >
                          <StarIcon size={16} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      aria-label="Rating comment"
                      value={comment}
                      onChange={(event) => setComment(event.target.value)}
                      placeholder="Share a few words (optional)"
                      rows={3}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      disabled={busy !== ""}
                      onClick={() => void act("rate", { score, comment })}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-paper transition hover:bg-moss disabled:opacity-60"
                    >
                      <StarIcon size={16} /> Submit rating
                    </button>
                  </div>
                )}
                {ride.ratings.length > 0 && (
                  <div className="mt-5 space-y-3 border-t border-line pt-4">
                    {ride.ratings.map((rating) => (
                      <div key={rating.id} className="flex gap-3 text-xs">
                        <span className="flex items-center gap-1 font-semibold text-accent">
                          <StarIcon size={13} /> {rating.score}
                        </span>
                        <div>
                          <p className="font-semibold text-ink">{rating.fromName}</p>
                          <p className="mt-0.5 text-muted">{rating.comment || "No comment provided."}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {ride.status === "cancelled" && isRider && (
            <section className="rounded-[20px] border border-line bg-surface p-5 text-sm text-muted">
              Need another ride? <Link href="/rides/request" className="font-semibold text-moss hover:underline">Book a new one</Link>.
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
