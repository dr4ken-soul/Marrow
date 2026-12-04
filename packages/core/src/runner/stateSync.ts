import type { ScxmlTransition } from '../types/index.ts';

/**
 * Breadth-first search over the compiled transition graph.
 *
 * Returns the ordered anchor ids that move the target from `fromState` to
 * `toState`, or null when the destination is unreachable. Guarded transitions
 * are never used to synchronise state, because the runner must not trigger a
 * destructive action without an explicit approval token.
 */
export function findStatePath(
  transitions: ScxmlTransition[],
  fromState: string,
  toState: string,
): string[] | null {
  if (fromState === toState) return [];

  const queue: Array<{ state: string; path: string[] }> = [{ state: fromState, path: [] }];
  const seen = new Set<string>([fromState]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const transition of transitions) {
      if (transition.fromStateId !== current.state) continue;
      if (transition.requiresApproval) continue;
      if (seen.has(transition.toStateId)) continue;
      const path = [...current.path, transition.anchorId];
      if (transition.toStateId === toState) return path;
      seen.add(transition.toStateId);
      queue.push({ state: transition.toStateId, path });
    }
  }

  return null;
}
