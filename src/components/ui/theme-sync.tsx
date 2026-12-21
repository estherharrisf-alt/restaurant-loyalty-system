'use client'

import { useEffect } from 'react'
import { applyTheme, THEME_STORAGE_KEY } from '@/lib/theme'

/**
 * Keeps every open frame on the same theme. The presenter view embeds the phone and
 * the dashboard in iframes; a toggle in one fires a `storage` event in the others.
 */
export function ThemeSync() {
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY) return
      if (event.newValue === 'dark' || event.newValue === 'light') applyTheme(event.newValue)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  return null
}
