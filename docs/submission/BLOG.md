# Compiling API-less Web Apps into Verified MCP Servers with SCXML, fast-check PBT, and Kiro Crew (Kiroween 2026)

**This post is part of my Kiroween 2026 submission: Marrow.**

Most enterprise portals that still matter have no API. They have a DOM. That is fine for a human with a screen reader, and terrible for an AI agent that has to *prove* what it did.

## Why vision-based clicking fails in production

The usual agent recipe is "look at a screenshot, find the button, click it". It breaks in three ways:

1. **It cannot name a control.** A screenshot has no accessible name, no role, and no stable identity. Two rows can both say "Inspect".
2. **It cannot prove the transition.** After a click, did the page actually change state, or did it fail a validation rule and stay exactly where it was? A screenshot diff cannot answer that.
3. **It cannot tell "Cancel" from "Void".** Destructive controls look like every other button until you click them.

Marrow replaces all three with formal artifacts.

## Stitching three worlds together

- **Playwright's accessibility tree** gives every control a role and an accessible name. Marrow derives locators as `role=button[name="Void Manifest"]` and disambiguates repeated names with an ancestor scope (`role=row[name*="BRTH1100236"] >> role=button[name="Inspect"]`).
- **W3C SCXML** turns those controls into a statechart: states, events, transitions, and a `cond="marrow.approved"` guard on every destructive edge. The statechart is the contract an agent reasons about.
- **fast-check** fuzzes that statechart against four invariants: reachability, no dead-end traps, Guardrail preservation, and input-schema bounds.

## How Kiro specs, steering and save hooks caught statechart bugs

The statechart is generated, but the *requirements* are specs. `/.kiro/specs/` holds EARS statements (`WHEN the target enters ManifestWizardStep1 THEN the SHALL ...`); `/.kiro/steering/` records the architecture rules; `/.kiro/hooks/` runs the policy checks on save.

Property-based testing is where the real bugs lived. Three examples from this build:

- A **trapped cycle** (A → B → C → B with no path home) passed every unit test because the dead-end invariant walked the graph in the wrong direction. `fast-check` found it in seconds.
- The PBT **argument generator** emitted `""` for a field with `minLength: 1`, so the verifier was failing on values the generator was never supposed to produce.
- The **drift checker** compared every state's anchors against a single live page, so every wizard control looked "missing" whenever the target was on the ledger - a false positive that only appeared when it ran against the real app.

## Packaging the output: MCP, Kiro Powers, and the Crew app

Each compile emits a zip containing a typed MCP server (`server.ts` using `@modelcontextprotocol/sdk`), the SCXML document, the EARS spec, the PBT suite, and `plugin.json` - a Kiro Power manifest. The generated server is verified before delivery: it is typechecked with `tsc` and its generated property tests are executed.

The Kiro Crew app (`apps/crew-app`) closes the loop. It installs with:

```bash
kirocrew app install https://github.com/dr4ken-soul/Marrow.git --ref main --subdirectory apps/crew-app
```

and registers a watcher agent, a skill, and a 30 minute cron that re-checks compiled targets for UI drift and reports Guardrail alerts with the selector and consequence - never approving one.

## Live walkthrough

`/specimen` is the Berth dispatch portal: a DOM-only freight and customs system with a two-step manifest wizard, a hold-release flow, and a destructive void action. The demo compiles it live, runs the MCP tools against it, and shows the Guardrail Interceptor refusing `void_manifest` until a human approves.

## What I would do next

- Compile real internal portals instead of a specimen, and measure how much of the statechart the compiler can infer without a human.
- Move the drift check from "anchors present" to "SCXML invariants still hold" so a UI change that breaks a *transition* is caught, not just a control that disappeared.
- Publish the compiled statecharts as a registry so agents can find a verified model of a portal instead of crawling it again.

#Kiroween2026 #KiroweenHackathon26
