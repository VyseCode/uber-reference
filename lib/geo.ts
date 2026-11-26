import type { Coordinate, RideType } from "@/lib/types";

export const RIDE_TYPES: RideType[] = ["standard", "xl", "premium"];

const RATES: Record<RideType, { base: number; perKm: number; minimum: number }> = {
  standard: { base: 2.5, perKm: 1.35, minimum: 4.5 },
  xl: { base: 4.0, perKm: 2.15, minimum: 7.0 },
  premium: { base: 6.0, perKm: 3.1, minimum: 10.0 },
};

const BOOKING_FEE = 0.85;
const EARTH_RADIUS_KM = 6371;

export function haversineKm(a: Coordinate, b: Coordinate): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function estimateFare(type: RideType, distanceKm: number): number {
  const rate = RATES[type];
  const subtotal = Math.max(rate.base + rate.perKm * distanceKm, rate.minimum);
  return roundMoney(subtotal + BOOKING_FEE);
}

export function fareBreakdown(type: RideType, distanceKm: number) {
  const rate = RATES[type];
  const baseFare = roundMoney(rate.base);
  const distanceFare = roundMoney(Math.max(rate.perKm * distanceKm, rate.minimum - rate.base));
  return {
    baseFare,
    distanceFare,
    bookingFee: BOOKING_FEE,
    total: roundMoney(baseFare + distanceFare + BOOKING_FEE),
  };
}

export function estimateEtaMinutes(distanceKm: number): number {
  return Math.max(2, Math.min(90, Math.ceil((distanceKm / 22) * 60) + 2));
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export const SEARCH_RADIUS_KM = 25;
