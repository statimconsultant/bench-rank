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
  /** 画面の文字や背景に使う色 */
  colors: { light: string; main: string; dark: string; gem: string }
  /** 紋章の色。金属の明るい順(white → shadow)と、中央の光(accent)、背後のオーラ(aura) */
  emblem: EmblemColors
}

export interface EmblemColors {
  white: string
  light: string
  main: string
  deep: string
  shadow: string
  accent: string
  aura: string
}

export const TIERS: Record<TierId, Tier> = {
  iron: { id: 'iron', name: 'Iron', level: 0, colors: { light: '#bdb6b0', main: '#7d7672', dark: '#363230', gem: '#a5978d' },
    emblem: { white: '#f4efea', light: '#cfc6be', main: '#8b8079', deep: '#4a433f', shadow: '#211d1c', accent: '#ff9a62', aura: '#9d8a7e' } },
  bronze: { id: 'bronze', name: 'Bronze', level: 1, colors: { light: '#f3ba8d', main: '#b8733f', dark: '#552f15', gem: '#ee9450' },
    emblem: { white: '#ffeadb', light: '#f5b585', main: '#c0723a', deep: '#6e3a17', shadow: '#2b1407', accent: '#ff8a3d', aura: '#d9772f' } },
  silver: { id: 'silver', name: 'Silver', level: 2, colors: { light: '#f6fafe', main: '#a6b7ca', dark: '#47566a', gem: '#bfdcff' },
    emblem: { white: '#ffffff', light: '#dde8f4', main: '#97abc2', deep: '#52657d', shadow: '#1e2938', accent: '#8fc4ff', aura: '#a9c8ee' } },
  gold: { id: 'gold', name: 'Gold', level: 3, colors: { light: '#ffeda8', main: '#e0ac33', dark: '#6f4a0c', gem: '#ffcf3d' },
    emblem: { white: '#fffbe3', light: '#ffe27a', main: '#e3a51f', deep: '#8a5405', shadow: '#331c00', accent: '#ffcf2e', aura: '#ffb300' } },
  platinum: { id: 'platinum', name: 'Platinum', level: 4, colors: { light: '#cbfcf4', main: '#3fbfb2', dark: '#105252', gem: '#6ff5e4' },
    emblem: { white: '#f0fffc', light: '#a9f5e9', main: '#2fb3a6', deep: '#12665f', shadow: '#042a29', accent: '#5cffe8', aura: '#2ee6d0' } },
  emerald: { id: 'emerald', name: 'Emerald', level: 5, colors: { light: '#bcffd5', main: '#1fbf6a', dark: '#064a29', gem: '#35f78f' },
    emblem: { white: '#eefff4', light: '#9dfbc0', main: '#16b45e', deep: '#076333', shadow: '#022815', accent: '#4dff9a', aura: '#18e07a' } },
  diamond: { id: 'diamond', name: 'Diamond', level: 6, colors: { light: '#c9f6ff', main: '#4fc8ff', dark: '#0a376e', gem: '#86f3ff' },
    emblem: { white: '#ffffff', light: '#c9f6ff', main: '#2fb7f5', deep: '#0b58ad', shadow: '#04193f', accent: '#5cf2ff', aura: '#19c8ff' } },
  master: { id: 'master', name: 'Master', level: 7, colors: { light: '#f3d0ff', main: '#b04ae8', dark: '#44106a', gem: '#e07bff' },
    emblem: { white: '#fdf2ff', light: '#e9b8ff', main: '#a63fe0', deep: '#5a1590', shadow: '#20053a', accent: '#e56bff', aura: '#b43cff' } },
  grandmaster: { id: 'grandmaster', name: 'Grandmaster', level: 8, colors: { light: '#ffcbc5', main: '#e8423c', dark: '#650c11', gem: '#ff6a5c' },
    emblem: { white: '#fff2ef', light: '#ffb0a6', main: '#e03a33', deep: '#8a0f16', shadow: '#340306', accent: '#ff7a4d', aura: '#ff3b30' } },
  challenger: { id: 'challenger', name: 'Challenger', level: 9, colors: { light: '#e4ddff', main: '#7d5cff', dark: '#150c45', gem: '#ff7adf' },
    emblem: { white: '#fbf7ff', light: '#b9a4ff', main: '#3b2a9e', deep: '#181061', shadow: '#05031f', accent: '#ff6fd8', aura: '#6a3dff' } },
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
