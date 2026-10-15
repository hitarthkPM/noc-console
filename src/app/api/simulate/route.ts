import { after } from "next/server";

import * as db from "@/lib/db";
import { MeridianError, runIdFor, startRun } from "@/lib/meridian";
import { SCENARIOS } from "@/lib/scenarios";
import { burstText, local } from "@/lib/tickets";

/**
 * `POST /api/simulate` `{scenario}` — raise a fault's alarm burst, open its incident, and hand it
 * to Meridian's fault agent. The alarms are written a second apart, as the element managers send
 * them; the agent is started once this answers (`after`), because a start is held until the run
 * first waits for the NOC engineer — the ticket page watches the run meanwhile.
 */
export const maxDuration = 300;

const REGION = "Hyderabad";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const scenario = SCENARIOS.find((s) => s.key === body?.scenario);
  if (!scenario) return Response.json({ message: "No such scenario." }, { status: 404 });

  const incidentId = await db.nextIncidentId();
  await db.raise(incidentId, scenario.alarms);
  const burst = await db.alarms(incidentId, { includeComing: true });
  const openedAt = burst[burst.length - 1].raised_at;

  // A site is booked for a crew from half an hour after the fault, for four hours.
  const windowStart = new Date(Date.now() + 30 * 60 * 1000);
  const windowEnd = new Date(windowStart.getTime() + 4 * 60 * 60 * 1000);
  const iso = (d: string | Date) => local(d).replace(" ", "T");

  after(async () => {
    try {
      await startRun(runIdFor(incidentId, openedAt), {
        incident_id: incidentId,
        region: REGION,
        opened_at: iso(openedAt),
        alarms: burstText(burst),
        access_window_start: iso(windowStart),
        access_window_end: iso(windowEnd),
      });
    } catch (error) {
      // The ticket reads the run's state from Meridian, so a start that failed shows there.
      console.error(`starting the fault agent for ${incidentId}:`,
                    error instanceof MeridianError ? error.message : error);
    }
  });
  return Response.json({ incident_id: incidentId });
}
