import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { serializeRides, type LeanRide } from "@/lib/queries";
import { Ride } from "@/models/Ride";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/rides/[id]/receipt">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    await connectDB();

    const ride = await Ride.findById(id)
      .select("rider driver status")
      .lean();
    assert(ride, "Ride not found", 404);
    const isParticipant =
      ride.rider.toString() === session.userId ||
      (ride.driver ? ride.driver.toString() === session.userId : false);
    assert(isParticipant, "You are not a participant in this ride", 403);

    const [doc] = await Promise.all([
      Ride.findById(id).populate("rider", "name").populate("driver", "name").lean(),
    ]);
    const [dto] = await serializeRides([doc as unknown as LeanRide], session.userId);
    assert(dto.receipt, "No receipt has been issued for this ride", 404);
    return ok({ receipt: dto.receipt });
  } catch (error) {
    return handleError(error);
  }
}
