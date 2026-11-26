import { toDriverDTO } from "@/lib/queries";
import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";

export async function GET() {
  try {
    const session = await requireSession();
    await connectDB();

    const profile = await DriverProfile.findOne({ user: session.userId }).lean();
    assert(profile, "No driver profile found for this account", 404);
    const user = await User.findById(session.userId).select("name").lean();

    return ok({ driver: toDriverDTO(profile, user?.name ?? "Driver") });
  } catch (error) {
    return handleError(error);
  }
}
