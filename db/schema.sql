-- The NOC system's database. Three tables:
--   sites      the network map: every cell site and the aggregation hub it hangs off
--   incidents  the incident history; Meridian's fault agent reads past cases and writes each
--              finished incident here once, with its final state
--   alarms     the alarm board; this app's own, never shown to Meridian

CREATE TABLE sites (
    site_id             text PRIMARY KEY,
    name                text NOT NULL,
    region              text NOT NULL,
    kind                text NOT NULL CHECK (kind IN ('cell', 'hub')),
    upstream_node       text,
    emergency_services  boolean NOT NULL DEFAULT false,
    subscribers         integer NOT NULL DEFAULT 0,
    battery_hours       numeric(4, 1),
    lat                 numeric(8, 5),
    lon                 numeric(8, 5)
);

-- ⚠️ No primary key on purpose: ▶ Play of one of the agent's samples records the same incident id
-- every time it runs, and a demo's history should take the repeat rather than fail the run.
CREATE TABLE incidents (
    incident_id     text NOT NULL,
    region          text NOT NULL,
    opened_at       text NOT NULL,
    closed_at       timestamptz NOT NULL DEFAULT now(),
    fault_class     text,
    fault_site      text,
    probable_cause  text,
    evidence        text,
    outside_cause   text,
    priority        text,
    sites_affected  integer,
    plan            text,
    status          text NOT NULL DEFAULT 'Resolved',
    dispatch_id     text,
    technician      text
);

CREATE TABLE alarms (
    alarm_id        bigserial PRIMARY KEY,
    incident_id     text NOT NULL,
    site_id         text NOT NULL,
    raised_at       timestamptz NOT NULL DEFAULT now(),
    severity        text NOT NULL CHECK (severity IN ('Critical', 'Major', 'Minor', 'Warning')),
    alarm_type      text NOT NULL,
    managed_object  text NOT NULL,
    detail          text NOT NULL,
    cleared         boolean NOT NULL DEFAULT false
);

CREATE INDEX alarms_incident ON alarms (incident_id);
CREATE INDEX incidents_region_opened ON incidents (region, opened_at DESC);
CREATE INDEX incidents_id ON incidents (incident_id);

-- The field force: who can be sent, and every dispatch filed. Meridian's Technician Dispatch reads
-- the roster and files each dispatch here.
CREATE TABLE technicians (
    name                 text PRIMARY KEY,
    certified_job_types  text[] NOT NULL,
    daily_jobs           integer NOT NULL DEFAULT 0,
    distance_km          double precision NOT NULL,
    phone                text
);

CREATE TABLE dispatches (
    dispatch_id  text PRIMARY KEY,
    job_id       text NOT NULL,
    technician   text,
    plan         text,
    filed_at     timestamptz NOT NULL DEFAULT now()
);
