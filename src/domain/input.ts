import { STEP, toKg, type Unit } from './units'

/** これを超える重量は入力ミスの可能性があるので、保存前に確認する */
export const EXTREME_KG = 250

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: string }

export function parsePositiveNumber(text: string, label = '重量'): ParseResult {
  // 全角数字・全角ピリオドは半角に直して受け付ける
  const s = text.normalize('NFKC').trim()
  if (s === '') return { ok: false, reason: `${label}が空欄です。数値を入力してください。` }
  if (/^[-−]\s*(\d+(\.\d*)?|\.\d+)$/.test(s)) {
    return { ok: false, reason: `${label}は0より大きい数値を入力してください。` }
  }
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) {
    return { ok: false, reason: `${label}は数値で入力してください(例:62.5)。` }
  }
  const value = Number(s)
  if (!Number.isFinite(value)) return { ok: false, reason: `${label}が大きすぎます。` }
  if (value <= 0) return { ok: false, reason: `${label}は0より大きい数値を入力してください。` }
  return { ok: true, value }
}

export const isExtreme = (value: number, unit: Unit): boolean => toKg(value, unit) > EXTREME_KG

/**
 * ＋－ボタンの計算。空欄などのときは起点の値をそのまま入れる。
 * 結果が0以下になる操作は無視する。
 */
export function stepValue(text: string, direction: 1 | -1, unit: Unit, startValue: number): string {
  const parsed = parsePositiveNumber(text)
  if (!parsed.ok) return String(startValue)
  const next = Math.round((parsed.value + direction * STEP[unit]) * 10000) / 10000
  return next > 0 ? String(next) : text
}
