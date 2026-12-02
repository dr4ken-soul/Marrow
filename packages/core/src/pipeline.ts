import { randomUUID } from 'node:crypto';
import { crawlTarget } from './crawler/probeRunner.ts';
import { generateEars } from './compiler/earsGenerator.ts';
import { enrichSemantics } from './compiler/llmEnricher.ts';
import { emitFiles } from './compiler/mcpEmitter.ts';
import { buildGraph } from './compiler/scxmlBuilder.ts';
import { saveRun } from './db/sqliteStore.ts';
import { verifyStatechart } from './verifier/pbtFuzzer.ts';
import type { CompiledRun, CrawlResult } from './types/index.ts';

export interface CompileOptions {
  maxDepth?: number;
  sessionCookie?: { name: string; value: string; url: string };
  crawl?: CrawlResult;
  onStage?: (stage: 'crawling' | 'compiling' | 'fuzzing') => void;
  isCancelled?: () => boolean;
}

export class CompileCancelledError extends Error {
  constructor() {
    super('Compile cancelled');
    this.name = 'CompileCancelledError';
  }
}

export async function compileTarget(targetUrl: string, options: CompileOptions = {}): Promise<CompiledRun> {
  options.onStage?.('crawling');
  if (options.isCancelled?.()) throw new CompileCancelledError();
  const crawl = options.crawl ?? (await crawlTarget(targetUrl, {
    maxDepth: options.maxDepth ?? 3,
    sessionCookie: options.sessionCookie,
  }));
  if (options.isCancelled?.()) throw new CompileCancelledError();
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

  if (options.isCancelled?.()) throw new CompileCancelledError();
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
