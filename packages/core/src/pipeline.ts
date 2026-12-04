import { randomUUID } from 'node:crypto';
import { crawlTarget } from './crawler/probeRunner.ts';
import { generateEars } from './compiler/earsGenerator.ts';
import { enrichSemantics } from './compiler/llmEnricher.ts';
import { emitFiles } from './compiler/mcpEmitter.ts';
import { buildGraph } from './compiler/scxmlBuilder.ts';
import { saveRun } from './db/sqliteStore.ts';
import { verifyStatechart } from './verifier/pbtFuzzer.ts';
import { withRetries } from './util/retry.ts';
import type { CompiledRun, CrawlResult } from './types/index.ts';

export interface CompileOptions {
  maxDepth?: number;
  sessionCookie?: { name: string; value: string; url: string };
  crawl?: CrawlResult;
  onStage?: (stage: 'crawling' | 'compiling' | 'fuzzing') => void;
  /** May be sync or async so the caller can read persisted job state. */
  isCancelled?: () => boolean | Promise<boolean>;
  /** Extra crawl attempts after the first failure. */
  retries?: number;
  /** Called before every crawl attempt with the 1-based attempt number. */
  onAttempt?: (attempt: number) => void;
  /** Injection point for the crawl stage, used by tests and by the retry path. */
  crawlProvider?: () => Promise<CrawlResult>;
}

export class CompileCancelledError extends Error {
  constructor() {
    super('Compile cancelled');
    this.name = 'CompileCancelledError';
  }
}

async function cancelled(options: CompileOptions): Promise<boolean> {
  return (await options.isCancelled?.()) === true;
}

export async function compileTarget(targetUrl: string, options: CompileOptions = {}): Promise<CompiledRun> {
  options.onStage?.('crawling');
  if (await cancelled(options)) throw new CompileCancelledError();
  const crawl = options.crawl ?? await withRetries(
    async () => (options.crawlProvider
      ? options.crawlProvider()
      : crawlTarget(targetUrl, {
        maxDepth: options.maxDepth ?? 3,
        sessionCookie: options.sessionCookie,
      })),
    {
      retries: options.retries ?? 0,
      delayMs: 1500,
      onAttempt: options.onAttempt,
    },
  );
  if (await cancelled(options)) throw new CompileCancelledError();
  options.onStage?.('compiling');
  const graph = buildGraph(crawl);
  const earsMarkdown = generateEars(graph.states, graph.transitions);
  const enrichment = await enrichSemantics(graph.states, graph.tools);

  for (const state of graph.states) {
    state.label = enrichment.stateLabels[state.id] ?? state.label;
  }
  for (const tool of graph.tools) {
    tool.description = enrichment.toolDescriptions[tool.name] ?? tool.description;
  }

  if (await cancelled(options)) throw new CompileCancelledError();
  options.onStage?.('fuzzing');
  const pbtReport = verifyStatechart({
    states: graph.states,
    transitions: graph.transitions,
    tools: graph.tools,
    seed: 20261129,
    runs: 100,
  });

  const run: CompiledRun = {
    id: randomUUID(),
    targetUrl: crawl.targetUrl,
    targetName: crawl.targetName,
    status: pbtReport.passed ? 'ready' : 'error',
    synthesisMode: enrichment.mode,
    states: graph.states,
    transitions: graph.transitions,
    tools: graph.tools,
    scxmlXml: graph.scxmlXml,
    earsMarkdown,
    mcpServerCode: '',
    kiroPowerManifestJson: '',
    pbtReport,
    errorMessage: pbtReport.passed ? undefined : 'PBT counterexamples found',
    createdAt: new Date().toISOString(),
  };

  const files = emitFiles(run);
  run.mcpServerCode = files['server.ts'];
  run.kiroPowerManifestJson = files['plugin.json'];
  return saveRun(run);
}
