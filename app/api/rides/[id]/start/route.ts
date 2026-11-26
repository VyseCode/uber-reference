import { handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { estimateEtaMinutes, haversineKm } from "@/lib/geo";
import { getRideDTO } from "@/lib/queries";
import { requireDriverForRide } from "@/lib/workflow";
import { Ride } from "@/models/Ride";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/rides/[id]/start">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    await connectDB();

    const { ride, profile } = await requireDriverForRide(
      session.userId,
      id,
      ["accepted"],
    );

    const eta = estimateEtaMinutes(
      haversineKm(
        { lat: profile.location.lat, lng: profile.location.lng },
        { lat: ride.dropoff.lat, lng: ride.dropoff.lng },
      ),
    );
    await Ride.updateOne(
      { _id: ride._id, status: "accepted" },
      { $set: { status: "in_progress", startedAt: new Date(), etaMinutes: eta } },
    );

    const dto = await getRideDTO(id, session.userId);
    return ok({ ride: dto, message: "Trip started. Share progress with your rider." });
  } catch (error) {
    return handleError(error);
  }
}
