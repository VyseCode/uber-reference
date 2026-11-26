import { mapsAdapter } from "@/lib/adapters/maps";
import type { Coordinate, LocationPing, Place } from "@/lib/types";

type Point = Coordinate & { label?: string };

export function StaticMap({
  pickup,
  dropoff,
  driver,
  height = 300,
}: {
  pickup: Place | Point;
  dropoff: Place | Point;
  driver?: LocationPing | null;
  height?: number;
}) {
  const origin = driver ?? pickup;
  const points = mapsAdapter.routePoints(pickup, dropoff, origin);
  const driverPoint = driver ? mapsAdapter.project(driver, origin) : null;
  const [start, , , end] = points;

  return (
    <div
      className="relative w-full overflow-hidden rounded-[18px] border border-line bg-paper"
      style={{ height }}
    >
      <svg
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label="Static schematic map showing pickup, route and drop-off"
      >
        <defs>
          <pattern id="waypoint-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="#dcded5" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="640" height="400" fill="url(#waypoint-grid)" />
        <path d="M0 306C140 286 200 220 310 230S470 150 640 130" fill="none" stroke="#cdd8d0" strokeWidth="18" />
        <path d="M120 90C150 180 250 210 320 230S470 280 520 360" fill="none" stroke="#cdd8d0" strokeWidth="14" />
        <path
          d={points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")}
          fill="none"
          stroke="#e1542b"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {driverPoint && (
          <>
            <circle cx={driverPoint.x} cy={driverPoint.y} r="16" fill="#2e6b59" opacity="0.16" />
            <circle cx={driverPoint.x} cy={driverPoint.y} r="7" fill="#2e6b59" stroke="#fff" strokeWidth="2" />
          </>
        )}
        <circle cx={start.x} cy={start.y} r="10" fill="#14251f" stroke="#fff" strokeWidth="2" />
        <circle cx={end.x} cy={end.y} r="10" fill="#e1542b" stroke="#fff" strokeWidth="2" />
        <text x={start.x + 16} y={start.y - 10} fill="#14251f" fontSize="13" fontWeight="600">
          Pickup
        </text>
        <text x={end.x + 16} y={end.y - 10} fill="#e1542b" fontSize="13" fontWeight="600">
          Drop-off
        </text>
      </svg>
      <div className="absolute bottom-3 left-3 rounded-lg bg-surface/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-muted">
        Static schematic · no live tiles
      </div>
    </div>
  );
}
