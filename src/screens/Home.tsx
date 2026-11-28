import { useState } from 'react'
import { motion } from 'framer-motion'
import { MysteryEmblem } from '../components/MysteryEmblem'
import { RankEmblem } from '../components/RankEmblem'
import { ShareDialog } from '../components/ShareDialog'
import { Button, Disclaimer, Panel, ProgressBar, Stars, StorageNote } from '../components/ui'
import { formatDate } from '../domain/date'
import { progressOf, reaches, rankOf } from '../domain/rank'
import { RANKS } from '../domain/ranks'
import { computeStats, historyRows } from '../domain/records'
import type { AppData } from '../domain/storage'
import { formatDelta, formatRemaining, formatThreshold, formatWeight } from '../domain/units'

function Stat({ label, children, sub }: { label: string; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="stat">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-1 text-2xl font-black text-white tabular-nums">{children}</dd>
      {sub && <dd className="mt-0.5 text-xs text-slate-400">{sub}</dd>}
    </div>
  )
}

const Unit = ({ children }: { children: string }) => <span className="ml-1 text-sm font-bold text-slate-400">{children}</span>

export function Home({ data, onRecord }: { data: AppData; onRecord: () => void }) {
  const { unit, goalKg, bodyWeightKg } = data.settings
  const stats = computeStats(data.records)
  const [sharing, setSharing] = useState(false)

  if (!stats.current || !stats.best) {
    return (
      <div className="mx-auto max-w-md space-y-5">
        <Panel className="text-center">
          <MysteryEmblem size={160} className="mx-auto" />
          <p className="mt-3 text-lg font-bold text-amber-100">記録がありません</p>
          <p className="mt-1 text-sm text-slate-400">MAX重量を登録するとランクが表示されます。</p>
          <Button variant="primary" className="mt-4 w-full" onClick={onRecord}>記録する</Button>
        </Panel>
        <Disclaimer />
      </div>
    )
  }

  const current = stats.current
  const rank = RANKS[stats.currentRankIndex!]
  const progress = progressOf(current.weightKg)
  const lastDelta = historyRows(data.records).at(-1)!.deltaKg
  const bestRank = rankOf(stats.best.weightKg)
  const { colors } = rank.tier

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <section
        className="hero"
        data-tier={rank.tier.id}
        style={{ ['--tier' as string]: colors.main, ['--tier-light' as string]: colors.light, ['--tier-gem' as string]: colors.gem }}
      >
        <p className="text-xs font-bold tracking-[0.3em] text-slate-400">CURRENT RANK</p>
        <motion.div key={rank.index} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
          <div className="emblem-float">
            <RankEmblem rank={rank} size="min(72vw, 290px)" className="mx-auto" />
          </div>
          <h1 className="rank-name text-[clamp(1.9rem,9vw,2.75rem)] leading-tight" style={{ color: colors.light }}>
            {rank.name}
          </h1>
          <Stars count={stats.currentStars} className="mt-1 block text-2xl" />
        </motion.div>

        <p className="mt-4 text-xs text-slate-400">現在のMAX</p>
        <p className="text-6xl font-black leading-none text-white tabular-nums">
          {formatWeight(current.weightKg, unit)}
          <span className="ml-1 text-xl text-slate-300">{unit}</span>
        </p>
        <p className="mt-2 text-xs text-slate-400">
          {formatDate(current.date)}
          {lastDelta !== null && <>　前回比 <span className="font-bold text-slate-200">{formatDelta(lastDelta, unit)}{unit}</span></>}
        </p>

        <div className="mt-5 text-left">
          <p className="mb-2 text-center text-sm text-slate-200">
            {progress.kind === 'rank' ? (
              <>次のランク <strong style={{ color: progress.nextRank!.tier.colors.light }}>{progress.nextRank!.name}</strong> まで あと </>
            ) : (
              <>次の星(★{progress.nextStar})まで あと </>
            )}
            <strong className="text-lg text-amber-200 tabular-nums">{formatRemaining(progress.remainingKg, unit)}{unit}</strong>
          </p>
          <ProgressBar
            label={progress.kind === 'rank' ? '次のランクへの進捗' : '次の星への進捗'}
            ratio={progress.ratio}
            from={`${formatThreshold(progress.fromKg, unit)}${unit}`}
            to={`${formatThreshold(progress.toKg, unit)}${unit}`}
          />
        </div>

        <Button variant="primary" className="mt-5 w-full" onClick={onRecord}>MAX重量を記録する</Button>
        <Button className="mt-3 w-full" onClick={() => setSharing(true)}>シェア用画像を作る</Button>
      </section>

      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3">
          <Stat label="過去最高記録" sub={<>{bestRank.name}・{formatDate(stats.best.date)}</>}>
            {formatWeight(stats.best.weightKg, unit)}<Unit>{unit}</Unit>
          </Stat>
          <Stat label="累計ランクアップ" sub="自己最高ランクの更新分">
            {stats.totalRankUps}<Unit>回</Unit>
          </Stat>
          {goalKg !== null && (
            <Stat
              label="目標重量"
              sub={
                reaches(current.weightKg, goalKg) ? (
                  <span className="text-sm font-bold text-emerald-300">目標達成!</span>
                ) : (
                  <span className="text-sm text-slate-200">目標まで あと <strong className="text-amber-200">{formatRemaining(goalKg - current.weightKg, unit)}{unit}</strong></span>
                )
              }
            >
              {formatWeight(goalKg, unit)}<Unit>{unit}</Unit>
            </Stat>
          )}
          {bodyWeightKg !== null && (
            <Stat label="体重比(参考)" sub="ランク判定には使いません">
              {(current.weightKg / bodyWeightKg).toFixed(2)}<Unit>倍</Unit>
            </Stat>
          )}
        </dl>
        <Panel>
          <StorageNote />
          <a href="#settings" className="mt-2 inline-block py-1 text-xs font-bold text-amber-200 underline">バックアップする</a>
        </Panel>
        <Disclaimer />
      </div>

      {sharing && (
        <ShareDialog
          source={{ rankIndex: rank.index, weightKg: current.weightKg, stars: stats.currentStars }}
          unit={unit}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  )
}
