import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { results as realResults, type Grade } from './data/league'
import { getItem, setItem } from './storage'
import { buildLeague, teamJourney, type Journey, type League } from './data/engine'
import { fetchScores } from './lib/cloud'

const KEY = 'wuhu-cup.home-team'

/** 时钟偏移：开发时可临时改成毫秒数来预览未来某一时刻的页面（正式版保持 0） */
export const clockOffset = 0

type Ctx = {
  league: League
  home: string | null
  setHome: (id: string | null) => void
  journey?: Journey
  grade: Grade // 当前浏览的年级
  setGrade: (g: Grade) => void
  picking: boolean
  setPicking: (b: boolean) => void
}

const LeagueCtx = createContext<Ctx>(null!)

function readHome(): string | null {
  try {
    const q = new URLSearchParams(location.search).get('team')
    if (q) return q
    return getItem(KEY)
  } catch {
    return null
  }
}

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [home, setHomeState] = useState<string | null>(readHome)
  const [picking, setPicking] = useState(() => readHome() === null && !sessionSkipped())
  const [grade, setGrade] = useState<Grade>(() => (readHome()?.startsWith('g2') ? 'g2' : 'g1'))
  const [now, setNow] = useState(() => Date.now() + clockOffset)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + clockOffset), 30_000)
    return () => clearInterval(t)
  }, [])

  // 记分后台录入的比分（服务器）覆盖网站里写死的比分；有比赛在进行时 15 秒刷新一次，平时 60 秒
  const [server, setServer] = useState<{ fin: Record<number, [number, number]>; live: Record<number, [number, number]> }>({ fin: {}, live: {} })
  useEffect(() => {
    let alive = true
    let t = 0
    const load = async () => {
      let anyLive = false
      if (document.visibilityState === 'visible') {
        try {
          const rows = await fetchScores()
          const fin: Record<number, [number, number]> = {}
          const live: Record<number, [number, number]> = {}
          for (const r of rows) {
            if (r.a_score != null && r.b_score != null) fin[r.no] = [r.a_score, r.b_score]
            else if (r.live && r.live_a != null && r.live_b != null) live[r.no] = [r.live_a, r.live_b]
          }
          anyLive = Object.keys(live).length > 0
          if (alive) setServer((p) => (JSON.stringify(p) === JSON.stringify({ fin, live }) ? p : { fin, live }))
        } catch {
          /* 后端不可用时沿用网站自带的比分 */
        }
      }
      if (alive) t = window.setTimeout(load, anyLive ? 15000 : 60000)
    }
    load()
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [])
  const league = useMemo(() => buildLeague({ ...realResults, ...server.fin }, now, server.live), [now, server])
  const journey = useMemo(() => (home ? teamJourney(league, home) : undefined), [league, home])

  const setHome = (id: string | null) => {
    setHomeState(id)
    setItem(KEY, id)
    setItem(KEY + '.skip', '1', 'session')
    if (id) setGrade(id.startsWith('g2') ? 'g2' : 'g1')
  }

  return (
    <LeagueCtx.Provider
      value={{ league, home, setHome, journey, grade, setGrade, picking, setPicking }}
    >
      {children}
    </LeagueCtx.Provider>
  )
}

function sessionSkipped() {
  return getItem(KEY + '.skip', 'session') === '1'
}

export const useLeague = () => useContext(LeagueCtx)
