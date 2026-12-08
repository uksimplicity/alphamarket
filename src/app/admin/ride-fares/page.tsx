"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuth } from "@/components/auth/authStorage";
import { useAuthUser } from "@/components/auth/useAuthUser";
import { accountStamp, checkAccount } from "@/components/commerce/localAccountData";
import { fareFields, parseFareRules, vehicleTypes, type FareRule, type VehicleType } from "@/components/admin/rideFares";
import { Button, Card, ErrorState } from "@/components/dashboard/ui";

async function request(method: "GET" | "PUT", vehicle?: VehicleType, body?: FareRule, signal?: AbortSignal) {
  const stamp = accountStamp(), auth = getAuth();
  if (!auth?.access_token) throw new Error("Please sign in as an admin.");
  const response = await fetch("/api/admin/ride-fares" + (vehicle ? `?vehicle=${vehicle}` : ""), {
    method, cache: "no-store", redirect: "error", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(25000)]) : AbortSignal.timeout(25000),
    headers: { Authorization: `Bearer ${auth.access_token.replace(/^Bearer\s+/i, "").trim()}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json();
  checkAccount(stamp);
  if (!response.ok || payload?.success === false) throw new Error(payload?.error || payload?.message || "The fare request failed.");
  return payload;
}

function FareEditor({ vehicle, rule, refresh, blocked }: { vehicle: VehicleType; rule?: FareRule; refresh: () => Promise<boolean>; blocked: boolean }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const client = useQueryClient();
  const value = (key: string) => draft[key] ?? (rule?.[key] == null ? "" : String(rule[key]));
  const edit = (key: string, next: string) => { setDraft(previous => ({ ...previous, [key]: next })); setMessage(""); };
  async function save(event: FormEvent) {
    event.preventDefault();
    if (lock.current || uncertain || blocked) return;
    const body: FareRule = {};
    for (const field of fareFields) {
      const raw = value(field.key).trim();
      if (!raw) continue;
      if (field.kind === "text") body[field.key] = raw;
      else {
        const number = Number(raw), min = "min" in field ? field.min : 0, max = "max" in field ? field.max : Number.MAX_SAFE_INTEGER;
        if (!Number.isFinite(number) || number < min || number > max || (field.kind === "integer" && !Number.isInteger(number))) { setMessage(`Enter a valid ${field.label.toLowerCase()}.`); return; }
        body[field.key] = number;
      }
    }
    for (const key of ["is_active", "demand_surge_enabled"]) {
      const raw = value(key);
      if (raw === "true" || raw === "false") body[key] = raw === "true";
    }
    if (!["base_fare", "per_km", "per_minute", "minimum_fare"].every(key => key in body) || !("is_active" in body)) { setMessage("Enter the base, per-kilometre, per-minute and minimum fares, and choose whether the vehicle is active."); return; }
    lock.current = true; setSaving(true); setMessage("");
    try {
      await request("PUT", vehicle, body);
      const rules = parseFareRules(await request("GET"));
      const saved = rules[vehicle];
      if (!saved || !Object.entries(body).every(([key, expected]) => saved[key] != null && (typeof expected === "number" ? saved[key] !== "" && Number(saved[key]) === expected : saved[key] === expected))) throw new Error("The saved rule could not be verified. Refresh fare rules before trying again.");
      client.setQueriesData({ queryKey: ["admin-ride-fares"] }, rules);
      setDraft({}); setMessage("Fare rule saved.");
    } catch (error) { setUncertain(true); setMessage(error instanceof Error ? error.message : "The save result could not be confirmed."); }
    finally { lock.current = false; setSaving(false); }
  }
  async function reload() { if (await refresh()) { setUncertain(false); setMessage(""); } }
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50";
  return <Card>
    <form onSubmit={event => void save(event)} className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-semibold capitalize text-slate-900">{vehicle}</h2><p className="mt-1 text-sm text-slate-500">{rule ? "Edit the saved fare rule." : "No fare rule has been configured yet."}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{rule?.is_active === true ? "Active" : rule?.is_active === false ? "Inactive" : "Not configured"}</span></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fareFields.map(field => <label key={field.key} className="grid gap-1.5 text-sm font-medium text-slate-700">{field.label}<input className={inputClass} type={field.kind === "text" ? "text" : "number"} step={field.kind === "integer" ? "1" : "any"} min={field.kind === "text" ? undefined : "min" in field ? field.min : 0} max={field.kind !== "text" && "max" in field ? field.max : undefined} maxLength={field.kind === "text" && "max" in field ? field.max : undefined} value={value(field.key)} disabled={saving || blocked} onChange={event => edit(field.key, event.target.value)} /></label>)}
        {[{ key: "is_active", label: "Vehicle availability" }, { key: "demand_surge_enabled", label: "Automatic demand surge" }].map(field => <label key={field.key} className="grid gap-1.5 text-sm font-medium text-slate-700">{field.label}<select className={inputClass} value={value(field.key)} disabled={saving || blocked} onChange={event => edit(field.key, event.target.value)}><option value="">Not set</option><option value="true">{field.key === "is_active" ? "Active" : "Enabled"}</option><option value="false">{field.key === "is_active" ? "Inactive" : "Disabled"}</option></select></label>)}
      </div>
      <p className="text-xs leading-5 text-slate-500">The estimate uses the minimum fare or the base fare plus distance and time, adjusted for surge and fees. A vehicle needs an active rule to be bookable. A no-show fee of 0 uses the cancellation fee.</p>
      {message && <p role={uncertain ? "alert" : "status"} className={`text-sm ${uncertain ? "text-rose-700" : "text-slate-700"}`}>{message}</p>}
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={saving || blocked || uncertain}>{saving ? "Saving…" : "Save fare rule"}</Button>{uncertain && <Button type="button" variant="ghost" disabled={saving} onClick={() => void reload()}>Refresh fare rules</Button>}</div>
    </form>
  </Card>;
}

function FareSettings({ adminId }: { adminId: string }) {
  const query = useQuery({ queryKey: ["admin-ride-fares", adminId], retry: false, refetchOnWindowFocus: false, queryFn: async ({ signal }) => parseFareRules(await request("GET", undefined, undefined, signal)) });
  async function refresh() { const result = await query.refetch(); return !result.isError; }
  return <div className="grid gap-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-600">Settings</p><h1 className="text-2xl font-semibold text-slate-900">Ride fares</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Configure fares and availability for each ride vehicle. Changes affect future estimates and bookings.</p></div><Button variant="ghost" disabled={query.isFetching} onClick={() => void refresh()}>{query.isFetching ? "Refreshing…" : "Refresh fare rules"}</Button></div>
    {query.isLoading ? <p role="status">Loading fare rules…</p> : query.error ? <ErrorState message={query.error.message} onRetry={() => void refresh()} /> : vehicleTypes.map(vehicle => <FareEditor key={vehicle} vehicle={vehicle} rule={query.data?.[vehicle]} refresh={refresh} blocked={query.isFetching} />)}
  </div>;
}

export default function RideFaresPage() {
  const user = useAuthUser();
  if (!user?.id) return <p role="status">Sign in as an admin to manage ride fares.</p>;
  return <FareSettings key={user.id + ":" + getAuth()?.access_token} adminId={user.id} />;
}
