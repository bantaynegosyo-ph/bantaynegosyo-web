import { describe, expect, it } from 'vitest';
import {
  RULE_SOURCES,
  STALE_AFTER_DAYS,
  checkRuleSources,
  daysBetween,
  findStaleSources,
} from './rule-sources.js';

const today = new Date().toISOString().slice(0, 10);

describe('rule sources registry', () => {
  it('is well formed', () => {
    expect(checkRuleSources(RULE_SOURCES, today)).toEqual([]);
  });

  it('warns (without failing) about rule sets that need checking', () => {
    const stale = findStaleSources(today);
    if (stale.length) {
      console.warn(
        `${stale.length} rule set(s) not verified in the last ${STALE_AFTER_DAYS} days:\n` +
          stale.map((s) => `  - ${s.id}: ${s.reason}`).join('\n')
      );
    }
  });
});

describe('findStaleSources', () => {
  const base = { name: 'x', usedBy: [], sources: ['s'], addedOn: '2026-01-01', watch: [], verifiedBy: 'me' };
  const sources = [
    { ...base, id: 'fresh', lastVerified: '2026-11-01' },
    { ...base, id: 'old', lastVerified: '2026-01-01' },
    { ...base, id: 'older', lastVerified: '2025-06-01' },
    { ...base, id: 'never', lastVerified: null, verifiedBy: null },
    { ...base, id: 'edge', lastVerified: '2026-06-06' },
  ];

  it('flags never-verified and older-than-limit entries, worst first', () => {
    const ids = findStaleSources('2026-12-06', sources).map((s) => s.id);
    expect(ids).toEqual(['never', 'older', 'old']);
  });

  it('keeps an entry exactly at the limit', () => {
    expect(daysBetween('2026-06-06', '2026-12-06')).toBe(183);
    expect(findStaleSources('2026-12-06', sources).some((s) => s.id === 'edge')).toBe(false);
  });
});

describe('checkRuleSources', () => {
  it('catches bad dates, missing verifier, bad patterns and duplicates', () => {
    const bad = [
      { id: 'a', name: 'A', sources: ['s'], addedOn: '2026-01-01', lastVerified: '2026-13-45', verifiedBy: null, watch: ['('] },
      { id: 'a', name: 'B', sources: [], addedOn: 'x', lastVerified: '2099-01-01', verifiedBy: 'me', watch: [] },
    ];
    const problems = checkRuleSources(bad, '2026-12-06').join('\n');
    expect(problems).toMatch(/a: lastVerified must be YYYY-MM-DD/);
    expect(problems).toMatch(/verifiedBy/);
    expect(problems).toMatch(/not a valid regular expression/);
    expect(problems).toMatch(/duplicate id/);
    expect(problems).toMatch(/at least one source/);
    expect(problems).toMatch(/lastVerified is in the future/);
  });
});
