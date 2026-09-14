import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

// Generates the link-preview image of every case study: public/og/project-<id>.jpg,
// 1200x630, from the project's cover (the first of its imageUrls). ProjectPage
// points og:image and twitter:image at it through projectOgImage() in
// src/utils/seo.ts.
//
// Until this existed all 69 pages shared one square WebP portrait, so a case
// study pasted into a chat or a LinkedIn post showed Paolo's face instead of
// the work. 1200x630 JPG is the shape and format every preview renderer reads.
//
// Most covers are phone-shaped portraits (ratio 0.46 to 0.77): a straight crop
// to 1.9:1 would keep a thin strip of the middle. Those are fitted whole,
// centred on a blurred and darkened copy of themselves. Covers already close to
// the target shape are cropped.
//
// Usage: npm run images:og   (regenerates all of them; run after changing a
// project's first image). src/utils/__tests__/ogImages.test.ts fails when a
// case study has no image here.

const ROOT_DIR = process.cwd()
const OUT_DIR = path.join(ROOT_DIR, 'public', 'og')
const WIDTH = 1200
const HEIGHT = 630
// Wider than this and a centre crop keeps enough of the picture.
const CROP_MIN_RATIO = 1.4
// Breathing room above and below a fitted portrait.
const INSET = 36

const items = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'matchItems.json'), 'utf8'),
).filter(item => item.showInHome)

fs.mkdirSync(OUT_DIR, { recursive: true })

const jpeg = image => image.jpeg({ quality: 82, mozjpeg: true, progressive: true })

for (const item of items) {
  const source = path.join(ROOT_DIR, 'public', item.imageUrls[0])
  const out = path.join(OUT_DIR, `project-${item.id}.jpg`)
  const { width, height } = await sharp(source).metadata()

  if (width / height >= CROP_MIN_RATIO) {
    await jpeg(sharp(source).resize(WIDTH, HEIGHT, { fit: 'cover', position: 'centre' })).toFile(
      out,
    )
  } else {
    const backdrop = await sharp(source)
      .resize(WIDTH, HEIGHT, { fit: 'cover' })
      .blur(40)
      .modulate({ brightness: 0.45 })
      .toBuffer()
    const cover = await sharp(source)
      .resize({ height: HEIGHT - INSET * 2 })
      .toBuffer({ resolveWithObject: true })
    await jpeg(
      sharp(backdrop).composite([
        {
          input: cover.data,
          left: Math.round((WIDTH - cover.info.width) / 2),
          top: INSET,
        },
      ]),
    ).toFile(out)
  }
  const kb = Math.round(fs.statSync(out).size / 1024)
  console.log(`og/project-${item.id}.jpg  ${kb}KB  from ${item.imageUrls[0]}`)
}
console.log(`\n${items.length} link-preview images in public/og/`)
