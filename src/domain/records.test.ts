import { describe, expect, it } from 'vitest'
import {
  addRecord, celebrationForAdd, computeStats, deleteRecord, historyRows, updateRecord,
  type LiftRecord,
} from './records'
import { rankOf } from './rank'

function build(...entries: [string, number][]): LiftRecord[] {
  let records: LiftRecord[] = []
  entries.forEach(([date, weightKg], i) => {
    records = addRecord(records, { date, weightKg, id: `r${i}` }).records
  })
  return records
}

const rankName = (records: LiftRecord[]) => rankOf(computeStats(records).current!.weightKg).name

function celebrate(before: LiftRecord[], date: string, weightKg: number) {
  const { records, added } = addRecord(before, { date, weightKg, id: 'new' })
  return celebrationForAdd(before, records, added.id)
}

describe('現在のMAXと過去最高', () => {
  it('記録がなくても計算できる', () => {
    expect(computeStats([])).toMatchObject({ current: null, best: null, totalRankUps: 0, currentStars: 0 })
    expect(historyRows([])).toEqual([])
  })

  it('現在のMAXは日付が一番新しい記録。過去最高は別', () => {
    const s = computeStats(build(['2026-01-10', 80], ['2026-03-01', 70], ['2026-02-01', 90]))
    expect(s.current!.weightKg).toBe(70)
    expect(s.best!.weightKg).toBe(90)
  })

  it('同じ日は後から登録したものが現在のMAX', () => {
    expect(computeStats(build(['2026-01-10', 80], ['2026-01-10', 75])).current!.weightKg).toBe(75)
  })

  it('前回との差は日付順で1つ前の記録との差', () => {
    const rows = historyRows(build(['2026-01-10', 60], ['2026-03-10', 70], ['2026-02-10', 65]))
    expect(rows.map((r) => r.deltaKg)).toEqual([null, 5, 5])
  })

  it('配列の並び順に依存しない', () => {
    const records = build(['2026-01-10', 60], ['2026-01-10', 65], ['2026-02-10', 62.5])
    expect(computeStats([...records].reverse())).toEqual(computeStats(records))
  })
})

describe('累計ランクアップ回数', () => {
  it('一番古い記録は基準で0回', () => {
    expect(computeStats(build(['2026-01-01', 130])).totalRankUps).toBe(0)
  })

  it('2段階上がれば2回', () => {
    expect(computeStats(build(['2026-01-01', 60], ['2026-02-01', 65])).totalRankUps).toBe(2)
  })

  it('同じランク内の更新は数えない', () => {
    expect(computeStats(build(['2026-01-01', 60], ['2026-02-01', 62])).totalRankUps).toBe(0)
  })

  it('星は数えない', () => {
    expect(computeStats(build(['2026-01-01', 122.5], ['2026-02-01', 150])).totalRankUps).toBe(0)
    expect(computeStats(build(['2026-01-01', 117.5], ['2026-02-01', 150])).totalRankUps).toBe(1)
  })
})

describe('降格と再昇格', () => {
  const base = build(['2026-01-01', 60], ['2026-02-01', 70], ['2026-03-01', 55])

  it('降格しても回数は減らず、過去最高も残る', () => {
    const s = computeStats(base)
    expect(rankName(base)).toBe('Bronze III')
    expect(s.totalRankUps).toBe(4)
    expect(rankOf(s.best!.weightKg).name).toBe('Silver I')
  })

  it('過去の最高ランク以下への再昇格は加算しない', () => {
    const again = addRecord(base, { date: '2026-04-01', weightKg: 70 }).records
    expect(computeStats(again).totalRankUps).toBe(4)
    const higher = addRecord(again, { date: '2026-05-01', weightKg: 75 }).records
    expect(computeStats(higher).totalRankUps).toBe(6)
  })

  it('降格は演出なし', () => {
    expect(celebrate(base, '2026-04-01', 40)).toBeNull()
  })

  it('同じランクの更新は演出なし', () => {
    expect(celebrate(base, '2026-04-01', 56)).toBeNull()
  })

  it('到達済みランクへの再昇格は短い演出', () => {
    expect(celebrate(base, '2026-04-01', 65)).toMatchObject({ kind: 'again' })
    expect(celebrate(base, '2026-04-01', 70)).toMatchObject({ kind: 'again' })
  })

  it('過去最高を超えるランクは初昇格の演出', () => {
    expect(celebrate(base, '2026-04-01', 72.5)).toMatchObject({ kind: 'first' })
  })

  it('複数段階の昇格は1回にまとめ、到達した最高ランクを示す', () => {
    const c = celebrate(base, '2026-04-01', 91)!
    expect(c.rankIndex).toBe(rankOf(90).index)
    expect(c.weightKg).toBe(91)
  })

  it.each([112.5, 117.5, 122.5])('%skg への初昇格は特別な演出', (kg) => {
    expect(celebrate(base, '2026-04-01', kg)).toMatchObject({ kind: 'elite' })
  })

  it('Master以上でも再昇格は短い演出', () => {
    const h = build(['2026-01-01', 100], ['2026-02-01', 125], ['2026-03-01', 100])
    expect(celebrate(h, '2026-04-01', 125)).toMatchObject({ kind: 'again', stars: 1 })
  })

  it('星が増えるだけでは演出なし', () => {
    expect(celebrate(build(['2026-01-01', 122.5]), '2026-02-01', 130)).toBeNull()
  })

  it('初回登録は演出なし', () => {
    expect(celebrate([], '2026-01-01', 130)).toBeNull()
  })

  it('同じ日の後からの追加は現在のMAXを更新する', () => {
    expect(celebrate(build(['2026-01-01', 60]), '2026-01-01', 65)).toMatchObject({ kind: 'first' })
  })
})

describe('過去の日付の追加', () => {
  const base = build(['2026-02-01', 60], ['2026-03-01', 65])

  it('新しい記録があれば現在のランクは変わらず、演出もない', () => {
    const { records } = addRecord(base, { date: '2026-01-15', weightKg: 100 })
    expect(rankName(records)).toBe('Silver III')
    expect(computeStats(records).best!.weightKg).toBe(100)
    expect(celebrate(base, '2026-01-15', 100)).toBeNull()
  })

  it('累計回数は日付順で再計算される', () => {
    expect(computeStats(base).totalRankUps).toBe(2)
    // Iron III(40kg) → Bronze I → Silver III で、1 → 7 → 9 段目まで
    expect(computeStats(addRecord(base, { date: '2026-01-01', weightKg: 40 }).records).totalRankUps).toBe(8)
    expect(computeStats(addRecord(base, { date: '2026-01-01', weightKg: 100 }).records).totalRankUps).toBe(0)
  })

  it('過去の記録で到達済みになったランクへの昇格は再昇格扱い', () => {
    const withPast = addRecord(base, { date: '2026-01-15', weightKg: 100 }).records
    expect(celebrate(withPast, '2026-04-01', 90)).toMatchObject({ kind: 'again' })
  })
})

describe('修正と削除', () => {
  const base = build(['2026-01-01', 60], ['2026-02-01', 90], ['2026-03-01', 65])

  it('修正すると全ての値が再計算される', () => {
    const edited = updateRecord(base, 'r1', { date: '2026-02-01', weightKg: 62.5 })
    const s = computeStats(edited)
    expect(s.totalRankUps).toBe(2)
    expect(s.best!.weightKg).toBe(65)
  })

  it('日付の修正で現在のMAXが入れ替わる', () => {
    const edited = updateRecord(base, 'r1', { date: '2026-04-01', weightKg: 90 })
    expect(computeStats(edited).current!.weightKg).toBe(90)
    expect(edited.find((r) => r.id === 'r1')!.seq).toBe(base[1].seq)
  })

  it('削除すると全ての値が再計算される', () => {
    const s = computeStats(deleteRecord(base, 'r1'))
    expect(s.totalRankUps).toBe(2)
    expect(s.best!.weightKg).toBe(65)
  })

  it('最新を削除すると1つ前が現在のMAXになる', () => {
    expect(computeStats(deleteRecord(base, 'r2')).current!.weightKg).toBe(90)
  })

  it('全部削除しても壊れない', () => {
    const empty = ['r0', 'r1', 'r2'].reduce(deleteRecord, base)
    expect(computeStats(empty).current).toBeNull()
  })
})
