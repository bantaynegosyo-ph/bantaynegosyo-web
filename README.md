# BantayNegosyo.ph

## Keeping the rules current

Every rule set the app checks against is listed in `src/lib/rule-sources.js`, with its sources and the date a person last verified it. Two weekly GitHub Actions (`.github/workflows/rule-watch.yml`, Mondays 9:00 AM Philippine time, or run by hand from the Actions tab) watch over them. Both only open issues; neither changes a rule.

- **Rule-change watch** reads the official pages in `scripts/rule-watch/feeds.json` (Official Gazette, BIR, ARTA, BFP), keeps items that match a rule set's `watch` patterns, and opens one `rule-watch` issue listing the new ones. Items already listed in an earlier issue are skipped. If a source can't be read, a separate `rule-watch-health` issue says so and closes itself once it works again.
- **Stale-data alarm** keeps one `stale-data` issue open while any rule set was never verified or was last verified more than 183 days ago. `npm run build` and `npm test` print the same warning without failing.

After you check a rule set against its sources, set `lastVerified` and `verifiedBy` for it in `src/lib/rule-sources.js`. Try either job locally with `node scripts/rule-watch/watch.mjs --dry-run` or `node scripts/rule-watch/stale.mjs --dry-run`.

## Lead form and privacy

Every result screen has a "Get help with this case" form, sent to Netlify Forms (`lead`, registered in `public/__forms.html`).

- **Before launch:** set the controller's name and privacy email in `PRIVACY` in `src/lib/privacy.js`. Until both are set, `npm run build` warns, and a Netlify production deploy fails.
- **Lead alerts:** `netlify/functions/submission-created.mjs` emails each new lead through Resend. Set the Netlify environment variables `RESEND_API_KEY` (secret, sending-only), `LEAD_ALERT_TO` and `LEAD_ALERT_FROM`; until then it logs a warning and sends nothing.
- **Retention on Netlify:** `netlify/functions/lead-retention.mjs` runs weekly and deletes submissions older than `SERVER_RETENTION_DAYS` (365). Only submissions of the `lead` form are deleted. Set the secret environment variable `NETLIFY_AUTH_TOKEN` (a Netlify personal access token) to turn it on; the function gets the site ID from Netlify itself. The same token lets `submission-created` delete submissions that fail its server-side check (no consent, no valid contact). Check by hand (here you pass the site ID, from Site configuration > General) with `NETLIFY_AUTH_TOKEN=... NETLIFY_SITE_ID=... node scripts/lead-retention/purge.mjs --dry-run`.
- **A deletion or access request:** find the person under Forms > lead in Netlify, export or delete their submission there, and reply from the privacy email.
- **On the visitor's device:** check answers (`bn_v2_<check>`), contact details only if the visitor ticks "Remember" (`bn_v2_contact`, 90 days), and a fingerprint of each sent case without its text (`bn_v2_leads_sent`, 90 days). "Clear everything saved on this device" in the footer removes all of it.
- If the consent or privacy wording changes, bump `CONSENT_VERSION` in `src/lib/lead.js`. Each submission carries it plus `consentAt`, the time the box was ticked.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
