import { starsLabel } from './rank'
import { RANKS, type Rank } from './ranks'
import { formatWeight, type Unit } from './units'

/**
 * シェア用画像に載せてよい情報はここに挙げたものだけ。
 * 体重・体重比・記録履歴は受け取らないので、画像に混ざることがない。
 */
export interface ShareSource {
  rankIndex: number
  weightKg: number
  stars: number
}

export interface ShareCard {
  rank: Rank
  /** 星がなければ空文字 */
  starsText: string
  /** 重量を隠すときは null */
  weight: { value: string; unit: Unit } | null
  fileName: string
}

export const SHARE_TITLE = 'BENCH RANK'
export const SHARE_FOOTER = ['非公式アプリ', 'Riot Games, Inc. とは関係ありません'] as const

export function shareCardOf(source: ShareSource, unit: Unit, showWeight: boolean): ShareCard {
  const rank = RANKS[source.rankIndex]
  return {
    rank,
    starsText: starsLabel(source.stars),
    weight: showWeight ? { value: formatWeight(source.weightKg, unit), unit } : null,
    // ファイル名にも重量は入れない
    fileName: `bench-rank-${rank.name.toLowerCase().replaceAll(' ', '-')}.png`,
  }
}
