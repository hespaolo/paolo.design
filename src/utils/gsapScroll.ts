import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Single registration point for scroll-driven animations: import gsap and
// ScrollTrigger from here so the plugin is registered exactly once.
gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }
