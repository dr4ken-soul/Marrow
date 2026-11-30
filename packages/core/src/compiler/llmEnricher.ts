import type { CompiledTool, ScxmlState } from '../types/index.ts';

export type LlmProvider = 'none' | 'anthropic' | 'openai' | 'bedrock';

export interface EnrichmentResult {
  mode: 'llm' | 'deterministic';
  stateLabels: Record<string, string>;
  toolDescriptions: Record<string, string>;
  error?: string;
}

function deterministic(states: ScxmlState[], tools: CompiledTool[]): EnrichmentResult {
  return {
    mode: 'deterministic',
    stateLabels: Object.fromEntries(states.map((state) => [state.id, state.label])),
    toolDescriptions: Object.fromEntries(tools.map((tool) => [tool.name, tool.description])),
  };
}

function extractJson(text: string): unknown {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('LLM response did not include JSON');
  return JSON.parse(match[0]);
}

export async function enrichSemantics(
  states: ScxmlState[],
  tools: CompiledTool[],
): Promise<EnrichmentResult> {
  const provider = (process.env.LLM_PROVIDER ?? 'none') as LlmProvider;
  const key = provider === 'anthropic' ? process.env.ANTHROPIC_API_KEY : process.env.OPENAI_API_KEY;
  if (provider === 'none' || !key) return deterministic(states, tools);

  const prompt = JSON.stringify({
    task: 'Return JSON with stateLabels and toolDescriptions maps. Keep keys unchanged.',
    states: states.map((state) => state.id),
    tools: tools.map((tool) => tool.name),
  });

  try {
    let response: Response;
    if (provider === 'openai') {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(15000),
      });
    } else if (provider === 'anthropic') {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(15000),
      });
    } else {
      return { ...deterministic(states, tools), error: 'Bedrock enrichment requires an AWS SDK deployment' };
    }
    if (!response.ok) throw new Error(`Provider returned ${response.status}`);
    const payload = (await response.json()) as Record<string, unknown>;
    const content =
      provider === 'openai'
        ? (((payload.choices as Array<{ message?: { content?: string } }>)?.[0]?.message?.content) ?? '')
        : (((payload.content as Array<{ text?: string }>)?.[0]?.text) ?? '');
    const parsed = extractJson(content) as Partial<EnrichmentResult>;
    return {
      mode: 'llm',
      stateLabels: { ...deterministic(states, tools).stateLabels, ...(parsed.stateLabels ?? {}) },
      toolDescriptions: { ...deterministic(states, tools).toolDescriptions, ...(parsed.toolDescriptions ?? {}) },
    };
  } catch (error) {
    return {
      ...deterministic(states, tools),
      error: error instanceof Error ? error.message : 'Enrichment failed',
    };
  }
}
