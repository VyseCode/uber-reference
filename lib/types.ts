export type Role = "rider" | "driver";
export type RideType = "standard" | "xl" | "premium";
export type RideStatus =
  | "requested"
  | "accepted"
  | "in_progress"
  | "completed"
  | "cancelled";

export type Coordinate = { lat: number; lng: number };
export type Place = Coordinate & { address: string };

export type Vehicle = {
  make: string;
  model: string;
  color: string;
  plate: string;
  year: number;
  seats: number;
};

export type UserDTO = {
  id: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: string;
};

export type DriverDTO = {
  id: string;
  userId: string;
  name: string;
  vehicle: Vehicle;
  vehicleType: RideType;
  rating: number;
  ratingCount: number;
  online: boolean;
  location: Coordinate & { updatedAt: string };
  completedRides: number;
  totalEarnings: number;
  distanceKm: number | null;
  activeRideId: string | null;
};

export type LocationPing = Coordinate & { at: string };

export type RatingDTO = {
  id: string;
  rideId: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  score: number;
  comment: string;
  createdAt: string;
};

export type ReceiptDTO = {
  id: string;
  rideId: string;
  amount: number;
  currency: string;
  method: string;
  transactionId: string;
  status: string;
  breakdown: { baseFare: number; distanceFare: number; bookingFee: number };
  issuedAt: string;
};

export type RideDTO = {
  id: string;
  riderId: string;
  riderName: string;
  driverId: string | null;
  driverName: string | null;
  driverRating: number | null;
  driverVehicle: Vehicle | null;
  pickup: Place;
  dropoff: Place;
  rideType: RideType;
  distanceKm: number;
  priceEstimate: number;
  status: RideStatus;
  etaMinutes: number | null;
  requestedAt: string;
  matchedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  driverLocation: LocationPing | null;
  locationHistory: LocationPing[];
  receipt: ReceiptDTO | null;
  ratings: RatingDTO[];
  myRating: number | null;
};

export type PageInfo = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type RideListResult = {
  rides: RideDTO[];
  page: PageInfo;
};
