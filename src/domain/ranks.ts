/**
 * ランクの名前・基準重量・色の唯一の定義場所。
 * 数値や色を変えるときは、このファイルだけを編集する。
 */

export type TierId =
  | 'iron' | 'bronze' | 'silver' | 'gold' | 'platinum'
  | 'emerald' | 'diamond' | 'master' | 'grandmaster' | 'challenger'

export interface Tier {
  id: TierId
  name: string
  /** 装飾の豪華さ(0〜9)。大きいほど翼や宝石が増える */
  level: number
  colors: { light: string; main: string; dark: string; gem: string }
}

export const TIERS: Record<TierId, Tier> = {
  iron: { id: 'iron', name: 'Iron', level: 0, colors: { light: '#bdb6b0', main: '#7d7672', dark: '#363230', gem: '#a5978d' } },
  bronze: { id: 'bronze', name: 'Bronze', level: 1, colors: { light: '#f3ba8d', main: '#b8733f', dark: '#552f15', gem: '#ee9450' } },
  silver: { id: 'silver', name: 'Silver', level: 2, colors: { light: '#f6fafe', main: '#a6b7ca', dark: '#47566a', gem: '#bfdcff' } },
  gold: { id: 'gold', name: 'Gold', level: 3, colors: { light: '#ffeda8', main: '#e0ac33', dark: '#6f4a0c', gem: '#ffcf3d' } },
  platinum: { id: 'platinum', name: 'Platinum', level: 4, colors: { light: '#cbfcf4', main: '#3fbfb2', dark: '#105252', gem: '#6ff5e4' } },
  emerald: { id: 'emerald', name: 'Emerald', level: 5, colors: { light: '#bcffd5', main: '#1fbf6a', dark: '#064a29', gem: '#35f78f' } },
  diamond: { id: 'diamond', name: 'Diamond', level: 6, colors: { light: '#dbeaff', main: '#5b8dff', dark: '#1b2a80', gem: '#8fd4ff' } },
  master: { id: 'master', name: 'Master', level: 7, colors: { light: '#f3d0ff', main: '#b04ae8', dark: '#44106a', gem: '#e07bff' } },
  grandmaster: { id: 'grandmaster', name: 'Grandmaster', level: 8, colors: { light: '#ffcbc5', main: '#e8423c', dark: '#650c11', gem: '#ff6a5c' } },
  challenger: { id: 'challenger', name: 'Challenger', level: 9, colors: { light: '#fff0b8', main: '#4fc8ff', dark: '#0a376e', gem: '#86f3ff' } },
}

export type Division = 'IV' | 'III' | 'II' | 'I' | null

export interface Rank {
  index: number
  tier: Tier
  division: Division
  name: string
  /** このランクに必要な最小MAX重量(kg)。最下位は0 */
  minKg: number
}

const TABLE: ReadonlyArray<readonly [TierId, Division, number]> = [
  ['iron', 'IV', 0], ['iron', 'III', 40], ['iron', 'II', 45], ['iron', 'I', 50],
  ['bronze', 'IV', 52.5], ['bronze', 'III', 55], ['bronze', 'II', 57.5], ['bronze', 'I', 60],
  ['silver', 'IV', 62.5], ['silver', 'III', 65], ['silver', 'II', 67.5], ['silver', 'I', 70],
  ['gold', 'IV', 72.5], ['gold', 'III', 75], ['gold', 'II', 77.5], ['gold', 'I', 80],
  ['platinum', 'IV', 82.5], ['platinum', 'III', 85], ['platinum', 'II', 87.5], ['platinum', 'I', 90],
  ['emerald', 'IV', 92.5], ['emerald', 'III', 95], ['emerald', 'II', 97.5], ['emerald', 'I', 100],
  ['diamond', 'IV', 102.5], ['diamond', 'III', 105], ['diamond', 'II', 107.5], ['diamond', 'I', 110],
  ['master', null, 112.5],
  ['grandmaster', null, 117.5],
  ['challenger', null, 122.5],
]

export const RANKS: readonly Rank[] = TABLE.map(([tierId, division, minKg], index) => {
  const tier = TIERS[tierId]
  return { index, tier, division, minKg, name: division ? `${tier.name} ${division}` : tier.name }
})

/** バーのみの重さ。最下位ランクの進捗バーの起点 */
export const BAR_WEIGHT_KG = 20
/** Challengerで星が1つ増える刻み */
export const STAR_STEP_KG = 2.5

export const CHALLENGER_INDEX = RANKS.length - 1
export const MASTER_INDEX = RANKS.findIndex((r) => r.tier.id === 'master')
