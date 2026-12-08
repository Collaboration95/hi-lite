// Generates the close-slide QR as SVG (no network). node tools/qr.mjs
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const QR = require('./node_modules/qrcode')
const url = 'https://hi-lite.54-251-104-130.sslip.io/'
QR.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: '#2B2350', light: '#FFFFFF' } }, (e, svg) => { if (e) throw e; writeFileSync(new URL('../src/assets/qr.svg', import.meta.url), svg); console.log('qr ok', svg.length) })
