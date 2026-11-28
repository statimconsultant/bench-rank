/** 日付は端末のローカル時刻の 'YYYY-MM-DD' で扱う(toISOStringはUTCになるので使わない) */
export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isValidDateString(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return y >= 1900 && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

export function validateRecordDate(s: string, today: string = todayString()): string | null {
  if (s === '') return '日付を指定してください。'
  if (!isValidDateString(s)) return '日付が正しくありません。'
  if (s > today) return '未来の日付は登録できません。'
  return null
}

export const formatDate = (s: string): string => s.replaceAll('-', '/')
