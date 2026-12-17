import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Braces, CheckCheck, Github, Mail, Package, PanelsTopLeft } from 'lucide-react'
import HomeShowcase from '@/components/HomeShowcase'
import HomePlayground, { CopyButton } from '@/components/HomePlayground'
import { AIPrompt } from '@/components/AIPrompt'
import ReadyThemes from '@/components/ReadyThemes'
import ThemeSwitch from '@/components/ThemeSwitch'
import { GITHUB_URL, NPM_URL } from '@/lib/docs'

const benefits = [
  { icon: PanelsTopLeft, href: '/docs/breakpoints', title: 'Move a breakpoint once', text: 'Change md in your theme and rebuild. Layouts, spacing and type that use md move together.' },
  { icon: Braces, href: '/docs/language', title: 'Keep writing CSS', text: 'Use tokens alongside grid, nesting and native CSS. The compiler outputs plain CSS you can ship without JavaScript.' },
  { icon: CheckCheck, href: '/docs/diagnostics', title: 'Catch typos at build time', text: 'Misspell a token and the compiler points to the exact line, lists valid keys and suggests a close match.' },
]

export default function Home() {
  return (
    <main className="home">
      <section className="home-wrap home-hero" aria-labelledby="home-title">
        <div className="home-copy">
          <div className="home-kicker"><span aria-hidden="true" /> CSS design language</div>
          <h1 id="home-title">One theme.<br/><em>Every screen.</em></h1>
          <p>UXDSL turns one JSON theme into responsive CSS. Reuse the same spacing, type and color tokens across components.</p>
          <div className="home-actions">
            <Link href="/docs/quick-start" className="home-start">Get started <ArrowRight size={19}/></Link>
            <CopyButton install text="npm i -D uxdsl" />
          </div>
        </div>
        <HomeShowcase />
      </section>

      <HomePlayground />

      <section className="home-wrap home-why" aria-labelledby="why-title">
        <h2 className="home-title" id="why-title">Why UXDSL?</h2>
        <div className="home-benefits">
          {benefits.map(({ title, href, icon: Icon, text }) => (
            <Link href={href} key={href}>
              <Icon size={28} aria-hidden="true"/>
              <h3>{title} <ArrowUpRight size={17}/></h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-wrap home-themes" id="themes" aria-labelledby="themes-title">
        <div>
          <h2 className="home-title" id="themes-title">Make this site yours.</h2>
          <p>Pick a theme or describe one. Watch this page update, fine-tune the tokens and download your JSON.</p>
          <Link href="/docs/theme">Open theme editor <ArrowRight size={17}/></Link>
        </div>
        <div className="home-tools">
          <AIPrompt />
          <ReadyThemes />
          <ThemeSwitch />
        </div>
      </section>

      <footer className="home-wrap home-footer">
        <span>© {new Date().getFullYear()} Ricardo Santoyo · MIT License</span>
        <a href={GITHUB_URL}><Github size={16}/>GitHub</a>
        <a href={NPM_URL}><Package size={16}/>npm</a>
        <a href="mailto:ricardo.santoyo@hotmail.com"><Mail size={16}/>Contact</a>
      </footer>
    </main>
  )
}
