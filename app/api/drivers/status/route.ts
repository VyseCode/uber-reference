import { assert, handleError, ok, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { statusSchema } from "@/lib/schemas";
import { toDriverDTO } from "@/lib/queries";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";

export async function PATCH(request: Request) {
  try {
    const session = await requireSession();
    const body = statusSchema.parse(await readJson(request));
    await connectDB();

    const profile = await DriverProfile.findOneAndUpdate(
      { user: session.userId },
      { $set: { online: body.online } },
      { new: true, runValidators: true },
    );
    assert(profile, "No driver profile found for this account", 404);
    const user = await User.findById(session.userId).select("name").lean();

    return ok({ driver: toDriverDTO(profile, user?.name ?? "Driver") });
  } catch (error) {
    return handleError(error);
  }
}
