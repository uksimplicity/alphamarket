import { fareFields, vehicleTypes, type VehicleType } from "@/components/admin/rideFares";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers });

async function handle(req: Request) {
  const authorization = req.headers.get("authorization") || "";
  if (!/^Bearer \S+$/i.test(authorization) || authorization.length > 8192) return fail("Please sign in as an admin.", 401);
  let base: URL;
  try {
    base = new URL(process.env.NEXT_PUBLIC_API_BASE_URL || "");
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || !["", "/api/v1"].includes(base.pathname.replace(/\/+$/, ""))) throw new Error();
    base.pathname = "/api/v1/";
  } catch { return fail("The fare service is not configured.", 503); }
  let path = "admin/ride/fares";
  let body: string | undefined;
  if (req.method === "PUT") {
    const vehicle = new URL(req.url).searchParams.get("vehicle") || "";
    if (!vehicleTypes.includes(vehicle as VehicleType)) return fail("Select a valid vehicle type.", 400);
    let input: unknown;
    try { input = await req.json(); } catch { return fail("Enter valid fare settings.", 400); }
    if (!input || typeof input !== "object" || Array.isArray(input)) return fail("Enter valid fare settings.", 400);
    const clean: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(input)) {
      if (key === "is_active" || key === "demand_surge_enabled") {
        if (typeof value !== "boolean") return fail("Enter valid fare settings.", 400);
        clean[key] = value;
        continue;
      }
      const field = fareFields.find(item => item.key === key);
      if (!field) return fail("Unknown fare setting.", 400);
      if (field.kind === "text") {
        if (typeof value !== "string" || value.length > ("max" in field ? field.max : 500)) return fail(`Invalid ${field.label}.`, 400);
      } else {
        const min = "min" in field ? field.min : 0;
        const max = "max" in field ? field.max : Number.MAX_SAFE_INTEGER;
        if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (field.kind === "integer" && !Number.isInteger(value))) return fail(`Invalid ${field.label}.`, 400);
      }
      clean[key] = value as string | number;
    }
    if (!Object.keys(clean).length) return fail("Enter fare settings to save.", 400);
    path += `/${vehicle}`;
    body = JSON.stringify(clean);
  }
  try {
    const upstream = await fetch(base.href + path, { method: req.method, headers: { Authorization: authorization, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(20000) });
    if (upstream.status >= 300 && upstream.status < 400) return fail("The fare service returned an unexpected redirect.", 502);
    const payload = await upstream.json();
    if (!upstream.ok || payload?.success === false) return fail(typeof payload?.error === "string" ? payload.error : typeof payload?.message === "string" ? payload.message : "The fare request failed.", upstream.ok ? 502 : upstream.status);
    return Response.json(payload, { headers });
  } catch { return fail(req.method === "PUT" ? "The save result could not be confirmed. Refresh fare rules before trying again." : "Fare rules could not be loaded.", 502); }
}

export const GET = handle;
export const PUT = handle;
