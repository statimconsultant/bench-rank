import { memo, useId } from 'react'
import type { Rank } from '../domain/ranks'

/**
 * このアプリ独自のランクアイコン(盾とバーベルがモチーフ)。
 * tier.level(0〜9)が上がるほど、翼・王冠・宝石・光輪が増える。
 */

// 装飾の量。添字は tier.level
const FEATHERS = [0, 1, 2, 2, 3, 3, 3, 4, 5, 6]
const FEATHER_LENGTH = [0, 30, 42, 52, 56, 60, 64, 68, 72, 76]
const CROWN_POINTS = [0, 0, 0, 1, 3, 3, 3, 5, 5, 5]

function featherPath(length: number, sharp: boolean): string {
  const l = length
  return sharp
    ? `M0,-7 L${l * 0.55},-12 L${l},-5 L${l * 0.62},0 L${l * 0.7},4 L0,8 Z`
    : `M0,-7 C${l * 0.3},-17 ${l * 0.72},-15 ${l},-6 C${l * 0.74},-2 ${l * 0.4},10 0,8 Z`
}

function Wing({ level, fill, stroke }: { level: number; fill: string; stroke: string }) {
  const count = FEATHERS[level]
  const base = FEATHER_LENGTH[level]
  const sharp = level === 6 || level === 8
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const t = count === 1 ? 0.5 : i / (count - 1)
        const angle = count === 1 ? -14 : -46 + t * 72
        const length = base * (1 - t * 0.38)
        return (
          <g key={i} transform={`translate(122 ${92 + t * 30}) rotate(${angle})`}>
            <path d={featherPath(length, sharp)} fill={fill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
            <path d={`M8,0 Q${length * 0.5},-6 ${length * 0.84},-6`} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
          </g>
        )
      })}
    </g>
  )
}

function Gem({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g>
      <path d={`M${x},${y - r * 1.35} L${x + r},${y} L${x},${y + r * 1.35} L${x - r},${y} Z`} fill={fill} stroke="#fff" strokeOpacity="0.75" strokeWidth="1" />
      <path d={`M${x},${y - r * 1.35} L${x},${y + r * 1.35} M${x - r},${y} L${x + r},${y}`} stroke="#fff" strokeOpacity="0.3" strokeWidth="0.8" />
      <path d={`M${x},${y - r * 1.35} L${x - r},${y} L${x},${y} Z`} fill="#fff" fillOpacity="0.38" />
    </g>
  )
}

interface Props {
  rank: Rank
  size?: number | string
  locked?: boolean
  /** 後光(大きく表示するとき用) */
  glow?: boolean
  className?: string
}

export const RankEmblem = memo(function RankEmblem({ rank, size = 120, locked, glow, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { level, colors } = rank.tier
  const metal = `url(#${uid}-metal)`
  const gem = `url(#${uid}-gem)`
  const face = `url(#${uid}-face)`
  const points = CROWN_POINTS[level]
  const rays = level >= 9 ? 24 : level >= 8 ? 18 : level >= 7 ? 12 : 0

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`${rank.name}のアイコン${locked ? '(未到達)' : ''}`}
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={colors.light} />
          <stop offset="0.48" stopColor={colors.main} />
          <stop offset="1" stopColor={colors.dark} />
        </linearGradient>
        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.dark} />
          <stop offset="1" stopColor="#070a14" />
        </linearGradient>
        <radialGradient id={`${uid}-gem`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor={colors.gem} />
          <stop offset="1" stopColor={colors.dark} />
        </radialGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor={colors.gem} stopOpacity="0.55" />
          <stop offset="1" stopColor={colors.gem} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g style={locked ? { filter: 'grayscale(1) brightness(0.55)', opacity: 0.6 } : undefined}>
        {glow && <circle cx="100" cy="104" r="96" fill={`url(#${uid}-glow)`} />}

        {rays > 0 && (
          <g fill={colors.gem} opacity="0.5">
            {Array.from({ length: rays }, (_, i) => (
              <path
                key={i}
                d={`M98,${i % 2 ? 24 : 8} L100,${i % 2 ? 12 : 0} L102,${i % 2 ? 24 : 8} L100,54 Z`}
                transform={`rotate(${(360 / rays) * i} 100 102)`}
              />
            ))}
            <circle cx="100" cy="102" r="66" fill="none" stroke={colors.light} strokeWidth="1.5" strokeDasharray="3 5" />
          </g>
        )}

        {level > 0 && (
          <>
            {level >= 9 && (
              <g opacity="0.75">
                <g transform="translate(0 16) translate(100 102) scale(0.9 1) translate(-100 -102)">
                  <Wing level={7} fill={gem} stroke={colors.light} />
                </g>
                <g transform="translate(200 16) scale(-1 1) translate(100 102) scale(0.9 1) translate(-100 -102)">
                  <Wing level={7} fill={gem} stroke={colors.light} />
                </g>
              </g>
            )}
            <Wing level={level} fill={metal} stroke={colors.dark} />
            <g transform="translate(200 0) scale(-1 1)">
              <Wing level={level} fill={metal} stroke={colors.dark} />
            </g>
          </>
        )}

        {/* 下部の飾り */}
        {level >= 5 && (
          <g>
            <path d="M80,146 L100,186 L120,146 L100,156 Z" fill={metal} stroke={colors.dark} strokeWidth="1.5" />
            <Gem x={100} y={162} r={5.5} fill={gem} />
          </g>
        )}

        {/* 盾 */}
        <path d="M100,52 L142,68 L137,122 Q127,146 100,162 Q73,146 63,122 L58,68 Z" fill={metal} stroke={colors.light} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M100,62 L133,75 L129,118 Q121,137 100,150 Q79,137 71,118 L67,75 Z" fill={face} stroke={colors.dark} strokeWidth="2" strokeLinejoin="round" />
        <path d="M100,62 L67,75 L71,118 Q79,137 100,150 Z" fill="#fff" fillOpacity="0.06" />

        {/* Iron / Bronze は鋲 */}
        {level <= 1 &&
          [[66, 74], [134, 74], [100, 156]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={colors.light} stroke={colors.dark} />
          ))}

        {/* バーベル */}
        <g fill={metal} stroke={colors.light} strokeOpacity="0.8" strokeWidth="0.8">
          <rect x="68" y="108" width="64" height="5" rx="2" />
          <rect x="77" y="96" width="6.5" height="29" rx="2.5" />
          <rect x="116.5" y="96" width="6.5" height="29" rx="2.5" />
          <rect x="70.5" y="101" width="5" height="19" rx="2" />
          <rect x="124.5" y="101" width="5" height="19" rx="2" />
        </g>

        {/* 中央の宝石 */}
        {level >= 2 && <Gem x={100} y={level >= 6 ? 108 : 110.5} r={level >= 6 ? 12 : 7 + (level - 2)} fill={gem} />}
        {level >= 4 && <Gem x={100} y={78} r={5} fill={gem} />}
        {level >= 8 && (
          <>
            <Gem x={85} y={134} r={4} fill={gem} />
            <Gem x={115} y={134} r={4} fill={gem} />
          </>
        )}

        {/* 王冠・頂部の飾り */}
        {points === 1 && (
          <g>
            <path d="M84,58 L100,32 L116,58 L100,51 Z" fill={metal} stroke={colors.light} strokeWidth="1.2" />
            <Gem x={100} y={46} r={3.5} fill={gem} />
          </g>
        )}
        {points === 3 && (
          <g>
            <path d="M74,60 L72,37 L87,48 L100,24 L113,48 L128,37 L126,60 L100,52 Z" fill={metal} stroke={colors.light} strokeWidth="1.2" strokeLinejoin="round" />
            <Gem x={100} y={44} r={4.5} fill={gem} />
          </g>
        )}
        {points === 5 && (
          <g>
            <path d="M71,62 L64,32 L79,45 L84,22 L93,40 L100,12 L107,40 L116,22 L121,45 L136,32 L129,62 L100,51 Z" fill={metal} stroke={colors.light} strokeWidth="1.2" strokeLinejoin="round" />
            <Gem x={100} y={38} r={6} fill={gem} />
            {level >= 9 && (
              <>
                <Gem x={80} y={49} r={3.5} fill={gem} />
                <Gem x={120} y={49} r={3.5} fill={gem} />
              </>
            )}
          </g>
        )}

        {/* ディビジョン表示 */}
        {rank.division && (
          <g>
            <path d="M78,164 L122,164 L128,174 L122,184 L78,184 L72,174 Z" fill="#080b16" stroke={colors.main} strokeWidth="1.8" />
            <text x="100" y="179.5" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Cinzel, Georgia, serif" fill={colors.light}>
              {rank.division}
            </text>
          </g>
        )}
      </g>

      {locked && (
        <g transform="translate(100 108)">
          <circle r="30" fill="#080b16" fillOpacity="0.85" stroke="#6b7794" strokeWidth="2.5" />
          <path d="M-9,-3 v-6 a9,9 0 0 1 18,0 v6" fill="none" stroke="#aab4cf" strokeWidth="4" />
          <rect x="-14" y="-4" width="28" height="21" rx="3" fill="#aab4cf" />
          <circle cy="5" r="3" fill="#080b16" />
        </g>
      )}
    </svg>
  )
})
