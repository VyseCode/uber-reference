import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { driverProfileSchema } from "@/lib/schemas";
import { toDriverDTO } from "@/lib/queries";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = driverProfileSchema.parse(await readJson(request));
    await connectDB();

    const user = await User.findById(session.userId).select("name role").lean();
    assert(user, "Account not found", 404);
    assert(user.role === "driver", "Only driver accounts can create a driver profile", 403);

    const payload = {
      vehicle: {
        ...body.vehicle,
        plate: body.vehicle.plate.toUpperCase(),
      },
      vehicleType: body.vehicleType,
    };

    const existing = await DriverProfile.findOne({ user: session.userId });
    const profile = existing
      ? await DriverProfile.findOneAndUpdate(
          { user: session.userId },
          { $set: payload },
          { new: true, runValidators: true },
        )
      : await DriverProfile.create({
          user: session.userId,
          ...payload,
          location: {
            lat: body.location.lat,
            lng: body.location.lng,
            geo: {
              type: "Point",
              coordinates: [body.location.lng, body.location.lat],
            },
            updatedAt: new Date(),
          },
        });

    assert(profile, "Unable to save driver profile", 500);
    return ok({ driver: toDriverDTO(profile, user.name) }, existing ? 200 : 201);
  } catch (error) {
    return handleError(error);
  }
}
