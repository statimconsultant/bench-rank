import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from 'framer-motion'
import { formatDate } from '../domain/date'
import { RANKS } from '../domain/ranks'
import type { HistoryRow } from '../domain/records'
import { formatWeight, fromKg, type Unit } from '../domain/units'

const DAY = 86_400_000
const LINE = '#3d9be9'
const GOAL = '#f2b84b'
const SURFACE = '#0e1428'

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`)

interface Point {
  t: number
  value: number
  date: string
  weight: string
  rank: string
}

function ChartTooltip({ active, payload, unit }: { active?: boolean; payload?: readonly { payload: Point }[]; unit: Unit }) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400">{formatDate(point.date)}</p>
      <p className="text-base font-bold text-white">{point.weight}{unit}</p>
      <p className="text-slate-300">{point.rank}</p>
    </div>
  )
}

export default function WeightChart({ rows, goalKg, unit }: { rows: HistoryRow[]; goalKg: number | null; unit: Unit }) {
  const reduced = useReducedMotion()
  const points: Point[] = rows.map((row) => ({
    t: toTime(row.record.date),
    value: fromKg(row.record.weightKg, unit),
    date: row.record.date,
    weight: formatWeight(row.record.weightKg, unit),
    rank: RANKS[row.rankIndex].name,
  }))
  const goal = goalKg === null ? null : fromKg(goalKg, unit)

  const values = goal === null ? points.map((p) => p.value) : [...points.map((p) => p.value), goal]
  const min = Math.min(...values)
  const max = Math.max(...values)
  // 1件だけ・全部同じ値でも軸に幅を持たせる
  const pad = Math.max((max - min) * 0.15, unit === 'kg' ? 5 : 10)
  // 目盛りは切りのよい値で等間隔にする(区間は最大5つ程度)
  const rawStep = (max - min + pad * 2) / 4
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep)!
  const yMin = Math.max(0, Math.floor((min - pad) / step) * step)
  const yMax = Math.ceil((max + pad) / step) * step
  const yTicks = Array.from({ length: Math.round((yMax - yMin) / step) + 1 }, (_, i) => yMin + i * step)

  const first = points[0].t
  const last = points[points.length - 1].t
  const xDomain: [number, number] = first === last ? [first - DAY, last + DAY] : [first, last]
  const xTicks = first === last ? [first] : last - first <= 3 * DAY ? [first, last] : [first, Math.round((first + last) / 2 / DAY) * DAY, last]
  const longSpan = last - first > 320 * DAY

  const tickLabel = (t: number) => {
    const iso = new Date(t).toISOString()
    return longSpan ? `${iso.slice(2, 4)}/${iso.slice(5, 7)}` : `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`
  }

  return (
    <figure aria-label={`MAX重量の推移グラフ(${points.length}件)。各記録の値は下の一覧にあります。`}>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={points} margin={{ top: 14, right: 18, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#28314f" vertical={false} />
          <XAxis
            dataKey="t" type="number" domain={xDomain} ticks={xTicks} tickFormatter={tickLabel}
            stroke="#3a4568" tick={{ fill: '#98a2bd', fontSize: 11 }} tickLine={false} padding={{ left: 8, right: 8 }}
          />
          <YAxis domain={[yMin, yMax]} ticks={yTicks} interval={0} width={40} tick={{ fill: '#98a2bd', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ stroke: '#58648c', strokeWidth: 1 }} />
          {goal !== null && (
            <ReferenceLine
              y={goal} stroke={GOAL} strokeDasharray="6 4" strokeWidth={2}
              label={{ value: `目標 ${formatWeight(goalKg!, unit)}${unit}`, position: 'insideBottomLeft', fill: '#e8ecf7', fontSize: 11 }}
            />
          )}
          <Line
            dataKey="value" type="linear" stroke={LINE} strokeWidth={2}
            dot={points.length > 60 ? false : { r: 4.5, fill: LINE, stroke: SURFACE, strokeWidth: 2 }}
            activeDot={{ r: 7, fill: LINE, stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={!reduced}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  )
}
