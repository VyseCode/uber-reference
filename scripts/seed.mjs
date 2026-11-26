import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/uber_ref";
const dbName = new URL(URI.replace(/^mongodb:\/\//, "mongodb+srv-dummy://")).pathname
  .replace(/^\//, "")
  .split("/")[0] || "uber_ref";

if (dbName !== "uber_ref" && process.env.ALLOW_SEED_DB !== "1") {
  throw new Error(
    `Refusing to seed database "${dbName}". Seed only wipes the uber_ref database.`,
  );
}

const point = (lat, lng) => ({
  lat,
  lng,
  geo: { type: "Point", coordinates: [lng, lat] },
});

const userSchema = new mongoose.Schema(
  { name: String, email: { type: String, unique: true, lowercase: true }, password: String, role: String },
  { timestamps: true },
);

const driverSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true },
    vehicle: {
      make: String,
      model: String,
      color: String,
      plate: String,
      year: Number,
      seats: Number,
    },
    vehicleType: String,
    rating: Number,
    ratingCount: Number,
    online: Boolean,
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      geo: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: [0, 0] },
      },
      updatedAt: { type: Date, default: Date.now },
    },
    activeRide: { type: mongoose.Schema.Types.ObjectId, default: null },
    completedRides: Number,
    totalEarnings: Number,
  },
  { timestamps: true },
);
driverSchema.index({ "location.geo": "2dsphere" });

const placeSchema = new mongoose.Schema(
  { lat: Number, lng: Number, address: String },
  { _id: false },
);
const pingSchema = new mongoose.Schema(
  { lat: Number, lng: Number, at: Date },
  { _id: false },
);
const rideSchema = new mongoose.Schema(
  {
    rider: mongoose.Schema.Types.ObjectId,
    driver: { type: mongoose.Schema.Types.ObjectId, default: null },
    pickup: placeSchema,
    dropoff: placeSchema,
    rideType: String,
    distanceKm: Number,
    priceEstimate: Number,
    status: String,
    etaMinutes: { type: Number, default: null },
    active: { type: Boolean, default: false },
    requestedAt: Date,
    matchedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: "" },
    driverLocation: { type: pingSchema, default: null },
    locationHistory: [pingSchema],
  },
  { timestamps: true },
);
rideSchema.index({ rider: 1, requestedAt: -1 });
rideSchema.index({ driver: 1, requestedAt: -1 });
rideSchema.index({ status: 1, requestedAt: -1 });
rideSchema.index({ driver: 1 }, { unique: true, partialFilterExpression: { active: true } });

const ratingSchema = new mongoose.Schema(
  { ride: mongoose.Schema.Types.ObjectId, fromUser: mongoose.Schema.Types.ObjectId, toUser: mongoose.Schema.Types.ObjectId, score: Number, comment: String },
  { timestamps: true },
);
ratingSchema.index({ ride: 1, fromUser: 1 }, { unique: true });

const receiptSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, unique: true },
    rider: mongoose.Schema.Types.ObjectId,
    driver: mongoose.Schema.Types.ObjectId,
    amount: Number,
    currency: String,
    method: String,
    transactionId: String,
    status: String,
    breakdown: { baseFare: Number, distanceFare: Number, bookingFee: Number },
    issuedAt: Date,
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
const DriverProfile = mongoose.model("DriverProfile", driverSchema);
const Ride = mongoose.model("Ride", rideSchema);
const Rating = mongoose.model("Rating", ratingSchema);
const Receipt = mongoose.model("Receipt", receiptSchema);

const RATES = {
  standard: { base: 2.5, perKm: 1.35, minimum: 4.5 },
  xl: { base: 4.0, perKm: 2.15, minimum: 7.0 },
  premium: { base: 6.0, perKm: 3.1, minimum: 10.0 },
};
function haversine(a, b) {
  const r = (v) => (v * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
function fare(type, km) {
  const rate = RATES[type];
  return Math.round((Math.max(rate.base + rate.perKm * km, rate.minimum) + 0.85) * 100) / 100;
}
function eta(km) {
  return Math.max(2, Math.min(90, Math.ceil((km / 22) * 60) + 2));
}
const minutesAgo = (n) => new Date(Date.now() - n * 60 * 1000);

const people = [
  { key: "maya", name: "Maya Chen", email: "maya@example.com", role: "rider" },
  { key: "daniel", name: "Daniel Okafor", email: "daniel@example.com", role: "driver" },
  { key: "priya", name: "Priya Nair", email: "priya@example.com", role: "driver" },
  { key: "sofia", name: "Sofia Reyes", email: "sofia@example.com", role: "driver" },
  { key: "alex", name: "Alex Rivera", email: "alex@example.com", role: "driver" },
  { key: "noor", name: "Noor Haddad", email: "noor@example.com", role: "rider" },
  { key: "omar", name: "Omar Haddad", email: "omar@example.com", role: "driver" },
];

const drivers = {
  daniel: {
    vehicle: { make: "Toyota", model: "Prius", color: "Silver", plate: "WPX-4821", year: 2021, seats: 4 },
    vehicleType: "standard",
    rating: 4.9,
    ratingCount: 128,
    online: true,
    location: point(37.7749, -122.4194),
    completedRides: 128,
    totalEarnings: 2140.5,
  },
  priya: {
    vehicle: { make: "Honda", model: "CR-V", color: "Midnight Blue", plate: "WPX-7314", year: 2022, seats: 5 },
    vehicleType: "xl",
    rating: 4.8,
    ratingCount: 94,
    online: true,
    location: point(37.7879, -122.4074),
    completedRides: 94,
    totalEarnings: 1810.25,
  },
  sofia: {
    vehicle: { make: "Tesla", model: "Model 3", color: "Pearl White", plate: "WPX-2250", year: 2023, seats: 4 },
    vehicleType: "premium",
    rating: 5.0,
    ratingCount: 61,
    online: false,
    location: point(37.7694, -122.4862),
    completedRides: 61,
    totalEarnings: 1492.75,
  },
  alex: {
    vehicle: { make: "Hyundai", model: "Elantra", color: "Graphite", plate: "WPX-9086", year: 2020, seats: 4 },
    vehicleType: "standard",
    rating: 4.7,
    ratingCount: 43,
    online: true,
    location: point(37.7833, -122.4167),
    completedRides: 43,
    totalEarnings: 806.4,
  },
  omar: {
    vehicle: { make: "Kia", model: "Telluride", color: "Forest Green", plate: "WPX-6640", year: 2023, seats: 7 },
    vehicleType: "xl",
    rating: 4.9,
    ratingCount: 77,
    online: true,
    location: point(37.7793, -122.4212),
    completedRides: 77,
    totalEarnings: 1523.9,
  },
};

function makeRide({ rider, driver, pickup, dropoff, rideType, status, requested, active, matched, started, completed, cancelled, cancelReason, driverLocation, history }) {
  const distanceKm = Math.round(haversine(pickup, dropoff) * 100) / 100;
  return {
    rider,
    driver,
    pickup: { ...pickup, address: pickup.address },
    dropoff: { ...dropoff, address: dropoff.address },
    rideType,
    distanceKm,
    priceEstimate: fare(rideType, distanceKm),
    status,
    etaMinutes: eta(distanceKm),
    active,
    requestedAt: minutesAgo(requested),
    matchedAt: matched === undefined ? null : minutesAgo(matched),
    startedAt: started === undefined ? null : minutesAgo(started),
    completedAt: completed === undefined ? null : minutesAgo(completed),
    cancelledAt: cancelled === undefined ? null : minutesAgo(cancelled),
    cancelReason: cancelReason ?? "",
    driverLocation: driverLocation ? { ...driverLocation, at: minutesAgo(2) } : null,
    locationHistory: (history ?? []).map((p, i) => ({ ...p, at: minutesAgo(12 - i * 5) })),
  };
}

async function main() {
  await mongoose.connect(URI);
  await Promise.all([
    User.createIndexes(),
    DriverProfile.createIndexes(),
    Ride.createIndexes(),
    Rating.createIndexes(),
    Receipt.createIndexes(),
  ]);
  await Promise.all([
    Ride.deleteMany({}),
    Rating.deleteMany({}),
    Receipt.deleteMany({}),
    DriverProfile.deleteMany({}),
    User.deleteMany({}),
  ]);

  const password = await bcrypt.hash("password123", 12);
  const created = await User.create(
    people.map((p) => ({ name: p.name, email: p.email, role: p.role, password })),
  );
  const byKey = Object.fromEntries(
    created.map((u, i) => [people[i].key, u]),
  );

  await DriverProfile.create(
    Object.entries(drivers).map(([key, profile]) => ({
      ...profile,
      user: byKey[key]._id,
      ratingCount: profile.ratingCount,
    })),
  );

  const unionSq = { lat: 37.7749, lng: -122.4194, address: "Union Square, San Francisco" };
  const wharf = { lat: 37.8024, lng: -122.4058, address: "Fisherman's Wharf, San Francisco" };
  const nobHill = { lat: 37.7879, lng: -122.4074, address: "Nob Hill, San Francisco" };
  const mission = { lat: 37.7621, lng: -122.4344, address: "Mission District, San Francisco" };
  const soma = { lat: 37.7833, lng: -122.4167, address: "SoMa, San Francisco" };
  const ferry = { lat: 37.7955, lng: -122.3937, address: "Ferry Building, San Francisco" };
  const farEast = { lat: 37.42, lng: -122.08, address: "East Bay, California" };
  const farEast2 = { lat: 37.43, lng: -122.09, address: "Danville, California" };

  const rides = await Ride.create([
    makeRide({
      rider: byKey.maya._id, driver: byKey.daniel._id, pickup: unionSq, dropoff: wharf,
      rideType: "standard", status: "completed", requested: 180, active: false,
      matched: 178, started: 176, completed: 154,
    }),
    makeRide({
      rider: byKey.noor._id, driver: byKey.priya._id, pickup: nobHill, dropoff: mission,
      rideType: "xl", status: "in_progress", requested: 42, active: true,
      matched: 40, started: 32,
      driverLocation: { lat: 37.7795, lng: -122.4182 },
      history: [
        { lat: 37.7879, lng: -122.4074 },
        { lat: 37.7841, lng: -122.4128 },
        { lat: 37.7795, lng: -122.4182 },
      ],
    }),
    makeRide({
      rider: byKey.maya._id, driver: byKey.daniel._id, pickup: soma, dropoff: ferry,
      rideType: "premium", status: "accepted", requested: 12, active: true,
      matched: 10, driverLocation: { lat: 37.7791, lng: -122.4191 },
      history: [{ lat: 37.7749, lng: -122.4194 }, { lat: 37.7791, lng: -122.4191 }],
    }),
    makeRide({
      rider: byKey.maya._id, driver: null, pickup: farEast, dropoff: farEast2,
      rideType: "standard", status: "requested", requested: 6, active: false,
    }),
    makeRide({
      rider: byKey.alex._id, driver: null, pickup: soma, dropoff: nobHill,
      rideType: "standard", status: "cancelled", requested: 90, active: false,
      cancelled: 86, cancelReason: "Changed plans",
    }),
    makeRide({
      rider: byKey.alex._id, driver: null, pickup: soma, dropoff: { lat: 37.786, lng: -122.41, address: "Financial District, San Francisco" },
      rideType: "standard", status: "requested", requested: 3, active: false,
    }),
  ]);

  await DriverProfile.updateOne(
    { user: byKey.daniel._id },
    { $set: { activeRide: rides[2]._id } },
  );
  await DriverProfile.updateOne(
    { user: byKey.priya._id },
    { $set: { activeRide: rides[1]._id } },
  );

  await Receipt.create({
    ride: rides[0]._id,
    rider: byKey.maya._id,
    driver: byKey.daniel._id,
    amount: rides[0].priceEstimate,
    currency: "USD",
    method: "simulated_card",
    transactionId: "SIM-" + rides[0]._id.toString().slice(-8).toUpperCase() + "-" + Math.round(rides[0].priceEstimate * 100),
    status: "paid",
    breakdown: {
      baseFare: 2.5,
      distanceFare: Math.round(Math.max(1.35 * rides[0].distanceKm, 2.0) * 100) / 100,
      bookingFee: 0.85,
    },
    issuedAt: minutesAgo(154),
  });

  await Rating.create([
    { ride: rides[0]._id, fromUser: byKey.maya._id, toUser: byKey.daniel._id, score: 5, comment: "Smooth ride, very courteous driver." },
    { ride: rides[0]._id, fromUser: byKey.daniel._id, toUser: byKey.maya._id, score: 5, comment: "Great passenger, on time and friendly." },
  ]);

  console.log(
    `Seeded ${created.length} users, ${Object.keys(drivers).length} driver profiles, ${rides.length} rides, 1 receipt, 2 ratings.`,
  );
  console.log("Demo logins (all password123): maya@example.com (rider), daniel@example.com (driver), alex@example.com (driver + self-ride test)");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
