import { memo, useId } from 'react'
import type { EmblemColors, Rank } from '../domain/ranks'

/**
 * このアプリ独自のランクアイコン「剛力バーベル」。
 * しなるほど重いバーベルがモチーフ。
 *  - 段(IV → I): 片側のプレートが1枚 → 4枚に増える。III以上は衝撃波、II以上は背中の刃が加わる
 *  - ランク(tier.level 0〜9): 鋲・宝石・王冠・翼などの飾りが順に積み重なる
 *
 * iPhoneのSafariでも同じ見た目になるように、CSSのfilterは使わず、SVGの図形とグラデーションだけで描く。
 */

/** 段の違い。IV=0 〜 I=3。段のないランク(Master以上)は最大の3 */
const GRADE = { IV: 0, III: 1, II: 2, I: 3 } as const

type Point = readonly [number, number]

const toPoints = (points: readonly Point[]) => points.map(([x, y]) => `${x},${y}`).join(' ')
const flip = (points: readonly Point[]): Point[] => points.map(([x, y]) => [200 - x, y])
const diamond = (x: number, y: number, w: number, h: number): Point[] => [[x, y - h], [x + w, y], [x, y + h], [x - w, y]]

const OUTLINE = '#05060c'

/** 未到達の色。SafariではSVG内の部品にCSSの灰色化が効かないので、色そのものを置き換える */
const LOCKED_COLORS: EmblemColors = {
  white: '#9a9ea8', light: '#6f737d', main: '#4b4f59', deep: '#2c2f37', shadow: '#15171c', accent: '#767b86', aura: '#4b4f59',
}

/** 飾りの形(左半分。右は左右反転する) */
const SHAPE = {
  backBlades: [[88, 74], [40, 28], [62, 66], [14, 48], [52, 84], [90, 96]],
  wings: [[80, 50], [56, 4], [58, 30], [34, 10], [48, 44], [26, 34], [60, 66]],
  fins: [[70, 128], [30, 172], [56, 158], [50, 190], [78, 164], [92, 148]],
  shield: [[100, 34], [62, 54], [66, 126], [100, 170]],
  innerShield: [[100, 58], [74, 76], [76, 126], [100, 148]],
  window: [[100, 70], [84, 82], [86, 120], [100, 134]],
  crown: [[100, 40], [74, 30], [70, 8], [88, 20], [100, 2]],
  crownSides: [[76, 42], [46, 22], [66, 46]],
  tip: [[100, 168], [84, 162], [90, 178], [100, 188]],
  spike: [[100, 172], [70, 158], [82, 180], [100, 198]],
} satisfies Record<string, Point[]>

interface Props {
  rank: Rank
  size?: number | string
  locked?: boolean
  className?: string
}

export const RankEmblem = memo(function RankEmblem({ rank, size = 120, locked, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { level } = rank.tier
  const c = locked ? LOCKED_COLORS : rank.tier.emblem
  const grade = rank.division ? GRADE[rank.division] : 3
  const url = (name: string | number) => `url(#${uid}-${name})`

  const gradients: [string, [number, string][]][] = [
    ['0', [[0, c.white], [0.35, c.light], [0.6, c.main], [0.72, c.light], [1, c.deep]]],
    ['1', [[0, c.light], [0.55, c.main], [1, c.deep]]],
    ['2', [[0, c.main], [0.5, c.deep], [0.68, c.main], [1, c.shadow]]],
    ['3', [[0, c.deep], [1, c.shadow]]],
    ['4', [[0, c.shadow], [1, '#04050a']]],
  ]

  /** 左右対称の面。shadeが大きいほど暗く、右側は一段暗くして立体に見せる */
  const facet = (points: readonly Point[], shade: number, rim = false) => (
    <>
      <polygon points={toPoints(points)} fill={url(shade)} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points={toPoints(flip(points))} fill={url(Math.min(4, shade + 1))} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
      {rim && <polyline points={toPoints(points)} fill="none" stroke={c.white} strokeOpacity="0.65" strokeWidth="1" />}
    </>
  )

  const halo = (x: number, y: number, r: number) => <circle cx={x} cy={y} r={r} fill={url('halo')} />

  const gem = (x: number, y: number, w: number, h: number) => (
    <>
      {halo(x, y, h * 1.7)}
      <polygon points={toPoints(diamond(x, y, w, h))} fill={url('gem')} stroke={c.white} strokeWidth="1.4" />
      <polygon points={toPoints([[x, y - h], [x - w, y], [x, y]])} fill="#fff" opacity="0.45" />
    </>
  )

  const rays = level >= 9 ? 28 : level >= 7 ? 22 : level >= 3 ? 18 : grade >= 3 ? 12 : 0
  const power = Math.min(1, 0.45 + grade * 0.13 + (level >= 3 ? 0.15 : 0))

  return (
    <svg
      viewBox="-6 -6 212 212"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`${rank.name}のアイコン${locked ? '(未到達)' : ''}`}
    >
      <defs>
        {gradients.map(([name, stops]) => (
          <linearGradient key={name} id={`${uid}-${name}`} x1="0" y1="0" x2="0.25" y2="1">
            {stops.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id={`${uid}-gem`} cx="0.45" cy="0.4" r="0.65">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.3" stopColor={c.white} />
          <stop offset="0.55" stopColor={c.accent} />
          <stop offset="1" stopColor={c.deep} />
        </radialGradient>
        <radialGradient id={`${uid}-halo`}>
          <stop offset="0" stopColor={c.accent} stopOpacity="0.85" />
          <stop offset="0.45" stopColor={c.accent} stopOpacity="0.35" />
          <stop offset="1" stopColor={c.accent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-aura`}>
          <stop offset="0" stopColor={c.aura} stopOpacity="0.75" />
          <stop offset="0.5" stopColor={c.aura} stopOpacity="0.22" />
          <stop offset="1" stopColor={c.aura} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g opacity={locked ? 0.65 : undefined}>
        <circle cx="100" cy="100" r="100" fill={url('aura')} opacity={power} />
        {Array.from({ length: rays }, (_, i) => (
          <path
            key={i}
            d={`M99,${i % 2 ? 22 : 4} L100,0 L101,${i % 2 ? 22 : 4} L100,62 Z`}
            fill={c.aura}
            opacity={i % 2 ? 0.28 : 0.5}
            transform={`rotate(${(360 / rays) * i} 100 100)`}
          />
        ))}

        {/* 背面の飾り */}
        {level >= 5 && <g data-part="wings">{facet(SHAPE.wings, 0, true)}</g>}
        {level >= 6 && <g data-part="fins">{facet(SHAPE.fins, 1, true)}</g>}
        {grade >= 2 && <g data-part="blades">{facet(SHAPE.backBlades, 2, true)}</g>}

        {facet(SHAPE.shield, 3, true)}

        {/* しなるバーベルのシャフト */}
        <path
          d="M2,88 Q40,100 100,100 Q160,100 198,88 L198,98 Q160,114 100,114 Q40,114 2,98 Z"
          fill={url(0)}
          stroke={OUTLINE}
          strokeWidth="1.8"
        />

        {/* プレート。内側の1枚が最も大きく、段が上がるほど外側に増える */}
        {Array.from({ length: grade + 1 }, (_, n) => grade - n).map((i) => {
          const x = 50 - i * 14
          const h = 96 - i * 13
          const y = 103 - h / 2 - i * 3.5
          const plate: Point[] = [[x, y + 6], [x + 5, y], [x + 14, y], [x + 14, y + h], [x + 5, y + h], [x, y + h - 6]]
          return (
            <g key={i} data-part="plate">
              {facet(plate, i % 2 ? 1 : 0, true)}
            </g>
          )
        })}

        {facet(SHAPE.innerShield, 1, true)}
        {facet(SHAPE.window, 4)}
        {gem(100, 101, 13, 22)}

        {/* 衝撃波 */}
        {grade >= 1 && (
          <g data-part="shock" fill="none" strokeLinecap="round">
            <path d="M54,172 L72,160 M146,172 L128,160 M46,36 L66,48 M154,36 L134,48" stroke={c.accent} strokeOpacity="0.35" strokeWidth="9" />
            <path d="M54,172 L72,160 M146,172 L128,160 M46,36 L66,48 M154,36 L134,48" stroke={c.accent} strokeWidth="4" />
          </g>
        )}

        {/* ランクが上がるほど積み重なる飾り */}
        {level >= 1 && (
          <g data-part="rivets" fill={c.white} stroke={OUTLINE} strokeWidth="1">
            {[[79, 80], [121, 80], [80, 124], [120, 124]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" />
            ))}
          </g>
        )}
        {level >= 4 && level < 7 && <g data-part="tip">{facet(SHAPE.tip, 0, true)}</g>}
        {level >= 7 && (
          <g data-part="spike">
            {level >= 4 && facet(SHAPE.spike, 0, true)}
            {facet(SHAPE.crownSides, 1, true)}
          </g>
        )}
        {level >= 3 && <g data-part="crown">{facet(SHAPE.crown, 0, true)}</g>}
        {level >= 2 && <g data-part="topgem">{gem(100, level >= 3 ? 28 : 46, 5, 7.5)}</g>}
        {level >= 8 && (
          <g data-part="sidegems">
            {gem(46, 22, 5, 9)}
            {gem(154, 22, 5, 9)}
          </g>
        )}
        {level >= 9 && (
          <g data-part="sparks">
            {[[18, 44, 4], [182, 44, 4], [14, 140, 3], [186, 140, 3]].map(([x, y, r]) => (
              <g key={`${x}-${y}`}>{gem(x, y, r, r * 2.2)}</g>
            ))}
          </g>
        )}
      </g>

      {locked && (
        <g transform="translate(100 104)">
          <circle r="30" fill="#080b16" fillOpacity="0.85" stroke="#6b7794" strokeWidth="2.5" />
          <path d="M-9,-3 v-6 a9,9 0 0 1 18,0 v6" fill="none" stroke="#aab4cf" strokeWidth="4" />
          <rect x="-14" y="-4" width="28" height="21" rx="3" fill="#aab4cf" />
          <circle cy="5" r="3" fill="#080b16" />
        </g>
      )}
    </svg>
  )
})
