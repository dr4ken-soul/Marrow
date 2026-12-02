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
