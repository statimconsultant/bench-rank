import { useId, useRef, useState, type FormEvent } from 'react'
import { todayString, validateRecordDate } from '../domain/date'
import { isExtreme, parsePositiveNumber } from '../domain/input'
import { formatWeight, toKg, type Unit } from '../domain/units'
import { MAX_ENTRIES, MAX_REPS, MAX_SETS, parseCount, type SetEntry, type Workout } from '../domain/workouts'
import { ConfirmDialog } from './Modal'
import { Button } from './ui'
import { WeightField } from './WeightForm'

interface Row {
  key: number
  weight: string
  reps: string
  sets: string
  /** 修正前の値。重量欄を変えていなければ、換算でずれないように元の値を使う */
  original?: { text: string; kg: number }
}

interface Errors {
  weight: string | null
  reps: string | null
  sets: string | null
}

const noErrors: Errors = { weight: null, reps: null, sets: null }

interface Value {
  date: string
  entries: SetEntry[]
}

function CountField({ label, value, error, onChange }: {
  label: string
  value: string
  error: string | null
  onChange: (v: string) => void
}) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="field-label">{label}</label>
      <input
        id={id} type="text" inputMode="numeric" autoComplete="off"
        className="input w-full text-center text-xl font-bold tabular-nums"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-rose-300">{error}</p>}
    </div>
  )
}

export function WorkoutForm({ unit, initial, submitLabel, onSubmit }: {
  unit: Unit
  initial?: Workout
  submitLabel: string
  onSubmit: (value: Value) => void
}) {
  const nextKey = useRef(0)
  const [rows, setRows] = useState<Row[]>(() =>
    initial
      ? initial.entries.map((e) => {
          const text = formatWeight(e.weightKg, unit)
          return { key: nextKey.current++, weight: text, reps: String(e.reps), sets: String(e.sets), original: { text, kg: e.weightKg } }
        })
      : [{ key: nextKey.current++, weight: '', reps: '', sets: '1' }],
  )
  const [errors, setErrors] = useState<Record<number, Errors>>({})
  const [date, setDate] = useState(initial?.date ?? todayString())
  const [dateError, setDateError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ value: Value; weights: string } | null>(null)
  const dateId = useId()

  const change = (key: number, field: keyof Errors, text: string) => {
    setRows((list) => list.map((r) => (r.key === key ? { ...r, [field]: text } : r)))
    setErrors((e) => (e[key] ? { ...e, [key]: { ...e[key], [field]: null } } : e))
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<number, Errors> = {}
    const entries: SetEntry[] = []
    const extremes: string[] = []

    for (const row of rows) {
      const weight = parsePositiveNumber(row.weight)
      const reps = parseCount(row.reps, '回数', MAX_REPS)
      const sets = parseCount(row.sets, 'セット数', MAX_SETS)
      if (!weight.ok || !reps.ok || !sets.ok) {
        nextErrors[row.key] = {
          weight: weight.ok ? null : weight.reason,
          reps: reps.ok ? null : reps.reason,
          sets: sets.ok ? null : sets.reason,
        }
        continue
      }
      const unchanged = row.original?.text === row.weight
      entries.push({
        weightKg: unchanged ? row.original!.kg : toKg(weight.value, unit),
        reps: reps.value,
        sets: sets.value,
      })
      if (!unchanged && isExtreme(weight.value, unit)) extremes.push(`${row.weight.trim()}${unit}`)
    }

    const dErr = validateRecordDate(date)
    setErrors(nextErrors)
    setDateError(dErr)
    if (dErr || entries.length !== rows.length) return
    const value = { date, entries }
    if (extremes.length > 0) setPending({ value, weights: extremes.join('、') })
    else onSubmit(value)
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-xs leading-relaxed text-slate-400">
          普段の練習の記録です。ランク・現在のMAX・過去最高・推移グラフには反映されません。
        </p>
        <div>
          <label htmlFor={dateId} className="field-label">日付</label>
          <input
            id={dateId} type="date" className="input w-full" value={date} max={todayString()}
            onChange={(e) => {
              setDate(e.target.value)
              setDateError(null)
            }}
          />
          {dateError && <p role="alert" className="mt-2 text-sm text-rose-300">{dateError}</p>}
        </div>

        {rows.map((row, i) => {
          const rowErrors = errors[row.key] ?? noErrors
          return (
            <fieldset key={row.key} className="set-row" data-testid="set-row">
              <legend className="px-1 text-xs font-bold text-amber-200">内容 {i + 1}</legend>
              <div className="space-y-3">
                <WeightField
                  label="重量"
                  value={row.weight}
                  unit={unit}
                  startValue={unit === 'kg' ? 20 : 45}
                  error={rowErrors.weight}
                  onChange={(v) => change(row.key, 'weight', v)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <CountField label="回数" value={row.reps} error={rowErrors.reps} onChange={(v) => change(row.key, 'reps', v)} />
                  <CountField label="セット数" value={row.sets} error={rowErrors.sets} onChange={(v) => change(row.key, 'sets', v)} />
                </div>
                {rows.length > 1 && (
                  <div className="text-right">
                    <Button className="btn-small !text-rose-300" onClick={() => setRows((list) => list.filter((r) => r.key !== row.key))}>
                      内容{i + 1}を外す
                    </Button>
                  </div>
                )}
              </div>
            </fieldset>
          )
        })}

        {rows.length < MAX_ENTRIES && (
          <Button
            className="w-full"
            // 直前の内容を引き継ぐので、重量や回数だけ変えれば入力できる
            onClick={() => setRows((list) => [...list, { ...list[list.length - 1], key: nextKey.current++, original: list[list.length - 1].original }])}
          >
            ＋ 重量・回数の違うセットを追加
          </Button>
        )}
        <Button type="submit" variant="primary" className="w-full">{submitLabel}</Button>
      </form>
      {pending && (
        <ConfirmDialog
          title="重量の確認"
          message={<><strong className="text-xl text-amber-200">{pending.weights}</strong> はとても大きい値です。入力ミスではありませんか?</>}
          confirmLabel="この値で保存"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            const { value } = pending
            setPending(null)
            onSubmit(value)
          }}
        />
      )}
    </>
  )
}
