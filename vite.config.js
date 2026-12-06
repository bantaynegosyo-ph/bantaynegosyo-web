import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Netlify sets COMMIT_REF during builds; expose it so error reports
// can be tied to the deploy that caused them.
process.env.VITE_COMMIT_REF ??= process.env.COMMIT_REF ?? ''

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
