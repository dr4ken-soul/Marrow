# EARS requirements: compiler core

## Requirement 1: ARIA extraction
WHEN a valid target URL is submitted, THE SYSTEM SHALL extract accessible roles, names, disabled states, and bounding boxes with Playwright.

## Requirement 2: Safe probing
WHEN a non-destructive actionable control is found, THE SYSTEM SHALL click it and record the resulting DOM state hash as a transition.

## Requirement 3: Destructive classification
WHEN a control matches a destructive pattern, THE SYSTEM SHALL mark its transition as requiring approval and SHALL NOT click it during automated crawling.

## Requirement 4: SCXML validity
WHEN states and transitions are compiled, THE SYSTEM SHALL emit a W3C SCXML document with a single initial state and valid transition targets.

## Requirement 5: Persistence
WHEN compilation finishes, THE SYSTEM SHALL persist the run, graph, PBT report, and Berth state in SQLite.

Acceptance tests are executable in `packages/core/src/**/*.test.ts` and `scripts/e2e.ts`.
