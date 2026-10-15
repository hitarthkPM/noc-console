import "server-only";

import type { Run } from "@/lib/types";

/**
 * The ONLY code that talks to Meridian, and only to run its fault agent — on this app's own key
 * (`MERIDIAN_KEY`, from the agent's Invoke page), so every run reads "NOC console" in Meridian.
 * The network map and incident history are this app's own database, which Meridian reads itself.
 */

export const AGENT = "network";

export class MeridianError extends Error {
  constructor(message: string, readonly status = 0) { super(message); }
}

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new MeridianError(`${name} is not set — see .env.example`);
  return value;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${setting("MERIDIAN_URL").replace(/\/+$/, "")}${path}`, {
      method, cache: "no-store",
      headers: { authorization: `Bearer ${setting("MERIDIAN_KEY")}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new MeridianError("Meridian could not be reached.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new MeridianError(data.message ?? `Meridian answered ${response.status}`, response.status);
  return data as T;
}

/**
 * The run id an incident's agent run gets. Chosen here, not by Meridian, so the ticket can watch
 * its run from the first second (a start answers only once the run pauses or ends) and a second
 * start for the same burst is refused rather than run twice. The burst's first alarm time is in it
 * so a new database that reuses an incident number still gets a new run.
 */
export function runIdFor(incidentId: string, openedAt: string): string {
  return `noc-${incidentId}-${Math.floor(new Date(openedAt).getTime() / 1000).toString(36)}`;
}

export async function startRun(runId: string, inputs: Record<string, unknown>): Promise<void> {
  await call("POST", `/api/agents/${AGENT}/runs`, { inputs, run_id: runId });
}

/** `null` while Meridian has no such run yet — the start is still on its way. */
export async function readRun(runId: string): Promise<Run | null> {
  try {
    return await call<Run>("GET", `/api/agents/${AGENT}/runs/${encodeURIComponent(`${AGENT}-${runId}`)}`);
  } catch (error) {
    if (error instanceof MeridianError && error.status === 404) return null;
    throw error;
  }
}
