const path = require('node:path')
const fs = require('node:fs')
const express = require('express')
const game = require('./api/game')

const app = express()
const port = Number(process.env.PORT) || 3000
const host = '0.0.0.0'
const distDir = path.join(__dirname, 'dist')

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  require('./build')
}

app.disable('x-powered-by')
app.use(express.json({ limit: '64kb' }))
app.post('/api/game', (req, res, next) => {
  Promise.resolve(game(req, res)).catch(next)
})
app.use(express.static(distDir))
app.use((req, res) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(path.join(distDir, 'index.html'))
  }
  return res.status(404).end()
})

app.listen(port, host, () => {
  console.log(`Anime Krillion listening on http://${host}:${port}`)
})
