# Marrow

**Compile any API-less web interface into a formal statechart and typed MCP server.**

Marrow is a formal Statechart-to-MCP compiler built for [Kiroween 2026](https://kiroween.devpost.com/) (Category: Frankenstein, Bonus: Best Kiro Crew App, Best Demo).

Live app: **https://marrow-iota.vercel.app**

## What it does

1. **Extract**: Playwright crawls a live target, captures the accessibility surface, deterministic role and label locators, bounding boxes, and real screenshots.
2. **Compile**: The crawl becomes a deterministic W3C SCXML statechart plus EARS requirements. Optional Groq enrichment adds semantic labels without touching locators.
3. **Verify**: `fast-check` property tests check reachability, dead-end traps, Guardrail preservation, and schema bounds.
4. **Execute**: A live MCP JSON-RPC runner drives the target in a real browser session. Destructive tools are blocked with `409 GUARDRAIL_APPROVAL_REQUIRED` until a human approves.
5. **Export**: Every run produces a zip with `server.ts`, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, `plugin.json` (Kiro Power), `SKILL.md`, and a README.

## Surfaces

| Route | Purpose |
| --- | --- |
| `/` | Landing page with the live compiled dissector and real telemetry from the store |
| `/workbench` | Three-pane compiler bench: target capture and ARIA, SCXML graph, MCP and PBT inspector |
| `/specimen` | **Berth**, the API-less freight and customs portal used as the compile target |
| `/exports/[id]` | Compiled package inspector and zip download |
| Kiro Crew app | `apps/crew-app`, packaged as `ui/dist/index.mjs` with SDK externals |

## Stack

Next.js 15, React 19, Tailwind v4, `@xyflow/react`, `motion/react`, Playwright, `fast-check`, `@modelcontextprotocol/sdk`, SQLite via `node:sqlite` locally and Supabase Postgres in production, Groq for optional enrichment.

## Local development

```bash
npm install
cp .env.example .env       # fill GROQ_API_KEY, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY if desired
npx playwright install chromium
npm run dev                # http://localhost:3000
```

Without credentials, Marrow runs fully in deterministic mode with local SQLite.

## Verification

```bash
npm run verify   # typecheck, unit and property tests, production builds
npm run audit    # copy and policy audit, generated bundle typecheck
npm run e2e      # browser end-to-end suite against a running server
```

## Kiro Crew app

The Crew app (`apps/crew-app`) is packaged and committed, so it installs straight from this repository:

```bash
kirocrew app install https://github.com/dr4ken-soul/Marrow.git --ref main --subdirectory apps/crew-app
```

It registers the **Marrow Watcher** app (`apps/crew-app/app.json`): a 30 minute drift check cron, the `marrow-watcher` agent, the `marrow` skill, and the `dist/index.mjs` UI entry. The dashboard reads real telemetry from the live deployment (`/api/runs`, `/api/drift`, `/api/crew-events`), so the run counts and Guardrail alerts it shows are the same numbers the web workbench displays.

The app ships a Node backend that proxies those routes, so it runs on the host's own namespace and needs no keys. Two operator steps follow the install: trust the app in **Settings -> Security -> Third-party apps** (or the App Store prompt), then **Enable** it. The backend reads the public deployment by default; point it elsewhere with `MARROW_API_URL` or a base URL written to `$KIROCREW_HOME/marrow/api-base`.

## Screenshots

- [Marrow Watcher inside Kiro Crew (dashboard view)](docs/screenshots/kiro-crew-marrow-watcher-dashboard.png)
- [Marrow Watcher app panel (close-up)](docs/screenshots/kiro-crew-marrow-watcher-panel.png)

Both are real captures of the installed Crew app: the compiled targets, the Guardrail action counters, the DOM drift panel and the persisted Crew event feed are the same data the web workbench shows.

## Kiro artifacts

`.kiro/` holds EARS specs, steering documents, and agent save hooks, and is intentionally tracked in git.

## License

MIT. See [LICENSE](./LICENSE).
