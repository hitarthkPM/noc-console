export type Severity = "Critical" | "Major" | "Minor" | "Warning";

export interface Site {
  site_id: string;
  name: string;
  region: string;
  kind: "cell" | "hub";
  upstream_node: string | null;
  emergency_services: boolean;
  subscribers: number;
  battery_hours: string | null;
}

export interface Alarm {
  alarm_id: string;
  incident_id: string;
  site_id: string;
  raised_at: string;
  severity: Severity;
  alarm_type: string;
  managed_object: string;
  detail: string;
  cleared: boolean;
}

/** A finished incident, as Meridian's fault agent records it (or as history had it). */
export interface IncidentRecord {
  incident_id: string;
  region: string;
  opened_at: string;
  closed_at: string;
  fault_class: string | null;
  fault_site: string | null;
  probable_cause: string | null;
  evidence: string | null;
  outside_cause: string | null;
  priority: string | null;
  sites_affected: number | null;
  plan: string | null;
  status: string;
  dispatch_id: string | null;
  technician: string | null;
}

/** What Meridian says about one run (`GET /api/agents/{agent}/runs/{id}`). */
export interface Run {
  activity_id: string;
  status: "running" | "waiting_for_approval" | "completed" | "hitl_rejected" | "failed";
  returns?: Record<string, unknown> | null;
  waiting?: { title: string; approvals_url?: string }[];
  message?: string;
}

/** One ticket as the incident page shows it: its alarms, the agent's run, and the record. */
export interface Ticket {
  incident_id: string;
  opened_at: string;
  sites: string[];
  alarms: Alarm[];
  cleared: boolean;
  run: Run | null;
  /** Meridian could not be asked; the run state may be behind. */
  stale?: boolean;
  record: IncidentRecord | null;
}
