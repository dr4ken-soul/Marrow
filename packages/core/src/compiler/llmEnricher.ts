import type { CompiledTool, ScxmlState } from '../types/index.ts';
import { requestJson } from '../util/httpJson.ts';

export type LlmProvider = 'none' | 'groq';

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
  const key = process.env.GROQ_API_KEY;
  const baseUrl = process.env.GROQ_BASE_URL ?? 'https://api.groq.com/openai/v1';
  const model = process.env.GROQ_MODEL ?? 'openai/gpt-oss-20b';
  if (provider === 'none' || !key) return deterministic(states, tools);

  const prompt = JSON.stringify({
    task: 'Return JSON with stateLabels and toolDescriptions maps. Keep keys unchanged.',
    states: states.map((state) => state.id),
    tools: tools.map((tool) => tool.name),
  });

  try {
    const response = await requestJson(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
      timeoutMs: 20000,
    });
    if (response.status < 200 || response.status >= 300) throw new Error(`Groq returned ${response.status}`);
    const payload = JSON.parse(response.text) as Record<string, unknown>;
    const content = (((payload.choices as Array<{ message?: { content?: string } }>)?.[0]?.message?.content) ?? '');
    const parsed = extractJson(content) as Partial<EnrichmentResult>;
    const base = deterministic(states, tools);
    return {
      mode: 'llm',
      stateLabels: { ...base.stateLabels, ...(parsed.stateLabels ?? {}) },
      toolDescriptions: { ...base.toolDescriptions, ...(parsed.toolDescriptions ?? {}) },
    };
  } catch (error) {
    return {
      ...deterministic(states, tools),
      error: error instanceof Error ? error.message : 'Groq enrichment failed',
    };
  }
}
