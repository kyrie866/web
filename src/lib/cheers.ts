import { useEffect, useSyncExternalStore } from 'react'
import { DownError, cloudEnabled, fetchCheers, isDown, loadSnapshot, onDownChange, sendCheer } from './cloud'

/**
 * 全站共享的加油计数
 * - 打开页面拉一次，之后每 60 秒（仅页面可见时）刷新；减少请求量
 * - 点击先本地 +1，2 秒内的连点合并成一次请求（每次最多 20 下）
 * - 服务器返回的总数为准：被限速截掉的部分会自动回落，不会出现「刷新后不见了」的假数字
 * - 后端停服时进入维护模式：显示快照，按钮不再计数
 */
type State = {
  counts: Record<string, number>
  loaded: boolean
  mode: 'live' | 'snapshot'
  snapshotAt?: string
  limited: boolean // 本机点太快被限速
}
let state: State = { counts: {}, loaded: false, mode: 'live', limited: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

const pending: Record<string, number> = {}
let flushTimer: ReturnType<typeof setTimeout> | undefined
let lastLocalTap = 0
/** 被服务器限速后，本机暂停发送到这个时间（避免撞限速被自动拉黑） */
let backoffUntil = 0
let tapsThisSecond = 0

async function toSnapshot() {
  const s = await loadSnapshot()
  set({ counts: s?.cheers ?? {}, snapshotAt: s?.at, loaded: true, mode: 'snapshot' })
}

async function refresh() {
  if (!cloudEnabled) return toSnapshot()
  try {
    const rows = await fetchCheers()
    const counts: Record<string, number> = {}
    rows.forEach((r) => (counts[r.team_id] = Number(r.count)))
    Object.entries(pending).forEach(([k, v]) => (counts[k] = (counts[k] || 0) + v))
    set({ counts, loaded: true, mode: 'live' })
  } catch (e) {
    if (e instanceof DownError || !state.loaded) await toSnapshot()
  }
}

async function flush() {
  flushTimer = undefined
  const batch = Object.entries(pending)
  batch.forEach(([k]) => delete pending[k])
  for (const [team, n] of batch) {
    let left = n
    while (left > 0) {
      const ask = Math.min(20, left)
      left -= ask
      try {
        const total = Number(await sendCheer(team, ask))
        // 以服务器为准（被限速时总数会比本地少）
        const local = (state.counts[team] || 0) - left
        if (total < local) {
          set({ limited: true })
          backoffUntil = Date.now() + 30000
        }
        set({ counts: { ...state.counts, [team]: total + (pending[team] || 0) } })
      } catch (e) {
        if (e instanceof DownError) {
          await toSnapshot()
          return
        }
        // 被拉黑 / 关闭等：停 60 秒
        backoffUntil = Date.now() + 60000
        left = 0
      }
    }
  }
}

/** 点一下加油。返回 false 表示当前不可用（维护中）或点得过快 */
export function cheer(team: string) {
  if (state.mode !== 'live' || isDown()) return false
  if (Date.now() < backoffUntil) return false
  // 本地也限一下：每秒最多算 8 下，连点器点再多也只发这么多
  const now = Date.now()
  if (now - lastLocalTap > 1000) {
    lastLocalTap = now
    tapsThisSecond = 0
  }
  if (++tapsThisSecond > 8) return false
  pending[team] = (pending[team] || 0) + 1
  set({ counts: { ...state.counts, [team]: (state.counts[team] || 0) + 1 } })
  if (!flushTimer) flushTimer = setTimeout(flush, 2000)
  return true
}

let started = false
function start() {
  if (started) return
  started = true
  refresh()
  setInterval(() => document.visibilityState === 'visible' && !flushTimer && refresh(), 60000)
  addEventListener('pagehide', () => flushTimer && flush())
  onDownChange((d) => d && toSnapshot())
}

export function useCheers() {
  useEffect(start, [])
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
}
