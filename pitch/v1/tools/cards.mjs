// Screenshot appendix cards (not in export stills): node pitch/v1/tools/cards.mjs <outdir> 2 3 …
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const req = createRequire(process.cwd() + '/x.js')
const m = await import(pathToFileURL(req.resolve('playwright-core')).href); const chromium = m.chromium ?? m.default?.chromium
const [out, ...cards] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const p = await b.newPage({ viewport: { width: 1920, height: 1144 } })
for (const c of cards) {
  await p.goto(pathToFileURL(process.cwd() + '/pitch/v1/index.html').href + '#12.' + c)
  await p.waitForTimeout(1200)
  await p.locator('#stage').screenshot({ path: `${out}/card-${c}.png` })
}
await b.close()
