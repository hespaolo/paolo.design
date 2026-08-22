import 'dotenv/config'
import express from 'express'
import compression from 'compression'
import path from 'path'
import { readFileSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(compression())
const PORT = process.env.PORT ?? 3000

const FALLBACK_SENTENCE = 'Allarme regio è stato suonato oggi alle {time}, presto corri!'

function getSentences() {
  try {
    const p = path.join(__dirname, 'sentences.json')
    const raw = readFileSync(p, 'utf-8')
    const arr = JSON.parse(raw)
    if (Array.isArray(arr) && arr.every(x => typeof x === 'string')) {
      return arr
    }
  } catch {
    // ignore
  }
  return [FALLBACK_SENTENCE]
}

app.use(express.json())

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://paolo.design',
  'https://www.paolo.design',
]

function setCorsIfAllowed(req, res) {
  const origin = req.headers.origin
  const envOrigin = process.env.ALLOWED_ORIGIN
  const allowOrigin =
    (envOrigin && origin === envOrigin) || (origin && ALLOWED_ORIGINS.includes(origin))
  if (allowOrigin && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  }
}

app.options('/api/trigger-alarm', (req, res) => {
  setCorsIfAllowed(req, res)
  res.status(204).end()
})

// Telegram webhook: acknowledge /start (alarms are sent only to the channel)
app.post('/api/telegram-webhook', (req, res) => {
  res.status(200).end()
})

app.post('/api/trigger-alarm', async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = (process.env.TELEGRAM_CHAT_ID ?? '').trim()

  if (!token || !chatId) {
    return res.status(500).json({ error: 'Server configuration missing' })
  }

  const time = new Date().toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const sentences = getSentences()
  const template = sentences[Math.floor(Math.random() * sentences.length)] ?? FALLBACK_SENTENCE
  const text = template.replace('{time}', time)

  const telegramUrl = `https://api.telegram.org/bot${token}/sendMessage`
  const chatIdNum = Number(chatId)
  const response = await fetch(telegramUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: Number.isFinite(chatIdNum) ? chatIdNum : chatId,
      text,
    }),
  })
  const telegramBody = await response.text()

  if (!response.ok) {
    console.error('[trigger-alarm] Telegram API error:', response.status, chatId, telegramBody)
    return res.status(502).json({ error: 'Telegram API error' })
  }

  console.log('[trigger-alarm] Message sent to Telegram channel', chatId)
  setCorsIfAllowed(req, res)
  res.status(200).end()
})

// Serve static frontend (Vite build output)
const DIST_DIR = path.join(__dirname, '../dist')
const LONG_LIVED = /\.(woff2?|otf|ttf|webp|avif|jpe?g|png|gif|svg|mp3|mp4|wav|glb|gltf)$/i
app.use(
  express.static(DIST_DIR, {
    // Don't 301 extensionless directory paths to a trailing slash. Our canonical
    // URLs (sitemap, <link rel=canonical>) have NO trailing slash, e.g.
    // /en/match — letting them fall through to the '/*splat' handler below
    // serves the prerendered dist/en/match/index.html directly with a 200,
    // instead of redirecting /en/match -> /en/match/.
    redirect: false,
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        // Hashed filenames — safe to cache forever.
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      } else if (LONG_LIVED.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=2592000')
      } else if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache')
      }
    },
  }),
)

/* The room moved from /world to /art.

   A real 301 rather than the client-side redirect the router also does: without
   it the browser downloads the whole app before finding out the page moved, and
   a search engine reads a soft redirect instead of "this URL is now that one".
   Matches /world and /:lang/world, keeps the language. */
app.get(/^\/(?:(en|it|dk)\/)?world\/?$/, (req, res) => {
  const lang = req.params[0] ?? 'en'
  res.redirect(301, `/${lang}/art`)
})

// Clean-URL resolution: GET /en/home -> dist/en/home/index.html if prerendered.
// Falls back to the SPA shell otherwise so React Router can handle the route.
app.get('/*splat', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache')
  const cleanPath = req.path.replace(/\/+$/, '') // strip trailing slash
  if (cleanPath && !cleanPath.includes('.')) {
    const prerendered = path.join(DIST_DIR, cleanPath, 'index.html')
    if (existsSync(prerendered)) {
      return res.sendFile(prerendered)
    }
  }
  res.sendFile(path.join(DIST_DIR, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`)
})
