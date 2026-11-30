# NOC Console — a mock Network Operations Centre over Meridian

The operator's own service-assurance screen for a demo network (Hyderabad: three aggregation hubs,
ten cell sites). Simulating a fault raises its alarm burst here and hands it to Meridian's
**Network Fault Resolution** agent, which diagnoses it, waits for the NOC engineer's approval in
Meridian, and — when a site visit is needed — calls **Technician Dispatch**, whose plan is approved
in Meridian too. Each step shows under the network as it happens; the finished incident is written
back to this app's database by the agent itself.

- **Network** — the hubs and their sites, the current incident's steps, *Simulate a fault*, *Clear all alarms*.
- **Incidents** — the incident history, newest first.

## The database is this app's, and Meridian reads it too

| Table | Who uses it |
|---|---|
| `sites`, `incidents`, `technicians`, `dispatches` | Meridian's agents, over its database connection ("NOC operations", read-write) — and this app reads them |
| `alarms` | this app only (the alarm burst a simulation raises) |

`db/schema.sql` and `db/seed.sql` create and fill it. `meridian/noc-remediation-runbook.md` is the
runbook uploaded to Meridian's Knowledge.

## Run it locally

```bash
cp .env.example .env.local          # then fill MERIDIAN_PRIVATE_KEY and NOC_DATABASE_URL
echo "NOC_DB_PASSWORD=$(openssl rand -hex 18)" > .env   # the local Postgres' password
docker compose up -d                # Postgres on :5450, created from db/
npm install
npm run dev                         # http://localhost:3006
```

The key pair — its public half goes on Network Fault Resolution's Invoke → Add a system → "NOC console"
(Client ID `noc-console`):

```bash
openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt > private.pem
openssl pkey -in private.pem -pubout      # the PUBLIC key — paste it in Meridian
```
Put the private key in `MERIDIAN_PRIVATE_KEY` (its line breaks as they are, or as `\n`) and delete
the file. Or press **Generate a key pair** in Meridian's Add a system and use the file it downloads.

## Deploy (Vercel)

Import this repo into Vercel (framework auto-detected), set the five variables in `.env.example` —
both Meridian URLs to the console's public https address, `NOC_DATABASE_URL` to a hosted Postgres
that the Meridian installation can reach as well — and deploy — with a key pair of its own for that installation, never the laptop's. Agent runs can take minutes, so the
simulate route is allowed 300 s (`maxDuration`).

## How it talks to Meridian

Only `src/lib/meridian.ts`, from the server, as this app's own calling system: every call carries a
5-minute token signed with its private key.

| Call | Meridian route |
|---|---|
| start the fault agent | `POST /api/agents/network/runs` `{inputs, run_id}` — the run id is chosen here (`noc-<incident>-<time>`), so the screen watches it from the first second |
| how the run is going | `GET /api/agents/network/runs/{id}` → `{status, returns, waiting[]}` |
