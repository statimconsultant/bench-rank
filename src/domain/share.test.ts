import { describe, expect, it } from 'vitest'
import { starsLabel } from './rank'
import { addRecord, certificationOf, computeStats } from './records'
import { rankIndexOf } from './rank'
import { SHARE_FOOTER, shareCardOf } from './share'
import { toKg } from './units'

describe('ランク認定の内容', () => {
  it('記録がなければ何もない', () => {
    expect(certificationOf([])).toBeNull()
  })

  it('初回の記録のランク・重量・星を返し、累計ランクアップは0回のまま', () => {
    const { records } = addRecord([], { date: '2026-11-29', weightKg: 130 })
    expect(certificationOf(records)).toEqual({ rankIndex: rankIndexOf(130), weightKg: 130, stars: 3 })
    expect(computeStats(records).totalRankUps).toBe(0)
  })
})

describe('星の表示', () => {
  it.each([[0, ''], [1, '★'], [5, '★★★★★'], [6, '★×6'], [100, '★×100']])('%s個', (count, label) => {
    expect(starsLabel(count)).toBe(label)
  })
})

describe('シェア用画像に載せる内容', () => {
  const source = { rankIndex: rankIndexOf(130), weightKg: 130, stars: 3 }

  it('重量を表示する場合は、選んだ単位で表示する', () => {
    expect(shareCardOf(source, 'kg', true).weight).toEqual({ value: '130', unit: 'kg' })
    const lb = shareCardOf({ ...source, weightKg: toKg(290, 'lb') }, 'lb', true)
    expect(lb.weight).toEqual({ value: '290', unit: 'lb' })
  })

  it('重量を隠すと、重量はどの項目にも含まれない', () => {
    const card = shareCardOf({ rankIndex: rankIndexOf(61), weightKg: 61, stars: 0 }, 'kg', false)
    expect(card.weight).toBeNull()
    expect(card.fileName).toBe('bench-rank-bronze-i.png')
    expect(JSON.stringify({ ...card, rank: card.rank.name })).not.toContain('61')
  })

  it('載せる項目はランク・星・重量・ファイル名だけ(体重や履歴はない)', () => {
    const extra = { ...source, bodyWeightKg: 68.4, records: [{ weightKg: 99.5 }] }
    const card = shareCardOf(extra, 'kg', true)
    expect(Object.keys(card).sort()).toEqual(['fileName', 'rank', 'starsText', 'weight'])
    expect(JSON.stringify(card)).not.toMatch(/68\.4|99\.5/)
    expect(card.starsText).toBe('★★★')
  })

  it('非公式の表記がある', () => {
    expect(SHARE_FOOTER.join('')).toContain('非公式アプリ')
  })
})
