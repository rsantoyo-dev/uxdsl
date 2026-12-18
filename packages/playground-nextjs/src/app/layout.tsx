import type { Metadata } from 'next'
import './uxdsl.css'
import AppHeader from '@/components/AppHeader'
import PageToolbar from '@/components/PageToolbar'
import ThemeScript from '@/components/ThemeScript'
import { Providers } from '@/components/Providers'
import { themes } from '../../themes'
import { SITE_URL } from '@/lib/docs'
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const dynamic = 'force-dynamic'
export const revalidate = 0

const DESCRIPTION = 'UXDSL compiles shared design tokens, responsive spacing and component styles into plain CSS. Try the playground and inspect the generated CSS.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'UXDSL — Responsive design tokens for CSS',
    template: '%s | UXDSL',
  },
  description: DESCRIPTION,
  keywords: ['UXDSL', 'CSS', 'PostCSS', 'design tokens', 'design system', 'responsive design', 'theme JSON', 'breakpoints', 'CSS custom properties'],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'UXDSL',
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: 'UXDSL',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/uxdsl-alpha.png',
        width: 448,
        height: 448,
        alt: 'UXDSL',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'UXDSL',
    description: DESCRIPTION,
    images: ['/uxdsl-alpha.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <ThemeScript theme={themes.default} />
      </head>
      <body className="ds-typo" data-typo="body">
        <Providers>
          <AppHeader />
          <PageToolbar />
          {children}
        </Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
