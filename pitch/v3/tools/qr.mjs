import QR from 'qrcode'
import { writeFileSync } from 'node:fs'
const svg = await QR.toString('https://hi-lite.54-251-104-130.sslip.io/', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#2b2350', light: '#0000' } })
writeFileSync(new URL('../src/assets/qr.svg', import.meta.url), svg)
console.log('qr ok', svg.length)
