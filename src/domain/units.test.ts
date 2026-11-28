import { describe, expect, it } from 'vitest'
import { RANKS } from './ranks'
import { rankIndexOf, starsOf } from './rank'
import {
  KG_PER_LB, formatRemaining, formatThreshold, formatWeight, fromKg, toKg,
} from './units'
import { isExtreme, parsePositiveNumber, stepValue } from './input'
import { validateRecordDate } from './date'

describe('lb換算', () => {
  it('1lb = 0.45359237kg', () => {
    expect(KG_PER_LB).toBe(0.45359237)
    expect(toKg(1, 'lb')).toBe(0.45359237)
  })

  it.each(RANKS.slice(1).map((r) => [r.name, r.index, r.minKg] as const))(
    '%s: lb表示の基準値を入力するとそのランクになる',
    (_name, index, minKg) => {
      const shown = formatThreshold(minKg, 'lb')
      expect(shown).toMatch(/^\d+\.\d$/)
      expect(rankIndexOf(toKg(Number(shown), 'lb'))).toBe(index)
      // 切り上げなので、0.1lb少ないと届かない
      expect(rankIndexOf(toKg(Number(shown) - 0.1, 'lb'))).toBe(index - 1)
    },
  )

  it('lbで入力した値は往復しても同じ表示になる(0.01〜1000lb)', () => {
    const broken: number[] = []
    for (let i = 1; i <= 100000; i++) {
      const lb = i / 100
      if (formatWeight(toKg(lb, 'lb'), 'lb') !== String(lb)) broken.push(lb)
    }
    expect(broken).toEqual([])
  })

  it('kgで入力した値は往復しても同じ表示になる(0.01〜400kg)', () => {
    const broken: number[] = []
    for (let i = 1; i <= 40000; i++) {
      const kg = i / 100
      if (formatWeight(kg, 'kg') !== String(kg)) broken.push(kg)
      if (Math.abs(toKg(fromKg(kg, 'lb'), 'lb') - kg) > 1e-10) broken.push(kg)
    }
    expect(broken).toEqual([])
  })

  it('kgを計算で往復させても基準ちょうどは下のランクにならない', () => {
    for (const r of RANKS.slice(1)) {
      expect(rankIndexOf(toKg(fromKg(r.minKg, 'lb'), 'lb'))).toBe(r.index)
    }
  })

  it('星はkg基準。lb表示の星の基準値を入力すれば星が増える', () => {
    for (let s = 1; s <= 40; s++) {
      const kg = 122.5 + 2.5 * s
      expect(starsOf(toKg(Number(formatThreshold(kg, 'lb')), 'lb'))).toBe(s)
    }
  })

  it('「あと◯」の分を足せば必ず届く', () => {
    for (const lb of [100, 135, 222.22, 225.97]) {
      const kg = toKg(lb, 'lb')
      const next = RANKS[rankIndexOf(kg) + 1]
      const remaining = Number(formatRemaining(next.minKg - kg, 'lb'))
      expect(rankIndexOf(toKg(lb + remaining, 'lb'))).toBeGreaterThanOrEqual(next.index)
    }
  })

  it('基準未満の値が、基準に達したように表示されない', () => {
    expect(formatWeight(59.999, 'kg')).toBe('59.99')
    expect(formatRemaining(0.001, 'kg')).toBe('0.01')
  })
})

describe('重量入力の検証', () => {
  it.each(['', '   ', '0', '0.0', '-5', 'abc', '60kg', '1e3', '1,000', '6 0', 'NaN', 'Infinity', '9'.repeat(400)])(
    '%j は保存できず、理由が返る',
    (text) => {
      const r = parsePositiveNumber(text)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.reason.length).toBeGreaterThan(0)
    },
  )

  it('半端な値は丸めない。全角数字も受け付ける', () => {
    expect(parsePositiveNumber('61.234')).toEqual({ ok: true, value: 61.234 })
    expect(parsePositiveNumber(' ６１．５ ')).toEqual({ ok: true, value: 61.5 })
  })

  it('極端に大きい値を判定する', () => {
    expect(isExtreme(250, 'kg')).toBe(false)
    expect(isExtreme(250.5, 'kg')).toBe(true)
    expect(isExtreme(500, 'lb')).toBe(false)
    expect(isExtreme(600, 'lb')).toBe(true)
  })

  it('＋－はkgで2.5、lbで5刻み', () => {
    expect(stepValue('61', 1, 'kg', 20)).toBe('63.5')
    expect(stepValue('61', -1, 'kg', 20)).toBe('58.5')
    expect(stepValue('135', 1, 'lb', 45)).toBe('140')
    expect(stepValue('', 1, 'kg', 60)).toBe('60')
    expect(stepValue('2', -1, 'kg', 20)).toBe('2')
  })

  it('未来の日付と存在しない日付は不可', () => {
    expect(validateRecordDate('2026-11-28', '2026-11-28')).toBeNull()
    expect(validateRecordDate('2026-11-29', '2026-11-28')).not.toBeNull()
    expect(validateRecordDate('2026-02-30', '2026-11-28')).not.toBeNull()
    expect(validateRecordDate('', '2026-11-28')).not.toBeNull()
  })
})
