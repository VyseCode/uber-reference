import { Schema, model, models, type Model, type Types } from "mongoose";
import type { RideStatus, RideType } from "@/lib/types";

export interface IRide {
  _id: Types.ObjectId;
  rider: Types.ObjectId;
  driver: Types.ObjectId | null;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  rideType: RideType;
  distanceKm: number;
  priceEstimate: number;
  status: RideStatus;
  etaMinutes: number | null;
  active: boolean;
  requestedAt: Date;
  matchedAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string;
  driverLocation: {
    lat: number;
    lng: number;
    at: Date;
  } | null;
  locationHistory: Array<{ lat: number; lng: number; at: Date }>;
  createdAt: Date;
  updatedAt: Date;
}

const placeSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    address: { type: String, required: true, trim: true, maxlength: 160 },
  },
  { _id: false },
);

const pingSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const rideSchema = new Schema<IRide>(
  {
    rider: { type: Schema.Types.ObjectId, ref: "User", required: true },
    driver: { type: Schema.Types.ObjectId, ref: "User", default: null },
    pickup: { type: placeSchema, required: true },
    dropoff: { type: placeSchema, required: true },
    rideType: {
      type: String,
      enum: ["standard", "xl", "premium"],
      required: true,
    },
    distanceKm: { type: Number, required: true, min: 0 },
    priceEstimate: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["requested", "accepted", "in_progress", "completed", "cancelled"],
      default: "requested",
    },
    etaMinutes: { type: Number, default: null, min: 0 },
    active: { type: Boolean, default: false },
    requestedAt: { type: Date, default: Date.now },
    matchedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: "" },
    driverLocation: { type: pingSchema, default: null },
    locationHistory: { type: [pingSchema], default: [] },
  },
  { timestamps: true },
);

rideSchema.index({ rider: 1, requestedAt: -1 });
rideSchema.index({ driver: 1, requestedAt: -1 });
rideSchema.index({ status: 1, requestedAt: -1 });
rideSchema.index(
  { driver: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);

export const Ride: Model<IRide> =
  (models.Ride as Model<IRide>) || model<IRide>("Ride", rideSchema);
