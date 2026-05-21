import { memo } from 'react'
import { useI18n } from '../../i18n'
import { CONTACT } from '../../config/contact'
import { trackClick } from '../../utils/analytics'
import LangLink from '../common/LangLink'
import './Footer.css'

const Footer = memo(() => {
  const { t } = useI18n()
  
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-column">
          <h3 className="footer-heading">{t('footer.contacts.title')}</h3>
          <ul className="footer-links">
            <li>
              <a
                href={CONTACT.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                onClick={() => trackClick('instagram', { source: 'footer' })}
              >
                <span className="footer-link-label">{t('footer.contacts.instagram')}</span>
                <span className="footer-link-value">@http.paolo.design</span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${CONTACT.email}`}
                className="footer-link"
                onClick={() => trackClick('email', { source: 'footer' })}
              >
                <span className="footer-link-label">{t('footer.contacts.email')}</span>
                <span className="footer-link-value">{CONTACT.email}</span>
              </a>
            </li>
            <li>
              <a
                href={CONTACT.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                onClick={() => trackClick('linkedin', { source: 'footer' })}
              >
                <span className="footer-link-label">{t('footer.contacts.linkedin')}</span>
                <span className="footer-link-value">Paolo Frassato</span>
              </a>
            </li>
          </ul>
        </div>
        
        <div className="footer-column">
          <h3 className="footer-heading">{t('footer.misc.title')}</h3>
          <ul className="footer-links">
            <li>
              <a
                href="https://paolofrassato.onrender.com"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                onClick={() => trackClick('old-website', { source: 'footer' })}
              >
                {t('footer.misc.old_website')}
              </a>
            </li>
            <li>
              <a
                href="/cv-download/CV-PaoloFrassato-ENG.pdf"
                download
                className="footer-link"
                onClick={() => trackClick('download-cv', { source: 'footer' })}
              >
                {t('footer.misc.download_cv')}
              </a>
            </li>
            <li>
              <LangLink 
                to="/world" 
                className="footer-link"
              >
                {t('footer.misc.hobbies')}
              </LangLink>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p className="footer-copyright">
          © {new Date().getFullYear()} Paolo Frassato
        </p>
      </div>
    </footer>
  )
})

Footer.displayName = 'Footer'

export default Footer

