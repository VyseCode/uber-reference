import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { getRideDTO } from "@/lib/queries";
import { paymentAdapter } from "@/lib/adapters/payment";
import { fareBreakdown } from "@/lib/geo";
import { requireDriverForRide } from "@/lib/workflow";
import { Ride } from "@/models/Ride";
import { DriverProfile } from "@/models/DriverProfile";
import { Receipt } from "@/models/Receipt";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/rides/[id]/complete">,
) {
  try {
    const session = await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    await connectDB();

    const { ride, profile } = await requireDriverForRide(
      session.userId,
      id,
      ["in_progress"],
    );
    assert(ride.driver, "This ride has no assigned driver", 409);

    let receipt = await Receipt.findOne({ ride: ride._id });
    if (!receipt) {
      const charge = await paymentAdapter.charge({
        rideId: id,
        amount: ride.priceEstimate,
        currency: "USD",
        method: "simulated_card",
      });
      const breakdown = fareBreakdown(ride.rideType, ride.distanceKm);
      try {
        receipt = await Receipt.create({
          ride: ride._id,
          rider: ride.rider,
          driver: ride.driver,
          amount: ride.priceEstimate,
          currency: charge.currency,
          method: charge.method,
          transactionId: charge.transactionId,
          status: charge.status,
          breakdown,
          issuedAt: new Date(charge.chargedAt),
        });
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === 11000
        ) {
          receipt = await Receipt.findOne({ ride: ride._id });
        } else {
          throw error;
        }
      }
    }
    assert(receipt, "Unable to issue receipt", 500);

    const completed = await Ride.findOneAndUpdate(
      { _id: ride._id, status: "in_progress" },
      { $set: { status: "completed", completedAt: new Date(), active: false } },
      { new: true },
    );
    assert(completed, "This trip has already been completed", 409);

    await DriverProfile.findOneAndUpdate(
      { _id: profile._id, activeRide: ride._id },
      {
        $set: { activeRide: null },
        $inc: { completedRides: 1, totalEarnings: ride.priceEstimate },
      },
    );

    const dto = await getRideDTO(id, session.userId);
    return ok({
      ride: dto,
      receipt: {
        id: receipt._id.toString(),
        transactionId: receipt.transactionId,
        amount: receipt.amount,
        status: receipt.status,
      },
      message: "Trip complete. A simulated payment receipt is ready.",
    });
  } catch (error) {
    return handleError(error);
  }
}
