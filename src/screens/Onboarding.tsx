import { useState } from 'react'
import { ImportButton } from '../components/Backup'
import { RankEmblem } from '../components/RankEmblem'
import { BackupNote, Disclaimer, MigrationNote, Panel, ThresholdNote, UnitToggle } from '../components/ui'
import { WeightForm } from '../components/WeightForm'
import { RANKS } from '../domain/ranks'
import { addRecord } from '../domain/records'
import { emptyData, type AppData } from '../domain/storage'
import type { Unit } from '../domain/units'

export function Onboarding({ onStart, onImport }: { onStart: (data: AppData) => void; onImport: (data: AppData) => void }) {
  const [unit, setUnit] = useState<Unit>('kg')
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <header className="text-center">
        <RankEmblem rank={RANKS[RANKS.length - 1]} size={170} glow className="mx-auto" />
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
        <p className="mt-3 text-xs text-slate-400">実際に挙げた重量を入力してください(回数からの推定はしません)。</p>
      </Panel>

      <Panel title="以前の記録がある場合">
        <ImportButton label="バックアップから復元" currentCount={0} onImport={onImport} />
      </Panel>

      <div className="space-y-3">
        <BackupNote />
        <MigrationNote />
        <ThresholdNote />
        <Disclaimer />
      </div>
    </main>
  )
}
