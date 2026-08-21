import { memo, useEffect, useRef, useState } from 'react'
import { probeWebGL } from '../../utils/webgl'
import './Tagline3DWord.css'

interface Tagline3DWordProps {
  /** The word to extrude. Stays in the DOM as text whatever happens. */
  text: string
}

/** Degrees of tilt at the edge of the viewport. */
const MAX_TILT = 26
/** Eases the word toward the input instead of snapping to it. */
const SMOOTHING = 0.11
/** Slices stacked along z. Fewer and you see the steps. */
const LAYERS = 26
/** Total depth, as a fraction of the word's height. */
const DEPTH = 0.34
/** Texture supersampling, so the glyphs stay crisp when tilted. */
const TEXTURE_SCALE = 5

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
      const front = new THREE.Color('#121212')
      const back = new THREE.Color('#9a9992')

      for (let i = 0; i < LAYERS; i++) {
        const t = i / (LAYERS - 1)
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          // hard alpha cut, so the z-buffer orders the slices for us and we
          // never have to sort transparent layers by hand
          alphaTest: 0.45,
          color: i === 0 ? front : front.clone().lerp(back, t),
        })
        materials.push(material)
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.z = -t * depth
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

      const onPointer = (e: PointerEvent) => {
        const { innerWidth: w, innerHeight: h } = window
        targetY = ((e.clientX - w / 2) / (w / 2)) * MAX_TILT
        targetX = -((e.clientY - h / 2) / (h / 2)) * MAX_TILT
        run()
      }
      const onOrientation = (e: DeviceOrientationEvent) => {
        if (e.gamma === null && e.beta === null) return
        targetY = Math.max(-MAX_TILT, Math.min(MAX_TILT, e.gamma ?? 0))
        targetX = Math.max(-MAX_TILT, Math.min(MAX_TILT, (e.beta ?? 45) - 45))
        run()
      }
      window.addEventListener('pointermove', onPointer, { passive: true })
      window.addEventListener('deviceorientation', onOrientation, true)

      // ---- loop, paused when the word is off screen or the tab is hidden ----
      let frame = 0
      let visible = true
      const deg = Math.PI / 180

      // Below this the word has settled and further frames are identical.
      const EPSILON = 0.02

      const tick = () => {
        currentX += (targetX - currentX) * SMOOTHING
        currentY += (targetY - currentY) * SMOOTHING
        group.rotation.x = currentX * deg
        group.rotation.y = currentY * deg
        renderer.render(scene, camera)
        // Stop once it stops moving. Without this the word held a 60fps WebGL
        // loop for the life of the page while drawing the same pixels, next to
        // the hero scene doing its own: two idle render loops on a phone.
        if (Math.abs(targetX - currentX) < EPSILON && Math.abs(targetY - currentY) < EPSILON) {
          frame = 0
          return
        }
        frame = requestAnimationFrame(tick)
      }
      const run = () => {
        if (frame || !visible || document.hidden) return
        frame = requestAnimationFrame(tick)
      }
      const halt = () => {
        if (frame) cancelAnimationFrame(frame)
        frame = 0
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
        window.removeEventListener('pointermove', onPointer)
        window.removeEventListener('deviceorientation', onOrientation, true)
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
