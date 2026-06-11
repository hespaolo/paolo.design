/**
 * Safely probes whether WebGL is available in the current browser/device.
 *
 * Creates a temporary canvas, requests a context, then immediately releases it
 * via WEBGL_lose_context so the slot is freed before the real scene is created.
 * Returns false on any error (sandboxed browser, GPU driver disabled, etc.).
 */
export function probeWebGL(): boolean {
  try {
    const probe = document.createElement('canvas')
    const ctx =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (probe.getContext('webgl') as WebGLRenderingContext | null)
    if (!ctx) return false
    const ext = ctx.getExtension('WEBGL_lose_context')
    ext?.loseContext()
    return true
  } catch {
    return false
  }
}

/**
 * Returns consistent WebGLRenderer init options shared between all Three.js scenes.
 * Matches the options passed to R3F's <Canvas gl={…}> so bare-Three.js and R3F
 * scenes behave identically across Chromium and Safari.
 */
export function getRendererOptions(mobile: boolean): WebGLContextAttributes {
  return {
    antialias: !mobile,          // MSAA disabled on mobile for 60fps
    alpha: false,                // Opaque canvas — avoids compositing overhead
    // 'high-performance' on iOS raises the odds of the OS reclaiming the
    // context under memory pressure — prefer the default GPU on mobile.
    powerPreference: mobile ? 'default' : 'high-performance',
    failIfMajorPerformanceCaveat: false, // Don't block on slow GPUs
  }
}
