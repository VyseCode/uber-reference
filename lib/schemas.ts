import { z } from "zod";

export const coordinateSchema = z.object({
  lat: z.number().min(-90, "Latitude must be between -90 and 90").max(90),
  lng: z.number().min(-180, "Longitude must be between -180 and 180").max(180),
});

export const placeSchema = coordinateSchema.extend({
  address: z.string().trim().min(2, "Enter a pickup or drop-off address").max(160),
});

export const rideTypeSchema = z.enum(["standard", "xl", "premium"]);

const distinctPlaces = <T extends { pickup: { lat: number; lng: number }; dropoff: { lat: number; lng: number } }>(
  value: T,
) => Math.abs(value.pickup.lat - value.dropoff.lat) + Math.abs(value.pickup.lng - value.dropoff.lng) > 0.0001;

export const tripSchema = z
  .object({
    pickup: placeSchema,
    dropoff: placeSchema,
    rideType: rideTypeSchema.default("standard"),
  })
  .refine(distinctPlaces, {
    message: "Pickup and drop-off must be different locations",
    path: ["dropoff"],
  });

export const estimateSchema = tripSchema;

export const requestRideSchema = tripSchema;

export const vehicleSchema = z.object({
  make: z.string().trim().min(2).max(40),
  model: z.string().trim().min(1).max(40),
  color: z.string().trim().min(2).max(30),
  plate: z.string().trim().min(3).max(12),
  year: z.number().int().min(1990).max(2030),
  seats: z.number().int().min(2).max(8),
});

export const driverProfileSchema = z.object({
  vehicle: vehicleSchema,
  vehicleType: rideTypeSchema.default("standard"),
  location: coordinateSchema,
});

export const statusSchema = z.object({
  online: z.boolean(),
});

export const ratingSchema = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default(""),
});

export const cancelSchema = z.object({
  reason: z.string().trim().max(160).default(""),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z
    .enum(["requested", "accepted", "in_progress", "completed", "cancelled"])
    .optional(),
  role: z.enum(["rider", "driver"]).default("rider"),
});

export const availableQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  rideType: rideTypeSchema.default("standard"),
});

export const idParamSchema = z.object({
  id: z.string().refine((value) => /^[a-fA-F0-9]{24}$/.test(value), "Invalid id"),
});
