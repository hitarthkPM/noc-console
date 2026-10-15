import { HeartPulse } from "lucide-react";

import { AutoRefresh } from "@/components/auto-refresh";
import { Workspace } from "@/components/simulate-panel";
import * as db from "@/lib/db";
import { SCENARIOS } from "@/lib/scenarios";
import { openIncidents } from "@/lib/tickets";
import type { Alarm, Site } from "@/lib/types";

export const dynamic = "force-dynamic";

type State = "down" | "degraded" | "risk" | "ok";

const TILE: Record<State, string> = {
  down: "border-down/60 bg-down-soft",
  degraded: "border-warn/60 bg-warn-soft",
  risk: "border-warn/40 bg-warn-soft/60",
  ok: "border-line bg-raised",
};
const DOT: Record<State, string> = { down: "bg-down", degraded: "bg-warn", risk: "bg-warn", ok: "bg-ok" };
const WORD: Record<State, string> = { down: "Down", degraded: "Degraded", risk: "At risk", ok: "On air" };

/** A site is down on a Critical alarm, degraded on any other; a cell behind an alarming hub is at risk. */
function stateOf(site: Site, standing: Alarm[]): State {
  const own = standing.filter((a) => a.site_id === site.site_id);
  if (own.some((a) => a.severity === "Critical")) return "down";
  if (own.length) return "degraded";
  if (site.upstream_node && standing.some((a) => a.site_id === site.upstream_node)) return "risk";
  return "ok";
}

export default async function NetworkPage() {
  const [sites, standing, open] = await Promise.all([
    db.sites(), db.alarms().then((all) => all.filter((a) => !a.cleared)), openIncidents(),
  ]);
  const states = new Map(sites.map((s) => [s.site_id, stateOf(s, standing)]));
  const hubs = sites.filter((s) => s.kind === "hub");
  const cells = sites.filter((s) => s.kind === "cell");
  const onAir = cells.filter((s) => states.get(s.site_id) !== "down").length;
  const subscribersHit = cells.filter((s) => states.get(s.site_id) === "down").reduce((n, s) => n + s.subscribers, 0);

  return (
    <Workspace scenarios={SCENARIOS.map(({ key, title, summary }) => ({ key, title, summary }))}
               current={open[0]?.incident_id ?? null}>
      <AutoRefresh />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="Cell sites on air" value={`${onAir} / ${cells.length}`} tone={onAir < cells.length ? "down" : "ok"} />
          <Kpi label="Standing alarms" value={String(standing.length)} tone={standing.length ? "warn" : "ok"} />
          <Kpi label="Open incidents" value={String(open.length)} tone={open.length ? "warn" : "ok"} />
          <Kpi label="Subscribers off air" value={subscribersHit.toLocaleString("en-IN")} tone={subscribersHit ? "down" : "ok"} />
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          {hubs.map((hub) => {
            const hubState = states.get(hub.site_id)!;
            return (
              <div key={hub.site_id} className={`rounded-lg border p-3 ${TILE[hubState]}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs text-muted">{hub.site_id}</p>
                    <p className="text-sm font-semibold">{hub.name}</p>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    <span className={`h-2 w-2 rounded-full ${DOT[hubState]}`} />{WORD[hubState]}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {cells.filter((c) => c.upstream_node === hub.site_id).map((cell) => {
                    const s = states.get(cell.site_id)!;
                    return (
                      <div key={cell.site_id} className={`rounded-md border px-2.5 py-2 ${TILE[s]}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs">{cell.site_id}</span>
                          <span className={`h-2 w-2 rounded-full ${DOT[s]}`} title={WORD[s]} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted" title={cell.name}>{cell.name}</p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-faint">
                          {cell.subscribers.toLocaleString("en-IN")} subs
                          {cell.emergency_services && <HeartPulse className="h-3 w-3 text-down" aria-label="Emergency services" />}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

    </Workspace>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone: "ok" | "warn" | "down" }) {
  const color = { ok: "text-ok", warn: "text-warn", down: "text-down" }[tone];
  return (
    <div className="rounded-lg border border-line bg-panel px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
