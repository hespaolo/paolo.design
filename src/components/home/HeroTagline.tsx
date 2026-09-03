import { Fragment, memo } from 'react'
import { useI18n } from '../../i18n'
import Tagline3DWord from './Tagline3DWord'
import './HeroTagline.css'

/**
 * The hero's second line, with two words that behave instead of just sitting
 * there: **3D** is a small Three.js scene that turns toward the pointer or the
 * phone's tilt, **web** runs a chromatic glitch.
 *
 * The words are separate i18n keys because the text around them changes shape
 * per language — "per il 3D sul web", "for 3D on the web", "for 3D pa nettet" —
 * so the effects can't be attached by splitting one string on a space.
 *
 * Both are additive: the sentence is plain text in the prerendered HTML, which
 * matters because this is the LCP element on mobile.
 *
 * The authored newlines in the prefix become real <br>s instead of relying on
 * `white-space: pre-line`, because the last one — the break before "for 3D on
 * the web" — has to hold on mobile and disappear on desktop, where the second
 * sentence fits on one line. CSS cannot drop a single newline; it can hide a
 * <br>.
 */
const HeroTagline = memo(() => {
  const { t } = useI18n()
  const web = t('home.tagline.web')
  const prefixLines = t('home.tagline.prefix').split('\n')

  return (
    <p className="home-subtitle hero-tagline">
      {prefixLines.map((line, i) => (
        <Fragment key={i}>
          {line}
          {i < prefixLines.length - 1 && (
            <>
              {/* A break the prefix ends on is the one before "for 3D…": mobile
                  only, and on desktop it has to leave a space behind, since the
                  newline was the only thing separating the two words. Breaks
                  between two pieces of copy are sentence breaks: they hold. */}
              {prefixLines[i + 1] === '' && ' '}
              <br className={prefixLines[i + 1] === '' ? 'hero-tagline-br-mobile' : undefined} />
            </>
          )}
        </Fragment>
      ))}
      {t('home.tagline.before_3d')}
      <Tagline3DWord text={t('home.tagline.3d')} />
      {t('home.tagline.between')}
      {/* data-text feeds the two offset copies the glitch is made of */}
      <span className="hero-tagline-glitch" data-text={web}>
        {web}
      </span>
      {t('home.tagline.after')}
    </p>
  )
})

HeroTagline.displayName = 'HeroTagline'

export default HeroTagline
