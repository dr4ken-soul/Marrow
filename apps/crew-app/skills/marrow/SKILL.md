---
name: marrow
description: Use compiled Marrow SCXML and MCP artifacts to inspect target drift and Guardrail alerts; the watcher reads the live drift reports from the Marrow deployment through this app's own backend.
always: false
triggers: marrow, statechart, scxml, mcp, guardrail, drift
---

# Marrow watcher guidance

When asked about compiled targets:
1. Read the target's compiled SCXML states and guarded transitions.
2. Report DOM drift against the compiled anchors.
3. Treat every guarded transition as requiring explicit human approval.
4. Never approve a guarded transition autonomously.

## Drift check

The drift check runs a real Playwright crawl of every compiled target and compares the live accessibility tree with the anchors captured at compile time. Two routes expose it:

- `GET /apps/marrow-watcher/api/drift` on the local Crew gateway, proxied to the Marrow deployment by this app's backend.
- `GET /apps/marrow-watcher/api/crons/marrow-drift-check`, the same check on the route the 30 minute cron calls.

Each report carries the run id, the target name, the number of checked anchors, the missing anchor names, and whether the target drifted. Report every drifted run to the user with its target name and the missing anchor names, and emit a `guardrail_alert` event for it. Never approve a guarded transition.

## Where the data comes from

This app has no mock telemetry. The backend proxies the Marrow deployment's own `/api/runs`, `/api/drift` and `/api/crew-events` routes. The deployment it reads is the public one unless an operator sets `MARROW_API_URL` or writes a base URL to `$KIROCREW_HOME/marrow/api-base`.
