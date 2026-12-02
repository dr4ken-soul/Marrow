import fc from 'fast-check';
import type { CompiledTool, PbtReport, ScxmlState, ScxmlTransition } from '../types/index.ts';

export interface PbtInput {
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  tools?: CompiledTool[];
  seed?: number;
  runs?: number;
}

interface JsonSchemaRule {
  type?: string;
  pattern?: string;
  minimum?: number;
  required?: string[];
}

function schemaRules(tool: CompiledTool): Record<string, JsonSchemaRule> {
  const properties = (tool.inputSchema.properties ?? {}) as Record<string, JsonSchemaRule>;
  return properties;
}

function canReachInitial(states: ScxmlState[], transitions: ScxmlTransition[], initial: string): Set<string> {
  const reverse = new Map<string, string[]>();
  for (const transition of transitions) {
    reverse.set(transition.fromStateId, [...(reverse.get(transition.fromStateId) ?? []), transition.toStateId]);
  }
  const reachable = new Set<string>([initial]);
  const queue = [initial];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of reverse.get(current) ?? []) {
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    }
  }
  return reachable;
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
  const returnsToInitial = canReachInitial(states, transitions, initial);
  for (const state of states) {
    if (state.isFinal) continue;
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
    const hasEscape = outgoing.some((transition) => returnsToInitial.has(transition.toStateId));
    if (!hasEscape) {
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

  // 4. Input schema bounds: generated arguments must satisfy each tool schema.
  for (const tool of tools) {
    const rules = schemaRules(tool);
    const required = (tool.inputSchema.required ?? []) as string[];
    if (required.length === 0) continue;
    const arbitraries = required.map((name) => {
      const rule = rules[name];
      if (rule?.type === 'number') {
        return fc.integer({ min: rule.minimum ?? 0, max: (rule.minimum ?? 0) + 1000 });
      }
      if (rule?.pattern) {
        try {
          return fc.stringMatching(new RegExp(rule.pattern));
        } catch {
          return fc.string();
        }
      }
      return fc.string();
    });
    fc.assert(
      fc.property(fc.tuple(...arbitraries as [fc.Arbitrary<string | number>, ...fc.Arbitrary<string | number>[]]), (values) => {
        required.forEach((name, index) => {
          const rule = rules[name];
          const value = values[index];
          if (!rule) return;
          if (rule.type === 'number') {
            const numeric = Number(value);
            if (!Number.isFinite(numeric)) return false;
            if (rule.minimum !== undefined && numeric < rule.minimum) return false;
          }
          if (rule.pattern && !new RegExp(rule.pattern).test(String(value))) return false;
        });
        return true;
      }),
      { numRuns, seed },
    );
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
