/** シェア用画像を端末内のCanvasで作る(外部への送信はしないので、オフラインでも作れる) */
import { SHARE_FOOTER, SHARE_TITLE, type ShareCard } from './domain/share'

export const SHARE_WIDTH = 1080
export const SHARE_HEIGHT = 1350

const SERIF = 'Cinzel, Georgia, serif'
const SANS = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('紋章を読み込めませんでした'))
    image.src = src
  })
}

/** 幅に収まるまで文字を小さくして描く */
function fitText(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, font: (s: number) => string, maxWidth = 960) {
  let s = size
  ctx.font = font(s)
  while (ctx.measureText(text).width > maxWidth && s > 24) ctx.font = font((s -= 4))
  ctx.fillText(text, SHARE_WIDTH / 2, y)
}

export async function renderShareImage(card: ShareCard, emblem: SVGSVGElement): Promise<Blob> {
  // 読み込み前に描くと別の書体になる。失敗しても代わりの書体で続ける
  await document.fonts?.load(`700 100px Cinzel`).catch(() => {})
  const svg = new XMLSerializer().serializeToString(emblem)
  const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)

  const canvas = document.createElement('canvas')
  canvas.width = SHARE_WIDTH
  canvas.height = SHARE_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('画像を作成できない環境です')
  const { colors } = card.rank.tier
  const center = SHARE_WIDTH / 2

  ctx.fillStyle = '#05070f'
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT)
  const glow = ctx.createRadialGradient(center, 500, 0, center, 500, 720)
  glow.addColorStop(0, `${colors.main}66`)
  glow.addColorStop(0.55, `${colors.dark}33`)
  glow.addColorStop(1, '#05070f00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT)

  ctx.strokeStyle = colors.main
  ctx.lineWidth = 6
  ctx.strokeRect(36, 36, SHARE_WIDTH - 72, SHARE_HEIGHT - 72)
  ctx.strokeStyle = `${colors.light}55`
  ctx.lineWidth = 2
  ctx.strokeRect(54, 54, SHARE_WIDTH - 108, SHARE_HEIGHT - 108)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#fdf0c4'
  fitText(ctx, SHARE_TITLE, 140, 60, (s) => `700 ${s}px ${SERIF}`)

  // 重量を隠すときは紋章を下げて、中央に寄せる
  const emblemSize = 720
  const offset = card.weight ? 0 : 70
  ctx.drawImage(image, center - emblemSize / 2, 160 + offset, emblemSize, emblemSize)

  ctx.shadowColor = '#000'
  ctx.shadowBlur = 18
  ctx.fillStyle = colors.light
  fitText(ctx, card.rank.name.toUpperCase(), 962 + offset, 108, (s) => `700 ${s}px ${SERIF}`)
  if (card.starsText) {
    ctx.fillStyle = '#ffd966'
    fitText(ctx, card.starsText, 1036 + offset, 60, (s) => `700 ${s}px ${SANS}`)
  }
  if (card.weight) {
    ctx.fillStyle = '#ffffff'
    fitText(ctx, `${card.weight.value} ${card.weight.unit}`, 1170, 120, (s) => `900 ${s}px ${SANS}`)
  }
  ctx.shadowBlur = 0

  ctx.fillStyle = '#c3cde0'
  fitText(ctx, SHARE_FOOTER.join(' ・ '), 1264, 32, (s) => `400 ${s}px ${SANS}`, 920)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('画像を作成できませんでした'))), 'image/png'),
  )
}
