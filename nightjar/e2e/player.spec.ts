import { expect, test, type Page } from '@playwright/test'
import { fakeServices } from './fake-services'

const player = (page: Page) => page.getByRole('contentinfo', { name: 'Player' })
const song = (page: Page, name: string) => page.getByRole('listitem').filter({ has: page.getByRole('button', { name: `Play ${name}`, exact: true }) })

test('plays a new song, seeks, skips and pauses', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/#/new')
  await page.getByRole('button', { name: 'Play Salt Road' }).click()
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(player(page)).toContainText('Salt Road')
  await expect(player(page).locator('.seek time').last()).toHaveText('2:00')

  await player(page).getByLabel('Position in song').press('End')
  await expect(player(page).locator('.seek time').first()).toHaveText('1:59')

  await page.keyboard.press('Shift+ArrowRight')
  await expect(player(page)).toContainText('Slow Orbit')
  await page.keyboard.press('Space')
  await expect(player(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('moves on by itself when a song ends, and skips one that will not play', async ({ page }) => {
  await fakeServices(page, { seconds: 1, broken: ['t1'] })
  await page.goto('/#/new')
  await page.getByRole('button', { name: 'Play Paper Lanterns' }).click()
  await expect(page.getByRole('status')).toContainText('“Salt Road” isn\'t available')
  await expect(player(page)).toContainText(/Slow Orbit|Copper Rain/)
})

test('builds a playlist, likes a song, and keeps both after a reload', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/#/new')
  for (const name of ['Night Bus', 'Low Tide']) {
    await song(page, name).getByRole('button', { name: /More options/ }).click()
    await page.getByRole('menuitem', { name: 'Add to playlist' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add to playlist' })
    if (name === 'Night Bus') {
      await dialog.getByLabel('New playlist name').fill('Commute')
      await dialog.getByRole('button', { name: 'Create' }).click()
    } else await dialog.getByRole('button', { name: /Commute/ }).click()
  }
  await song(page, 'Night Bus').getByRole('button', { name: 'Like Night Bus' }).click()

  await page.getByRole('link', { name: /Commute/ }).click()
  const rows = page.locator('.track .name')
  await expect(rows).toHaveText(['Night Bus', 'Low Tide'])
  await song(page, 'Low Tide').getByRole('button', { name: /More options/ }).click()
  await page.getByRole('menuitem', { name: 'Move up' }).click()
  await page.reload()
  await expect(rows).toHaveText(['Low Tide', 'Night Bus'])
  await page.getByRole('link', { name: /Liked songs/ }).click()
  await expect(rows).toHaveText(['Night Bus'])

  await page.getByRole('link', { name: /Commute/ }).click()
  await page.getByRole('button', { name: 'Delete playlist' }).click()
  await expect(page.getByRole('link', { name: /Commute/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('link', { name: /Commute/ }).first()).toBeVisible()
})

test('plays queued songs first', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/#/new')
  await page.getByRole('button', { name: 'Play Paper Lanterns' }).click()
  await song(page, 'Ember Days').getByRole('button', { name: /More options/ }).click()
  await page.getByRole('menuitem', { name: 'Add to queue' }).click()
  await player(page).getByRole('button', { name: 'Queue' }).click()
  await expect(page.getByRole('complementary', { name: 'Queue' })).toContainText('You added')
  await player(page).getByRole('button', { name: 'Next' }).click()
  await expect(player(page)).toContainText('Ember Days')
  await player(page).getByRole('button', { name: 'Next' }).click()
  await expect(player(page)).toContainText('Salt Road')
})

test('searches both sources and shows an archive album as plain text', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/')
  await page.getByRole('textbox', { name: /Search songs/ }).fill('notes')
  await expect(page.getByRole('heading', { name: 'Results for “notes”' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Find Aisay on YouTube' })).toHaveAttribute('href', /search_query=Aisay/)
  await page.getByRole('link', { name: 'Field Notes' }).click()
  await expect(page.locator('.description')).toHaveText('Recorded outdoors.')
  await page.getByRole('button', { name: 'Play Meadow' }).click()
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  expect(await page.evaluate(() => (window as any).hacked)).toBeUndefined()
})

test('says when a service is down, and recovers', async ({ page }) => {
  let offline = true
  await fakeServices(page, { offline: () => offline })
  await page.goto('/#/new')
  await expect(page.getByText("Couldn't load new songs")).toBeVisible()
  offline = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('button', { name: 'Play Salt Road' })).toBeVisible()
})

test('changes theme and remembers it', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Themes' }).click()
  await page.getByRole('radio', { name: 'Harbour' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'harbour')
})

test('downloads a song that allows it, then plays it without internet', async ({ page }) => {
  let offline = false
  await fakeServices(page, { offline: () => offline })
  await page.goto('/#/new')
  await expect(song(page, 'Salt Road').getByRole('button', { name: /^Download/ })).toHaveCount(0)
  await song(page, 'Slow Orbit').getByRole('button', { name: 'Download Slow Orbit' }).click()
  await expect(page.getByRole('status')).toContainText('plays without internet')
  offline = true
  await page.reload()
  await page.getByRole('link', { name: /Downloads/ }).click()
  await page.getByRole('button', { name: 'Play Slow Orbit' }).first().click()
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(player(page).locator('.seek time').first()).not.toHaveText('0:00')

  await page.getByRole('button', { name: 'More options for Slow Orbit' }).click()
  const saving = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'Save as a file' }).click()
  expect((await saving).suggestedFilename()).toBe('The Tall Grass - Slow Orbit.mp3')
})

test('brings in a list, finds what it can and keeps the rest', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/#/library')
  await page.locator('main').getByRole('button', { name: 'Bring in Spotify library' }).click()
  await page.getByLabel('Spotify data file').setInputFiles({
    name: 'YourLibrary.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ tracks: [{ track: 'Salt Road', artist: 'Oslo Kin' }, { track: 'Aisay', artist: 'Hasan Raheem', uri: 'spotify:track:x1' }] })),
  })
  await page.getByRole('button', { name: 'Bring in 1 list' }).click()
  await expect(page.locator('.track .name')).toHaveText(['Salt Road'])
  await expect(page.locator('.missing li')).toHaveCount(1)
  await expect(page.locator('.missing').getByRole('link', { name: 'Spotify' })).toHaveAttribute('href', 'https://open.spotify.com/track/x1')
  await page.getByRole('link', { name: /^Liked songs/ }).first().click()
  await expect(page.locator('.track .name')).toHaveText(['Salt Road'])
})

test('corrects a misspelled artist and plays their video beside the page', async ({ page }) => {
  await fakeServices(page)
  await page.goto('/#/new')
  await page.getByRole('button', { name: 'Play Salt Road' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('YouTube key').fill('test-key')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('textbox', { name: /Search songs/ }).fill('hassan rahim')
  await page.getByRole('link', { name: 'Hasan Raheem' }).click()
  await page.getByRole('button', { name: 'Watch Aisay' }).click()
  await expect(player(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  const panel = page.getByRole('complementary', { name: 'YouTube video' })
  await expect(panel.locator('iframe')).toHaveAttribute('src', /embed\/aaaaaaaaaaa/)
  await panel.getByRole('button', { name: /Video 1 & more/ }).click()
  await expect(panel.locator('iframe')).toHaveAttribute('src', /embed\/bbbbbbbbbbb/)
  await player(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(panel).toHaveCount(0)
})
