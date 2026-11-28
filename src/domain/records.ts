import { MASTER_INDEX } from './ranks'
import { rankIndexOf, starsOf } from './rank'

export interface LiftRecord {
  id: string
  /** 'YYYY-MM-DD' */
  date: string
  weightKg: number
  /** 登録した順番。同じ日の記録では大きいほうが新しい */
  seq: number
}

/** 古い順(日付 → 登録順) */
export function sortRecords(records: readonly LiftRecord[]): LiftRecord[] {
  return [...records].sort((a, b) =>
    a.date === b.date ? a.seq - b.seq : a.date < b.date ? -1 : 1,
  )
}

export interface Stats {
  current: LiftRecord | null
  best: LiftRecord | null
  currentRankIndex: number | null
  bestRankIndex: number | null
  currentStars: number
  totalRankUps: number
}

/** すべての派生値は記録の履歴だけから毎回計算する(保存はしない) */
export function computeStats(records: readonly LiftRecord[]): Stats {
  const sorted = sortRecords(records)
  let best: LiftRecord | null = null
  let maxIndex: number | null = null
  let totalRankUps = 0

  for (const r of sorted) {
    if (!best || r.weightKg > best.weightKg) best = r
    const index = rankIndexOf(r.weightKg)
    if (maxIndex === null) {
      maxIndex = index // 一番古い記録は基準(0回)
    } else if (index > maxIndex) {
      totalRankUps += index - maxIndex
      maxIndex = index
    }
  }

  const current = sorted.at(-1) ?? null
  return {
    current,
    best,
    currentRankIndex: current ? rankIndexOf(current.weightKg) : null,
    bestRankIndex: maxIndex,
    currentStars: current ? starsOf(current.weightKg) : 0,
    totalRankUps,
  }
}

export interface HistoryRow {
  record: LiftRecord
  rankIndex: number
  stars: number
  /** 日付順で1つ前の記録との差。最初の記録は null */
  deltaKg: number | null
}

/** 古い順の履歴行 */
export function historyRows(records: readonly LiftRecord[]): HistoryRow[] {
  const sorted = sortRecords(records)
  return sorted.map((record, i) => ({
    record,
    rankIndex: rankIndexOf(record.weightKg),
    stars: starsOf(record.weightKg),
    deltaKg: i === 0 ? null : record.weightKg - sorted[i - 1].weightKg,
  }))
}

export const nextSeq = (records: readonly { seq: number }[]): number =>
  records.reduce((max, r) => Math.max(max, r.seq), 0) + 1

export const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function addRecord(
  records: readonly LiftRecord[],
  input: { date: string; weightKg: number; id?: string },
): { records: LiftRecord[]; added: LiftRecord } {
  const added: LiftRecord = {
    id: input.id ?? createId(),
    date: input.date,
    weightKg: input.weightKg,
    seq: nextSeq(records),
  }
  return { records: [...records, added], added }
}

/** 修正しても登録順(seq)は変えない */
export const updateRecord = (
  records: readonly LiftRecord[],
  id: string,
  patch: { date: string; weightKg: number },
): LiftRecord[] => records.map((r) => (r.id === id ? { ...r, ...patch } : r))

export const deleteRecord = (records: readonly LiftRecord[], id: string): LiftRecord[] =>
  records.filter((r) => r.id !== id)

export interface Certification {
  rankIndex: number
  weightKg: number
  stars: number
}

/**
 * 初回登録で発表する内容。昇格ではないので celebrationForAdd とは別に扱う。
 * 呼ぶのは初回画面で判定したときだけ(復元・インポートでは呼ばない)。
 */
export function certificationOf(records: readonly LiftRecord[]): Certification | null {
  const { current, currentRankIndex, currentStars } = computeStats(records)
  return current ? { rankIndex: currentRankIndex!, weightKg: current.weightKg, stars: currentStars } : null
}

export type Celebration =
  | { kind: 'first' | 'elite' | 'again'; rankIndex: number; weightKg: number; stars: number }
  | null

/**
 * 記録を「新しく追加した」ときの演出を決める。
 * 修正・削除・インポートではこの関数を呼ばないこと。
 *  - first: 初めて到達するランクへの昇格
 *  - elite: Master以上への初昇格
 *  - again: 到達したことがあるランクへの再昇格
 */
export function celebrationForAdd(
  before: readonly LiftRecord[],
  after: readonly LiftRecord[],
  addedId: string,
): Celebration {
  const prev = computeStats(before)
  const next = computeStats(after)
  // 初回登録、または現在のMAXが更新されない追加(過去の日付など)は演出なし
  if (!prev.current || !next.current || next.current.id !== addedId) return null

  const rankIndex = next.currentRankIndex!
  if (rankIndex <= prev.currentRankIndex!) return null

  const isFirst = rankIndex > prev.bestRankIndex!
  const kind = !isFirst ? 'again' : rankIndex >= MASTER_INDEX ? 'elite' : 'first'
  return { kind, rankIndex, weightKg: next.current.weightKg, stars: next.currentStars }
}
