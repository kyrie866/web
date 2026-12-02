/**
 * 回复提醒：记住本机发过的留言 / 短评（以及参与过的楼），有人新回复时在频道按钮上显示红点。
 * 只存在本机，不需要登录；每 2 分钟（页面在前台时）查一次回复数。
 */
import { useSyncExternalStore } from 'react'
import { getItem, setItem } from '../storage'

type Kind = 'c' | 'p'
const MINE = 'wuhu-cup.mine'
const SEEN = 'wuhu-cup.seen'
const ENV = 'international-stork-d4bl088a3cbb'
const BASE = `https://${ENV}.api.tcloudbasegateway.com/v1/rdb/rest`
const KEY = import.meta.env.VITE_CB_PUBLISHABLE_KEY as string | undefined

const read = <T,>(k: string, d: T): T => {
  try {
    return JSON.parse(getItem(k) || '') as T
  } catch {
    return d
  }
}
let mine = read<Record<Kind, number[]>>(MINE, { c: [], p: [] })
let seen = read<Record<string, number>>(SEEN, {})
let latest: Record<string, number> = {}
let dots: Record<Kind, number> = { c: 0, p: 0 }
const subs = new Set<() => void>()

function recompute() {
  const d = { c: 0, p: 0 }
  for (const [k, n] of Object.entries(latest)) d[k[0] as Kind] += Math.max(0, n - (seen[k] ?? 0))
  if (d.c !== dots.c || d.p !== dots.p) {
    dots = d
    subs.forEach((f) => f())
  }
}

/** 发帖 / 回复后调用：记住这层楼，并把当前回复数记为已读 */
export function rememberMine(kind: Kind, id: number, replies = 0) {
  if (!mine[kind].includes(id)) mine = { ...mine, [kind]: [...mine[kind], id].slice(-40) }
  setItem(MINE, JSON.stringify(mine))
  const k = kind + id
  seen = { ...seen, [k]: Math.max(seen[k] ?? 0, replies, latest[k] ?? 0) }
  setItem(SEEN, JSON.stringify(seen))
  recompute()
}

/** 打开对应频道后调用：全部标为已读 */
export function markSeen(kind: Kind) {
  let changed = false
  for (const [k, n] of Object.entries(latest)) {
    if (k[0] === kind && (seen[k] ?? 0) < n) {
      seen = { ...seen, [k]: n }
      changed = true
    }
  }
  if (changed) setItem(SEEN, JSON.stringify(seen))
  recompute()
}

async function poll() {
  if (!KEY || document.visibilityState !== 'visible') return
  for (const kind of ['c', 'p'] as Kind[]) {
    const ids = mine[kind]
    if (!ids.length) continue
    const table = kind === 'c' ? 'comments' : 'player_comments'
    try {
      const r = await fetch(`${BASE}/${table}?select=id,replies&id=in.(${ids.join(',')})`, { headers: { Authorization: `Bearer ${KEY}` } })
      if (!r.ok) return
      const rows = (await r.json()) as { id: number; replies: number }[]
      for (const row of rows) {
        const k = kind + row.id
        latest[k] = row.replies
        if (seen[k] === undefined) seen[k] = row.replies
      }
    } catch {
      return
    }
  }
  latest = { ...latest }
  recompute()
}

let started = false
export function startNotify() {
  if (started) return
  started = true
  setTimeout(poll, 3000)
  setInterval(poll, 120000)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && poll())
}

export function useDots() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => dots,
  )
}
