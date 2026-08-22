import { memo, useEffect, useRef, useState } from 'react'
import { probeWebGL } from '../../utils/webgl'
import './Tagline3DWord.css'

interface Tagline3DWordProps {
  /** The word to extrude. Stays in the DOM as text whatever happens. */
  text: string
}

/** Degrees of tilt at the extremes of the drift. */
const MAX_TILT = 26
/** Beat between poses. Short and varied: enough to read as a rhythm rather
 *  than a wander, not enough to look like it stopped. */
const DWELL_MIN_MS = 140
const DWELL_MAX_MS = 380
/** How hard it pulls toward the next pose. Higher lands sooner. */
const SMOOTHING = 0.17
/** Slices stacked along z. Fewer and you see the steps. */
const LAYERS = 26
/** Total depth, as a fraction of the word's height. */
const DEPTH = 0.34
/** Texture supersampling, so the glyphs stay crisp when tilted. */
const TEXTURE_SCALE = 5
/**
 * How far the middle slices swell past the front face. A straight extrusion is
 * a prism: seen at an angle it has flat sides and dead-square corners. Scaling
 * the slices along a sine bulges the silhouette in the middle of the depth, so
 * the word reads as inflated rather than cut out of a block.
 */
const PUFF = 0.055

/**
 * A real Three.js scene for one word.
 *
 * The glyphs are drawn to a canvas with the page's own font and that texture is
 * stacked across {@link LAYERS} planes along z. It is not TextGeometry on
 * purpose: TextGeometry needs a typeface JSON, three only ships helvetiker and
 * friends, and the site's display face is a woff2. Stacking the real rendered
 * glyphs keeps the typography identical to the sentence around it and still
 * gives true perspective and parallax when the word turns.
 *
 * Progressive by construction:
 * - the word is plain text in the markup, so the prerendered HTML and screen
 *   readers get it regardless;
 * - until (or unless) the scene starts, the CSS extrusion is what you see;
 * - no WebGL, or reduced motion, and the CSS version simply stays.
 */
const Tagline3DWord = memo(({ text }: Tagline3DWordProps) => {
  const hostRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    const label = textRef.current
    const canvas = canvasRef.current
    if (!host || !label || !canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!probeWebGL()) return

    let disposed = false
    // Everything the cleanup needs, filled in once the async setup lands.
    let stop: (() => void) | null = null

    const start = async () => {
      const THREE = await import('three')
      // The user may have scrolled away or navigated while three was loading.
      if (disposed) return
      await document.fonts.ready
      if (disposed) return

      const style = getComputedStyle(label)
      const box = label.getBoundingClientRect()
      if (box.width < 4 || box.height < 4) return

      // Room for the word to lean without clipping against the canvas edge.
      const padX = box.height * 0.55
      const padY = box.height * 0.55
      const cssW = box.width + padX * 2
      const cssH = box.height + padY * 2

      // ---- texture: the glyphs, drawn with the page's own font ----
      const tex = document.createElement('canvas')
      tex.width = Math.ceil(cssW * TEXTURE_SCALE)
      tex.height = Math.ceil(cssH * TEXTURE_SCALE)
      const ctx = tex.getContext('2d')
      if (!ctx) return
      ctx.scale(TEXTURE_SCALE, TEXTURE_SCALE)
      ctx.font = `${style.fontWeight} ${parseFloat(style.fontSize)}px ${style.fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffffff' // tinted per layer by the material
      ctx.fillText(text, cssW / 2, cssH / 2)

      const texture = new THREE.CanvasTexture(tex)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      texture.minFilter = THREE.LinearFilter

      // ---- scene ----
      const scene = new THREE.Scene()
      const aspect = cssW / cssH
      const camera = new THREE.PerspectiveCamera(30, aspect, 0.1, 40)
      camera.position.z = 3.2

      const planeH = (2 * Math.tan((30 * Math.PI) / 360) * camera.position.z) / 1
      const planeW = planeH * aspect
      const geometry = new THREE.PlaneGeometry(planeW, planeH)
      const depth = (planeH * box.height * DEPTH) / cssH

      const group = new THREE.Group()
      const materials: import('three').MeshBasicMaterial[] = []
      /* Colour comes from the design tokens, read off :root rather than
         hardcoded here. The word is the same black as the sentence it sits in;
         the depth is that black faded toward the page's own cream, which is
         what a receding face actually does against this background. */
      const rootStyle = getComputedStyle(document.documentElement)
      const readToken = (name: string, fallback: string) => {
        const value = rootStyle.getPropertyValue(name).trim()
        return new THREE.Color().setStyle(value || fallback)
      }
      const front = readToken('--dt-color-semantic-text-primary', '#121212')
      const back = front.clone().lerp(readToken('--dt-color-home-cream-warm', '#f8f7f2'), 0.62)
      const face = front

      for (let i = 0; i < LAYERS; i++) {
        const t = i / (LAYERS - 1)
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          // hard alpha cut, so the z-buffer orders the slices for us and we
          // never have to sort transparent layers by hand
          alphaTest: 0.45,
          color: i === 0 ? face : front.clone().lerp(back, t),
        })
        materials.push(material)
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.z = -t * depth
        // Widest in the middle of the depth, back to the face's size at both
        // ends: the pillow profile that makes it look inflated.
        const swell = 1 + PUFF * Math.sin(Math.PI * t)
        mesh.scale.set(swell, swell, 1)
        group.add(mesh)
      }
      scene.add(group)

      const mobile = window.matchMedia('(max-width: 768px)').matches
      const renderer = new THREE.WebGLRenderer({
        canvas,
        // alpha, unlike every other scene on the site: this one sits inline in
        // a sentence and the page has to show through around the glyphs.
        alpha: true,
        antialias: !mobile,
        powerPreference: mobile ? 'default' : 'high-performance',
        failIfMajorPerformanceCaveat: false,
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(cssW, cssH, false)
      // Declared important because App.css carries a blanket
      // `canvas { width: 100% !important; height: 100% !important }` for the
      // full-bleed scenes. A plain inline style loses to it, and this canvas
      // came out clamped to the width of the word it sits behind.
      canvas.style.setProperty('width', `${cssW}px`, 'important')
      canvas.style.setProperty('height', `${cssH}px`, 'important')
      canvas.style.left = `${-padX}px`
      canvas.style.top = `${-padY}px`

      // ---- input ----
      let targetX = 0
      let targetY = 0
      let currentX = 0
      let currentY = 0

      /* No pointer, no gyroscope: the word drives itself.

         Both inputs were tried and both were worse. The pointer one only
         existed on desktop, so on a phone the word simply sat still; the
         gyroscope needs an iOS permission prompt on first tap, which is a
         system dialog asking for motion access in exchange for a decoration.

         So it drifts: it eases toward a random tilt, and when it gets there it
         picks another one. Random targets rather than a fixed path, so it never
         reads as a loop you have already seen. */
      const pickTarget = () => {
        targetY = (Math.random() * 2 - 1) * MAX_TILT
        targetX = (Math.random() * 2 - 1) * MAX_TILT
      }
      pickTarget()

      // ---- loop, paused when the word is off screen or the tab is hidden ----
      let frame = 0
      let visible = true
      const deg = Math.PI / 180

      // Close enough to count as arrived: time to aim somewhere else. Loose on
      // purpose — waiting for the last fraction of a degree is what turns a beat
      // into a drift.
      const EPSILON = 0.9

      /* Between poses the word rests, and the render loop stops with it — a
         pause spent redrawing identical frames at 60fps would be the same
         idle WebGL loop the tagline was fixed for once already. The pause is
         random so two visits never fall into the same rhythm. */
      let dwell = 0
      const rest = () => {
        dwell = window.setTimeout(
          () => {
            dwell = 0
            pickTarget()
            run()
          },
          DWELL_MIN_MS + Math.random() * (DWELL_MAX_MS - DWELL_MIN_MS),
        )
      }

      const tick = () => {
        currentX += (targetX - currentX) * SMOOTHING
        currentY += (targetY - currentY) * SMOOTHING
        group.rotation.x = currentX * deg
        group.rotation.y = currentY * deg
        renderer.render(scene, camera)
        if (Math.abs(targetX - currentX) < EPSILON && Math.abs(targetY - currentY) < EPSILON) {
          frame = 0
          rest()
          return
        }
        frame = requestAnimationFrame(tick)
      }
      const run = () => {
        // `dwell` in the guard as well as `frame`: without it, scrolling the
        // word back into view mid-pause would start a second loop that settles
        // immediately and schedules a second timer, and so on.
        if (frame || dwell || !visible || document.hidden) return
        frame = requestAnimationFrame(tick)
      }
      const halt = () => {
        if (frame) cancelAnimationFrame(frame)
        frame = 0
        if (dwell) window.clearTimeout(dwell)
        dwell = 0
      }

      // If the GPU drops this context we don't fight for it: the word is
      // decoration, and the CSS version underneath is a complete fallback.
      // Without this the canvas would go blank while the text sits at opacity 0
      // and the word would simply vanish from the sentence.
      const onLost = (e: Event) => {
        e.preventDefault()
        halt()
        setLive(false)
      }
      canvas.addEventListener('webglcontextlost', onLost)

      const io = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? true
        if (visible) run()
        else halt()
      })
      io.observe(host)
      const onVisibility = () => (document.hidden ? halt() : run())
      document.addEventListener('visibilitychange', onVisibility)
      run()

      setLive(true)

      stop = () => {
        halt()
        canvas.removeEventListener('webglcontextlost', onLost)
        io.disconnect()
        document.removeEventListener('visibilitychange', onVisibility)
        geometry.dispose()
        materials.forEach(m => m.dispose())
        texture.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
      }
    }

    void start()

    return () => {
      disposed = true
      stop?.()
    }
  }, [text])

  return (
    <span className="tagline-3d" ref={hostRef} data-live={live || undefined}>
      {/* The word itself. Never removed: it is what the prerender captures and
          what a screen reader announces. */}
      <span className="tagline-3d-text" ref={textRef}>
        {text}
      </span>
      <canvas className="tagline-3d-canvas" ref={canvasRef} aria-hidden="true" />
    </span>
  )
})

Tagline3DWord.displayName = 'Tagline3DWord'

export default Tagline3DWord
