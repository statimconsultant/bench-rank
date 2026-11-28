import { useState, type FormEvent } from 'react'
import { ExportButtons, ImportButton } from '../components/Backup'
import { ConfirmDialog } from '../components/Modal'
import { Button, Disclaimer, Panel, StorageNote, ThresholdNote, UnitToggle, cx } from '../components/ui'
import { WeightForm } from '../components/WeightForm'
import { parsePositiveNumber } from '../domain/input'
import { computeStats } from '../domain/records'
import type { AppData, Settings as SettingsData } from '../domain/storage'
import { formatWeight, toKg, type Unit } from '../domain/units'
import { unlockAudio } from '../sound'

function OptionalWeight({ label, hint, kg, unit, onSave, emptyText }: {
  /** 空欄に薄く表示する案内 */
  emptyText: string
  label: string
  hint: string
  kg: number | null
  unit: Unit
  onSave: (kg: number | null) => void
}) {
  const savedText = kg === null ? '' : formatWeight(kg, unit)
  const [text, setText] = useState(savedText)
  const [error, setError] = useState<string | null>(null)
  const id = `setting-${label}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parsePositiveNumber(text, label)
    if (!parsed.ok) return setError(parsed.reason)
    setError(null)
    // 変更していなければ保存値はそのまま(単位換算の丸めでずれないように)
    onSave(text === savedText && kg !== null ? kg : toKg(parsed.value, unit))
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="field-label">{label}({unit})</label>
      <div className="flex gap-2">
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off" className="input min-w-0 flex-1"
          value={text} placeholder={emptyText}
          onChange={(e) => {
            setText(e.target.value)
            setError(null)
          }}
        />
        <Button type="submit">保存</Button>
        {kg !== null && (
          <Button
            onClick={() => {
              setText('')
              setError(null)
              onSave(null)
            }}
          >
            解除
          </Button>
        )}
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-rose-300">{error}</p>}
      <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
    </form>
  )
}

interface Props {
  data: AppData
  onAddRecord: (value: { date: string; weightKg: number }) => void
  onSettings: (patch: Partial<SettingsData>, message?: string) => void
  onImport: (data: AppData) => void
  onDeleteAll: () => void
  onMessage: (message: string) => void
}

export function Settings({ data, onAddRecord, onSettings, onImport, onDeleteAll, onMessage }: Props) {
  const { unit, goalKg, bodyWeightKg, sound } = data.settings
  const { current } = computeStats(data.records)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  return (
    <div className="space-y-4">
      <h1 className="screen-title">設定</h1>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Panel title="現在のMAX重量">
            <p className="mb-3 text-sm text-slate-300">
              現在:<strong className="text-white">{current ? `${formatWeight(current.weightKg, unit)}${unit}` : '未登録'}</strong>
            </p>
            <WeightForm
              key={unit}
              unit={unit}
              sound={sound}
              fixedToday
              resetOnSubmit
              weightLabel="新しいMAX重量"
              startKg={current?.weightKg}
              submitLabel="今日の記録として追加"
              onSubmit={onAddRecord}
            />
          </Panel>

          <Panel title="プロフィール">
            <div className="space-y-5">
              <OptionalWeight
                key={`goal-${unit}`} label="目標重量" kg={goalKg} unit={unit} emptyText="重量を入力"
                hint="ホーム画面と推移グラフに表示します。"
                onSave={(kg) => onSettings({ goalKg: kg }, kg === null ? '目標重量を解除しました' : '目標重量を保存しました')}
              />
              <OptionalWeight
                key={`body-${unit}`} label="体重" kg={bodyWeightKg} unit={unit} emptyText="未設定"
                hint="任意。体重比の参考表示にだけ使います。ランクはベンチプレスの重量だけで決まります。"
                onSave={(kg) => onSettings({ bodyWeightKg: kg }, kg === null ? '体重を削除しました' : '体重を保存しました')}
              />
            </div>
          </Panel>

          <Panel title="表示と音">
            <div className="flex items-center justify-between gap-3">
              <span>記録単位</span>
              <UnitToggle unit={unit} onChange={(u) => onSettings({ unit: u })} />
            </div>
            <p className="mt-2 text-xs text-slate-400">単位を切り替えても、保存した記録の値は変わりません。ランクはkgの基準で判定します。</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span id="sound-label">効果音</span>
              <button
                type="button" role="switch" aria-checked={sound} aria-labelledby="sound-label"
                className={cx('switch', sound && 'switch-on')}
                onClick={() => {
                  if (!sound) unlockAudio()
                  onSettings({ sound: !sound })
                }}
              >
                <span>{sound ? 'オン' : 'オフ'}</span>
              </button>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="バックアップ">
            <div className="space-y-3">
              <StorageNote />
              <ExportButtons data={data} onMessage={onMessage} />
              <ImportButton label="インポート(ファイルから復元)" current={data} onImport={onImport} />
            </div>
          </Panel>

          <Panel title="ホーム画面に追加">
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-400">
              <li>iPhone(Safari):共有ボタン →「ホーム画面に追加」</li>
              <li>Android(Chrome):右上のメニュー →「ホーム画面に追加」または「アプリをインストール」</li>
            </ul>
          </Panel>

          <Panel title="全データの削除">
            <p className="mb-3 text-xs text-slate-400">この端末の記録と設定をすべて削除し、最初の画面に戻ります。</p>
            <Button variant="danger" className="w-full" onClick={() => setConfirmingDelete(true)}>全データを削除</Button>
          </Panel>

          <Panel title="このアプリについて">
            <div className="space-y-2">
              <ThresholdNote />
              <Disclaimer />
            </div>
          </Panel>
        </div>
      </div>

      {confirmingDelete && (
        <ConfirmDialog
          title="全データの削除"
          message={<>MAX記録{data.records.length}件・練習記録{data.workouts.length}件と設定をすべて削除します。<strong className="text-rose-300">元に戻せません。</strong>必要な場合は先にエクスポートしてください。</>}
          confirmLabel="すべて削除"
          danger
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false)
            onDeleteAll()
          }}
        />
      )}
    </div>
  )
}
