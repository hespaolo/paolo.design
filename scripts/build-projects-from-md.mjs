// Regenerates src/data/matchItems.json, src/data/imageSizes.json and the match.items.* i18n keys in
// src/i18n/{en,it,dk}.json from the markdown files in content/projects/.
// The markdown files are the SOURCE OF TRUTH for all project data: never edit
// the generated targets by hand.
// Usage: npm run projects:build  (add --check to verify without writing)

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  LANGS,
  META_FIELDS,
  OPTIONAL_META_FIELDS,
  CONTEXTS,
  HOME_SECTIONS,
  MAX_LIST_ITEMS,
  MAX_STEPS,
  META_DESCRIPTION_RANGE,
  parseProject,
  localeToI18nPairs,
} from './lib/projects-md.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const contentDir = join(root, 'content', 'projects')
const checkOnly = process.argv.includes('--check')

const errors = []
const warnings = []

// ---------------------------------------------------------------------------
// 1. Parse all project files
// ---------------------------------------------------------------------------

const files = readdirSync(contentDir)
  .filter(name => name.endsWith('.md') && !name.startsWith('_'))
  .sort()

const projects = []
for (const name of files) {
  try {
    projects.push({
      file: name,
      ...parseProject(readFileSync(join(contentDir, name), 'utf8'), name),
    })
  } catch (error) {
    errors.push(error.message)
  }
}

// ---------------------------------------------------------------------------
// 2. Validate
// ---------------------------------------------------------------------------

const seenIds = new Set()
for (const { file, meta, locales } of projects) {
  for (const field of META_FIELDS) {
    if (!(field in meta)) errors.push(`${file}: missing frontmatter field "${field}"`)
  }
  if (typeof meta.id !== 'number') errors.push(`${file}: "id" must be a number`)
  if (seenIds.has(meta.id)) errors.push(`${file}: duplicate id ${meta.id}`)
  seenIds.add(meta.id)
  if (!CONTEXTS.includes(meta.context))
    errors.push(`${file}: invalid context "${meta.context}" (allowed: ${CONTEXTS.join(', ')})`)
  if (!HOME_SECTIONS.includes(meta.homeSection))
    errors.push(
      `${file}: invalid homeSection "${meta.homeSection}" (allowed: websites, other, null)`,
    )
  if (!Array.isArray(meta.imageUrls) || meta.imageUrls.length === 0)
    errors.push(`${file}: imageUrls must be a non-empty list`)

  if (meta.matchImageUrls !== undefined) {
    if (!Array.isArray(meta.matchImageUrls) || meta.matchImageUrls.length === 0)
      errors.push(`${file}: matchImageUrls must be a non-empty list`)
    for (const url of meta.matchImageUrls ?? []) {
      const path = join(root, 'public', url)
      if (!existsSync(path)) {
        errors.push(`${file}: match image not found in public/: ${url}`)
        continue
      }
      // The Match card is fixed at 2:3: anything else gets cropped there.
      const { width, height } = await sharp(path).metadata()
      if (Math.abs(width / height - 2 / 3) > 0.01)
        errors.push(`${file}: match image is ${width}x${height}, not 2:3: ${url}`)
    }
  } else if (meta.showInMatch) {
    warnings.push(`${file}: in the Match without matchImageUrls, its cover gets cropped to 2:3`)
  }

  for (const url of meta.imageUrls ?? []) {
    if (!existsSync(join(root, 'public', url))) {
      warnings.push(`${file}: image not found in public/: ${url}`)
    }
  }

  for (const lang of LANGS) {
    if (!locales[lang]) errors.push(`${file}: missing language section "# ${lang.toUpperCase()}"`)
  }

  // Structural parity across languages: the i18n files must end up with
  // identical key sets, so every locale needs the same fields, list lengths,
  // step counts and per-step link presence.
  const reference = structureOf(locales[LANGS[0]] ?? {})
  for (const lang of LANGS.slice(1)) {
    const structure = structureOf(locales[lang] ?? {})
    if (structure !== reference) {
      errors.push(
        `${file}: language sections are not structurally identical (en: ${reference}) vs (${lang}: ${structure})`,
      )
    }
  }

  for (const lang of LANGS) {
    const locale = locales[lang] ?? {}
    for (const field of ['technologies', 'achievements', 'hobbies']) {
      if ((locale[field]?.length ?? 0) > MAX_LIST_ITEMS)
        errors.push(
          `${file} [${lang}]: more than ${MAX_LIST_ITEMS} ${field} (the app ignores the rest)`,
        )
    }
    if ((locale.steps?.length ?? 0) > MAX_STEPS)
      errors.push(`${file} [${lang}]: more than ${MAX_STEPS} steps (the app ignores the rest)`)
    if (!locale.title)
      errors.push(
        `${file} [${lang}]: missing Title (every project needs one, ProjectPage can render any id)`,
      )
    // The search-result snippet. Without one the page falls back to the subtitle,
    // a card hook of 30 to 60 characters that Google replaces with whatever it
    // finds on the page.
    const [min, max] = META_DESCRIPTION_RANGE
    const metaLength = locale.metaDescription?.length ?? 0
    if (meta.showInHome && !locale.metaDescription)
      warnings.push(`${file} [${lang}]: no "## Meta description" (falls back to the subtitle)`)
    else if (locale.metaDescription && (metaLength < min || metaLength > max))
      warnings.push(
        `${file} [${lang}]: Meta description is ${metaLength} characters (aim for ${min} to ${max})`,
      )
  }
}

function structureOf(locale) {
  return JSON.stringify({
    fields: ['title', 'subtitle', 'metaDescription', 'description', 'role', 'duration'].filter(
      field => locale[field] !== undefined,
    ),
    lists: Object.fromEntries(
      ['technologies', 'achievements', 'hobbies'].map(field => [field, locale[field]?.length ?? 0]),
    ),
    steps: (locale.steps ?? []).map(step => ({
      link: step.link !== undefined,
      linkLabel: step.linkLabel !== undefined,
    })),
  })
}

for (const warning of warnings) console.warn(`WARN  ${warning}`)
if (errors.length) {
  for (const error of errors) console.error(`ERROR ${error}`)
  process.exit(1)
}

projects.sort((a, b) => a.meta.id - b.meta.id)

// ---------------------------------------------------------------------------
// 3. Generate matchItems.json
// ---------------------------------------------------------------------------

const matchItems = projects.map(({ meta }) =>
  Object.fromEntries(
    [...META_FIELDS, ...OPTIONAL_META_FIELDS.filter(field => meta[field] !== undefined)].map(
      field => [field, meta[field]],
    ),
  ),
)
const matchItemsPath = join(root, 'src', 'data', 'matchItems.json')
const matchItemsOut = JSON.stringify(matchItems, null, 2) + '\n'

// ---------------------------------------------------------------------------
// 4. Regenerate the match.items.* block in each i18n file (other keys and
//    their order are preserved; the block is re-inserted where it was)
// ---------------------------------------------------------------------------

let changed = false

// The repo is checked out with core.autocrlf=true, so anything prettier or an editor
// rewrites comes back CRLF while this script writes LF. Comparing raw bytes made
// --check call the targets stale after every commit hook, over a difference git itself
// normalises away: a guard that is always red guards nothing. Same reason as the
// identical normalisation in scripts/build-sitemap.mjs.
const sameText = (a, b) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n')

function writeTarget(path, output, label) {
  const current = existsSync(path) ? readFileSync(path, 'utf8') : ''
  if (sameText(current, output)) return
  changed = true
  if (checkOnly) {
    console.error(
      `STALE ${label} is out of date with content/projects/ (run: npm run projects:build)`,
    )
  } else {
    writeFileSync(path, output, 'utf8')
    console.log(`wrote ${label}`)
  }
}

writeTarget(matchItemsPath, matchItemsOut, 'src/data/matchItems.json')

// ---------------------------------------------------------------------------
// 3b. Generate imageSizes.json: [width, height] of every project image, so a
//     case study can give each frame the picture's own ratio before it loads
//     (no crop to a fixed ratio, no layout shift when it arrives).
// ---------------------------------------------------------------------------

const imageSizes = {}
for (const { meta } of projects) {
  for (const url of meta.imageUrls) {
    const file = join(root, 'public', url)
    if (!existsSync(file) || url in imageSizes) continue
    const { width, height } = await sharp(file).metadata()
    imageSizes[url] = [width, height]
  }
}
writeTarget(
  join(root, 'src', 'data', 'imageSizes.json'),
  // Written the way prettier prints it (the commit hook formats JSON), so the
  // --check comparison does not flag its own output as stale.
  '{\n' +
    Object.entries(imageSizes)
      .map(([url, [w, h]]) => `  ${JSON.stringify(url)}: [${w}, ${h}]`)
      .join(',\n') +
    '\n}\n',
  'src/data/imageSizes.json',
)

for (const lang of LANGS) {
  const path = join(root, 'src', 'i18n', `${lang}.json`)
  const dict = JSON.parse(readFileSync(path, 'utf8'))

  const generated = projects.flatMap(({ meta, locales }) =>
    localeToI18nPairs(meta.id, locales[lang]),
  )

  const output = {}
  let inserted = false
  for (const [key, value] of Object.entries(dict)) {
    if (key.startsWith('match.items.')) {
      if (!inserted) {
        for (const [genKey, genValue] of generated) output[genKey] = genValue
        inserted = true
      }
      continue
    }
    output[key] = value
  }
  if (!inserted) for (const [genKey, genValue] of generated) output[genKey] = genValue

  writeTarget(path, JSON.stringify(output, null, 2) + '\n', `src/i18n/${lang}.json`)
}

if (checkOnly && changed) process.exit(1)
console.log(
  changed || checkOnly
    ? `Done: ${projects.length} projects processed.`
    : `Done: ${projects.length} projects processed, all targets already up to date.`,
)
