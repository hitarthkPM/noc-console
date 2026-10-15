"use client";

import { BellOff, Cable, RadioTower, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Process } from "@/components/process";
import type { Scenario } from "@/lib/scenarios";

const ICONS: Record<string, typeof Cable> = { "fibre-cut": Cable, "mains-failure": Zap, "radio-fault": RadioTower };

type Choice = Pick<Scenario, "key" | "title" | "summary">;

/**
 * The Network tab's working area: the network (server-rendered, passed in), the current incident's
 * steps under it, and the panel that raises a fault or clears the alarms — all on one screen.
 */
export function Workspace({ children, scenarios, current }: {
  children: React.ReactNode; scenarios: Choice[]; current: string | null;
}) {
  const router = useRouter();
  const [incident, setIncident] = useState<string | null>(current);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function post(url: string, body: unknown): Promise<Record<string, string> | null> {
    const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
                                        body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setError(data.message ?? `The console answered ${response.status}`); return null; }
    return data;
  }

  async function simulate(key: string) {
    setBusy(key); setError(null);
    const data = await post("/api/simulate", { scenario: key });
    if (data?.incident_id) setIncident(data.incident_id);
    setBusy(null);
    router.refresh();
  }

  async function clearAll() {
    setBusy("clear"); setError(null);
    await post("/api/clear", {});
    setIncident(null);
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        {children}
        {incident && <Process key={incident} incidentId={incident} />}
      </div>

      <aside>
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Simulate a fault</h2>
          <div className="mt-3 space-y-2">
            {scenarios.map((s) => {
              const Icon = ICONS[s.key] ?? Cable;
              return (
                <button key={s.key} disabled={busy !== null} onClick={() => simulate(s.key)}
                        className="flex w-full items-start gap-3 rounded-md border border-line bg-raised p-3 text-left hover:border-act disabled:opacity-50">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-act" />
                  <span>
                    <span className="block text-sm font-medium">{busy === s.key ? "Raising alarms…" : s.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">{s.summary}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button disabled={busy !== null} onClick={clearAll}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-act px-3 py-2.5 text-sm font-semibold text-page hover:brightness-110 disabled:opacity-50">
            <BellOff className="h-4 w-4" />
            {busy === "clear" ? "Clearing…" : "Clear all alarms"}
          </button>
          {error && <p className="mt-2 text-xs text-down">{error}</p>}
        </section>
      </aside>
    </div>
  );
}
