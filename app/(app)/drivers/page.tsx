import { Suspense } from "react";
import { Types } from "mongoose";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { haversineKm } from "@/lib/geo";
import { getRideDTO, serializeRides, toDriverDTO, type LeanRide } from "@/lib/queries";
import { DriverHub } from "@/components/DriverHub";
import { PageSkeleton } from "@/components/PageSkeleton";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";
import { Ride } from "@/models/Ride";

export default function DriversPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DriversContent />
    </Suspense>
  );
}

async function DriversContent() {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");
  await connectDB();

  const [user, profileDoc] = await Promise.all([
    User.findById(session.userId).select("name role").lean(),
    DriverProfile.findOne({ user: session.userId }).lean(),
  ]);
  if (!user) redirect("/login");

  const profile = profileDoc ? toDriverDTO(profileDoc, user.name) : null;

  const [openDocs, activeRide] = await Promise.all([
    Ride.find({ status: "requested", driver: null })
      .populate("rider", "name")
      .sort({ requestedAt: -1 })
      .limit(20)
      .lean(),
    profileDoc?.activeRide
      ? getRideDTO(profileDoc.activeRide.toString(), session.userId)
      : Promise.resolve(null),
  ]);

  const openRides = await serializeRides(
    openDocs as unknown as LeanRide[],
    session.userId,
  );

  return (
    <DriverHub
      initialProfile={profile}
      activeRide={activeRide}
      openRides={openRides.map((ride) => ({
        id: ride.id,
        riderName: ride.riderName,
        pickup: ride.pickup,
        dropoff: ride.dropoff,
        rideType: ride.rideType,
        priceEstimate: ride.priceEstimate,
        requestedAt: ride.requestedAt,
        distanceKm: profile
          ? Math.round(
              haversineKm(
                { lat: profile.location.lat, lng: profile.location.lng },
                { lat: ride.pickup.lat, lng: ride.pickup.lng },
              ) * 10,
            ) / 10
          : null,
      }))}
    />
  );
}
