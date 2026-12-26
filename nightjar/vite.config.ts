import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Writes sw.js with the names of the built files, so that the site can open offline. */
function offlineSite(): Plugin {
  return {
    name: 'offline-site',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = ['./', './icon.svg', ...Object.keys(bundle).filter((name) => name !== 'index.html').map((name) => `./${name}`)]
      const source = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(files.join()).update(source).digest('hex').slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)),
      })
    },
  }
}

export default defineConfig({
  // Relative paths let the build run from any folder, such as a GitHub Pages project site.
  base: './',
  plugins: [react(), offlineSite()],
  test: { include: ['src/**/*.test.ts'] },
})
