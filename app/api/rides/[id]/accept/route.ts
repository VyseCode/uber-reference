import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { estimateEtaMinutes, haversineKm } from "@/lib/geo";
import { getRideDTO } from "@/lib/queries";
import { Ride } from "@/models/Ride";
import { DriverProfile } from "@/models/DriverProfile";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/rides/[id]/accept">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    await connectDB();

    const profile = await DriverProfile.findOne({ user: session.userId });
    assert(profile, "You need a driver profile to accept rides", 403);
    assert(profile.online, "Go online before accepting rides", 409);
    assert(
      !profile.activeRide,
      "Finish your current ride before accepting another",
      409,
    );

    const ride = await Ride.findById(id);
    assert(ride, "Ride not found", 404);
    assert(ride.status === "requested", "This ride is no longer available", 409);
    assert(!ride.driver, "This ride already has a driver", 409);
    assert(
      ride.rider.toString() !== session.userId,
      "You cannot accept your own ride request",
      409,
    );

    const locked = await DriverProfile.findOneAndUpdate(
      { _id: profile._id, activeRide: null, online: true },
      { $set: { activeRide: ride._id } },
      { new: true },
    );
    assert(locked, "Another ride was just assigned to you", 409);

    const updated = await Ride.findOneAndUpdate(
      { _id: ride._id, status: "requested", driver: null },
      {
        $set: {
          driver: session.userId,
          status: "accepted",
          active: true,
          matchedAt: new Date(),
          etaMinutes: estimateEtaMinutes(
            haversineKm(
              { lat: ride.pickup.lat, lng: ride.pickup.lng },
              { lat: profile.location.lat, lng: profile.location.lng },
            ),
          ),
          driverLocation: {
            lat: profile.location.lat,
            lng: profile.location.lng,
            at: new Date(),
          },
        },
      },
      { new: true },
    );

    if (!updated) {
      await DriverProfile.updateOne(
        { _id: locked._id, activeRide: ride._id },
        { $set: { activeRide: null } },
      );
      throw new Error("Ride assignment conflict");
    }

    const dto = await getRideDTO(ride._id.toString(), session.userId);
    return ok({ ride: dto, message: "Ride accepted. Head to the pickup point." });
  } catch (error) {
    return handleError(error);
  }
}
