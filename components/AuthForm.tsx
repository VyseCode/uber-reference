"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/Brand";
import { ArrowIcon, CheckIcon, RouteIcon } from "@/components/Icons";

type AuthFormProps = { mode: "login" | "register" };

const inputClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss focus:ring-2 focus:ring-moss/15";

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<"rider" | "driver">("rider");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
            role,
          }
        : {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      router.push("/rides");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_24px_70px_-40px_rgba(20,37,31,0.45)] lg:grid-cols-[1.05fr_1fr]">
        <section className="relative hidden overflow-hidden bg-ink px-12 py-14 text-paper lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-paper/10" />
          <div className="absolute -bottom-28 -left-16 h-80 w-80 rounded-full border border-paper/5" />
          <div className="relative">
            <Brand href="/" />
          </div>
          <div className="relative max-w-sm">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-paper/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-mint">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
              Reference ride-hailing app
            </p>
            <h2 className="text-[40px] font-semibold leading-[1.06] tracking-[-0.045em]">
              Move through your city, not around it.
            </h2>
            <p className="mt-5 text-sm leading-7 text-paper/60">
              Request a ride, follow your driver on the live map, and settle up
              with a receipt the moment you arrive.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-paper/75">
              {["Fare estimated before you book", "Live driver tracking and ETA", "Ratings and receipts in one place"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-moss/40 text-mint">
                      <CheckIcon size={12} />
                    </span>
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className="relative flex items-center gap-3 text-xs text-paper/40">
            <RouteIcon size={16} />
            <span>Waypoint · local simulation build</span>
          </div>
        </section>

        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:py-14">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <Brand href="/" />
              <span className="text-xs text-muted">Waypoint</span>
            </div>
            <h1 className="text-[28px] font-semibold tracking-[-0.035em] text-ink">
              {isRegister ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isRegister
                ? "Set up a rider or driver profile in under a minute."
                : "Sign in to request or drive your next ride."}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              {isRegister && (
                <>
                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                      Full name
                    </label>
                    <input id="name" name="name" required minLength={2} autoComplete="name" placeholder="Jordan Lee" className={inputClass} />
                  </div>
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                      I&apos;m joining as
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["rider", "driver"] as const).map((option) => (
                        <button
                          type="button"
                          key={option}
                          onClick={() => setRole(option)}
                          aria-pressed={role === option}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition ${
                            role === option
                              ? "border-ink bg-ink text-paper"
                              : "border-line bg-white text-muted hover:border-moss"
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  Email address
                </label>
                <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputClass} />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={isRegister ? 8 : 1}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder={isRegister ? "At least 8 characters" : "Your password"}
                  className={inputClass}
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-accent/10 px-3.5 py-2.5 text-sm text-accent-dark">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
              >
                {loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
                {!loading && <ArrowIcon size={16} />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              {isRegister ? "Already have an account? " : "New to Waypoint? "}
              <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-moss hover:underline">
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>

            {!isRegister && (
              <div className="mt-6 rounded-xl border border-line bg-paper px-4 py-3 text-center text-xs leading-5 text-muted">
                Demo rider <strong className="text-ink">maya@example.com</strong> · demo driver{" "}
                <strong className="text-ink">daniel@example.com</strong> · password{" "}
                <strong className="text-ink">password123</strong>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
