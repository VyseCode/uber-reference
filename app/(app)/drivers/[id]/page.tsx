import { Suspense } from "react";
import { Types } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { toDriverDTO } from "@/lib/queries";
import { money, stamp } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";
import { PageSkeleton } from "@/components/PageSkeleton";
import { CarIcon, CheckIcon, StarIcon } from "@/components/Icons";
import { DriverProfile, type IDriverProfile } from "@/models/DriverProfile";
import { User } from "@/models/User";
import { Rating } from "@/models/Rating";

export default async function DriverProfilePage({
  params,
}: PageProps<"/drivers/[id]">) {
  const { id } = await params;
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const profileDoc = (await DriverProfile.findById(id).lean()) as unknown as
    | IDriverProfile
    | null;
  if (!profileDoc) notFound();

  return (
    <Suspense fallback={<PageSkeleton />}>
      <DriverProfileContent profileDoc={profileDoc} />
    </Suspense>
  );
}

async function DriverProfileContent({
  profileDoc,
}: {
  profileDoc: IDriverProfile;
}) {
  const [user, reviews] = await Promise.all([
    User.findById(profileDoc.user).select("name").lean(),
    Rating.find({ toUser: profileDoc.user })
      .populate("fromUser", "name")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);
  const driver = toDriverDTO(profileDoc, user?.name ?? "Driver");

  return (
    <div className="space-y-7">
      <section className="overflow-hidden rounded-[24px] border border-line bg-surface">
        <div className="bg-ink px-7 py-8 text-paper">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-paper/10 text-paper">
                <CarIcon size={30} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint">Driver profile</p>
                <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.04em]">{driver.name}</h1>
                <p className="mt-1 text-sm text-paper/60">
                  Driving since {stamp(profileDoc.createdAt.toISOString()).slice(0, 4)} · {driver.vehicleType} service
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl bg-paper/10 px-5 py-3 text-center">
                <p className="text-xl font-semibold">{driver.rating.toFixed(1)}</p>
                <p className="text-[11px] text-paper/60">Rating</p>
              </div>
              <div className="rounded-2xl bg-paper/10 px-5 py-3 text-center">
                <p className="text-xl font-semibold">{driver.completedRides}</p>
                <p className="text-[11px] text-paper/60">Trips</p>
              </div>
            </div>
          </div>
        </div>
        <div className="grid gap-6 px-7 py-7 md:grid-cols-2">
          <div>
            <h2 className="mb-4 text-sm font-semibold text-ink">Vehicle</h2>
            <dl className="space-y-2.5 text-sm">
              {[
                ["Make", driver.vehicle.make],
                ["Model", driver.vehicle.model],
                ["Color", driver.vehicle.color],
                ["Plate", driver.vehicle.plate],
                ["Year", String(driver.vehicle.year)],
                ["Seats", String(driver.vehicle.seats)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-line pb-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="mb-4 text-sm font-semibold text-ink">At a glance</h2>
            <div className="space-y-3">
              <p className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm text-ink">
                <span className={`h-2 w-2 rounded-full ${driver.online ? "bg-moss" : "bg-muted"}`} />
                {driver.online ? "Currently online" : "Currently offline"}
              </p>
              <p className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm text-ink">
                <StarIcon size={16} className="text-gold" />
                {driver.ratingCount} verified ratings
              </p>
              <p className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm text-ink">
                <CheckIcon size={16} className="text-moss" />
                {money(driver.totalEarnings ?? 0)} simulated earnings
              </p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink">Rider reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState
            icon={<StarIcon size={22} />}
            title="No reviews yet"
            body="Ratings from completed rides will appear here once passengers share feedback."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {reviews.map((review) => {
              const from = review.fromUser as { name?: string } | null;
              return (
                <article key={review._id.toString()} className="rounded-[18px] border border-line bg-surface p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">{from?.name ?? "Rider"}</p>
                    <span className="flex items-center gap-1 text-xs font-semibold text-accent">
                      <StarIcon size={13} /> {review.score}/5
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted">{review.comment || "No comment provided."}</p>
                  <p className="mt-3 text-[11px] text-muted">{stamp(review.createdAt.toISOString())}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
