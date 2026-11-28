import { useId, useState, type FormEvent } from 'react'
import { todayString, validateRecordDate } from '../domain/date'
import { isExtreme, parsePositiveNumber, stepValue } from '../domain/input'
import { STEP, formatWeight, toKg, type Unit } from '../domain/units'
import { unlockAudio } from '../sound'
import { ConfirmDialog } from './Modal'
import { Button } from './ui'

interface FieldProps {
  label: string
  value: string
  unit: Unit
  /** 空欄のときに＋－を押すと入る値 */
  startValue: number
  error: string | null
  onChange: (v: string) => void
}

export function WeightField({ label, value, unit, startValue, error, onChange }: FieldProps) {
  const id = useId()
  const step = (d: 1 | -1) => onChange(stepValue(value, d, unit, startValue))
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}({unit})</label>
      <div className="flex items-stretch gap-2">
        <button type="button" className="step-btn" onClick={() => step(-1)} aria-label={`${STEP[unit]}${unit}減らす`}>
          −<small>{STEP[unit]}</small>
        </button>
        <input
          id={id}
          className="input min-w-0 flex-1 text-center text-2xl font-bold tabular-nums"
          // type="number"は不正な入力が空文字になり理由を示せないので text を使う
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="重量を入力"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button type="button" className="step-btn" onClick={() => step(1)} aria-label={`${STEP[unit]}${unit}増やす`}>
          ＋<small>{STEP[unit]}</small>
        </button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
    </div>
  )
}

interface FormProps {
  unit: Unit
  submitLabel: string
  /** 修正するときの元の値 */
  initial?: { date: string; weightKg: number }
  /** 日付欄を出さず、今日の日付で保存する */
  fixedToday?: boolean
  weightLabel?: string
  /** 空欄で＋－を押したときの起点(kg換算前の表示単位ではなくkg) */
  startKg?: number | null
  sound?: boolean
  resetOnSubmit?: boolean
  onSubmit: (value: { date: string; weightKg: number }) => void
}

export function WeightForm({
  unit, submitLabel, initial, fixedToday, weightLabel = '挙げたMAX重量', startKg, sound, resetOnSubmit, onSubmit,
}: FormProps) {
  const initialText = initial ? formatWeight(initial.weightKg, unit) : ''
  const [text, setText] = useState(initialText)
  const [date, setDate] = useState(initial?.date ?? todayString())
  const [weightError, setWeightError] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ date: string; weightKg: number } | null>(null)
  const dateId = useId()

  const startValue = startKg ? Number(formatWeight(startKg, unit)) : unit === 'kg' ? 20 : 45

  const commit = (value: { date: string; weightKg: number }) => {
    setPending(null)
    if (resetOnSubmit) setText('')
    onSubmit(value)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    // 音はタップなどの操作の中で準備しないとブラウザに止められる
    if (sound) unlockAudio()
    const parsed = parsePositiveNumber(text)
    const targetDate = fixedToday ? todayString() : date
    const dErr = validateRecordDate(targetDate)
    setWeightError(parsed.ok ? null : parsed.reason)
    setDateError(dErr)
    if (!parsed.ok || dErr) return

    // 重量欄を変えていない修正では、元の値をそのまま使う(換算や表示の丸めでずれないように)
    const unchanged = initial !== undefined && text === initialText
    const value = { date: targetDate, weightKg: unchanged ? initial.weightKg : toKg(parsed.value, unit) }
    if (!unchanged && isExtreme(parsed.value, unit)) setPending(value)
    else commit(value)
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <WeightField
          label={weightLabel}
          value={text}
          unit={unit}
          startValue={startValue}
          error={weightError}
          onChange={(v) => {
            setText(v)
            setWeightError(null)
          }}
        />
        {!fixedToday && (
          <div>
            <label htmlFor={dateId} className="field-label">日付</label>
            <input
              id={dateId}
              type="date"
              className="input w-full"
              value={date}
              max={todayString()}
              onChange={(e) => {
                setDate(e.target.value)
                setDateError(null)
              }}
            />
            {dateError && <p role="alert" className="mt-2 text-sm text-rose-300">{dateError}</p>}
          </div>
        )}
        <Button type="submit" variant="primary" className="w-full">{submitLabel}</Button>
      </form>
      {pending && (
        <ConfirmDialog
          title="重量の確認"
          message={
            <>
              <strong className="text-xl text-amber-200">{text.trim()}{unit}</strong> はとても大きい値です。入力ミスではありませんか?
            </>
          }
          confirmLabel="この値で保存"
          onCancel={() => setPending(null)}
          onConfirm={() => commit(pending)}
        />
      )}
    </>
  )
}
