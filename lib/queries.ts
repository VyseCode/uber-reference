import { Types } from "mongoose";
import { haversineKm, SEARCH_RADIUS_KM } from "@/lib/geo";
import type {
  DriverDTO,
  LocationPing,
  RatingDTO,
  ReceiptDTO,
  RideDTO,
} from "@/lib/types";
import { DriverProfile, type IDriverProfile } from "@/models/DriverProfile";
import { Rating, type IRating } from "@/models/Rating";
import { Receipt, type IReceipt } from "@/models/Receipt";
import { Ride } from "@/models/Ride";

type LeanUser = { _id: Types.ObjectId; name: string };
type LeanCoordinate = { lat: number; lng: number; at?: Date; updatedAt?: Date };

export type LeanRide = {
  _id: Types.ObjectId;
  rider: LeanUser;
  driver: LeanUser | null;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  rideType: "standard" | "xl" | "premium";
  distanceKm: number;
  priceEstimate: number;
  status: "requested" | "accepted" | "in_progress" | "completed" | "cancelled";
  etaMinutes: number | null;
  requestedAt: Date;
  matchedAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string;
  driverLocation: { lat: number; lng: number; at: Date } | null;
  locationHistory: Array<{ lat: number; lng: number; at: Date }>;
  active: boolean;
};

function idString(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

const iso = (value: Date | null): string | null =>
  value ? new Date(value).toISOString() : null;

function toPing(value: LeanCoordinate): LocationPing {
  return {
    lat: value.lat,
    lng: value.lng,
    at: (value.at ?? value.updatedAt ?? new Date(0)).toISOString(),
  };
}

export function toDriverDTO(
  profile: IDriverProfile,
  name: string,
  distanceKm: number | null = null,
): DriverDTO {
  return {
    id: profile._id.toString(),
    userId: idString(profile.user),
    name,
    vehicle: {
      make: profile.vehicle.make,
      model: profile.vehicle.model,
      color: profile.vehicle.color,
      plate: profile.vehicle.plate,
      year: profile.vehicle.year,
      seats: profile.vehicle.seats,
    },
    vehicleType: profile.vehicleType,
    rating: profile.rating,
    ratingCount: profile.ratingCount,
    online: profile.online,
    location: {
      lat: profile.location.lat,
      lng: profile.location.lng,
      updatedAt: profile.location.updatedAt.toISOString(),
    },
    completedRides: profile.completedRides,
    totalEarnings: profile.totalEarnings,
    distanceKm,
    activeRideId: profile.activeRide ? idString(profile.activeRide) : null,
  };
}

type LeanProfile = Omit<IDriverProfile, "_id"> & { _id: Types.ObjectId };

export async function serializeRides(
  rides: LeanRide[],
  viewerId: string,
): Promise<RideDTO[]> {
  if (rides.length === 0) return [];

  const rideIds = rides.map((ride) => ride._id);
  const driverUserIds = rides
    .filter((ride) => ride.driver)
    .map((ride) => idString(ride.driver as LeanUser));

  const [profiles, receipts, ratings] = await Promise.all([
    driverUserIds.length
      ? (DriverProfile.find({ user: { $in: driverUserIds } })
          .select("user vehicle vehicleType rating online location activeRide")
          .lean()) as unknown as Promise<LeanProfile[]>
      : Promise.resolve([] as LeanProfile[]),
    (Receipt.find({ ride: { $in: rideIds } }).lean()) as unknown as Promise<
      Array<Omit<IReceipt, "_id"> & { _id: Types.ObjectId }>
    >,
    (Rating.find({ ride: { $in: rideIds } })
      .populate("fromUser", "name")
      .lean()) as unknown as Promise<
      Array<Omit<IRating, "_id" | "fromUser"> & {
        _id: Types.ObjectId;
        fromUser: LeanUser;
      }>
    >,
  ]);

  const profileByUser = new Map<string, LeanProfile>();
  for (const profile of profiles) {
    profileByUser.set(idString(profile.user), profile);
  }
  const receiptByRide = new Map<string, IReceipt>();
  for (const receipt of receipts) {
    receiptByRide.set(idString(receipt.ride), receipt);
  }
  const ratingsByRide = new Map<string, typeof ratings>();
  for (const rating of ratings) {
    const key = idString(rating.ride);
    const list = ratingsByRide.get(key) ?? [];
    list.push(rating);
    ratingsByRide.set(key, list);
  }

  return rides.map<RideDTO>((ride) => {
    const driverId = ride.driver ? idString(ride.driver) : null;
    const profile = driverId ? profileByUser.get(driverId) : undefined;
    const receipt = receiptByRide.get(ride._id.toString());
    const rideRatings = ratingsByRide.get(ride._id.toString()) ?? [];
    const myRating = rideRatings.find(
      (rating) => idString(rating.fromUser) === viewerId,
    );

    const receiptDTO: ReceiptDTO | null = receipt
      ? {
          id: receipt._id.toString(),
          rideId: idString(receipt.ride),
          amount: receipt.amount,
          currency: receipt.currency,
          method: receipt.method,
          transactionId: receipt.transactionId,
          status: receipt.status,
          breakdown: {
            baseFare: receipt.breakdown.baseFare,
            distanceFare: receipt.breakdown.distanceFare,
            bookingFee: receipt.breakdown.bookingFee,
          },
          issuedAt: receipt.issuedAt.toISOString(),
        }
      : null;

    return {
      id: ride._id.toString(),
      riderId: idString(ride.rider),
      riderName: ride.rider.name,
      driverId,
      driverName: ride.driver?.name ?? null,
      driverRating: profile?.rating ?? null,
      driverVehicle: profile
        ? {
            make: profile.vehicle.make,
            model: profile.vehicle.model,
            color: profile.vehicle.color,
            plate: profile.vehicle.plate,
            year: profile.vehicle.year,
            seats: profile.vehicle.seats,
          }
        : null,
      pickup: ride.pickup,
      dropoff: ride.dropoff,
      rideType: ride.rideType,
      distanceKm: ride.distanceKm,
      priceEstimate: ride.priceEstimate,
      status: ride.status,
      etaMinutes: ride.etaMinutes,
      requestedAt: ride.requestedAt.toISOString(),
      matchedAt: iso(ride.matchedAt),
      startedAt: iso(ride.startedAt),
      completedAt: iso(ride.completedAt),
      cancelledAt: iso(ride.cancelledAt),
      cancelReason: ride.cancelReason,
      driverLocation: ride.driverLocation ? toPing(ride.driverLocation) : null,
      locationHistory: ride.locationHistory.map(toPing),
      receipt: receiptDTO,
      ratings: rideRatings.map<RatingDTO>((rating) => ({
        id: rating._id.toString(),
        rideId: idString(rating.ride),
        fromUserId: idString(rating.fromUser),
        fromName: rating.fromUser.name,
        toUserId: idString(rating.toUser),
        score: rating.score,
        comment: rating.comment,
        createdAt: rating.createdAt.toISOString(),
      })),
      myRating: myRating ? myRating.score : null,
    };
  });
}

export async function getRideDTO(
  rideId: string,
  viewerId: string,
): Promise<RideDTO | null> {
  const doc = await Ride.findById(rideId)
    .populate("rider", "name")
    .populate("driver", "name")
    .lean();
  if (!doc) return null;
  const [dto] = await serializeRides([doc as unknown as LeanRide], viewerId);
  return dto;
}

export async function findAvailableDrivers(
  location: { lat: number; lng: number },
  excludeUserId: string,
  rideType: "standard" | "xl" | "premium",
): Promise<Array<{ profile: LeanProfile; distanceKm: number }>> {
  const filter: Record<string, unknown> = {
    online: true,
    activeRide: null,
    "location.geo": {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [location.lng, location.lat],
        },
        $maxDistance: SEARCH_RADIUS_KM * 1000,
      },
    },
  };
  if (Types.ObjectId.isValid(excludeUserId)) {
    filter.user = { $ne: new Types.ObjectId(excludeUserId) };
  }

  const candidates = (await DriverProfile.find(filter)
    .limit(25)
    .lean()) as unknown as LeanProfile[];

  return candidates
    .map((profile) => ({
      profile,
      distanceKm: haversineKm(location, {
        lat: profile.location.lat,
        lng: profile.location.lng,
      }),
    }))
    .sort((a, b) => {
      const aMatch = a.profile.vehicleType === rideType ? 0 : 1;
      const bMatch = b.profile.vehicleType === rideType ? 0 : 1;
      return aMatch - bMatch || a.distanceKm - b.distanceKm;
    });
}
