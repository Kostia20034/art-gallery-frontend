import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Settings for Vite, the tool that runs the site while developing and builds the
// finished version. The tests run in jsdom, a pretend browser.
// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom' },
})
