# APP_BLUEPRINT.md — Marrow

Companion architecture, data contract, integration, and security blueprint to `FRONTEND_SPEC.md`.

---

## MANDATORY DIRECTIVE — COMPLETE IMPLEMENTATION (NO UNFINISHED WORK)

> **COMMAND TO EVERY AI AGENT READING THIS BLUEPRINT:**
>
> Whenever the user says **"build completely,"** you MUST implement everything from beginning to end: every requested feature, function, service, API route, database table, Kiro integration, configuration, and deployment. This includes actual live integrations (live Playwright crawling, live SCXML compilation, live `fast-check` PBT execution, live SQLite persistence, live MCP JSON-RPC execution, live Kiro Power & Crew app packaging, and live deployment), never local-only stubs, mockups, or partial builds.
>
> - Nothing may be skipped, postponed, or left unfinished.
> - Complete the implementation, run all possible tests (unit, PBT, integration, and browser E2E), verify every feature end to end, and fix every issue found.
> - The **only** acceptable remaining steps are: (1) providing `.env` credentials or secrets that require user input, and (2) final live testing or confirmation that requires user participation.
> - Never claim a task is complete while any implementation remains unfinished. If genuinely blocked by an external dependency or permission, clearly state the blocker and what is needed.
> - **Definition of done:** Everything requested is fully built, integrated locally and live, configured, and verified, with nothing outstanding except the explicitly permitted steps above.

---

## 1. Blueprint Status & System Boundary

- **Project:** Marrow — Formal Statechart-to-MCP Compiler for API-less Web Apps
- **Date:** 2026-11-29
- **Status:** Ready for user review & approval (no code written prior to approval)
- **Related Spec:** `FRONTEND_SPEC.md`

### System Boundary

```text
+-----------------------------------------------------------------------------+
|  CLIENTS                                                                    |
|  [Web App: /, /workbench, /specimen, /exports/[id]]   [Kiro Crew App UI]    |
+-------------------------------+-------------------------------+-------------+
                                | HTTP / JSON / SSE             | @kirocrew/app-sdk
                                v                               v
+-----------------------------------------------------------------------------+
|  MARROW SERVER & COMPILER CORE (packages/core + Next.js Route Handlers)     |
|  1. Target Fetcher & Playwright Crawler (ARIA Tree + Actionable Probes)     |
|  2. SCXML Compiler + EARS Spec Synthesizer (LLM via .env OR Deterministic)  |
|  3. fast-check PBT Engine (State Reachability + Guardrail Invariants)       |
|  4. Live MCP JSON-RPC Runner + Guardrail Interceptor                        |
|  5. Export Packager (MCP server.ts + SCXML + EARS + Kiro Power plugin.json) |
|  6. SQLite Store (Compiled Runs, Graphs, PBT Logs, Berth Specimen State)    |
+-------------------------------+---------------------------------------------+
                                |
                                v
                   [Target Web Apps: /specimen (Berth) or User URL]
```

**Ownership:**
- **Marrow owns:** Playwright browser sessions, ARIA extraction, SCXML statechart compilation, Guardrail classification, `fast-check` verification, SQLite persistence, live MCP runner, generated code bundles, Berth specimen state, and the Kiro Crew App package.
- **External / optional:** Optional LLM provider (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or AWS Bedrock credentials via `.env`). If absent, Marrow’s deterministic structural ARIA-to-SCXML compiler runs completely offline with zero failure.

---

## 2. Monorepo Structure & Component Organization

```text
marrow/
├── .kiro/                                # MUST NOT be gitignored (Kiroween requirement)
│   ├── specs/
│   │   ├── compiler-core/                # EARS requirements, design, tasks
│   │   ├── pbt-verifier/
│   │   └── crew-app/
│   ├── steering/
│   │   ├── architecture.md
│   │   ├── guardrail-safety.md
│   │   └── ui-copy-rules.md
│   └── hooks/
│       ├── on-save-pbt.kiro.hook         # Auto-runs fast-check PBT on core edits
│       └── on-save-scxml-validate.kiro.hook
├── packages/
│   └── core/                             # Shared TypeScript Compiler & MCP Engine
│       ├── src/
│       │   ├── crawler/
│       │   │   ├── ariaExtractor.ts      # Playwright accessibility snapshot + interactive node bounding boxes
│       │   │   ├── probeRunner.ts        # Safe non-destructive state exploration + DOM diffing
│       │   │   └── guardrail.ts          # Destructive action classifier (void, delete, submit, pay, revoke)
│       │   ├── compiler/
│       │   │   ├── scxmlBuilder.ts       # Builds typed Graph + valid W3C SCXML XML
│       │   │   ├── earsGenerator.ts      # Generates EARS specs ("WHEN ... THE SYSTEM SHALL ...")
│       │   │   ├── llmEnricher.ts        # Optional .env LLM state/tool naming + deterministic fallback
│       │   │   └── mcpEmitter.ts         # Emits runnable @modelcontextprotocol/sdk server.ts + plugin.json
│       │   ├── verifier/
│       │   │   └── pbtFuzzer.ts          # fast-check generative sequence verification against SCXML invariants
│       │   ├── runner/
│       │   │   └── liveMcpRunner.ts      # Executes compiled MCP tool calls against a live Playwright page
│       │   ├── db/
│       │   │   └── sqliteStore.ts        # SQLite persistence for runs, graphs, PBT logs, Berth containers
│       │   └── types/
│       │       └── index.ts              # Canonical TypeScript schemas shared by web & crew-app
│       └── package.json
├── apps/
│   ├── web/                              # Next.js App Router Web App & /specimen
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── page.tsx              # / (Interactive Dissector Hero + 5-Section Technical Proof)
│   │   │   │   ├── workbench/page.tsx    # /workbench (3-Pane Compiler Bench)
│   │   │   │   ├── specimen/page.tsx     # /specimen (Berth: DOM-only Customs Portal)
│   │   │   │   ├── exports/[id]/page.tsx # /exports/[id] (Bundle Inspector & Zip Download)
│   │   │   │   └── api/
│   │   │   │       ├── compile/route.ts  # POST start crawl+compile+PBT; GET status
│   │   │   │       ├── runs/route.ts     # GET list of compiled runs
│   │   │   │       ├── runs/[id]/route.ts
│   │   │   │       ├── runs/[id]/execute/route.ts  # Live MCP JSON-RPC runner + Guardrail token check
│   │   │   │       ├── exports/[id]/download/route.ts
│   │   │   │       └── health/route.ts
│   │   │   ├── components/               # Landing, Workbench 3-Pane, XYFlow Statechart, Guardrail Dialog, Berth UI
│   │   │   └── styles/globals.css
│   │   └── package.json
│   └── crew-app/                         # Native Kiro Crew App (@kirocrew/app-sdk)
│       ├── app.json                      # Crew App manifest (permissions, cron, agent, UI entry)
│       ├── agents/marrow-watcher.md      # Kiro Crew custom bot definition
│       ├── ui/
│       │   ├── vite.config.ts            # Externalizes react, react-dom, @kirocrew/app-sdk
│       │   └── src/App.tsx               # Crew Dashboard UI using useAppApi, useAppEvents, useNavBadge
│       ├── backend/
│       │   └── server.ts                 # Crew app backend bridge calling packages/core
│       └── package.json
├── LICENSE                               # MIT License (visible in GitHub About section)
├── CLAUDE.md
├── BUILD_GUIDE.md
├── FRONTEND_SPEC.md
├── APP_BLUEPRINT.md
├── MARKETING.md
└── package.json                          # Workspace root (pnpm or npm workspaces)
```

---

## 3. Data Model & SQLite Contracts

### Core Entities (`packages/core/src/types/index.ts`)

```typescript
export interface AriaAnchor {
  id: string;
  role: string;
  name: string;
  locator: string;              // Deterministic Playwright role/label locator
  disabled: boolean;
  isDestructive: boolean;
  guardReason?: string;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface ScxmlTransition {
  id: string;
  fromStateId: string;
  toStateId: string;
  event: string;
  guard?: string;
  requiresApproval: boolean;    // True when Guardrail Interceptor flags destructive intent
  anchorId: string;
  mcpToolName: string;
}

export interface ScxmlState {
  id: string;
  label: string;
  routeUrl: string;
  isInitial: boolean;
  isFinal: boolean;
  screenshotDataUrl?: string;   // Real Playwright viewport capture (sanitized/stored per run)
  ariaAnchors: AriaAnchor[];
  earsRequirements: string[];
}

export interface CompiledTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>; // JSON Schema derived from form inputs/controls
  fromStateId: string;
  toStateId: string;
  requiresApproval: boolean;
}

export interface PbtReport {
  runsExecuted: number;
  passed: boolean;
  invariantsChecked: string[];
  counterexamples: Array<{
    invariant: string;
    sequence: string[];
    shrunkMinimalCase: string[];
    message: string;
  }>;
  seed: number;
  durationMs: number;
}

export interface CompiledRun {
  id: string;
  targetUrl: string;
  targetName: string;
  status: 'crawling' | 'compiling' | 'fuzzing' | 'ready' | 'error' | 'cancelled';
  synthesisMode: 'llm' | 'deterministic';
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  tools: CompiledTool[];
  scxmlXml: string;
  earsMarkdown: string;
  mcpServerCode: string;
  kiroPowerManifestJson: string;
  pbtReport: PbtReport | null;
  errorMessage?: string;
  createdAt: string;
}
```

### Requests & Mutations (`apps/web/src/app/api/`)

| Endpoint | Method | Request | Response | Error / Guard Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `/api/compile` | `POST` | `{ targetUrl: string, maxDepth?: number }` | `{ runId: string, status: string }` | SSRF guard validates protocol (`http:`/`https:`), blocks private link-local metadata (`169.254.169.254`), permits local `/specimen` self-URL. |
| `/api/runs` | `GET` | — | `{ runs: CompiledRunSummary[] }` | Returns persisted runs ordered newest first; Berth reference run pre-compiled on startup/seed if empty. |
| `/api/runs/[id]` | `GET` | — | `CompiledRun` | `404` JSON if not found. |
| `/api/runs/[id]/execute` | `POST` | `{ toolName: string, args: Record<string, unknown>, approvalToken?: string }` | `{ jsonRpcRequest, jsonRpcResponse, activeStateId, screenshotDataUrl }` | If transition `requiresApproval === true` and `approvalToken` is missing/unconfirmed, returns `409 GUARDRAIL_APPROVAL_REQUIRED` with selector & consequence metadata; never fires destructive click unapproved. |
| `/api/exports/[id]/download` | `GET` | — | `application/zip` stream | Bundles `server.ts`, `package.json`, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, `plugin.json` (Kiro Power), and `README.md`. |

---

## 4. Key Pipeline Mechanics

### 4.1 Playwright ARIA Extraction & Safe Probing (`packages/core`)
1. Launches headless Chromium via Playwright with isolated context (no shared cookies, strict `15s` navigation timeout).
2. Captures full `page.accessibility.snapshot()` + computes deterministic locators (`getByRole(role, { name })` fallback to `aria-label` / test IDs) + bounding rects for Pane 1 visual highlighting.
3. **Guardrail Interceptor (`guardrail.ts`):** Classifies every clickable control against destructive pattern rules (`void`, `delete`, `remove`, `revoke`, `purge`, `submit payment`, `transfer`, `cancel order`, `destroy`) and ARIA danger flags. During automated crawling, Guarded controls are modeled as **flagged terminal/conditional edges** in SCXML without blindly clicking them on live third-party URLs! On `/specimen` (Berth), safe state transitions are explored end-to-end, while `VoidManifestConfirm` stays explicitly guarded until human approval.

### 4.2 Formal SCXML + EARS + Hybrid Synthesis
- **Deterministic Base (always runs):** Maps distinct DOM state hashes (route + landmark + active modal/wizard step) into W3C `<scxml>` `<state>` elements and `<transition event="..." target="..." cond="..."/>` edges. Generates EARS requirements (`WHEN <user triggers tool> AND <state == S1> THE SYSTEM SHALL <transition to S2>`).
- **Optional LLM Enrichment:** If `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or AWS Bedrock env vars are configured, enriches semantic tool descriptions, human-readable state names, and inferred pre-condition guards while strictly preserving deterministic DOM locators and SCXML structural validity.

### 4.3 `fast-check` Property-Based Verification (`pbtFuzzer.ts`)
Runs `fc.assert(fc.property(fc.array(fc.nat(), { minLength: 1, maxLength: 12 }), ...))` across the compiled state machine to formally verify 4 invariants:
1. **Reachability:** Every non-initial state is reachable from the initial state via valid transitions.
2. **No Dead-End Traps:** Non-final modal/wizard states always retain a return/cancel/reset path.
3. **Guardrail Preservation:** No sequence of fuzzed MCP tool calls can execute a `requiresApproval: true` transition without an explicit `approvalToken`.
4. **Input Schema Bounds:** Generated tool arguments respect JSON Schema constraints (e.g., Berth ISO container regex & positive tonnage).

### 4.4 Generated Kiro Power (`plugin.json`) & MCP Server (`server.ts`)
Each compiled run generates:
- `server.ts`: Clean TypeScript MCP server built on `@modelcontextprotocol/sdk` (`StdioServerTransport`), launching Playwright lazily, navigating/syncing to the target state, asserting preconditions from the SCXML graph before acting, and enforcing the `approvalToken` parameter on guarded tools.
- `plugin.json`: Kiro Power manifest declaring the MCP server entrypoint + bundled Skill guidance markdown (`SKILL.md`) so users can install the compiled web app directly into Kiro IDE / CLI / Web.

### 4.5 Native Kiro Crew App (`apps/crew-app`)
- `app.json` registers:
  - Dashboard UI page (`ui/dist/index.mjs`)
  - Custom watcher bot (`agents/marrow-watcher.md`)
  - Scheduled drift-check cron (`*/30 * * * *`) calling `backend/server.ts` to re-verify compiled targets and emit WebSocket `notification` / `guardrail_alert` events to the Crew sidebar badge (`useNavBadge`).

---

## 5. Security, Privacy & Berth Specimen Isolation

- **SSRF Protection:** `/api/compile` parses URLs via `new URL()`, rejects non-`http(s)` schemes (`file:`, `javascript:`), and blocks private/loopback IP ranges *except* the app’s own configured `/specimen` origin.
- **Berth Specimen Isolation:** Berth (`/specimen`) uses a scoped `berth_session` cookie (or query param) backed by SQLite so multiple judges testing simultaneously never collide on each other's container manifests, and includes a `Reset Berth` button.
- **No Secrets in Frontend:** LLM API keys live strictly on the Node server (`process.env`).

---

## 6. Acceptance Criteria & Consistency Review

- [ ] Clicking Berth or pasting an external URL in `/workbench` completes a real Playwright crawl -> SCXML compile -> `fast-check` PBT -> SQLite save without hardcoded mock outputs.
- [ ] Live MCP JSON-RPC Runner executes real Playwright actions against Berth, mutates Berth’s DOM state, returns real updated screenshots, and blocks `void_manifest` with `409 GUARDRAIL_APPROVAL_REQUIRED` until approved in the `<dialog>`.
- [ ] Export `.zip` contains valid TypeScript code that compiles cleanly (`tsc --noEmit`) and valid W3C SCXML.
- [ ] `apps/crew-app` builds to `ui/dist/index.mjs` with `@kirocrew/app-sdk` externalized.
- [ ] Every statement in `FRONTEND_SPEC.md` and `APP_BLUEPRINT.md` agrees on routes, state IDs, copy rules, icons, and tokens.
