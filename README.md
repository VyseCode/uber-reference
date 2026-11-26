# Waypoint — ride hailing, done simply

A reference implementation inspired by **Uber**. Waypoint is a full-stack ride-hailing app with real auth, permissions, workflows and UI — with maps and payments replaced by clearly labelled local adapters.

Stack: Next.js 16.4.6 (App Router, Turbopack), React 19, Tailwind 4, TypeScript, MongoDB + Mongoose, bcryptjs, `jose` JWT in an HTTP-only cookie, and zod.

## Features

- **Riders:** request a ride with pickup/drop-off coordinates and ride type, see a server-computed fare, follow a driver on a static tracking map with ETA and location history, cancel before the trip starts, rate after completion, and keep receipts.
- **Drivers:** create a vehicle profile, go online/offline, publish coordinates, see open requests within range, accept with a one-active-ride guard, start, stream location updates, complete (issuing a simulated receipt), and rate the rider.
- **Shared:** paginated/filtered ride history for both roles, public driver profiles with ratings, guarded dashboard, deliberate empty/loading/error states, responsive layout, inline SVG icon set.
- **Security:** zod validation at every boundary, server-side authz on every mutation, participant checks on ride/receipt reads, password never serialized, atomic counters, bounded pagination.

## Setup

Requires Node 20.9+, npm, and a local MongoDB on `127.0.0.1:27017` (or a custom URI).

```bash
npm install
cp .env.example .env.local     # already created for local use
npm run seed                   # wipes and recreates ONLY the uber_ref database
npm run dev                    # http://localhost:3000
```

Environment (`.env.local`, git-ignored; `.env.example` is committed):

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/uber_ref` | Mongo connection |
| `JWT_SECRET` | local dev secret | HMAC key for session cookies |

The seed script refuses to run against any database other than `uber_ref` unless `ALLOW_SEED_DB=1` is set explicitly.

## Seed & demo accounts

`npm run seed` is idempotent: 7 users, 5 driver profiles, 6 rides covering `requested`, `accepted`, `in_progress`, `completed` and `cancelled`, 1 receipt and 2 ratings. All passwords are `password123`.

| Account | Role | Notes |
| --- | --- | --- |
| `maya@example.com` | rider | has completed, accepted and no-driver rides |
| `daniel@example.com` | driver | online, currently on an accepted ride |
| `priya@example.com` | driver | online, currently on an in-progress ride |
| `sofia@example.com` | driver | offline premium driver |
| `alex@example.com` | driver | also has a self-requested ride (self-accept guard test) |
| `noor@example.com` | rider | rider on the in-progress trip |
| `omar@example.com` | driver | online and idle |

## API

All ride/driver endpoints require the session cookie. `POST /api/auth/register` and `POST /api/auth/login` set it; `POST /api/auth/logout` clears it.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account (duplicate email → 409) |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Current user or `null` |
| GET | `/api/drivers/me` | Own driver profile (404 if none) |
| POST | `/api/drivers/profile` | Create/update vehicle profile (drivers only) |
| PATCH | `/api/drivers/status` | Set online status |
| PATCH | `/api/drivers/location` | Publish coordinates; refreshes active ride ETA |
| GET | `/api/drivers/available?lat=&lng=&rideType=` | Nearby online, idle drivers via `2dsphere` `$near` |
| GET | `/api/drivers/[id]` | Public driver profile |
| POST | `/api/rides/estimate` | Server-computed distance, fare and ETA |
| POST | `/api/rides` | Request a ride; auto-match nearest eligible driver or stay open |
| GET | `/api/rides?role=&status=&page=&limit=` | Paginated history (limit ≤ 50) |
| GET | `/api/rides/[id]` | Ride detail (participants only) |
| POST | `/api/rides/[id]/accept` | Driver accepts (one-active-ride + self-ride guards) |
| POST | `/api/rides/[id]/start` | Start trip (accepted → in_progress) |
| POST | `/api/rides/[id]/complete` | Complete trip; simulated payment + receipt |
| POST | `/api/rides/[id]/cancel` | Cancel (requested/accepted only) |
| PATCH | `/api/rides/[id]/location` | Driver ping; ETA recomputed, history bounded to 100 |
| POST | `/api/rides/[id]/rate` | Rate after completion (one per side) |
| GET | `/api/rides/[id]/receipt` | Receipt (participants only) |

## Pages

`/` · `/login` · `/register` · `/rides` · `/rides/request` · `/rides/[id]` · `/rides/history` · `/drivers` · `/drivers/[id]`

Protected pages live under the `app/(app)` route group and redirect anonymous visitors to `/login`.

## Simulation boundary

No real external services are contacted. The simulated parts are:

- **Maps / geo:** coordinates are entered manually; `lib/adapters/maps.ts` projects them onto a static SVG grid (`StaticMap`) and fabricates place labels. There are no map tiles, routing provider or GPS.
- **Payments:** `lib/adapters/payment.ts` returns a deterministic simulated `paid` result and receipt. No card data is collected or sent anywhere.
- **Driver location:** pings arrive through the API (or the driver hub form), not a WebSocket or device GPS; ETA is haversine distance at a fixed 22 km/h.

**Swap path:** both adapters are behind small interfaces (`MapAdapter`, `PaymentAdapter`) exported as `mapsAdapter` and `paymentAdapter`. Replace the exported instance with a real provider implementation (e.g. a maps SDK for `project`/`routePoints`/`describe`, or a payment SDK for `charge`). Call sites import only the interface, so no page or route needs to change. The adapters validate their own inputs with zod before use.

## Known limitations

- Static schematic map, not geographically accurate tiles.
- Fare uses a fixed server-side rate card; no surge pricing, taxes or currency conversion.
- Driver matching is nearest-eligible within 25 km, evaluated at request time; no background matching loop.
- Ratings update the driver average but are not anti-fraud checked.
- No real-time push: tracking updates on refresh / manual ping.
- Single-role accounts at registration (a driver can still request rides, which is how the self-ride guard is tested).

## Local deploy

```bash
npm run build && npm start -- -p 3232
```

Quality gates used for this build: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run seed`, then a full curl matrix covering auth, every list/mutation endpoint, all seven assignment edge cases and every page status.
