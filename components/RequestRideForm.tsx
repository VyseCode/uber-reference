"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StaticMap } from "@/components/StaticMap";
import { ArrowIcon, CarIcon, ClockIcon, RouteIcon } from "@/components/Icons";
import { money } from "@/lib/format";
import type { RideDTO, RideType } from "@/lib/types";

type PlaceValue = { address: string; lat: string; lng: string };
type Estimate = { distanceKm: number; fare: number; etaMinutes: number } | null;

const presets = [
  { name: "Union Square", lat: "37.7749", lng: "-122.4194" },
  { name: "Ferry Building", lat: "37.7955", lng: "-122.3937" },
  { name: "Fisherman's Wharf", lat: "37.8024", lng: "-122.4058" },
  { name: "Mission District", lat: "37.7621", lng: "-122.4344" },
  { name: "SoMa", lat: "37.7833", lng: "-122.4167" },
  { name: "Nob Hill", lat: "37.7879", lng: "-122.4074" },
];

const rideTypes: Array<{ value: RideType; label: string; detail: string; seats: string }> = [
  { value: "standard", label: "Standard", detail: "Everyday rides, right on time", seats: "4 seats" },
  { value: "xl", label: "XL", detail: "More room for people and bags", seats: "6–7 seats" },
  { value: "premium", label: "Premium", detail: "A nicer ride for the occasion", seats: "4 seats" },
];

const fieldClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss focus:ring-2 focus:ring-moss/15";

export function RequestRideForm() {
  const [pickup, setPickup] = useState<PlaceValue>({
    address: "Union Square, San Francisco",
    lat: "37.7749",
    lng: "-122.4194",
  });
  const [dropoff, setDropoff] = useState<PlaceValue>({
    address: "Fisherman's Wharf, San Francisco",
    lat: "37.8024",
    lng: "-122.4058",
  });
  const [rideType, setRideType] = useState<RideType>("standard");
  const [estimate, setEstimate] = useState<Estimate>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    ride: RideDTO;
    matched: boolean;
    message: string;
  } | null>(null);

  function changePickup(value: PlaceValue) {
    setPickup(value);
    setEstimate(null);
    setResult(null);
  }

  function changeDropoff(value: PlaceValue) {
    setDropoff(value);
    setEstimate(null);
    setResult(null);
  }

  function changeType(value: RideType) {
    setRideType(value);
    setEstimate(null);
    setResult(null);
  }

  useEffect(() => {
    const valid =
      pickup.address.trim() &&
      dropoff.address.trim() &&
      Number.isFinite(Number(pickup.lat)) &&
      Number.isFinite(Number(pickup.lng)) &&
      Number.isFinite(Number(dropoff.lat)) &&
      Number.isFinite(Number(dropoff.lng));
    if (!valid) return;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/rides/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pickup: {
              address: pickup.address,
              lat: Number(pickup.lat),
              lng: Number(pickup.lng),
            },
            dropoff: {
              address: dropoff.address,
              lat: Number(dropoff.lat),
              lng: Number(dropoff.lng),
            },
            rideType,
          }),
        });
        const data = (await response.json()) as {
          estimate?: Estimate;
          error?: string;
        };
        setEstimate(response.ok ? (data.estimate ?? null) : null);
      } catch {
        setEstimate(null);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [pickup, dropoff, rideType]);

  function applyPreset(target: "pickup" | "dropoff", preset: (typeof presets)[number]) {
    const value = {
      address: `${preset.name}, San Francisco`,
      lat: preset.lat,
      lng: preset.lng,
    };
    (target === "pickup" ? changePickup : changeDropoff)(value);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup: {
            address: pickup.address,
            lat: Number(pickup.lat),
            lng: Number(pickup.lng),
          },
          dropoff: {
            address: dropoff.address,
            lat: Number(dropoff.lat),
            lng: Number(dropoff.lng),
          },
          rideType,
        }),
      });
      const data = (await response.json()) as {
        ride?: RideDTO;
        matched?: boolean;
        message?: string;
        error?: string;
      };
      if (!response.ok || !data.ride) {
        setError(data.error ?? "Unable to request a ride. Please try again.");
        return;
      }
      setResult({
        ride: data.ride,
        matched: Boolean(data.matched),
        message: data.message ?? "Ride requested.",
      });
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-[24px] border border-line bg-surface p-8 text-center">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-moss">
            <CarIcon size={26} />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {result.matched ? "Your driver is on the way" : "Request received"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
            {result.message}
          </p>
          <div className="mx-auto mt-6 max-w-sm rounded-[18px] border border-line bg-paper p-5 text-left text-sm">
            <div className="flex justify-between py-1.5">
              <span className="text-muted">Route</span>
              <span className="text-right font-medium text-ink">
                {result.ride.pickup.address} → {result.ride.dropoff.address}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-muted">Fare</span>
              <span className="font-semibold text-ink">{money(result.ride.priceEstimate)}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-muted">Status</span>
              <span className="font-medium capitalize text-ink">{result.ride.status.replace("_", " ")}</span>
            </div>
          </div>
          <Link
            href={`/rides/${result.ride.id}`}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-dark"
          >
            Open live tracking <ArrowIcon size={16} />
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setResult(null)}
          className="mx-auto block text-sm font-semibold text-moss hover:underline"
        >
          Plan another ride
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          New booking
        </p>
        <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.045em] text-ink">
          Where are you headed?
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter coordinates for pickup and drop-off. Fares are calculated on the server.
        </p>
      </div>

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-5 rounded-[22px] border border-line bg-surface p-6">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">Choose a ride type</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {rideTypes.map((type) => (
                <button
                  type="button"
                  key={type.value}
                  onClick={() => changeType(type.value)}
                  aria-pressed={rideType === type.value}
                  className={`rounded-[16px] border p-3 text-left transition ${
                    rideType === type.value
                      ? "border-accent bg-accent/5 ring-2 ring-accent/15"
                      : "border-line bg-white hover:border-moss"
                  }`}
                >
                  <CarIcon size={19} className={rideType === type.value ? "text-accent" : "text-muted"} />
                  <p className="mt-2 text-sm font-semibold text-ink">{type.label}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-muted">{type.detail}</p>
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-moss">{type.seats}</p>
                </button>
              ))}
            </div>
          </fieldset>

          {(["pickup", "dropoff"] as const).map((target) => {
            const value = target === "pickup" ? pickup : dropoff;
            const setter = target === "pickup" ? changePickup : changeDropoff;
            return (
              <fieldset key={target} className="rounded-[16px] border border-line bg-paper p-4">
                <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-ink">
                  <span className={`h-2 w-2 rounded-full ${target === "pickup" ? "bg-ink" : "bg-accent"}`} />
                  {target === "pickup" ? "Pickup" : "Drop-off"}
                </legend>
                <label htmlFor={`${target}-address`} className="mt-2 block text-xs text-muted">Place label</label>
                <input
                  id={`${target}-address`}
                  value={value.address}
                  onChange={(event) => setter({ ...value, address: event.target.value })}
                  className={`mt-1 ${fieldClass}`}
                  required
                  minLength={2}
                />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${target}-lat`} className="block text-xs text-muted">Latitude</label>
                    <input
                      id={`${target}-lat`}
                      type="number"
                      step="any"
                      min={-90}
                      max={90}
                      value={value.lat}
                      onChange={(event) => setter({ ...value, lat: event.target.value })}
                      className={`mt-1 ${fieldClass}`}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor={`${target}-lng`} className="block text-xs text-muted">Longitude</label>
                    <input
                      id={`${target}-lng`}
                      type="number"
                      step="any"
                      min={-180}
                      max={180}
                      value={value.lng}
                      onChange={(event) => setter({ ...value, lng: event.target.value })}
                      className={`mt-1 ${fieldClass}`}
                      required
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {presets.map((preset) => (
                    <button
                      type="button"
                      key={preset.name}
                      onClick={() => applyPreset(target, preset)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-muted transition hover:border-moss hover:text-moss"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            );
          })}

          {error && (
            <p role="alert" className="rounded-xl bg-accent/10 px-3.5 py-2.5 text-sm text-accent-dark">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
          >
            {submitting ? "Requesting..." : "Request this ride"}
            {!submitting && <ArrowIcon size={16} />}
          </button>
        </div>

        <div className="space-y-4">
          <StaticMap
            pickup={{ lat: Number(pickup.lat) || 0, lng: Number(pickup.lng) || 0 }}
            dropoff={{ lat: Number(dropoff.lat) || 0, lng: Number(dropoff.lng) || 0 }}
            height={300}
          />
          <div className="rounded-[20px] border border-line bg-surface p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
              <RouteIcon size={17} /> Fare preview
            </div>
            {estimate ? (
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Distance</span>
                  <span className="font-medium text-ink">{estimate.distanceKm.toFixed(2)} km</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Estimated arrival</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <ClockIcon size={14} /> {estimate.etaMinutes} min
                  </span>
                </div>
                <div className="flex items-end justify-between border-t border-line pt-3">
                  <span className="text-sm font-semibold text-ink">Estimated fare</span>
                  <span className="text-2xl font-semibold tracking-tight text-ink">
                    {money(estimate.fare)}
                  </span>
                </div>
                <p className="text-[11px] leading-5 text-muted">
                  The final fare is recomputed from coordinates on the server. Any price sent by a client is ignored.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">Enter valid pickup and drop-off points to see an estimate.</p>
            )}
          </div>
          <div className="rounded-[20px] border border-line bg-ink p-5 text-paper">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mint">Simulation note</p>
            <p className="mt-2 text-sm leading-6 text-paper/70">
              Maps are static schematics drawn from coordinates, and payments are processed by a local adapter. No external services are contacted.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
