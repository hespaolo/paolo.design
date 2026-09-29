import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

// Every font size on the site comes from the golden ratio scale in index.css
// (base 16px, steps of sqrt(phi)): a static step, or a fluid token whose two ends
// are both steps. Before the scale there were 82 hand-written sizes; this keeps
// them from growing back one clamp() at a time.

const SRC = join(__dirname, '..')
const PHI = (1 + Math.sqrt(5)) / 2
const STEPS = Array.from({ length: 12 }, (_, i) => Math.round(16 * Math.sqrt(PHI) ** (i - 2)))

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory()
      ? cssFiles(join(dir, e.name))
      : e.name.endsWith('.css')
        ? [join(dir, e.name)]
        : [],
  )
}

const index = readFileSync(join(SRC, 'index.css'), 'utf8')
const tokens = Object.fromEntries(
  [...index.matchAll(/(--dt-typography-fontSize-[\w-]+):\s*([^;]+);/g)].map(m => [
    m[1],
    m[2].replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(),
  ]),
)

describe('type scale', () => {
  it('has static steps that are the golden ratio scale', () => {
    const statics = Object.values(tokens)
      .filter(v => /^\d+px$/.test(v))
      .map(v => parseInt(v, 10))
    expect(statics.sort((a, b) => a - b)).toEqual(STEPS)
  })

  it('has fluid tokens that start and end on a step', () => {
    for (const [name, value] of Object.entries(tokens)) {
      if (!value.startsWith('clamp(')) continue
      const min = parseInt(value.match(/^clamp\((\d+)px/)![1], 10)
      const max = parseInt(value.match(/(\d+)px\)$/)![1], 10)
      expect(STEPS, `${name} min`).toContain(min)
      expect(STEPS, `${name} max`).toContain(max)
    }
  })

  it('is the only source of font sizes in the stylesheets', () => {
    const offenders: string[] = []
    for (const file of cssFiles(SRC)) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const m = line.match(/^\s*font-size:\s*([^;]+);/)
          if (!m) return
          const value = m[1].replace(/\s*!important$/, '')
          // tokens, the two component-level indirections, and sizes relative to the parent
          if (/^var\(--(dt-typography-fontSize-|pp-fs-|btn-font-size)/.test(value)) return
          if (/^[\d.]+em$|^min\(1em,/.test(value) || value === 'inherit') return
          offenders.push(`${relative(SRC, file)}:${i + 1}  ${value}`)
        })
    }
    expect(offenders).toEqual([])
  })
})
