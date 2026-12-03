"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuthUser } from "@/components/auth/useAuthUser";
import { authGeneration } from "@/components/auth/authStorage";
import { Button, Card, SectionTitle } from "@/components/dashboard/ui";
import { ChatClient, type ChatThread } from "./chatClient";
import { loadTawk } from "./tawk";

const topics = ["General Enquiry", "Dispute", "Account funding", "Delivery", "Withdrawal", "Refund"];

function AccountSupport({ messagesPath }: { messagesPath: string }) {
  const [client] = useState(() => new ChatClient());
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [category, setCategory] = useState("");
  const [listError, setListError] = useState(""), [actionError, setActionError] = useState("");
  const [offset, setOffset] = useState(0), [total, setTotal] = useState(0), [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true), [starting, setStarting] = useState(false);
  const active = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setThreads([]); setListError("");
    void client.threads(offset, controller.signal, "support").then(result => { if (!controller.signal.aborted) { setThreads(result.threads.filter(row => row.type === "support")); setTotal(result.total); } }).catch(error => { if (!controller.signal.aborted) setListError(error.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [client, offset, revision]);
  useEffect(() => { active.current = true; return () => { active.current = false; window.Tawk_API?.hideWidget?.(); }; }, []);
  async function start() {
    if (starting || !category) return;
    setStarting(true); setActionError("");
    try {
      const api = await loadTawk();
      if (!active.current) { api.hideWidget?.(); return; }
      if (!api.showWidget || !api.maximize || !api.setChatInputMessage) throw new Error("Live chat could not be opened. Please try again or use WhatsApp.");
      api.showWidget();
      api.maximize();
      api.setChatInputMessage(`Hello, I need help with ${category}.`, error => { if (error && active.current) setActionError(`Please mention ${category} in your message to support.`); });
    } catch (error) { if (active.current) setActionError(error instanceof Error ? error.message : "Could not open live chat. Please try again."); }
    finally { if (active.current) setStarting(false); }
  }
  return <div className="grid gap-6">
    <Card><SectionTitle title="Contact support" subtitle="Choose a topic, then contact us on WhatsApp or start a live chat." />
      <form className="mt-5 grid gap-4" onSubmit={event => { event.preventDefault(); void start(); }}>
        <label className="grid max-w-sm gap-2 text-sm font-medium text-slate-700">Support topic<select className="rounded-lg border border-slate-200 bg-white p-3" value={category} onChange={event => setCategory(event.target.value)} disabled={starting} required><option value="">Choose a topic</option>{topics.map(topic => <option key={topic} value={topic}>{topic}</option>)}</select></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4"><h3 className="font-semibold text-slate-900">Live chat</h3><p className="mt-1 mb-4 text-sm text-slate-600">Chat with our support team.</p><Button type="submit" disabled={starting || !category}>{starting ? "Opening..." : "Start live chat"}</Button></div>
          <div className="rounded-xl border border-slate-200 p-4"><h3 className="font-semibold text-slate-900">WhatsApp</h3><p className="mt-1 mb-4 text-sm text-slate-600">Contact our support team on WhatsApp.</p><a className="inline-flex rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700" href={`https://wa.me/2347045168796?text=${encodeURIComponent(category ? `Hello, I need help with ${category}.` : "Hello, I need help with Alpha Marketplace.")}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></div>
        </div>
      </form>
      {actionError ? <p role="alert" className="mt-4 text-sm text-red-700">{actionError}</p> : null}
    </Card>
    <Card><SectionTitle title="Previous support conversations" action={<Button variant="ghost" disabled={loading || starting} onClick={() => setRevision(value => value + 1)}>Refresh</Button>} />
      {listError ? <p role="alert" className="mt-4 text-sm text-red-700">{listError}</p> : null}
      {!loading && !listError && !threads.length ? <p className="mt-4 text-sm text-slate-500">No support conversations on this page.</p> : null}
      <div className="mt-4 grid gap-3">{threads.map(thread => <Link className="flex flex-wrap justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm" key={thread.id} href={`${messagesPath}?conversationId=${encodeURIComponent(thread.id)}`}><span><strong>{thread.peer.name || "Marketplace support"}</strong><span className="mt-1 block text-slate-500">{thread.last_message || "Open conversation"}</span></span><span>{thread.status}{thread.unread ? ` · ${thread.unread} unread` : ""}</span></Link>)}</div>
      <nav aria-label="Support conversation pages" className="mt-4 flex items-center justify-between text-sm text-slate-500"><Button variant="ghost" disabled={!offset || loading || starting} onClick={() => setOffset(value => Math.max(0, value - 20))}>Previous</Button><span>Page {offset / 20 + 1}</span><Button variant="ghost" disabled={loading || starting || Boolean(listError) || offset + 20 >= total} onClick={() => setOffset(value => value + 20)}>Next</Button></nav>
    </Card>
  </div>;
}
export default function SupportWorkspace({ messagesPath = "/dashboard/messages" }: { messagesPath?: string }) {
  const user = useAuthUser();
  return user?.id ? <AccountSupport key={`${user.id}:${authGeneration()}`} messagesPath={messagesPath} /> : <p>Please sign in to contact support.</p>;
}

