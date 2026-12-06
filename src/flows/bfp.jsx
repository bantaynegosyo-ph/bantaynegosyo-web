// A flow module exports one plain object that bundles its questions and its
// result screen, so this file is not a components-only module.
/* oxlint-disable react/only-export-components */
import { useMemo } from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { auditBfpQuote, BFP_BENCHMARKS, DEFAULT_BFP_STATE } from '../lib/engine.js';
import { peso } from '../lib/format.js';
import { NextSteps, NumberCompare, Section } from '../components/ui.jsx';
import { ResultHeading } from './shared.jsx';
import { keepObjects } from '../lib/steps.js';

// Short, everyday names for the equipment.
const ITEM_NAMES = {
  'EXT-10LB-ABC': 'Fire extinguisher (10 lb)',
  'EMERG-LIGHT': 'Emergency light',
  'EXIT-SIGN': 'Lighted exit sign',
  'SMOKE-DET': 'Smoke detector',
};

const itemOf = (a, code) => a.quotedItems.find((q) => q.itemCode === code);

const setItem = (a, code, patch) => ({
  ...a,
  quotedItems: a.quotedItems.map((q) => (q.itemCode === code ? { ...q, ...patch } : q)),
});

function steps(a) {
  return [
    {
      id: 'type',
      title: 'What kind of business is it?',
      field: 'choice',
      options: [
        { value: 'MERCANTILE', label: 'Store or shop', hint: 'Sari-sari store, retail, market stall', icon: ShoppingBag },
        { value: 'BUSINESS', label: 'Office or service', hint: 'Office, clinic, salon, studio', icon: Briefcase },
        { value: 'FOOD_RESTAURANT', label: 'Food business', hint: 'Restaurant, café, carinderia, kitchen', icon: UtensilsCrossed },
      ],
      get: (x) => x.occupancyType,
      set: (x, v) => ({ ...x, occupancyType: v }),
    },
    {
      id: 'area',
      title: 'How big is your space?',
      help: 'The floor area in square meters. It is on your lease or building permit. A 5 m × 10 m shop is 50 sqm.',
      field: 'number',
      suffix: 'sqm',
      placeholder: '0',
      get: (x) => x.floorAreaSqm,
      set: (x, v) => ({ ...x, floorAreaSqm: v }),
      validate: (v) => (Number(v) > 0 ? null : 'Please enter a floor area greater than 0.'),
    },
    {
      id: 'items',
      title: 'What are they telling you to buy?',
      help: 'Select every item on the quote or list you were given.',
      field: 'multi',
      options: Object.keys(BFP_BENCHMARKS).map((code) => ({ value: code, label: ITEM_NAMES[code] })),
      get: (x) => x.quotedItems.map((q) => q.itemCode).sort(),
      set: (x, codes) => ({
        ...x,
        quotedItems: codes.map(
          (code) => itemOf(x, code) ?? { id: `BFP-${code}`, itemCode: code, quotedQty: '', quotedUnitPricePhp: '' }
        ),
      }),
      requiredMessage: 'Please select at least one item.',
    },
    ...a.quotedItems.flatMap((q) => [
      {
        id: `${q.itemCode}-qty`,
        section: ITEM_NAMES[q.itemCode],
        title: `How many ${ITEM_NAMES[q.itemCode].toLowerCase()}s are they asking for?`,
        field: 'number',
        suffix: 'pcs',
        placeholder: '0',
        min: 1,
        integer: true,
        get: (x) => itemOf(x, q.itemCode)?.quotedQty,
        set: (x, v) => setItem(x, q.itemCode, { quotedQty: v }),
      },
      {
        id: `${q.itemCode}-price`,
        section: ITEM_NAMES[q.itemCode],
        title: 'How much is the price for each one?',
        help: 'The price for one piece, not the total.',
        field: 'number',
        prefix: '₱',
        placeholder: '0',
        validate: (v) => (Number(v) > 0 ? null : 'Please enter the price for one piece. It must be more than ₱0.'),
        get: (x) => itemOf(x, q.itemCode)?.quotedUnitPricePhp,
        set: (x, v) => setItem(x, q.itemCode, { quotedUnitPricePhp: v }),
      },
    ]),
  ];
}

function Result({ answers, headingRef }) {
  const r = useMemo(() => auditBfpQuote(answers), [answers]);
  const over = r.estimatedOverchargePhp;

  return (
    <>
      <ResultHeading
        headingRef={headingRef}
        eyebrow="Your result"
        tone={over > 0 ? 'bad' : 'good'}
        title={over > 0 ? `This quote may be ${peso(over)} too high` : 'This quote looks fair'}
      >
        {over > 0
          ? 'Based on the Fire Code minimum for your space and fair market prices.'
          : 'The quantities and prices are close to the Fire Code minimum and fair market prices.'}
      </ResultHeading>

      <NumberCompare
        leftLabel="Quoted total"
        left={peso(r.totalQuotedPhp)}
        rightLabel="Fair total"
        right={peso(r.totalLawfulMarketPhp)}
      />

      <Section title="Item by item">
        <ul className="space-y-4">
          {r.evaluatedItems.map((item) => {
            const ok = !item.isPriceInflated && !item.isOversoldQty;
            return (
              <li key={item.itemCode} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <p className="flex gap-2 text-lg font-semibold text-slate-900">
                  {ok ? (
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                  )}
                  {ITEM_NAMES[item.itemCode]}
                </p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-base">
                  <dt className="text-slate-600">They asked for</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">
                    {Number(item.quotedQty) || 0} × {peso(item.quotedUnitPricePhp)}
                  </dd>
                  <dt className="text-slate-600">Fire Code minimum</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{item.minRequiredQty} pcs</dd>
                  <dt className="text-slate-600">Fair price each</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">
                    about {peso(item.benchmark.dtiBenchmarkPhp)}
                  </dd>
                </dl>
                {item.isPriceInflated && (
                  <p className="text-base text-amber-900">
                    The price is <strong>{item.unitMarkupPct}% higher</strong> than the fair market price.
                  </p>
                )}
                {item.isOversoldQty && (
                  <p className="text-base text-amber-900">
                    That is <strong>{item.excessUnits} more</strong> than the Fire Code requires for your space.
                  </p>
                )}
                <p className="text-sm text-slate-500">Legal basis: {item.benchmark.citation}</p>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="What to do next">
        <NextSteps
          steps={[
            'You can buy certified equipment from any store. You do not have to use a supplier the inspector recommends.',
            'Look for the PS or ICC mark from the DTI on each item, and keep the official receipt.',
            'If an inspector insists on a specific supplier or quantity, ask them to write down the exact Fire Code section.',
          ]}
        />
      </Section>
    </>
  );
}

export const bfpFlow = {
  id: 'bfp',
  title: 'Checking a fire safety quote',
  storageKey: 'bn_v2_bfp',
  initial: { occupancyType: undefined, floorAreaSqm: '', quotedItems: [] },
  example: DEFAULT_BFP_STATE,
  // Keep one entry per known item, so a renamed or duplicated item cannot break the questions.
  normalize: (a) => ({
    ...a,
    quotedItems: keepObjects(a.quotedItems).filter(
      (q, i, all) => q.itemCode in BFP_BENCHMARKS && all.findIndex((o) => o.itemCode === q.itemCode) === i
    ),
  }),
  steps,
  Result,
};
