/** 効果音はWeb Audioでその場で合成する(音声ファイルを持たないのでオフラインでも鳴る) */

let context: AudioContext | null = null

export function unlockAudio(): void {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    context = null // 音が使えない環境では無音で続ける
  }
}

type Kind = 'again' | 'first' | 'elite'

// [周波数Hz, 開始秒, 長さ秒]
const SCORES: Record<Kind, [number, number, number][]> = {
  again: [[523.25, 0, 0.18], [783.99, 0.1, 0.35]],
  first: [[392, 0, 0.2], [523.25, 0.12, 0.2], [659.25, 0.24, 0.2], [783.99, 0.36, 0.9], [523.25, 0.36, 0.9]],
  elite: [
    [261.63, 0, 0.3], [392, 0.15, 0.3], [523.25, 0.3, 0.3], [659.25, 0.45, 0.3],
    [783.99, 0.6, 1.5], [1046.5, 0.75, 1.4], [523.25, 0.6, 1.5], [130.81, 0.6, 1.6],
  ],
}

export function playFanfare(kind: Kind): () => void {
  const ctx = context
  if (!ctx) return () => {}
  const master = ctx.createGain()
  master.gain.value = 0.18
  master.connect(ctx.destination)
  for (const [frequency, start, duration] of SCORES[kind]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime + start
    osc.type = 'triangle'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.8, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(master)
    osc.start(t)
    osc.stop(t + duration + 0.05)
  }
  // 演出をスキップしたら音も止める
  return () => master.disconnect()
}
