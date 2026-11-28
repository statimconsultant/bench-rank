import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { RANKS } from '../domain/ranks'
import type { Certification } from '../domain/records'
import { formatWeight, type Unit } from '../domain/units'
import { playFanfare } from '../sound'
import { Particles } from './CelebrationOverlay'
import { RankEmblem } from './RankEmblem'
import { Stars } from './ui'

/** 「あなたのランクは…」を見せてから発表するまでの時間(ミリ秒) */
export const REVEAL_DELAY = 2000
export const REVEAL_DELAY_REDUCED = 1200

interface Props {
  certification: Certification
  unit: Unit
  sound: boolean
  onClose: () => void
}

/** 初回登録のときだけ表示する「ランク認定」。昇格ではないので RANK UP! は出さない */
export function CertificationOverlay({ certification, unit, sound, onClose }: Props) {
  const { rankIndex, weightKg, stars } = certification
  const rank = RANKS[rankIndex]
  const reduced = useReducedMotion() ?? false
  const [revealed, setRevealed] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const { gem, light, main, dark } = rank.tier.colors
  const colors = useMemo(() => [gem, light, main], [gem, light, main])

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setRevealed(true), reduced ? REVEAL_DELAY_REDUCED : REVEAL_DELAY)
    return () => window.clearTimeout(timer)
  }, [reduced])

  useEffect(() => (sound && revealed ? playFanfare('first') : undefined), [sound, revealed])

  const appear = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduced ? 0 : delay, duration: 0.5 },
  })

  return (
    <dialog
      ref={ref}
      className="celebration"
      data-kind="certification"
      data-phase={revealed ? 'reveal' : 'intro'}
      aria-label="ランク認定"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={onClose}
    >
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#020309] px-6 text-center">
        {/* ランクの色は発表の瞬間まで出さない */}
        {revealed && (
          <motion.div
            aria-hidden
            className="absolute inset-0"
            style={{ background: `radial-gradient(circle at 50% 42%, color-mix(in srgb, ${dark} 60%, #020309) 0%, #020309 68%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          />
        )}
        {revealed && !reduced && (
          <>
            <motion.div
              aria-hidden
              className="rays"
              style={{ ['--ray' as string]: gem }}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: 0.45, scale: 1, rotate: 360 }}
              transition={{ scale: { duration: 0.8 }, rotate: { duration: 40, repeat: Infinity, ease: 'linear' } }}
            />
            <Particles count={36} colors={colors} />
          </>
        )}

        <p className="relative text-sm font-bold tracking-[0.4em] text-amber-200">ランク認定</p>
        <motion.p className="relative mt-3 text-2xl font-bold text-white" {...appear(0.3)}>
          あなたのランクは…
        </motion.p>

        <div aria-live="polite" className="flex w-full flex-col items-center">
          {revealed && (
            <>
              <motion.div
                className="relative my-3"
                initial={reduced ? { opacity: 0 } : { scale: 0, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={reduced ? { duration: 0.4 } : { type: 'spring', stiffness: 120, damping: 13 }}
              >
                <RankEmblem rank={rank} size="min(76vw, 44dvh, 300px)" />
              </motion.div>
              <motion.h2 className="rank-name relative text-3xl sm:text-5xl" style={{ color: light }} {...appear(0.35)}>
                {rank.name}
              </motion.h2>
              <motion.div className="relative" {...appear(0.55)}>
                <Stars count={stars} className="text-xl" />
                <p className="mt-2 text-sm text-slate-300">現在のMAX</p>
                <p className="text-4xl font-black text-white tabular-nums">
                  {formatWeight(weightKg, unit)}
                  <span className="ml-1 text-lg text-slate-300">{unit}</span>
                </p>
              </motion.div>
            </>
          )}
        </div>

        <button type="button" className="btn btn-ghost absolute right-4 top-[max(1rem,env(safe-area-inset-top))]" onClick={onClose} autoFocus>
          {revealed ? '閉じる' : 'スキップ'}
        </button>
        <p className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-slate-400">
          {revealed ? '画面をタップして始める' : '画面をタップしてスキップ'}
        </p>
      </div>
    </dialog>
  )
}
