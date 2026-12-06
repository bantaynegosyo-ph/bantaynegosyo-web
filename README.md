# BantayNegosyo.ph

## Keeping the rules current

Every rule set the app checks against is listed in `src/lib/rule-sources.js`, with its sources and the date a person last verified it. Two weekly GitHub Actions (`.github/workflows/rule-watch.yml`, Mondays 9:00 AM Philippine time, or run by hand from the Actions tab) watch over them. Both only open issues; neither changes a rule.

- **Rule-change watch** reads the official pages in `scripts/rule-watch/feeds.json` (Official Gazette, BIR, ARTA, BFP), keeps items that match a rule set's `watch` patterns, and opens one `rule-watch` issue listing the new ones. Items already listed in an earlier issue are skipped. If a source can't be read, a separate `rule-watch-health` issue says so and closes itself once it works again.
- **Stale-data alarm** keeps one `stale-data` issue open while any rule set was never verified or was last verified more than 183 days ago. `npm run build` and `npm test` print the same warning without failing.

After you check a rule set against its sources, set `lastVerified` and `verifiedBy` for it in `src/lib/rule-sources.js`. Try either job locally with `node scripts/rule-watch/watch.mjs --dry-run` or `node scripts/rule-watch/stale.mjs --dry-run`.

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
