# Marrow architecture steering

Marrow is a TypeScript monorepo with three workspaces: `packages/core` (crawler, compiler, verifier, runner, SQLite store), `apps/web` (Next.js App Router surface), and `apps/crew-app` (Kiro Crew ESM bundle).

Canonical flow: target URL -> Playwright ARIA extraction -> safe DOM probe -> deterministic SCXML graph -> EARS requirements -> fast-check property verification -> SQLite persistence -> MCP server and Kiro Power export -> live JSON-RPC execution.

Rules:
- One canonical `selectedStateId` drives all three workbench panes and the hero dissector.
- All persistent state goes through `packages/core/src/db/sqliteStore.ts`.
- All destructive controls pass through `guardrail.ts` and require an explicit `approvalToken`.
- Optional LLM enrichment may rename states and tools but may never change locators or graph structure.
- No REST endpoint in the Berth specimen UI. Berth uses server actions and DOM state only.
- All UI copy follows the surgical engineering voice and contains no em dashes.
