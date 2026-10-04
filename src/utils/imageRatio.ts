import imageSizes from '../data/imageSizes.json'

const SIZES: Record<string, number[]> = imageSizes

/** [width, height] of a project image, from src/data/imageSizes.json (generated). */
export function imageRatio(src: string): number | undefined {
  const size = SIZES[src]
  return size ? size[0] / size[1] : undefined
}

/**
 * Whether an image can fill a frame of `frameRatio` with object-fit: cover
 * without losing what matters. Past the tolerance (0.35 on a log scale, about
 * 1.4 times wider or taller than the frame) a cover keeps only the middle of
 * the picture: a 16:10 screenshot in a phone-shaped card shows a third of
 * itself and cuts every line of text at both edges. Unknown sizes count as a
 * fit, so a missing entry never changes how an image looks.
 */
export function fitsFrame(src: string, frameRatio: number | undefined, tolerance = 0.35): boolean {
  const ratio = imageRatio(src)
  if (ratio === undefined || frameRatio === undefined || frameRatio <= 0) return true
  return Math.abs(Math.log(ratio / frameRatio)) < tolerance
}
