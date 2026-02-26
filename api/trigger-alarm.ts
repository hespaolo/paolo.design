import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readFileSync } from 'fs'
import path from 'path'

const FALLBACK_SENTENCE =
  'Allarme regio è stato suonato oggi alle {time}, presto corri!'

function getSentences(): string[] {
  try {
    const p = path.join(process.cwd(), 'server', 'sentences.json')
    const raw = readFileSync(p, 'utf-8')
    const arr = JSON.parse(raw) as unknown
    if (Array.isArray(arr) && arr.every((x) => typeof x === 'string')) {
      return arr as string[]
    }
  } catch {
    // ignore
  }
  return [FALLBACK_SENTENCE]
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }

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
  const template =
    sentences[Math.floor(Math.random() * sentences.length)] ?? FALLBACK_SENTENCE
  const text = template.replace('{time}', time)

  const telegramUrl = `https://api.telegram.org/bot${token}/sendMessage`
  const response = await fetch(telegramUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  })
  if (!response.ok) {
    const err = await response.text()
    console.error('[trigger-alarm] Telegram API error:', chatId, response.status, err)
    return res.status(502).json({ error: 'Telegram API error' })
  }

  const origin = req.headers.origin
  const allowedOrigin = process.env.ALLOWED_ORIGIN
  if (allowedOrigin && origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }

  return res.status(200).end()
}
