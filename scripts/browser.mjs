import { chromium } from 'playwright'
import { existsSync } from 'node:fs'

export function launch() {
  const executablePath =
    process.env.CHROME_PATH ||
    (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined)
  return chromium.launch({ headless: true, executablePath })
}
