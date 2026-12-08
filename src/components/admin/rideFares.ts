export const vehicleTypes = ["bike", "keke", "car"] as const;
export type VehicleType = typeof vehicleTypes[number];

export const fareFields = [
  { key: "display_name", label: "Display name", kind: "text", max: 50 },
  { key: "description", label: "Description", kind: "text" },
  { key: "base_fare", label: "Base fare (₦)", kind: "number" },
  { key: "per_km", label: "Rate per kilometre (₦)", kind: "number" },
  { key: "per_minute", label: "Rate per minute (₦)", kind: "number" },
  { key: "minimum_fare", label: "Minimum fare (₦)", kind: "number" },
  { key: "booking_fee", label: "Booking fee (₦)", kind: "number" },
  { key: "commission_percent", label: "Platform commission (%)", kind: "number", max: 100 },
  { key: "cancellation_fee", label: "Cancellation fee (₦)", kind: "number" },
  { key: "cancellation_grace_minutes", label: "Cancellation grace period (minutes)", kind: "integer", max: 60 },
  { key: "no_show_fee", label: "No-show fee (₦)", kind: "number" },
  { key: "no_show_wait_minutes", label: "No-show wait (minutes)", kind: "integer", min: 1, max: 60 },
  { key: "waiting_free_minutes", label: "Free waiting time (minutes)", kind: "integer", max: 60 },
  { key: "per_waiting_minute", label: "Waiting rate per minute (₦)", kind: "number" },
  { key: "search_radius_km", label: "Driver search radius (km)", kind: "number", min: 0.5, max: 50 },
  { key: "seats", label: "Seats", kind: "integer", min: 1, max: 20 },
  { key: "demand_surge_max", label: "Maximum demand surge multiplier", kind: "number" },
] as const;

export type FareRule = Record<string, unknown>;

export function parseFareRules(payload: unknown): Partial<Record<VehicleType, FareRule>> {
  if (!payload || typeof payload !== "object") throw new Error("The fare rules response could not be read.");
  const envelope = payload as Record<string, unknown>;
  if (envelope.success === false) throw new Error("Fare rules could not be loaded.");
  const data = envelope.data;
  const rows = Array.isArray(data) ? data : data && typeof data === "object" && Array.isArray((data as FareRule).fares) ? (data as { fares: unknown[] }).fares : null;
  if (!rows) throw new Error("The fare rules response could not be read.");
  const result: Partial<Record<VehicleType, FareRule>> = {};
  for (const item of rows) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("A fare rule could not be read.");
    const rule = item as FareRule;
    const type = rule.vehicle_type;
    if (typeof type !== "string" || !vehicleTypes.includes(type as VehicleType) || result[type as VehicleType]) throw new Error("The fare rules contain an unknown or duplicate vehicle type.");
    result[type as VehicleType] = rule;
  }
  return result;
}
