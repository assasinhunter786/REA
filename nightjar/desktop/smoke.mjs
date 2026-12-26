// Opens the app in its window and checks what a browser test can't: its address, its saved data and outside links.
// Usage: node smoke.mjs [path to the packaged .exe]
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron } from '@playwright/test'

const packaged = process.argv[2]
const profile = await mkdtemp(path.join(tmpdir(), 'nightjar-'))

async function open() {
  const app = await _electron.launch({
    executablePath: packaged ?? createRequire(import.meta.url)('electron'),
    args: [...(packaged ? [] : [import.meta.dirname]), `--user-data-dir=${profile}`, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
  })
  const page = await app.firstWindow()
  await page.getByRole('contentinfo', { name: 'Player' }).waitFor()
  return { app, page }
}

let { app, page } = await open()
assert.equal(await page.evaluate(() => location.origin), 'app://nightjar')
await page.evaluate(() => localStorage.setItem('smoke', 'kept'))

await app.evaluate(({ shell }) => {
  globalThis.opened = []
  shell.openExternal = async (url) => void globalThis.opened.push(url)
})
await page.evaluate(() => {
  window.open('https://audius.co/')
  window.open('file:///C:/')
  location.href = 'https://archive.org/'
})
await page.waitForTimeout(500)
assert.deepEqual(await app.evaluate(() => globalThis.opened), ['https://audius.co/', 'https://archive.org/'])
assert.equal(await page.evaluate(() => location.origin), 'app://nightjar')
assert.equal(await page.evaluate(async () => (await fetch('/..%2f..%2fpackage.json')).status), 404)
await app.close()
;({ app, page } = await open())
assert.equal(await page.evaluate(() => localStorage.getItem('smoke')), 'kept')
await app.close()
console.log('The app opens, keeps its data and sends outside links to the browser.')
