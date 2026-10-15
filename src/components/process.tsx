"use client";

import { Check, CircleDashed, ExternalLink, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Priority, faultName, when } from "@/components/badges";
import type { Ticket } from "@/lib/types";

const POLL_MS = 3000;

type StepState = "done" | "active" | "waiting" | "failed" | "todo" | "skipped";

const ended = (t: Ticket) =>
  !!t.run && ["completed", "hitl_rejected", "failed"].includes(t.run.status) &&
  (t.run.status !== "completed" || !!t.record);

const atNoc = (t: Ticket) => (t.run?.waiting ?? []).some((w) => /NOC/i.test(w.title));
const atDispatch = (t: Ticket) => (t.run?.waiting ?? []).some((w) => !/NOC/i.test(w.title));

/** One incident's way through Meridian, step by step — under the network, on the same screen. */
export function Process({ incidentId }: { incidentId: string }) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  /** The run has stopped at the NOC engineer at least once: a later "running" is the crew being booked. */
  const [pastAnalysis, setPastAnalysis] = useState(false);
  /** …and at the dispatch approval: a rejection after that was the dispatch plan's, not the fix's. */
  const [pastNoc, setPastNoc] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/incidents/${encodeURIComponent(incidentId)}`, { cache: "no-store" });
      if (!response.ok) return;
      const next: Ticket = await response.json();
      setTicket(next);
      if (atNoc(next)) setPastAnalysis(true);
      if (atDispatch(next)) setPastNoc(true);
    } catch { /* the next check covers it */ }
  }, [incidentId]);

  useEffect(() => {
    if (ticket && ended(ticket)) return;
    const timer = setTimeout(refresh, ticket ? POLL_MS : 0);
    return () => clearTimeout(timer);
  }, [ticket, refresh]);

  // Approvals open in another tab: on coming back, check at once.
  useEffect(() => {
    const now = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", now);
    document.addEventListener("visibilitychange", now);
    return () => { window.removeEventListener("focus", now); document.removeEventListener("visibilitychange", now); };
  }, [refresh]);

  if (!ticket) {
    return <section className="rounded-lg border border-line bg-panel p-4 text-sm text-muted">Opening {incidentId}…</section>;
  }

  const { run, record } = ticket;
  const out = (run?.returns ?? {}) as Record<string, string | number | null>;
  const pick = (key: string) => (out[key] ?? (record as Record<string, unknown> | null)?.[key] ?? null) as string | null;
  const status = run?.status;
  const waiting = run?.waiting ?? [];
  const nocWaiting = waiting.find((w) => /NOC/i.test(w.title));
  const crewWaiting = waiting.find((w) => w !== nocWaiting);
  const done = status === "completed";
  const rejected = status === "hitl_rejected";
  const analysed = pastAnalysis || !!nocWaiting || done || rejected;
  const booking = analysed && !nocWaiting && !crewWaiting && status === "running";
  const technician = pick("technician");
  const dispatch = pick("dispatch_id");

  const steps: { title: string; state: StepState; detail?: React.ReactNode }[] = [
    { title: "Alarms received", state: "done",
      detail: `${ticket.alarms.length} alarms from ${ticket.sites.length} ${ticket.sites.length === 1 ? "site" : "sites"}: ${ticket.sites.join(", ")}` },
    { title: "Meridian is analysing",
      state: status === "failed" && !analysed ? "failed" : analysed ? "done" : "active",
      detail: "Network map, past incidents, outside causes and the NOC runbook" },
    { title: "NOC engineer approval",
      state: nocWaiting ? "waiting" : rejected && !pastNoc ? "failed" : analysed && !nocWaiting ? "done" : "todo",
      detail: nocWaiting ? <ApprovalLink url={nocWaiting.approvals_url} label="Review the proposed fix in Meridian" />
        : rejected && !pastNoc ? "Rejected — nothing was applied" : undefined },
    { title: "Technician dispatch",
      state: crewWaiting ? "waiting" : booking ? "active" : rejected ? (pastNoc ? "failed" : "skipped")
        : done ? (dispatch ? "done" : "skipped") : "todo",
      detail: crewWaiting ? <ApprovalLink url={crewWaiting.approvals_url} label="Approve the dispatch plan in Meridian" />
        : booking ? "Choosing the nearest certified technician"
        : rejected && pastNoc ? "Dispatch plan rejected — no technician sent"
        : done ? (dispatch ? `${technician} · ${dispatch}` : "Not needed — fixed remotely") : undefined },
    { title: "Recorded in incident history", state: record ? "done" : rejected ? "skipped" : "todo" },
  ];

  const priority = pick("priority");
  const fault = pick("fault_class");
  return (
    <section className="rounded-lg border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-mono text-base font-semibold">{ticket.incident_id}</h2>
        <Priority value={priority} />
        {fault && <span className="text-sm text-muted">{faultName(fault)}</span>}
        <span className="ml-auto text-xs text-faint">Opened {when(ticket.opened_at)}</span>
      </div>
      {ticket.stale && <p className="mt-2 text-xs text-warn">Meridian did not answer — retrying</p>}
      <ol className="mt-4 space-y-3">
        {steps.map((s) => (
          <li key={s.title} className="flex gap-3">
            <StepIcon state={s.state} />
            <div className={s.state === "todo" ? "opacity-50" : ""}>
              <p className="text-sm font-medium">{s.title}</p>
              {s.detail && <div className="mt-0.5 text-xs text-muted">{s.detail}</div>}
            </div>
          </li>
        ))}
      </ol>
      {status === "failed" && <p className="mt-3 text-xs text-down">{run?.message ?? "The agent stopped with an error — its activity in Meridian says why."}</p>}
    </section>
  );
}

function ApprovalLink({ url, label }: { url?: string; label: string }) {
  if (!url) return <span>{label}</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-act hover:underline">
      {label}<ExternalLink className="h-3 w-3" />
    </a>
  );
}

function StepIcon({ state }: { state: StepState }) {
  const base = "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full";
  if (state === "done") return <span className={`${base} bg-ok-soft text-ok`}><Check className="h-3 w-3" /></span>;
  if (state === "active") return <span className={`${base} text-act`}><Loader2 className="h-4 w-4 animate-spin" /></span>;
  if (state === "waiting") return <span className={`${base} bg-warn-soft text-warn`}><span className="h-2 w-2 animate-pulse rounded-full bg-warn" /></span>;
  if (state === "failed") return <span className={`${base} bg-down-soft text-down`}><X className="h-3 w-3" /></span>;
  return <span className={`${base} text-faint`}><CircleDashed className="h-4 w-4" /></span>;
}
