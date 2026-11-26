import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IReceipt {
  _id: Types.ObjectId;
  ride: Types.ObjectId;
  rider: Types.ObjectId;
  driver: Types.ObjectId;
  amount: number;
  currency: string;
  method: string;
  transactionId: string;
  status: string;
  breakdown: { baseFare: number; distanceFare: number; bookingFee: number };
  issuedAt: Date;
}

const receiptSchema = new Schema<IReceipt>(
  {
    ride: {
      type: Schema.Types.ObjectId,
      ref: "Ride",
      required: true,
      unique: true,
    },
    rider: { type: Schema.Types.ObjectId, ref: "User", required: true },
    driver: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    method: { type: String, default: "simulated_card" },
    transactionId: { type: String, required: true },
    status: { type: String, default: "paid" },
    breakdown: {
      baseFare: { type: Number, required: true },
      distanceFare: { type: Number, required: true },
      bookingFee: { type: Number, required: true },
    },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

receiptSchema.index({ rider: 1, issuedAt: -1 });
receiptSchema.index({ driver: 1, issuedAt: -1 });

export const Receipt: Model<IReceipt> =
  (models.Receipt as Model<IReceipt>) ||
  model<IReceipt>("Receipt", receiptSchema);
