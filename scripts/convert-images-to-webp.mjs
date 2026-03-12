import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT_DIR = process.cwd()

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg'])
const IGNORE_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  'dist',
  '.vite',
  '.husky',
  '.turbo',
  '.idea',
  '.cursor',
])

/**
 * Recursively walk a directory and yield absolute file paths.
 * Skips common build/system folders and hidden directories.
 */
async function* walk(dir) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    // Skip hidden directories and known ignore folders
    if (entry.isDirectory()) {
      if (IGNORE_DIR_NAMES.has(entry.name) || entry.name.startsWith('.')) {
        continue
      }
      yield* walk(path.join(dir, entry.name))
      continue
    }

    if (entry.isFile()) {
      yield path.join(dir, entry.name)
    }
  }
}

async function convertImage(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  if (!IMAGE_EXTENSIONS.has(ext)) return

  const targetPath = filePath.slice(0, -ext.length) + '.webp'

  // If a .webp already exists for this asset, skip it
  if (fs.existsSync(targetPath)) {
    return
  }

  const relative = path.relative(ROOT_DIR, filePath)
  const relativeTarget = path.relative(ROOT_DIR, targetPath)

  try {
    // For PNGs (logos/ui) prefer lossless to preserve exact quality.
    // For photos (jpg/jpeg) use a high-quality lossy WebP.
    if (ext === '.png') {
      await sharp(filePath).webp({ lossless: true }).toFile(targetPath)
    } else {
      await sharp(filePath).webp({ quality: 90 }).toFile(targetPath)
    }

    console.log(`Converted ${relative} -> ${relativeTarget}`)
  } catch (error) {
    console.error(`Failed to convert ${relative}:`, error)
  }
}

async function main() {
  console.log('Scanning for PNG/JPG/JPEG images to convert to WebP...')

  let count = 0
  for await (const file of walk(ROOT_DIR)) {
    const ext = path.extname(file).toLowerCase()
    if (!IMAGE_EXTENSIONS.has(ext)) continue

    // Only process files inside the project tree (defensive guard)
    if (!file.startsWith(ROOT_DIR)) continue

    await convertImage(file)
    count += 1
  }

  console.log(`Scan complete. Processed ${count} image file(s) for WebP conversion.`)
}

main().catch(error => {
  console.error('Unexpected error during WebP conversion:', error)
  process.exitCode = 1
})

