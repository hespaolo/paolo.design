import imageSizes from '../data/imageSizes.json'

const SIZES: Record<string, number[]> = imageSizes

/** [width, height] of a project image, from src/data/imageSizes.json (generated). */
export function imageRatio(src: string): number | undefined {
  const size = SIZES[src]
  return size ? size[0] / size[1] : undefined
}
