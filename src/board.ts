export type Entry = { name: string; score: number }

/** A new key: scores from the old 90-second round do not compare. */
const KEY = 'last-pick.top10.v2'

function isEntry(value: unknown): value is Entry {
  const entry = value as Entry | null
  return typeof entry?.name === 'string' && Number.isFinite(entry.score)
}

function top10(entries: Entry[]): Entry[] {
  return entries.sort((a, b) => b.score - a.score).slice(0, 10)
}

/** The saved top 10, highest score first. Damaged entries are skipped. */
export function load(): Entry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? top10(saved.filter(isEntry)) : []
  } catch {
    return [] // Storage is blocked, or does not hold JSON.
  }
}

/** Adds an entry and returns the new list, even when it cannot be saved. */
export function add(entry: Entry): Entry[] {
  const list = top10([...load(), entry])
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage is blocked or full.
  }
  return list
}

export function clear(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Storage is blocked, so nothing was saved.
  }
}
