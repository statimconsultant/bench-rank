import { describe, expect, it } from 'vitest'
import {
  STORAGE_KEY, emptyData, exportJson, loadData, parseData, saveData, type AppData,
} from './storage'
import { addRecord, computeStats } from './records'
import { addWorkout } from './workouts'
import { toKg } from './units'

function sample(): AppData {
  const data = emptyData('lb')
  data.records = addRecord(data.records, { date: '2026-01-01', weightKg: toKg(225.5, 'lb'), id: 'a' }).records
  data.records = addRecord(data.records, { date: '2026-02-01', weightKg: 61, id: 'b' }).records
  data.workouts = addWorkout(data.workouts, { date: '2026-02-03', id: 'w1', entries: [{ weightKg: toKg(135, 'lb'), reps: 10, sets: 3 }, { weightKg: 55, reps: 8, sets: 1 }] })
  data.settings = { unit: 'lb', goalKg: 100, bodyWeightKg: 68.4, sound: true }
  return data
}

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  }
}

describe('バックアップ', () => {
  it('エクスポートした内容をインポートすると完全に一致する', () => {
    const data = sample()
    const result = parseData(exportJson(data), '2026-11-28')
    expect(result).toEqual({ ok: true, data })
    if (result.ok) expect(computeStats(result.data.records)).toEqual(computeStats(data.records))
  })

  it('バージョン番号を含み、派生値は含まない', () => {
    const json = JSON.parse(exportJson(sample()))
    expect(json.version).toBe(2)
    expect(Object.keys(json).sort()).toEqual(['app', 'exportedAt', 'records', 'settings', 'version', 'workouts'])
  })

  const mutate = (fn: (o: any) => void) => {
    const o = JSON.parse(exportJson(sample()))
    fn(o)
    return JSON.stringify(o)
  }

  it.each<[string, string]>([
    ['JSONでない', '{oops'],
    ['空文字', ''],
    ['配列', '[]'],
    ['null', 'null'],
    ['別アプリ', mutate((o) => (o.app = 'other'))],
    ['未知のバージョン', mutate((o) => (o.version = 3))],
    ['版2なのに練習記録がない', mutate((o) => delete o.workouts)],
    ['練習記録がnull', mutate((o) => (o.workouts[0] = null))],
    ['練習の内容が空', mutate((o) => (o.workouts[0].entries = []))],
    ['練習の重量が0', mutate((o) => (o.workouts[0].entries[0].weightKg = 0))],
    ['回数が小数', mutate((o) => (o.workouts[0].entries[0].reps = 2.5))],
    ['回数が0', mutate((o) => (o.workouts[0].entries[0].reps = 0))],
    ['セット数が多すぎる', mutate((o) => (o.workouts[0].entries[0].sets = 100))],
    ['練習の日付が未来', mutate((o) => (o.workouts[0].date = '2026-11-30'))],
    ['記録がない', mutate((o) => delete o.records)],
    ['記録がnull', mutate((o) => (o.records[0] = null))],
    ['重量が0', mutate((o) => (o.records[0].weightKg = 0))],
    ['重量が文字列', mutate((o) => (o.records[1].weightKg = '60'))],
    ['存在しない日付', mutate((o) => (o.records[0].date = '2026-02-30'))],
    ['未来の日付', mutate((o) => (o.records[0].date = '2026-11-29'))],
    ['IDの重複', mutate((o) => (o.records[1].id = 'a'))],
    ['登録順の重複', mutate((o) => (o.records[1].seq = 1))],
    ['設定がない', mutate((o) => delete o.settings)],
    ['単位が不正', mutate((o) => (o.settings.unit = 'g'))],
    ['目標が負', mutate((o) => (o.settings.goalKg = -1))],
    ['体重が文字列', mutate((o) => (o.settings.bodyWeightKg = 'x'))],
    ['効果音が不正', mutate((o) => (o.settings.sound = 'yes'))],
  ])('不正なファイル(%s)は拒否する', (_label, json) => {
    const result = parseData(json, '2026-11-28')
    expect(result.ok).toBe(false)
  })
})

describe('版1のデータ(練習記録がない頃)', () => {
  // 最初の公開版が実際に書き出していた形式
  const v1 = '{"app":"bench-press-rank","version":1,"records":[{"id":"a","date":"2026-11-01","weightKg":61,"seq":1},{"id":"b","date":"2026-11-20","weightKg":65,"seq":2}],"settings":{"unit":"kg","goalKg":80,"bodyWeightKg":null,"sound":true}}'

  it('記録と設定を変えずに読み込み、練習記録は空になる', () => {
    const result = parseData(v1, '2026-11-29')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.version).toBe(2)
    expect(result.data.records).toEqual(JSON.parse(v1).records)
    expect(result.data.settings).toEqual(JSON.parse(v1).settings)
    expect(result.data.workouts).toEqual([])
  })

  it('端末の保存データも読み込め、読むだけでは書き換えない', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, v1)
    const result = loadData(storage)
    expect(result.status).toBe('ok')
    expect(storage.getItem(STORAGE_KEY)).toBe(v1)
    if (result.status !== 'ok') return
    saveData(storage, result.data)
    expect(loadData(storage)).toEqual(result)
  })
})

describe('LocalStorage', () => {
  it('保存して読み込める', () => {
    const storage = memoryStorage()
    expect(loadData(storage)).toEqual({ status: 'empty' })
    expect(saveData(storage, sample())).toBe(true)
    expect(loadData(storage)).toEqual({ status: 'ok', data: sample() })
  })

  it('壊れたデータは corrupt として返し、上書きしない', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, '{broken')
    expect(loadData(storage)).toMatchObject({ status: 'corrupt', raw: '{broken' })
    expect(storage.getItem(STORAGE_KEY)).toBe('{broken')
  })

  it('保存や読み込みに失敗しても例外を投げない', () => {
    const throwing = () => {
      throw new Error('quota')
    }
    expect(saveData({ setItem: throwing }, sample())).toBe(false)
    expect(loadData({ getItem: throwing })).toEqual({ status: 'unavailable' })
  })
})
