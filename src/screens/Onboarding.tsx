import { useState } from 'react'
import { ImportButton } from '../components/Backup'
import { MysteryEmblem } from '../components/MysteryEmblem'
import { Disclaimer, Panel, StorageNote, ThresholdNote, UnitToggle } from '../components/ui'
import { WeightForm } from '../components/WeightForm'
import { addRecord } from '../domain/records'
import { emptyData, type AppData } from '../domain/storage'
import type { Unit } from '../domain/units'

export function Onboarding({ onStart, onImport }: { onStart: (data: AppData) => void; onImport: (data: AppData) => void }) {
  const [unit, setUnit] = useState<Unit>('kg')
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <header className="text-center">
        <MysteryEmblem size={170} className="mx-auto" />
        <h1 className="rank-name text-3xl text-amber-100">BENCH RANK</h1>
        <p className="mt-2 text-sm text-slate-300">ベンチプレスのMAX重量で、いまのランクを確かめよう。</p>
      </header>

      <Panel title="はじめる">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm text-slate-300">記録単位</span>
          <UnitToggle unit={unit} onChange={setUnit} />
        </div>
        <WeightForm
          key={unit}
          unit={unit}
          weightLabel="現在のMAX重量"
          submitLabel="ランクを判定する"
          onSubmit={(value) => {
            const data = emptyData(unit)
            data.records = addRecord(data.records, value).records
            onStart(data)
          }}
        />
        <p className="note mt-3">実際に挙げた重量を入力してください(回数からの推定はしません)。</p>
      </Panel>

      <Panel title="以前の記録がある場合">
        <ImportButton label="バックアップから復元" onImport={onImport} />
      </Panel>

      <div className="space-y-3">
        <StorageNote />
        <ThresholdNote />
        <Disclaimer />
      </div>
    </main>
  )
}
