import { handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { coordinateSchema, idParamSchema } from "@/lib/schemas";
import { estimateEtaMinutes, haversineKm } from "@/lib/geo";
import { getRideDTO } from "@/lib/queries";
import { requireDriverForRide } from "@/lib/workflow";
import { Ride } from "@/models/Ride";
import { DriverProfile } from "@/models/DriverProfile";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/rides/[id]/location">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    const location = coordinateSchema.parse(await readJson(request));
    await connectDB();

    const { ride, profile } = await requireDriverForRide(
      session.userId,
      id,
      ["accepted", "in_progress"],
    );

    const destination =
      ride.status === "in_progress" ? ride.dropoff : ride.pickup;
    const now = new Date();
    const eta = estimateEtaMinutes(
      haversineKm(location, {
        lat: destination.lat,
        lng: destination.lng,
      }),
    );

    await Ride.updateOne(
      { _id: ride._id, status: ride.status },
      {
        $set: {
          driverLocation: { lat: location.lat, lng: location.lng, at: now },
          etaMinutes: eta,
        },
        $push: {
          locationHistory: {
            $each: [{ lat: location.lat, lng: location.lng, at: now }],
            $slice: -100,
          },
        },
      },
    );

    await DriverProfile.updateOne(
      { _id: profile._id },
      {
        $set: {
          "location.lat": location.lat,
          "location.lng": location.lng,
          "location.geo": {
            type: "Point",
            coordinates: [location.lng, location.lat],
          },
          "location.updatedAt": now,
        },
      },
    );

    const dto = await getRideDTO(id, session.userId);
    return ok({ ride: dto, etaMinutes: eta, message: "Location updated." });
  } catch (error) {
    return handleError(error);
  }
}
