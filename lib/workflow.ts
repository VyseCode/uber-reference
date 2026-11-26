import { assert } from "@/lib/api";
import type { RideStatus } from "@/lib/types";
import { DriverProfile, type IDriverProfile } from "@/models/DriverProfile";
import { Ride, type IRide } from "@/models/Ride";

export async function requireDriverForRide(
  userId: string,
  rideId: string,
  allowedStatuses: RideStatus[],
): Promise<{ ride: IRide; profile: IDriverProfile }> {
  const profile = await DriverProfile.findOne({ user: userId });
  assert(profile, "You need a driver profile for this action", 403);

  const ride = await Ride.findById(rideId);
  assert(ride, "Ride not found", 404);
  assert(
    ride.driver?.toString() === userId,
    "This ride is not assigned to you",
    403,
  );
  assert(
    allowedStatuses.includes(ride.status),
    `This ride cannot be changed while it is ${ride.status}`,
    409,
  );

  return { ride, profile };
}

export async function requireParticipantRide(
  userId: string,
  rideId: string,
  allowedStatuses?: RideStatus[],
): Promise<IRide> {
  const ride = await Ride.findById(rideId);
  assert(ride, "Ride not found", 404);
  const isParticipant =
    ride.rider.toString() === userId ||
    (ride.driver ? ride.driver.toString() === userId : false);
  assert(isParticipant, "You are not a participant in this ride", 403);
  if (allowedStatuses) {
    assert(
      allowedStatuses.includes(ride.status),
      `This ride cannot be changed while it is ${ride.status}`,
      409,
    );
  }
  return ride;
}
