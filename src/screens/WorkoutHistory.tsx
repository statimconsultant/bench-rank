import { useMemo, useState } from 'react'
import { ConfirmDialog, Modal } from '../components/Modal'
import { Button, Panel } from '../components/ui'
import { WorkoutForm } from '../components/WorkoutForm'
import { formatDate } from '../domain/date'
import type { AppData } from '../domain/storage'
import { formatWeight } from '../domain/units'
import { newestFirst, totalsOf, type SetEntry, type Workout } from '../domain/workouts'

interface Props {
  data: AppData
  onRecord: () => void
  onUpdate: (id: string, value: { date: string; entries: SetEntry[] }) => void
  onDelete: (id: string) => void
}

export function WorkoutHistory({ data, onRecord, onUpdate, onDelete }: Props) {
  const { unit } = data.settings
  const workouts = useMemo(() => newestFirst(data.workouts), [data.workouts])
  const [editing, setEditing] = useState<Workout | null>(null)
  const [deleting, setDeleting] = useState<Workout | null>(null)

  return (
    <>
      <p className="text-xs text-slate-400">練習記録はランクに反映されません。</p>
      {workouts.length === 0 ? (
        <Panel className="text-center">
          <p className="text-slate-300">まだ練習記録がありません。</p>
          <Button variant="primary" className="mt-4" onClick={onRecord}>練習を記録する</Button>
        </Panel>
      ) : (
        <>
          <Button variant="primary" className="w-full lg:w-auto" onClick={onRecord}>練習を記録する</Button>
          <ul className="grid grid-cols-1 items-start gap-2.5 lg:grid-cols-2">
            {workouts.map((workout) => {
              const totals = totalsOf(workout.entries)
              return (
                <li key={workout.id} className="panel !p-3" data-testid="workout-row">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-sm font-bold text-slate-200 tabular-nums">{formatDate(workout.date)}</p>
                    <p className="text-xs text-slate-400 tabular-nums">合計 {totals.sets}セット・{totals.reps}回</p>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {workout.entries.map((entry, i) => (
                      <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-slate-300 tabular-nums">
                        <span className="text-xl font-black text-white">
                          {formatWeight(entry.weightKg, unit)}<span className="ml-1 text-sm text-slate-400">{unit}</span>
                        </span>
                        <span>× {entry.reps}回 × {entry.sets}セット</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex justify-end gap-2">
                    <Button className="btn-small" onClick={() => setEditing(workout)} aria-label={`${formatDate(workout.date)}の練習記録を修正`}>修正</Button>
                    <Button className="btn-small !text-rose-300" onClick={() => setDeleting(workout)} aria-label={`${formatDate(workout.date)}の練習記録を削除`}>削除</Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {editing && (
        <Modal title="練習記録の修正" onClose={() => setEditing(null)}>
          <WorkoutForm
            unit={unit}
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
          title="練習記録の削除"
          message={<>{formatDate(deleting.date)} の練習記録(合計{totalsOf(deleting.entries).sets}セット)を削除します。よろしいですか?</>}
          confirmLabel="削除する"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id)
            setDeleting(null)
          }}
        />
      )}
    </>
  )
}
