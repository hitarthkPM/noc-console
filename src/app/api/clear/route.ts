import * as db from "@/lib/db";

/** `POST /api/clear` `{incident_id?}` — the fault is fixed: its alarms clear (all of them, with no id). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  await db.clear(typeof body?.incident_id === "string" ? body.incident_id : undefined);
  return Response.json({ ok: true });
}
