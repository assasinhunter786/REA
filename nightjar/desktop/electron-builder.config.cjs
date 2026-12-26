const { version } = require('../package.json')

module.exports = {
  appId: 'io.github.assasinhunter786.nightjar',
  productName: 'Nightjar',
  // The version comes from nightjar/package.json, so every version of the app shares one number.
  extraMetadata: { version },
  directories: { output: 'out' },
  files: ['main.cjs', { from: '../dist', to: 'dist' }],
  electronLanguages: ['en-US'],
  icon: 'icon.png',
  win: { target: { target: 'nsis', arch: 'x64' } },
  nsis: { oneClick: true, perMachine: false, artifactName: 'Nightjar-Setup-${version}.${ext}' },
}
