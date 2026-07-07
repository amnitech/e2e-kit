import { Page, TestInfo, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { siteConfig } from '../site.config';

/**
 * axe-core WCAG 2.1 A/AA audit with a MEANINGFUL gate.
 *
 * Gate policy (see reference/gate-policy.md):
 *  - FAIL on any NEW violation with impact `serious` or `critical` — the ones
 *    that actually block assistive-tech users.
 *  - `moderate` / `minor` are attached as report annotations, never asserted —
 *    a gate that fails on pedantry dies within a week.
 *  - Pre-existing debt (rule-level or node-level, declared in site.config) is
 *    exempted from the gate but STILL annotated — nothing is hidden; the gate
 *    only decides what fails the build. This is the brownfield "ratchet": the
 *    gate blocks regressions from day one while tracked debt is paid down.
 */

/** WCAG 2.1 A/AA tag set axe-core evaluates against. */
const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const A11Y_BLOCKING = new Set(['serious', 'critical']);

type A11yViolation = {
  id: string;
  impact?: string | null;
  help: string;
  nodes: { target: string[]; html?: string }[];
};

function summarizeViolations(violations: A11yViolation[]): string {
  return violations
    .map(
      (v) =>
        `  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s)) — ` +
        v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '),
    )
    .join('\n');
}

/**
 * Run an axe-core WCAG 2.1 A/AA audit on the CURRENT page and fail on any NEW
 * SERIOUS or CRITICAL violation beyond the debt declared in site.config.
 * Every violation (including debt) is attached as a report annotation.
 *
 * Call on a SETTLED DOM (after the shell-ready wait) — axe on a page that is
 * still mounting produces flaky, non-reproducible results.
 */
export async function auditA11y(page: Page, testInfo: TestInfo): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  const violations = results.violations as unknown as A11yViolation[];

  if (violations.length) {
    testInfo.annotations.push({
      type: 'a11y-violations',
      description: `\n${summarizeViolations(violations)}`,
    });
  }

  const blocking = violations
    // Node-level debt: drop ONLY the nodes matching a declared framework
    // artifact; any other node under the same rule survives and can still
    // fail the gate.
    .map((v) => {
      const filters = siteConfig.a11yNodeFilters.filter((f) => f.rule === v.id);
      if (!filters.length) return v;
      return {
        ...v,
        nodes: v.nodes.filter(
          (n) => !filters.some((f) => f.htmlPattern.test(n.html ?? '')),
        ),
      };
    })
    .filter(
      (v) =>
        v.impact &&
        A11Y_BLOCKING.has(v.impact) &&
        !siteConfig.a11yRuleDebt.has(v.id) &&
        v.nodes.length > 0,
    );

  expect(
    blocking,
    `NEW serious/critical a11y violations (beyond tracked debt):\n${summarizeViolations(blocking)}`,
  ).toEqual([]);
}
