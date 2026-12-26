import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths let the build run from any folder, such as a GitHub Pages project site.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
})
