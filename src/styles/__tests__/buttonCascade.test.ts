import { describe, it, expect } from 'vitest'

/**
 * Regression guard for the New-button bug. A generic :hover rule must never
 * override a coloured variant's background.
 *
 * Vitest strips CSS imports (?raw returns ''), so the stylesheet is read from
 * disk. The file path is derived from import.meta.url, which needs no Node
 * typings and resolves relative to this test file.
 */
// The vitest config runs from the project root, so this path is stable.
const CSS_PATH = 'src/styles/index.css'
const css: string = await fetchCss(CSS_PATH)

async function fetchCss(path: string): Promise<string> {
  // Typed loosely: the app does not depend on @types/node.
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as {
    readFileSync: (p: string, enc: string) => string
  }
  return fs.readFileSync(path, 'utf8')
}

function ruleBody(selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = css.match(new RegExp(`(^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'm'))
  return m ? m[2] : null
}

describe('button cascade', () => {
  it('the stylesheet was actually loaded', () => {
    expect(css.length).toBeGreaterThan(1000)
    expect(css).toMatch(/\.btn-crystal\.btn-primary/)
  })

  it('primary keeps an emerald gradient on hover', () => {
    const body = ruleBody('.btn-crystal.btn-primary:hover:not(:disabled)')
    expect(body).not.toBeNull()
    expect(body).toMatch(/background-image/)
    expect(body).toMatch(/#63f0ae|#52e6a3|#85f7c4/i)
  })

  it('focus keeps a violet gradient on hover', () => {
    const body = ruleBody('.btn-crystal.btn-focus:hover:not(:disabled)')
    expect(body).not.toBeNull()
    expect(body).toMatch(/background-image/)
    expect(body).toMatch(/#9d91ff|#b9aeff|#7d6cf0/i)
  })

  it('the neutral hover rule is scoped and cannot match coloured variants', () => {
    expect(css).toMatch(/\.btn-crystal\.btn-neutral:hover:not\(:disabled\)/)
    expect(css).not.toMatch(/(^|\n)\.btn-crystal:hover:not\(:disabled\)/)
  })

  it('primary text stays dark for contrast', () => {
    expect(ruleBody('.btn-crystal.btn-primary')).toMatch(/color:\s*#06120c/i)
  })

  it('disabled buttons drop their glow and dim', () => {
    expect(css).toMatch(/\.btn-crystal:disabled\s*\{[^}]*opacity:\s*0\.4/)
  })
})
