// Pixel-diff two vrt screenshot directories.
// Usage: node scripts/vrt-diff.mjs <baselineDir> <currentDir> [threshold%]
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const [, , baseDir, curDir, thresholdPct = '0.1'] = process.argv
const outDir = `${curDir}-diff`
mkdirSync(outDir, { recursive: true })

const results = []
for (const file of readdirSync(baseDir)
  .filter(f => f.endsWith('.png'))
  .sort()) {
  let a, b
  try {
    a = PNG.sync.read(readFileSync(`${baseDir}/${file}`))
    b = PNG.sync.read(readFileSync(`${curDir}/${file}`))
  } catch {
    results.push([file, 'MISSING'])
    continue
  }
  if (a.width !== b.width || a.height !== b.height) {
    results.push([file, `SIZE ${a.width}x${a.height} vs ${b.width}x${b.height}`])
    continue
  }
  const diff = new PNG({ width: a.width, height: a.height })
  const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 })
  const pct = (n / (a.width * a.height)) * 100
  if (pct > Number(thresholdPct)) {
    writeFileSync(`${outDir}/${file}`, PNG.sync.write(diff))
    results.push([file, `${pct.toFixed(2)}% (${n}px)`])
  }
}

if (results.length === 0) {
  console.log('All screenshots match baseline.')
} else {
  console.log(`${results.length} screenshots differ:`)
  for (const [f, r] of results) console.log(`  ${f}: ${r}`)
  console.log(`Diff images -> ${outDir}`)
}
