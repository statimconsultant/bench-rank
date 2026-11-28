// ホーム画面用アイコン(オリジナルの盾+バーベル)を生成する: npm run icons
import { writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

/** scale を小さくすると周囲の余白が増える(maskable用) */
const icon = (scale, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="512" height="512">
<defs>
<linearGradient id="m" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#ffeda8"/><stop offset="0.5" stop-color="#e0ac33"/><stop offset="1" stop-color="#6f4a0c"/></linearGradient>
<radialGradient id="bg" cx="0.5" cy="0.42" r="0.7"><stop offset="0" stop-color="#1c2b5c"/><stop offset="1" stop-color="#05070f"/></radialGradient>
</defs>
<rect width="200" height="200" rx="${radius}" fill="url(#bg)"/>
<g transform="translate(100 100) scale(${scale}) translate(-100 -100)">
<path d="M56,58 L20,52 L42,76 L16,80 L44,96 L26,108 L60,120 Z M144,58 L180,52 L158,76 L184,80 L156,96 L174,108 L140,120 Z" fill="url(#m)"/>
<path d="M100,42 L148,60 L142,120 Q130,150 100,170 Q70,150 58,120 L52,60 Z" fill="url(#m)" stroke="#ffeda8" stroke-width="2"/>
<path d="M100,54 L137,68 L133,116 Q123,139 100,156 Q77,139 67,116 L63,68 Z" fill="#0a1024"/>
<g fill="url(#m)" stroke="#ffeda8" stroke-width="0.8">
<rect x="62" y="102" width="76" height="7" rx="2"/><rect x="72" y="87" width="9" height="37" rx="3"/><rect x="119" y="87" width="9" height="37" rx="3"/><rect x="64" y="93" width="7" height="25" rx="2.5"/><rect x="129" y="93" width="7" height="25" rx="2.5"/>
</g>
<path d="M100,88 L111,105.5 L100,123 L89,105.5 Z" fill="#8fd4ff" stroke="#fff" stroke-width="1.5"/>
<path d="M76,52 L73,24 L88,37 L100,12 L112,37 L127,24 L124,52 L100,43 Z" fill="url(#m)" stroke="#ffeda8" stroke-width="1.5"/>
</g>
</svg>`

const png = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()

writeFileSync('public/icon.svg', icon(1, 36))
writeFileSync('public/pwa-192.png', png(icon(1, 36), 192))
writeFileSync('public/pwa-512.png', png(icon(1, 36), 512))
writeFileSync('public/pwa-maskable-512.png', png(icon(0.76, 0), 512))
writeFileSync('public/apple-touch-icon.png', png(icon(0.9, 0), 180))
console.log('icons written to public/')
