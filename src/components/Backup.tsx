import { useRef, useState } from 'react'
import { backupFileName, exportJson, parseData, type AppData } from '../domain/storage'
import { ConfirmDialog } from './Modal'
import { Button } from './ui'

export function downloadText(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const backupFile = (data: AppData) => new File([exportJson(data)], backupFileName(), { type: 'application/json' })

export function ExportButtons({ data, onMessage }: { data: AppData; onMessage: (m: string) => void }) {
  // ホーム画面版などでダウンロードしにくい端末向けに、共有シートも使えるようにする
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [backupFile(data)] })
  return (
    <div className="grid gap-3">
      <Button
        variant="primary"
        onClick={() => {
          downloadText(backupFileName(), exportJson(data))
          onMessage('バックアップファイルを書き出しました。ダウンロード先を確認してください')
        }}
      >
        エクスポート(ファイル保存)
      </Button>
      {canShare && (
        <Button
          onClick={async () => {
            try {
              await navigator.share({ files: [backupFile(data)] })
            } catch (e) {
              if ((e as Error).name !== 'AbortError') onMessage('共有できませんでした。ファイル保存を使ってください')
            }
          }}
        >
          バックアップを共有する
        </Button>
      )}
    </div>
  )
}

interface ImportProps {
  label: string
  /** 置き換えられる現在のデータ。まだ何もなければ省略 */
  current?: AppData
  onImport: (data: AppData) => void
}

const countText = (data?: AppData) =>
  `MAX記録${data?.records.length ?? 0}件・練習記録${data?.workouts.length ?? 0}件と設定`

export function ImportButton({ label, current, onImport }: ImportProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<AppData | null>(null)

  const handleFile = async (file: File) => {
    setError(null)
    if (file.size > 10 * 1024 * 1024) return setError('ファイルが大きすぎます。')
    let text: string
    try {
      text = await file.text()
    } catch {
      return setError('ファイルを読み込めませんでした。')
    }
    const result = parseData(text)
    if (result.ok) setPending(result.data)
    else setError(`インポートできません。${result.reason} 現在のデータは変更していません。`)
  }

  return (
    <div>
      <Button className="w-full" onClick={() => inputRef.current?.click()}>{label}</Button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        data-testid="import-file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // 同じファイルをもう一度選べるようにする
          if (file) void handleFile(file)
        }}
      />
      {error && <p role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
      {pending && (
        <ConfirmDialog
          title="データの置き換え"
          message={
            <>
              <p>現在のデータ({countText(current)})を、バックアップの内容({countText(pending)})で<strong className="text-rose-300">置き換えます</strong>。</p>
              <p className="mt-2 text-slate-400">この操作は元に戻せません。</p>
            </>
          }
          confirmLabel="置き換える"
          danger
          onCancel={() => setPending(null)}
          onConfirm={() => {
            const data = pending
            setPending(null)
            onImport(data)
          }}
        />
      )}
    </div>
  )
}
