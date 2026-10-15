import { AutoRefresh } from "@/components/auto-refresh";
import { Priority, faultName } from "@/components/badges";
import * as db from "@/lib/db";

export const dynamic = "force-dynamic";

/** Every incident in the NOC's history — what Meridian's fault agent wrote, newest first. */
export default async function Incidents() {
  const history = await db.incidents();
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-panel">
      <AutoRefresh />
      <div className="flex items-baseline gap-3 px-4 py-3">
        <h1 className="text-sm font-semibold">Incidents</h1>
        <span className="text-xs text-muted">{history.length} · newest first</span>
      </div>
      <table className="grid-table">
        <thead>
          <tr>{["Incident", "Opened", "Priority", "Fault", "Fault site", "Sites", "Probable cause", "Technician", "Status"].map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {history.length === 0 ? (
            <tr><td colSpan={9} className="text-faint">No incidents yet.</td></tr>
          ) : history.map((i) => (
            <tr key={`${i.incident_id}-${i.closed_at}`}>
              <td className="font-mono text-xs text-act">{i.incident_id}</td>
              <td className="font-mono text-xs text-muted">{i.opened_at.replace("T", " ").slice(0, 16)}</td>
              <td><Priority value={i.priority} /></td>
              <td className="text-xs">{faultName(i.fault_class)}</td>
              <td className="font-mono text-xs">{i.fault_site ?? "—"}</td>
              <td className="text-xs text-muted">{i.sites_affected ?? "—"}</td>
              <td className="max-w-sm text-xs text-muted">{i.probable_cause ?? "—"}</td>
              <td className="text-xs text-muted">{i.technician ?? "—"}</td>
              <td className="text-xs">{i.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
