import { isValidDateString, todayString } from './date'
import type { LiftRecord } from './records'
import type { Unit } from './units'
import { MAX_ENTRIES, MAX_REPS, MAX_SETS, isValidCount, type SetEntry, type Workout } from './workouts'

export const STORAGE_KEY = 'bench-press-rank:data'
export const APP_ID = 'bench-press-rank'
/** 1: MAX記録と設定 / 2: 練習記録(workouts)を追加 */
export const DATA_VERSION = 2
const MAX_RECORDS = 100_000

export interface Settings {
  unit: Unit
  goalKg: number | null
  bodyWeightKg: number | null
  sound: boolean
}

/** 保存するのは記録と設定だけ。ランクや回数などの派生値は保存しない */
export interface AppData {
  version: typeof DATA_VERSION
  records: LiftRecord[]
  /** 練習記録。ランクの計算には使わない */
  workouts: Workout[]
  settings: Settings
}

export const defaultSettings = (): Settings => ({
  unit: 'kg', goalKg: null, bodyWeightKg: null, sound: false,
})

export const emptyData = (unit: Unit = 'kg'): AppData => ({
  version: DATA_VERSION,
  records: [],
  workouts: [],
  settings: { ...defaultSettings(), unit },
})

export type ParseDataResult = { ok: true; data: AppData } | { ok: false; reason: string }

const fail = (reason: string): ParseDataResult => ({ ok: false, reason })
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isPositive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0

/** 不正があれば理由(文字列)を返す */
function parseWorkouts(raw: unknown, today: string): Workout[] | string {
  if (!Array.isArray(raw)) return '練習記録の一覧がありません。'
  if (raw.length > MAX_RECORDS) return '練習記録の件数が多すぎます。'
  const workouts: Workout[] = []
  const ids = new Set<string>()
  const seqs = new Set<number>()
  for (let i = 0; i < raw.length; i++) {
    const w: unknown = raw[i]
    const at = `${i + 1}件目の練習記録`
    if (!isObject(w)) return `${at}の形式が不正です。`
    const { id, date, seq } = w
    if (typeof id !== 'string' || id === '' || ids.has(id)) return `${at}のIDが不正か重複しています。`
    if (typeof date !== 'string' || !isValidDateString(date)) return `${at}の日付が不正です。`
    if (date > today) return `${at}の日付が未来になっています。`
    if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0 || seqs.has(seq)) {
      return `${at}の登録順が不正か重複しています。`
    }
    if (!Array.isArray(w.entries) || w.entries.length < 1 || w.entries.length > MAX_ENTRIES) {
      return `${at}の内容が不正です。`
    }
    const entries: SetEntry[] = []
    for (const e of w.entries as unknown[]) {
      if (!isObject(e) || !isPositive(e.weightKg) || !isValidCount(e.reps, MAX_REPS) || !isValidCount(e.sets, MAX_SETS)) {
        return `${at}の重量・回数・セット数が不正です。`
      }
      entries.push({ weightKg: e.weightKg, reps: e.reps, sets: e.sets })
    }
    ids.add(id)
    seqs.add(seq)
    workouts.push({ id, date, seq, entries })
  }
  return workouts
}

/** 1件でも不正があれば全体を拒否する(部分的な取り込みはしない) */
export function parseData(json: string, today: string = todayString()): ParseDataResult {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return fail('JSONとして読み込めません。')
  }
  if (!isObject(raw) || raw.app !== APP_ID) return fail('このアプリのバックアップファイルではありません。')
  // 版1(練習記録がない頃)の保存データとバックアップもそのまま読み込む
  if (raw.version !== 1 && raw.version !== DATA_VERSION) return fail(`対応していないデータのバージョンです(${String(raw.version)})。`)
  if (!Array.isArray(raw.records)) return fail('記録の一覧がありません。')
  if (raw.records.length > MAX_RECORDS) return fail('記録の件数が多すぎます。')

  const records: LiftRecord[] = []
  const ids = new Set<string>()
  const seqs = new Set<number>()
  for (let i = 0; i < raw.records.length; i++) {
    const r: unknown = raw.records[i]
    const at = `${i + 1}件目の記録`
    if (!isObject(r)) return fail(`${at}の形式が不正です。`)
    const { id, date, weightKg, seq } = r
    if (typeof id !== 'string' || id === '' || ids.has(id)) return fail(`${at}のIDが不正か重複しています。`)
    if (typeof date !== 'string' || !isValidDateString(date)) return fail(`${at}の日付が不正です。`)
    if (date > today) return fail(`${at}の日付が未来になっています。`)
    if (!isPositive(weightKg)) return fail(`${at}の重量が不正です。`)
    if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0 || seqs.has(seq)) {
      return fail(`${at}の登録順が不正か重複しています。`)
    }
    ids.add(id)
    seqs.add(seq)
    records.push({ id, date, weightKg, seq })
  }

  let workouts: Workout[] = []
  if (raw.version !== 1) {
    const result = parseWorkouts(raw.workouts, today)
    if (typeof result === 'string') return fail(result)
    workouts = result
  }

  const s = raw.settings
  if (!isObject(s)) return fail('設定がありません。')
  if (s.unit !== 'kg' && s.unit !== 'lb') return fail('記録単位の設定が不正です。')
  if (s.goalKg !== null && !isPositive(s.goalKg)) return fail('目標重量が不正です。')
  if (s.bodyWeightKg !== null && !isPositive(s.bodyWeightKg)) return fail('体重が不正です。')
  if (typeof s.sound !== 'boolean') return fail('効果音の設定が不正です。')

  return {
    ok: true,
    data: {
      version: DATA_VERSION,
      records,
      workouts,
      settings: { unit: s.unit, goalKg: s.goalKg, bodyWeightKg: s.bodyWeightKg, sound: s.sound },
    },
  }
}

export const serialize = (data: AppData): string => JSON.stringify({ app: APP_ID, ...data })

export const exportJson = (data: AppData, now: Date = new Date()): string =>
  JSON.stringify({ app: APP_ID, exportedAt: now.toISOString(), ...data }, null, 2)

export const backupFileName = (now: Date = new Date()): string =>
  `bench-rank-backup-${todayString(now)}.json`

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; data: AppData }
  /** 保存データが読めない。勝手に上書きせず、利用者に判断してもらう */
  | { status: 'corrupt'; raw: string; reason: string }
  | { status: 'unavailable' }

export function loadData(storage: Pick<Storage, 'getItem'>): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }
  if (raw === null) return { status: 'empty' }
  // 端末の日付を戻した場合でも自分のデータが読めなくならないよう、保存データは未来日付を許す
  const result = parseData(raw, '9999-12-31')
  return result.ok ? { status: 'ok', data: result.data } : { status: 'corrupt', raw, reason: result.reason }
}

/** 保存に成功したら true */
export function saveData(storage: Pick<Storage, 'setItem'>, data: AppData): boolean {
  try {
    storage.setItem(STORAGE_KEY, serialize(data))
    return true
  } catch {
    return false
  }
}
