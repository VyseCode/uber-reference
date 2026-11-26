import { handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { availableQuerySchema } from "@/lib/schemas";
import { findAvailableDrivers, toDriverDTO } from "@/lib/queries";
import { User } from "@/models/User";

export async function GET(request: Request) {
  try {
    await requireSession();
    const url = new URL(request.url);
    const query = availableQuerySchema.parse({
      lat: url.searchParams.get("lat") ?? undefined,
      lng: url.searchParams.get("lng") ?? undefined,
      rideType: url.searchParams.get("rideType") ?? "standard",
    });
    await connectDB();

    const matches = await findAvailableDrivers(query, "", query.rideType);
    const names = await User.find({
      _id: { $in: matches.map((match) => match.profile.user) },
    })
      .select("name")
      .lean();
    const nameById = new Map(
      names.map((nameDoc) => [nameDoc._id.toString(), nameDoc.name]),
    );

    const drivers = matches.map((match) =>
      toDriverDTO(
        match.profile,
        nameById.get(match.profile.user.toString()) ?? "Driver",
        Math.round(match.distanceKm * 100) / 100,
      ),
    );

    return ok({ drivers, count: drivers.length });
  } catch (error) {
    return handleError(error);
  }
}
