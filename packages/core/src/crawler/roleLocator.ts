/**
 * Deterministic role + accessible-name locators.
 *
 * The blueprint (APP_BLUEPRINT.md section 4.1) requires the crawler to compute
 * `getByRole(role, { name })` style locators rather than DOM/CSS selectors, so
 * the generated MCP server drives the target the way a human (or an assistive
 * technology) would: by role and by the name the user hears.
 *
 * Playwright's role selector engine supports:
 *   role=<role>[name="<exact>"]        exact, case sensitive
 *   role=<role>[name="<exact>" i]      exact, case insensitive
 *   role=<role>[name*="<substring>"]   substring, case sensitive
 *   role=<ancestor>[name*="tok"] >> role=<role>[name="<exact>"]   scoped
 *
 * Empirically verified on Playwright 1.65:
 *   - `&` must NOT be HTML escaped inside the name.
 *   - Two role locators chained with `>>` compose only when the left-hand side
 *     is a role locator that includes a name filter; `role=cell[...] >>
 *     role=button[...]` does not resolve.
 *   - A bare `role=button[name="Inspect"]` matches every button with that
 *     accessible name, so ambiguity has to be resolved with an ancestor scope
 *     or a positional `nth=` suffix.
 */

/** Escapes a value for use inside a double-quoted Playwright locator string. */
export function escapeLocatorName(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/** A candidate ancestor that can disambiguate a repeated accessible name. */
export interface LocatorScope {
  /** ARIA role of the ancestor (for example `row`). */
  role: string;
  /** Unique token inside the ancestor's accessible name. */
  token: string;
}

export type RoleLocatorStrategy = 'role-exact' | 'role-scoped' | 'role-nth';

export interface RoleLocatorInput {
  /** ARIA role of the target element. */
  role: string;
  /** Accessible name of the target element, exactly as announced. */
  name: string;
  /** How many elements share this role and name on the page. */
  groupSize: number;
  /** Position of this element inside that group, zero based. */
  siblingIndex: number;
  /** Optional ancestor scope used when the name is ambiguous. */
  scope?: LocatorScope | undefined;
}

export interface RoleLocatorPlan {
  /** The Playwright locator string. */
  locator: string;
  /** Which rule produced the locator. */
  strategy: RoleLocatorStrategy;
  /** True when the locator is expected to resolve to exactly one element. */
  unique: boolean;
}

/**
 * Builds the role locator for a single element.
 *
 * Precedence: exact role+name when unique, then ancestor scope when the name
 * repeats, then a positional suffix as the last resort.
 */
export function buildRoleLocator(input: RoleLocatorInput): RoleLocatorPlan {
  const { role, name, groupSize, siblingIndex, scope } = input;
  const escaped = escapeLocatorName(name);

  if (groupSize <= 1) {
    return { locator: `role=${role}[name="${escaped}"]`, strategy: 'role-exact', unique: true };
  }

  if (scope && scope.token) {
    return {
      locator: `role=${scope.role}[name*="${escapeLocatorName(scope.token)}"] >> role=${role}[name="${escaped}"]`,
      strategy: 'role-scoped',
      unique: true,
    };
  }

  return {
    locator: `role=${role}[name="${escaped}"] >> nth=${siblingIndex}`,
    strategy: 'role-nth',
    unique: false,
  };
}

/**
 * Picks the first whitespace-separated word of `targetName` that is unique
 * across every name in the same group.
 *
 * Returns undefined when no single word identifies the target, which lets the
 * caller fall back to a positional locator instead of emitting a selector that
 * would match the wrong element.
 */
export function selectDisambiguationToken(
  groupNames: readonly string[],
  targetName: string,
): string | undefined {
  const words = targetName.split(/\s+/).filter(Boolean);
  for (const word of words) {
    const matches = groupNames.filter((name) => name.includes(word));
    if (matches.length === 1) return word;
  }
  return undefined;
}

export interface RoleNameCandidate {
  role: string;
  name: string;
}

/**
 * Groups candidates by role and accessible name. Insertion order is preserved
 * so downstream indexing is stable across runs.
 */
export function groupByRoleAndName(
  candidates: readonly RoleNameCandidate[],
): Map<string, RoleNameCandidate[]> {
  const groups = new Map<string, RoleNameCandidate[]>();
  for (const candidate of candidates) {
    const key = `${candidate.role}|${candidate.name}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(candidate);
    else groups.set(key, [candidate]);
  }
  return groups;
}
