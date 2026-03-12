import fs from 'node:fs'
import path from 'node:path'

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

async function* walk(dir) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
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

async function maybeDeleteOriginal(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  if (!IMAGE_EXTENSIONS.has(ext)) return

  const webpPath = filePath.slice(0, -ext.length) + '.webp'

  if (!fs.existsSync(webpPath)) {
    return
  }

  const relative = path.relative(ROOT_DIR, filePath)

  try {
    await fs.promises.unlink(filePath)
    console.log(`Removed original image ${relative} (WebP counterpart present).`)
  } catch (error) {
    console.error(`Failed to remove ${relative}:`, error)
  }
}

async function main() {
  console.log('Scanning for original PNG/JPG/JPEG images to remove when WebP exists...')

  let candidates = 0
  for await (const file of walk(ROOT_DIR)) {
    const ext = path.extname(file).toLowerCase()
    if (!IMAGE_EXTENSIONS.has(ext)) continue

    await maybeDeleteOriginal(file)
    candidates += 1
  }

  console.log(`Scan complete. Checked ${candidates} image file(s) for removable originals.`)
}

main().catch(error => {
  console.error('Unexpected error during original image cleanup:', error)
  process.exitCode = 1
})

