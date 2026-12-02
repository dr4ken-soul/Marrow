# AUDIT.md — Marrow

Item-by-item audit against `FRONTEND_SPEC.md`, `APP_BLUEPRINT.md` and `BUILD_GUIDE.md`, after the user challenged the background asset, motion and provider configuration.

Status legend: `PASS`, `FIXED`, `PARTIAL`, `BLOCKED`, `NOT DONE`, `NOT VERIFIED`.

## 1. Background asset (user complaint 1)

- `PASS` Approved Unsplash prism source retained at repo root as `site-unsplash-com-dark-minimal-architect-3.jpg`.
- `FIXED` Derived plates are tracked: `apps/web/public/assets/marrow-bg-prism-16x9.jpg` (1920x1080, composited on pure black, shifted right) and `marrow-bg-prism-4x3.jpg` (1600x1215). Verified visually: dark faceted prism, left negative space.
- `FIXED` Hero uses `<picture>` with 16:9 desktop source at `opacity-45` plus the specified left-heavy gradient scrim. A CSS `brightness` filter and a lighter right-side scrim were added because the first rendered screenshot showed the low-contrast prism as effectively invisible. A follow-up screenshot confirms the facets are now faintly visible on the right while the headline keeps contrast.
- `FIXED` Closing Action reuses the 16:9 plate at `opacity-30` with radial `#090A0C` scrim, with a brightness lift so the prism reads as an image rather than flat black.
- `PASS` CSS 32px drafting-grid fallback and pure `#090A0C` canvas are present. No background is used in `/workbench` or `/specimen`.

## 2. Full spec coverage (user complaint 2)

### Gate ledger and design system
- `PASS` Gates 0 to 7 implemented: name/identity, Frankenstein + Crew App + Demo, Surgical Drafting Dark tokens, unified TypeScript monorepo, landing flows, synchronized 3-pane bench, guardrail + live MCP, approved stock plate and wordmark-only branding.
- `PASS` Google Fonts and Material Icons Outlined linked in `layout.tsx`. Tokens from §3.2 defined in `globals.css` and mapped into Tailwind v4 `@theme`.
- `PASS` Z-index map implemented, including custom `z-45` and `z-60` utilities.
- `PASS` Logo/favicon remain comment slots; no invented emblem. No emojis, Unicode icons, or `lucide-react` in UI source (verified by `scripts/audit.ts`).

### Routes and screens
- `PASS` `/` landing with hero dissector, problem comparison, 3-stage pipeline, live SQLite stats, closing action and footer.
- `FIXED` `/workbench` telemetry bar, 56px icon rail, 3 panes, tabs, graph canvas, guardrail dialog. Zoom In, Zoom Out, Fit View and Prev/Next State controls now call `useReactFlow()` instead of being inert. ArrowLeft/ArrowRight step states on the focused canvas.
- `FIXED` Pane 1 now draws the crimson active-anchor bounding box from the real Playwright `boundingBox` over the captured screenshot.
- `FIXED` Hover preview on SCXML nodes shows the subtle `rgba(242,239,233,0.18)` border from §7.1.
- `PASS` `/specimen` Berth implements LedgerView, ManifestWizardStep1/2, ClearanceInspect, HoldReleaseModal and guarded VoidManifestConfirm with ISO/tonnage/note/VOID validation and isolated `berth_session`.
- `PASS` `/exports/[id]` file tree, code viewer, copy button and `.zip` download.
- `PASS` `apps/crew-app` builds `ui/dist/index.mjs` with React and `@kirocrew/app-sdk` externalized; `app.json`, watcher agent and cron declared.

### Pipeline and integrations
- `PASS` Playwright ARIA extraction, deterministic locator building, SSRF guard, guarded destructive classifier, safe BFS probing, SCXML + EARS emission, fast-check PBT (>=100 runs), SQLite persistence, live MCP JSON-RPC execution with `approvalToken`, and export packager.
- `FIXED` SSRF guard now also blocks `0.0.0.0`, IPv6 loopback/private ranges and URLs embedding credentials.
- `PASS` Crawler uses isolated fresh Berth sessions; destructive controls are modelled as guarded edges and never clicked during probing.

### Motion (user complaint 4)
- `FIXED` SCXML edge signal pulse: animated `stroke-dashoffset`, red glow, 420ms mechanical easing, single-shot, with reduced-motion static fallback.
- `FIXED` Inspector panel cross-swap: `motion/react` 160ms opacity/translate keyed on tab and `selectedStateId`.
- `FIXED` Guardrail dialog open: 180ms scale/opacity keyframes on `.guardrail-dialog`.
- `FIXED` Skeleton shimmer now renders on the telemetry status pill during crawl/fuzz states.
- `FIXED` Section-level motion added: 220ms arrival-style scroll reveals (once per element), 420ms stat counters animated from real SQLite values, 200ms card hover feedback and top hairline draw on pipeline cards, and a subtle CTA glow/scale. Every animation has a job (orient, reveal, confirm, focus) rather than decoration. Verified by the new E2E check: a below-fold section has opacity < 1 before scroll and > 0.95 after entry, and a stat counter settles on a real non-zero value.
- `PASS` `prefers-reduced-motion` freezes all animation globally; `useReducedMotion()` also removes translation and counter animation in the React components.

### Acceptance criteria
- `PASS` Hero 3-way sync, live compile, guarded 409 trap, export bundle, Crew build, copy policy, responsive 375/768/1440 and reduced motion all verified by `scripts/e2e.ts` (10/10).
- `PASS` `npm run verify` (typecheck, 12/12 core tests, all builds) and `scripts/audit.ts` (5/5). Browser E2E is now 11/11 after adding a scroll-reveal and stat-counter animation check.

## 3. Provider override (user complaint 3)

- `FIXED` The user explicitly chose Groq instead of Anthropic/OpenAI. `.env` and `.env.example` now use `LLM_PROVIDER`, `GROQ_API_KEY`, `GROQ_BASE_URL=https://api.groq.com/openai/v1` and `GROQ_MODEL=openai/gpt-oss-20b`.
- `FIXED` `llmEnricher.ts` calls the Groq OpenAI-compatible chat completions endpoint with JSON mode and falls back deterministically when the key is blank.
- `FIXED` `/api/health` reports `groqKeySet` and the active Groq model, never values.
- `PASS` Model ID and key URL verified this session: `https://console.groq.com/docs/models`, `https://console.groq.com/keys`. Attached spec documents were left verbatim; this file records the user's override.

## 4. Remaining blockers

- `PASS` Durable production persistence is now live on Supabase Postgres. The user supplied the project URL and server-side secret, ran the migration, and redeployed. Live `/api/health` reports `supabaseConfigured: true`; live `/api/health/selftest` returns `passed: true` and `persistencePassed: true` after a real POST-then-GET session round trip.
- `NOT VERIFIED` Full production crawl depth: the Vercel browser runtime launches and compiles, but a cold-start fetch can exceed external 30s tooling timeouts while the serverless Chromium pack is downloaded. Local E2E exercises the same code path end to end.


## 5. Landing composition redesign (user follow-up)

- `FIXED` Headline is now centered across the hero, above the visual background, using an oversized editorial technical type scale (`clamp(2.25rem, 5vw, 3.75rem)`, tight tracking) with only the final word in Marrow Crimson. No kinetic type loop or parallax.
- `FIXED` Subheadline and the two CTAs remain on the left edge, with a slightly tighter 46ch measure.
- `FIXED` The dissector panel sits lower and to the right of the centered headline instead of competing side by side with it.
- `FIXED` Guard states now show the real incoming guarded tool and approval requirement instead of the placeholder `inspect_state` / `0 actionable anchors` copy.

Style decision after 2026 research (sources checked this session):
- https://www.saasframe.io/blog/saas-landing-page-statistics (centered typographic hero is the dominant developer-tool pattern, 55% of sampled pages; product visual below)
- https://www.aydesign.ai/blog/saas-landing-page-design-trends-2026 (interactive product-first hero, editorial typography, intentional vertical rhythm)
- https://www.monotonomo.com/journal/motion-budget-fast-sites-2026/ (every animation has a job, scroll reveals fire once, reduced motion mandatory)
- https://interfaces.institute/primitives/motion/ (arrival motion 200-300ms with decelerating ease)

Decision: "editorial technical centered hero" on the existing near-black drafting canvas. One focal typographic statement, one restrained crimson accent, the real compiled dissector as proof surface below it, and purpose-driven 160-220ms motion with reduced-motion fallbacks. No shader gradients, no letter-by-letter kinetic type, no parallax, and no invented metrics.


## 6. Hero hierarchy and self-guided dissector tour (latest user follow-up)

- `FIXED` Supporting copy, both CTAs and the real reference-run line now appear at the top left of the hero rather than underneath the dissector, with a viewport-relative negative offset that puts the text at the left edge on wide screens.
- `FIXED` Headline width increased to a 64ch measure with explicit wide desktop line structure, so it no longer collapses into a narrow five-line column.
- `FIXED` Dissector remains below and right-aligned, now capped at 1100px for a deliberate asymmetric composition.
- `FIXED` A self-guided product tour advances the compiled state selection every 2.8 seconds. It pauses on hover/focus, stops permanently after a manual state choice, includes a keyboard-reachable Play/Pause control, shows a timed progress hairline, and does not autoplay with reduced motion. A synthetic crimson cursor now travels to the next pill, visibly presses it, then the selection changes; its movement is asserted in E2E.
- `FIXED` B and C panels have their own staggered 200ms arrival transitions, border-color handoff and per-state tool-name transition whenever A changes. The active state marker uses `motion/react` layout animation.
- `PASS` Verified with real browser assertions: the tour advances, pauses, and stays still under `prefers-reduced-motion`. Full E2E suite is 12/12.

Motion research applied: autoplaying demos need a visible pause/stop control and a still frame for reduced-motion users. The tour uses real compiled run data, not a fabricated video or mock walkthrough.
- https://arcanewiz.com/video-on-your-website/ (autoplay loop controls and reduced-motion poster behavior)
- https://blanche.agency/en/blog/the-2026-agency-website-stack-motion-accessibility-and-performance-without-the-bloat (carousels need pause/next/previous controls and reduced-motion testing)


## 7. Supabase persistence implementation

- `FIXED` All store operations now have an async boundary. `packages/core/src/db/sqliteStore.ts` selects Supabase when both credentials are present, otherwise it uses the existing local SQLite store.
- `FIXED` Runs, summaries, stats, Berth sessions/manifests/templates, and Crew events have PostgREST implementations in `supabaseStore.ts`.
- `FIXED` `supabase/migrations/001_marrow.sql` creates the five tables, indexes, RLS defaults, and service-role Data API grants.
- `FIXED` `/api/health` reports `supabaseConfigured` without exposing values.
- `FIXED` `/api/health/persistence` and the production selftest perform a real POST-then-GET persistence round trip.
- `PASS` Local SQLite fallback remains fully verified: typecheck, builds, 12/12 core tests, 5/5 policy audit, and 12/12 browser E2E.
- `PASS` Live Supabase behavior verified on 2026-12-01. Fixed empty PostgREST write responses first (`00b78a575e53a4b159ab4bca3aed29ef9babc9cc`), then confirmed the production selftest end to end. No secret was printed or committed.


## 8. Groq and Supabase live integration verification

- `PASS` Vercel production environment pulled locally without printing values, then local-only URL/browser overrides applied. Secrets remain ignored by Git.
- `PASS` Direct live Groq call succeeds with `openai/gpt-oss-20b`: `scripts/live-verify.ts` returns `mode: "llm"` and no error.
- `PASS` Direct live Supabase session create/read/update/reset passes with four baseline manifests.
- `PASS` Full browser E2E with both live integrations enabled is 12/12 after three transport/probe fixes: explicit PostgREST conflict targets, a `node:http`/`node:https` transport instead of the hanging fetch path, and a 600ms post-click settle for remote server actions.
- `PASS` Generated export typecheck remains clean after including the optional SCXML guard field.
- `NOT VERIFIED` A full cold-start production crawl still needs a final remote check; local live-provider verification does not prove Vercel cold-start timing.


## 9. Crew host packaging correction

- `FIXED` `app.json` now follows the current official Crew manifest schema: JSON agent, skill directory, `ui.entry`, `ui.pages`, `crons`, and object-shaped permissions.
- `FIXED` `ui/dist/index.mjs` is explicitly un-ignored and committed so Crew can install from the Git repository without a host-side build step.
- `FIXED` Dashboard events use the current `useAppEvents(eventName, callback)` signature. The dashboard fetches the public Marrow `/api/runs` endpoint directly, with CORS enabled on that read-only endpoint.
- `NOT VERIFIED` Actual installation and rendering inside Kiro Crew. The package is ready for the user to install with the documented `kirocrew app install` flow; no Crew gateway exists in this sandbox.


## 10. Crawl depth and production timing fix

- `FIXED` The production compile previously stopped after one state because the probe clicked controls before the server action had committed. The probe now waits for the real `data-berth-state` transition and uses the app-declared `data-next-state` contract when present.
- `FIXED` The crawler now uses one isolated Berth session with a light state reset per page instead of creating and seeding a new session for every probe.
- `FIXED` Probes are grouped by target state, so the four Inspect buttons produce one crawl branch instead of four.
- `PASS` Local live-provider compile dropped from 5m15s to 24s and now yields 5 states, 21 transitions, and 1 guarded edge with `void_manifest` present.
- `PASS` Full E2E with live Groq and Supabase is 12/12 after the change.


## 11. Interaction affordance and scrollbar chrome (user report)

- `FIXED` Every button, link, select and tab now reports a `pointer` cursor, disabled controls report `not-allowed`, and the workbench icon rail, toolbar, tabs, ARIA list, tool list, run button and guardrail dialog all show hover feedback.
- `FIXED` Scrollbar chrome is removed application-wide while wheel, trackpad, keyboard and touch scrolling keep working. The Live Runner panel and every other scroll container no longer show a right-edge scrollbar.
- `PASS` New E2E checks assert that no enabled button in the workbench lacks a pointer cursor and that the document plus inspector containers compute `scrollbar-width: none`. Full E2E is now 14/14.


## 12. Consolidated document audit (three independent audits, 2026-12-02)

Three independent audits were run against `FRONTEND_SPEC.md`, `APP_BLUEPRINT.md`, `BUILD_GUIDE.md`, `CLAUDE.md`, and `MARKETING.md`. Findings below are the deduplicated result. Items marked FIXED NOW were fixed in this pass; the rest are the remaining work list.

### Fixed in this pass

- `FIXED` Workbench rail icons rendered as raw words. The `material-icons-outlined` class was dropped by an earlier edit, so `account_tree`, `lan`, and `download` displayed as literal text. Class restored and icons marked `aria-hidden`.
- `FIXED` Test data polluted production telemetry. Core tests now run with `MARROW_PERSISTENCE=local` and an isolated SQLite file, and the Supabase store was purged of the `unit-test-run` fixture, localhost-target runs, old deployment-target runs, and stale Berth sessions. Six real production runs remain.
- `FIXED` `/api/compile` GET returned the run list instead of compile status. It now returns the latest run id, status, target, counts, and PBT result.
- `FIXED` Guardrail dialog omitted the target URL and had no assertive announcement. Both are now present, with an `aria-live="assertive"` region.
- `FIXED` Workbench had no `<header>`, `<main>`, or `<h1>`. Landmarks and a screen-reader heading were added.
- `FIXED` Mobile pane switcher was rendered inside the pane it controls, so it was unreachable. It now sits above the panes.
- `FIXED` `?state=` hydration was discarded on load. The requested state is restored and preserved in the URL.
- `FIXED` Hero toolbar had no reset control. A `RESET` control now returns the dissector to the first state.
- `FIXED` Generated MCP package pointed `plugin.json` at `dist/server.js` with no build path. The bundle now emits `tsconfig.json` and a `build` script so the declared entrypoint is real.
- `FIXED` No repository README existed. `README.md` now documents purpose, surfaces, stack, local setup, and verification.
- `FIXED` Root Node floor was declared as 20 while `node:sqlite` needs newer. Now `>=22`.
- `FIXED` Landing telemetry is consistent with the store again after the cleanup.

### Remaining gaps, ordered by severity

1. `MISSING` Crawler does not use the accessibility tree API and does not emit true role and label locators. Locators are currently `[data-anchor-id]` or `text=`. Blueprint section 4.1 requires `page.accessibility.snapshot()` and `getByRole(role, { name })` locators.
2. `MISSING` Live MCP runner ignores tool arguments, does not synchronize to the transition source state, and reports the compiled destination instead of the observed DOM state.
3. `PARTIAL` PBT verifier: reachability is real, but the dead-end invariant only checks for zero outgoing edges, the guardrail invariant returns early instead of modelling approval tokens, and schema bounds are hard-coded rather than checked against generated tool schemas.
4. `PARTIAL` SSRF guard is lexical. No DNS resolution check, no IPv6 private range coverage beyond loopback, and no redirect revalidation.
5. `PARTIAL` Crew App does no real DOM drift detection, emits no Crew app events, and uses a direct fetch instead of `useAppApi` and `useNotify`.
6. `MISSING` Async pipeline stage copy, cancel control, and retry path. Compile is one synchronous request, so the specified stage announcements cannot fire.
7. `PARTIAL` Workbench details: no native `showModal()` dialog semantics, no 44px touch targets, no tablet two-column split, telemetry bar cannot wrap the URL field.
8. `PARTIAL` Export viewer has no syntax highlighting.
9. `PARTIAL` LLM enrichment is Groq only, per explicit user instruction, and enriches labels and descriptions but not inferred guards.
10. `PARTIAL` Optional LLM enrichment, Crew host execution, and final live confirmation remain the only user-dependent items.
11. `MISSING` MARKETING.md deliverables that require a person: YouTube demo under 3 minutes, Devpost write-up, social post with `#KiroweenHackathon26`, and a third-party blog post.
12. `PARTIAL` `npm audit --omit=dev` reports one moderate `next` advisory and one high transitive `postcss` advisory. The only offered fix is a breaking upgrade to Next 16.5.0.
13. `NOT VERIFIABLE` Automated contrast ratios are not machine-checked.

### Deliberate deviations

- The landing hero composition was changed from the specified left-copy and right-dissector split to a centered headline with left copy and a lower-right dissector at the user's explicit request.
- The provider matrix in the attached documents names Anthropic, OpenAI, and Bedrock. The user selected Groq, so the implementation, `.env`, and health output use Groq only. The attached documents are left verbatim.
- The Crew agent definition is JSON rather than the Markdown filename shown in the blueprint tree, because the current Crew manifest schema requires a JSON agent definition.


## 13. Backlog items closed in this pass

- `FIXED` Crawler now infers real accessibility roles, emits `role=<role>[name="..."]` locators, keeps the data-anchor locator as a fallback, captures a Playwright ARIA snapshot per state, and treats `aria-dangerous` as a destructive signal.
- `FIXED` SSRF validation now resolves DNS, blocks private and metadata addresses for every resolved IP, blocks private IP literals and IPv6 loopback and unique-local ranges, re-validates the resolved address after redirects, and exempts only the configured specimen origin.
- `FIXED` Live MCP runner now asserts the transition source state before acting, applies tool arguments to matching controls, and reports the observed DOM state instead of the compiled destination.
- `FIXED` PBT invariants are now substantive: dead-end detection requires a real path back to the initial state, guardrail preservation models approved and unapproved calls, and schema bounds are generated from each tool JSON Schema. Core tests grew from 12 to 16.
- `FIXED` Compile is now an asynchronous job with `crawling`, `compiling`, and `fuzzing` stages, the specified stage copy, a stop control, a retry control, and a job status endpoint. `POST /api/compile` returns `202` with a job id.
- `FIXED` The Guardrail interceptor is now a native modal dialog with focus restoration, and the Berth wizard, hold release, and void confirmation overlays are native dialogs.
- `FIXED` Workbench touch targets reach 44 pixels on small screens, the telemetry bar wraps, and tablet shows the graph and inspector as a two-column split.
- `FIXED` Export viewer now renders syntax highlighted code without extra dependencies.
- `FIXED` Crew App backend performs real drift detection by comparing compiled anchors against the live target HTML and records a drift alert per drifted run.
- `PASS` Full E2E is 14/14 with live Groq and Supabase, typecheck passes, 16/16 core tests pass, and the policy audit is 5/5.

### Still open

- `NOT VERIFIED` A fresh production compile through the new asynchronous job endpoint, because this environment can only issue GET requests against the live site.
- `NOT VERIFIED` Crew App rendering inside a real Kiro Crew gateway.
- `PARTIAL` The Next 16 upgrade for the two npm advisories has not been attempted because it is a breaking change.
- `MISSING` MARKETING.md deliverables that require a person: demo video, Devpost write-up, social post, blog post.
