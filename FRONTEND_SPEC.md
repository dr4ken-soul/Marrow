# FRONTEND_SPEC.md — Marrow

**Marrow** is a formal Statechart-to-MCP compiler for API-less web applications. It extracts live browser Accessibility (ARIA) trees via Playwright, compiles deterministic W3C SCXML statecharts with Guardrail Interceptors, verifies state invariants with `fast-check` property-based testing, and exports typed MCP servers, Kiro Powers, and a native Kiro Crew app.

Built for **Kiroween 2026** (Category: **Frankenstein**; Bonus Targets: **Best Kiro Crew App**, **Best Demo**).

---

## MANDATORY DIRECTIVE — COMPLETE IMPLEMENTATION (NO UNFINISHED WORK)

> **COMMAND TO EVERY AI AGENT READING THIS SPECIFICATION:**
>
> Whenever the user says **"build completely,"** you MUST implement everything from beginning to end: every requested feature, function, UI state, integration, configuration, and deployment. This includes actual live integrations (live Playwright crawling, live SCXML compilation, live `fast-check` PBT execution, live SQLite persistence, live MCP JSON-RPC runner, live Kiro Crew App bundle, and live deployment), never local-only stubs, mockups, or partial builds.
>
> - Nothing may be skipped, postponed, or left as a `TODO` / placeholder.
> - Complete the full implementation, run all possible unit, property-based, and end-to-end checks, verify rendered UI behavior, and fix every issue found.
> - The **only** acceptable remaining steps are: (1) providing `.env` credentials or secrets that require user input, and (2) final live testing or confirmation that requires user participation.
> - Never claim a task is complete while any implementation remains unfinished. If genuinely blocked by an external dependency or permission, clearly state the exact blocker and what is needed.
> - **Definition of done:** Everything requested is fully built, integrated locally and live, configured, and verified, with nothing outstanding except the explicitly permitted steps above.

---

## 1. Spec Metadata & Approved Gates

- **Project / feature:** Marrow (Web Workbench, Landing Page, Berth Specimen Target, Export Inspector, and Kiro Crew App)
- **Spec owner / date:** User & Agent, 2026-11-29
- **Status:** Ready for user review & approval (no code written prior to approval)
- **Target outputs:**
  1. Standalone Next.js App Router web application (`/`, `/workbench`, `/specimen`, `/exports/[id]`)
  2. Native Kiro Crew App UI bundle (`apps/crew-app` via `@kirocrew/app-sdk` + `app.json`)
- **Out of scope:** User authentication/accounts (zero-auth instant access per Gate 3); hardcoded logos/favicons; unapproved icon libraries; mock telemetry.
- **Source repo:** New TypeScript monorepo (`marrow/`)

### Approved Gates Ledger

| Gate | Locked Decision | Source |
| :--- | :--- | :--- |
| **Gate 0** | Name: **Marrow**. Identity Fingerprint (§0C): Anatomical dissection & wiring bench. Dials: `DESIGN_VARIANCE: 7`, `MOTION_INTENSITY: 4`, `VISUAL_DENSITY: 7`. | User-approved |
| **Gate 1** | Track: **Frankenstein** + **Best Kiro Crew App** + **Best Demo**. Surfaces: **Dual** (Live Web App + Native Kiro Crew App). Engine: **Full Live Playwright + Included API-less Target App**. Synthesis: **Configurable LLM + Deterministic ARIA Fallback**. | User-selected |
| **Gate 2** | Aesthetic: **Surgical Drafting Dark** (`#090A0C` Obsidian, `#F2EFE9` Bone Ivory). Accent/Status: **Marrow Crimson (`#FF4D5A`) + Verified Emerald (`#3FE09C`) + Guard Amber (`#F5B749`)**. Typography: **Space Grotesk + Inter + IBM Plex Mono**. | User-selected |
| **Gate 3** | Stack: **Unified TypeScript Monorepo** (`Next.js` + `Playwright/MCP Core` + `Kiro Crew App`). Routes: `/`, `/workbench`, `/specimen`, `/exports/[id]`. Nav: **Top bar on Landing + Slim 48px Telemetry Bar & 56px Left Icon Rail in Workbench**. Persistence: **Zero-Auth SQLite Store**. | User-selected |
| **Gate 4** | Landing Flow: **Interactive Dissection Hero + Lean 5-Section Technical Proof Flow**. Specimen Domain: **Legacy Freight & Customs Dispatch Portal**. Copy Voice: **Surgical Engineering Voice, US English**. | User-selected |
| **Gate 5** | Workbench Layout: **Synchronized 3-Pane Split Dissection Bench**. Statechart Engine: **Interactive `@xyflow/react` + Custom SVG Signal Pulse**. Hero Interaction: **Interactive 3-Way Synchronized Hero Dissector**. | User-selected |
| **Gate 6** | Crawl Safety: **Guardrail Interceptor + Destructive Approval Gate**. MCP Verification: **Live In-Workbench MCP JSON-RPC Runner + Playwright Execution**. Specimen Name: **Berth**. | User-selected |
| **Gate 7** | Visual Background: **Stock Photography** (`image-search/site-unsplash-com-dark-minimal-architect-3.jpg`, Unsplash Matte Dark Faceted Prism -> `/assets/marrow-bg-prism.jpg`) behind Hero & Closing Action + CSS 32px hairline drafting grid fallback. Logo/Favicon: **Wordmark Only (`MARROW`) + Comment Slots** until user supplies/approves mark. Icons: **Google Material Icons** via Google Fonts stylesheet. Motion/Graph: **`motion/react` + `@xyflow/react` + CSS Transitions**. | User-selected |

### Evidence and Assumptions

| Statement | Type | Source / link | Confidence / open question |
| :--- | :--- | :--- | :--- |
| Kiroween 2026 requires public GitHub repo, detectable OSS license, un-ignored `/.kiro/` directory, `<3 min` YouTube demo, and Kiro write-up | User-provided & Observed | [kiroween.devpost.com](https://kiroween.devpost.com/) (checked 2026-11-29) | Confirmed |
| Kiro Crew Apps use `app.json`, Vite ESM `dist/index.mjs`, and `@kirocrew/app-sdk` externals (`useAppApi`, `useAppEvents`, `@kirocrew/app-sdk/ui`) | Research-backed | [kiro.dev/docs/crew/apps/build-first-app](https://kiro.dev/docs/crew/apps/build-first-app/) (checked 2026-11-29) | Confirmed |
| `@xyflow/react` `^12.12.0` (MIT), `@modelcontextprotocol/sdk` `^1.30.0` (MIT), `fast-check` `^4.11.0` (MIT), `motion` `^12.34.3` (MIT) | Research-backed | npm registry pages (checked 2026-11-29) | Confirmed |
| Approved Hero & Closing background asset: Unsplash photo `photo-1638864616270-64041b699a50` (`image-search/site-unsplash-com-dark-minimal-architect-3.jpg`), visually inspected & selected by user; available in the GitHub repository (`apps/web/public/assets/`) and workspace/attached image preview | User-selected & Observed | [Unsplash](https://unsplash.com/s/photos/minimalist-wallpaper-dark) (Unsplash License, checked 2026-11-29) | Confirmed |
| Optional LLM enrichment uses `.env` keys (`ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / AWS Bedrock); deterministic ARIA fallback runs without keys | Decision | Gate 1 user choice | Confirmed |

---

## 2. Product, User Task & Identity Fingerprint (§0C)

- **Product purpose:** Compile any API-less web interface into a formal SCXML statechart, verify transitions with `fast-check` property-based testing, guard destructive actions, and emit a working typed MCP server + Kiro Power.
- **Primary user:** AI engineers, automation builders, and Kiroween 2026 judges evaluating Kiro technical depth and real-world agentic impact.
- **Primary task:** Point Marrow at `/specimen` (Berth) or any public URL, inspect the extracted ARIA-to-SCXML graph, review fast-check invariant results and Guardrail approvals, and run live MCP tools against the browser session or export the bundle.
- **Success outcome:** An AI agent executes multi-step UI workflows deterministically through compiled MCP tools instead of brittle screenshot coordinate clicking.
- **Design Dials:** `DESIGN_VARIANCE: 7` (editorial dissection layout without sacrificing engineering legibility), `MOTION_INTENSITY: 4` (signal pulses and crisp mechanical panel transitions only), `VISUAL_DENSITY: 7` (high-signal multi-pane workbench).
- **Project Identity Fingerprint (§0C):**
  - *Product metaphor:* Anatomical dissection & wiring bench.
  - *Composition:* Synchronized split-axis dissection where one canonical `selectedStateId` drives DOM specimen highlights, SCXML node/edge focus, and MCP/PBT telemetry.
  - *Typography:* Space Grotesk display headings, Inter body, IBM Plex Mono tabular telemetry.
  - *Material direction:* Matte obsidian (`#090A0C`) + hairline `1px` blueprint borders + one bespoke architectural macro background plate behind Hero and Closing Action.
  - *Interaction signature:* Bidirectional cross-highlighting across DOM ARIA nodes, SCXML graph states, and MCP tool definitions, plus live state-stepping signal pulses.
  - *Motion character:* Crisp, interruptible `160ms–220ms` telemetry transitions; directional edge pulse only on state execution; zero motion on scrollable code/logs.

### User Journey & Return Behavior

```text
[/] Landing & Interactive Hero Dissector
   │  (Click "OPEN WORKBENCH" or "INSPECT LIVE TARGET")
   ▼
[/workbench?runId=<id>] 3-Pane Compiler Bench
   ├─► Enter target URL (or pick "Berth (/specimen)") ─► Crawl & Compile ─► [SCXML + ARIA + PBT]
   ├─► Run Live MCP Tool (with Guardrail Approval if destructive) ─► [JSON-RPC + Live Screenshot]
   └─► Export Bundle ─► [/exports/<id>] (MCP server + SCXML + EARS + Kiro Power plugin.json)
```

- **Direct-link / refresh behavior:** `/workbench?runId=<id>` hydrates the compiled graph, ARIA snapshot, PBT report, and `selectedStateId` (`&state=<stateId>`) directly from SQLite. Browser Back/Forward navigates cleanly between states and routes.
- **Berth (`/specimen`) state:** Stored in an isolated server-side SQLite/in-memory session per `sessionId` cookie or query token, with a single-click `Reset Berth State` control so judges can replay destructive/cleared transitions cleanly.

---

## 3. Global Design System

### 3.1 Typography & Stylesheet Imports

Include both Google Fonts typography and Google Material Icons in the root document (`apps/web/src/app/layout.tsx` and `globals.css`):

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
<link
  href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap"
  rel="stylesheet"
/>
<link
  href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined"
  rel="stylesheet"
/>
```

- `--font-display`: `'Space Grotesk', sans-serif` — section titles, hero display headline, metric figures.
- `--font-body`: `'Inter', sans-serif` — body copy, workbench labels, form controls.
- `--font-mono`: `'IBM Plex Mono', monospace` (`font-variant-numeric: tabular-nums`) — ARIA roles, SCXML state IDs, guard expressions, EARS specs, fast-check seeds, MCP JSON-RPC frames.

### 3.2 Semantic Design Tokens (`globals.css`)

Define all colors centrally as CSS custom properties and map them into Tailwind v4 `@theme` (or `tailwind.config.ts`). Components MUST reference semantic tokens (`bg-surface`, `text-ivory`, `border-hairline`, etc.) or `var(--...)` rather than arbitrary inline hex literals.

```css
:root {
  /* Surfaces */
  --bg-canvas:          #090A0C;
  --bg-panel:           #0F1115;
  --bg-surface:         #15181E;
  --bg-elevated:        #1C2028;

  /* Ink */
  --text-primary:       #F2EFE9;
  --text-secondary:     #9CA3AF;
  --text-muted:         #5C6370;

  /* Semantic & Signal Accents */
  --accent-crimson:     #FF4D5A;
  --accent-crimson-dim: rgba(255, 77, 90, 0.14);
  --status-verified:    #3FE09C;
  --status-verified-dim:rgba(63, 224, 156, 0.12);
  --status-guard:       #F5B749;
  --status-guard-dim:   rgba(245, 183, 73, 0.14);
  --status-error:       #FF4D5A;

  /* Hairlines & Drafting Grid */
  --border-subtle:      rgba(242, 239, 233, 0.08);
  --border-default:     rgba(242, 239, 233, 0.14);
  --border-active:      rgba(255, 77, 90, 0.55);
  --grid-line:          rgba(242, 239, 233, 0.035);

  /* Radii & Motion */
  --radius-xs:          2px;
  --radius-sm:          4px;
  --radius-md:          6px;
  --radius-lg:          8px;
  --ease-mechanical:    cubic-bezier(0.22, 1, 0.36, 1);
  --dur-micro:          140ms;
  --dur-panel:          200ms;
  --dur-pulse:          420ms;
}
```

### 3.3 Global Z-Index Map

```text
z-0:   Page canvas background (#090A0C) & hero/closing background image plate
z-5:   Subtle CSS 32px hairline drafting grid overlay (pointer-events-none)
z-10:  Primary page sections & 3-pane workbench containers
z-20:  Interactive Hero Dissector card, floating SCXML graph controls & minimap
z-30:  Sticky Landing header / Workbench 48px Telemetry Bar & 56px Left Icon Rail
z-40:  Slide-over Inspection Sheet / Mobile Workbench pane drawer
z-45:  Modal backdrop scrim (bg-black/75 backdrop-blur-xs)
z-50:  Guardrail Interceptor Confirmation Dialog & Command/Target Quick-Switch Modal
z-60:  Accessible Status Toast / Live Region announcements
```

### 3.4 Brand Marks & Iconography Policy

- **Brand Asset:** Wordmark only (`MARROW`) rendered in uppercase `font-mono text-xs font-semibold tracking-[0.28em] text-[var(--text-primary)]`.
- **Logo & Favicon Slots:** Leave explicit comment slots in layout & header; NEVER invent or hardcode an SVG emblem without user approval:
  - `{/* Logo slot: replace with /logo.svg once supplied or approved */}`
  - `<!-- Favicon slot: replace with /favicon.ico once supplied or approved -->`
- **Icon Family:** **Google Material Icons Outlined** (`className="material-icons-outlined"`), fixed `18px` (`text-[18px]`) in toolbars/buttons and `16px` (`text-[16px]`) inside dense tree/table rows.
- **Exact Permitted Ligatures:** `account_tree` (Statechart), `lan` (ARIA Tree), `terminal` (MCP Runner), `verified_user` (PBT Verified), `warning_amber` (Guardrail), `play_arrow` (Run / Execute), `stop` (Cancel), `download` (Export Bundle), `content_copy` (Copy), `check` (Success), `close` (Close), `refresh` (Reset/Recrawl), `open_in_new` (Inspect), `shield` (Safety Gate), `bolt` (Power/Trigger), `chevron_right` (Expand), `menu` (Mobile nav).
- **Forbidden:** Emoji, Unicode symbols (`✓`, `⚙`), or `lucide-react`. Decorative icons receive `aria-hidden="true"`; icon-only buttons require explicit `aria-label`.

### 3.5 Interface Copy Rules

- **Voice:** Surgical engineering voice, US English.
- **Punctuation:** Full stop ends a thought; comma carries it on. **Zero em dashes (`—`) anywhere in user-facing UI strings** (use colons, commas, or full stops instead).
- **No hype or fake evidence:** Never use words like *seamlessly*, *revolutionary*, or *cutting-edge*. Never display invented customer logos, unverified user counts, or fake latency claims.

---

## 4. Information Architecture & Page Map

```text
marrow/
├── /                       Landing Page (Hero Dissector + 5-Section Technical Proof)
├── /workbench              3-Pane Synchronized Statechart-to-MCP Compiler Bench
├── /specimen               Berth: Real API-less Legacy Freight & Customs Portal (DOM-only)
├── /exports/[id]           Compiled Package Inspector (MCP Server, SCXML, EARS, Kiro Power)
└── [Kiro Crew Dashboard]   @kirocrew/app-sdk ESM bundle (Marrow Crew App Sidebar View)
```

| Route / Surface | User Purpose | Primary Action | Recipe / Composition |
| :--- | :--- | :--- | :--- |
| `/` | Understand Marrow & test live state-to-MCP sync immediately | Open Workbench / Trigger Hero Transition | Interactive Fold Hero + Lean 5-Section Technical Proof (`COMPOSITION_RECIPES.md` #3, #4, #9) |
| `/workbench` | Crawl URL or Berth, inspect ARIA/SCXML/PBT, execute live MCP tools | `Compile Target` / `Run MCP Tool` | Task Workbench (`#17`) + Spatial Selector (`#26`) |
| `/specimen` | Realistic API-less legacy customs portal for live crawling & testing | Submit Manifest / Hold / Void | Multi-step Form + Filterable Table (`#18`, `#20`) |
| `/exports/[id]` | Inspect & download generated MCP Server, SCXML, EARS, `plugin.json` | `Download Kiro Power Bundle` | Browse -> Detail (`#18`) |
| Crew App UI | Run unattended Marrow crawls & inspect Guardrail alerts inside Kiro Crew | `Approve Guarded Transition` | `@kirocrew/app-sdk` Operations Overview (`#19`) |

---

## 5. Page & Screen Specifications (Implementation-Ready)

### 5.1 Shared Landing Header (`LandingHeader`)

| Element | Semantic Structure & Copy | Exact Tailwind Classes | States & Responsive |
| :--- | :--- | :--- | :--- |
| **Header Bar** | `<header>` sticky top nav | `sticky top-0 z-30 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 backdrop-blur-md` | Always visible |
| **Inner Container** | Flex row | `mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8` | Responsive padding |
| **Wordmark Link** | `<Link href="/">` `{/* Logo slot */}` `MARROW` | `flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.28em] text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-crimson)]` | Focus ring visible |
| **Desktop Nav Links** | `<nav aria-label="Primary">` (`Pipeline`, `Berth Target`, `Kiro Stack`) | `hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]` (each link `hover:text-[var(--text-primary)] transition-colors duration-150`) | Hidden `<md` |
| **Right Action Cluster** | Primary CTA + Mobile Menu Trigger | `flex items-center gap-2.5` | Always accessible |
| **Primary CTA** | `<Link href="/workbench">OPEN WORKBENCH</Link>` | `inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-3.5 py-2 sm:px-4 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[#090A0C] hover:bg-[#FF6873] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]` | High contrast >= 7:1 |
| **Mobile Menu Button (`<md`)** | `<button type="button" aria-expanded={open} aria-controls="mobile-nav-drawer" aria-label="Toggle navigation menu">` with Material Icon `menu` / `close` | `inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] text-[var(--text-primary)] md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-crimson)]` | `>= 40x40px` touch target; visible `<md` only |
| **Mobile Backdrop Scrim** | `<div aria-hidden="true">` (rendered when `open === true`) | `fixed inset-0 top-14 z-45 bg-black/75 backdrop-blur-xs md:hidden` | Click closes drawer & returns focus to trigger |
| **Mobile Disclosure Drawer** | `<nav id="mobile-nav-drawer" aria-label="Mobile navigation">` (`Pipeline`, `Berth Target`, `Kiro Stack`, `Open Workbench`) | `fixed inset-x-0 top-14 z-50 flex flex-col gap-1 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-4 py-4 shadow-2xl md:hidden` (each link `flex min-h-[44px] items-center justify-between border-b border-[var(--border-subtle)] last:border-b-0 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-primary)]`) | Closes on link click, outside scrim press, or `Escape`; restores focus to menu button |

---

### 5.2 Route `/`: Interactive Dissection Hero & Lean 5-Section Proof

#### Section 1: Hero + Interactive 3-Way Synchronized Dissector
- **Lead:** Left headline & target launch CTA; right interactive 3-column live dissection stage preloaded from Berth’s real compiled schema.
- **Background:** Approved Unsplash dark architectural prism plate (`apps/web/public/assets/marrow-bg-prism.jpg`, copied from `image-search/site-unsplash-com-dark-minimal-architect-3.jpg`) at `z-0` with deep pure-black `#000000` outer field + left-heavy `#090A0C` gradient scrim so left headline contrast stays > 12:1.

| Element | Semantic Structure & Exact Copy | Exact Tailwind Classes | States / Interaction |
| :--- | :--- | :--- | :--- |
| **Hero Wrapper** | `<section>` full-bleed atmospheric frame | `relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20 lg:py-24` | `z-10` content over `z-0` plate |
| **Background Plate** | `<picture>` serving `16:9` desktop plate `/assets/marrow-bg-prism-16x9.jpg` (`>=lg`) & `4:3` mobile plate `/assets/marrow-bg-prism-4x3.jpg` (`<lg`), `alt=""`, `aria-hidden="true"` | `pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-45` + scrim `pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[var(--bg-canvas)]/90 via-[var(--bg-canvas)]/75 to-[var(--bg-canvas)]/95 lg:bg-gradient-to-r lg:from-[var(--bg-canvas)] lg:via-[var(--bg-canvas)]/82 lg:to-[var(--bg-canvas)]/55` | Static; falls back cleanly to `#090A0C` + CSS 32px hairline grid |
| **Grid Container** | 12-column asymmetric split | `relative z-10 mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8` | Stacks `<lg` |
| **Left Copy Column** | `lg:col-span-5` | `flex flex-col items-start` | Lead reading path |
| **Eyebrow** | `<span>` `FORMAL STATECHART-TO-MCP COMPILER` | `mb-4 inline-flex items-center gap-2 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--bg-panel)]/90 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--status-verified)]` | Static |
| **H1 Headline** | `<h1>` `COMPILE ANY WEB UI INTO A TYPED MCP SERVER.` | `font-[var(--font-display)] text-4xl font-bold uppercase leading-[0.96] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem]` | Crisp, 3-breakpoint scale |
| **Subheadline** | `<p>` `Marrow extracts live ARIA trees with Playwright, compiles formal SCXML statecharts, fuzzes transitions with fast-check, and exports verified MCP tools for Kiro.` | `mt-5 max-w-[48ch] font-[var(--font-body)] text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]` | No em dashes |
| **CTA Row** | Primary + Secondary links | `mt-8 flex flex-wrap items-center gap-3.5` | Keyboard accessible |
| **Primary CTA** | `<Link href="/workbench?target=berth">INSPECT BERTH LIVE</Link>` | `inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#090A0C] hover:bg-[#FF6873] transition-colors duration-150` | Opens pre-wired live target |
| **Secondary CTA** | `<Link href="/specimen">VIEW TARGET PORTAL</Link>` | `inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] px-5 py-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-primary)] hover:border-[var(--text-primary)]/40 transition-colors duration-150` | Opens `/specimen` directly |
| **Right Interactive Dissector** | `lg:col-span-7` interactive specimen stage | `relative z-20 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-panel)]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden` | Canonical `selectedStateId` drives all 3 tabs/columns |
| **Dissector Toolbar** | Header strip inside widget (`BERTH CUSTOMS DISPATCH · STATE: <id>`) + Reset button | `flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]` | Live badge reflects active state |
| **3-Way Sync Grid** | 3 sub-panels inside Dissector: (A) Clickable SCXML States, (B) Matched ARIA Anchor, (C) Compiled MCP Call + `fast-check` Invariant | `grid grid-cols-1 divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0` | Clicking any state button (`ManifestDraft`, `InspectionHold`, `Cleared`, `VoidConfirm [GUARDED]`) synchronizes all 3 panels + animates edge pulse |
| **State Pill Button (Selected vs Idle)** | `<button type="button">` inside Panel A | Active: `w-full flex items-center justify-between rounded-[var(--radius-xs)] border border-[var(--border-active)] bg-[var(--accent-crimson-dim)] px-3 py-2 text-left font-mono text-xs text-[var(--text-primary)]` / Idle: `... border-transparent bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-default)]` | Guarded state uses `border-[var(--status-guard)]/50 text-[var(--status-guard)]` |

#### Section 2: The Problem (Brittle Vision Agents vs Formal Statecharts)
- **Recipe:** Editorial statement (`#2`) + Before/Outcome Comparison (`#4`).
- **Exact Copy:**
  - Eyebrow: `THE FAILURE MODE`
  - Headline: `VISION CLICKING BREAKS WHEN ONE PIXEL SHIFTS.`
  - Body: `Screenshot agents guess coordinates on every turn. They burn tokens on layout noise, silently misfire on disabled controls, and lack formal guarantees before clicking irreversible buttons.`
  - Two-column factual contrast cards (`Vision-Only Scraping` vs `Marrow SCXML-to-MCP`): explicit structural comparison rows (`Anchor`, `Control Model`, `Destructive Safety`, `Verification`).
- **Exact Wrapper Classes:** `mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24 border-b border-[var(--border-subtle)]` with `grid grid-cols-1 gap-6 lg:grid-cols-2 mt-10`.

#### Section 3: Three-Stage Compiler Pipeline
- **Recipe:** Capability map (`#9`) + Feature sequence (`#8`).
- **Stages:**
  1. `01 : EXTRACT` — `Playwright ARIA Tree & Transition Probe`: Captures accessible roles, names, disabled states, and form constraints across live routes.
  2. `02 : VERIFY` — `W3C SCXML + fast-check PBT`: Compiles compound states and EARS specifications, then fuzzes transition sequences to surface dead-ends and guard violations before export.
  3. `03 : COMPILE` — `Typed MCP Server & Kiro Power`: Emits a standalone TypeScript MCP server (`@modelcontextprotocol/sdk`), a one-click Kiro Power (`plugin.json`), and a Kiro Crew app manifest.
- **Exact Wrapper Classes:** `grid grid-cols-1 gap-4 md:grid-cols-3` where each card uses `rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)] p-6 flex flex-col justify-between`.

#### Section 4: Live Verification & Kiro Stack Proof
- **Recipe:** Operations proof (`#19`, honest contract-free facts—no invented metrics).
- **Content:** Shows live stats pulled from Marrow’s actual SQLite database on the server (`Targets Compiled`, `SCXML Transitions Verified`, `PBT Cases Executed`, `Guarded Actions Flagged`), plus 4 architectural cards detailing how Marrow uses **Kiro Specs**, **Agent Hooks**, **fast-check PBT**, and **Kiro Crew App SDK**.
- **Rule:** If SQLite has 0 user runs beyond the seeded Berth target, display the exact real count (`1` verified specimen compiled), never fake thousands.

#### Section 5: Closing Action & Footer
- **Closing Action:** Reuses `/assets/marrow-bg-prism-16x9.jpg` (`<picture>` fallback `/assets/marrow-bg-prism-4x3.jpg`) at `opacity-30` with a centered radial `#090A0C` scrim behind `COMPILE YOUR FIRST API-LESS TARGET.` + `OPEN WORKBENCH` CTA (`relative overflow-hidden py-20 lg:py-28 border-t border-[var(--border-subtle)]`).
- **Footer:** Wordmark `MARROW`, attribution (`Built for Kiroween 2026: Frankenstein + Best Kiro Crew App`), links (`Workbench`, `Berth Specimen`, `GitHub`, `Kiro Docs`), copyright `© 2026 Marrow`.

---

### 5.3 Route `/workbench`: 3-Pane Synchronized Statechart-to-MCP Compiler

**Recipe:** Task Workbench (`#17`) + Spatial Selector (`#26`).

```text
+-----------------------------------------------------------------------------+
| [48px Telemetry Bar]: MARROW | Target URL Input | [Berth Preset] | Compile  |
+----+----------------------+---------------------------+---------------------+
| 56 | PANE 1 (28%)         | PANE 2 (42%)              | PANE 3 (30%)        |
| px | Target Browser       | Interactive SCXML         | Tabs:               |
|    | Screenshot +         | Statechart Canvas         | [MCP Tools]         |
| I  | Synchronized         | (@xyflow/react)           | [EARS & SCXML]      |
| c  | ARIA Tree Inspector  |                           | [fast-check PBT]    |
| o  |                      | + Guarded Node Badges     | [Live JSON-RPC]     |
| n  | (Highlight overlays  | + Signal Edge Pulse       |                     |
| R  |  selectedStateId)    | + Keyboard Stepper        | [Download Bundle]   |
| a  |                      |                           |                     |
| i  |                      |                           |                     |
| l  |                      |                           |                     |
+----+----------------------+---------------------------+---------------------+
```

#### Exact Element-Level Classes (`/workbench`)

| Element | Semantic Role & Exact Copy | Exact Tailwind Classes | Behavior & States |
| :--- | :--- | :--- | :--- |
| **Workbench Shell** | Full-viewport app frame (`100dvh` on desktop) | `flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]` | On `<lg`, switches to `min-h-[100dvh] h-auto overflow-y-auto` with mobile pane switcher tabs |
| **Top Telemetry Bar** | `48px` header with target URL input, Berth quick-load, `COMPILE TARGET` button, status pill | `flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-3 sm:px-4 z-30` | Input disables during crawl; shows `CANCELLING` / `COMPILING` / `READY` |
| **URL Input** | `<input type="url" aria-label="Target web app URL">` | `h-8 w-full max-w-md rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-crimson)] focus:outline-none` | Validation inline if URL invalid/unreachable |
| **Compile CTA** | `<button type="submit">COMPILE TARGET</button>` | `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#090A0C] hover:bg-[#FF6873] disabled:opacity-50 transition-colors` | Triggers `/api/compile` |
| **Left Icon Rail** | `56px` vertical tool switcher (`Runs`, `Berth`, `Export`) | `hidden lg:flex w-14 shrink-0 flex-col items-center gap-2 border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] py-3 z-30` | `aria-label` on every icon button |
| **3-Pane Workspace** | Main split body | `flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-12` | Pane 1 `lg:col-span-3`, Pane 2 `lg:col-span-5`, Pane 3 `lg:col-span-4` |
| **Pane 1: Browser + ARIA** | Target capture + expandable accessible tree | `flex min-h-0 flex-col border-b border-[var(--border-subtle)] lg:border-b-0 lg:border-r bg-[var(--bg-canvas)] overflow-hidden` | Shows live Playwright viewport screenshot with crimson bounding box around active state's anchor + scrollable ARIA node list |
| **Pane 2: SCXML Canvas** | `@xyflow/react` statechart stage | `relative min-h-[380px] flex-1 bg-[var(--bg-canvas)] [background-image:linear-gradient(to_right,var(--grid-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--grid-line)_1px,transparent_1px)] [background-size:32px_32px]` | Includes accessible toolbar (`Zoom In`, `Zoom Out`, `Fit View`, `Prev State`, `Next State`) in DOM above canvas (`z-20`) |
| **Custom SCXML State Node** | Node inside `@xyflow/react` | Selected: `min-w-[172px] rounded-[var(--radius-md)] border border-[var(--accent-crimson)] bg-[var(--bg-elevated)] px-3.5 py-2.5 shadow-[0_0_0_1px_var(--accent-crimson)]` / Guarded: `... border-[var(--status-guard)] bg-[var(--bg-panel)]` / Default: `... border-[var(--border-default)] bg-[var(--bg-panel)]` | Displays state ID (`font-mono text-xs`), role summary (`text-[11px] text-[var(--text-secondary)]`), and status chip |
| **Pane 3: Inspector Tabs** | Tabbed panel (`MCP Tools`, `EARS & SCXML`, `PBT Fuzzer`, `Live Runner`) | `flex min-h-0 flex-col border-t border-[var(--border-subtle)] lg:border-t-0 lg:border-l bg-[var(--bg-panel)] overflow-hidden` | Tablist `role="tablist"` with keyboard arrow navigation |
| **Guardrail Modal** | `<dialog>` blocking destructive tool execution (`void_manifest`, `delete`, etc.) | `fixed inset-0 z-50 m-auto max-w-md rounded-[var(--radius-md)] border border-[var(--status-guard)]/60 bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/75` | Lists exact DOM selector, target URL, and state transition; requires explicit `APPROVE EXECUTION` or `CANCEL` |

---

### 5.4 Route `/specimen`: Berth (API-less Legacy Freight & Customs Portal)

- **Purpose:** A realistic, completely functional, **zero-REST-API** web portal whose transitions happen purely via DOM state & HTML form/action events—specifically designed so Playwright crawls it, Marrow compiles it, and judges can watch live MCP tool execution mutate Berth in real time!
- **Visual Identity of Berth:** Deliberately styled as a clean, crisp **high-density legacy maritime logistics ledger** (distinct from Marrow’s obsidian drafting theme—light slate/steel `#F4F5F7` portal surface inside a clear `BERTH SPECIMEN TARGET · DOM-ONLY PORTAL` top banner with a `Reset Specimen` button) so it reads unmistakably as an external legacy web application!
- **States & Interactive Workflows inside Berth (compiles into 7+ formal SCXML states & MCP tools):**
  1. `LedgerView` — Filterable/searchable container manifest table (Container ID, Vessel, Customs Status: `Pending`, `Hold`, `Cleared`, `Voided`).
  2. `ManifestWizardStep1` -> `ManifestWizardStep2` — Multi-step modal/panel to register a new container manifest (validates ISO container format `^[A-Z]{4}[0-9]{7}$` and weight `> 0`).
  3. `ClearanceInspect` — Detail drawer for a selected container showing bill of lading & inspection flags.
  4. `HoldReleaseModal` — Conditional modal requiring an inspector note (`>= 8 chars`) before clearing a `Hold` container.
  5. `VoidManifestConfirm` (**Destructive / Guarded**) — Requires typing `"VOID"` or confirming destructive voiding; Marrow’s Guardrail Interceptor automatically flags this button with a `Guard Amber` boundary!

---

### 5.5 Route `/exports/[id]`: Compiled Package Inspector

- **Purpose:** View and download the complete generated artifact tree for any compiled target (`server.ts` MCP server, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, and `plugin.json` Kiro Power manifest).
- **Exact Layout Classes:** `mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8` featuring a 2-column file tree (`lg:col-span-3`) + syntax-highlighted read-only code viewer (`lg:col-span-9`) with `Copy File` (`content_copy` -> `check` for 1800ms) and `Download .zip Bundle` (`download`).

---

### 5.6 Kiro Crew App UI (`apps/crew-app`)

- **Host Environment:** Runs inside Kiro Crew dashboard via `@kirocrew/app-sdk` hooks (`useAppApi`, `useAppEvents`, `useTheme`, `useNotify`, `useNavBadge`, `useChatLauncher`) and `@kirocrew/app-sdk/ui` primitives (`PageHeader`, `StatCard`, `Card`, `CardTitle`, `Btn`, `Badge`, `EmptyState`, `Input`).
- **Role:** Allows Kiro Crew bots to run scheduled target UI drift checks (e.g., alerting via WebSocket `app_event` + updating `useNavBadge(pendingApprovalsCount)` when a target portal’s DOM breaks a compiled SCXML invariant or triggers a Guardrail gate).
- **Build Rule:** `vite.config.ts` MUST mark `['react', 'react-dom', 'react/jsx-runtime', /^@kirocrew\/app-sdk/]` as Rollup externals so it shares the host React instance cleanly.

---

## 6. Assets & Visual Background Brief (Gate 7 — Full `IMAGEGEN_SKILL.md` Specification)

Following `IMAGEGEN_SKILL.md`, Marrow uses **zero fake UI mockups**, **zero unverified AI renders**, and **zero clichéd Halloween graphics**. After reviewing both AI-generated options (skipped) and stock search candidates in the workspace, the user selected the inspected **Unsplash Matte Dark Faceted Prism** (`image-search/site-unsplash-com-dark-minimal-architect-3.jpg`) as the approved visual background plate.

### 6.1 Sourcing & Asset Inventory Table

| Asset Path | Role | Workspace Origin & Provenance | License | Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `/assets/marrow-bg-prism-16x9.jpg` (`1920x1080`, `16:9` desktop plate) & `/assets/marrow-bg-prism-4x3.jpg` (`1600x1215`, `<lg` plate) | Section background (`Hero` & `Closing Action`) | Can be viewed directly in the GitHub repository (`apps/web/public/assets/`) or in the attached/workspace image (`image-search/site-unsplash-com-dark-minimal-architect-3.jpg`, `3000x2279`, `4:3`, verified `#000000` outer corners `(0,0,0)`) — [Unsplash](https://unsplash.com/s/photos/minimalist-wallpaper-dark) | Unsplash License (free commercial & non-commercial use; verified 2026-11-29) | Pure `#090A0C` Obsidian + CSS `32px` hairline drafting grid (`var(--grid-line)`) |

### 6.2 Complete 9-Field Art Brief (`IMAGEGEN_SKILL.md`)

```text
Role: Section background (Hero and Closing Action only; never used inside /workbench or /specimen)
Subject and meaning: Overlapping matte dark-charcoal geometric facets forming a subtle structural pyramid emerging from deep pure-black space—evoking latent structural geometry extracted from opaque UI surfaces.
Visual style or medium: Low-key minimalist architectural/3D matte render photography.
Composition and safe space for UI: Because the source image is 3000x2279 (4:3) with pure #000000 outer corners (0,0,0), placing it directly in a wide 16:9 container with object-cover would clip the prism apex and base. At build time we composite it seamlessly onto a true 16:9 (1920x1080) #000000 canvas shifted slightly right-of-center so the entire prism sits intact behind the Hero Dissector while keeping the left 55% deep, clean negative space for the H1 and CTAs.
Camera, crop, and aspect ratio:
  - Desktop (>=1024px): 1920x1080 (16:9) optimized JPEG (`marrow-bg-prism-16x9.jpg`).
  - Tablet/Mobile (<1024px): 1600x1215 (4:3) optimized JPEG (`marrow-bg-prism-4x3.jpg`) via <picture><source media="(min-width: 1024px)" ... /></picture>.
Lighting, color, material, texture: Pure black (#000000) field with matte charcoal (#1A1D22–#2E3239) directional facet highlights; zero competing hue saturation so Marrow Crimson (#FF4D5A) and Verified Emerald (#3FE09C) stay unmistakable.
Motion: Static background plate only (no parallax scroll-scrub or video bloat).
Detail and realism level: Smooth, low-noise matte architectural gradients; zero artifacting or seam lines.
No-go list: No readable text, no fake dashboards, no skulls/pumpkins, no glowing neon grids, no invented logos or watermarks.
Target breakpoints and alternate crops:
  - Desktop (>=1024px): 16:9 plate with object-cover object-center opacity-45 + horizontal left-to-right scrim.
  - Tablet/Mobile (<1024px): 4:3 plate with vertical top-to-bottom dark scrim (bg-gradient-to-b from-[var(--bg-canvas)]/90 via-[var(--bg-canvas)]/75 to-[var(--bg-canvas)]/95) so stacked Hero Dissector and copy remain crisp at 375px.
```

---

## 7. Interactions, State & Motion Contracts

### 7.1 Canonical Synchronized Selection Contract

One authoritative `selectedStateId: string` (mirrored in URL `?state=<id>` inside `/workbench`) drives:
1. Active highlight bounding box in **Pane 1** (Target Browser Capture & ARIA Tree node scroll-into-view).
2. Active node border & connected outgoing edge highlights in **Pane 2** (`@xyflow/react` SCXML Graph).
3. Filtered MCP tool schema, EARS requirement line, and PBT transition trace in **Pane 3**.

Hovering a node previews (`hoveredStateId`) with a subtle `rgba(242,239,233,0.18)` border only; clicking or pressing `Enter` commits `selectedStateId`.

### 7.2 Gesture & Input Ownership Table

| Surface | Input It Owns | Input It Yields | Boundary / Cancellation / Keyboard Alt |
| :--- | :--- | :--- | :--- |
| **Pane 2 (`@xyflow/react` Canvas)** | Pointer drag pan, pinch/Ctrl+wheel zoom, node drag | Normal wheel scroll outside canvas; Escape closes active modal | Explicit DOM buttons (`+`, `-`, `Fit`, `Prev State`, `Next State`) + ArrowLeft/Right node stepping |
| **Pane 1 & Pane 3 Scroll Areas** | Vertical/horizontal overflow scroll (`overscroll-contain`) | Never chains scroll into Pane 2 zoom | Standard keyboard PageUp/Down & Tab navigation |
| **Hero 3-Way Dissector** | Click/Enter on state pills | Normal vertical page scroll (`touch-action: pan-y`) | Full `button` semantics + arrow-key state switching |

### 7.3 Async & Pipeline State Transition Table

| Current State | Event / Guard | Next State | Visible Feedback | Data Kept / Cleared |
| :--- | :--- | :--- | :--- | :--- |
| `Idle` | Submit valid URL / Berth | `Crawling` | Telemetry bar shows pulsing Crimson dot + `PLAYWRIGHT DISSECTING ARIA...` + Cancel button | Previous run stays visible in dimmed state or skeleton until nodes stream |
| `Crawling` | User clicks `Stop` or timeout | `Cancelled / Error` | Error banner with cause + `RETRY COMPILE` button | Input URL preserved |
| `Crawling` | ARIA tree extracted | `Compiling_SCXML` | Status updates to `SYNTHESIZING SCXML & EARS...` | Crawl snapshot preserved in SQLite |
| `Compiling_SCXML` | SCXML valid | `Fuzzing_PBT` | Status updates to `RUNNING FAST-CHECK INVARIANTS (100 RUNS)...` | Graph renders immediately while PBT streams |
| `Fuzzing_PBT` | PBT finishes | `Ready` | Emerald `VERIFIED` or Amber `COUNTEREXAMPLE FOUND` badge | Full compiled run persisted in SQLite (`?runId=`) |
| `Ready` | Call guarded MCP tool | `Awaiting_Guardrail` | `<dialog>` opens showing selector & state transition | Session paused safely; zero destructive action fired until `APPROVE EXECUTION` |

### 7.4 Motion Specification (`MOTION_INTENSITY: 4`)

| Motion | Purpose & Trigger | Start -> End | Duration & Easing | Reduced-Motion & Cleanup |
| :--- | :--- | :--- | :--- | :--- |
| **SCXML Edge Signal Pulse** | Shows exact transition fired by Hero Dissector or Live MCP Runner | SVG `stroke-dashoffset` travel along active path (`0 -> 100%`) | `420ms`, `cubic-bezier(0.22, 1, 0.36, 1)`, single-shot per execution | Instant static crimson edge highlight; no animated dash |
| **Inspector Panel Cross-Swap** | Smoothly refreshes Pane 3 details on `selectedStateId` change | `opacity: 0.7 -> 1`, `y: 4px -> 0` | `160ms`, `easeOut`, interruptible | Instant swap (`duration: 0`) |
| **Guardrail Modal Open/Close** | Clarifies blocking safety boundary | `scale: 0.97 -> 1`, `opacity: 0 -> 1` | `180ms`, `cubic-bezier(0.22, 1, 0.36, 1)` | Instant open/close |
| **Skeleton Shimmer** | Indicates active crawl/fuzzing without layout shift | CSS background-position sweep on `bg-[var(--bg-surface)]` | `1400ms linear infinite`, stops immediately on settle | Solid static muted surface (`opacity-70`) |

---

## 8. Responsive & Adaptive Behavior

| Breakpoint / Context | Layout Change | Navigation / Input Change | What Must Remain Visible |
| :--- | :--- | :--- | :--- |
| **Small Phone (`320px–639px`)** | Landing grids stack `grid-cols-1`; Hero Dissector stacks its 3 sub-panels vertically (`divide-y`). `/workbench` renders a compact single-pane switcher (`[ARIA] [Graph] [MCP/PBT]`). | Telemetry bar wraps URL input above action buttons (`flex-wrap`); touch targets `>= 44x44px`. | Target URL input, Compile button, active state name, and primary Guardrail controls. |
| **Tablet (`640px–1023px`)** | Hero Dissector shows 3 columns (`md:grid-cols-3`); `/workbench` shows 2-column split (Graph + active Inspector tab). | Left icon rail collapses into compact tab bar. | Active SCXML graph + live state details. |
| **Desktop (`>= 1024px`)** | Full 12-col Landing grid; `/workbench` full 3-pane split (`3 / 5 / 4` cols) inside `100dvh` frame. | Persistent `56px` left icon rail + `48px` top telemetry bar. | All 3 panes simultaneously without horizontal page overflow. |
| **Reduced Motion / Enlarged Text** | `prefers-reduced-motion` freezes all pulses/shimmers; font sizes use `rem` and containers expand cleanly up to 200% zoom. | All tooltips/hovers duplicated in click/focus states. | Full readability and zero clipped labels. |

---

## 9. Accessibility & Usability (WCAG 2.2 AA)

- **Landmarks & Headings:** Single `<h1>` per route, semantic `<header>`, `<nav>`, `<main>`, `<footer>`, `<dialog>`.
- **Focus & Keyboard:** Visible `2px` `--accent-crimson` or `--text-primary` focus ring on every interactive control; full arrow-key navigation across Workbench tabs and SCXML node stepper buttons (`Prev State` / `Next State`) so users never depend on canvas dragging.
- **Screen Reader Live Regions:** `aria-live="polite"` region announces compile stage transitions (`"Compiling SCXML"`, `"PBT complete: 100 runs passed"`) and Guardrail traps (`aria-live="assertive"`).
- **Target Sizes & Contrast:** Interactive controls maintain `>= 44x44px` hit areas on touch layouts (or `>= 24x24px` minimum in dense desktop trees with spacing); all foreground/background pairs meet `>= 4.5:1` contrast (`#F2EFE9` on `#090A0C` is `> 17:1`).

---

## 10. Technical Approach & Dependencies

| Package / Tool | Category | Purpose | Version / License (Verified 2026-11-29) |
| :--- | :--- | :--- | :--- |
| `next` + `react` + `tailwindcss` | Runtime | Web app, API routes, `/specimen` portal, Tailwind styling | Latest stable (MIT) |
| `@xyflow/react` | Runtime | Interactive SCXML statechart graph + custom nodes/edges | `^12.12.0` (MIT) |
| `motion` (`motion/react`) | Runtime | Mechanical transitions & modal/panel animations | `^12.34.3` (MIT) |
| `playwright` | Runtime / Core | Live browser crawling, ARIA tree snapshots, MCP live runner | Latest stable (Apache-2.0) |
| `fast-check` | Runtime / Core | Property-based fuzzing of compiled SCXML state invariants | `^4.11.0` (MIT) |
| `@modelcontextprotocol/sdk` | Runtime / Core | Typed MCP server generation & live JSON-RPC execution | `^1.30.0` (MIT) |
| `better-sqlite3` (or `node:sqlite`) | Runtime / Core | Zero-auth persistence for runs, graphs, PBT logs, Berth state | Latest stable (MIT) |
| `@kirocrew/app-sdk` | Host External | Kiro Crew dashboard hooks & UI primitives (marked external in Vite) | Kiro Crew SDK |

---

## 11. Acceptance Criteria

- [ ] Hero 3-way interactive dissector synchronizes state pill selection across ARIA anchor, SCXML edge highlight, and MCP/PBT preview with zero mock claims.
- [ ] Entering `/specimen` (or any valid public URL) in `/workbench` triggers a real Playwright crawl, generates a valid W3C SCXML document + EARS spec, executes `fast-check` property tests, and persists the run in SQLite.
- [ ] Destructive Berth controls (`Void Manifest`) are flagged with Guard Amber badges in SCXML and trigger the blocking Guardrail `<dialog>` before execution in the Live MCP Runner.
- [ ] `/exports/[id]` renders real downloadable `server.ts`, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, and `plugin.json` (Kiro Power).
- [ ] `apps/crew-app` builds cleanly into `dist/index.mjs` with `@kirocrew/app-sdk` marked external and valid `app.json`.
- [ ] No em dashes (`—`) exist in any UI string; no `lucide-react` or emojis exist anywhere; logo and favicon remain comment slots until supplied/approved.
- [ ] Responsive behavior verified at `375px`, `768px`, and `1440px` with zero horizontal overflow and usable reduced-motion state.

---

## 12. Spec Completeness Check

- [x] Every requested route (`/`, `/workbench`, `/specimen`, `/exports/[id]`, Crew App) and state is represented.
- [x] Every primary action has an explicit trigger, outcome, feedback, and recovery path.
- [x] Exact literal Tailwind classes are included for all key components and wrappers.
- [x] Custom motion specifies start/end values, timing, easing, interruption, and reduced-motion fallbacks.
- [x] Assets state exact roles (`background`), composition, safe zones, licenses, and fallbacks.
- [x] Approved Gates 0–7 are honored without silent assumptions.
- [x] Mandatory **RULE: COMPLETE IMPLEMENTATION — NO UNFINISHED WORK** is embedded cleanly.
