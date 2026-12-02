/** 卡牌数据：卡池目录 + 我的卡（全站共用一份，操作后就地更新） */
import { useEffect, useSyncExternalStore } from 'react'
import { fetchCatalog, fetchMyCards, type CatalogCard, type MyCards } from './cloud'

type State = { catalog: CatalogCard[] | null; me: MyCards | null; error: boolean }
let state: State = { catalog: null, me: null, error: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

let loading: Promise<void> | null = null
export function loadCards(force = false) {
  if (loading && !force) return loading
  loading = Promise.all([fetchCatalog(), fetchMyCards()])
    .then(([catalog, me]) => set({ catalog, me, error: false }))
    .catch(() => set({ error: true }))
    .finally(() => {
      loading = null
    })
  return loading
}
export const setMe = (me: MyCards) => set({ me })
export const refreshCatalog = () => fetchCatalog().then((catalog) => set({ catalog })).catch(() => {})

export function useCards() {
  useEffect(() => {
    if (!state.catalog && !loading) loadCards()
  }, [])
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
}

/** 升星数：拥有 1 张 = 0 星，最多 3 星 */
export const starsOf = (cnt: number) => Math.max(0, Math.min(cnt, 4) - 1)
