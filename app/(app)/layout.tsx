import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { AppNav } from "@/components/AppNav";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) redirect("/login");

  await connectDB();
  const user = await User.findById(session.userId)
    .select("name email role")
    .lean();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <AppNav
        user={{
          name: user.name,
          email: user.email,
          role: user.role,
        }}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-9">
        {children}
      </main>
      <footer className="border-t border-line py-5 text-center text-xs text-muted">
        Waypoint · reference implementation · maps and payments simulated locally
      </footer>
    </div>
  );
}
