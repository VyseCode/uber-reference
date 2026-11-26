import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { estimateSchema } from "@/lib/schemas";
import { estimateEtaMinutes, estimateFare, haversineKm } from "@/lib/geo";

export async function POST(request: Request) {
  try {
    await requireSession();
    const body = estimateSchema.parse(await readJson(request));
    const distanceKm = Math.round(haversineKm(body.pickup, body.dropoff) * 100) / 100;
    assert(distanceKm >= 0.05, "Pickup and drop-off are too close together", 400);

    return ok({
      estimate: {
        rideType: body.rideType,
        distanceKm,
        fare: estimateFare(body.rideType, distanceKm),
        etaMinutes: estimateEtaMinutes(distanceKm),
        currency: "USD",
        note: "Computed on the server. Client-supplied prices are ignored.",
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
