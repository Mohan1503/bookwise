import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import pdfAssets from './pdf-assets.js'
import sitePages from './site-pages.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), pdfAssets(), sitePages({ apiUrl: loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL })],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
}))
