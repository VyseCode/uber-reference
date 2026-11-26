import { Suspense } from "react";
import { Types } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getRideDTO } from "@/lib/queries";
import { RideWorkspace } from "@/components/RideWorkspace";
import { PageSkeleton } from "@/components/PageSkeleton";
import { DriverProfile } from "@/models/DriverProfile";
import { Ride } from "@/models/Ride";

export default async function RidePage({ params }: PageProps<"/rides/[id]">) {
  const { id } = await params;
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const ride = await Ride.findById(id).select("rider driver").lean();
  if (!ride) notFound();
  const isParticipant =
    ride.rider.toString() === session.userId ||
    (ride.driver ? ride.driver.toString() === session.userId : false);
  if (!isParticipant) notFound();

  return (
    <Suspense fallback={<PageSkeleton />}>
      <RideContent id={id} viewerId={session.userId} />
    </Suspense>
  );
}

async function RideContent({ id, viewerId }: { id: string; viewerId: string }) {
  const [dto, profile] = await Promise.all([
    getRideDTO(id, viewerId),
    DriverProfile.exists({ user: viewerId }),
  ]);
  if (!dto) notFound();

  return (
    <RideWorkspace
      ride={dto}
      viewerId={viewerId}
      canDrive={Boolean(profile)}
    />
  );
}
