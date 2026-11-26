import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { listQuerySchema, requestRideSchema } from "@/lib/schemas";
import { estimateEtaMinutes, estimateFare, haversineKm } from "@/lib/geo";
import {
  findAvailableDrivers,
  getRideDTO,
  serializeRides,
  toDriverDTO,
  type LeanRide,
} from "@/lib/queries";
import type { PageInfo, RideListResult } from "@/lib/types";
import { Ride } from "@/models/Ride";
import { DriverProfile } from "@/models/DriverProfile";
import { User } from "@/models/User";

export async function GET(request: Request) {
  try {
    const session = await requireSession();
    const url = new URL(request.url);
    const query = listQuerySchema.parse({
      page: url.searchParams.get("page") ?? 1,
      limit: url.searchParams.get("limit") ?? 10,
      status: url.searchParams.get("status") ?? undefined,
      role: url.searchParams.get("role") ?? "rider",
    });
    await connectDB();

    const filter: Record<string, unknown> =
      query.role === "driver"
        ? { driver: session.userId }
        : { rider: session.userId };
    if (query.status) filter.status = query.status;

    const [docs, total] = await Promise.all([
      Ride.find(filter)
        .populate("rider", "name")
        .populate("driver", "name")
        .sort({ requestedAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      Ride.countDocuments(filter),
    ]);

    const rides = await serializeRides(docs as unknown as LeanRide[], session.userId);
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    const pageInfo: PageInfo = {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasMore: query.page < totalPages,
    };

    const result: RideListResult = { rides, page: pageInfo };
    return ok(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = requestRideSchema.parse(await readJson(request));
    await connectDB();

    const distanceKm = Math.round(haversineKm(body.pickup, body.dropoff) * 100) / 100;
    assert(distanceKm >= 0.05, "Pickup and drop-off are too close together", 400);

    const priceEstimate = estimateFare(body.rideType, distanceKm);
    const ride = await Ride.create({
      rider: session.userId,
      pickup: body.pickup,
      dropoff: body.dropoff,
      rideType: body.rideType,
      distanceKm,
      priceEstimate,
      status: "requested",
      etaMinutes: estimateEtaMinutes(distanceKm),
      active: false,
      requestedAt: new Date(),
    });

    const candidates = await findAvailableDrivers(
      body.pickup,
      session.userId,
      body.rideType,
    );

    let matchedProfile = null;
    for (const candidate of candidates) {
      const locked = await DriverProfile.findOneAndUpdate(
        { _id: candidate.profile._id, activeRide: null, online: true },
        { $set: { activeRide: ride._id } },
        { new: true },
      );
      if (!locked) continue;

      const accepted = await Ride.findOneAndUpdate(
        { _id: ride._id, status: "requested", driver: null },
        {
          $set: {
            driver: locked.user,
            status: "accepted",
            active: true,
            matchedAt: new Date(),
            etaMinutes: estimateEtaMinutes(
              haversineKm(body.pickup, {
                lat: locked.location.lat,
                lng: locked.location.lng,
              }),
            ),
            driverLocation: {
              lat: locked.location.lat,
              lng: locked.location.lng,
              at: new Date(),
            },
          },
        },
        { new: true },
      );

      if (accepted) {
        matchedProfile = locked;
        break;
      }

      await DriverProfile.updateOne(
        { _id: locked._id, activeRide: ride._id },
        { $set: { activeRide: null } },
      );
    }

    let matchedDriver = null;
    if (matchedProfile) {
      const user = await User.findById(matchedProfile.user).select("name").lean();
      matchedDriver = toDriverDTO(matchedProfile, user?.name ?? "Driver");
    }

    const dto = await getRideDTO(ride._id.toString(), session.userId);
    return ok(
      {
        ride: dto,
        matched: Boolean(matchedProfile),
        matchedDriver,
        message: matchedProfile
          ? "A nearby driver accepted your request."
          : "No driver is available nearby right now. Your request stays open.",
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
