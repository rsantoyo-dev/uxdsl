'use client'

import { useState, useEffect } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism'

// The light style is Prism's `vs` with the token colors that do not reach 4.5:1 on its white
// background replaced by colors of the theme that do (the site holds its own text to that
// ratio; see /docs/accessibility). The dark style, `vscDarkPlus`, already does.
const sky = { color: 'var(--uxdsl__color__sky-700)' }
const red = { color: 'var(--uxdsl__color__red-700)' }
const amber = { color: 'var(--uxdsl__color__amber-700)' }
const LIGHT_OVERRIDES: Record<string, { color: string }> = {
  url: sky, symbol: sky, number: sky, boolean: sky, variable: sky, constant: sky, inserted: sky, 'class-name': sky,
  'attr-name': red, property: red, regex: red, entity: red,
  important: amber,
}
const light: typeof vs = {
  ...vs,
  ...Object.fromEntries(Object.entries(LIGHT_OVERRIDES).map(([token, style]) => [token, { ...vs[token], ...style }])),
}

interface CodeBlockProps {
  language?: string
  children?: React.ReactNode
  code?: string
}

export default function CodeBlock({ language = 'bash', children, code }: CodeBlockProps) {
  const content = code || String(children || '').trim()
  const [isDark, setIsDark] = useState(true) // Default to dark for consistency until hydration

  useEffect(() => {
    // Function to check theme
    const checkTheme = () => {
      const theme = document.documentElement.getAttribute('data-theme')
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setIsDark(theme === 'dark' || (!theme && prefersDark))
    }

    // Initial check
    checkTheme()

    // Watch for attribute changes on <html>
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
          checkTheme()
        }
      }
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    return () => observer.disconnect()
  }, [])

  return (
    <div className="code-block-frame">
      <SyntaxHighlighter
        language={language}
        style={isDark ? vscDarkPlus : light}
        customStyle={{ margin: 0, padding: '1rem', overflowX: 'auto', fontSize: 'inherit' }}
        codeTagProps={{ className: 'code-block-frame__code' }}
        wrapLines={true}
      >
        {content}
      </SyntaxHighlighter>
    </div>
  )
}