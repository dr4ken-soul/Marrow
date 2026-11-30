import type { ScxmlState, ScxmlTransition } from '../types/index.ts';

export function generateEars(states: ScxmlState[], transitions: ScxmlTransition[]): string {
  const lines = [
    '# EARS specification',
    '',
    'Generated from the extracted DOM statechart. Locators are deterministic Playwright role or label selectors.',
    '',
  ];

  for (const state of states) {
    const requirements = [
      `WHEN the target enters ${state.id} THE SYSTEM SHALL expose ${state.ariaAnchors.length} actionable anchors`,
      ...transitions
        .filter((transition) => transition.fromStateId === state.id)
        .map((transition) =>
          transition.requiresApproval
            ? `WHEN ${transition.event} is invoked AND state == ${state.id} THE SYSTEM SHALL require explicit approval before transitioning to ${transition.toStateId}`
            : `WHEN ${transition.event} is invoked AND state == ${state.id} THE SYSTEM SHALL transition to ${transition.toStateId}`,
        ),
    ];
    state.earsRequirements = requirements;
    lines.push(`## ${state.id}`, '', ...requirements.map((line) => `- ${line}`), '');
  }

  return lines.join('\n');
}
