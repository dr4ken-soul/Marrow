# BUILD_GUIDE.md — Marrow

End-to-end build, verification, and deployment sequence for **Marrow**.
Before writing any code, read `CLAUDE.md`, `APP_BLUEPRINT.md`, and `FRONTEND_SPEC.md` completely.

---

## MANDATORY DIRECTIVE — COMPLETE IMPLEMENTATION (NO UNFINISHED WORK)

> **COMMAND TO EVERY AI AGENT EXECUTING THIS GUIDE:**
>
> Whenever the user says **"build completely,"** you MUST execute every phase below from beginning to end: every feature, Playwright integration, SCXML/EARS compiler, `fast-check` PBT verifier, live MCP JSON-RPC runner, Berth specimen app, Kiro Crew App bundle, Kiro `.kiro/` specs/steering/hooks, test suite, and live deployment.
>
> - Nothing may be skipped, mocked, stubbed, or left unfinished.
> - Run all unit, property-based, build, and Playwright browser E2E checks and fix any failures before reporting completion.
> - The **only** permitted remaining items are `.env` secrets/credentials requiring user input and final live user confirmation.

---

## Prerequisites & Workspace Bootstrap

```bash
node --version   # Node 20+ required
npm --version    # npm 10+ (or pnpm 9+)
npx playwright install chromium
```

### Environment Variables (`.env`)

```env
# Optional LLM Enrichment (if omitted, deterministic ARIA-to-SCXML mode runs cleanly)
LLM_PROVIDER=none                 # none | anthropic | openai | bedrock
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
AWS_REGION=us-east-1

# App & Persistence
MARROW_DB_PATH=./data/marrow.sqlite
NEXT_PUBLIC_APP_URL=http://localhost:3000
MARROW_SPECIMEN_ORIGIN=http://localhost:3000
```

---

## Phase 0 — Monorepo & Kiro Root Setup (`.kiro/` + MIT License)

1. Initialize workspace root `package.json` with workspaces `packages/core`, `apps/web`, `apps/crew-app`.
2. Add root `LICENSE` (MIT) and `.gitignore` — explicitly verify `.kiro` is **NOT** in `.gitignore`.
3. Author `.kiro/` artifacts first (spec-driven development):
   - `.kiro/steering/architecture.md`
   - `.kiro/steering/guardrail-safety.md`
   - `.kiro/steering/ui-copy-rules.md`
   - `.kiro/specs/compiler-core/{requirements.md,design.md,tasks.md}` (EARS format)
   - `.kiro/hooks/on-save-pbt.kiro.hook` (runs `fast-check` PBT suite on `packages/core/src/**` edits)
   - `.kiro/hooks/on-save-scxml-validate.kiro.hook`

---

## Phase 1 — Core Compiler Engine (`packages/core`)

Install dependencies:
```bash
npm install playwright fast-check @modelcontextprotocol/sdk better-sqlite3 jszip zod
```

Build and unit-test each module cleanly:
1. **`src/types/index.ts`**: Canonical TypeScript types matching `APP_BLUEPRINT.md` §3.
2. **`src/db/sqliteStore.ts`**: Auto-migrating SQLite schema for `runs`, `berth_manifests`, and `crew_events`, plus idempotent seeding of Berth’s baseline manifest dataset.
3. **`src/crawler/guardrail.ts`**: Destructive control classifier (`void`, `delete`, `revoke`, `purge`, `remove`, `pay`, `destroy`) returning `{ isDestructive, guardReason }`.
4. **`src/crawler/ariaExtractor.ts`**: Playwright Chromium launcher with SSRF guard (`validateTargetUrl`), ARIA tree traversal, deterministic locator builder (`getByRole` + `aria-label` + CSS fallback), and viewport bounding boxes.
5. **`src/crawler/probeRunner.ts`**: Safe breadth-first state probe (clicks non-destructive navigation/tab/modal triggers, detects distinct DOM state hashes, records transitions without triggering guarded actions).
6. **`src/compiler/scxmlBuilder.ts` & `earsGenerator.ts`**: Emits valid W3C `<scxml>` XML + graph layout coordinates + EARS requirement bullets.
7. **`src/compiler/llmEnricher.ts`**: Optional `.env` LLM state/tool semantic labeling with deterministic fallback.
8. **`src/compiler/mcpEmitter.ts`**: Emits standalone TypeScript `server.ts` (`@modelcontextprotocol/sdk`), `package.json`, `pbt.test.ts`, and Kiro Power `plugin.json` + `SKILL.md`.
9. **`src/verifier/pbtFuzzer.ts`**: Runs `fast-check` (`>= 100` runs) checking state reachability, modal/wizard escape paths, Guardrail non-bypass invariants, and input schema validity.
10. **`src/runner/liveMcpRunner.ts`**: Executes a chosen compiled MCP tool against a live Playwright browser session, enforces `approvalToken` on guarded transitions (`409 GUARDRAIL_APPROVAL_REQUIRED`), and returns real JSON-RPC frames + updated screenshot.

---

## Phase 2 — Berth Specimen Portal (`apps/web/src/app/specimen`)

Build **Berth**, the realistic API-less Freight & Customs Dispatch Portal:
- Deliberate crisp light-slate legacy logistics aesthetic inside a top `BERTH SPECIMEN TARGET · DOM-ONLY PORTAL` strip with `Reset Berth State`.
- All interactions (Search/Filter container ledger, 2-step `Register Manifest` wizard with ISO container validation, `Inspect Clearance` drawer, conditional `Release Hold` modal requiring `>= 8` char inspector note, and guarded `Void Manifest` modal requiring `"VOID"` confirmation) operate via **pure DOM state & form controls** backed by an isolated session store—zero REST endpoints called by Berth UI components so Marrow proves genuine UI-to-MCP compilation.

---

## Phase 3 — Web Workbench, Landing & Export Routes (`apps/web`)

Install frontend dependencies:
```bash
npm install next react react-dom @xyflow/react motion
```
1. Configure `src/app/layout.tsx` & `src/styles/globals.css` with exact Google Fonts (`Space Grotesk`, `Inter`, `IBM Plex Mono`), `Material+Icons+Outlined` stylesheet, and all semantic CSS variables from `FRONTEND_SPEC.md` §3.2.
2. Derive `16:9` desktop (`1920x1080`, `apps/web/public/assets/marrow-bg-prism-16x9.jpg`) and `4:3` mobile (`1600x1215`, `apps/web/public/assets/marrow-bg-prism-4x3.jpg`) plates seamlessly from `/home/user/image-search/site-unsplash-com-dark-minimal-architect-3.jpg` on a pure `#000000` canvas (per `FRONTEND_SPEC.md` §6).
3. Build **API Routes** (`/api/compile`, `/api/runs`, `/api/runs/[id]`, `/api/runs/[id]/execute`, `/api/exports/[id]/download`, `/api/health`).
4. Build **`/` (Landing Page)**:
   - Sticky `LandingHeader` with `MARROW` wordmark + comment slots for logo/favicon
   - Hero with bespoke plate background + **Interactive 3-Way Synchronized Hero Dissector**
   - Lean 5-section technical proof flow (`Problem` → `3-Stage Pipeline` → `Live Verification & Kiro Proof` → `Closing Action` → `Footer`)
5. Build **`/workbench`**:
   - `48px` Telemetry Bar + `56px` Left Icon Rail + Synchronized 3-Pane Split Bench
   - Pane 1: Live Browser capture with crimson active-anchor bounding box + interactive ARIA tree
   - Pane 2: `@xyflow/react` SCXML graph + SVG Signal Pulse edges + DOM keyboard node stepper
   - Pane 3: Tabbed `MCP Tools` / `EARS & SCXML` / `fast-check PBT` / `Live JSON-RPC Runner`
   - Guardrail Interceptor `<dialog>` modal (`409` catch & explicit `APPROVE EXECUTION`)
6. Build **`/exports/[id]`**: Artifact tree + code preview + `.zip` download.

---

## Phase 4 — Native Kiro Crew App (`apps/crew-app`)

1. Create `apps/crew-app/app.json` declaring UI page, `marrow-watcher` agent (`agents/marrow-watcher.md`), and scheduled drift-check cron.
2. Create `apps/crew-app/ui/vite.config.ts` marking `react`, `react-dom`, `react/jsx-runtime`, and `/^@kirocrew\/app-sdk/` as externals, building to `dist/index.mjs`.
3. Build `apps/crew-app/ui/src/App.tsx` using `useAppApi`, `useAppEvents`, `useNavBadge`, `useNotify`, and `@kirocrew/app-sdk/ui` components.
4. Build `apps/crew-app/backend/server.ts` wrapping `packages/core` drift checks.

---

## Phase 5 — Comprehensive Verification & Live Deployment

1. **Automated Tests:**
   - Run `packages/core` unit tests + `fast-check` PBT suites (verify 0 failures across 100+ shrunk cases).
   - Verify TypeScript compilation (`tsc --noEmit`) across all workspace packages and `apps/crew-app` Vite ESM build (`dist/index.mjs`).
   - Run Playwright E2E checks verifying: Hero Dissector state sync, `/specimen` Berth flows, `/workbench` live compile of Berth, Guardrail `409` trap & approval on `void_manifest`, `/exports/[id]` `.zip` download, and responsive checks at `375px`, `768px`, `1440px` + `prefers-reduced-motion`.
2. **Copy & Policy Audit:**
   - Grep codebase to verify zero em dashes (`—`) in UI strings, zero `lucide-react`, zero emojis in UI, and `/.kiro/` tracked cleanly by Git.
3. **Live Deployment:**
   - Deploy `apps/web` (with Playwright browser support, e.g., Railway / Fly.io / Render Docker container with Chromium) to a public HTTPS URL and verify live endpoints + `/specimen` + `/workbench` end to end.
