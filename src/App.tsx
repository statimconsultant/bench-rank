import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { CelebrationOverlay } from './components/CelebrationOverlay'
import { CertificationOverlay } from './components/CertificationOverlay'
import { Modal } from './components/Modal'
import { KindToggle, cx, type RecordKind } from './components/ui'
import { WeightForm } from './components/WeightForm'
import { WorkoutForm } from './components/WorkoutForm'
import { RANKS } from './domain/ranks'
import {
  addRecord, celebrationForAdd, certificationOf, computeStats, deleteRecord, historyRows, updateRecord,
  type Celebration, type Certification,
} from './domain/records'
import type { AppData, Settings as SettingsData } from './domain/storage'
import { formatDelta, formatWeight } from './domain/units'
import { addWorkout, deleteWorkout, totalsOf, updateWorkout, type SetEntry } from './domain/workouts'
import { CorruptData } from './screens/CorruptData'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Ranks } from './screens/Ranks'
import { Settings } from './screens/Settings'
import { useAppData } from './state/useAppData'

const TABS = [
  { id: 'home', label: 'ホーム', icon: 'M3 11 12 3l9 8M5.5 9.5V21h13V9.5' },
  { id: 'ranks', label: 'ランク', icon: 'M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6zM12 8v7' },
  { id: 'history', label: '履歴', icon: 'M4 4v16h16M7 15l4-5 3 3 5-7' },
  { id: 'settings', label: '設定', icon: 'M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5v5M8.5 14.5v5' },
] as const
type Tab = (typeof TABS)[number]['id']

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? 'home'

interface Toast {
  id: number
  title: string
  detail?: string
}

/** 保存した記録について、判定結果と前回との差を文章にする */
function savedMessage(data: AppData, id: string, title: string): Omit<Toast, 'id'> {
  const { unit } = data.settings
  const row = historyRows(data.records).find((r) => r.record.id === id)!
  const stars = row.stars > 0 ? ` ★${row.stars}` : ''
  const delta = row.deltaKg === null ? '前回の記録はありません' : `前回との差 ${formatDelta(row.deltaKg, unit)}${unit}`
  const isCurrent = computeStats(data.records).current?.id === id
  return {
    title: `${title}:${formatWeight(row.record.weightKg, unit)}${unit}(${RANKS[row.rankIndex].name}${stars})`,
    detail: isCurrent ? delta : `${delta}。より新しい記録があるため、現在のランクは変わりません`,
  }
}

export default function App() {
  const { data, latest, commit, clear, saveFailed, corrupt } = useAppData()
  const [tab, setTab] = useState<Tab>(tabFromHash)
  /** 記録の入力画面。閉じているときは null */
  const [recording, setRecording] = useState<RecordKind | null>(null)
  const [historyView, setHistoryView] = useState<RecordKind>('max')
  const [celebration, setCelebration] = useState<Celebration>(null)
  const [certification, setCertification] = useState<Certification | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const overlayOpen = celebration !== null || certification !== null

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // 波かっこは必須。新しいブラウザの scrollTo はPromiseを返すことがあり、
  // それをエフェクトの戻り値にすると後片付け関数とみなされて画面が落ちる
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  // 演出中は通知の表示時間を進めない
  useEffect(() => {
    if (!toast || overlayOpen) return
    const timer = window.setTimeout(() => setToast(null), 7000)
    return () => window.clearTimeout(timer)
  }, [toast, overlayOpen])

  const notify = useCallback((message: Omit<Toast, 'id'> | string) => {
    setToast({ id: Date.now(), ...(typeof message === 'string' ? { title: message } : message) })
  }, [])

  const closeCelebration = useCallback(() => setCelebration(null), [])
  const closeCertification = useCallback(() => setCertification(null), [])

  const goHome = () => {
    window.location.hash = 'home'
    setTab('home')
  }

  // 端末がデータを自動削除しにくくなるよう依頼する(対応ブラウザのみ)
  const requestPersistence = () => void navigator.storage?.persist?.().catch(() => {})

  const handleImport = (imported: AppData) => {
    commit(imported) // インポートでは演出を出さない
    setCelebration(null)
    setCertification(null)
    requestPersistence()
    goHome()
    notify(`バックアップから復元しました(MAX記録${imported.records.length}件・練習記録${imported.workouts.length}件)`)
  }

  const handleAdd = (value: { date: string; weightKg: number }) => {
    const base = latest.current!
    const { records, added } = addRecord(base.records, value)
    const next = { ...base, records }
    commit(next)
    setRecording(null)
    setCelebration(celebrationForAdd(base.records, records, added.id))
    notify(savedMessage(next, added.id, '保存しました'))
  }

  // 練習記録はランクに関係しないので、演出は出さない
  const handleAddWorkout = (value: { date: string; entries: SetEntry[] }) => {
    const base = latest.current!
    commit({ ...base, workouts: addWorkout(base.workouts, value) })
    setRecording(null)
    notify({ title: `練習記録を保存しました(合計${totalsOf(value.entries).sets}セット)`, detail: 'ランクは変わりません。履歴の「練習記録」で確認できます' })
  }

  const handleSettings = (patch: Partial<SettingsData>, message?: string) => {
    const base = latest.current!
    commit({ ...base, settings: { ...base.settings, ...patch } })
    if (message) notify(message)
  }

  let screen
  if (corrupt) {
    screen = <CorruptData raw={corrupt.raw} reason={corrupt.reason} onImport={handleImport} onReset={clear} />
  } else if (!data) {
    screen = (
      <Onboarding
        onImport={handleImport}
        onStart={(next) => {
          commit(next) // 演出の途中で閉じても記録が残るように、先に保存する
          setCertification(certificationOf(next.records))
          requestPersistence()
          goHome()
        }}
      />
    )
  } else if (certification) {
    // 発表の前にホーム画面の紋章が透けて見えないように、認定中は背後に何も描かない
    screen = null
  } else {
    screen = (
      <>
        <main className="mx-auto max-w-5xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
          {tab === 'home' && <Home data={data} onRecord={() => setRecording('max')} />}
          {tab === 'ranks' && <Ranks data={data} />}
          {tab === 'history' && (
            <History
              data={data}
              view={historyView}
              onViewChange={setHistoryView}
              onRecord={() => setRecording(historyView)}
              onUpdateWorkout={(id, value) => {
                const base = latest.current!
                commit({ ...base, workouts: updateWorkout(base.workouts, id, value) })
                notify('練習記録を修正しました')
              }}
              onDeleteWorkout={(id) => {
                const base = latest.current!
                commit({ ...base, workouts: deleteWorkout(base.workouts, id) })
                notify('練習記録を削除しました')
              }}
              onUpdate={(id, value) => {
                const base = latest.current!
                const next = { ...base, records: updateRecord(base.records, id, value) }
                commit(next) // 修正では演出を出さない
                notify(savedMessage(next, id, '修正しました'))
              }}
              onDelete={(id) => {
                const base = latest.current!
                commit({ ...base, records: deleteRecord(base.records, id) })
                notify('記録を削除しました')
              }}
            />
          )}
          {tab === 'settings' && (
            <Settings
              data={data}
              onAddRecord={handleAdd}
              onSettings={handleSettings}
              onImport={handleImport}
              onMessage={notify}
              onDeleteAll={() => {
                clear()
                goHome()
                notify('すべてのデータを削除しました')
              }}
            />
          )}
        </main>

        <nav className="bottom-nav" aria-label="メニュー">
          <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
            {[TABS[0], TABS[1], null, TABS[2], TABS[3]].map((t) =>
              t ? (
                <a key={t.id} href={`#${t.id}`} className={cx('nav-item', tab === t.id && 'nav-item-active')} aria-current={tab === t.id ? 'page' : undefined}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={t.icon} />
                  </svg>
                  {t.label}
                </a>
              ) : (
                <button
                  key="record" type="button" className="nav-record"
                  // 練習記録の履歴を見ているときは、練習の入力から開く
                  onClick={() => setRecording(tab === 'history' ? historyView : 'max')}
                >
                  <span aria-hidden>＋</span>記録
                </button>
              ),
            )}
          </div>
        </nav>

        {recording && (
          <Modal title="記録する" onClose={() => setRecording(null)}>
            <div className="mb-4">
              <KindToggle value={recording} onChange={setRecording} />
            </div>
            {recording === 'max' ? (
              <WeightForm
                unit={data.settings.unit}
                sound={data.settings.sound}
                startKg={computeStats(data.records).current?.weightKg}
                submitLabel="保存してランク判定"
                onSubmit={handleAdd}
              />
            ) : (
              <WorkoutForm unit={data.settings.unit} submitLabel="練習記録を保存" onSubmit={handleAddWorkout} />
            )}
          </Modal>
        )}
      </>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      {saveFailed && (
        <div role="alert" className="bg-rose-900 px-4 py-3 text-center text-sm text-white">
          この端末に保存できません。プライベートブラウズを解除するか、空き容量を確認してください。閉じると記録が失われるため、設定からエクスポートしてください。
        </div>
      )}
      {screen}
      {celebration && data && (
        <CelebrationOverlay celebration={celebration} unit={data.settings.unit} sound={data.settings.sound} onClose={closeCelebration} />
      )}
      {certification && data && (
        <CertificationOverlay certification={certification} unit={data.settings.unit} sound={data.settings.sound} onClose={closeCertification} />
      )}
      <div className="toast-area" role="status" aria-live="polite">
        <AnimatePresence>
          {toast && !overlayOpen && (
            <motion.button
              key={toast.id}
              type="button"
              className="toast"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={() => setToast(null)}
              title="タップして閉じる"
            >
              <span className="block font-bold text-amber-100">{toast.title}</span>
              {toast.detail && <span className="mt-0.5 block text-xs text-slate-300">{toast.detail}</span>}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
