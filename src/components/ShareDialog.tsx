import { useEffect, useRef, useState } from 'react'
import { shareCardOf, type ShareSource } from '../domain/share'
import type { Unit } from '../domain/units'
import { renderShareImage } from '../shareImage'
import { Modal } from './Modal'
import { RankEmblem } from './RankEmblem'
import { Button } from './ui'

interface Created {
  url: string
  file: File
}

function canShareFile(file: File): boolean {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
  } catch {
    return false
  }
}

export function ShareDialog({ source, unit, onClose }: { source: ShareSource; unit: Unit; onClose: () => void }) {
  const [showWeight, setShowWeight] = useState(true)
  const [created, setCreated] = useState<Created | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const emblemRef = useRef<HTMLDivElement>(null)
  const card = shareCardOf(source, unit, showWeight)

  // 作り直したときと閉じたときに、前の画像のURLを解放する
  useEffect(() => () => {
    if (created) URL.revokeObjectURL(created.url)
  }, [created])

  const create = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const blob = await renderShareImage(card, emblemRef.current!.querySelector('svg')!)
      setCreated({ url: URL.createObjectURL(blob), file: new File([blob], card.fileName, { type: 'image/png' }) })
    } catch {
      setMessage('画像を作成できませんでした。アプリを開き直して、もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    const a = document.createElement('a')
    a.href = created!.url
    a.download = created!.file.name
    document.body.append(a)
    a.click()
    a.remove()
    setMessage('画像の保存を開始しました。保存されない場合は、上の画像を長押しして保存してください。')
  }

  const share = async () => {
    try {
      await navigator.share({ files: [created!.file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMessage('共有できませんでした。「画像を保存」を使ってください。')
    }
  }

  const shareable = created !== null && canShareFile(created.file)

  return (
    <Modal title="シェア用画像" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-300">
          ランク名、紋章{source.stars > 0 && '、星'}を1枚の画像にします。体重・体重比・記録履歴は入りません。
        </p>

        {!created ? (
          <>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-600/60 px-3">
              <span className="text-base">現在のMAX重量を表示する</span>
              <input type="checkbox" className="size-6 accent-amber-300" checked={showWeight} onChange={(e) => setShowWeight(e.target.checked)} />
            </label>
            {!showWeight && source.stars > 0 && (
              <p className="text-sm text-amber-200">星の数から、おおよその重量は分かります。</p>
            )}
            <Button variant="primary" className="w-full" disabled={busy} onClick={create}>
              {busy ? '作成中…' : '画像を作成'}
            </Button>
          </>
        ) : (
          <>
            <img
              src={created.url}
              alt={`${card.rank.name}のシェア用画像(重量${showWeight ? 'あり' : 'なし'})`}
              className="mx-auto max-h-[46dvh] w-auto rounded-lg"
            />
            <div className="grid gap-3">
              {shareable && <Button variant="primary" onClick={share}>共有する</Button>}
              <Button variant={shareable ? 'ghost' : 'primary'} onClick={save}>画像を保存</Button>
              {!shareable && <p className="text-sm text-slate-300">この端末・ブラウザでは直接共有できません。保存してから送ってください。</p>}
              <Button
                onClick={() => {
                  setCreated(null)
                  setMessage(null)
                }}
              >
                設定を変えて作り直す
              </Button>
            </div>
          </>
        )}
        {message && <p role="status" className="text-sm leading-relaxed text-amber-100">{message}</p>}
      </div>
      {/* 画像の元にする紋章。画面には出さない */}
      <div ref={emblemRef} hidden>
        <RankEmblem rank={card.rank} size={720} />
      </div>
    </Modal>
  )
}
