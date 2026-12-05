// 生词本：存在 localStorage，带间隔复习（Leitner 盒子）。
// 每条：{ ko, zh, ro, ex:[ko,zh]?, src, added, box, due, reps, lapses, last }
// box 0..5 对应下次复习间隔（天）：0 → 当天再来，1 → 1 天，2 → 3 天，3 → 7 天，4 → 14 天，5 → 30 天。
import { useSyncExternalStore } from 'react'

const KEY = 'korean-starter-vocab-v1'
export const BOX_DAYS = [0, 1, 3, 7, 14, 30]
const DAY = 86400000

let cache = null
const listeners = new Set()

function read() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function getAll() {
  if (cache === null) cache = read()
  return cache
}

function commit(next) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* 隐私模式等写不进去也不影响本次使用 */
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn) {
  listeners.add(fn)
  const onStorage = (e) => {
    if (e.key === KEY) {
      cache = read()
      fn()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener('storage', onStorage)
  }
}

export function useVocab() {
  return useSyncExternalStore(subscribe, getAll, getAll)
}

export const hasWord = (list, ko) => list.some((w) => w.ko === ko)

export function addWord({ ko, zh, ro, ex, src }) {
  const list = getAll()
  if (!ko || hasWord(list, ko)) return
  const now = Date.now()
  commit([...list, { ko, zh: zh || '', ro: ro || '', ex: ex || null, src: src || '', added: now, box: 0, due: now, reps: 0, lapses: 0, last: 0 }])
}

export function removeWord(ko) {
  commit(getAll().filter((w) => w.ko !== ko))
}

export function toggleWord(item) {
  if (hasWord(getAll(), item.ko)) removeWord(item.ko)
  else addWord(item)
}

// 评分：'know' 记得 / 'fuzzy' 模糊 / 'forget' 忘了
export function gradeWord(ko, grade) {
  const now = Date.now()
  commit(
    getAll().map((w) => {
      if (w.ko !== ko) return w
      let box = w.box
      let lapses = w.lapses
      if (grade === 'know') box = Math.min(box + 1, BOX_DAYS.length - 1)
      else if (grade === 'fuzzy') box = Math.max(box, 1) // 模糊：至少明天再看，不升级
      else {
        box = 0
        lapses += 1
      }
      // 当天再来 = 10 分钟后；其余按天数
      const due = box === 0 ? now + 10 * 60000 : now + BOX_DAYS[box] * DAY
      return { ...w, box, lapses, reps: w.reps + 1, last: now, due }
    }),
  )
}

export const dueWords = (list, now = Date.now()) => list.filter((w) => w.due <= now).sort((a, b) => a.due - b.due)

// 下一次复习到期时间（用于提示）
export function nextDue(list) {
  const future = list.filter((w) => w.due > Date.now()).map((w) => w.due)
  return future.length ? Math.min(...future) : null
}

export function clearAll() {
  commit([])
}

export function importWords(arr) {
  const have = new Set(getAll().map((w) => w.ko))
  const add = arr.filter((w) => w && w.ko && !have.has(w.ko))
  if (add.length) commit([...getAll(), ...add])
  return add.length
}

export function exportJson() {
  return JSON.stringify(getAll(), null, 2)
}
