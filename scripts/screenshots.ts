// HD screenshots per phase, light and dark.
// Usage: pnpm screenshots <phase> [--base http://localhost:3000]
// Phone: 390x844 @3x. Desktop: 1440x900 @2x, full page.
import { mkdir } from 'node:fs/promises'
import { chromium, type Browser, type Page } from '@playwright/test'
import { SCREENS } from './screens'

const args = process.argv.slice(2)
const phase = args[0]
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3000'

if (!phase || !SCREENS[phase]) {
  console.error(`Usage: pnpm screenshots <${Object.keys(SCREENS).join('|')}> [--base URL]`)
  process.exit(1)
}

const VIEWPORTS = {
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2 },
  laptop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
} as const

async function shoot(browser: Browser, theme: 'light' | 'dark') {
  const outDir = `screenshots/${phase.startsWith('production') || phase === 'final' ? phase : `phase-${phase}`}`
  await mkdir(outDir, { recursive: true })
  for (const kind of ['phone', 'tablet', 'laptop', 'desktop'] as const) {
    const shots = SCREENS[phase].filter((s) => s.device === kind)
    if (shots.length === 0) continue
    // One context per device and theme: the screens share a demo session, like a real visit.
    const context = await browser.newContext({
      ...VIEWPORTS[kind],
      baseURL: base,
      reducedMotion: 'reduce', // AI answers appear at once, so shots are repeatable
    })
    await context.addInitScript((t: string) => localStorage.setItem('corex-theme', t), theme)
    const page: Page = await context.newPage()
    for (const shot of shots) {
      await shot.run(page)
      if (shot.name.startsWith('_')) continue // setup step, no capture
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(250)
      const file = `${outDir}/${shot.name}-${theme}.png`
      await page.screenshot({
        path: file,
        fullPage: kind === 'desktop' || kind === 'tablet' || shot.fullPage === true,
      })
      console.log(file)
    }
    await context.close()
  }
}

async function main() {
  const browser = await chromium.launch()
  try {
    await shoot(browser, 'light')
    await shoot(browser, 'dark')
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
