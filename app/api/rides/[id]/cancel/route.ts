import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { cancelSchema, idParamSchema } from "@/lib/schemas";
import { getRideDTO } from "@/lib/queries";
import { requireParticipantRide } from "@/lib/workflow";
import { Ride } from "@/models/Ride";
import { DriverProfile } from "@/models/DriverProfile";

export async function POST(
  request: Request,
  context: RouteContext<"/api/rides/[id]/cancel">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    const body = cancelSchema.parse(await readJson(request).catch(() => ({})));
    await connectDB();

    const ride = await requireParticipantRide(session.userId, id, [
      "requested",
      "accepted",
    ]);
    assert(
      ride.status !== "in_progress",
      "A trip that has started cannot be cancelled",
      409,
    );

    const updated = await Ride.findOneAndUpdate(
      { _id: ride._id, status: { $in: ["requested", "accepted"] } },
      {
        $set: {
          status: "cancelled",
          active: false,
          cancelledAt: new Date(),
          cancelReason: body.reason || "Cancelled by participant",
        },
      },
      { new: true },
    );
    assert(updated, "This ride cannot be cancelled", 409);

    if (ride.driver) {
      await DriverProfile.updateOne(
        { user: ride.driver, activeRide: ride._id },
        { $set: { activeRide: null } },
      );
    }

    const dto = await getRideDTO(id, session.userId);
    return ok({ ride: dto, message: "Ride cancelled." });
  } catch (error) {
    return handleError(error);
  }
}
