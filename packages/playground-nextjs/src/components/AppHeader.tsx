'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sun, Moon, Github, Package, SlidersHorizontal } from 'lucide-react'
import { UXDSLLogo } from '@/components/UXDSLLogo'
import { useTheme } from '@/components/ThemeContext'
import ThemeSwitch from '@/components/ThemeSwitch'
import { GITHUB_URL, NPM_URL } from '@/lib/docs'

// Inlined by next.config.js from packages/uxdsl/package.json: the version these pages document.
const VERSION = process.env.UXDSL_VERSION || ''

export default function AppHeader() {
  const { isDark, toggleDarkMode } = useTheme()

  const home = usePathname() === '/'
  return (
    <header id="AppHeader" className={home ? "app-header app-header--home" : "app-header"}>
      <div className="app-header__container">
        <div className="app-header__brand">
          <Link href="/" className="app-header__home" aria-label="UXDSL home">
            <UXDSLLogo className="app-header__logo-img" />
            <span className="app-header__title-text">UXDSL</span>
          </Link>
          {VERSION && (
            <a className="app-header__version" href={`${NPM_URL}/v/${VERSION}`} target="_blank" rel="noopener noreferrer" title={`The documentation describes uxdsl ${VERSION}`}>
              v{VERSION}
            </a>
          )}
        </div>

        <nav className="app-header__links" aria-label="Site">
          {home && <a className="app-header__link app-header__play" href="#playground">Playground</a>}
          <Link href="/docs/introduction" className="app-header__link">Docs</Link>
          <Link href="/docs/theme" className="app-header__link" aria-label="Live theme handler">
            <SlidersHorizontal size={18} aria-hidden="true" />
            <span className="app-header__link-label">{home ? 'Themes' : 'Theme handler'}</span>
          </Link>
          <a href={GITHUB_URL} className="app-header__link" target="_blank" rel="noopener noreferrer" aria-label="UXDSL on GitHub">
            <Github size={18} aria-hidden="true" />
            <span className="app-header__link-label app-header__link-label--wide">GitHub</span>
          </a>
          <a href={NPM_URL} className="app-header__link" target="_blank" rel="noopener noreferrer" aria-label="uxdsl on npm">
            <Package size={18} aria-hidden="true" />
            <span className="app-header__link-label app-header__link-label--wide">npm</span>
          </a>
        </nav>

        <div className="app-header__settings">
          {!home && <div className="app-header__themes"><ThemeSwitch /></div>}
          <button type="button" className="theme-toggle" onClick={toggleDarkMode} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {isDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  )
}
