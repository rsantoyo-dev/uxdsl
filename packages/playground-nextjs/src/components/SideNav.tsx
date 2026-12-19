'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useBreakpoints } from '@/components/BreakpointsProvider'
import { useNav } from '@/components/NavContext'

interface SideNavProps {
  sections?: Array<{ title: string; links: Array<{ href: string; label: string }> }>
}

export default function SideNav({ sections = [] }: SideNavProps) {
  const pathname = usePathname()
  const { isOpen, setIsOpen } = useNav()
  const { breakpoints } = useBreakpoints()
  const menuRef = useRef<HTMLDivElement>(null)

  // The menu scrolls on its own when the list is taller than the window. Bring the current
  // page's link into view inside it, centered, without scrolling the page.
  useEffect(() => {
    const menu = menuRef.current
    const current = menu?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!menu || !current || menu.scrollHeight <= menu.clientHeight) return
    const box = menu.getBoundingClientRect()
    const link = current.getBoundingClientRect()
    if (link.top >= box.top && link.bottom <= box.bottom) return
    menu.scrollTop += link.top - box.top - (menu.clientHeight - link.height) / 2
  }, [pathname, isOpen])

  // Close menu on route change
  useEffect(() => {
    setIsOpen(false)
  }, [pathname, setIsOpen])

  // Close menu on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= breakpoints.lg && isOpen) {
        setIsOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [breakpoints.lg, isOpen, setIsOpen])

  const renderLink = (l: { href: string; label: string }) => {
    const active = pathname === l.href
    return (
      <li key={l.href} className="side-nav__item">
        <Link
          href={l.href}
          className="side-nav__link"
          aria-current={active ? 'page' : undefined}
          onClick={() => setIsOpen(false)}
        >
          {l.label}
        </Link>
      </li>
    )
  }

  return (
    <div id="SideNav">
      <nav className="side-nav" aria-label="Sections">
        {/* Mobile Backdrop */}
        <div
          className={`side-nav__backdrop ${isOpen ? 'is-open' : ''}`}
          onClick={() => setIsOpen(false)}
        />

        {/* Menu Container (Drawer on mobile, Sidebar on desktop) */}
        <div ref={menuRef} className={`side-nav__menu ${isOpen ? 'is-open' : ''}`}>
          <div className="side-nav__header">
            <div className="side-nav__title">Menu</div>
            <button className="side-nav__close" onClick={() => setIsOpen(false)} aria-label="Close menu">
              ✕
            </button>
          </div>

          {sections.map((section) => (
            <div key={section.title} className="side-nav__section">
              <div className="side-nav__section-title">{section.title}</div>
              <ul className="side-nav__list">
                {section.links.map(renderLink)}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </div>
  )
}
