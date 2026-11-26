import { Schema, model, models, type Model, type Types } from "mongoose";
import type { RideType, Vehicle } from "@/lib/types";

export interface IDriverProfile {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  vehicle: Vehicle;
  vehicleType: RideType;
  rating: number;
  ratingCount: number;
  online: boolean;
  location: {
    lat: number;
    lng: number;
    geo: { type: "Point"; coordinates: [number, number] };
    updatedAt: Date;
  };
  activeRide: Types.ObjectId | null;
  completedRides: number;
  totalEarnings: number;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<Vehicle>(
  {
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    plate: { type: String, required: true, trim: true, uppercase: true },
    year: { type: Number, required: true, min: 1990, max: 2030 },
    seats: { type: Number, required: true, min: 2, max: 8 },
  },
  { _id: false },
);

const driverProfileSchema = new Schema<IDriverProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    vehicle: { type: vehicleSchema, required: true },
    vehicleType: {
      type: String,
      enum: ["standard", "xl", "premium"],
      default: "standard",
      index: true,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    online: { type: Boolean, default: false, index: true },
    location: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
      geo: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: [0, 0] },
      },
      updatedAt: { type: Date, default: Date.now },
    },
    activeRide: { type: Schema.Types.ObjectId, ref: "Ride", default: null },
    completedRides: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

driverProfileSchema.index({ "location.geo": "2dsphere" });
driverProfileSchema.index({ online: 1, vehicleType: 1 });

export const DriverProfile: Model<IDriverProfile> =
  (models.DriverProfile as Model<IDriverProfile>) ||
  model<IDriverProfile>("DriverProfile", driverProfileSchema);
