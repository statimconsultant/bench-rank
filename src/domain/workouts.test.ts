import { describe, expect, it } from 'vitest'
import { addRecord, computeStats } from './records'
import { emptyData } from './storage'
import {
  MAX_REPS, MAX_SETS, addWorkout, deleteWorkout, newestFirst, parseCount, totalsOf, updateWorkout, type Workout,
} from './workouts'

const entry = (weightKg: number, reps = 5, sets = 3) => ({ weightKg, reps, sets })

function build(...items: [string, number][]): Workout[] {
  return items.reduce<Workout[]>((list, [date, kg], i) => addWorkout(list, { date, entries: [entry(kg)], id: `w${i}` }), [])
}

describe('練習記録', () => {
  it('新しい順に並ぶ。同じ日は後から登録したものが上', () => {
    const list = build(['2026-11-10', 50], ['2026-11-20', 55], ['2026-11-10', 60])
    expect(newestFirst(list).map((w) => w.id)).toEqual(['w1', 'w2', 'w0'])
  })

  it('修正しても登録順は変わらず、削除は指定の1件だけ', () => {
    const list = build(['2026-11-10', 50], ['2026-11-20', 55])
    const edited = updateWorkout(list, 'w0', { date: '2026-11-11', entries: [entry(52.5, 8, 2)] })
    expect(edited[0]).toMatchObject({ id: 'w0', seq: 1, date: '2026-11-11', entries: [entry(52.5, 8, 2)] })
    expect(deleteWorkout(edited, 'w0').map((w) => w.id)).toEqual(['w1'])
  })

  it('合計セット数と合計回数', () => {
    expect(totalsOf([entry(60, 10, 3), entry(65, 5, 2)])).toEqual({ sets: 5, reps: 40 })
  })

  it('MAXより重い練習記録があっても、ランク関係の値は変わらない', () => {
    const data = emptyData()
    data.records = addRecord(data.records, { date: '2026-11-01', weightKg: 60 }).records
    const before = computeStats(data.records)
    data.workouts = addWorkout(data.workouts, { date: '2026-11-20', entries: [entry(130, 3, 3)] })
    expect(computeStats(data.records)).toEqual(before)
  })

  it.each(['', '0', '-1', '2.5', 'abc', String(MAX_REPS + 1)])('回数 %j は保存できない', (text) => {
    expect(parseCount(text, '回数', MAX_REPS).ok).toBe(false)
  })

  it('回数とセット数は整数を受け付ける(全角も可)', () => {
    expect(parseCount('１０', '回数', MAX_REPS)).toEqual({ ok: true, value: 10 })
    expect(parseCount(String(MAX_SETS), 'セット数', MAX_SETS).ok).toBe(true)
    expect(parseCount(String(MAX_SETS + 1), 'セット数', MAX_SETS).ok).toBe(false)
  })
})
