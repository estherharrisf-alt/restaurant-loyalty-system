'use client'

import { useSyncExternalStore } from 'react'
import { readTheme, saveTheme, type Theme } from '@/lib/theme'
import { MoonIcon, SunIcon } from './icons'

function subscribe(onChange: () => void) {
  window.addEventListener('corex-theme', onChange)
  return () => window.removeEventListener('corex-theme', onChange)
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  // null on the server: the real theme is only known in the browser.
  const theme = useSyncExternalStore<Theme | null>(subscribe, readTheme, () => null)
  const isDark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={() => saveTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`border-line text-muted hover:text-ink hover:border-line-strong inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors ${className}`}
    >
      <span className={theme ? '' : 'invisible'} aria-hidden="true">
        {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      </span>
    </button>
  )
}
