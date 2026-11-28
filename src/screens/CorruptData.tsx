import { useState } from 'react'
import { ImportButton, downloadText } from '../components/Backup'
import { ConfirmDialog } from '../components/Modal'
import { Button, Panel } from '../components/ui'
import type { AppData } from '../domain/storage'

export function CorruptData({ raw, reason, onImport, onReset }: {
  raw: string
  reason: string
  onImport: (data: AppData) => void
  onReset: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-10">
      <h1 className="screen-title">保存データを読み込めません</h1>
      <p className="text-sm text-slate-300">{reason} データは上書きせず、そのまま残しています。</p>
      <Panel>
        <div className="grid gap-3">
          <Button variant="primary" onClick={() => downloadText('bench-rank-broken-data.json', raw)}>現在の保存データを書き出す</Button>
          <ImportButton label="バックアップから復元" currentCount={0} onImport={onImport} />
          <Button variant="danger" onClick={() => setConfirming(true)}>データを削除してやり直す</Button>
        </div>
      </Panel>
      {confirming && (
        <ConfirmDialog
          title="データの削除" message="読み込めない保存データを削除します。元に戻せません。" confirmLabel="削除する" danger
          onCancel={() => setConfirming(false)} onConfirm={onReset}
        />
      )}
    </main>
  )
}
