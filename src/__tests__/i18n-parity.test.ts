import { describe, it, expect } from 'vitest'
import en from '../i18n/en.json'
import it_ from '../i18n/it.json'
import dk from '../i18n/dk.json'

// buildSwipeItem.ts reads i18n arrays (technologies.N, achievements.N, hobbies.N,
// steps.N.title/.content) by probing incremental indices and stops at the first
// missing key. These tests guard the two invariants that make that safe:
// identical key sets across languages, and contiguous 0-based indices.

const catalogs: Record<string, Record<string, string>> = {
  en: en as Record<string, string>,
  it: it_ as Record<string, string>,
  dk: dk as Record<string, string>
}

const LANGS = Object.keys(catalogs)

describe('i18n catalogs', () => {
  it('have identical key sets across en/it/dk', () => {
    const enKeys = new Set(Object.keys(catalogs.en))
    for (const lang of ['it', 'dk']) {
      const langKeys = new Set(Object.keys(catalogs[lang]))
      const missing = [...enKeys].filter((k) => !langKeys.has(k))
      const extra = [...langKeys].filter((k) => !enKeys.has(k))
      expect(missing, `keys present in en but missing in ${lang}`).toEqual([])
      expect(extra, `keys present in ${lang} but missing in en`).toEqual([])
    }
  })

  it('have contiguous 0-based indices for every project array', () => {
    const arrayKey =
      /^match\.items\.(\d+)\.projectDetails\.(technologies|achievements|hobbies)\.(\d+)$/
    const stepKey = /^match\.items\.(\d+)\.projectDetails\.steps\.(\d+)\.title$/

    for (const lang of LANGS) {
      const groups = new Map<string, number[]>()
      for (const key of Object.keys(catalogs[lang])) {
        const m = key.match(arrayKey) ?? key.match(stepKey)
        if (!m) continue
        const groupId = key.match(stepKey)
          ? `${m[1]}.steps`
          : `${m[1]}.${m[2]}`
        const index = Number(key.match(stepKey) ? m[2] : m[3])
        const list = groups.get(groupId) ?? []
        list.push(index)
        groups.set(groupId, list)
      }
      for (const [groupId, indices] of groups) {
        const sorted = [...indices].sort((a, b) => a - b)
        const expected = Array.from({ length: sorted.length }, (_, i) => i)
        expect(
          sorted,
          `${lang}: match.items.${groupId} indices are not contiguous from 0`
        ).toEqual(expected)
      }
    }
  })

  it('have a matching content for every step title and vice versa', () => {
    const stepPart = /^(match\.items\.\d+\.projectDetails\.steps\.\d+)\.(title|content)$/
    for (const lang of LANGS) {
      const keys = new Set(Object.keys(catalogs[lang]))
      for (const key of keys) {
        const m = key.match(stepPart)
        if (!m) continue
        const twin = `${m[1]}.${m[2] === 'title' ? 'content' : 'title'}`
        expect(keys.has(twin), `${lang}: ${key} has no twin ${twin}`).toBe(true)
      }
    }
  })
})
