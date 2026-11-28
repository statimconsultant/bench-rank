// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { REVEAL_DELAY, REVEAL_DELAY_REDUCED } from './components/CertificationOverlay'
import { STORAGE_KEY, emptyData, exportJson } from './domain/storage'
import { addRecord } from './domain/records'

const sound = vi.hoisted(() => ({ played: [] as string[], stopped: 0 }))
vi.mock('./sound', () => ({
  unlockAudio: () => {},
  playFanfare: (kind: string) => {
    sound.played.push(kind)
    return () => void sound.stopped++
  },
}))

// framer-motion は端末の「視差効果を減らす」を最初の一回しか読まないので、
// テストでは値を切り替えられるように差し替える(実際の端末設定との連動はブラウザで確認する)
const motionSetting = vi.hoisted(() => ({ reduced: false }))
vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => motionSetting.reduced,
}))

beforeAll(() => {
  // jsdom にない機能を最低限だけ補う
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  window.scrollTo = () => {}
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }) as unknown as MediaQueryList
})

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
  sound.played = []
  sound.stopped = 0
  vi.useFakeTimers({ shouldAdvanceTime: false })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

async function renderApp() {
  const { default: App } = await import('./App')
  return render(<App />)
}

const overlay = () => document.querySelector<HTMLElement>('dialog[data-kind="certification"]')
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const button = (name: string | RegExp) => screen.getByRole('button', { name })

function register(weight: string) {
  fireEvent.change(screen.getByLabelText('現在のMAX重量(kg)'), { target: { value: weight } })
  fireEvent.click(button('ランクを判定する'))
}

describe('初回画面', () => {
  it('特定のランクの紋章を出さず、共通の影絵を表示する', async () => {
    await renderApp()
    expect(screen.getByRole('img', { name: 'まだ分からないランクの紋章' }).textContent).toBe('?')
    expect(screen.queryAllByRole('img', { name: /のアイコン/ })).toHaveLength(0)
  })

  it('重量欄は空で、「重量を入力」と案内する', async () => {
    await renderApp()
    const input = screen.getByLabelText('現在のMAX重量(kg)') as HTMLInputElement
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('重量を入力')
  })

  it('保存場所の一文は常に出し、詳しい説明は閉じた状態で用意する。基準の注記は残る', async () => {
    await renderApp()
    const sentence = screen.getByText('記録はこの端末内に保存されます。')
    expect(sentence.closest('details')).toBeNull()
    const details = document.querySelector('details')!
    expect(details.open).toBe(false)
    expect(details.textContent).toContain('詳しく見る')
    expect(details.textContent).toContain('バックアップ(エクスポート)')
    expect(details.textContent).toContain('インポート')
    expect(screen.getByText(/独自のゲーム化基準/).closest('details')).toBeNull()
    expect(document.body.textContent).not.toMatch(/Riot|League of Legends|非公式/)
  })

  it('入力が不正なら認定は始まらない', async () => {
    await renderApp()
    register('abc')
    expect(overlay()).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})

describe('ランク認定の演出', () => {
  it('発表前は紋章もランク名も画面のどこにもなく、時間がたつと発表する', async () => {
    await renderApp()
    register('61')
    expect(overlay()!.dataset.phase).toBe('intro')
    expect(overlay()!.textContent).toContain('あなたのランクは…')
    expect(document.body.textContent).not.toContain('Bronze')
    expect(document.querySelectorAll('[aria-label*="のアイコン"]')).toHaveLength(0)

    advance(REVEAL_DELAY - 1)
    expect(overlay()!.dataset.phase).toBe('intro')
    advance(1)
    expect(overlay()!.dataset.phase).toBe('reveal')
    expect(overlay()!.textContent).toContain('Bronze I')
    expect(overlay()!.textContent).toContain('61kg')
    expect(overlay()!.querySelector('[aria-label="Bronze Iのアイコン"]')).not.toBeNull()
    expect(document.body.textContent).not.toContain('RANK UP')
  })

  it('閉じるとメイン画面になり、累計ランクアップは0回', async () => {
    await renderApp()
    register('61')
    advance(REVEAL_DELAY)
    fireEvent.click(button('閉じる'))
    expect(overlay()).toBeNull()
    expect(screen.getByText('累計ランクアップ').parentElement!.textContent).toContain('0回')
  })

  it('発表前にスキップできる。記録は保存されている', async () => {
    await renderApp()
    register('61')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).records).toHaveLength(1)
    fireEvent.click(button('スキップ'))
    expect(overlay()).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Bronze I')
    advance(REVEAL_DELAY * 2)
    expect(overlay()).toBeNull()
  })

  it('Challengerは星も表示する', async () => {
    await renderApp()
    register('152.5')
    advance(REVEAL_DELAY)
    expect(overlay()!.textContent).toContain('Challenger')
    expect(overlay()!.querySelector('[aria-label="星12個"]')!.textContent).toBe('★×12')
  })

  it('「視差効果を減らす」では早めに発表し、光線と粒子を出さない', async () => {
    motionSetting.reduced = true
    try {
      await renderApp()
      register('100')
      advance(REVEAL_DELAY_REDUCED)
      expect(overlay()!.dataset.phase).toBe('reveal')
      expect(overlay()!.querySelectorAll('.rays, span.rounded-full')).toHaveLength(0)
    } finally {
      motionSetting.reduced = false
    }
  })

  it('通常の動きでは光線と粒子を出す', async () => {
    await renderApp()
    register('100')
    advance(REVEAL_DELAY)
    expect(overlay()!.querySelectorAll('.rays')).toHaveLength(1)
    expect(overlay()!.querySelectorAll('span.rounded-full').length).toBeGreaterThan(0)
  })

  it('効果音は初期設定(オフ)なので鳴らない', async () => {
    await renderApp()
    register('61')
    advance(REVEAL_DELAY)
    expect(sound.played).toEqual([])
  })

  it('効果音がオンなら発表の瞬間に鳴り、閉じると止まる', async () => {
    const { CertificationOverlay } = await import('./components/CertificationOverlay')
    const view = render(<CertificationOverlay certification={{ rankIndex: 7, weightKg: 61, stars: 0 }} unit="kg" sound onClose={() => {}} />)
    expect(sound.played).toEqual([])
    advance(REVEAL_DELAY)
    expect(sound.played).toEqual(['first'])
    view.unmount()
    expect(sound.stopped).toBe(1)
  })

  it('バックアップからの復元では表示しない', async () => {
    await renderApp()
    const data = emptyData()
    data.records = addRecord(data.records, { date: '2026-01-01', weightKg: 130 }).records
    const file = new File([exportJson(data)], 'b.json', { type: 'application/json' })
    await act(async () => void fireEvent.change(screen.getByTestId('import-file'), { target: { files: [file] } }))
    // ファイルの読み込みは非同期なので、確認画面が出るまで待つ
    vi.useRealTimers()
    fireEvent.click(await screen.findByRole('button', { name: '置き換える' }))
    expect(overlay()).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Challenger')
  })

  it('保存済みの記録がある起動や、その後の記録追加では表示しない', async () => {
    const data = emptyData()
    data.records = addRecord(data.records, { date: '2026-01-01', weightKg: 60 }).records
    localStorage.setItem(STORAGE_KEY, exportJson(data))
    await renderApp()
    expect(overlay()).toBeNull()
    fireEvent.click(button('MAX重量を記録する'))
    fireEvent.change(screen.getByLabelText('挙げたMAX重量(kg)'), { target: { value: '70' } })
    fireEvent.click(button('保存してランク判定'))
    expect(overlay()).toBeNull()
    expect(document.querySelector<HTMLElement>('dialog.celebration')!.dataset.kind).toBe('first')
  })
})

describe('シェア用画像の画面', () => {
  async function openShare(weightKg: number) {
    const data = emptyData()
    data.records = addRecord(data.records, { date: '2026-01-01', weightKg }).records
    data.settings.bodyWeightKg = 68.4
    localStorage.setItem(STORAGE_KEY, exportJson(data))
    await renderApp()
    fireEvent.click(button('シェア用画像を作る'))
  }

  it('作成前に重量の表示を選べる(初期は表示)', async () => {
    await openShare(61)
    const checkbox = screen.getByRole('checkbox', { name: '現在のMAX重量を表示する' }) as HTMLInputElement
    expect(checkbox.checked).toBe(true)
    expect(button('画像を作成')).toBeTruthy()
    fireEvent.click(checkbox)
    expect(checkbox.checked).toBe(false)
    expect(screen.queryByText(/おおよその重量は分かります/)).toBeNull()
  })

  it('星があるのに重量を隠すときは、おおよその重量が分かると知らせる', async () => {
    await openShare(130)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByText(/おおよその重量は分かります/)).toBeTruthy()
  })
})
