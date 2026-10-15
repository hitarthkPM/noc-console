# NOC remediation runbook

How the NOC diagnoses and fixes the three fault types that take cell sites down. Every proposed fix
is a recommendation to the NOC engineer on shift; nothing is applied until the engineer approves it.

General rules for every fault:
- A site that serves emergency services (hospital zones) is never taken out of service on purpose. If
  it is in the affected area, it is restored or protected first.
- Every change states how it is reverted.
- The blast radius — which sites and how many subscribers are affected — is stated in the plan.

## fibre_cut — loss of transport on an aggregation ring

**Signature alarms:** `LOS` (loss of signal) or `Link down` on an aggregation hub port, followed within
seconds by `S1 link down` / `Cell unavailable` on several cell sites that hang off that hub. The cell
sites themselves show no power or radio alarms.

**First checks:**
1. Confirm every alarming cell site has the same upstream hub in the network map.
2. Check the hub's port alarm came first.
3. Look for road works, trenching, construction or storms near the ring route.

**Remote fix:** switch the ring's traffic to the microwave protection path at the hub. Protect any
emergency-services site first.

**Rollback:** switch traffic back to the fibre path once the splice is OTDR-tested; if the protection
path itself degrades, revert to the last saved hub configuration.

**Crew needed:** yes — fibre splicing team. **Crew job type:** `fiber_repair`.
**Typical restore:** 3–5 hours for the splice; service on protection within 15 minutes.

## power_failure — mains failure at a hub or site

**Signature alarms:** `Mains failure` and `On battery` / `Rectifier on battery` at a hub, then
`Battery discharge` / `Low battery voltage` as time passes. Sites behind the hub stay up until the
hub's batteries run low.

**First checks:**
1. Note the hub's battery autonomy (hours) from the network map.
2. Look for a utility outage notice, planned shutdown or grid disturbance in the area.
3. Note if more than one hub lost mains at the same time (a grid-wide event).

**Remote fix:** put capacity layers on cell sleep at the sites behind the hub to stretch battery
time; keep the coverage layer and any emergency-services site at full power.

**Rollback:** wake the capacity layers once mains returns or the generator is running.

**Crew needed:** yes — generator deployment. **Crew job type:** `power_generator`.
**Typical restore:** generator on site within 2 hours; mains return depends on the utility.

## radio_fault — a degraded sector at one site

**Signature alarms:** `VSWR high` (above 2.0), `Cell unavailable`, `RRU fault` or `PA over-temperature`
on ONE sector of ONE site; neighbouring sectors and sites are normal.

**First checks:**
1. Confirm only one sector is affected.
2. Check recent weather — rain and wind cause connector water ingress and feeder damage.
3. Look for the same sector failing before (a repeat points to hardware).

**Remote fix:** lock the affected sector and restart its RRU; if VSWR stays high after the restart,
keep the sector locked so neighbours absorb the traffic.

**Rollback:** unlock the sector and restore its stored parameters.

**Crew needed:** no — the remote restart comes first. Yes only when past incidents show the SAME
sector at the SAME site failing before (a repeat points to hardware). **Crew job type:** `rf_repair`
when needed.
**Typical restore:** remote restart in 10 minutes; RF crew within 24 hours.
