import { BAR_WEIGHT_KG, CHALLENGER_INDEX, RANKS, STAR_STEP_KG, type Rank } from './ranks'

/** 小数の計算誤差の許容値(kg)。実際の重量差より桁違いに小さい */
export const EPSILON = 1e-7

export const reaches = (weightKg: number, thresholdKg: number): boolean =>
  weightKg >= thresholdKg - EPSILON

export function rankIndexOf(weightKg: number): number {
  for (let i = RANKS.length - 1; i > 0; i--) {
    if (reaches(weightKg, RANKS[i].minKg)) return i
  }
  return 0
}

export const rankOf = (weightKg: number): Rank => RANKS[rankIndexOf(weightKg)]

/** Challengerの星の数。Challenger未満は0 */
export function starsOf(weightKg: number): number {
  const base = RANKS[CHALLENGER_INDEX].minKg
  if (!reaches(weightKg, base)) return 0
  return Math.floor((weightKg - base + EPSILON) / STAR_STEP_KG)
}

/** 星の表示。多くても崩れないように、6個以上は「★×12」の形にする */
export const starsLabel = (count: number): string =>
  count <= 0 ? '' : count <= 5 ? '★'.repeat(count) : `★×${count}`

export interface Progress {
  /** 次の目標の種類 */
  kind: 'rank' | 'star'
  nextRank: Rank | null
  /** kind が star のとき、次に獲得する星の通算数 */
  nextStar: number | null
  fromKg: number
  toKg: number
  /** 0〜1 */
  ratio: number
  remainingKg: number
}

export function progressOf(weightKg: number): Progress {
  const index = rankIndexOf(weightKg)
  let fromKg: number
  let toKg: number
  let nextRank: Rank | null = null
  let nextStar: number | null = null

  if (index === CHALLENGER_INDEX) {
    const stars = starsOf(weightKg)
    fromKg = RANKS[index].minKg + stars * STAR_STEP_KG
    toKg = fromKg + STAR_STEP_KG
    nextStar = stars + 1
  } else {
    nextRank = RANKS[index + 1]
    fromKg = index === 0 ? BAR_WEIGHT_KG : RANKS[index].minKg
    toKg = nextRank.minKg
  }

  const ratio = Math.min(1, Math.max(0, (weightKg - fromKg) / (toKg - fromKg)))
  return {
    kind: nextRank ? 'rank' : 'star',
    nextRank,
    nextStar,
    fromKg,
    toKg,
    ratio,
    remainingKg: Math.max(0, toKg - weightKg),
  }
}
