// One-off bootstrap / resync: generates content/projects/*.md from the current
// src/data/matchItems.json + match.items.* i18n keys. The markdown files are the
// source of truth afterwards — normally you never need to run this again.
// Usage: node scripts/export-projects-to-md.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LANGS, serializeProject } from './lib/projects-md.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'content', 'projects')

const matchItems = JSON.parse(readFileSync(join(root, 'src', 'data', 'matchItems.json'), 'utf8'))
const dicts = Object.fromEntries(
  LANGS.map(lang => [
    lang,
    JSON.parse(readFileSync(join(root, 'src', 'i18n', `${lang}.json`), 'utf8')),
  ]),
)

const SCAN_LIMIT = 50

function extractLocale(dict, id) {
  const base = `match.items.${id}`
  const locale = {}
  for (const [field, key] of [
    ['title', `${base}.title`],
    ['subtitle', `${base}.subtitle`],
    ['description', `${base}.projectDetails.description`],
    ['role', `${base}.projectDetails.role`],
    ['duration', `${base}.projectDetails.duration`],
  ]) {
    if (dict[key] !== undefined) locale[field] = dict[key]
  }
  for (const field of ['technologies', 'achievements', 'hobbies']) {
    const items = []
    for (let i = 0; i < SCAN_LIMIT; i++) {
      const value = dict[`${base}.projectDetails.${field}.${i}`]
      if (value === undefined) break
      items.push(value)
    }
    if (items.length) locale[field] = items
  }
  const steps = []
  for (let i = 0; i < SCAN_LIMIT; i++) {
    const title = dict[`${base}.projectDetails.steps.${i}.title`]
    if (title === undefined) break
    const step = { title, content: dict[`${base}.projectDetails.steps.${i}.content`] ?? '' }
    const link = dict[`${base}.projectDetails.steps.${i}.link`]
    const linkLabel = dict[`${base}.projectDetails.steps.${i}.linkLabel`]
    if (link !== undefined) step.link = link
    if (linkLabel !== undefined) step.linkLabel = linkLabel
    steps.push(step)
  }
  if (steps.length) locale.steps = steps
  return locale
}

function slugFor(item) {
  for (const url of item.imageUrls) {
    const match = url.match(/^\/matchprojects\/\d*-?([^/]+)\//)
    if (match) {
      const slug = match[1]
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
      if (slug) return slug
    }
  }
  return `project-${item.id}`
}

mkdirSync(outDir, { recursive: true })

for (const item of matchItems) {
  const project = {
    meta: item,
    locales: Object.fromEntries(LANGS.map(lang => [lang, extractLocale(dicts[lang], item.id)])),
  }
  const filename = `${String(item.id).padStart(2, '0')}-${slugFor(item)}.md`
  writeFileSync(join(outDir, filename), serializeProject(project), 'utf8')
  console.log(`wrote content/projects/${filename}`)
}

console.log(`\nExported ${matchItems.length} projects.`)
