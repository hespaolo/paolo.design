import { getMidVariantUrl } from '../../utils/imageVariants'

/**
 * A blurred, darkened copy of an image, filling its frame. Goes under a picture
 * shown whole (object-fit: contain) because its shape is too far from the
 * frame's, so the frame reads as the picture's own light instead of bars.
 * Same treatment as the case study hero. The parent must be positioned and
 * clip its overflow.
 */
const MediaBackdrop = ({ src }: { src: string }) => (
  <span
    className="media-backdrop"
    aria-hidden="true"
    style={{ backgroundImage: `url("${encodeURI(getMidVariantUrl(src))}")` }}
  />
)

export default MediaBackdrop
