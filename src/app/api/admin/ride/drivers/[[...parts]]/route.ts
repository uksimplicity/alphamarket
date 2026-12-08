async function forward(req: Request, context: { params: Promise<{ parts?: string[] }> }) {
  const parts = (await context.params).parts ?? [];
  const method = req.method;
  if (!(method === "GET" && parts.length <= 1) && !(method === "POST" && parts.length === 2 && ["approve", "reject"].includes(parts[1]))) {
    return Response.json({ error: "Unsupported driver request." }, { status: 404 });
  }
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const auth = req.headers.get("authorization")?.trim();
  if (!raw) return Response.json({ error: "The admin service is not configured." }, { status: 503 });
  if (!auth || !/^Bearer\s+\S+$/i.test(auth)) return Response.json({ error: "Sign in to review drivers." }, { status: 401 });
  const base = raw.endsWith("/api/v1") ? raw : `${raw}/api/v1`;
  const path = parts.length ? `/${parts.map(encodeURIComponent).join("/")}` : "";
  let requestBody = "{}";
  if (method === "POST" && parts[1] === "reject") {
    try {
      const payload: unknown = await req.json();
      const reason = payload && typeof payload === "object" && "reason" in payload ? payload.reason : null;
      if (typeof reason !== "string" || !reason.trim() || reason.length > 2000) throw new Error("invalid reason");
      requestBody = JSON.stringify({ reason: reason.trim() });
    } catch {
      return Response.json({ error: "Provide a rejection reason of up to 2000 characters." }, { status: 400 });
    }
  }
  try {
    const response = await fetch(`${base}/admin/ride/drivers${path}${method === "GET" ? new URL(req.url).search : ""}`, {
      method, headers: { Authorization: auth, Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
      ...(method === "POST" ? { body: requestBody } : {}), cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(20000),
    });
    if (response.status >= 300 && response.status < 400) throw new Error("redirect");
    if (response.status === 204) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    const body = await response.text();
    try { JSON.parse(body); } catch { throw new Error("invalid response"); }
    return new Response(body, { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: method === "POST" ? "The review could not be confirmed. Refresh the queue before trying again." : "Driver details could not be loaded." }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
