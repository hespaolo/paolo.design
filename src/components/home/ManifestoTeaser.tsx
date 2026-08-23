import { memo, useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from 'framer-motion'
import LangLink from '../common/LangLink'
import { useI18n } from '../../i18n'
import './ManifestoTeaser.css'

gsap.registerPlugin(ScrollTrigger)

/** `**a phrase**` in the copy marks what carries the gradient. */
const ACCENT = /(\*\*[^*]+\*\*)/g

interface Word {
  text: string
  accent: boolean
  /** A newline in the copy: rendered as a break, not as a word. */
  br?: boolean
}

/**
 * Words with their accent flag, tokenised from the copy *after* the markers are
 * stripped rather than between them. Splitting each marked part on its own put
 * the full stop after "**bold minimalism**" in a token of its own, and a lone
 * full stop preceded by a space is a typographic error the reader sees before
 * they see the effect. Adjacent accented words come back as one token so the
 * gradient runs across the phrase instead of restarting on every word.
 */
function toWords(copy: string): Word[] {
  let plain = ''
  const accented: boolean[] = []
  for (const part of copy.split(ACCENT)) {
    const isAccent = /^\*\*[^*]+\*\*$/.test(part)
    const text = isAccent ? part.slice(2, -2) : part
    plain += text
    for (let i = 0; i < text.length; i++) accented.push(isAccent)
  }

  const words: Word[] = []
  // Words and newlines, in the order they appear: a newline in the copy is an
  // authored line break and has to survive the tokeniser.
  const matcher = /\n|\S+/g
  let match: RegExpExecArray | null
  while ((match = matcher.exec(plain))) {
    if (match[0] === '\n') {
      words.push({ text: '', accent: false, br: true })
      continue
    }
    const start = match.index
    const accent = match[0].split('').some((_, i) => accented[start + i])
    const previous = words[words.length - 1]
    if (accent && previous?.accent) previous.text += ` ${match[0]}`
    else words.push({ text: match[0], accent })
  }
  return words
}

/**
 * The manifesto in one paragraph, filling in as you scroll past it.
 *
 * Every word starts at a grey that is still comfortably readable (5.4:1 on the
 * cream) and lands on full ink: the effect is a change of weight, not text
 * appearing out of nothing, because a paragraph you cannot read until you have
 * scrolled far enough is a paragraph you have not published.
 */
const ManifestoTeaser = memo(() => {
  const { t } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()

  const words = useMemo(() => toWords(t('home.manifesto.excerpt')), [t])

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reduce) return

    const ctx = gsap.context(() => {
      gsap.to('.home-manifesto-word', {
        '--fill': 1,
        ease: 'none',
        stagger: { each: 0.4, from: 'start' },
        scrollTrigger: {
          trigger: section,
          // Starts once the block is properly on screen and ends before it
          // leaves: the last word has to land while you can still read it.
          start: 'top 78%',
          end: 'bottom 58%',
          scrub: true,
        },
      })
    }, section)

    return () => ctx.revert()
  }, [reduce, words])

  return (
    <section className="home-manifesto" aria-labelledby="home-manifesto-link" ref={sectionRef}>
      <p className="home-manifesto-excerpt" data-filled={reduce || undefined}>
        {words.map((word, i) =>
          word.br ? (
            <br key={`br-${i}`} />
          ) : (
            <span
              key={`${word.text}-${i}`}
              className={`home-manifesto-word${word.accent ? ' is-accent' : ''}`}
            >
              {word.text}{' '}
            </span>
          ),
        )}
      </p>
      <LangLink to="/manifesto" id="home-manifesto-link" className="home-manifesto-link">
        {t('home.manifesto.link')} →
      </LangLink>
    </section>
  )
})

ManifestoTeaser.displayName = 'ManifestoTeaser'

export default ManifestoTeaser
