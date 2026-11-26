import { z } from "zod";
import { haversineKm } from "@/lib/geo";
import type { Coordinate } from "@/lib/types";

const coordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export type MapPoint = { x: number; y: number };

export interface MapAdapter {
  project(point: Coordinate, origin: Coordinate): MapPoint;
  routePoints(from: Coordinate, to: Coordinate, origin: Coordinate): MapPoint[];
  describe(point: Coordinate): string;
}

/**
 * Static, tile-free map adapter. It projects coordinates onto a fixed SVG grid
 * and fabricates a readable place label from the coordinates. No network calls.
 * Swap path: implement MapAdapter with a real tiles/geocoding SDK and replace
 * the `mapsAdapter` export; views consume only this interface.
 */
export class StaticGridMapAdapter implements MapAdapter {
  private readonly width = 640;
  private readonly height = 400;
  private readonly span = 0.12;

  project(point: Coordinate, origin: Coordinate): MapPoint {
    const valid = coordinateSchema.parse(point);
    const x = ((valid.lng - origin.lng) / this.span) * this.width + this.width / 2;
    const y = (-(valid.lat - origin.lat) / this.span) * this.height + this.height / 2;
    return {
      x: Math.max(16, Math.min(this.width - 16, Math.round(x))),
      y: Math.max(16, Math.min(this.height - 16, Math.round(y))),
    };
  }

  routePoints(from: Coordinate, to: Coordinate, origin: Coordinate): MapPoint[] {
    const start = this.project(from, origin);
    const end = this.project(to, origin);
    const midX = Math.round((start.x + end.x) / 2);
    return [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
  }

  describe(point: Coordinate): string {
    const valid = coordinateSchema.parse(point);
    const ns = valid.lat >= 0 ? "N" : "S";
    const ew = valid.lng >= 0 ? "E" : "W";
    return `${Math.abs(valid.lat).toFixed(4)}° ${ns}, ${Math.abs(valid.lng).toFixed(4)}° ${ew}`;
  }

  distanceKm(from: Coordinate, to: Coordinate): number {
    return haversineKm(from, to);
  }
}

export const mapsAdapter: MapAdapter = new StaticGridMapAdapter();
