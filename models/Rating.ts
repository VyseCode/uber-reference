import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IRating {
  _id: Types.ObjectId;
  ride: Types.ObjectId;
  fromUser: Types.ObjectId;
  toUser: Types.ObjectId;
  score: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const ratingSchema = new Schema<IRating>(
  {
    ride: { type: Schema.Types.ObjectId, ref: "Ride", required: true },
    fromUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    toUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    score: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);

ratingSchema.index({ ride: 1, fromUser: 1 }, { unique: true });
ratingSchema.index({ toUser: 1, createdAt: -1 });

export const Rating: Model<IRating> =
  (models.Rating as Model<IRating>) || model<IRating>("Rating", ratingSchema);
