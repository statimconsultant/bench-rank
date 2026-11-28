import { describe, expect, it } from 'vitest'
import { CHALLENGER_INDEX, MASTER_INDEX, RANKS } from './ranks'
import { progressOf, rankOf, starsOf } from './rank'

// 仕様書の表を、実装とは独立にテスト側へ書き写したもの
const SPEC: [string, number][] = [
  ['Iron III', 40], ['Iron II', 45], ['Iron I', 50],
  ['Bronze IV', 52.5], ['Bronze III', 55], ['Bronze II', 57.5], ['Bronze I', 60],
  ['Silver IV', 62.5], ['Silver III', 65], ['Silver II', 67.5], ['Silver I', 70],
  ['Gold IV', 72.5], ['Gold III', 75], ['Gold II', 77.5], ['Gold I', 80],
  ['Platinum IV', 82.5], ['Platinum III', 85], ['Platinum II', 87.5], ['Platinum I', 90],
  ['Emerald IV', 92.5], ['Emerald III', 95], ['Emerald II', 97.5], ['Emerald I', 100],
  ['Diamond IV', 102.5], ['Diamond III', 105], ['Diamond II', 107.5], ['Diamond I', 110],
  ['Master', 112.5], ['Grandmaster', 117.5], ['Challenger', 122.5],
]

describe('ランク表', () => {
  it('仕様どおりの31ランクが順番に並ぶ', () => {
    expect(RANKS).toHaveLength(31)
    expect(RANKS[0].name).toBe('Iron IV')
    expect(RANKS.slice(1).map((r) => [r.name, r.minKg])).toEqual(SPEC)
    expect(RANKS[MASTER_INDEX].name).toBe('Master')
    expect(RANKS[CHALLENGER_INDEX].name).toBe('Challenger')
  })
})

describe('各ランクの境界値', () => {
  it.each(SPEC)('%s: %skg ちょうどで到達し、直下は1つ下', (name, kg) => {
    const index = RANKS.findIndex((r) => r.name === name)
    expect(rankOf(kg).name).toBe(name)
    expect(rankOf(kg + 0.01).name).toBe(name)
    expect(rankOf(kg - 0.01).index).toBe(index - 1)
  })

  it('Iron IVは40kg未満', () => {
    expect(rankOf(0.1).name).toBe('Iron IV')
    expect(rankOf(39.99).name).toBe('Iron IV')
  })

  it('半端な重量(61kg)はBronze I', () => {
    expect(rankOf(61).name).toBe('Bronze I')
  })

  it('計算誤差があっても基準ちょうどは下に落ちない', () => {
    expect(rankOf(59.99999999999999).name).toBe('Bronze I')
    expect(rankOf(122.49999999999999).name).toBe('Challenger')
  })
})

describe('Challengerの星', () => {
  it.each([
    [100, 0], [122.5, 0], [122.6, 0], [124.99, 0], [125, 1], [127.4, 1],
    [127.5, 2], [130, 3], [152.5, 12], [372.5, 100], [124.99999999999999, 1],
  ])('%skg は星%s', (kg, stars) => {
    expect(starsOf(kg)).toBe(stars)
  })

  it('次の星までの残りと進捗', () => {
    const p = progressOf(126)
    expect(p.kind).toBe('star')
    expect(p.nextStar).toBe(2)
    expect(p.remainingKg).toBeCloseTo(1.5)
    expect(p.ratio).toBeCloseTo(0.4)
  })

  it('星を取った直後の進捗は0', () => {
    expect(progressOf(125).ratio).toBeCloseTo(0)
    expect(progressOf(122.5).nextStar).toBe(1)
  })
})

describe('進捗バー', () => {
  it('現在ランクの基準から次の基準までの割合', () => {
    const p = progressOf(61)
    expect(p.nextRank?.name).toBe('Silver IV')
    expect(p.ratio).toBeCloseTo(0.4)
    expect(p.remainingKg).toBeCloseTo(1.5)
  })

  it('Iron IVは20kgから40kgまで。20kg未満は0%', () => {
    expect(progressOf(10).ratio).toBe(0)
    expect(progressOf(19.9).ratio).toBe(0)
    expect(progressOf(20).ratio).toBe(0)
    expect(progressOf(30).ratio).toBeCloseTo(0.5)
    expect(progressOf(30).remainingKg).toBeCloseTo(10)
  })
})
