import { useEffect, useMemo, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { RANKS } from '../domain/ranks'
import type { Celebration } from '../domain/records'
import { formatWeight, type Unit } from '../domain/units'
import { playFanfare } from '../sound'
import { RankEmblem } from './RankEmblem'
import { Stars } from './ui'

export function Particles({ count, colors }: { count: number; colors: string[] }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = Math.random() * Math.PI * 2
        const distance = 100 + Math.random() * 280
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          size: 3 + Math.random() * 6,
          delay: 0.45 + Math.random() * 1.2,
          duration: 1.2 + Math.random() * 1.4,
          color: colors[i % colors.length],
        }
      }),
    [count, colors],
  )
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{ width: p.size, height: p.size, background: p.color, boxShadow: `0 0 ${p.size * 2}px ${p.color}` }}
          initial={{ x: 0, y: 0, opacity: 0 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 40], opacity: [0, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, repeatDelay: 0.4, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}

interface Props {
  celebration: NonNullable<Celebration>
  unit: Unit
  sound: boolean
  onClose: () => void
}

export function CelebrationOverlay({ celebration, unit, sound, onClose }: Props) {
  const { kind, rankIndex, weightKg, stars } = celebration
  const rank = RANKS[rankIndex]
  const reduced = useReducedMotion() ?? false
  const ref = useRef<HTMLDialogElement>(null)
  const elite = kind === 'elite'
  const short = kind === 'again'
  const { gem, light, main } = rank.tier.colors
  const colors = useMemo(() => (elite ? [gem, light, '#ffd76a', '#ffffff'] : [gem, light, main]), [elite, gem, light, main])

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => (sound ? playFanfare(kind) : undefined), [sound, kind])

  useEffect(() => {
    if (!short) return
    const timer = window.setTimeout(onClose, 2600)
    return () => window.clearTimeout(timer)
  }, [short, onClose])

  const appear = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduced || short ? 0.1 : delay, duration: 0.45 },
  })

  return (
    <dialog
      ref={ref}
      className="celebration"
      data-kind={kind}
      aria-label={`${rank.name}に昇格しました`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={onClose}
    >
      <motion.div
        className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-6 text-center"
        // 背後の画面の文字が透けないように、中央までほぼ不透明にする
        style={{ background: `radial-gradient(circle at 50% 42%, color-mix(in srgb, ${rank.tier.colors.dark} 60%, #020309) 0%, #020309 68%), #020309` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: short ? 0.2 : 0.5 }}
      >
        {!short && !reduced && (
          <>
            <motion.div
              aria-hidden
              className="rays"
              style={{ ['--ray' as string]: gem }}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: 0.55, scale: 1, rotate: 360 }}
              transition={{ opacity: { delay: 0.4 }, scale: { delay: 0.4, duration: 0.8 }, rotate: { duration: 36, repeat: Infinity, ease: 'linear' } }}
            />
            {elite && (
              <>
                <motion.div
                  aria-hidden
                  className="rays"
                  style={{ ['--ray' as string]: '#ffd76a' }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4, rotate: -360 }}
                  transition={{ opacity: { delay: 0.7 }, rotate: { duration: 24, repeat: Infinity, ease: 'linear' } }}
                />
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    aria-hidden
                    className="shockwave"
                    style={{ borderColor: i % 2 ? '#ffd76a' : gem }}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 3.4], opacity: [0.9, 0] }}
                    transition={{ delay: 0.55 + i * 0.5, duration: 1.8, repeat: Infinity, repeatDelay: 0.6 }}
                  />
                ))}
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-white"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.65, 0] }}
                  transition={{ delay: 0.4, duration: 0.7 }}
                />
              </>
            )}
            <Particles count={elite ? 90 : 40} colors={colors} />
          </>
        )}

        <motion.p
          className={elite ? 'rank-up-title rank-up-elite' : short ? 'rank-up-title text-2xl' : 'rank-up-title'}
          {...appear(0.9)}
        >
          RANK UP!
        </motion.p>

        <motion.div
          className="relative my-2"
          initial={reduced ? { opacity: 0 } : { scale: 0, rotate: short ? 0 : -20, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={reduced ? { duration: 0.4 } : { type: 'spring', stiffness: 130, damping: 13, delay: short ? 0 : 0.35 }}
        >
          <RankEmblem rank={rank} size={short ? 170 : elite ? 'min(88vw, 52dvh, 380px)' : 'min(76vw, 46dvh, 300px)'} />
        </motion.div>

        <motion.h2 className="rank-name relative text-3xl sm:text-5xl" style={{ color: light }} {...appear(1.15)}>
          {rank.name}
        </motion.h2>
        <motion.div className="relative" {...appear(1.3)}>
          <Stars count={stars} className="text-xl" />
          <p className="mt-2 text-4xl font-black text-white tabular-nums">
            {formatWeight(weightKg, unit)}
            <span className="ml-1 text-lg text-slate-300">{unit}</span>
          </p>
          <p className="mt-2 text-sm text-slate-300">
            {short ? 'ランクに返り咲きました' : elite ? '至高の領域に、初めて到達しました' : '新しいランクに初めて到達しました'}
          </p>
        </motion.div>

        <button type="button" className="btn btn-ghost absolute right-4 top-[max(1rem,env(safe-area-inset-top))]" onClick={onClose} autoFocus>
          スキップ
        </button>
        <p className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-slate-400">画面をタップして閉じる</p>
      </motion.div>
    </dialog>
  )
}
