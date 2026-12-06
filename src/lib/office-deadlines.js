// Official processing times, each taken from a published Citizen's Charter or
// issuance and linked to it. Every office must publish a Citizen's Charter
// listing each service and its processing time (RA 11032 Sec. 6), and those
// times differ from office to office, so each entry names the office whose
// charter it comes from.
//
// Only add an entry you have read in the source itself, and set checkedOn to
// that day. Real waiting times reported by business owners are a separate
// data set and are not stored here.

export const LEGAL_MAXIMUM = {
  title: 'The legal maximum for any office',
  items: [
    { label: 'Simple requests', value: '3 working days' },
    { label: 'Complex requests', value: '7 working days' },
    { label: 'Highly technical requests', value: '20 working days' },
  ],
  note: 'Counted from when you hand in complete requirements. An office’s Citizen’s Charter can set a shorter time, but not a longer one.',
  sourceName: 'RA 11032, Sec. 9 (Ease of Doing Business Act)',
  sourceUrl: 'https://www.dti.gov.ph/sdm_downloads/republic-act-r-a-no-11032/',
};

export const OFFICE_DEADLINES = [
  {
    id: 'bir-registration',
    agency: 'BIR',
    office: 'Any BIR Revenue District Office',
    service: 'Registering a new business (with Authority to Print)',
    deadlines: [
      { label: 'Walk-in', value: '1 day' },
      { label: 'Online through ORUS', value: '3 days' },
    ],
    sourceName: 'BIR Citizen’s Charter, 2026 edition',
    sourceUrl:
      'https://irp.cdn-website.com/33a8ffc6/files/uploaded/BIR+Citizen-s+Charter+%282026+Edition%29+final.pdf',
    checkedOn: '2026-12-06',
  },
  {
    id: 'bir-closure-clearance',
    agency: 'BIR',
    office: 'Any BIR Revenue District Office',
    service: 'Tax clearance when closing a micro business',
    deadlines: [{ label: 'After complete documents and payment of any amounts owed', value: '3 working days' }],
    note: 'For businesses with last year’s sales of ₱3 million or less and assets of ₱8 million or less, with no open audit.',
    sourceName: 'BIR RMC No. 47-2026',
    sourceUrl: 'https://www.bir.gov.ph/revenue-issuances',
    checkedOn: '2026-12-06',
  },
  {
    id: 'qc-bpld-permit',
    agency: 'LGU',
    office: 'Quezon City Hall, Business Permits and Licensing Department',
    service: 'Business permit',
    deadlines: [
      { label: 'New permit (One Stop Shop)', value: '60 minutes' },
      { label: 'Renewal', value: '60 minutes' },
    ],
    note: 'Businesses that need an inspection are not covered by these times.',
    sourceName: 'Quezon City BPLD Citizen’s Charter',
    sourceUrl: 'https://quezoncity.gov.ph/wp-content/uploads/2020/09/CC_BPLD.pdf',
    checkedOn: '2026-12-06',
  },
  {
    id: 'angono-bfp-fsic',
    agency: 'BFP',
    office: 'Angono Fire Station (BFP), Rizal',
    service: 'Fire Safety Inspection Certificate (FSIC) for a business permit',
    deadlines: [{ label: 'New or renewal', value: '2 days and 50 minutes' }],
    sourceName: 'Municipality of Angono Citizen’s Charter',
    sourceUrl:
      'https://angono.gov.ph/bureau-fire-protection-issuance-fire-safety-inspection-certificate-fsic-business-permit/',
    checkedOn: '2026-12-06',
  },
];
