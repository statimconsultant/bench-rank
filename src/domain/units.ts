export type Unit = 'kg' | 'lb'

export const KG_PER_LB = 0.45359237
export const STEP: Record<Unit, number> = { kg: 2.5, lb: 5 }

/** 表示用の丸めで使う許容値(表示桁にそろえた後の値に対して) */
const DISPLAY_EPS = 1e-6

export const toKg = (value: number, unit: Unit): number =>
  unit === 'kg' ? value : value * KG_PER_LB

export const fromKg = (kg: number, unit: Unit): number =>
  unit === 'kg' ? kg : kg / KG_PER_LB

const floorTo = (v: number, digits: number) => {
  const f = 10 ** digits
  return Math.floor(v * f + DISPLAY_EPS) / f
}
const ceilTo = (v: number, digits: number) => {
  const f = 10 ** digits
  return Math.ceil(v * f - DISPLAY_EPS) / f
}

/**
 * 実測重量(MAX・過去最高・目標・体重)の表示。
 * 小数第2位で切り捨てる。四捨五入だと 59.999kg が「60」と表示されるのに
 * ランクは60kg未満、という食い違いが起きるため。
 */
export const formatWeight = (kg: number, unit: Unit): string =>
  String(floorTo(fromKg(kg, unit), 2))

/**
 * 基準重量の表示値。lbは小数第1位に切り上げるので、
 * 表示どおりの値を入力すれば必ず基準に届く。
 */
export const thresholdValue = (kg: number, unit: Unit): number =>
  unit === 'kg' ? kg : ceilTo(fromKg(kg, unit), 1)

export const formatThreshold = (kg: number, unit: Unit): string =>
  unit === 'kg' ? String(kg) : thresholdValue(kg, unit).toFixed(1)

/** 「あと◯」の表示。切り上げるので、表示分を足せば必ず届く */
export const formatRemaining = (kg: number, unit: Unit): string =>
  String(ceilTo(fromKg(kg, unit), unit === 'kg' ? 2 : 1))

/** 増減の表示(符号付き) */
export function formatDelta(deltaKg: number, unit: Unit): string {
  const v = Math.round(fromKg(deltaKg, unit) * 100) / 100
  if (v === 0) return '±0'
  return v > 0 ? `+${v}` : `−${Math.abs(v)}`
}
