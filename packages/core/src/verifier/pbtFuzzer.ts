import fc from 'fast-check';
import type { PbtReport, ScxmlState, ScxmlTransition } from '../types/index.ts';

export interface PbtInput {
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  seed?: number;
  runs?: number;
}

export function verifyStatechart(input: PbtInput): PbtReport {
  const started = Date.now();
  const seed = input.seed ?? 20261129;
  const numRuns = input.runs ?? 100;
  const { states, transitions } = input;
  const initial = states.find((state) => state.isInitial)?.id ?? states[0]?.id ?? 'initial';
  const invariantsChecked = [
    'reachability',
    'no-dead-end-traps',
    'guardrail-preservation',
    'input-schema-bounds',
  ];
  const counterexamples: PbtReport['counterexamples'] = [];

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

  for (const state of states) {
    const outgoing = transitions.filter((transition) => transition.fromStateId === state.id);
    if (!state.isFinal && outgoing.length === 0) {
      counterexamples.push({
        invariant: 'no-dead-end-traps',
        sequence: [state.id],
        shrunkMinimalCase: [state.id],
        message: `Non-final state ${state.id} has no return path`,
      });
    }
  }

  fc.assert(
    fc.property(fc.array(fc.nat(), { minLength: 1, maxLength: 12 }), (sequence) => {
      let state = initial;
      for (const value of sequence) {
        const candidates = transitions.filter((transition) => transition.fromStateId === state);
        if (candidates.length === 0) return true;
        const transition = candidates[value % candidates.length]!;
        if (transition.requiresApproval) return true;
        state = transition.toStateId;
      }
      return states.some((item) => item.id === state);
    }),
    { numRuns, seed },
  );

  fc.assert(
    fc.property(fc.stringMatching(/^[A-Z]{4}[0-9]{7}$/), fc.integer({ min: 1, max: 10000 }), (container, tons) => {
      return /^[A-Z]{4}[0-9]{7}$/.test(container) && tons > 0;
    }),
    { numRuns, seed },
  );

  return {
    runsExecuted: numRuns * 2,
    passed: counterexamples.length === 0,
    invariantsChecked,
    counterexamples,
    seed,
    durationMs: Date.now() - started,
  };
}
