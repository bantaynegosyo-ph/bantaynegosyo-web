import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { STALE_AFTER_DAYS, findStaleSources } from './src/lib/rule-sources.js'
import { privacyPlaceholders } from './src/lib/privacy.js'

// Netlify sets COMMIT_REF during builds; expose it so error reports
// can be tied to the deploy that caused them.
process.env.VITE_COMMIT_REF ??= process.env.COMMIT_REF ?? ''

// Prints a warning in the build log (it never fails the build) when a rule set
// has not been checked against its sources in about 6 months.
function staleRuleDataWarning() {
  return {
    name: 'stale-rule-data-warning',
    apply: 'build',
    buildStart() {
      const stale = findStaleSources(new Date().toISOString().slice(0, 10))
      if (!stale.length) return
      this.warn(
        `${stale.length} rule set(s) not verified in the last ${STALE_AFTER_DAYS} days. ` +
          `Check them and update src/lib/rule-sources.js:\n` +
          stale.map((s) => `  - ${s.name}: ${s.reason}`).join('\n'),
      )
    },
  }
}

// While the lead form's privacy notice still shows a placeholder for the
// controller's name or privacy email: fails production deploys, warns otherwise.
function privacyPlaceholderWarning() {
  return {
    name: 'privacy-placeholder-warning',
    apply: 'build',
    buildStart() {
      const missing = privacyPlaceholders()
      if (!missing.length) return
      const message = `Lead form privacy notice still has placeholders: ${missing.join(', ')}. Set them in PRIVACY in src/lib/privacy.js.`
      // Netlify sets CONTEXT; only a production deploy is blocked, so deploy
      // previews still build for review.
      if (process.env.CONTEXT === 'production') this.error(message)
      else this.warn(message)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), staleRuleDataWarning(), privacyPlaceholderWarning()],
})
