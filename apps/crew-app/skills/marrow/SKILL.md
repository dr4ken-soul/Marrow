---
name: marrow
description: Use compiled Marrow SCXML and MCP artifacts to inspect target drift and Guardrail alerts.
triggers: [marrow, statechart, scxml, mcp, guardrail, drift]
always: false
---

# Marrow watcher guidance

When asked about compiled targets:
1. Read the target's compiled SCXML states and guarded transitions.
2. Report DOM drift against the compiled anchors.
3. Treat every guarded transition as requiring explicit human approval.
4. Never approve a guarded transition autonomously.
