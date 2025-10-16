# Three.js Fixed Position Debugging Guide

## What I've implemented

### 1. Fixed Position Canvas
- **File**: `src/components/ThreeScene.tsx`
- **When `asBackground={true}`**: Canvas uses `position: fixed` at viewport top-left (0,0) with 100vw/100vh
- **When `asBackground={false}`**: Canvas uses `position: absolute`
- **Z-index**: Background scenes at `z-index: 0`, foreground at `z-index: 1`
- **Pointer events**: Background scenes set to `pointerEvents: 'none'` so page content remains interactive

### 2. Scroll Tracking Service
- **Context**: `src/contexts/ScrollContext.tsx` - provides scroll progress (0-1) to Three.js components
- **Usage**: Enable with `trackScroll` prop on `ThreeScene`
- **Integration**: Wrapped Three.js children in `ScrollContext.Provider`

### 3. Scroll-Based Animations
- **File**: `src/components/PortraitSphere.tsx`
- **Effects**:
  - Rotation on Z-axis based on scroll progress
  - Subtle tilt (X-axis) using sine wave of scroll progress
  - Continuous Y-axis rotation maintained

### 4. Comprehensive Debug Logging
When you run `npm run dev`, check the console for:

#### On page load:
```
[ThreeScene] Rendered with: { asBackground: true, position: 'fixed', trackScroll: true, zIndex: 0 }
```

#### When canvas initializes:
```
[ThreeScene] Canvas created
[ThreeScene] - Inline style position: fixed
[ThreeScene] - Computed position: fixed
[ThreeScene] - Computed top: 0px
[ThreeScene] - Computed left: 0px
[ThreeScene] - Computed width: [viewport width]
[ThreeScene] - Computed height: [viewport height]
[ThreeScene] - Computed z-index: 0
[ThreeScene] - Computed transform: none
```

#### Parent chain inspection:
```
[ThreeScene] Parent 0 (DIV): { position: ..., transform: ..., willChange: ..., ... }
[ThreeScene] Parent 1 (DIV): { ... }
...
```

#### On scroll:
```
[ThreeScene] Scroll: { scrollTop: 150, docHeight: 1200, progress: '12.50%' }
[PortraitSphere] Scroll progress: 12.50%
```

## Troubleshooting

### If canvas still scrolls with page:

1. **Check parent transforms** - Look at the parent chain logs. If ANY parent has:
   - `transform: matrix(...) or translate(...) or scale(...)`
   - `will-change: transform`
   - `filter: ...`
   - `perspective: ...`
   
   Then position: fixed will be relative to THAT element, not the viewport.

2. **Check Framer Motion wrapper** - `App.tsx` wraps pages in `<motion.div>`. Framer may apply transforms during animations.

3. **Check computed position** - Should be `'fixed'` not `'absolute'` or `'static'`

4. **Check for CSS overrides** - Global CSS rules might override inline styles

### If scroll animations don't work:

1. **Verify trackScroll is enabled** - Should see scroll logs in console
2. **Check ScrollContext is provided** - Should see PortraitSphere scroll logs
3. **Verify scroll events fire** - Scroll the page and watch console

## Key Files Modified

- ✅ `src/components/ThreeScene.tsx` - Fixed positioning + scroll tracking
- ✅ `src/components/PortraitSphere.tsx` - Scroll-based animations
- ✅ `src/contexts/ScrollContext.tsx` - Scroll state management (NEW)
- ✅ `src/pages/Home.tsx` - Enable trackScroll prop
- ✅ `src/App.css` - Removed transform/will-change from canvas

## Expected Behavior

- **Home page**: PortraitSphere stays fixed at viewport top-left, doesn't scroll
- **Scrolling**: Text content scrolls over the fixed canvas
- **Animations**: Sphere rotates and tilts subtly as you scroll
- **Interactions**: Can click through canvas to interact with page content (buttons, links)

## Next Steps

1. Run `npm run dev`
2. Open browser console
3. Navigate to `/home`
4. Look for the debug logs listed above
5. Scroll the page and watch for scroll logs
6. Report what the console shows, especially:
   - Computed position of canvas
   - Any parent with transform/will-change
   - Whether scroll events are firing
