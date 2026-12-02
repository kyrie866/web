/** 首页互动入口上的实时数字（多少人在押、今天多少条留言…），全站共用一份，每分钟刷新 */
import { useEffect, useSyncExternalStore } from 'react'
import { fetchHomeStats, type HomeStats } from './cloud'

let stats: HomeStats | null = null
const subs = new Set<() => void>()
let started = false

async function load() {
  try {
    stats = await fetchHomeStats()
    subs.forEach((f) => f())
  } catch {
    /* 维护中就不显示数字 */
  }
}

function start() {
  if (started) return
  started = true
  load()
  setInterval(() => document.visibilityState === 'visible' && load(), 60000)
}

export function useHomeStats() {
  useEffect(start, [])
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => stats,
  )
}
