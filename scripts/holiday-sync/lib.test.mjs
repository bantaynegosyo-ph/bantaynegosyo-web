import { describe, expect, it } from 'vitest';
import { checkUpstream, manilaYear, mergeHolidays, parseUpstream, prBody } from './lib.mjs';

const SAMPLE = `
export const HOLIDAYS_VERIFIED_ON = '2026-10-15';
export const HOLIDAY_YEARS = [
  {
    year: 2027,
    holidays: [
      { date: '2027-01-01', name: "New Year's Day", type: 'regular', basis: 'Proclamation No. 1, s. 2026' },
      {
        date: '2027-02-25',
        name: 'EDSA Anniversary',
        type: 'special-working',
        basis: 'Proclamation No. 1, s. 2026',
      },
      {
        date: '2027-03-10',
        name: "Eid'l Fitr",
        type: 'regular',
        basis: 'Proclamation No. 2, s. 2027',
      },
    ],
    sources: [{ label: 'Proc 1', url: 'https://lawphil.net/proc1.html' }],
  },
];
`;

describe('parseUpstream', () => {
  it('keeps days off, drops special working days, and reads metadata', () => {
    const { days, verifiedOn, sources } = parseUpstream(SAMPLE);
    expect(days.map((d) => d.date)).toEqual(['2027-01-01', '2027-03-10']);
    expect(days[0]).toEqual({ date: '2027-01-01', name: "New Year's Day", basis: 'Proclamation No. 1, s. 2026' });
    expect(days[1].name).toBe("Eid'l Fitr");
    expect(verifiedOn).toBe('2026-10-15');
    expect(sources).toEqual(['https://lawphil.net/proc1.html']);
  });

  it('fails on an unknown holiday type instead of guessing', () => {
    expect(() => parseUpstream(`{ date: '2027-01-02', name: 'X', type: 'local' }`)).toThrow(/Unknown holiday type/);
  });
});

describe('checkUpstream', () => {
  const year = (y, n) =>
    Array.from({ length: n }, (_, i) => ({ date: `${y}-01-${String(i + 1).padStart(2, '0')}`, name: 'x' }));

  it('passes a full year', () => {
    expect(checkUpstream(year(2027, 18), 2027)).toEqual([]);
  });

  it('flags a suspiciously short year and missing current years', () => {
    expect(checkUpstream(year(2027, 3), 2027)[0]).toMatch(/only 3 days off/);
    expect(checkUpstream(year(2025, 18), 2027)[0]).toMatch(/no holidays for 2027/);
  });

  it('flags impossible dates', () => {
    expect(checkUpstream([...year(2027, 18), { date: '2027-02-30', name: 'x' }], 2027)).toContain(
      '2027-02-30 is not a real date',
    );
  });
});

describe('mergeHolidays', () => {
  const d = (date, name = 'Holiday', basis = 'Proc') => ({ date, name, basis });

  it('leaves past years alone and replaces current and future years', () => {
    const ours = [d('2026-01-01'), d('2027-01-01', 'Ours'), d('2027-04-01')];
    const upstream = [d('2026-12-31'), d('2027-01-01', 'Theirs'), d('2027-03-10', "Eid'l Fitr", 'Proc 2')];
    const r = mergeHolidays(ours, upstream, 2027);
    expect(r.merged.map((x) => x.date)).toEqual(['2026-01-01', '2027-01-01', '2027-03-10']);
    expect(r.merged[1].name).toBe('Ours');
    expect(r.added).toEqual([d('2027-03-10', "Eid'l Fitr", 'Proc 2')]);
    expect(r.removed).toEqual([d('2027-04-01')]);
  });

  it('keeps a future year that only we list', () => {
    const r = mergeHolidays([d('2027-01-01'), d('2028-01-01')], [d('2027-01-01')], 2027);
    expect(r.merged.map((x) => x.date)).toEqual(['2027-01-01', '2028-01-01']);
    expect(r.oursOnlyYears).toEqual([2028]);
    expect(r.added).toEqual([]);
    expect(r.removed).toEqual([]);
  });
});

describe('prBody', () => {
  it('lists changes with weekdays and asks for a check against the proclamation', () => {
    const body = prBody({
      added: [{ date: '2027-03-10', name: "Eid'l Fitr", basis: 'Proc 2' }],
      removed: [],
      oursOnlyYears: [],
      verifiedOn: '2026-10-15',
      sources: [],
      upstreamUrl: 'https://example.org/holidays.ts',
    });
    expect(body).toContain("| 2027-03-10 | Wed | Eid'l Fitr | Proc 2 |");
    expect(body).toContain('Official Gazette');
    expect(body).not.toContain('### Removed');
  });
});

describe('manilaYear', () => {
  it('uses Philippine time at the new year', () => {
    expect(manilaYear(new Date('2026-12-31T16:30:00Z'))).toBe(2027);
  });
});
