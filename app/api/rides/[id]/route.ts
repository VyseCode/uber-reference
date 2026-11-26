import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { getRideDTO } from "@/lib/queries";
import { Ride } from "@/models/Ride";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/rides/[id]">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    await connectDB();

    const ride = await Ride.findById(id).select("rider driver").lean();
    assert(ride, "Ride not found", 404);
    const isParticipant =
      ride.rider.toString() === session.userId ||
      (ride.driver ? ride.driver.toString() === session.userId : false);
    assert(isParticipant, "You are not a participant in this ride", 403);

    const dto = await getRideDTO(id, session.userId);
    assert(dto, "Ride not found", 404);
    return ok({ ride: dto });
  } catch (error) {
    return handleError(error);
  }
}
