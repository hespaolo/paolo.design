// Generates src/design-tokens.json from the --dt-* custom properties in
// src/index.css (:root block) — index.css is the single source of truth.
//
//   node scripts/generate-design-tokens.mjs          # write the file
//   node scripts/generate-design-tokens.mjs --check  # exit 1 if out of sync
//
// Sections with no CSS counterpart (animation, spacing.component, component,
// transition.easing.spring, JSON-only gradient aliases) live in
// scripts/design-tokens.extras.json and are deep-merged on top.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CSS_PATH = join(root, 'src/index.css')
const EXTRAS_PATH = join(root, 'scripts/design-tokens.extras.json')
const OUT_PATH = join(root, 'src/design-tokens.json')

// ---------- parse --dt-* declarations out of the :root block ----------
const css = readFileSync(CSS_PATH, 'utf8')
const rootBlock = [...css.matchAll(/:root \{([\s\S]*?)\n\}/g)]
  .map(m => m[1])
  .find(block => block.includes('--dt-color-base-black'))
if (!rootBlock) throw new Error('Could not locate the :root token block in src/index.css')

const decls = []
const re = /--dt-([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g
for (let m; (m = re.exec(rootBlock)); ) {
  decls.push([m[1], m[2].replace(/\s+/g, ' ').trim()])
}
if (decls.length < 100) {
  throw new Error(`Parsed only ${decls.length} --dt-* tokens — parser or CSS structure broke`)
}

const rawValue = Object.fromEntries(decls.map(([k, v]) => [k, v]))

// Resolve values that are exactly one var(--dt-*) alias to their literal value.
function resolve(value, depth = 0) {
  const m = /^var\(--dt-([a-zA-Z0-9-]+)\)$/.exec(value)
  if (!m || depth > 5) return value
  const target = rawValue[m[1]]
  return target !== undefined ? resolve(target, depth + 1) : value
}

// Keys whose leaf values are numbers in the JSON (tests assert e.g. fontWeight.bold === 700).
const NUMERIC_PARENTS = ['fontWeight', 'lineHeight', 'opacity', 'zIndex']

function setPath(obj, segments, value) {
  let node = obj
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]
    if (typeof node[seg] === 'string' || typeof node[seg] === 'number') {
      // conflict: parent is already a leaf (e.g. container.maxWidth + maxWidth-4k)
      // → flatten the remaining segments into the parent's sibling key: maxWidth4k
      const flatKey = segments.slice(i).join('')
      setPath(node, [flatKey, ...segments.slice(segments.length)], value)
      node[flatKey] = value
      return
    }
    node[seg] = node[seg] ?? {}
    node = node[seg]
  }
  node[segments.at(-1)] = value
}

const tokens = {}
for (const [name, raw] of decls) {
  let segments = name.split('-')
  // structural remaps so the JSON keeps its established shape
  if (segments[0] === 'spacing') segments = ['spacing', 'scale', ...segments.slice(1)]
  if (segments[0] === 'gradient') segments = ['color', 'semantic', 'gradient', ...segments.slice(1)]

  let value = resolve(raw)
  const parent = segments.at(-2) ?? ''
  const leaf = segments.at(-1)
  if (
    (NUMERIC_PARENTS.includes(parent) || (parent === 'border' && leaf === 'opacity')) &&
    /^-?\d+(\.\d+)?$/.test(value)
  ) {
    value = Number(value)
  }
  setPath(tokens, segments, value)

  // responsive font sizes keep derived min/max siblings next to their clamp()
  if (leaf === 'clamp' && segments.includes('responsive')) {
    const m = /^clamp\(([^,]+),[^,]+,([^)]+)\)$/.exec(value)
    if (m) {
      setPath(tokens, [...segments.slice(0, -1), 'min'], m[1].trim())
      setPath(tokens, [...segments.slice(0, -1), 'max'], m[2].trim())
    }
  }
}

// derived: effect.backdropBlur mirrors effect.blur as blur() functions
tokens.effect.backdropBlur = Object.fromEntries(
  ['sm', 'md', 'lg', 'xl'].map(k => [k, `blur(${tokens.effect.blur[k]})`]),
)

// ---------- merge JSON-only extras ----------
function deepMerge(target, source) {
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof target[k] === 'object') {
      deepMerge(target[k], v)
    } else {
      target[k] = v
    }
  }
  return target
}
deepMerge(tokens, JSON.parse(readFileSync(EXTRAS_PATH, 'utf8')))

// stable top-level section order (matches the historical file)
const ORDER = [
  'color',
  'typography',
  'spacing',
  'layout',
  'border',
  'shadow',
  'effect',
  'transition',
  'animation',
  'component',
]
const ordered = Object.fromEntries(
  [...ORDER.filter(k => k in tokens), ...Object.keys(tokens).filter(k => !ORDER.includes(k))].map(
    k => [k, tokens[k]],
  ),
)

const json = JSON.stringify(ordered, null, 2) + '\n'

if (process.argv.includes('--check')) {
  // Line endings normalised before comparing: the checkout is CRLF (core.autocrlf)
  // and this script writes LF, so raw bytes would report a drift git does not see.
  const current = readFileSync(OUT_PATH, 'utf8')
  if (current.replace(/\r\n/g, '\n') !== json) {
    console.error(
      'design-tokens.json is out of sync with src/index.css — run: npm run tokens:generate',
    )
    process.exit(1)
  }
  console.log('design-tokens.json is in sync')
} else {
  writeFileSync(OUT_PATH, json)
  console.log(`Wrote ${OUT_PATH} (${decls.length} CSS tokens)`)
}
