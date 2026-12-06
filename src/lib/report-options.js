// Fixed choices for anonymous wait-time reports. Shared by the site and the
// reports function, so a report can only name an office and service from
// these lists: no free text is ever stored or published.
//
// Plain JavaScript with no imports, so Netlify Functions can load it too.

export const REPORT_AGENCIES = {
  LGU: 'City or municipal hall',
  BIR: 'BIR',
  BFP: 'Fire station (BFP)',
};

// Metro Manila first. Add places here (with a stable slug) to collect more.
export const REPORT_PLACES = [
  { id: 'ncr-caloocan', name: 'Caloocan' },
  { id: 'ncr-las-pinas', name: 'Las Piñas' },
  { id: 'ncr-makati', name: 'Makati' },
  { id: 'ncr-malabon', name: 'Malabon' },
  { id: 'ncr-mandaluyong', name: 'Mandaluyong' },
  { id: 'ncr-manila', name: 'Manila' },
  { id: 'ncr-marikina', name: 'Marikina' },
  { id: 'ncr-muntinlupa', name: 'Muntinlupa' },
  { id: 'ncr-navotas', name: 'Navotas' },
  { id: 'ncr-paranaque', name: 'Parañaque' },
  { id: 'ncr-pasay', name: 'Pasay' },
  { id: 'ncr-pasig', name: 'Pasig' },
  { id: 'ncr-pateros', name: 'Pateros' },
  { id: 'ncr-quezon-city', name: 'Quezon City' },
  { id: 'ncr-san-juan', name: 'San Juan' },
  { id: 'ncr-taguig', name: 'Taguig' },
  { id: 'ncr-valenzuela', name: 'Valenzuela' },
];

export const REPORT_SERVICES = {
  LGU: [
    { id: 'lgu-permit-new', name: 'New business permit' },
    { id: 'lgu-permit-renewal', name: 'Business permit renewal' },
    { id: 'lgu-other', name: 'Another permit or clearance' },
  ],
  BIR: [
    { id: 'bir-registration', name: 'New business registration' },
    { id: 'bir-closure-clearance', name: 'Tax clearance when closing a business' },
    { id: 'bir-other', name: 'Another BIR request' },
  ],
  BFP: [
    { id: 'bfp-fsic-business', name: 'FSIC for a business permit' },
    { id: 'bfp-fsec', name: 'Fire Safety Evaluation Clearance (FSEC)' },
    { id: 'bfp-other', name: 'Another fire safety request' },
  ],
};

export const REPORT_COMPLEXITIES = ['SIMPLE', 'COMPLEX', 'HIGHLY_TECHNICAL'];

// How a report can end. "more_docs" restarts the count from a new date.
export const REPORT_OUTCOMES = ['released', 'still_waiting', 'more_docs', 'denied'];

// A figure for an office and service is published only when it has this many
// finished reports from the last REPORT_WINDOW_DAYS, of which at least
// REPORT_MIN_CONFIRMED were confirmed with a receiving stamp.
export const REPORT_MIN_FINISHED = 10;
export const REPORT_MIN_CONFIRMED = 3;
export const REPORT_WINDOW_DAYS = 365;

// Oldest submission date a new report may use.
export const REPORT_MAX_AGE_DAYS = 548; // about 18 months

export const placeName = (id) => REPORT_PLACES.find((p) => p.id === id)?.name ?? id;

export const serviceName = (agency, id) =>
  (REPORT_SERVICES[agency] || []).find((s) => s.id === id)?.name ?? id;

export function officeLabel(agency, place) {
  const city = placeName(place);
  if (agency === 'LGU') return `${city} City Hall`.replace('Pateros City Hall', 'Pateros Municipal Hall');
  if (agency === 'BIR') return `BIR office serving ${city}`;
  if (agency === 'BFP') return `${city} fire station`;
  return city;
}

// Version of the wait-time report notice. Bump it whenever the notice text
// changes: the server only accepts reports made under the current notice and
// stores the version with each report.
export const REPORT_CONSENT_VERSION = '2026-12-07.2';
// Raw reports are deleted this many months after the date requirements were
// last handed in. Daily rate-limit rows are deleted after this many days.
export const REPORT_RETENTION_MONTHS = 24;
export const REPORT_LIMIT_RETENTION_DAYS = 2;
