async function forward(req: Request, context: { params: Promise<{ parts?: string[] }> }) {
  const parts = (await context.params).parts ?? [];
  const method = req.method;
  if (!(method === "GET" && parts.length <= 1) && !(method === "POST" && parts.length === 2 && parts[1] === "approve")) {
    return Response.json({ error: "Unsupported driver request." }, { status: 404 });
  }
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const auth = req.headers.get("authorization")?.trim();
  if (!raw) return Response.json({ error: "The admin service is not configured." }, { status: 503 });
  if (!auth || !/^Bearer\s+\S+$/i.test(auth)) return Response.json({ error: "Sign in to review drivers." }, { status: 401 });
  const base = raw.endsWith("/api/v1") ? raw : `${raw}/api/v1`;
  const path = parts.length ? `/${parts.map(encodeURIComponent).join("/")}` : "";
  try {
    const response = await fetch(`${base}/admin/ride/drivers${path}${method === "GET" ? new URL(req.url).search : ""}`, {
      method, headers: { Authorization: auth, Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
      ...(method === "POST" ? { body: "{}" } : {}), cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(20000),
    });
    if (response.status >= 300 && response.status < 400) throw new Error("redirect");
    if (response.status === 204) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    const body = await response.text();
    try { JSON.parse(body); } catch { throw new Error("invalid response"); }
    return new Response(body, { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: method === "POST" ? "Approval could not be confirmed. Refresh the queue before trying again." : "Driver details could not be loaded." }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
