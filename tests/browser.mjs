import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
const cache = process.env.HOME + '/.cache/ms-playwright'
const exe = existsSync(cache)
  ? readdirSync(cache)
      .filter((x) => x.startsWith('chromium_headless_shell-'))
      .map((x) => cache + '/' + x + '/chrome-headless-shell-linux64/chrome-headless-shell')
      .find(existsSync)
  : undefined
export const launchBrowser = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? exe })
