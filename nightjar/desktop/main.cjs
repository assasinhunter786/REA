const { app, BrowserWindow, Menu, net, protocol, session, shell } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const ORIGIN = 'app://nightjar'
// Packaged apps carry the web build beside this file. A checkout has it one folder up.
const ROOT = path.join(__dirname, app.isPackaged ? 'dist' : '../dist')

// A real origin, unlike file://, lets the page load its modules and keep its library.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

function serve(request) {
  const file = path.join(ROOT, decodeURIComponent(new URL(request.url).pathname))
  const inside = path.relative(ROOT, file)
  if (inside.startsWith('..') || path.isAbsolute(inside)) return new Response(null, { status: 404 })
  return net.fetch(pathToFileURL(inside ? file : path.join(ROOT, 'index.html')).toString())
}

function openOutside(url) {
  if (url.startsWith('https://')) void shell.openExternal(url)
}

/** YouTube's player refuses to run for an app that doesn't name itself, and app:// pages send no address. */
function introduceToYoutube() {
  const filter = { urls: ['https://www.youtube-nocookie.com/embed/*', 'https://www.youtube.com/embed/*'] }
  session.defaultSession.webRequest.onBeforeSendHeaders(filter, ({ requestHeaders }, send) =>
    send({ requestHeaders: { ...requestHeaders, Referer: 'https://io.github.assasinhunter786.nightjar/' } }),
  )
}

let window

function openWindow() {
  window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#15101f',
    // Windows takes the icon from the .exe. This one is for running from a checkout.
    icon: app.isPackaged ? undefined : path.join(__dirname, 'icon.png'),
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event) => {
    if (event.url.startsWith(`${ORIGIN}/`)) return
    event.preventDefault()
    openOutside(event.url)
  })
  void window.loadURL(`${ORIGIN}/`)
}

if (app.requestSingleInstanceLock()) {
  app.setAppUserModelId('io.github.assasinhunter786.nightjar')
  Menu.setApplicationMenu(null)
  app.on('second-instance', () => {
    if (window.isMinimized()) window.restore()
    window.focus()
  })
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    protocol.handle('app', serve)
    introduceToYoutube()
    openWindow()
  })
} else app.quit()
