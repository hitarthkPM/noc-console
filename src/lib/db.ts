import "server-only";

import { Pool } from "pg";

import type { Alarm, IncidentRecord, Site } from "@/lib/types";

/**
 * This app's own database — the NOC system's. Meridian reads `sites` and `incidents` from it over
 * its own connection and writes each finished incident back; `alarms` is ours alone.
 */
const pool = new Pool({ connectionString: process.env.NOC_DATABASE_URL, max: 5 });

async function query<T>(sql: string, values: unknown[] = []): Promise<T[]> {
  return (await pool.query(sql, values)).rows as T[];
}

/** A timestamp as ISO 8601 in UTC — what `new Date()` reads everywhere. */
const ISO = (column: string) => `to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export const sites = () =>
  query<Site>("SELECT site_id, name, region, kind, upstream_node, emergency_services, subscribers, "
              + "battery_hours FROM sites ORDER BY kind DESC, site_id");

/** Alarms already raised — a burst is written with timestamps a second apart, a few in the future. */
export const alarms = (incidentId?: string, { includeComing = false } = {}) =>
  query<Alarm>("SELECT alarm_id::text, incident_id, site_id, " + ISO("raised_at") + " AS raised_at, severity, alarm_type, "
               + "managed_object, detail, cleared FROM alarms WHERE "
               + (includeComing ? "true " : "raised_at <= now() ")
               + (incidentId ? "AND incident_id = $1 " : "") + "ORDER BY raised_at DESC, alarm_id DESC",
               incidentId ? [incidentId] : []);

export const incidents = () =>
  query<IncidentRecord>("SELECT incident_id, region, opened_at, " + ISO("closed_at") + " AS closed_at, fault_class, fault_site, "
                        + "probable_cause, evidence, outside_cause, priority, sites_affected, plan, status, "
                        + "dispatch_id, technician FROM incidents ORDER BY opened_at DESC");

export async function incident(id: string): Promise<IncidentRecord | null> {
  return (await incidents()).find((i) => i.incident_id === id) ?? null;
}

/** The next incident number, past every one the history or the alarm board has used. */
export async function nextIncidentId(): Promise<string> {
  const [row] = await query<{ n: number }>(
    "SELECT COALESCE(MAX(split_part(id, '-', 2)::int), 24000) + 1 AS n FROM ("
    + "SELECT incident_id AS id FROM incidents UNION SELECT incident_id FROM alarms) ids "
    + "WHERE id ~ '^INC-[0-9]+$'");
  return `INC-${row.n}`;
}

export async function raise(incidentId: string, list: Omit<Alarm, "alarm_id" | "incident_id" | "raised_at" | "cleared">[],
                            spacingSeconds = 1): Promise<void> {
  for (const [i, a] of list.entries()) {
    await pool.query(
      "INSERT INTO alarms (incident_id, site_id, raised_at, severity, alarm_type, managed_object, detail) "
      + "VALUES ($1, $2, now() + make_interval(secs => $3), $4, $5, $6, $7)",
      [incidentId, a.site_id, i * spacingSeconds, a.severity, a.alarm_type, a.managed_object, a.detail]);
  }
}

export async function clear(incidentId?: string): Promise<void> {
  await pool.query("UPDATE alarms SET cleared = true WHERE NOT cleared"
                   + (incidentId ? " AND incident_id = $1" : ""), incidentId ? [incidentId] : []);
}
