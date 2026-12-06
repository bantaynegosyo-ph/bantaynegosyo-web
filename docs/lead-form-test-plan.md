# Lead form test plan

Covers the "Get help with this case" form on every result screen, its Netlify
functions and the retention job. Run everything with `npm test`.

Status: ✅ automated · 🖐 manual check (needs live Netlify or Resend) · ➖ not applicable, with the reason.

## Unit

### Lead helpers: `src/lib/lead.js`
Tests: `src/lib/lead.edge.test.js`, `src/lib/lead.test.js`

| Case | Status |
|---|---|
| `leadErrors` with missing, null or undefined fields never throws | ✅ |
| Whitespace-only name, email, mobile and city count as empty | ✅ |
| Valid PH mobiles: `09…`, `+639…`, `639…`, spaces, dashes, brackets | ✅ |
| Invalid mobiles: too short or long, `08…`, `+6309…`, dots, extensions, `++63`, `+1` | ✅ |
| Valid and malformed email addresses | ✅ |
| Email-only lead accepted for every channel (Call, Text, Viber, Email) | ✅ |
| Email channel without an email is an error; Text or Viber with a mobile is fine | ✅ |
| Consent must be exactly `true` | ✅ |
| Max length per field: at the limit passes, one over fails, length message wins | ✅ |
| `leadBody` sends exactly the registered fields | ✅ |
| Unicode and special characters round-trip | ✅ |
| Mobile normalized, channel derived (email-only becomes `email`, unknown becomes `call`) | ✅ |
| `consentAt` sent only with consent; version always sent | ✅ |
| Missing optional fields become empty strings | ✅ |
| `leadSummary` for every flow's sample case | ✅ |
| Missing nested answers, empty arrays, zeroes, future and invalid dates, malformed open cases: never `undefined`, `NaN` or `[object Object]` | ✅ |
| Closing request appears exactly once | ✅ |

### Device storage: `readSavedContact`, `readSentMarks`, `caseKey`
Tests: `src/lib/lead.edge.test.js`

| Case | Status |
|---|---|
| Exactly 90 days expires; 1 ms less is kept | ✅ |
| Up to one day in the future accepted (clock skew), more is not | ✅ |
| Invalid dates, non-objects, arrays, numbers, strings return nothing | ✅ |
| Unknown saved channel falls back to Call | ✅ |
| Non-string values dropped, long strings capped, unknown keys dropped | ✅ |
| Sent marks: old ones, odd shapes and old marks holding case text are dropped | ✅ |
| Case key changes with the case and holds no case text | ✅ |
| Re-saving and clearing contact details | ✅ component tests |
| Concurrent sent-mark updates | ➖ each update is a functional state update in one tab; there is no cross-tab sync to race |

### Server validation: `netlify/lib/lead-alert.mjs`
Tests: `netlify/lib/lead-alert.edge.test.mjs`, `netlify/lib/lead-alert.test.mjs`

| Case | Status |
|---|---|
| Mobile-only and email-only leads, with any channel | ✅ |
| Missing or blank name | ✅ |
| Consent not exactly `yes` | ✅ |
| Missing or invalid `consentAt`, missing `consentVersion` | ✅ |
| Honeypot filled; honeypot field absent is fine | ✅ |
| Bad mobile or email; no contact at all | ✅ |
| Over-long fields, including `page` | ✅ |
| Malformed payloads (null, string, number, array, nested objects) never throw | ✅ |
| Alert lines: control characters and CR/LF stripped, length capped; details keep line breaks but are capped | ✅ |
| Reply-to only for a valid email | ✅ |

### Retention: `scripts/lead-retention/lib.mjs`
Tests: `scripts/lead-retention/lib.edge.test.mjs`, `scripts/lead-retention/lib.test.mjs`

| Case | Status |
|---|---|
| Exactly 365 days kept; 1 ms more deleted | ✅ |
| Missing or invalid `created_at` never deleted | ✅ |
| No lead form: nothing listed or deleted | ✅ |
| Regular and spam lists both checked; duplicates across them deleted once | ✅ |
| Pagination through `Link: rel="next"` | ✅ |
| Listing error (forms or submissions) stops before any delete | ✅ |
| Partial delete failures counted, the rest still deleted | ✅ |
| Other forms never listed or touched | ✅ |
| Dry run deletes nothing | ✅ |

## Component

Tests: `src/components/LeadForm.test.jsx` (jsdom, Testing Library, axe-core)

### Form behavior

| Case | Status |
|---|---|
| Initial state: case prefilled, consent and Remember off, Call selected | ✅ |
| Validation, sending, success and retry states | ✅ |
| Double submit sends once; form `aria-busy` and button disabled while sending | ✅ |
| Non-2xx and network errors show a focused failure message; nothing marked sent; retry succeeds | ✅ |
| Storage blocked: the form still sends | ✅ |
| Saved contact restored and Remember pre-ticked | ✅ |
| Nothing saved without Remember; saved only on send with it | ✅ |
| Unticking Remember removes earlier saved details on send | ✅ |
| Forget clears saved details and the fields | ✅ |
| Send another request brings the form back | ✅ |
| Thank-you survives a remount for the same case, not for a changed case | ✅ |

### Field behavior

| Case | Status |
|---|---|
| Consent tick sets the time, untick clears it, retick renews it | ✅ |
| Unticked consent blocks sending | ✅ |
| Email-only sent as `email` and thanked as "email you" | ✅ |
| Mobile normalized on blur | ✅ |
| Case text follows new answers until edited, then keeps the edit while other fields change | ✅ |
| Inputs carry `maxLength` | ✅ |
| Switching channel clears stale contact errors | ✅ |

### Sticky prompt

| Case | Status |
|---|---|
| Shown while the form is below the screen; hidden when partly visible or scrolled past | ✅ |
| Dismiss hides it and it stays hidden; button named "Hide this offer" | ✅ |
| Activation scrolls to the form and focuses the name field | ✅ |
| Reduced motion: no animation; otherwise smooth | ✅ |
| No IntersectionObserver: never shown | ✅ |
| Not shown on the thank-you screen | ✅ |
| Remount resets the dismissal | ➖ intended: dismissal lasts for one result screen |

### Accessibility

| Case | Status |
|---|---|
| axe-core scan of the form finds no violations (colour contrast checked in the browser instead) | ✅ |
| Every control named; channel radios grouped under "Best way to reach you" | ✅ |
| Error summary (`role=alert`) lists every problem; links move focus to the field | ✅ |
| Focus moves to the first invalid field; `aria-invalid` and `aria-describedby` set and cleared | ✅ |
| Consent checkbox described by the visible privacy summary | ✅ browser check |
| Failure message announced and focused | ✅ |
| Thank-you status receives focus | ✅ |
| Radio keyboard behavior, disclosure keyboard behavior | ✅ native `<input type=radio>` and `<details>` |
| Axe scan at mobile and desktop widths in a real browser | 🖐 run axe DevTools on the deploy preview |

## Integration

### Netlify submission
Tests: `netlify/tests/submission-created.test.mjs`, `src/lib/lead.test.js`, `src/components/LeadForm.test.jsx`

| Case | Status |
|---|---|
| POST to `/__forms.html`, URL-encoded | ✅ |
| Hidden registration form lists every `LEAD_FIELDS` entry | ✅ |
| Success renders the thank-you; rejection does not mark the case sent | ✅ |
| Reload keeps only valid sent marks | ✅ |
| Server rejects bypassing posts and deletes them when a token is set | ✅ |
| Resend gets the expected sender, recipients, subject, text, reply-to and idempotency key | ✅ |
| Missing Resend settings or Netlify token fail safely; a Resend error is logged, not thrown | ✅ |
| Other forms ignored | ✅ |
| Real POST on the deploy preview lands in Netlify > Forms > lead | 🖐 after form detection is on (it is) |
| Real Resend alert arrives in the inbox | 🖐 once the alert settings are set |
| Honeypot submission dropped by Netlify | 🖐 Netlify does this before the function runs |

### Privacy and build
Tests: `src/lib/privacy.test.js`

| Case | Status |
|---|---|
| Production build fails while placeholders remain | ✅ |
| Preview, branch and local builds only warn | ✅ |
| Footer clear removes every `bn_` key and nothing else; blocked storage reported | ✅ |
| In-memory state reset after clearing | ✅ the page reloads; checked in the browser |
| Storage keys expire as documented (90 days) | ✅ unit tests above |
| Privacy or consent text change requires a version bump | 🖐 code review: bump `CONSENT_VERSION` (noted in the README) |

### Retention
Tests: `netlify/tests/lead-retention.test.mjs`, retention unit tests

| Case | Status |
|---|---|
| Scheduled weekly | ✅ |
| Gets the site ID from Netlify; CLI takes `NETLIFY_SITE_ID` | ✅ |
| Only the lead form is read | ✅ |
| No token: nothing called | ✅ |
| Listing failure logged, not crashed | ✅ |
| Dry run deletes nothing | ✅ |
| CLI exits non-zero when a delete fails | ✅ code path; 🖐 first real run |

### Cross-flow
Tests: `src/components/Wizard.lead.test.jsx`

| Case | Status |
|---|---|
| Closure, LOA, BFP and permit-delay each send their own check, outcome and summary | ✅ |
| Changed answers bring the form back instead of reusing the sent mark | ✅ |
| Summary included exactly once | ✅ |
