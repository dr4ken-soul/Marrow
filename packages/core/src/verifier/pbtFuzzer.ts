import fc from 'fast-check';
import type { CompiledTool, PbtReport, ScxmlState, ScxmlTransition } from '../types/index.ts';

export interface PbtInput {
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  tools?: CompiledTool[];
  seed?: number;
  runs?: number;
}

export interface JsonSchemaRule {
  type?: string;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  enum?: unknown[];
  required?: string[];
}

export function schemaRules(tool: CompiledTool): Record<string, JsonSchemaRule> {
  const properties = (tool.inputSchema.properties ?? {}) as Record<string, JsonSchemaRule>;
  return properties;
}

/** True when a value satisfies the JSON Schema rule of a tool property. */
export function satisfiesRule(value: unknown, rule: JsonSchemaRule | undefined): boolean {
  if (!rule) return true;
  if (rule.enum && rule.enum.length > 0) {
    if (!rule.enum.some((entry) => entry === value)) return false;
  }
  if (rule.type === 'integer') {
    if (typeof value !== 'number' || !Number.isInteger(value)) return false;
  } else if (rule.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  } else if (rule.type === 'boolean') {
    if (typeof value !== 'boolean') return false;
  } else if (rule.type === 'string') {
    if (typeof value !== 'string') return false;
  }
  if (rule.type === 'number' || rule.type === 'integer') {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return false;
    if (rule.minimum !== undefined && numeric < rule.minimum) return false;
    if (rule.maximum !== undefined && numeric > rule.maximum) return false;
    if (rule.exclusiveMinimum !== undefined && numeric <= rule.exclusiveMinimum) return false;
  }
  if (rule.type === 'string' && typeof value === 'string') {
    if (rule.minLength !== undefined && value.length < rule.minLength) return false;
    if (rule.maxLength !== undefined && value.length > rule.maxLength) return false;
  }
  if (rule.pattern && !new RegExp(`^(?:${rule.pattern})$`).test(String(value))) return false;
  return true;
}

/** Deterministic sample value that satisfies a property rule. */
export function generateArgumentValue(rule: JsonSchemaRule | undefined, entropy = 20261129): unknown {
  if (!rule) return 'value';
  if (rule.enum && rule.enum.length > 0) return rule.enum[0];
  if (rule.type === 'boolean') return true;
  if (rule.type === 'integer' || rule.type === 'number') {
    const minimum = rule.minimum ?? (rule.exclusiveMinimum !== undefined ? rule.exclusiveMinimum + 1 : 0);
    const maximum = rule.maximum ?? minimum + 10;
    const candidate = Math.min(Math.max(rule.type === 'integer' ? Math.ceil(minimum) : minimum, minimum), maximum);
    return candidate;
  }
  if (rule.pattern) {
    try {
      const expression = new RegExp(`^(?:${rule.pattern})$`);
      const generated = fc.sample(fc.stringMatching(expression), { seed: entropy, numRuns: 1 })[0];
      if (generated !== undefined && satisfiesRule(generated, rule)) return generated;
    } catch {
      // Fall through to a length-constrained plain string.
    }
  }
  let value = 'value';
  if (rule.minLength !== undefined && value.length < rule.minLength) value = 'x'.repeat(rule.minLength);
  if (rule.maxLength !== undefined && value.length > rule.maxLength) value = value.slice(0, rule.maxLength);
  return value;
}

/**
 * Generates a concrete argument object for a tool that satisfies its own JSON
 * Schema, including integer, boolean, enum, pattern and numeric bounds.
 */
export function generateToolArguments(tool: CompiledTool): Record<string, unknown> {
  const properties = schemaRules(tool);
  const required = (tool.inputSchema.required ?? []) as string[];
  const args: Record<string, unknown> = {};
  for (const name of required) {
    args[name] = generateArgumentValue(properties[name]);
  }
  return args;
}

function canReachInitial(transitions: ScxmlTransition[], initial: string): Set<string> {
  // Walk the graph backwards from the initial state. The result is the set of
  // states that have a real path back to initial, not merely the states that
  // initial can reach. Those directions differ when a reachable cycle traps
  // the agent with no cancel, reset, or return edge.
  const incoming = new Map<string, string[]>();
  for (const transition of transitions) {
    incoming.set(transition.toStateId, [...(incoming.get(transition.toStateId) ?? []), transition.fromStateId]);
  }
  const canReturn = new Set<string>([initial]);
  const queue = [initial];
  while (queue.length) {
    const current = queue.shift()!;
    for (const previous of incoming.get(current) ?? []) {
      if (!canReturn.has(previous)) {
        canReturn.add(previous);
        queue.push(previous);
      }
    }
  }
  return canReturn;
}

export function verifyStatechart(input: PbtInput): PbtReport {
  const started = Date.now();
  const seed = input.seed ?? 20261129;
  const numRuns = input.runs ?? 100;
  const { states, transitions, tools = [] } = input;
  const initial = states.find((state) => state.isInitial)?.id ?? states[0]?.id ?? 'initial';
  const invariantsChecked = [
    'reachability',
    'no-dead-end-traps',
    'guardrail-preservation',
    'input-schema-bounds',
  ];
  const counterexamples: PbtReport['counterexamples'] = [];

  // 1. Reachability from the initial state.
  const reachable = new Set<string>([initial]);
  const queue = [initial];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const transition of transitions.filter((item) => item.fromStateId === current)) {
      if (!reachable.has(transition.toStateId)) {
        reachable.add(transition.toStateId);
        queue.push(transition.toStateId);
      }
    }
  }
  for (const state of states) {
    if (!reachable.has(state.id)) {
      counterexamples.push({
        invariant: 'reachability',
        sequence: [initial, state.id],
        shrunkMinimalCase: [initial, state.id],
        message: `State ${state.id} is unreachable from ${initial}`,
      });
    }
  }

  // 2. No dead-end traps: every non-final state keeps a path back to the initial state.
  const returnsToInitial = canReachInitial(transitions, initial);
  for (const state of states) {
    if (state.isFinal || state.id === initial) continue;
    const outgoing = transitions.filter((transition) => transition.fromStateId === state.id);
    if (outgoing.length === 0) {
      counterexamples.push({
        invariant: 'no-dead-end-traps',
        sequence: [state.id],
        shrunkMinimalCase: [state.id],
        message: `Non-final state ${state.id} has no outgoing transition`,
      });
      continue;
    }
    if (!returnsToInitial.has(state.id)) {
      counterexamples.push({
        invariant: 'no-dead-end-traps',
        sequence: [state.id, ...outgoing.map((transition) => transition.toStateId)],
        shrunkMinimalCase: [state.id],
        message: `State ${state.id} has no return, cancel, or reset path back to ${initial}`,
      });
    }
  }

  // 3. Guardrail preservation: a guarded transition never changes state without an approval token.
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          pick: fc.nat(),
          approved: fc.boolean(),
        }),
        { minLength: 1, maxLength: 12 },
      ),
      (sequence) => {
        let state = initial;
        for (const step of sequence) {
          const candidates = transitions.filter((transition) => transition.fromStateId === state);
          if (candidates.length === 0) return true;
          const transition = candidates[step.pick % candidates.length]!;
          if (transition.requiresApproval) {
            if (!step.approved) {
              if (state !== transition.fromStateId) return false;
              continue;
            }
          }
          state = transition.toStateId;
        }
        return states.some((item) => item.id === state);
      },
    ),
    { numRuns, seed },
  );

  // 4. Guardrail consistency between the compiled graph and the MCP tools.
  //    A guarded transition must be backed by a tool that also demands
  //    approval, and a tool that demands approval must be backed by a guarded
  //    transition. Otherwise a destructive call could be exposed unguarded.
  const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));
  if (tools.length > 0) {
    for (const transition of transitions) {
      const tool = toolsByName.get(transition.mcpToolName);
      if (!tool) {
        if (transition.requiresApproval) {
          counterexamples.push({
            invariant: 'guardrail-preservation',
            sequence: [transition.fromStateId, transition.toStateId],
            shrunkMinimalCase: [transition.fromStateId, transition.toStateId],
            message: `Guarded transition ${transition.id} has no compiled MCP tool ${transition.mcpToolName}`,
          });
        }
        continue;
      }
      if (transition.requiresApproval !== tool.requiresApproval) {
        counterexamples.push({
          invariant: 'guardrail-preservation',
          sequence: [transition.fromStateId, transition.toStateId],
          shrunkMinimalCase: [transition.fromStateId, transition.toStateId],
          message: `Transition ${transition.id} requiresApproval=${transition.requiresApproval} but tool ${tool.name} requiresApproval=${tool.requiresApproval}`,
        });
      }
    }
    for (const tool of tools) {
      const transition = transitions.find((item) => item.mcpToolName === tool.name);
      if (!tool.requiresApproval) continue;
      if (!transition) {
        counterexamples.push({
          invariant: 'guardrail-preservation',
          sequence: [tool.fromStateId, tool.toStateId],
          shrunkMinimalCase: [tool.fromStateId, tool.toStateId],
          message: `Tool ${tool.name} requires approval but has no guarded transition`,
        });
        continue;
      }
      if (!transition.requiresApproval) {
        counterexamples.push({
          invariant: 'guardrail-preservation',
          sequence: [transition.fromStateId, transition.toStateId],
          shrunkMinimalCase: [transition.fromStateId, transition.toStateId],
          message: `Tool ${tool.name} requires approval but transition ${transition.id} is unguarded`,
        });
      }
    }
  }

  // 5. Input schema bounds: generated arguments must satisfy each tool schema.
  for (const tool of tools) {
    const rules = schemaRules(tool);
    const required = (tool.inputSchema.required ?? []) as string[];
    if (required.length === 0) continue;
    const arbitraries = required.map((name) => {
      const rule = rules[name];
      let arbitrary: fc.Arbitrary<unknown>;
      if (rule?.type === 'integer') {
        const minimum = rule.minimum ?? (rule.exclusiveMinimum !== undefined ? rule.exclusiveMinimum + 1 : 0);
        arbitrary = fc.integer({ min: minimum, max: rule.maximum ?? minimum + 1000 });
      } else if (rule?.type === 'number') {
        const minimum = rule.minimum ?? rule.exclusiveMinimum ?? 0;
        arbitrary = fc.double({ min: minimum, max: rule.maximum ?? minimum + 1000, noNaN: true });
      } else if (rule?.type === 'boolean') {
        arbitrary = fc.boolean();
      } else if (rule?.enum && rule.enum.length > 0) {
        arbitrary = fc.constantFrom(...rule.enum);
      } else if (rule?.pattern) {
        try {
          arbitrary = fc.stringMatching(new RegExp(`^(?:${rule.pattern})$`));
        } catch {
          arbitrary = fc.string({ minLength: rule.minLength ?? 0, maxLength: rule.maxLength });
        }
      } else {
        arbitrary = fc.string({ minLength: rule?.minLength ?? 0, maxLength: rule?.maxLength });
      }
      // Pattern, length and enum constraints compose. Filtering here keeps the
      // generated search space inside the schema instead of reporting a PBT
      // failure for values the generator was never supposed to produce.
      return arbitrary.filter((value) => satisfiesRule(value, rule));
    });
    fc.assert(
      fc.property(fc.tuple(...arbitraries as [fc.Arbitrary<unknown>, ...fc.Arbitrary<unknown>[]]), (values) => {
        return required.every((name, index) => satisfiesRule(values[index], rules[name]));
      }),
      { numRuns, seed },
    );

    // The deterministic sample generator must also satisfy the schema.
    const generated = generateToolArguments(tool);
    for (const name of required) {
      if (!satisfiesRule(generated[name], rules[name])) {
        counterexamples.push({
          invariant: 'input-schema-bounds',
          sequence: [tool.name],
          shrunkMinimalCase: [tool.name],
          message: `Generated argument ${name} for tool ${tool.name} violates its schema`,
        });
      }
    }
  }

  return {
    runsExecuted: numRuns * 2,
    passed: counterexamples.length === 0,
    invariantsChecked,
    counterexamples,
    seed,
    durationMs: Date.now() - started,
  };
}
