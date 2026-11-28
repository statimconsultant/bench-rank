import { lazy, Suspense, useMemo, useState } from 'react'
import { ConfirmDialog, Modal } from '../components/Modal'
import { RankEmblem } from '../components/RankEmblem'
import { Button, KindToggle, Panel, Stars, cx, type RecordKind } from '../components/ui'
import { WeightForm } from '../components/WeightForm'
import { formatDate } from '../domain/date'
import { RANKS } from '../domain/ranks'
import { historyRows, type LiftRecord } from '../domain/records'
import type { AppData } from '../domain/storage'
import { formatDelta, formatWeight } from '../domain/units'
import type { SetEntry } from '../domain/workouts'
import { WorkoutHistory } from './WorkoutHistory'

const WeightChart = lazy(() => import('./WeightChart'))

interface Props {
  data: AppData
  view: RecordKind
  onViewChange: (view: RecordKind) => void
  onUpdateWorkout: (id: string, value: { date: string; entries: SetEntry[] }) => void
  onDeleteWorkout: (id: string) => void
  onRecord: () => void
  onUpdate: (id: string, value: { date: string; weightKg: number }) => void
  onDelete: (id: string) => void
}

export function History({ data, view, onViewChange, onUpdateWorkout, onDeleteWorkout, onRecord, onUpdate, onDelete }: Props) {
  const { unit, goalKg, sound } = data.settings
  const rows = useMemo(() => historyRows(data.records), [data.records])
  const [editing, setEditing] = useState<LiftRecord | null>(null)
  const [deleting, setDeleting] = useState<LiftRecord | null>(null)

  return (
    <div className="space-y-4">
      <h1 className="screen-title">記録履歴</h1>
      <div className="max-w-md">
        <KindToggle value={view} onChange={onViewChange} />
      </div>
      {view === 'workout' ? (
        <WorkoutHistory data={data} onRecord={onRecord} onUpdate={onUpdateWorkout} onDelete={onDeleteWorkout} />
      ) : rows.length === 0 ? (
        <Panel className="text-center">
          <p className="text-slate-300">まだ記録がありません。</p>
          <Button variant="primary" className="mt-4" onClick={onRecord}>記録する</Button>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <Panel title={`重量の推移(${unit})`} className="min-w-0 lg:sticky lg:top-4">
            <Suspense fallback={<div className="h-[250px]" />}>
              <WeightChart rows={rows} goalKg={goalKg} unit={unit} />
            </Suspense>
            {rows.length === 1 && <p className="mt-2 text-center text-xs text-slate-400">記録が2件以上になると推移が線で表示されます。</p>}
          </Panel>

          <ul className="space-y-2.5">
            {[...rows].reverse().map(({ record, rankIndex, stars, deltaKg }) => {
              const rank = RANKS[rankIndex]
              return (
                <li key={record.id} className="panel !p-3" data-testid="history-row">
                  <div className="flex items-center gap-3">
                    <RankEmblem rank={rank} size={54} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-400 tabular-nums">{formatDate(record.date)}</p>
                      <p className="text-xl font-black text-white tabular-nums">
                        {formatWeight(record.weightKg, unit)}<span className="ml-1 text-sm text-slate-400">{unit}</span>
                      </p>
                      <p className="text-sm" style={{ color: rank.tier.colors.light }}>
                        {rank.name} <Stars count={stars} />
                      </p>
                    </div>
                    <p className="shrink-0 text-right text-xs text-slate-400">
                      前回比
                      <span
                        className={cx(
                          'block text-base font-bold tabular-nums',
                          deltaKg === null || deltaKg === 0 ? 'text-slate-300' : deltaKg > 0 ? 'text-emerald-300' : 'text-rose-300',
                        )}
                      >
                        {deltaKg === null ? '—' : `${formatDelta(deltaKg, unit)}${unit}`}
                      </span>
                    </p>
                  </div>
                  <div className="mt-2 flex justify-end gap-2">
                    <Button className="btn-small" onClick={() => setEditing(record)} aria-label={`${formatDate(record.date)}の記録を修正`}>修正</Button>
                    <Button className="btn-small !text-rose-300" onClick={() => setDeleting(record)} aria-label={`${formatDate(record.date)}の記録を削除`}>削除</Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {editing && (
        <Modal title="記録の修正" onClose={() => setEditing(null)}>
          <WeightForm
            unit={unit}
            sound={sound}
            initial={editing}
            submitLabel="修正を保存"
            onSubmit={(value) => {
              onUpdate(editing.id, value)
              setEditing(null)
            }}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="記録の削除"
          message={<>{formatDate(deleting.date)} の <strong>{formatWeight(deleting.weightKg, unit)}{unit}</strong> を削除します。よろしいですか?</>}
          confirmLabel="削除する"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id)
            setDeleting(null)
          }}
        />
      )}
    </div>
  )
}
