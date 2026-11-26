import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema, ratingSchema } from "@/lib/schemas";
import { getRideDTO } from "@/lib/queries";
import { requireParticipantRide } from "@/lib/workflow";
import { Rating } from "@/models/Rating";
import { DriverProfile } from "@/models/DriverProfile";

export async function POST(
  request: Request,
  context: RouteContext<"/api/rides/[id]/rate">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    const body = ratingSchema.parse(await readJson(request));
    await connectDB();

    const ride = await requireParticipantRide(session.userId, id);
    assert(ride.status === "completed", "You can only rate a completed ride", 409);

    const isRider = ride.rider.toString() === session.userId;
    const isDriver = ride.driver?.toString() === session.userId;
    assert(isRider || isDriver, "You are not a participant in this ride", 403);

    const toUserId = isRider ? ride.driver?.toString() : ride.rider.toString();
    assert(toUserId, "This ride has no driver to rate", 409);
    assert(toUserId !== session.userId, "You cannot rate yourself", 409);

    const existing = await Rating.findOne({ ride: ride._id, fromUser: session.userId });
    assert(!existing, "You have already rated this ride", 409);

    const rating = await Rating.create({
      ride: ride._id,
      fromUser: session.userId,
      toUser: toUserId,
      score: body.score,
      comment: body.comment,
    });

    const driverProfile = await DriverProfile.findOne({ user: toUserId });
    if (driverProfile) {
      const stats = await Rating.aggregate<{ avg: number; count: number }>([
        { $match: { toUser: driverProfile.user } },
        { $group: { _id: null, avg: { $avg: "$score" }, count: { $sum: 1 } } },
      ]);
      const stat = stats[0];
      await DriverProfile.updateOne(
        { _id: driverProfile._id },
        {
          $set: {
            rating: stat ? Math.round(stat.avg * 10) / 10 : 0,
            ratingCount: stat?.count ?? 0,
          },
        },
      );
    }

    const dto = await getRideDTO(id, session.userId);
    return ok(
      {
        rating: {
          id: rating._id.toString(),
          score: rating.score,
          comment: rating.comment,
        },
        ride: dto,
        message: "Thanks for sharing your feedback.",
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
