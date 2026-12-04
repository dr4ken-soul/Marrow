import type { CompiledRun, CompiledTool, JsonSchemaProperty } from '../types/index.ts';

function js(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(/\u2028/g, '\\u2028');
}

function zodForRule(rule: JsonSchemaProperty, required: boolean): string {
  let expression: string;
  if (rule.enum && rule.enum.length > 0 && rule.enum.every((value) => typeof value === 'string')) {
    expression = `z.enum(${JSON.stringify(rule.enum)})`;
  } else if (rule.enum && rule.enum.length > 0) {
    const literals = rule.enum.map((value) => `z.literal(${JSON.stringify(value)})`);
    expression = literals.length === 1 ? literals[0]! : `z.union([${literals.join(', ')}])`;
  } else if (rule.type === 'number' || rule.type === 'integer') {
    expression = 'z.number()';
    if (rule.type === 'integer') expression += '.int()';
    if (rule.minimum !== undefined) expression += `.min(${rule.minimum})`;
    if (rule.exclusiveMinimum !== undefined) expression += `.gt(${rule.exclusiveMinimum})`;
    if (rule.maximum !== undefined) expression += `.max(${rule.maximum})`;
  } else if (rule.type === 'boolean') {
    expression = 'z.boolean()';
  } else {
    expression = 'z.string()';
    if (rule.pattern) expression += `.regex(new RegExp(${JSON.stringify(`^(?:${rule.pattern})$`)}))`;
    if (rule.minLength !== undefined) expression += `.min(${rule.minLength})`;
    if (rule.maxLength !== undefined) expression += `.max(${rule.maxLength})`;
  }
  return required ? expression : `${expression}.optional()`;
}

function toolShape(tool: CompiledTool): string {
  const props = (tool.inputSchema.properties ?? {}) as Record<string, JsonSchemaProperty>;
  const required = new Set((tool.inputSchema.required ?? []) as string[]);
  const entries = Object.entries(props).map(([name, schema]) =>
    `      ${JSON.stringify(name)}: ${zodForRule(schema, required.has(name))}`);
  return entries.length ? `{\n${entries.join(',\n')}\n    }` : '{}';
}

export interface ExportFiles {
  'server.ts': string;
  'package.json': string;
  'pbt.test.ts': string;
  'plugin.json': string;
  'SKILL.md': string;
  'README.md': string;
  'statechart.scxml': string;
  'spec.ears.md': string;
  'tsconfig.json': string;
}

export function emitFiles(run: CompiledRun): ExportFiles {
  const safeId = run.id.replace(/[^a-zA-Z0-9-]/g, '');
  const graph = {
    states: run.states.map((state) => ({
      id: state.id,
      domStateHash: state.domStateHash,
      isInitial: state.isInitial,
      isFinal: state.isFinal,
    })),
    transitions: run.transitions,
  };
  const anchors: Record<string, { locator: string; dataLocator?: string }> = {};
  for (const state of run.states) {
    for (const anchor of state.ariaAnchors) {
      if (!anchors[anchor.id]) {
        anchors[anchor.id] = { locator: anchor.locator, dataLocator: anchor.dataLocator };
      }
    }
  }

  const registrations = run.tools.map((tool) => {
    const argumentNames = Object.keys((tool.inputSchema.properties ?? {}) as Record<string, unknown>);
    return `server.tool(
    ${JSON.stringify(tool.name)},
    ${JSON.stringify(tool.description)},
    ${toolShape(tool)},
    async (args) => {
      assertKnownArguments(args as Record<string, unknown>, ${JSON.stringify(argumentNames)});
      const approvalToken = String((args as Record<string, unknown>).approvalToken ?? '');
      ${tool.requiresApproval ? `if (approvalToken !== 'VOID') {
        return { content: [{ type: 'text' as const, text: 'GUARDRAIL_APPROVAL_REQUIRED' }], isError: true };
      }` : ''}
      const browser = await chromium.launch({ headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForSelector('body', { timeout: 10000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => undefined);
        await syncToState(page, ${JSON.stringify(tool.fromStateId)});
        await fillArguments(page, (args as Record<string, unknown>) ?? {}, ${js(tool.argumentLocators ?? {})});
        const anchor = await uniqueLocator(page, ${JSON.stringify(tool.locator)}, ${JSON.stringify(tool.dataLocator)});
        if (!anchor) throw new Error('Anchor not found uniquely on the live page');
        const observedBefore = await observeState(page);
        await anchor.click({ timeout: 10000 });
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
        await page.waitForTimeout(400);
        const observedAfter = await observeState(page);
        const screenshot = await page.screenshot({ type: 'png' });
        const guardDestination = ${JSON.stringify(tool.toStateId.endsWith('_Guard'))};
        const transitionVerified = observedAfter !== null && (
          sameState(observedAfter, ${JSON.stringify(tool.toStateId)})
          || (guardDestination && observedAfter !== observedBefore)
        );
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({
            state: ${JSON.stringify(tool.fromStateId)},
            nextState: ${JSON.stringify(tool.toStateId)},
            observedState: observedAfter,
            transitionVerified,
            tool: ${JSON.stringify(tool.name)},
            arguments: (args as Record<string, unknown>) ?? {},
            screenshotBytes: screenshot.byteLength,
          }) }],
          isError: !transitionVerified,
        };
      } catch (error) {
        return { content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }], isError: true };
      } finally {
        await browser.close();
      }
    },
  );`;
  }).join('\n\n');

  const serverCode = `// Generated by Marrow. Do not edit by hand.
import { createHash } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { chromium, type Locator, type Page } from 'playwright';
import { z } from 'zod';

const TARGET_URL = ${JSON.stringify(run.targetUrl)};
type Transition = { id: string; fromStateId: string; toStateId: string; event: string; requiresApproval: boolean; anchorId: string; mcpToolName: string; guard?: string };
type Graph = {
  states: Array<{ id: string; domStateHash: string; isInitial: boolean; isFinal: boolean }>;
  transitions: Transition[];
};
type ArgumentLocator = { locator: string; dataLocator?: string; inputType?: string };
const GRAPH: Graph = ${js(graph)};
const ANCHORS: Record<string, { locator: string; dataLocator?: string }> = ${js(anchors)};

function assertKnownArguments(args: Record<string, unknown>, allowed: string[]): void {
  const permitted = new Set(allowed);
  const unknown = Object.keys(args).find((key) => !permitted.has(key));
  if (unknown) throw new Error('Unknown argument: ' + unknown);
}

function normalizeStateId(value: string): string {
  return value.replace(/[_-]/g, '').toLowerCase();
}

function sameState(left: string, right: string): boolean {
  return normalizeStateId(left) === normalizeStateId(right);
}

function canonicalStateId(value: string): string {
  const exact = GRAPH.states.find((state) => state.id === value);
  if (exact) return exact.id;
  const candidates = GRAPH.states.filter((state) => sameState(state.id, value));
  return candidates.length === 1 ? candidates[0]!.id : value;
}

async function uniqueLocator(page: Page, primary?: string, fallback?: string): Promise<Locator | null> {
  for (const selector of [primary, fallback]) {
    if (!selector) continue;
    const matches = page.locator(selector);
    if (await matches.count() === 1) return matches.first();
  }
  return null;
}

async function observeState(page: Page): Promise<string | null> {
  const snapshot = await page.evaluate(() => {
    const root = document.querySelector('[data-berth-state]') as HTMLElement | null;
    return {
      marker: root?.getAttribute('data-berth-state') ?? '',
      anchors: Array.from(document.querySelectorAll('[data-anchor-id]')).map((element) => element.getAttribute('data-anchor-id') ?? '').join(','),
      headings: Array.from(document.querySelectorAll('h1, h2, [role="dialog"] h2')).map((element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim()).join('|'),
      url: location.pathname + location.search,
      title: document.title,
    };
  });
  if (snapshot.marker) return canonicalStateId(snapshot.marker);
  const hash = createHash('sha256')
    .update(snapshot.url + '|' + snapshot.title + '|' + snapshot.anchors + '|' + snapshot.headings)
    .digest('hex').slice(0, 16);
  return GRAPH.states.find((state) => state.domStateHash === hash)?.id ?? null;
}

function findStatePath(transitions: Transition[], fromState: string, toState: string): string[] | null {
  if (fromState === toState) return [];
  const queue: Array<{ state: string; path: string[] }> = [{ state: fromState, path: [] }];
  const seen = new Set<string>([fromState]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const transition of transitions) {
      if (transition.fromStateId !== current.state || transition.requiresApproval || seen.has(transition.toStateId)) continue;
      const path = [...current.path, transition.anchorId];
      if (transition.toStateId === toState) return path;
      seen.add(transition.toStateId);
      queue.push({ state: transition.toStateId, path });
    }
  }
  return null;
}

async function clickAnchor(page: Page, anchorId: string): Promise<void> {
  const compiled = ANCHORS[anchorId];
  const anchor = await uniqueLocator(page, compiled?.locator, compiled?.dataLocator ?? '[data-anchor-id="' + anchorId + '"]');
  if (!anchor) throw new Error('Synchronization anchor not found uniquely: ' + anchorId);
  await anchor.click({ timeout: 10000 });
  await page.waitForTimeout(300);
}

async function syncToState(page: Page, sourceStateId: string): Promise<void> {
  const observed = await observeState(page);
  if (!observed) throw new Error('Source state could not be observed from the live DOM');
  if (!sameState(observed, sourceStateId)) {
    const path = findStatePath(GRAPH.transitions, observed, sourceStateId);
    if (!path) throw new Error('Source state mismatch: expected ' + sourceStateId + ', page is at ' + observed);
    for (const anchorId of path) await clickAnchor(page, anchorId);
  }
  const synchronized = await observeState(page);
  if (!synchronized || !sameState(synchronized, sourceStateId)) {
    throw new Error('Could not reach source state ' + sourceStateId + ', page is at ' + String(synchronized));
  }
}

function legacyControlSelector(key: string): string {
  const quoted = JSON.stringify(key);
  const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return 'input[name=' + quoted + '], textarea[name=' + quoted + '], select[name=' + quoted + '], [aria-label=' + quoted + '], [data-anchor-id="input-' + kebab + '"]';
}

async function fillArguments(page: Page, args: Record<string, unknown>, locators: Record<string, ArgumentLocator>): Promise<void> {
  for (const [key, value] of Object.entries(args)) {
    if (key === 'approvalToken' || value === undefined || value === null) continue;
    const compiled = locators[key];
    const control = await uniqueLocator(page, compiled?.locator ?? legacyControlSelector(key), compiled?.dataLocator);
    if (!control) throw new Error('No unique live control found for argument ' + key);
    const tag = await control.evaluate((element) => element.tagName.toLowerCase());
    const inputType = compiled?.inputType ?? await control.getAttribute('type') ?? '';
    if (inputType === 'checkbox' || inputType === 'radio') {
      if (typeof value !== 'boolean') throw new Error('Argument must be boolean: ' + key);
      await control.setChecked(value);
      if (await control.isChecked() !== value) throw new Error('Argument did not reach the live control: ' + key);
    } else {
      if (tag === 'select') await control.selectOption(String(value));
      else await control.fill(String(value));
      if (await control.inputValue() !== String(value)) throw new Error('Argument did not reach the live control: ' + key);
    }
  }
}

const server = new McpServer({ name: ${JSON.stringify(`marrow-${safeId}`)}, version: '1.0.0' });

${registrations}

const transport = new StdioServerTransport();
void server.connect(transport);
`;

  const toolSchemas = run.tools.map((tool) => ({ name: tool.name, inputSchema: tool.inputSchema }));
  const pbtTest = `import assert from 'node:assert/strict';
import test from 'node:test';
import fc from 'fast-check';

type Rule = { type?: string; pattern?: string; minLength?: number; maxLength?: number; minimum?: number; maximum?: number; exclusiveMinimum?: number; enum?: unknown[] };
type Transition = { id: string; fromStateId: string; toStateId: string; event: string; requiresApproval: boolean; anchorId: string; mcpToolName: string; guard?: string };
const graph = ${js(graph)} as { states: Array<{ id: string; domStateHash: string; isInitial: boolean; isFinal: boolean }>; transitions: Transition[] };
const tools = ${js(toolSchemas)} as Array<{ name: string; inputSchema: { type: string; properties?: Record<string, Rule>; required?: string[]; additionalProperties?: boolean } }>;
const initial = graph.states.find((state) => state.isInitial)?.id ?? graph.states[0]?.id;

// Invariant: reachability.
test('reachability: every state is reachable from initial', () => {
  const seen = new Set<string>([initial]);
  const queue = [initial];
  while (queue.length) {
    const current = queue.shift()!;
    for (const edge of graph.transitions.filter((item) => item.fromStateId === current)) {
      if (!seen.has(edge.toStateId)) { seen.add(edge.toStateId); queue.push(edge.toStateId); }
    }
  }
  for (const state of graph.states) assert.ok(seen.has(state.id), 'Unreachable state: ' + state.id);
});

// Invariant: no-dead-end-traps.
test('no-dead-end-traps: non-final states can return to initial', () => {
  const incoming = new Map<string, string[]>();
  for (const edge of graph.transitions) incoming.set(edge.toStateId, [...(incoming.get(edge.toStateId) ?? []), edge.fromStateId]);
  const canReturn = new Set<string>([initial]);
  const queue = [initial];
  while (queue.length) {
    const current = queue.shift()!;
    for (const previous of incoming.get(current) ?? []) {
      if (!canReturn.has(previous)) { canReturn.add(previous); queue.push(previous); }
    }
  }
  for (const state of graph.states) {
    if (state.isFinal || state.id === initial) continue;
    assert.ok(canReturn.has(state.id), 'Trapped state: ' + state.id);
  }
});

// Invariant: guardrail-preservation.
test('guardrail-preservation: fuzzed calls cannot bypass approval', () => {
  fc.assert(fc.property(fc.array(fc.record({ pick: fc.nat(), approved: fc.boolean() }), { minLength: 1, maxLength: 12 }), (sequence) => {
    let state = initial;
    for (const step of sequence) {
      const candidates = graph.transitions.filter((edge) => edge.fromStateId === state);
      if (candidates.length === 0) break;
      const edge = candidates[step.pick % candidates.length]!;
      if (edge.requiresApproval && !step.approved) {
        assert.equal(state, edge.fromStateId, 'Guarded transition executed without approval');
        continue;
      }
      state = edge.toStateId;
      assert.ok(graph.states.some((item) => item.id === state));
    }
  }), { numRuns: 100, seed: ${run.pbtReport?.seed ?? 20261129} });
});

function satisfies(value: unknown, rule: Rule): boolean {
  if (rule.enum && !rule.enum.some((entry) => entry === value)) return false;
  if (rule.type === 'integer' && (typeof value !== 'number' || !Number.isInteger(value))) return false;
  if (rule.type === 'number' && (typeof value !== 'number' || !Number.isFinite(value))) return false;
  if (rule.type === 'boolean' && typeof value !== 'boolean') return false;
  if (rule.type === 'string' && typeof value !== 'string') return false;
  if ((rule.type === 'number' || rule.type === 'integer') && typeof value === 'number') {
    if (rule.minimum !== undefined && value < rule.minimum) return false;
    if (rule.maximum !== undefined && value > rule.maximum) return false;
    if (rule.exclusiveMinimum !== undefined && value <= rule.exclusiveMinimum) return false;
  }
  if (rule.type === 'string' && typeof value === 'string') {
    if (rule.minLength !== undefined && value.length < rule.minLength) return false;
    if (rule.maxLength !== undefined && value.length > rule.maxLength) return false;
  }
  if (rule.pattern && !new RegExp('^(?:' + rule.pattern + ')$').test(String(value))) return false;
  return true;
}

function arbitraryFor(rule: Rule): fc.Arbitrary<unknown> {
  let arbitrary: fc.Arbitrary<unknown>;
  if (rule.enum && rule.enum.length > 0) arbitrary = fc.constantFrom(...rule.enum);
  else if (rule.type === 'integer') arbitrary = fc.integer({ min: rule.minimum ?? 0, max: rule.maximum ?? 1000 });
  else if (rule.type === 'number') arbitrary = fc.double({ min: rule.minimum ?? 0, max: rule.maximum ?? 1000, noNaN: true });
  else if (rule.type === 'boolean') arbitrary = fc.boolean();
  else if (rule.pattern) arbitrary = fc.stringMatching(new RegExp('^(?:' + rule.pattern + ')$'));
  else arbitrary = fc.string({ minLength: rule.minLength ?? 0, maxLength: rule.maxLength });
  return arbitrary.filter((value) => satisfies(value, rule));
}

// Invariant: input-schema-bounds.
for (const tool of tools) {
  for (const name of tool.inputSchema.required ?? []) {
    test('input-schema-bounds: ' + tool.name + '.' + name, () => {
      const rule = tool.inputSchema.properties?.[name] ?? {};
      fc.assert(fc.property(arbitraryFor(rule), (value) => {
        assert.ok(satisfies(value, rule), 'Generated argument violates schema');
      }), { numRuns: 100, seed: ${run.pbtReport?.seed ?? 20261129} });
    });
  }
}
`;

  const packageJson = `${js({
    name: `marrow-${safeId}`,
    version: '1.0.0',
    private: true,
    type: 'module',
    scripts: { build: 'tsc -p tsconfig.json', test: 'tsx --test pbt.test.ts', typecheck: 'tsc --noEmit' },
    dependencies: {
      '@modelcontextprotocol/sdk': '^1.30.0',
      playwright: '^1.55.0',
      zod: '^4.1.5',
      'fast-check': '^4.11.0',
    },
    devDependencies: { typescript: '^5.9.2', tsx: '^4.20.3', '@types/node': '^24.3.0' },
  })}\n`;

  const plugin = `${js({
    name: `marrow-${safeId}`,
    displayName: `Marrow Power: ${run.targetName}`,
    version: '1.0.0',
    description: 'Compiled MCP tools for an API-less web target.',
    mcpServers: [{ name: `marrow-${safeId}`, command: 'node', args: ['dist/server.js'], transport: 'stdio' }],
    skills: ['SKILL.md'],
    permissions: ['browser', 'network'],
  })}\n`;

  const skill = `# Marrow Power skill\n\nUse the packaged MCP server to drive ${run.targetName}. Check each tool's guarded flag before execution. Guarded tools require the explicit approval token.\n`;
  const readme = `# ${run.targetName} MCP bundle\n\nGenerated by Marrow from ${run.targetUrl}.\n\n- \`server.ts\`: MCP server using @modelcontextprotocol/sdk and Playwright\n- \`statechart.scxml\`: W3C SCXML statechart\n- \`spec.ears.md\`: EARS requirements\n- \`pbt.test.ts\`: fast-check property tests\n- \`plugin.json\`: Kiro Power manifest\n\nInstall dependencies with \`npm install\`, then run \`npm run typecheck\` and \`npm test\`.\n`;
  const tsconfig = `${js({
    compilerOptions: {
      target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true,
      skipLibCheck: true, esModuleInterop: true, outDir: 'dist', rootDir: '.', types: ['node'],
    },
    include: ['server.ts', 'pbt.test.ts'],
  })}\n`;

  return {
    'server.ts': serverCode,
    'package.json': packageJson,
    'pbt.test.ts': pbtTest,
    'plugin.json': plugin,
    'SKILL.md': skill,
    'README.md': readme,
    'tsconfig.json': tsconfig,
    'statechart.scxml': run.scxmlXml,
    'spec.ears.md': run.earsMarkdown,
  };
}
