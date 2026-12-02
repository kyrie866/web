/**
 * 本机发过的评论（用来在自己的评论上显示「删除」）。
 * 打开页面问一次服务器（按设备号），之后发帖 / 回复时本地追加。
 */
import { useEffect, useSyncExternalStore } from 'react'
import { deleteMyComment, fetchMyCommentIds } from './cloud'

type Kind = 'c' | 'p'
let ids: Record<Kind, Set<number>> = { c: new Set(), p: new Set() }
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
let started = false

function start() {
  if (started) return
  started = true
  fetchMyCommentIds()
    .then((r) => {
      ids = { c: new Set([...ids.c, ...(r?.c ?? [])]), p: new Set([...ids.p, ...(r?.p ?? [])]) }
      emit()
    })
    .catch(() => {
      started = false
    })
}

/** 发帖 / 回复成功后调用 */
export function addMine(kind: Kind, id: number) {
  ids = { ...ids, [kind]: new Set([...ids[kind], id]) }
  emit()
}

export async function removeMine(kind: Kind, id: number) {
  const ok = await deleteMyComment(kind, id)
  if (ok) {
    const s = new Set(ids[kind])
    s.delete(id)
    ids = { ...ids, [kind]: s }
    emit()
  }
  return ok
}

export function useIsMine(kind: Kind | 'a', id: number) {
  useEffect(start, [])
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => (kind === 'a' ? false : ids[kind].has(id)),
  )
}
