import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { coordinateSchema } from "@/lib/schemas";
import { estimateEtaMinutes, haversineKm } from "@/lib/geo";
import { toDriverDTO } from "@/lib/queries";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";
import { Ride } from "@/models/Ride";

export async function PATCH(request: Request) {
  try {
    const session = await requireSession();
    const location = coordinateSchema.parse(await readJson(request));
    await connectDB();

    const profile = await DriverProfile.findOne({ user: session.userId });
    assert(profile, "No driver profile found for this account", 404);

    const now = new Date();
    profile.location = {
      lat: location.lat,
      lng: location.lng,
      geo: { type: "Point", coordinates: [location.lng, location.lat] },
      updatedAt: now,
    };
    await profile.save();

    if (profile.activeRide) {
      const ride = await Ride.findOne({
        _id: profile.activeRide,
        driver: session.userId,
        status: "in_progress",
      });
      if (ride) {
        const remainingKm = haversineKm(location, {
          lat: ride.dropoff.lat,
          lng: ride.dropoff.lng,
        });
        ride.etaMinutes = estimateEtaMinutes(remainingKm);
        ride.driverLocation = { lat: location.lat, lng: location.lng, at: now };
        await ride.updateOne({
          $set: {
            etaMinutes: ride.etaMinutes,
            driverLocation: ride.driverLocation,
          },
          $push: {
            locationHistory: {
              $each: [{ lat: location.lat, lng: location.lng, at: now }],
              $slice: -100,
            },
          },
        });
      }
    }

    const user = await User.findById(session.userId).select("name").lean();
    return ok({ driver: toDriverDTO(profile, user?.name ?? "Driver") });
  } catch (error) {
    return handleError(error);
  }
}
