import 'dotenv/config'
import express from 'express'
import compression from 'compression'
import path from 'path'
import { readFileSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(compression())

/* Three headers a site behind HTTPS should send and Cloudflare does not add on
   its own. HSTS without includeSubDomains or preload: it commits only this host,
   and can be dropped by setting max-age=0 if it ever has to be. No CSP and no
   X-Frame-Options here: the first needs an inventory of every inline script and
   third party, the second would break embedding the portfolio elsewhere. */
app.use((_req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
})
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

/* ===== Contact form =====

   The paid-traffic conversion path: /:lang/contact posts here, and only a 200
   sends the visitor to /thank-you, where the lead is counted. So a failure here
   must fail loudly to the client rather than swallow the request — a form that
   silently drops a lead is worse than no form, because the ad spend still
   happened and nobody knows the message never arrived.

   Delivery is Resend over its REST API: no new dependency for what is one POST.
*/

const CONTACT_LIMITS = { name: 120, email: 200, role: 200, message: 4000 }
const CONTACT_NEEDS = ['brand', 'website', 'both', 'other']
const CONTACT_BUDGETS = ['under', 'mid', 'over', 'unknown']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/* Two counters per IP, one hour, in memory (a Render restart clears them, which
   is the right trade for one small instance).

   They are separate because counting every request that arrives punishes the
   wrong person: a visitor who mistypes their email three times, or who retries
   because Resend was down, would burn a budget meant for bots and find
   themselves locked out of a form they never managed to send. So attempts get a
   loose ceiling that only a script reaches, and only a message that actually
   left counts against the tight one. */
const CONTACT_WINDOW_MS = 60 * 60 * 1000
const CONTACT_MAX_ATTEMPTS = 30
const CONTACT_MAX_DELIVERED = 5
const contactAttempts = new Map()
const contactDelivered = new Map()

function recentHits(store, ip) {
  const now = Date.now()
  const hits = (store.get(ip) ?? []).filter(t => now - t < CONTACT_WINDOW_MS)
  store.set(ip, hits)
  // The map would otherwise grow for the life of the process.
  if (store.size > 5000) {
    for (const [key, times] of store) {
      if (times.length === 0 || times.every(t => now - t >= CONTACT_WINDOW_MS)) store.delete(key)
    }
  }
  return hits
}

/** Counts the attempt, and says whether this one is already over a ceiling. */
function contactRateLimited(ip) {
  const attempts = recentHits(contactAttempts, ip)
  const delivered = recentHits(contactDelivered, ip)
  if (attempts.length >= CONTACT_MAX_ATTEMPTS || delivered.length >= CONTACT_MAX_DELIVERED) {
    return true
  }
  attempts.push(Date.now())
  return false
}

function recordDelivered(ip) {
  recentHits(contactDelivered, ip).push(Date.now())
}

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/* Everything below is visitor-supplied and lands in an HTML email. */
const escapeHtml = s =>
  s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

app.post('/api/contact', async (req, res) => {
  /* Render sits behind Cloudflare, which overwrites cf-connecting-ip with the
     address that actually connected. The first x-forwarded-for entry is
     whatever the client chose to send, so a bot rotating it would get a fresh
     rate-limit budget on every request. Locally there is no Cloudflare and the
     socket address is the real one. */
  const ip = String(req.headers['cf-connecting-ip'] ?? '') || req.socket.remoteAddress || 'unknown'

  const body = req.body ?? {}

  /* The honeypot is answered with a 200. A bot that is told it failed retries
     with the field left empty; one that is told it succeeded goes away. */
  if (typeof body.hp_field === 'string' && body.hp_field.trim() !== '') {
    console.log('[contact] honeypot triggered', ip)
    return res.status(200).json({ ok: true })
  }

  if (contactRateLimited(ip)) {
    console.warn('[contact] rate limited', ip)
    return res.status(429).json({ error: 'Too many requests' })
  }

  const name = clean(body.name, CONTACT_LIMITS.name)
  const email = clean(body.email, CONTACT_LIMITS.email)
  const role = clean(body.role, CONTACT_LIMITS.role)
  const message = clean(body.message, CONTACT_LIMITS.message)
  const need = CONTACT_NEEDS.includes(body.need) ? body.need : ''
  const budget = CONTACT_BUDGETS.includes(body.budget) ? body.budget : ''
  const lang = ['en', 'it', 'dk'].includes(body.lang) ? body.lang : 'en'

  /* Re-validated here, not just in the browser: the client checks are there to
     help someone filling the form, not to keep anything out. */
  if (!name || !EMAIL_RE.test(email) || !need || message.length < 10) {
    return res.status(400).json({ error: 'Invalid submission' })
  }

  const apiKey = process.env.RESEND_API_KEY
  // ||, not ??: dotenv reads `CONTACT_TO_EMAIL=` as '', and an empty recipient
  // makes Resend refuse every message.
  const to = process.env.CONTACT_TO_EMAIL || 'paolo.frassato@gmail.com'
  const from = process.env.CONTACT_FROM_EMAIL || 'paolo.design <form@paolo.design>'
  if (!apiKey) {
    console.error('[contact] RESEND_API_KEY missing — the request was lost:', email)
    return res.status(500).json({ error: 'Server configuration missing' })
  }

  const campaign =
    body.campaign && typeof body.campaign === 'object'
      ? Object.entries(body.campaign)
          .slice(0, 10)
          .map(([k, v]) => `${clean(k, 40)}: ${clean(String(v), 200)}`)
      : []

  const rows = [
    ['Nome', name],
    ['Email', email],
    ['Di cosa si occupa', role || '(non indicato)'],
    ['Cosa serve', need],
    ['Budget', budget || '(non indicato)'],
    ['Lingua', lang],
    ['Pagina', clean(body.page, 300) || '(sconosciuta)'],
    ...campaign.map(line => ['Campagna', line]),
  ]

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#121212">
      <h2 style="margin:0 0 16px">Nuova richiesta dal sito</h2>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px">
        ${rows
          .map(
            ([key, value]) =>
              `<tr><td style="padding:4px 16px 4px 0;color:#4a4a4a;vertical-align:top">${escapeHtml(key)}</td><td style="padding:4px 0"><strong>${escapeHtml(String(value))}</strong></td></tr>`,
          )
          .join('')}
      </table>
      <div style="padding:16px;background:#f5f5f3;border-radius:8px;white-space:pre-wrap">${escapeHtml(message)}</div>
    </div>`

  const text = [...rows.map(([key, value]) => `${key}: ${value}`), '', message].join('\n')

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        // A reply goes straight back to the visitor, no copy-paste.
        reply_to: email,
        subject: `Richiesta dal sito: ${name} (${need})`,
        html,
        text,
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      console.error('[contact] Resend error:', response.status, detail, '| lost lead:', email)
      return res.status(502).json({ error: 'Delivery failed' })
    }

    recordDelivered(ip)
    console.log('[contact] lead delivered:', email, need, budget || '-')
    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error('[contact] Resend unreachable:', error.message, '| lost lead:', email)
    return res.status(502).json({ error: 'Delivery failed' })
  }
})

// Serve static frontend (Vite build output)
const DIST_DIR = path.join(__dirname, '../dist')

/* Language-less URLs, resolved on the server.

   `/`, `/en` and `/contact` used to answer with the SPA shell (or a 404 for
   `/en`) and let the router redirect once the bundle had loaded: a crawler saw
   a 200 with no content, or a soft redirect. Now:
   - `/:lang` and `/:lang/` are a 301 to `/:lang/home`, which is what they mean;
   - `/` and `/services`-style paths are a 302 to the same path under the
     language Accept-Language asks for (en, it, da → dk), English otherwise.
     302 and not 301 because the target depends on the visitor; `Vary` and
     `no-cache` so neither the browser nor Cloudflare pins one language's
     answer for everyone.
   Only paths that exist as prerendered pages are redirected; anything else
   still falls through to the shell and its 404 route.
   Registered before express.static, which would otherwise answer `/` with
   dist/index.html (its directory index) before any route runs. */
const LANGS = ['en', 'it', 'dk']
const LANG_FOR_ACCEPT = { en: 'en', it: 'it', da: 'dk' }

function preferredLang(acceptLanguage = '') {
  const ranked = String(acceptLanguage)
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.find(p => p.trim().startsWith('q='))
      return { tag: tag.toLowerCase().split('-')[0], q: q ? Number(q.split('=')[1]) : 1, index }
    })
    .filter(entry => entry.tag && !Number.isNaN(entry.q) && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
  for (const { tag } of ranked) {
    if (LANG_FOR_ACCEPT[tag]) return LANG_FOR_ACCEPT[tag]
  }
  return 'en'
}

function redirectNoCache(res, status, location) {
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Vary', 'Accept-Language')
  res.redirect(status, location)
}

app.get('/', (req, res) => {
  redirectNoCache(res, 302, `/${preferredLang(req.headers['accept-language'])}/home`)
})

app.get(/^\/(en|it|dk)\/?$/, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache')
  res.redirect(301, `/${req.params[0]}/home`)
})

app.get('/*splat', (req, res, next) => {
  const cleanPath = req.path.replace(/\/+$/, '')
  const first = cleanPath.split('/')[1]
  if (!first || LANGS.includes(first) || cleanPath.includes('.')) return next()
  if (!existsSync(path.join(DIST_DIR, 'en', cleanPath, 'index.html'))) return next()
  redirectNoCache(res, 302, `/${preferredLang(req.headers['accept-language'])}${cleanPath}`)
})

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
