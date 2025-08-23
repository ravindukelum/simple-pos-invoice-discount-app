import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Use root base in dev for proper module resolution, and repository base for build/preview (e.g., GitHub Pages)
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'serve' ? '/' : '/simple-pos-invoice-discount-app/',
}))
