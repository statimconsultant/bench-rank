import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Unit } from '../domain/units'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

type Variant = 'primary' | 'ghost' | 'danger'

export function Button({ variant = 'ghost', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" {...props} className={cx('btn', `btn-${variant}`, className)} />
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('panel', className)}>
      {title && <h2 className="panel-title">{title}</h2>}
      {children}
    </section>
  )
}

export function ProgressBar({ ratio, from, to, label }: { ratio: number; from: string; to: string; label: string }) {
  const percent = Math.floor(ratio * 100 + 1e-6)
  return (
    <div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <motion.div
          className="progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${ratio * 100}%` }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-slate-400 tabular-nums">
        <span>{from}</span>
        <span className="font-semibold text-slate-200">{percent}%</span>
        <span>{to}</span>
      </div>
    </div>
  )
}

/** 星が多くても崩れないように、6個以上は「★×12」の形にする */
export function Stars({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null
  return (
    <span className={cx('stars whitespace-nowrap', className)} aria-label={`星${count}個`}>
      {count <= 5 ? '★'.repeat(count) : `★×${count}`}
    </span>
  )
}

export type RecordKind = 'max' | 'workout'

/** MAX記録と練習記録の切り替え */
export function KindToggle({ value, onChange }: { value: RecordKind; onChange: (v: RecordKind) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-600/60 p-1" role="group" aria-label="記録の種類">
      {([['max', 'MAX記録'], ['workout', '練習記録']] as const).map(([kind, label]) => (
        <button
          key={kind}
          type="button"
          aria-pressed={value === kind}
          onClick={() => onChange(kind)}
          className={cx('min-h-11 cursor-pointer rounded-lg text-sm font-bold', value === kind ? 'bg-amber-300 text-slate-950' : 'text-slate-300')}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function UnitToggle({ unit, onChange }: { unit: Unit; onChange: (u: Unit) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-slate-600/60 p-1" role="group" aria-label="記録単位">
      {(['kg', 'lb'] as const).map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={unit === u}
          onClick={() => onChange(u)}
          className={cx('min-h-10 min-w-16 rounded-md text-sm font-bold', unit === u ? 'bg-amber-300 text-slate-950' : 'text-slate-300')}
        >
          {u}
        </button>
      ))}
    </div>
  )
}

export const ThresholdNote = () => (
  <p className="text-xs leading-relaxed text-slate-400">
    ※ ランクの基準重量は、このアプリ独自のゲーム化基準です。実際の統計的なパーセンタイル(上位何%か)を保証するものではありません。
  </p>
)

export const Disclaimer = () => (
  <p className="text-xs leading-relaxed text-slate-500">
    本アプリは非公式のファン作品です。Riot Games, Inc. とは一切関係がなく、承認・支援も受けていません。League of Legends は Riot Games, Inc. の商標です。ロゴや画像などの公式素材は使用していません。
  </p>
)

export const BackupNote = () => (
  <p className="text-xs leading-relaxed text-slate-400">
    記録はこの端末のブラウザ内だけに保存されます。ブラウザのデータ削除や端末の故障などで失われることがあるため、ときどき設定画面からバックアップ(エクスポート)してください。
  </p>
)

export const MigrationNote = () => (
  <div className="text-xs leading-relaxed text-slate-400">
    <p>
      端末によっては(特にiPhone)、ブラウザで開いた場合とホーム画面に追加したアイコンから開いた場合で、記録の保存先が別になります。記録を移すには:
    </p>
    <ol className="mt-1 list-decimal pl-5">
      <li>記録がある方で「エクスポート」してファイルを保存する</li>
      <li>移したい方でアプリを開き、「インポート」(初回画面では「バックアップから復元」)でそのファイルを選ぶ</li>
    </ol>
  </div>
)
