import { useCallback, useEffect, useRef, useState } from 'react'
import { STORAGE_KEY, loadData, saveData, type AppData, type LoadResult } from '../domain/storage'

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const load = (): LoadResult => {
  const storage = getStorage()
  return storage ? loadData(storage) : { status: 'unavailable' }
}

export function useAppData() {
  const [initial, setInitial] = useState(load)
  const [data, setData] = useState<AppData | null>(initial.status === 'ok' ? initial.data : null)
  const [saveFailed, setSaveFailed] = useState(initial.status === 'unavailable')
  const latest = useRef(data)

  const apply = useCallback((next: AppData | null) => {
    latest.current = next
    setData(next)
  }, [])

  /** 画面の更新と同時に保存する */
  const commit = useCallback(
    (next: AppData) => {
      apply(next)
      const storage = getStorage()
      setSaveFailed(!storage || !saveData(storage, next))
    },
    [apply],
  )

  const clear = useCallback(() => {
    apply(null)
    setInitial({ status: 'empty' })
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      setSaveFailed(true)
    }
  }, [apply])

  // 別のタブで変更されたら読み直す(古い内容で上書きしないように)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY && e.key !== null) return
      const result = load()
      setInitial(result)
      apply(result.status === 'ok' ? result.data : null)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [apply])

  const corrupt = data === null && initial.status === 'corrupt' ? initial : null

  return { data, latest, commit, clear, saveFailed, corrupt }
}
