import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MysteryEmblem } from './components/MysteryEmblem'
import { RankEmblem } from './components/RankEmblem'
import { RANKS, TIERS, type TierId } from './domain/ranks'

const markup = (index: number) => renderToStaticMarkup(<RankEmblem rank={RANKS[index]} />)

/** 色の違いに頼らず形を比べる。色・説明文・毎回変わるIDは取り除く */
const shapeOf = (index: number) =>
  markup(index)
    .replace(/<defs>.*?<\/defs>/s, '')
    .replace(/ aria-label="[^"]*"/g, '')
    .replace(/#[0-9a-f]{3,8}\b/gi, '')
    .replace(/url\(#[^)]*\)/g, 'url()')

const partsOf = (index: number) => [...markup(index).matchAll(/data-part="(\w+)"/g)].map((m) => m[1])

const tierIds = Object.keys(TIERS) as TierId[]
const divided = tierIds.filter((id) => RANKS.some((r) => r.tier.id === id && r.division))

describe('ランクの紋章(剛力バーベル)', () => {
  it('色を除いた図形だけでも、31ランクすべてが違う', () => {
    expect(new Set(RANKS.map((r) => shapeOf(r.index))).size).toBe(RANKS.length)
  })

  it.each(divided)('%s は IV → I でプレートが1枚ずつ増え、衝撃波と背中の刃が順に加わる', (tier) => {
    const ranks = RANKS.filter((r) => r.tier.id === tier)
    expect(ranks.map((r) => r.division)).toEqual(['IV', 'III', 'II', 'I'])
    const parts = ranks.map((r) => partsOf(r.index))
    expect(parts.map((p) => p.filter((x) => x === 'plate').length)).toEqual([1, 2, 3, 4])
    expect(parts.map((p) => p.includes('shock'))).toEqual([false, true, true, true])
    expect(parts.map((p) => p.includes('blades'))).toEqual([false, false, true, true])
  })

  it.each(['master', 'grandmaster', 'challenger'])('%s はプレートが最大の4枚', (tier) => {
    const rank = RANKS.find((r) => r.tier.id === tier)!
    expect(partsOf(rank.index).filter((x) => x === 'plate')).toHaveLength(4)
  })

  it('ランクが上がるほど飾りが積み重なり、下のランクの飾りは減らない', () => {
    // 段をそろえて(各ランクの最上段どうしで)比べる
    const tops = tierIds.map((id) => RANKS.filter((r) => r.tier.id === id).at(-1)!)
    const decorations = tops.map((r) => new Set(partsOf(r.index)))
    decorations.slice(1).forEach((current, i) => {
      for (const part of decorations[i]) {
        // 下の小さな飾り(tip)は、Master以上では大きい飾り(spike)に置き換わる
        const kept = part === 'tip' && current.has('spike') ? true : current.has(part)
        expect(kept, `${tops[i + 1].name} に ${part} がない`).toBe(true)
      }
      expect(current.size).toBeGreaterThanOrEqual(decorations[i].size)
    })
  })

  it('iPhoneのSafariで消えないように、紋章の部品にCSSのfilterを使わない', () => {
    for (const r of RANKS) expect(markup(r.index)).not.toContain('filter')
  })

  it('未到達の紋章は、ランクの色を使わず灰色で描く(CSSのfilterにも頼らない)', () => {
    for (const rank of RANKS) {
      const svg = renderToStaticMarkup(<RankEmblem rank={rank} locked />)
      expect(svg).not.toContain('filter')
      for (const color of [rank.tier.emblem.main, rank.tier.emblem.accent, rank.tier.emblem.aura]) {
        expect(svg).not.toContain(color)
      }
      expect(svg).toContain('(未到達)')
    }
  })

  it('判定前の影絵は、ランクの色や数字を含まない', () => {
    const svg = renderToStaticMarkup(<MysteryEmblem />)
    expect(svg).toContain('?')
    for (const tier of Object.values(TIERS)) {
      for (const color of [...Object.values(tier.colors), tier.emblem.main, tier.emblem.accent, tier.emblem.aura]) {
        expect(svg).not.toContain(color)
      }
    }
    expect(svg).not.toMatch(/>\s*(IV|III|II|I)\s*</)
  })
})
