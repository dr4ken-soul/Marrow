import Link from 'next/link';
import { headers } from 'next/headers';
import { LandingHeader } from '@/components/LandingHeader';
import { HeroDissector, type HeroStateDatum } from '@/components/HeroDissector';
import { Reveal } from '@/components/Reveal';
import { StatCounter } from '@/components/StatCounter';
import { compileTarget, getRun, getStats, listRuns } from '@marrow/core';

export const dynamic = 'force-dynamic';

async function ensureReferenceRun() {
  const existing = (await listRuns(20)).find((summary) => summary.stateCount >= 5);
  if (existing) return existing.id;
  const requestHeaders = await headers();
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  const host = requestHeaders.get('host') ?? 'localhost:3000';
  try {
    const run = await compileTarget(`${protocol}://${host}/specimen`, { maxDepth: 2 });
    return run.id;
  } catch {
    return null;
  }
}

export default async function LandingPage() {
  const runId = await ensureReferenceRun();
  const stats = await getStats();
  const run = runId ? await getRun(runId) : null;

  const heroStates: HeroStateDatum[] = (run?.states ?? []).slice(0, 6).map((state) => {
    const guarded = state.id.endsWith('_Guard');
    const incoming = run!.transitions.find((transition) => transition.toStateId === state.id);
    const tool = run!.tools.find((item) => item.name === (incoming?.mcpToolName ?? ''))
      ?? run!.tools.find((item) => item.fromStateId === state.id);
    return {
      id: state.id,
      label: state.label,
      anchorName: guarded ? `${state.label}. Explicit approval required` : (state.ariaAnchors.find((anchor) => !anchor.isDestructive)?.name ?? state.label),
      anchorLocator: state.ariaAnchors.find((anchor) => !anchor.isDestructive)?.locator ?? (incoming ? `guarded by ${incoming.mcpToolName}` : 'n/a'),
      toolName: tool?.name ?? (guarded && incoming ? incoming.mcpToolName : 'inspect_state'),
      ears: guarded && incoming
        ? `WHEN ${incoming.event} is invoked THE SYSTEM SHALL require explicit approval before transitioning to ${incoming.toStateId}`
        : (state.earsRequirements[0] ?? `WHEN the target enters ${state.id} THE SYSTEM SHALL expose its anchors`),
      guarded,
    };
  });

  return (
    <main className="min-h-screen bg-[var(--bg-canvas)]">
      <LandingHeader />

      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-16 lg:py-20">
        <picture aria-hidden="true">
          <source media="(min-width: 1024px)" srcSet="/assets/marrow-bg-prism-16x9.jpg" />
          <img
            src="/assets/marrow-bg-prism-4x3.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-45 brightness-[1.9] contrast-[1.05]"
          />
        </picture>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[var(--bg-canvas)]/90 via-[var(--bg-canvas)]/75 to-[var(--bg-canvas)]/95 lg:bg-gradient-to-r lg:from-[var(--bg-canvas)] lg:via-[var(--bg-canvas)]/82 lg:to-[var(--bg-canvas)]/35" />
        <div className="pointer-events-none absolute inset-0 z-5 drafting-grid opacity-70" />

        <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <Reveal className="flex max-w-[46ch] flex-col items-start" style={{ marginLeft: 'min(0px, calc((1320px - 100vw) / 2))' }} y={8}>
            <p className="font-[var(--font-body)] text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
              Marrow extracts live ARIA trees with Playwright, compiles formal SCXML statecharts, fuzzes transitions with fast-check, and exports verified MCP tools for Kiro.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3.5">
              <Link href="/workbench?target=berth" className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#090A0C] transition-all duration-200 hover:bg-[#FF6873] hover:shadow-[0_0_24px_rgba(255,77,90,0.25)]">
                INSPECT BERTH LIVE
              </Link>
              <Link href="/specimen" className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] px-5 py-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--text-primary)]/40">
                VIEW TARGET PORTAL
              </Link>
            </div>
            <p className="mt-4 font-mono text-[11px] text-[var(--text-muted)]">
              {run ? `REFERENCE RUN ${run.id.slice(0, 8)} · ${run.states.length} STATES` : 'REFERENCE RUN PENDING'}
            </p>
          </Reveal>

          <Reveal delay={0.05} className="mx-auto mt-12 w-full text-center lg:mt-14" y={10}>
            <span className="mb-5 inline-flex items-center gap-2 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--bg-panel)]/90 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--status-verified)]">
              FORMAL STATECHART-TO-MCP COMPILER
            </span>
            <h1 className="mx-auto max-w-[64ch] font-[var(--font-display)] text-[clamp(2.15rem,4.6vw,4.25rem)] font-bold uppercase leading-[1.04] tracking-[-0.045em] text-[var(--text-primary)]">
              <span className="lg:block">COMPILE ANY WEB UI</span>{' '}
              <span className="lg:block">
                INTO A{' '}
                <span className="bg-gradient-to-r from-[var(--text-primary)] via-[var(--text-primary)] to-[var(--accent-crimson)] bg-clip-text text-transparent">
                  TYPED MCP SERVER.
                </span>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.1} className="relative z-20 mt-10 lg:ml-auto lg:mt-12 lg:max-w-[1100px]" y={14}>
            <HeroDissector states={heroStates} runId={runId} />
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24 border-b border-[var(--border-subtle)]">
        <Reveal testId="reveal-proof">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--status-verified)]">THE FAILURE MODE</span>
          <h2 className="mt-4 font-[var(--font-display)] text-3xl font-bold uppercase tracking-[-0.02em] sm:text-4xl">VISION CLICKING BREAKS WHEN ONE PIXEL SHIFTS.</h2>
          <p className="mt-5 max-w-[70ch] text-base leading-relaxed text-[var(--text-secondary)]">
            Screenshot agents guess coordinates on every turn. They burn tokens on layout noise, silently misfire on disabled controls, and lack formal guarantees before clicking irreversible buttons.
          </p>
        </Reveal>
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[
            { title: 'Vision-Only Scraping', rows: [['Anchor', 'Pixel coordinates'], ['Control Model', 'Screenshot heuristics'], ['Destructive Safety', 'No formal gate'], ['Verification', 'Retry on failure']] },
            { title: 'Marrow SCXML-to-MCP', rows: [['Anchor', 'Role and label locator'], ['Control Model', 'W3C statechart'], ['Destructive Safety', 'Approval token required'], ['Verification', 'fast-check invariants']] },
          ].map((card, index) => (
            <Reveal key={card.title} delay={index * 0.06}>
              <div className="h-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)] p-6 transition-colors duration-200 hover:border-[var(--border-active)]">
                <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-primary)]">{card.title}</h3>
                <dl className="mt-4 divide-y divide-[var(--border-subtle)] font-mono text-xs">
                  {card.rows.map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4 py-2 transition-colors duration-200 hover:text-[var(--text-primary)]">
                      <dt className="text-[var(--text-muted)]">{key}</dt>
                      <dd className="text-right text-[var(--text-secondary)]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="pipeline" className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24 border-b border-[var(--border-subtle)]">
        <Reveal>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--status-verified)]">THE PIPELINE</span>
          <h2 className="mt-4 font-[var(--font-display)] text-3xl font-bold uppercase tracking-[-0.02em] sm:text-4xl">EXTRACT. VERIFY. COMPILE.</h2>
        </Reveal>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            ['01 : EXTRACT', 'Playwright ARIA Tree & Transition Probe', 'Captures accessible roles, names, disabled states, and form constraints across live routes.'],
            ['02 : VERIFY', 'W3C SCXML + fast-check PBT', 'Compiles compound states and EARS specifications, then fuzzes transition sequences to surface dead-ends and guard violations before export.'],
            ['03 : COMPILE', 'Typed MCP Server & Kiro Power', 'Emits a standalone TypeScript MCP server, a one-click Kiro Power, and a Kiro Crew app manifest.'],
          ].map(([step, title, body], index) => (
            <Reveal key={step} delay={index * 0.06}>
              <article className="group h-full rounded-[var(--radius-md)] border border-[var(--border-default)] border-t-2 border-t-transparent bg-[var(--bg-panel)] p-6 transition-all duration-200 hover:border-t-[var(--accent-crimson)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
                <p className="font-mono text-[11px] text-[var(--accent-crimson)]">{step}</p>
                <h3 className="mt-3 font-[var(--font-display)] text-lg font-semibold">{title}</h3>
                <p className="mt-6 text-sm leading-relaxed text-[var(--text-secondary)]">{body}</p>
                <div aria-hidden="true" className="mt-6 h-px w-0 bg-[var(--accent-crimson)] transition-all duration-200 group-hover:w-full" />
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="kiro-stack" className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24 border-b border-[var(--border-subtle)]">
        <Reveal>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--status-verified)]">LIVE VERIFICATION</span>
          <h2 className="mt-4 font-[var(--font-display)] text-3xl font-bold uppercase tracking-[-0.02em] sm:text-4xl">COUNTS FROM THE REAL STORE.</h2>
        </Reveal>
        <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCounter label="Targets Compiled" value={stats.targetsCompiled} />
          <StatCounter label="SCXML Transitions Verified" value={stats.scxmlTransitionsVerified} />
          <StatCounter label="PBT Cases Executed" value={stats.pbtCasesExecuted} />
          <StatCounter label="Guarded Actions Flagged" value={stats.guardedActionsFlagged} />
        </dl>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            ['Kiro Specs', 'EARS requirements live under .kiro/specs and drive the compiler contract.'],
            ['Agent Hooks', 'Save hooks rerun PBT and SCXML validation on core edits.'],
            ['fast-check PBT', 'Generative sequences probe reachability, dead ends, and guard bypass.'],
            ['Kiro Crew App SDK', 'A native dashboard receives drift checks and guardrail alerts.'],
          ].map(([title, body], index) => (
            <Reveal key={title} delay={index * 0.05}>
              <article className="h-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)] p-5 transition-colors duration-200 hover:border-[var(--border-active)]">
                <h3 className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--status-verified)]">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden py-20 lg:py-28 border-t border-[var(--border-subtle)]">
        <picture aria-hidden="true">
          <source media="(min-width: 1024px)" srcSet="/assets/marrow-bg-prism-16x9.jpg" />
          <img src="/assets/marrow-bg-prism-4x3.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-30 brightness-[2.1]" />
        </picture>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(9,10,12,0.05),rgba(9,10,12,0.9)_75%)]" />
        <Reveal className="relative z-10 mx-auto max-w-[1320px] px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-[var(--font-display)] text-3xl font-bold uppercase tracking-[-0.02em] sm:text-4xl">COMPILE YOUR FIRST API-LESS TARGET.</h2>
          <Link href="/workbench" className="mt-8 inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#090A0C] transition-transform duration-200 hover:scale-[1.02]">
            OPEN WORKBENCH
          </Link>
        </Reveal>
      </section>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.28em] text-[var(--text-primary)]">MARROW</span>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">Built for Kiroween 2026: Frankenstein + Best Kiro Crew App</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            <Link href="/workbench">Workbench</Link>
            <Link href="/specimen">Berth Specimen</Link>
            <a href="https://github.com/dr4ken-soul/Marrow">GitHub</a>
            <a href="https://kiro.dev/docs">Kiro Docs</a>
          </nav>
          <p className="font-mono text-[11px] text-[var(--text-muted)]">© 2026 Marrow</p>
        </div>
      </footer>
    </main>
  );
}
