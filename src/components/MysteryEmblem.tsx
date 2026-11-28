/**
 * 判定前に表示する共通の影絵。
 * どのランクか分からないように、ランクの色や装飾(王冠・宝石・段の数字)は使わない。
 */
export function MysteryEmblem({ size = 170, className }: { size?: number | string; className?: string }) {
  const wing = 'M128,78 L186,62 L168,88 L188,96 L164,110 L176,126 L132,130 Z'
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="まだ分からないランクの紋章">
      <defs>
        <radialGradient id="mystery-glow">
          <stop offset="0" stopColor="#8493c4" stopOpacity="0.35" />
          <stop offset="1" stopColor="#8493c4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="102" r="96" fill="url(#mystery-glow)" />
      <g fill="#171e35" stroke="#5b6894" strokeWidth="2" strokeLinejoin="round">
        <path d={wing} />
        <path d={wing} transform="translate(200 0) scale(-1 1)" />
        <path d="M100,40 L144,62 L138,124 Q127,150 100,170 Q73,150 62,124 L56,62 Z" />
      </g>
      <text x="100" y="130" textAnchor="middle" fontSize="72" fontWeight="700" fontFamily="Cinzel, Georgia, serif" fill="#c3cde8">
        ?
      </text>
    </svg>
  )
}
