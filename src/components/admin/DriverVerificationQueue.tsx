"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAuth, authGeneration } from "@/components/auth/authStorage";
import { useAuthUser } from "@/components/auth/useAuthUser";
import { accountStamp, checkAccount } from "@/components/commerce/localAccountData";
import { Button, Card, SectionTitle } from "@/components/dashboard/ui";
import { parseRider, mergeRiderDetails } from "./riderRecords";
import { driverDocumentChecklist } from "./driverDocuments";

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function unwrap(value: unknown): unknown {
  let current = value;
  for (let i = 0; i < 5; i++) {
    const row = object(current);
    if (row.data === undefined) break;
    current = row.data;
  }
  return current;
}
function rows(value: unknown): unknown[] {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  const row = object(data);
  for (const key of ["drivers", "items", "results", "rows"]) if (Array.isArray(row[key])) return row[key] as unknown[];
  throw new Error("The driver queue response could not be read.");
}
async function request(path: string, method = "GET", body?: object): Promise<unknown> {
  const stamp = accountStamp();
  const token = getAuth()?.access_token?.replace(/^Bearer\s+/i, "").trim();
  const response = await fetch(`/api/admin/ride/drivers${path}`, {
    method, headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store", signal: AbortSignal.timeout(25000),
  });
  checkAccount(stamp);
  let data: unknown;
  try { data = response.status === 204 ? { success: true } : await response.json(); }
  catch { throw new Error(`The driver service returned an unreadable response (HTTP ${response.status}).`); }
  const result = object(data);
  if (!response.ok || result.success === false) {
    const message = typeof result.error === "string" ? result.error : typeof result.message === "string" ? result.message : `Request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return data;
}

export default function DriverVerificationQueue() {
  const user = useAuthUser();
  const session = `${user?.id || ""}:${authGeneration()}`;
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [locked, setLocked] = useState<Record<string, string>>({});
  const queue = useQuery({ queryKey: ["admin-ride-drivers", session], queryFn: async () => rows(await request("?status=pending_review&limit=50&offset=0")).map(parseRider), retry: false });
  const detail = useQuery({ queryKey: ["admin-ride-driver", session, selected], queryFn: () => request(`/${encodeURIComponent(selected)}`), enabled: !!selected, retry: false });
  const summary = queue.data?.find(driver => driver.id === selected);
  const parsedDetail = detail.data ? parseRider(detail.data) : null;
  const matches = !!summary && !!parsedDetail?.id && parsedDetail.id === summary.id;
  const driver = summary && matches ? mergeRiderDetails(summary, detail.data) : summary;
  const documentsReady = !!driver && driverDocumentChecklist(driver.documents).every(item => !!item.document);

  async function approve() {
    if (!selected || busy || locked[selected] === session || !matches || !documentsReady) return;
    const id = selected;
    const stamp = accountStamp();
    setBusy(true); setMessage("");
    // Lock before sending: a lost response may still mean the write succeeded.
    setLocked(previous => ({ ...previous, [id]: session }));
    try {
      await request(`/${encodeURIComponent(id)}/approve`, "POST");
      checkAccount(stamp);
      const fresh = await request(`/${encodeURIComponent(id)}`);
      checkAccount(stamp);
      const record = object(unwrap(fresh));
      const profile = object(record.driver ?? record);
      const status = String(profile.status ?? profile.approval_status ?? profile.verification_status ?? "").toLowerCase();
      if (parseRider(fresh).id === id && (status === "approved" || parseRider(fresh).verificationStatus === "verified")) {
        setMessage("Driver approved successfully.");
        setSelected("");
      } else setMessage("Approval was sent, but the driver’s updated status could not be confirmed. Refresh the queue and review the driver before retrying.");
    } catch (error) {
      try { checkAccount(stamp); } catch { return; }
      setMessage(error instanceof Error ? `${error.message} Refresh and check the driver’s status before retrying.` : "Approval could not be confirmed. Refresh and check the driver’s status before retrying.");
    } finally { setBusy(false); void queue.refetch(); }
  }

  async function reject() {
    if (!selected || busy || locked[selected] === session || !matches || !reason.trim()) return;
    const id = selected;
    const stamp = accountStamp();
    setBusy(true); setMessage("");
    setLocked(previous => ({ ...previous, [id]: session }));
    try {
      await request(`/${encodeURIComponent(id)}/reject`, "POST", { reason: reason.trim() });
      checkAccount(stamp);
      const fresh = await request(`/${encodeURIComponent(id)}`);
      checkAccount(stamp);
      const record = object(unwrap(fresh));
      const profile = object(record.driver ?? record);
      const status = String(profile.status ?? profile.approval_status ?? profile.verification_status ?? "").toLowerCase();
      if (parseRider(fresh).id === id && status === "rejected") {
        setMessage("Driver application rejected.");
        setSelected(""); setReason(""); setRejecting(false);
      } else setMessage("The rejection was sent, but the updated status could not be confirmed. Refresh and check before retrying.");
    } catch (error) {
      try { checkAccount(stamp); } catch { return; }
      setMessage(error instanceof Error ? `${error.message} Refresh and check the driver’s status before retrying.` : "The rejection could not be confirmed. Refresh and check the driver’s status before retrying.");
    } finally { setBusy(false); void queue.refetch(); }
  }

  return <Card>
    <SectionTitle title="Ride-hailing Driver Review" subtitle="Review submitted driver details and documents before approval." action={<Button variant="ghost" disabled={busy || queue.isFetching} onClick={() => { setSelected(""); setMessage(""); setLocked({}); void queue.refetch(); }}>Refresh drivers</Button>} />
    {message && <p role="status" className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">{message}</p>}
    {queue.isLoading ? <p className="mt-4 text-sm">Loading drivers…</p> : queue.error ? <p role="alert" className="mt-4 text-sm text-rose-700">{queue.error instanceof Error ? queue.error.message : "Could not load drivers."}</p> : !queue.data?.length ? <p className="mt-4 text-sm text-slate-500">No ride-hailing drivers are awaiting review.</p> : <div className="mt-4 space-y-3">
      {queue.data.map((item, index) => <div key={item.id || index} className="rounded-lg border border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{item.name || item.email || (item.id ? `Driver ${item.id}` : "Driver ID unavailable")}</p><p className="text-sm text-slate-500">{[item.email, item.vehicleType, item.vehiclePlate].filter(Boolean).join(" · ")}</p></div><Button variant="ghost" disabled={!item.id || busy} onClick={() => { setReason(""); setRejecting(false); setSelected(selected === item.id ? "" : item.id); }}>{selected === item.id ? "Close details" : "Review details"}</Button></div>
        {selected === item.id && <div className="mt-4 border-t border-slate-200 pt-4 text-sm">
          {detail.isFetching ? <p>Loading driver details…</p> : detail.error ? <p role="alert" className="text-rose-700">{detail.error instanceof Error ? detail.error.message : "Could not load driver details."}</p> : !matches ? <p role="alert" className="text-rose-700">The returned driver ID could not be matched. Approval is unavailable.</p> : driver && <>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[["Driver ID", driver.id], ["Name", driver.name], ["Email", driver.email], ["Phone", driver.phone], ["Address", driver.address], ["Vehicle", [driver.vehicleType, driver.vehicleModel, driver.vehiclePlate].filter(Boolean).join(" · ")], ["Licence number", driver.licenseNumber], ["National ID", driver.identityNumber]].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="break-words">{value || "Not provided"}</dd></div>)}</dl>
            <h4 className="mt-5 font-semibold">Required documents</h4>
            <p className="mt-1 text-slate-500">Open and review each document before approving. A missing link means the document could not be confirmed from this response.</p>
            <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {driverDocumentChecklist(driver.documents).map(({ label, document }) => <li key={label} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
                <span className="font-medium">{label}</span>
                {document ? <a className="text-blue-700 underline" href={document.url} target="_blank" rel="noopener noreferrer">Open document<span className="sr-only">: {label} (opens in a new tab)</span></a> : <span className="text-amber-700">Not confirmed</span>}
              </li>)}
            </ul>
            <p className="mt-3 text-slate-500">Cars also require insurance and a roadworthiness certificate. The backend may require additional documents.</p>
            {driver.documents.length > 0 && <><h4 className="mt-4 font-semibold">All returned documents</h4><ul className="mt-2 space-y-2">{driver.documents.map(document => <li key={document.url}><a className="text-blue-700 underline" href={document.url} target="_blank" rel="noopener noreferrer">{document.label.replaceAll("_", " ")}</a></li>)}</ul></>}
            {!documentsReady && <p className="mt-3 text-amber-700">Approval is unavailable until all three required document links can be confirmed.</p>}
            <div className="mt-4 flex flex-wrap gap-3"><Button disabled={busy || locked[item.id] === session || !documentsReady} onClick={() => void approve()}>{busy ? "Processing…" : locked[item.id] === session ? "Awaiting confirmation" : "Approve driver"}</Button><Button variant="ghost" disabled={busy || locked[item.id] === session} onClick={() => setRejecting(!rejecting)}>Reject application</Button></div>
            {rejecting && <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4"><label htmlFor="driver-rejection-reason" className="block font-semibold">Reason for rejection</label><p className="mt-1 text-slate-600">This reason is shown to the driver. Explain what they need to update.</p><textarea id="driver-rejection-reason" className="mt-2 w-full rounded border border-slate-300 p-2" rows={3} maxLength={2000} value={reason} onChange={event => setReason(event.target.value)} /><Button disabled={busy || locked[item.id] === session || !reason.trim()} onClick={() => void reject()}>Confirm rejection</Button></div>}
          </>}
        </div>}
      </div>)}
      {queue.data.length === 50 && <p className="text-sm text-slate-500">Showing the first 50 pending drivers. Refresh after reviewing them to see more.</p>}
    </div>}
  </Card>;
}
