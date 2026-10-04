// Shared logic for the markdown-based project pipeline.
// Source of truth: content/projects/*.md (one file per project).
// Generated targets: src/data/matchItems.json + match.items.* keys in src/i18n/{en,it,dk}.json.

export const LANGS = ['en', 'it', 'dk']

export const META_FIELDS = [
  'id',
  'year',
  'showInMatch',
  'showInHome',
  'homeSection',
  'category',
  'company',
  'companyLink',
  'context',
  'client',
  'teamSize',
  'imageUrls',
]

// Frontmatter fields a project may leave out. Written to matchItems.json only
// when present, so the generated file does not grow a null on every project.
//   coverPosition  CSS object-position for the cover on the home cards. The
//                  default there is "center top", right for screenshots; a
//                  cover that is a centred logo needs "center".
//   matchImageUrls the slides of the Match card: portrait 2:3 images (1200x1800)
//                  made for it, cover first. The card is fixed at 2:3, so they
//                  fill it with nothing cut and nothing added at the sides.
//                  Without it the card falls back to imageUrls.
export const OPTIONAL_META_FIELDS = ['coverPosition', 'matchImageUrls']

export const CONTEXTS = ['client', 'internship', 'academic', 'personal', 'hackathon']
export const HOME_SECTIONS = ['websites', 'other', null]

// Runtime caps in buildSwipeItem.ts: entries beyond these are silently dropped by the app.
export const MAX_LIST_ITEMS = 10
export const MAX_STEPS = 12

const TEXT_FIELDS = ['title', 'subtitle', 'metaDescription', 'description', 'role', 'duration']
const LIST_FIELDS = ['technologies', 'achievements', 'hobbies']

// Search-result snippet for the case study page (the <meta name="description">).
// Optional; without it the page falls back to the subtitle.
export const META_DESCRIPTION_RANGE = [110, 160]

const FIELD_HEADINGS = {
  Title: 'title',
  Subtitle: 'subtitle',
  'Meta description': 'metaDescription',
  Description: 'description',
  Role: 'role',
  Duration: 'duration',
  Technologies: 'technologies',
  Achievements: 'achievements',
  Hobbies: 'hobbies',
  Steps: 'steps',
}

const HEADING_FOR_FIELD = Object.fromEntries(
  Object.entries(FIELD_HEADINGS).map(([heading, field]) => [field, heading]),
)

// ---------------------------------------------------------------------------
// Frontmatter (strict subset: scalars + string lists; strings always quoted)
// ---------------------------------------------------------------------------

function serializeScalar(value) {
  if (value === null) return 'null'
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function parseScalar(raw) {
  const value = raw.trim()
  if (value === 'null') return null
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value)
  if (value.startsWith('"')) return JSON.parse(value)
  return value
}

export function serializeFrontmatter(meta) {
  const lines = ['---']
  for (const field of META_FIELDS) {
    const value = meta[field]
    if (field === 'imageUrls') {
      lines.push('imageUrls:')
      for (const url of value) lines.push(`  - ${JSON.stringify(url)}`)
    } else {
      lines.push(`${field}: ${serializeScalar(value)}`)
    }
  }
  for (const field of OPTIONAL_META_FIELDS) {
    const value = meta[field]
    if (value === undefined) continue
    if (Array.isArray(value)) {
      lines.push(`${field}:`)
      for (const url of value) lines.push(`  - ${JSON.stringify(url)}`)
    } else {
      lines.push(`${field}: ${serializeScalar(value)}`)
    }
  }
  lines.push('---')
  return lines.join('\n')
}

export function parseFrontmatter(block, file) {
  const meta = {}
  let currentList = null
  for (const rawLine of block.split('\n')) {
    const line = rawLine.replace(/\s+$/, '')
    if (!line.trim()) continue
    const listMatch = line.match(/^ {2}- (.*)$/)
    if (listMatch) {
      if (!currentList) throw new Error(`${file}: list item outside of a list: "${line}"`)
      meta[currentList].push(parseScalar(listMatch[1]))
      continue
    }
    const kvMatch = line.match(/^([A-Za-z][A-Za-z0-9]*):(.*)$/)
    if (!kvMatch) throw new Error(`${file}: unparsable frontmatter line: "${line}"`)
    const [, key, rest] = kvMatch
    if (rest.trim() === '') {
      meta[key] = []
      currentList = key
    } else {
      meta[key] = parseScalar(rest)
      currentList = null
    }
  }
  return meta
}

// ---------------------------------------------------------------------------
// Markdown body: one "# EN|IT|DK" section per language, "## Field" blocks,
// steps as "### Step title" blocks with an optional trailing
// "Link: [label](url)" line.
// ---------------------------------------------------------------------------

export function serializeLocale(lang, locale) {
  const parts = [`# ${lang.toUpperCase()}`]
  for (const field of TEXT_FIELDS) {
    if (locale[field] !== undefined) {
      parts.push(`## ${HEADING_FOR_FIELD[field]}`, locale[field])
    }
  }
  for (const field of LIST_FIELDS) {
    if (locale[field]?.length) {
      parts.push(
        `## ${HEADING_FOR_FIELD[field]}`,
        locale[field].map(item => `- ${item}`).join('\n'),
      )
    }
  }
  if (locale.steps?.length) {
    parts.push('## Steps')
    for (const step of locale.steps) {
      let block = `### ${step.title}\n\n${step.content}`
      if (step.link) {
        block += `\n\nLink: [${step.linkLabel ?? step.link}](${step.link})`
      }
      parts.push(block)
    }
  }
  return parts.join('\n\n')
}

export function serializeProject(project) {
  const body = LANGS.map(lang => serializeLocale(lang, project.locales[lang] ?? {})).join('\n\n')
  return `${serializeFrontmatter(project.meta)}\n\n${body}\n`
}

/** Join a block of markdown into one string: soft-wrapped lines become spaces,
 *  blank lines stay as paragraph breaks. */
function joinText(lines) {
  const paragraphs = []
  let current = []
  for (const line of lines) {
    if (line.trim() === '') {
      if (current.length) paragraphs.push(current.join(' '))
      current = []
    } else {
      current.push(line.trim())
    }
  }
  if (current.length) paragraphs.push(current.join(' '))
  return paragraphs.join('\n\n')
}

function parseSteps(lines, file) {
  const steps = []
  let current = null
  for (const line of lines) {
    const titleMatch = line.match(/^### (.*)$/)
    if (titleMatch) {
      if (current) steps.push(finishStep(current))
      current = { title: titleMatch[1].trim(), lines: [] }
    } else if (current) {
      current.lines.push(line)
    } else if (line.trim() !== '') {
      throw new Error(`${file}: content before first "### step" in Steps section: "${line}"`)
    }
  }
  if (current) steps.push(finishStep(current))
  return steps
}

function finishStep({ title, lines }) {
  const step = { title }
  const kept = [...lines]
  for (let i = kept.length - 1; i >= 0; i--) {
    const line = kept[i].trim()
    if (line === '') continue
    const linkMatch = line.match(/^Link:\s*\[(.*)\]\((.*)\)$/)
    if (linkMatch) {
      step.linkLabel = linkMatch[1]
      step.link = linkMatch[2]
      kept.splice(i, 1)
    }
    break
  }
  step.content = joinText(kept)
  return step
}

export function parseProject(source, file) {
  const text = source.replace(/\r\n/g, '\n')
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!fmMatch) throw new Error(`${file}: missing frontmatter block`)
  const meta = parseFrontmatter(fmMatch[1], file)
  const body = text.slice(fmMatch[0].length)

  const locales = {}
  let currentLang = null
  let currentField = null
  let buffers = null

  const flushField = () => {
    if (!currentLang || !currentField) return
    const locale = locales[currentLang]
    if (currentField === 'steps') {
      locale.steps = parseSteps(buffers, file)
    } else if (LIST_FIELDS.includes(currentField)) {
      locale[currentField] = buffers
        .filter(line => line.trim().startsWith('- '))
        .map(line => line.trim().slice(2).trim())
    } else {
      const value = joinText(buffers)
      if (value !== '') locale[currentField] = value
    }
    currentField = null
    buffers = null
  }

  for (const line of body.split('\n')) {
    const langMatch = line.match(/^# (\w+)\s*$/)
    if (langMatch) {
      flushField()
      currentLang = langMatch[1].toLowerCase()
      if (!LANGS.includes(currentLang)) {
        throw new Error(`${file}: unknown language section "# ${langMatch[1]}"`)
      }
      locales[currentLang] = {}
      continue
    }
    const fieldMatch = line.match(/^## (\w+(?: \w+)*)\s*$/)
    if (fieldMatch) {
      flushField()
      if (!currentLang) throw new Error(`${file}: "## ${fieldMatch[1]}" outside a language section`)
      currentField = FIELD_HEADINGS[fieldMatch[1]]
      if (!currentField) {
        throw new Error(
          `${file}: unknown field heading "## ${fieldMatch[1]}" (allowed: ${Object.keys(FIELD_HEADINGS).join(', ')})`,
        )
      }
      buffers = []
      continue
    }
    if (currentField) {
      buffers.push(line)
    } else if (line.trim() !== '' && currentLang) {
      throw new Error(`${file}: content outside a "## Field" section: "${line}"`)
    } else if (line.trim() !== '') {
      throw new Error(`${file}: content before the first language section: "${line}"`)
    }
  }
  flushField()

  return { meta, locales }
}

// ---------------------------------------------------------------------------
// i18n key mapping
// ---------------------------------------------------------------------------

/** Flatten one locale of one project into ordered [key, value] i18n pairs. */
export function localeToI18nPairs(id, locale) {
  const base = `match.items.${id}`
  const pairs = []
  if (locale.title !== undefined) pairs.push([`${base}.title`, locale.title])
  if (locale.subtitle !== undefined) pairs.push([`${base}.subtitle`, locale.subtitle])
  if (locale.metaDescription !== undefined)
    pairs.push([`${base}.metaDescription`, locale.metaDescription])
  if (locale.description !== undefined)
    pairs.push([`${base}.projectDetails.description`, locale.description])
  if (locale.role !== undefined) pairs.push([`${base}.projectDetails.role`, locale.role])
  if (locale.duration !== undefined)
    pairs.push([`${base}.projectDetails.duration`, locale.duration])
  ;(locale.steps ?? []).forEach((step, i) => {
    pairs.push([`${base}.projectDetails.steps.${i}.title`, step.title])
    pairs.push([`${base}.projectDetails.steps.${i}.content`, step.content])
    if (step.link !== undefined) pairs.push([`${base}.projectDetails.steps.${i}.link`, step.link])
    if (step.linkLabel !== undefined)
      pairs.push([`${base}.projectDetails.steps.${i}.linkLabel`, step.linkLabel])
  })
  for (const field of LIST_FIELDS) {
    ;(locale[field] ?? []).forEach((item, i) => {
      pairs.push([`${base}.projectDetails.${field}.${i}`, item])
    })
  }
  return pairs
}
