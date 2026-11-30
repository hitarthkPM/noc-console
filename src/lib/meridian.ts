import "server-only";

import { importPKCS8, SignJWT } from "jose";

import type { Run } from "@/lib/types";

/**
 * The ONLY code that talks to Meridian, and only to run its fault agent — as this app's own calling
 * system, so every run reads "NOC console" in Meridian. ⚠️ Since 21 Nov 2026 a system proves itself
 * with a KEY PAIR (the `usk_` key is gone): every call carries a short token signed with this app's
 * PRIVATE key (`MERIDIAN_PRIVATE_KEY`); Meridian holds only the public half, added under the agent's
 * Invoke → Callers → Add a system, which also gives the Client ID (`MERIDIAN_CLIENT_ID`).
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

const base = () => setting("MERIDIAN_URL").replace(/\/+$/, "");

let privateKey: Promise<CryptoKey> | null = null;

/**
 * This app's token for ONE call, as Meridian's Invoke page → Sign a token shows: `iss` = `sub` = the
 * Client ID, `aud` = the console's own address (its `MERIDIAN_URL`), `iat` and `exp` from one clock
 * reading — Meridian refuses a token that lives longer than 300 s. ES256, the key Meridian's
 * "Generate a key pair" makes. The PEM may be pasted with real line breaks or `\n`.
 */
async function systemToken(): Promise<string> {
  privateKey ??= importPKCS8(setting("MERIDIAN_PRIVATE_KEY").replace(/\\n/g, "\n"), "ES256");
  const id = setting("MERIDIAN_CLIENT_ID");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256" })
    .setIssuer(id).setSubject(id).setAudience(base())
    .setIssuedAt(now).setExpirationTime(now + 300)
    .sign(await privateKey);
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${base()}${path}`, {
      method, cache: "no-store",
      headers: { authorization: `Bearer ${await systemToken()}`, "content-type": "application/json" },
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
