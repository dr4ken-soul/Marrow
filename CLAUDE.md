# CLAUDE.md — Marrow Persistent Agent Context

## MANDATORY RULE — COMPLETE IMPLEMENTATION (NO UNFINISHED WORK)

> **EXPLICIT COMMAND FOR EVERY AI AGENT READING THIS REPOSITORY:**
>
> Whenever the user says **"build completely,"** you MUST implement everything from beginning to end: every requested feature, function, integration, configuration, and deployment. This includes actual live integrations, not just local implementations, mockups, or partial builds.
>
> - Nothing may be skipped, postponed, or left unfinished.
> - Complete the implementation, run all possible tests (unit, property-based, integration, and browser E2E), verify functionality, and fix any issues found.
> - The **only** acceptable remaining steps are: (1) providing `.env` credentials or secrets that require user input, and (2) final live testing or confirmation that requires user participation.
> - Never claim a task is complete while any implementation remains unfinished. If genuinely blocked by an external dependency or permission, clearly state the blocker and what is needed.
> - **Definition of done:** Everything requested is fully built, integrated locally and live, configured, and verified, with nothing outstanding except the explicitly permitted steps above.

---

## 1. What Marrow Is

**Marrow** is a formal Statechart-to-MCP compiler for API-less web applications, built for **Kiroween 2026** (Category: **Frankenstein**; Bonus Targets: **Best Kiro Crew App**, **Best Demo**).

It stitches together:
1. **Playwright ARIA Tree Extraction** (live accessibility tree + deterministic role/label locators + viewport bounding boxes)
2. **W3C SCXML Formal Statecharts & EARS Specifications** (with optional `.env` LLM naming and a complete deterministic fallback)
3. **`fast-check` Property-Based Testing** (reachability, no dead-ends, Guardrail invariant checks)
4. **Typed MCP Server (`@modelcontextprotocol/sdk`) + Kiro Power (`plugin.json`) + Native Kiro Crew App (`@kirocrew/app-sdk`)**

Included specimen target: **Berth** (`/specimen`), a realistic, DOM-only legacy freight and customs dispatch portal with zero REST APIs.

---

## 2. Kiroween 2026 Compliance Guardrails (Non-Negotiable)

- **Public GitHub Repo + Visible OSS License:** Root `LICENSE` file (MIT) must be standard so GitHub detects and displays it in the repository About sidebar.
- **`/.kiro/` MUST NEVER BE IN `.gitignore`:** Keep `/.kiro/specs/`, `/.kiro/steering/`, and `/.kiro/hooks/` committed at the repo root (disqualification risk if ignored).
- **New Code Only:** All code must be authored fresh for Kiroween 2026.
- **No Mock Telemetry:** All numbers displayed on `/` and `/workbench` must read from the real SQLite store or real `fast-check` / Playwright runs.

---

## 3. Locked Design & Identity Decisions (Gates 0–7)

Do not deviate from these approved decisions without explicit user instruction:

- **Name:** `Marrow` (specimen portal: `Berth`)
- **Dials:** `DESIGN_VARIANCE: 7`, `MOTION_INTENSITY: 4`, `VISUAL_DENSITY: 7`
- **Aesthetic:** Surgical Drafting Dark (`#090A0C` Obsidian canvas, `#F2EFE9` Bone Ivory ink, `#FF4D5A` Marrow Crimson accent, `#3FE09C` Verified Emerald, `#F5B749` Guard Amber)
- **Typography:** `Space Grotesk` (Display), `Inter` (Body), `IBM Plex Mono` (Code/DOM/SCXML, tabular numerals)
- **Icons:** **Google Material Icons Outlined** via Google Fonts stylesheet ONLY (`className="material-icons-outlined"`). Never use emojis, Unicode pictograms, or `lucide-react`.
- **Logo & Favicon:** Wordmark only (`MARROW`) + plain HTML/JSX comment slots until user supplies or approves artwork. Never invent or hardcode a logo SVG.
- **Background Visual:** User-selected Unsplash matte dark faceted prism (`image-search/site-unsplash-com-dark-minimal-architect-3.jpg` -> `apps/web/public/assets/marrow-bg-prism-16x9.jpg` & `marrow-bg-prism-4x3.jpg`) behind Hero & Closing Action, with `#090A0C` + CSS 32px hairline grid fallback.
- **Graph & Motion:** `@xyflow/react` (`^12.12.0`) + `motion/react` (`^12.34.3`) + CSS transitions.

---

## 4. Interface Copy & Punctuation Rules (Strict)

Apply to every visible string, label, heading, button, tooltip, validation message, loading/empty/error message, and toast:
1. **Surgical Engineering Voice, US English.** Zero marketing fluff (*seamlessly*, *cutting-edge*, *unlock*, *revolutionary*).
2. **NO EM DASHES (`—`) IN ANY UI COPY.** Use a colon, comma, semicolon, or full stop instead.
3. **Full stop ends a thought; comma carries it on.** Avoid choppy split sentences and avoid comma splices.
4. Labels, buttons, eyebrows, badges, and stats take **no trailing punctuation**.

---

## 5. Technical Guardrails

- **Guardrail Interceptor:** Never let automated Playwright probing or `fast-check` execution blindly click destructive actions (`void`, `delete`, `revoke`, `purge`, `submit payment`) without a human confirmation `<dialog>` and explicit `approvalToken`.
- **SSRF Protection:** `/api/compile` must validate URL schemes (`http`/`https`) and block private/metadata IP ranges (allowing only the app’s own `/specimen` URL).
- **Kiro Crew App (`apps/crew-app`):** `vite.config.ts` MUST mark `react`, `react-dom`, `react/jsx-runtime`, and `/^@kirocrew\/app-sdk/` as Rollup `external`s, outputting ESM `dist/index.mjs`.
- **Secrets:** Optional LLM keys (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, AWS Bedrock) stay strictly server-side in `.env`, never in `NEXT_PUBLIC_*` or browser storage.
