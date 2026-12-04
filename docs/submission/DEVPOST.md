# Devpost: Marrow — Compile any API-less web interface into a formal statechart and typed MCP server

**Track:** Frankenstein · **Bonus targets:** Best Kiro Crew App, Best Demo, Blog Prize, Social Blitz
**Live:** https://marrow-iota.vercel.app · **Repo:** https://github.com/dr4ken-soul/Marrow

## The problem

Most legacy internal portals have no API. Only a DOM. An AI agent asked to "release the hold on container GLNX7014458" has to guess at a screenshot: which table row, which button, what state it just entered, and whether the click it is about to make is destructive. Vision-based clicking fails in production for three reasons: it cannot name a control, it cannot prove the state transition happened, and it cannot tell a cancel button from a void button.

Marrow compiles that DOM into something an agent can reason about: a **W3C SCXML statechart**, an **EARS specification**, a **typed MCP server**, and a **Kiro Power**. Every transition is discovered by a real browser, every invariant is checked with property-based testing, and every destructive action is stopped by a human approval gate.

## What it does

1. **Extract** — Playwright crawls the live target, captures the accessibility surface, and derives **role + accessible-name locators** (`role=button[name="Void Manifest"]`, with ancestor scoping for repeated names such as four "Inspect" buttons). Data attributes are kept only as a fallback.
2. **Compile** — The crawl becomes a deterministic SCXML statechart plus EARS requirements. Optional Groq enrichment adds semantic labels without ever touching locators.
3. **Verify** — `fast-check` property tests assert four invariants: state reachability, no dead-end traps, Guardrail preservation, and input-schema bounds.
4. **Execute** — A live MCP JSON-RPC runner drives the target in a real browser session. It validates arguments against the compiled JSON Schema *before* launching a browser, fills the real controls, re-reads them, synchronises to the source state, and reports the **observed DOM state** rather than the compiled destination.
5. **Export** — Every run produces a zip with `server.ts`, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, `plugin.json` (Kiro Power), `SKILL.md`, `tsconfig.json` and a README. The generated server is typechecked and its generated PBT suite is executed before it is handed over.
6. **Watch** — A native **Kiro Crew app** (`@kirocrew/app-sdk`) runs scheduled DOM drift checks against compiled targets and surfaces Guardrail alerts, with a sidebar badge for pending approvals.

## Using Kiro: specs, steering, hooks, PBT, MCP, Crew

- **Specs, not vibes.** `/.kiro/specs/` holds the EARS requirements (`WHEN ... THEN ... SHALL ...`) that the compiler then emits mechanically from the crawled statechart. The spec is an input to the build, not a document written after it.
- **Steering documents.** `/.kiro/steering/` encodes the architecture decisions (deterministic compiler core, server-only LLM enrichment, browser ownership boundary) so every agent working in the repo inherits the same constraints.
- **Save hooks.** `/.kiro/hooks/` runs the policy and audit checks on save, so a change that would weaken the Guardrail or leak a secret is caught before it lands.
- **Property-based testing found the real bugs.** `fast-check` caught a trapped-cycle statechart that every unit test passed, a PBT generator that emitted an empty required field, and a dead-end invariant that walked the graph in the wrong direction.
- **MCP + Kiro Powers.** Each compiled target exports a typed MCP server and a `plugin.json` Kiro Power manifest, so an agent in Kiro can call the portal through formal state transitions instead of screenshots.
- **Kiro Crew.** The Marrow Watcher app installs with one command (`kirocrew app install https://github.com/dr4ken-soul/Marrow.git --ref main --subdirectory apps/crew-app`), registers a watcher agent, a skill, and a 30 minute drift cron, and reads the same live telemetry as the web workbench.

## Guardrail Interceptor

Destructive controls (`void`, `delete`, `revoke`, `purge`, `pay`, `transfer`) are classified from the accessibility tree, flagged as Guard Amber in the SCXML, and blocked in the runner with `409 GUARDRAIL_APPROVAL_REQUIRED`. The refusal names the **selector** and the **consequence**. The approval token is explicit (`VOID`), and no automated path ever grants it. The crew watcher reports every alert with the same selector and consequence, and never approves one.

## Live walkthrough: Berth

`/specimen` is a freight and customs dispatch portal with zero REST endpoints: conditional modals, a two-step manifest wizard, a hold-release flow that requires an inspector note, and a destructive `Void Manifest` action. It is the compile target for every demo in the video.

## Why this is Frankenstein

Three worlds, stitched into one pipeline: a browser accessibility tree (Playwright), a formal state machine (W3C SCXML), and generative verification (fast-check), packaged into the two surfaces Kiro actually ships (MCP servers and Crew apps).
