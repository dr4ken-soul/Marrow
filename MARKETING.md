# MARKETING.md — Marrow (Kiroween 2026 Submission Plan)

## Submission Identity

- **Project Name:** Marrow
- **Tagline:** Compile any API-less web interface into a formal statechart and typed MCP server.
- **Primary Category:** **Frankenstein** ($5,000 category / $30,000 1st Place Overall)
- **Bonus Prizes Targeted:**
  - **Best Kiro Crew App** ($1,000)
  - **Best Demo** ($1,000)
  - **Bonus Blog Prize** (2,000 Kiro credits)
  - **Social Blitz Prize** (3-month Kiro Pro+)
- **Deadline:** Friday, December 4, 2026 at 2:00 PM Pacific Time (11:00 PM GMT+1)

---

## Kiroween 2026 Submission Requirements Checklist

- [ ] Public GitHub repository (NOT GitLab or BitBucket)
- [ ] Standard MIT `LICENSE` visible in GitHub repository **About** sidebar
- [ ] `/.kiro/` directory committed at repo root (`specs/`, `steering/`, `hooks/`) — **NOT in `.gitignore`**
- [ ] Public live HTTPS URL for judges to test `/`, `/workbench`, `/specimen`, and `/exports/[id]`
- [ ] Public YouTube demo video (**strictly under 3:00**, no copyrighted music/trademarks)
- [ ] Detailed Kiro usage write-up on Devpost covering:
  - Kiro IDE + CLI + Kiro Crew (`@kirocrew/app-sdk`)
  - Spec-driven EARS development (`/.kiro/specs/`) vs vibe coding
  - Steering documents (`/.kiro/steering/`)
  - Agent save hooks (`/.kiro/hooks/`)
  - Property-Based Testing (`fast-check` finding real state invariants & regressions)
  - MCP & Kiro Powers (`plugin.json` output)
- [ ] Social Blitz post published before deadline starting with `#KiroweenHackathon26`
- [ ] Public third-party blog post (e.g. Dev.to / Hashnode) explicitly mentioning **Kiroween 2026**, linked on Devpost form

---

## Demo Video Script (< 2:45 Target, Zero Fluff)

1. **0:00–0:20 — The Problem & Hero Dissector (`/`):** Open Marrow’s live landing page. Click through `ManifestDraft` → `HoldReleaseModal` → `VoidConfirm` right in the Hero Dissector to show DOM, SCXML, and MCP synced in one motion.
2. **0:20–0:45 — The API-less Target (`Berth` at `/specimen`):** Show Berth—a realistic freight customs portal with zero REST endpoints, conditional modals, and a destructive `Void Manifest` action.
3. **0:45–1:30 — Live Compilation (`/workbench`):** Paste Berth’s URL into Marrow and run **Compile Target**. Show Playwright extracting the ARIA tree, `@xyflow/react` rendering the compiled W3C SCXML graph, EARS specs generating, and `fast-check` proving 100+ generative transition sequences pass.
4. **1:30–2:10 — Live MCP Execution & Guardrail Trap:** Run the compiled `release_hold` MCP tool from the Live JSON-RPC Runner and watch Berth’s live screenshot mutate. Then call `void_manifest` and show the **Guardrail Interceptor** halting execution until explicit human approval.
5. **2:10–2:40 — Kiro Power Export & Kiro Crew App:** Inspect `/exports/[id]` (`server.ts`, `statechart.scxml`, `plugin.json`) and show the Marrow app running inside **Kiro Crew** with scheduled drift-check alerts.

---

## Social Blitz Draft (`#KiroweenHackathon26`)

```text
#KiroweenHackathon26 built Marrow: a formal Statechart-to-MCP compiler for API-less web apps.

Instead of letting AI agents blindly click screenshots, Marrow uses Playwright ARIA trees, W3C SCXML, and fast-check property-based testing to compile legacy portals into verified MCP servers and Kiro Powers.

The biggest shift with @kirodotdev was pairing EARS specs + agent save hooks with fast-check PBT—every statechart invariant was fuzzed automatically as we built.

Live workbench + Kiro Crew app: [LIVE_URL]
Repo: [GITHUB_URL]
Demo: [YOUTUBE_URL]
```

---

## Blog Post Outline (Dev.to / Hashnode — Bonus Blog Prize)

**Title:** *Compiling API-less Web Apps into Verified MCP Servers with SCXML, fast-check PBT, and Kiro Crew (Kiroween 2026)*
1. Why vision-based browser clicking fails in production (and how W3C SCXML fixes it).
2. Stitching three worlds together for the Frankenstein track: Playwright ARIA trees + SCXML + `fast-check`.
3. How Kiro Specs (EARS), Steering docs, and Save Hooks caught statechart bugs automatically.
4. Packaging the output as a Kiro Power (`plugin.json`) and monitoring UI drift inside Kiro Crew (`@kirocrew/app-sdk`).
5. Live walkthrough on Berth, our DOM-only customs portal.
