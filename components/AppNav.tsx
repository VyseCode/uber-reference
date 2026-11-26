"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/Brand";
import { CarIcon, HistoryIcon, LogoutIcon, PlusIcon, RouteIcon, UserIcon } from "@/components/Icons";

const links = [
  { href: "/rides", label: "Dashboard", icon: RouteIcon },
  { href: "/rides/request", label: "Request ride", icon: PlusIcon },
  { href: "/rides/history", label: "History", icon: HistoryIcon },
  { href: "/drivers", label: "Driver hub", icon: CarIcon },
];

export function AppNav({
  user,
}: {
  user: { name: string; email: string; role: string };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Brand href="/rides" />
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted sm:flex">
            <UserIcon size={14} />
            {user.name}
            <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-moss">
              {user.role}
            </span>
          </span>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Sign out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-muted transition hover:border-accent hover:text-accent disabled:opacity-60"
          >
            <LogoutIcon size={15} />
            <span className="hidden sm:inline">{loggingOut ? "Signing out" : "Sign out"}</span>
          </button>
        </div>
      </div>
      <nav className="mx-auto w-full max-w-6xl px-2 sm:px-6" aria-label="Main navigation">
        <ul className="flex gap-1 overflow-x-auto">
          {links.map((link) => {
            const active =
              link.href === "/rides"
                ? pathname === "/rides"
                : pathname.startsWith(link.href);
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "border-accent text-ink"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  <link.icon size={16} />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
