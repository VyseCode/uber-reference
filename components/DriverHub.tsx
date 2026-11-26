"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { ArrowIcon, CarIcon, CheckIcon, PinIcon, RadioIcon, RefreshIcon, StarIcon } from "@/components/Icons";
import { money } from "@/lib/format";
import type { DriverDTO, RideDTO, RideType } from "@/lib/types";

type OpenRide = {
  id: string;
  riderName: string;
  pickup: { address: string; lat: number; lng: number };
  dropoff: { address: string };
  rideType: RideType;
  priceEstimate: number;
  distanceKm: number | null;
  requestedAt: string;
};

const fieldClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss focus:ring-2 focus:ring-moss/15";

export function DriverHub({
  initialProfile,
  openRides,
  activeRide,
}: {
  initialProfile: DriverDTO | null;
  openRides: OpenRide[];
  activeRide: RideDTO | null;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [vehicle, setVehicle] = useState({
    make: "Toyota",
    model: "Corolla",
    color: "Slate",
    plate: "WPD-1001",
    year: "2022",
    seats: "4",
  });
  const [vehicleType, setVehicleType] = useState<RideType>("standard");
  const [location, setLocation] = useState({ lat: "37.7749", lng: "-122.4194" });

  async function request(path: string, body: unknown, method: string) {
    setBusy(path);
    setError("");
    setNotice("");
    try {
      const response = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as {
        driver?: DriverDTO;
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "That action could not be completed.");
        return false;
      }
      if (data.driver) setProfile(data.driver);
      setNotice(data.message ?? "Saved.");
      router.refresh();
      return true;
    } catch {
      setError("Unable to reach the server. Please try again.");
      return false;
    } finally {
      setBusy("");
    }
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Driver onboarding
          </p>
          <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.045em] text-ink">
            Set up your driver profile
          </h1>
          <p className="mt-2 text-sm text-muted">
            Add your vehicle and starting coordinates to start accepting requests.
          </p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void request(
              "/api/drivers/profile",
              {
                vehicle: {
                  make: vehicle.make,
                  model: vehicle.model,
                  color: vehicle.color,
                  plate: vehicle.plate,
                  year: Number(vehicle.year),
                  seats: Number(vehicle.seats),
                },
                vehicleType,
                location: { lat: Number(location.lat), lng: Number(location.lng) },
              },
              "POST",
            );
          }}
          className="space-y-5 rounded-[22px] border border-line bg-surface p-6"
        >
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">Vehicle</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ["make", "Make"],
                ["model", "Model"],
                ["color", "Color"],
                ["plate", "License plate"],
                ["year", "Year"],
                ["seats", "Seats"],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={key} className="mb-1 block text-xs text-muted">{label}</label>
                  <input
                    id={key}
                    value={vehicle[key]}
                    onChange={(event) => setVehicle({ ...vehicle, [key]: event.target.value })}
                    className={fieldClass}
                    required
                  />
                </div>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">Service type</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["standard", "xl", "premium"] as RideType[]).map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => setVehicleType(type)}
                  aria-pressed={vehicleType === type}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold capitalize transition ${vehicleType === type ? "border-ink bg-ink text-paper" : "border-line bg-white text-muted hover:border-moss"}`}
                >
                  {type}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">Starting coordinates</legend>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="start-lat" className="mb-1 block text-xs text-muted">Latitude</label>
                <input id="start-lat" type="number" step="any" min={-90} max={90} value={location.lat} onChange={(e) => setLocation({ ...location, lat: e.target.value })} className={fieldClass} required />
              </div>
              <div>
                <label htmlFor="start-lng" className="mb-1 block text-xs text-muted">Longitude</label>
                <input id="start-lng" type="number" step="any" min={-180} max={180} value={location.lng} onChange={(e) => setLocation({ ...location, lng: e.target.value })} className={fieldClass} required />
              </div>
            </div>
          </fieldset>
          {error && <p role="alert" className="rounded-xl bg-accent/10 px-3.5 py-2.5 text-sm text-accent-dark">{error}</p>}
          {notice && <p className="rounded-xl bg-mint px-3.5 py-2.5 text-sm text-moss">{notice}</p>}
          <button type="submit" disabled={busy !== ""} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-60">
            <CarIcon size={16} /> Create driver profile
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Driver hub
          </p>
          <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.045em] text-ink">
            Ready when you are, {profile.name.split(" ")[0]}.
          </h1>
          <p className="mt-2 text-sm text-muted">
            Manage your availability and pick up nearby ride requests.
          </p>
        </div>
        <Link href={`/drivers/${profile.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-moss">
          Public profile <ArrowIcon size={15} />
        </Link>
      </div>

      {error && <p role="alert" className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>}
      {notice && <p className="rounded-xl bg-mint px-4 py-3 text-sm text-moss">{notice}</p>}

      <section className="grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[22px] border border-line bg-surface p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-paper">
                <CarIcon size={22} />
              </span>
              <div>
                <p className="text-xs text-muted">Your vehicle</p>
                <p className="text-sm font-semibold text-ink">
                  {profile.vehicle.color} {profile.vehicle.make} {profile.vehicle.model}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {profile.vehicle.plate} · {profile.vehicleType} · {profile.vehicle.seats} seats
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-moss">
              <StarIcon size={13} /> {profile.rating.toFixed(1)} ({profile.ratingCount})
            </span>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-[16px] border border-line bg-paper p-4">
            <div className="flex items-center gap-2.5">
              <RadioIcon size={18} className={profile.online ? "text-moss" : "text-muted"} />
              <div>
                <p className="text-sm font-semibold text-ink">
                  {profile.online ? "Online" : "Offline"}
                </p>
                <p className="text-xs text-muted">
                  {profile.online ? "You can receive ride requests" : "Toggle on to start driving"}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void request("/api/drivers/status", { online: !profile.online }, "PATCH")}
              aria-pressed={profile.online}
              className={`relative h-7 w-12 rounded-full transition ${profile.online ? "bg-moss" : "bg-line"}`}
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${profile.online ? "left-6" : "left-1"}`} />
            </button>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void request("/api/drivers/location", { lat: Number(location.lat), lng: Number(location.lng) }, "PATCH");
            }}
            className="mt-5"
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Update location</p>
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input aria-label="Latitude" type="number" step="any" min={-90} max={90} value={location.lat} onChange={(e) => setLocation({ ...location, lat: e.target.value })} className={fieldClass} required />
              <input aria-label="Longitude" type="number" step="any" min={-180} max={180} value={location.lng} onChange={(e) => setLocation({ ...location, lng: e.target.value })} className={fieldClass} required />
              <button type="submit" disabled={busy !== ""} className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-semibold text-paper hover:bg-moss disabled:opacity-60">
                <RefreshIcon size={14} /> Send
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-[22px] border border-line bg-surface p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Current position</p>
          <p className="mt-2 font-mono text-sm text-ink">
            {profile.location.lat.toFixed(4)}, {profile.location.lng.toFixed(4)}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line p-3">
              <p className="text-lg font-semibold text-ink">{profile.completedRides}</p>
              <p className="text-[11px] text-muted">Completed trips</p>
            </div>
            <div className="rounded-xl border border-line p-3">
              <p className="text-lg font-semibold text-ink">{money(profile.totalEarnings)}</p>
              <p className="text-[11px] text-muted">Simulated earnings</p>
            </div>
          </div>
          {activeRide && (
            <Link href={`/rides/${activeRide.id}`} className="mt-5 flex items-center justify-between rounded-xl bg-mint p-4 text-sm text-moss transition hover:bg-mint/70">
              <span className="font-semibold">Active trip · {activeRide.status.replace("_", " ")}</span>
              <ArrowIcon size={16} />
            </Link>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Open ride requests</h2>
          <span className="text-xs text-muted">{openRides.length} waiting</span>
        </div>
        {!profile.online ? (
          <EmptyState
            icon={<RadioIcon size={22} />}
            title="Go online to see requests"
            body="Ride requests appear here when you are online and have no active trip."
          />
        ) : openRides.length === 0 ? (
          <EmptyState
            icon={<PinIcon size={22} />}
            title="No requests right now"
            body="New ride requests will show up here as soon as riders in range book a trip."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {openRides.map((ride) => (
              <article key={ride.id} className="rounded-[20px] border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{ride.pickup.address}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">to {ride.dropoff.address}</p>
                  </div>
                  <StatusBadge status="requested" />
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-muted">
                  <span>{ride.riderName} · {ride.requestedAt.slice(0, 16).replace("T", " ")} UTC</span>
                  <span className="font-semibold text-ink">{money(ride.priceEstimate)}</span>
                </div>
                {ride.distanceKm !== null && (
                  <p className="mt-1 text-xs text-muted">{ride.distanceKm.toFixed(1)} km from you</p>
                )}
                <button
                  type="button"
                  disabled={busy !== "" || Boolean(profile.activeRideId)}
                  onClick={() => void request(`/api/rides/${ride.id}/accept`, {}, "POST")}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-60"
                >
                  <CheckIcon size={15} /> Accept ride
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
