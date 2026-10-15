const SEVERITY: Record<string, string> = {
  Critical: "bg-down-soft text-down",
  Major: "bg-warn-soft text-warn",
  Minor: "bg-raised text-muted",
  Warning: "bg-raised text-muted",
};

export function Severity({ value }: { value: string }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${SEVERITY[value] ?? SEVERITY.Minor}`}>{value}</span>;
}

export function Priority({ value }: { value: string | null | undefined }) {
  if (!value) return null;
  const tone = value === "P1" ? "bg-down-soft text-down" : "bg-warn-soft text-warn";
  return <span className={`rounded px-1.5 py-0.5 font-mono text-xs font-semibold ${tone}`}>{value}</span>;
}

const FAULT: Record<string, string> = {
  fibre_cut: "Fibre cut",
  power_failure: "Power failure",
  radio_fault: "Radio fault",
};

export const faultName = (value: string | null | undefined) => (value ? FAULT[value] ?? value : "—");

/** India time, to the second — the same clock the alarm board runs on. */
export function when(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
    second: "2-digit", hour12: false,
  }).format(new Date(iso));
}
