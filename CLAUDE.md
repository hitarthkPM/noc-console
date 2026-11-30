@AGENTS.md

# NOC Console (mock operator system)

See `README.md`. Rules this app keeps:

- **Only `src/lib/meridian.ts` talks to Meridian**, server-side, as this app's own calling system (a key
  pair; a 5-minute token signed per call). Never from a client component; the private key never reaches the browser.
- **The database is the operator's**: Meridian's agents read and write `sites`, `incidents`,
  `technicians`, `dispatches` over their own connection; `alarms` is this app's alone.
- **It must not look like Meridian** (on instruction): IBM Plex, banded tables, its own palette —
  never Meridian's Inter look or its components.
- Keep it small: the Network tab (hubs, the current incident's steps, Simulate, Clear) and the
  Incidents tab. No alarm board, no ticket page, no end-of-incident summary (removed on instruction).
