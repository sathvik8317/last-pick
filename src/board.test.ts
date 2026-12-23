import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { add, clear, load } from './board'

/** Stands in for the browser's localStorage. */
function fakeStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()))
afterEach(() => vi.unstubAllGlobals())

test('starts empty, keeps the highest score first, and clears', () => {
  expect(load()).toEqual([])
  add({ name: 'LOW', score: 100 })
  add({ name: 'TOP', score: 900 })
  add({ name: 'MID', score: 500 })
  expect(load().map((entry) => entry.name)).toEqual(['TOP', 'MID', 'LOW'])
  clear()
  expect(load()).toEqual([])
})

test('drops the 11th, and an equal score goes below the earlier one', () => {
  for (let i = 1; i <= 10; i++) add({ name: `P${i}`, score: i * 100 })
  expect(add({ name: 'NEW', score: 200 }).map((entry) => entry.name)).toEqual([
    'P10', 'P9', 'P8', 'P7', 'P6', 'P5', 'P4', 'P3', 'P2', 'NEW',
  ])
  expect(add({ name: 'BAD', score: 50 }).map((entry) => entry.name)).not.toContain('BAD')
  expect(load()).toHaveLength(10)
})

test.each(['{not json', 'null', '42', '{"name":"AAA"}', '[null, 7, {"name":"AAA"}, {"name":1,"score":2}]'])(
  'damaged storage %s reads as empty and can be written again',
  (damaged) => {
    const storage = fakeStorage()
    vi.stubGlobal('localStorage', { ...storage, getItem: () => damaged })
    expect(load()).toEqual([])
    expect(add({ name: 'AAA', score: 100 })).toEqual([{ name: 'AAA', score: 100 }])
  },
)

test('one damaged entry does not lose the good ones', () => {
  vi.stubGlobal('localStorage', {
    ...fakeStorage(),
    getItem: () => '[{"name":"LOW","score":1}, null, {"name":"TOP","score":9}]',
  })
  expect(load().map((entry) => entry.name)).toEqual(['TOP', 'LOW'])
})

test('blocked storage never throws', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
  expect(load()).toEqual([])
  expect(add({ name: 'AAA', score: 100 })).toEqual([{ name: 'AAA', score: 100 }])
  expect(clear).not.toThrow()
})
