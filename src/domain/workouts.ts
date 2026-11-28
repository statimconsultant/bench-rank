/**
 * 普段の練習記録(重量×回数×セット)。
 * ランク・過去最高・ランクアップ回数の計算には一切使わない(それらはMAX記録だけから計算する)。
 * 回数からMAXを推定することもしない。
 */
import { parsePositiveNumber } from './input'
import { createId, nextSeq } from './records'

export const MAX_ENTRIES = 30
export const MAX_REPS = 999
export const MAX_SETS = 99

export interface SetEntry {
  weightKg: number
  reps: number
  sets: number
}

export interface Workout {
  id: string
  /** 'YYYY-MM-DD' */
  date: string
  /** 登録した順番。同じ日の中の並び順に使う */
  seq: number
  /** 入力した順 */
  entries: SetEntry[]
}

/** 新しい順(日付 → 登録順) */
export const newestFirst = (workouts: readonly Workout[]): Workout[] =>
  [...workouts].sort((a, b) => (a.date === b.date ? b.seq - a.seq : a.date < b.date ? 1 : -1))

export function addWorkout(
  workouts: readonly Workout[],
  input: { date: string; entries: SetEntry[]; id?: string },
): Workout[] {
  return [...workouts, { id: input.id ?? createId(), date: input.date, entries: input.entries, seq: nextSeq(workouts) }]
}

export const updateWorkout = (
  workouts: readonly Workout[],
  id: string,
  patch: { date: string; entries: SetEntry[] },
): Workout[] => workouts.map((w) => (w.id === id ? { ...w, ...patch } : w))

export const deleteWorkout = (workouts: readonly Workout[], id: string): Workout[] =>
  workouts.filter((w) => w.id !== id)

export const totalsOf = (entries: readonly SetEntry[]): { sets: number; reps: number } =>
  entries.reduce(
    (t, e) => ({ sets: t.sets + e.sets, reps: t.reps + e.reps * e.sets }),
    { sets: 0, reps: 0 },
  )

export const isValidCount = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= max

export function parseCount(text: string, label: string, max: number): ReturnType<typeof parsePositiveNumber> {
  const result = parsePositiveNumber(text, label)
  if (!result.ok) return result
  return isValidCount(result.value, max)
    ? result
    : { ok: false, reason: `${label}は1〜${max}の整数で入力してください。` }
}
