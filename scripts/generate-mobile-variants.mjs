import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

// Generates two narrow siblings of every .webp under the target dirs:
// `<name>-mobile.webp` (600px) and `<name>-md.webp` (1200px). Paired with the
// srcset in utils/imageVariants.ts.
//
// Why two. A phone slot is small in CSS pixels but a modern screen is 3x, so a
// gallery image 340px wide asks the browser for 1020px: with 600 as the only
// small candidate it was never picked and every phone downloaded the full file.
// 1200 covers the widest phone slot at 3x, 600 still wins for the half-width
// tiles, which ask for about 530.
//
// Idempotent: skips variants as sources and skips outputs already on disk
// (delete them first if you want to regenerate).

const ROOT_DIR = process.cwd()
const TARGET_DIRS = [
  path.join(ROOT_DIR, 'public', 'matchprojects'),
  // The three about-page portraits behind the home triptych: 249KB and 68KB
  // served whole to a 390px phone before they were added here.
  path.join(ROOT_DIR, 'public', 'about'),
]
const MOBILE_SUFFIX = '-mobile'
const MID_SUFFIX = '-md'
const VARIANTS = [
  { suffix: MOBILE_SUFFIX, width: 600 },
  { suffix: MID_SUFFIX, width: 1200 },
]
const WEBP_QUALITY = 75

async function* walk(dir) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      yield* walk(full)
    } else if (entry.isFile()) {
      yield full
    }
  }
}

function isSourceWebp(filePath) {
  if (path.extname(filePath).toLowerCase() !== '.webp') return false
  const base = path.basename(filePath, '.webp')
  return VARIANTS.every(v => !base.endsWith(v.suffix))
}

function variantPath(filePath, suffix) {
  const dir = path.dirname(filePath)
  const base = path.basename(filePath, '.webp')
  return path.join(dir, `${base}${suffix}.webp`)
}

async function generateOne(filePath) {
  const meta = await sharp(filePath).metadata()
  let generated = 0
  let copied = 0
  let skipped = 0

  for (const { suffix, width } of VARIANTS) {
    const target = variantPath(filePath, suffix)
    if (fs.existsSync(target)) {
      skipped += 1
      continue
    }
    if (!meta.width || meta.width <= width) {
      // Source already narrower than this step — copy it so the srcset still resolves.
      await fs.promises.copyFile(filePath, target)
      copied += 1
      continue
    }
    await sharp(filePath)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toFile(target)
    generated += 1
  }

  return { generated, copied, skipped }
}

async function main() {
  const missing = TARGET_DIRS.filter(d => !fs.existsSync(d))
  if (missing.length) {
    console.error(`Target directory does not exist: ${missing.join(', ')}`)
    process.exitCode = 1
    return
  }

  let generated = 0
  let skipped = 0
  let copied = 0

  for (const dir of TARGET_DIRS) {
    for await (const file of walk(dir)) {
      if (!isSourceWebp(file)) continue
      try {
        const result = await generateOne(file)
        const rel = path.relative(ROOT_DIR, file)
        generated += result.generated
        copied += result.copied
        skipped += result.skipped
        if (result.generated || result.copied) console.log(`variants: ${rel}`)
      } catch (error) {
        console.error(`Failed for ${file}:`, error)
      }
    }
  }

  console.log(`\nDone. generated=${generated} copied=${copied} skipped=${skipped}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
