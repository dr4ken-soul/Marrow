import type {
  CompiledTool,
  CompiledArgumentLocator,
  CrawlResult,
  JsonSchemaProperty,
  ObservedState,
  ScxmlState,
  ScxmlTransition,
} from '../types/index.ts';

export interface CompiledGraph {
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  tools: CompiledTool[];
  scxmlXml: string;
  layout: Record<string, { x: number; y: number }>;
}

export function slugify(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9]+/g, '')
    .replace(/^[^A-Za-z]+/, '')
    || 'State';
}

export function toolName(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'invoke';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildGraph(crawl: CrawlResult): CompiledGraph {
  const observed: ObservedState[] = crawl.states;
  if (observed.length === 0) {
    throw new Error('Crawl produced no states');
  }

  const states: ScxmlState[] = observed.map((state, index) => ({
    id: slugify(state.id),
    label: state.label,
    routeUrl: state.routeUrl,
    isInitial: index === 0,
    isFinal: state.isFinal,
    screenshotDataUrl: state.screenshotDataUrl,
    ariaAnchors: state.ariaAnchors,
    earsRequirements: [],
    domStateHash: state.domStateHash,
    ariaSnapshot: state.ariaSnapshot,
    position: { x: 80 + (index % 3) * 260, y: 60 + Math.floor(index / 3) * 210 },
  }));

  const idSet = new Set(states.map((state) => state.id));
  const initialId = states[0]!.id;
  const transitions: ScxmlTransition[] = [];
  const tools: CompiledTool[] = [];
  const baseNameCounts = new Map<string, number>();
  for (const edge of crawl.edges) {
    const base = toolName(edge.event);
    baseNameCounts.set(base, (baseNameCounts.get(base) ?? 0) + 1);
  }
  const usedToolNames = new Set<string>();

  for (const edge of crawl.edges) {
    const from = slugify(edge.fromStateId);
    const to = slugify(edge.toStateId);
    if (!idSet.has(from) || !idSet.has(to)) continue;

    const sourceState = states.find((state) => state.id === from);
    const anchor = sourceState?.ariaAnchors.find((item) => item.id === edge.anchorId);
    const baseName = toolName(edge.event);
    const anchorName = toolName(edge.anchorId);
    let name = (baseNameCounts.get(baseName) ?? 0) > 1 && anchorName !== baseName
      ? (anchorName.startsWith(`${baseName}_`) ? anchorName : `${baseName}_${anchorName}`)
      : baseName;
    if (usedToolNames.has(name)) name = `${baseName}_${toolName(from)}`;
    let suffix = 2;
    const candidate = name;
    while (usedToolNames.has(name)) {
      name = `${candidate}_${suffix}`;
      suffix += 1;
    }
    usedToolNames.add(name);
    const requiresApproval = edge.requiresApproval;
    const transitionId = `${from}__${name}`;
    const formAnchors = (sourceState?.ariaAnchors ?? []).filter((item) => item.formField && !item.disabled);
    const properties: Record<string, JsonSchemaProperty> = {};
    const required: string[] = [];
    const argumentLocators: Record<string, CompiledArgumentLocator> = {};
    for (const formAnchor of formAnchors) {
      const field = formAnchor.formField!;
      properties[field.name] = { ...field.schema };
      if (field.required) required.push(field.name);
      argumentLocators[field.name] = {
        locator: formAnchor.locator,
        dataLocator: formAnchor.dataLocator,
        inputType: formAnchor.inputType,
      };
    }
    if (requiresApproval) {
      properties.approvalToken = { type: 'string', enum: ['VOID'] };
      required.push('approvalToken');
    }
    transitions.push({
      id: transitionId,
      fromStateId: from,
      toStateId: to,
      event: name,
      guard: requiresApproval ? 'marrow.approved' : undefined,
      requiresApproval,
      anchorId: edge.anchorId,
      mcpToolName: name,
    });
    tools.push({
      name,
      description: `${name.replace(/_/g, ' ')} from ${from} to ${to}${requiresApproval ? '. Requires explicit approval' : '.'}`,
      inputSchema: {
        type: 'object',
        properties,
        required,
        additionalProperties: false,
      },
      fromStateId: from,
      toStateId: to,
      requiresApproval,
      anchorId: edge.anchorId,
      locator: anchor?.locator ?? `[data-anchor-id="${edge.anchorId}"]`,
      dataLocator: anchor?.dataLocator,
      argumentLocators,
    });
  }

  for (const state of states) {
    if (!transitions.some((transition) => transition.fromStateId === state.id)) {
      state.isFinal = true;
    }
  }

  const stateLines = states.map((state) => {
    const outgoing = transitions.filter((transition) => transition.fromStateId === state.id);
    const transitionXml = outgoing
      .map((transition) => {
        const cond = transition.requiresApproval ? ' cond="marrow.approved"' : '';
        return `      <transition event="${escapeXml(transition.event)}" target="${escapeXml(transition.toStateId)}"${cond} />`;
      })
      .join('\n');
    return `    <state id="${escapeXml(state.id)}"${state.isFinal ? ' final="true"' : ''}>\n${transitionXml}\n    </state>`;
  });

  const scxmlXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<scxml xmlns="http://www.w3.org/ns/scxml" version="1.0" initial="${escapeXml(initialId)}" name="Marrow">`,
    ...stateLines,
    '</scxml>',
  ].join('\n');

  return {
    states,
    transitions,
    tools,
    scxmlXml,
    layout: Object.fromEntries(states.map((state) => [state.id, state.position])),
  };
}

export function toIdSet(states: ScxmlState[]): Set<string> {
  return new Set(states.map((state) => state.id));
}
