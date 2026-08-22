import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

// Generates `<name>-mobile.webp` (max 600px wide) next to every .webp under public/matchprojects/.
// Paired with the srcset in SwipeCard so phones download the small variant.
//
// Idempotent: skips files that already end with `-mobile.webp` and skips outputs that
// already exist on disk (delete them first if you want to regenerate).

const ROOT_DIR = process.cwd()
const TARGET_DIRS = [
  path.join(ROOT_DIR, 'public', 'matchprojects'),
  // The three about-page portraits behind the home triptych: 249KB and 68KB
  // served whole to a 390px phone before they were added here.
  path.join(ROOT_DIR, 'public', 'about'),
]
const MOBILE_SUFFIX = '-mobile'
const MAX_WIDTH = 600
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
  return !base.endsWith(MOBILE_SUFFIX)
}

function mobileVariantPath(filePath) {
  const dir = path.dirname(filePath)
  const base = path.basename(filePath, '.webp')
  return path.join(dir, `${base}${MOBILE_SUFFIX}.webp`)
}

async function generateOne(filePath) {
  const target = mobileVariantPath(filePath)
  if (fs.existsSync(target)) return { status: 'skipped' }

  const meta = await sharp(filePath).metadata()
  if (!meta.width || meta.width <= MAX_WIDTH) {
    // Source already smaller than the mobile target — copy it so the srcset still resolves.
    await fs.promises.copyFile(filePath, target)
    return { status: 'copied' }
  }

  await sharp(filePath)
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(target)
  return { status: 'generated' }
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
        if (result.status === 'generated') {
          generated += 1
          console.log(`mobile: ${rel}`)
        } else if (result.status === 'copied') {
          copied += 1
          console.log(`copied (small source): ${rel}`)
        } else {
          skipped += 1
        }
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
