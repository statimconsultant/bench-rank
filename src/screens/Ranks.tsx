import { useEffect, useRef } from 'react'
import { RankEmblem } from '../components/RankEmblem'
import { Disclaimer, Stars, ThresholdNote, cx } from '../components/ui'
import { EPSILON } from '../domain/rank'
import { CHALLENGER_INDEX, RANKS, STAR_STEP_KG, type Rank } from '../domain/ranks'
import { computeStats } from '../domain/records'
import type { AppData } from '../domain/storage'
import { formatRemaining, formatThreshold, formatWeight, type Unit } from '../domain/units'

function requirement(rank: Rank, unit: Unit): string {
  if (rank.index === 0) return `${formatThreshold(RANKS[1].minKg, unit)}${unit}未満`
  return `${formatThreshold(rank.minKg, unit)}${unit}${rank.index === CHALLENGER_INDEX ? '以上' : ''}`
}

/** 現在のMAXと、そのランクの必要重量との差 */
function difference(rank: Rank, currentKg: number | null, unit: Unit): string {
  if (currentKg === null) return '現在のMAXが未登録'
  if (rank.index === 0) {
    const over = currentKg - RANKS[1].minKg
    return over < -EPSILON ? '現在のMAXはこの範囲内' : `上限より +${formatWeight(Math.max(0, over), unit)}${unit}`
  }
  const diff = rank.minKg - currentKg
  if (diff > EPSILON) return `現在のMAXから あと${formatRemaining(diff, unit)}${unit}`
  if (diff > -EPSILON) return '現在のMAXと同じ'
  return `現在のMAXが +${formatWeight(-diff, unit)}${unit} 上回る`
}

export function Ranks({ data }: { data: AppData }) {
  const { unit } = data.settings
  const stats = computeStats(data.records)
  const currentRef = useRef<HTMLLIElement>(null)
  // 戻り値は返さない(scrollIntoViewがPromiseを返すブラウザがあり、エフェクトで落ちるため)
  const scrollToCurrent = () => {
    currentRef.current?.scrollIntoView({ block: 'center' })
  }

  // 画面切り替え時の「先頭へ戻る」処理より後に実行する
  useEffect(() => {
    const frame = requestAnimationFrame(scrollToCurrent)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="screen-title">ランク一覧</h1>
        {stats.current && <button type="button" className="btn btn-ghost" onClick={scrollToCurrent}>現在のランクへ</button>}
      </div>
      <ThresholdNote />
      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {[...RANKS].reverse().map((rank) => {
          const isCurrent = rank.index === stats.currentRankIndex
          // 到達済みは過去最高で判定する(降格してもロックに戻さない)
          const reached = stats.bestRankIndex !== null && rank.index <= stats.bestRankIndex
          return (
            <li
              key={rank.index}
              ref={isCurrent ? currentRef : undefined}
              className={cx('rank-card', isCurrent && 'rank-card-current', !reached && 'rank-card-locked')}
              style={{ ['--tier' as string]: rank.tier.colors.main, ['--tier-gem' as string]: rank.tier.colors.gem }}
              data-rank={rank.name}
              data-state={isCurrent ? 'current' : reached ? 'reached' : 'locked'}
              aria-current={isCurrent ? 'true' : undefined}
            >
              <RankEmblem rank={rank} size={76} locked={!reached} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="rank-name text-lg" style={{ color: reached ? rank.tier.colors.light : '#8b95ad' }}>{rank.name}</h2>
                  <span className={cx('badge', isCurrent ? 'badge-current' : reached ? 'badge-reached' : 'badge-locked')}>
                    {isCurrent ? '現在のランク' : reached ? '✓ 到達済み' : '未到達'}
                  </span>
                </div>
                <p className="text-sm text-slate-200 tabular-nums">必要重量 <strong>{requirement(rank, unit)}</strong></p>
                <p className="text-xs text-slate-400 tabular-nums">{difference(rank, stats.current?.weightKg ?? null, unit)}</p>
                {rank.index === CHALLENGER_INDEX && (
                  <p className="text-xs text-slate-400">
                    以降 {STAR_STEP_KG}kgごとに★が1つ増加(次は{formatThreshold(rank.minKg + STAR_STEP_KG, unit)}{unit}で★1)
                    {isCurrent && <> <Stars count={stats.currentStars} /></>}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <Disclaimer />
    </div>
  )
}
