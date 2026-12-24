import { writeFileSync, mkdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Dev only: the lab posts its sheets here so they can be reviewed as files.
const saveSheet = {
  name: 'save-sheet',
  configureServer(server) {
    server.middlewares.use('/__sheet', (req, res) => {
      const name = (new URL(req.url, 'http://x').searchParams.get('name') ?? 'sheet').replace(/[^a-z0-9-]/gi, '')
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        mkdirSync('sheets', { recursive: true })
        writeFileSync(`sheets/${name}.png`, Buffer.concat(chunks))
        res.end('ok')
      })
    })
  },
}

export default defineConfig({
  build: { chunkSizeWarningLimit: 800, rollupOptions: { input: ['index.html', 'privacy.html', 'terms.html'] } },
  plugins: [saveSheet], server: { watch: { ignored: ['**/sheets/**'] } },
})
