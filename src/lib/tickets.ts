import "server-only";

import * as db from "@/lib/db";
import { MeridianError, readRun, runIdFor } from "@/lib/meridian";
import type { Alarm, Ticket } from "@/lib/types";

/** Times the way the NOC reads them: India local, to the second. */
export function local(iso: string | Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(new Date(iso));
}

/** The burst as the agent is handed it: one line per alarm, oldest first. */
export function burstText(list: Alarm[]): string {
  return [...list].reverse()
    .map((a) => `${local(a.raised_at)} ${a.severity} ${a.site_id} ${a.detail}`).join("\n");
}

const firstRaised = (list: Alarm[]) => list.reduce((min, a) => (a.raised_at < min ? a.raised_at : min), list[0].raised_at);

/** One incident: its alarms (those raised so far), the agent's run, and the record once written. */
export async function ticket(incidentId: string): Promise<Ticket | null> {
  const all = await db.alarms(incidentId, { includeComing: true });
  const record = await db.incident(incidentId);
  if (!all.length && !record) return null;
  const now = new Date().toISOString();
  const raised = all.filter((a) => new Date(a.raised_at).toISOString() <= now);
  const openedAt = all.length ? firstRaised(all) : record!.opened_at;

  let run = null;
  let stale = false;
  if (all.length) {
    try {
      run = await readRun(runIdFor(incidentId, openedAt));
    } catch (error) {
      if (!(error instanceof MeridianError)) throw error;
      stale = true;
    }
  }
  return {
    incident_id: incidentId,
    opened_at: openedAt,
    sites: [...new Set(raised.map((a) => a.site_id))].sort(),
    alarms: raised,
    cleared: all.length > 0 && all.every((a) => a.cleared),
    run, stale, record,
  };
}

/** Incidents with an alarm still standing, newest first. */
export async function openIncidents(): Promise<{ incident_id: string; opened_at: string; sites: string[]; worst: string }[]> {
  const byIncident = new Map<string, Alarm[]>();
  for (const a of await db.alarms()) {
    if (a.cleared) continue;
    byIncident.set(a.incident_id, [...(byIncident.get(a.incident_id) ?? []), a]);
  }
  return [...byIncident.entries()].map(([id, list]) => ({
    incident_id: id,
    opened_at: firstRaised(list),
    sites: [...new Set(list.map((a) => a.site_id))].sort(),
    worst: list.some((a) => a.severity === "Critical") ? "Critical" : "Major",
  })).sort((a, b) => (a.opened_at < b.opened_at ? 1 : -1));
}
