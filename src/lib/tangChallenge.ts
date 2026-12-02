import { useSyncExternalStore } from 'react'
import { fetchTangChallenge, type TangChallengeStatus } from './cloud'

export const TANG_PLAYER_ID = 'tang-zhan'
const subscribers = new Set<() => void>()
let status: TangChallengeStatus | null = null
let timer: ReturnType<typeof setInterval> | undefined
let refreshing = false

async function refresh() {
  if (refreshing || status?.winner || document.visibilityState !== 'visible') return
  refreshing = true
  try {
    const next = await fetchTangChallenge()
    if (status?.open === next.open && status.opensAt === next.opensAt && status.winner?.at === next.winner?.at) return
    status = next
    subscribers.forEach((notify) => notify())
  } catch {
    // Keep the last server-confirmed status through a temporary outage.
  } finally {
    refreshing = false
  }
}

function subscribe(notify: () => void) {
  subscribers.add(notify)
  if (subscribers.size === 1) {
    void refresh()
    timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
  }
  return () => {
    subscribers.delete(notify)
    if (!subscribers.size) {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }
}

export const useTangChallenge = () => useSyncExternalStore(subscribe, () => status)
