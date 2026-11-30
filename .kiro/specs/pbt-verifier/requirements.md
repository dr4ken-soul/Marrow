# EARS requirements: PBT verifier

WHEN a compiled statechart is verified, THE SYSTEM SHALL run at least 100 fast-check cases.

WHEN a state is unreachable from the initial state, THE SYSTEM SHALL emit a counterexample.

WHEN a non-final state has no outgoing transition, THE SYSTEM SHALL report a dead-end trap.

WHEN a guarded transition is exercised, THE SYSTEM SHALL require an approval token.
