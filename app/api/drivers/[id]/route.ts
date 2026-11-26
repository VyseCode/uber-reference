import { Types } from "mongoose";
import { assert, handleError, ok } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { idParamSchema } from "@/lib/schemas";
import { toDriverDTO } from "@/lib/queries";
import { User } from "@/models/User";
import { DriverProfile } from "@/models/DriverProfile";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/drivers/[id]">,
) {
  try {
    await requireSession();
    const { id } = idParamSchema.parse(await context.params);
    assert(Types.ObjectId.isValid(id), "Invalid driver id", 400);
    await connectDB();

    const profile = await DriverProfile.findById(id).lean();
    assert(profile, "Driver not found", 404);
    const user = await User.findById(profile.user).select("name").lean();

    return ok({ driver: toDriverDTO(profile, user?.name ?? "Driver") });
  } catch (error) {
    return handleError(error);
  }
}
