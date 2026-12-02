import { useCallback, useEffect, useMemo, useState } from 'react'
import { venueLabel, results as staticResults, teamById } from '../data/league'
import { buildLeague, fmtDate, weekday } from '../data/engine'
import { adminCheck, adminSetScore, adminSetTeams, fetchScores, type ScoreRow } from '../lib/cloud'
import { getItem, setItem } from '../storage'

const TK = 'wuhu-cup.admin'

/** 记分后台（#/admin）：现场记分员用手机录实时比分和终场比分，全站 15 秒内同步 */
export default function AdminPanel() {
  const [token, setToken] = useState(() => getItem(TK, 'session') || '')
  const [ok, setOk] = useState(false)
  const [rows, setRows] = useState<ScoreRow[]>([])
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const say = (t: string) => setLog((l) => [`${new Date().toLocaleTimeString('zh-CN', { hour12: false })} ${t}`, ...l].slice(0, 30))

  const load = useCallback(async () => {
    try {
      setRows(await fetchScores())
    } catch {
      say('读取比分失败，检查网络')
    }
  }, [])

  const login = async () => {
    setBusy(true)
    try {
      const r = await adminCheck(token.trim())
      if (r.ok) {
        setOk(true)
        setItem(TK, token.trim(), 'session')
        load()
      } else say(r.error === 'locked out' ? '口令错误次数太多，1 小时后再试' : '口令不对')
    } catch {
      say('网络错误')
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (token) login()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 根据已录入的终场比分，算出后面各场的对阵
  const league = useMemo(() => {
    const fin: Record<number, [number, number]> = { ...staticResults }
    for (const r of rows) if (r.a_score != null && r.b_score != null) fin[r.no] = [r.a_score, r.b_score]
    return buildLeague(fin, Date.now())
  }, [rows])

  const syncTeams = async (list: ScoreRow[]) => {
    const fin: Record<number, [number, number]> = { ...staticResults }
    for (const r of list) if (r.a_score != null && r.b_score != null) fin[r.no] = [r.a_score, r.b_score]
    const lg = buildLeague(fin, Date.now())
    for (const g of lg.games) {
      const row = list.find((r) => r.no === g.no)
      if (!row || row.a_score != null || !g.A.team || !g.B.team) continue
      if (row.a === g.A.team.id && row.b === g.B.team.id) continue
      const r = await adminSetTeams(token, g.no, g.A.team.id, g.B.team.id)
      say(r.error ? `第 ${g.no} 场对阵更新失败：${r.error}` : `第 ${g.no} 场对阵：${g.A.team.name} vs ${g.B.team.name}（已开放竞猜）`)
    }
  }

  const send = async (no: number, a: number | null, b: number | null, mode: 'live' | 'final' | 'clear') => {
    if (mode === 'final' && !confirm(`确认第 ${no} 场终场比分 ${a} : ${b}？竞猜会立刻结算。`)) return
    if (mode === 'clear' && !confirm(`清除第 ${no} 场的比分？`)) return
    setBusy(true)
    try {
      const r = await adminSetScore(token, no, a, b, mode)
      if (r.error) say(`失败：${r.error}`)
      else {
        say(mode === 'final' ? `第 ${no} 场终场 ${a} : ${b} 已发布` : mode === 'live' ? `第 ${no} 场实时 ${a} : ${b}` : `第 ${no} 场已清除`)
        const list = await fetchScores()
        setRows(list)
        if (mode !== 'live') await syncTeams(list)
      }
    } catch (e) {
      say(`失败：${e instanceof Error ? e.message : '网络错误'}`)
    } finally {
      setBusy(false)
    }
  }

  if (!ok)
    return (
      <div className="mx-auto max-w-sm px-5 py-24">
        <div className="font-display text-2xl font-black tracking-widest">五虎杯 · 记分后台</div>
        <p className="mt-2 text-sm text-white/55">输入组委会给的记分口令。口令只在本次打开期间记住，关掉页面就要重新输入。</p>
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          type="password"
          placeholder="记分口令"
          className="mt-5 w-full rounded-md border border-white/15 bg-white/[0.05] px-3 py-3 text-base outline-none focus:border-nk-400"
        />
        <button onClick={login} disabled={busy || !token} className="on-accent mt-3 w-full rounded-md bg-nk-500 py-3 font-bold tracking-widest text-white disabled:opacity-40">
          进入
        </button>
        <ul className="mt-4 space-y-1 text-xs text-rose-300">{log.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
    )

  const games = league.games.filter((g) => g.A.team && g.B.team)
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div className="font-display text-2xl font-black tracking-widest">记分后台</div>
        <div className="flex gap-2">
          <button onClick={load} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">刷新</button>
          <a href="./" className="rounded-full bg-white/10 px-3 py-1.5 text-sm">回网站</a>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-white/50">
        比赛中点 +1 / +2 / +3 录实时比分（全站显示 LIVE）；打完点「终场」发布，竞猜自动结算，下一轮对阵自动生成。录错了点「清除」重来。
      </p>
      <ul className="mt-3 space-y-0.5 text-xs text-emerald-300">{log.slice(0, 5).map((l) => <li key={l}>{l}</li>)}</ul>
      <div className="mt-4 space-y-3">
        {games.map((g) => {
          const row = rows.find((r) => r.no === g.no)
          return <GameRow key={g.no} no={g.no} title={`#${g.no} · ${fmtDate(g.date)} ${weekday(g.date)} ${g.start} · ${venueLabel(g.venue)}`} a={g.A.team!.id} b={g.B.team!.id} row={row} busy={busy} onSend={send} />
        })}
      </div>
    </div>
  )
}

function GameRow({ no, title, a, b, row, busy, onSend }: { no: number; title: string; a: string; b: string; row?: ScoreRow; busy: boolean; onSend: (no: number, a: number | null, b: number | null, m: 'live' | 'final' | 'clear') => void }) {
  const fin = row?.a_score != null
  const [sa, setSa] = useState<number>(row?.a_score ?? row?.live_a ?? 0)
  const [sb, setSb] = useState<number>(row?.b_score ?? row?.live_b ?? 0)
  useEffect(() => {
    setSa(row?.a_score ?? row?.live_a ?? 0)
    setSb(row?.b_score ?? row?.live_b ?? 0)
  }, [row?.a_score, row?.b_score, row?.live_a, row?.live_b])
  const TA = teamById(a)!
  const TB = teamById(b)!
  const bump = (side: 'a' | 'b', n: number) => {
    const na = side === 'a' ? Math.max(0, sa + n) : sa
    const nb = side === 'b' ? Math.max(0, sb + n) : sb
    setSa(na)
    setSb(nb)
    onSend(no, na, nb, 'live')
  }
  return (
    <div className={`rounded-xl border p-3 ${fin ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : row?.live ? 'border-rose-500/50 bg-rose-500/[0.08]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-center justify-between text-xs text-white/55">
        <span>{title}</span>
        <span className={fin ? 'text-emerald-300' : row?.live ? 'text-rose-300' : ''}>{fin ? '已终场' : row?.live ? '直播中' : '未开始'}</span>
      </div>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {([['a', TA, sa, setSa], ['b', TB, sb, setSb]] as const).map(([side, T, v, set], i) => (
          <div key={side} className={`flex flex-col gap-1.5 ${i ? 'order-3 items-end' : 'order-1'}`}>
            <span className="font-bold">{T.name}</span>
            <input type="number" inputMode="numeric" value={v} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} className="w-20 rounded-md border border-white/15 bg-white/[0.05] px-2 py-1.5 text-center text-xl font-bold outline-none" />
            <div className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <button key={n} disabled={busy || fin} onClick={() => bump(side, n)} className="rounded bg-white/10 px-2.5 py-1.5 text-sm font-bold disabled:opacity-30">
                  +{n}
                </button>
              ))}
              <button disabled={busy || fin} onClick={() => bump(side, -1)} className="rounded bg-white/5 px-2 py-1.5 text-sm disabled:opacity-30">
                −1
              </button>
            </div>
          </div>
        ))}
        <span className="order-2 anton text-2xl text-white/40">:</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={busy || fin} onClick={() => onSend(no, sa, sb, 'live')} className="rounded-md bg-rose-500/80 px-3 py-2 text-sm font-bold disabled:opacity-30">
          发布实时比分
        </button>
        <button disabled={busy || fin || sa === sb} onClick={() => onSend(no, sa, sb, 'final')} className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-bold disabled:opacity-30">
          终场
        </button>
        <button disabled={busy} onClick={() => onSend(no, null, null, 'clear')} className="ml-auto rounded-md bg-white/10 px-3 py-2 text-sm disabled:opacity-30">
          清除
        </button>
      </div>
    </div>
  )
}
