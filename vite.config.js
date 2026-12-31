import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// Dev only: the lab posts its sheets here so they can be reviewed as files.
const saveSheet = {
  name: 'save-sheet',
  configureServer(server) {
    server.middlewares.use('/__sheet', (req, res) => {
      const asked = new URL(req.url, 'http://x').searchParams
      const name = (asked.get('name') ?? 'sheet').replace(/[^a-z0-9-]/gi, '')
      const kind = ['h264', 'json', 'kit'].find((k) => k === asked.get('as')) ?? 'png'
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        mkdirSync('sheets', { recursive: true })
        writeFileSync(`sheets/${name}.${kind}`, Buffer.concat(chunks))
        res.end('ok')
      })
    })
  },
}

// The app brings all its songs. The website only has the ones in public/music.
const appSongs = (mode) => ({ name: 'app-songs', apply: 'build', writeBundle: ({ dir }) => { if (mode === 'app') cpSync('app-music', `${dir}/app-music`, { recursive: true }) } })

export default defineConfig(({ mode }) => ({
  build: { chunkSizeWarningLimit: 800, rollupOptions: { input: ['index.html', 'privacy.html', 'terms.html', '404.html'] } },
  plugins: [saveSheet, appSongs(mode)], server: { watch: { ignored: ['**/sheets/**'] } },
}))
