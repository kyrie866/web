import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gradeName, teamById, teamColor, teams, type Grade } from '../data/league'
import {
  ALLSTAR_PER_GRADE,
  DownError,
  fetchAllstars,
  fetchMyAllstar,
  isDown,
  nominateAllstar,
  onDownChange,
  playText,
  voteAllstar,
  type AllstarRow,
} from '../lib/cloud'
import { openShare } from '../lib/share'
import { MaintenanceBar } from './CheerZone'
import ReportButton from './ReportButton'
import { SectionHeader, Segmented, TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const
const NAME_RE = /^[一-龥·]{2,5}$/
const CONF: Record<Grade, { name: string; en: string }> = {
  g1: { name: '高一明星队', en: 'TEAM FRESH' },
  g2: { name: '高二明星队', en: 'TEAM SOPH' },
}

type Msg = { ok: boolean; t: string } | null

/** 全明星投票：提名 + 每个年级选 5 人，票数前五 = 首发五虎 */
export default function AllStar() {
  const [rows, setRows] = useState<AllstarRow[]>([])
  const [mine, setMine] = useState<Set<number>>(new Set())
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'down'>('idle')
  const [grade, setGrade] = useState<Grade>('g1')
  const [msg, setMsg] = useState<Msg>(null)
  const ref = useRef<HTMLElement>(null)
  const visible = useRef(false)
  const busy = useRef(new Set<number>())

  const load = useCallback(async () => {
    if (isDown()) return setState('down')
    try {
      const [list, my] = await Promise.all([fetchAllstars(), fetchMyAllstar()])
      // 正在提交的票保留本地状态，避免刷新时闪回
      setRows((prev) => list.map((r) => (busy.current.has(r.id) ? (prev.find((p) => p.id === r.id) ?? r) : r)))
      setMine((prev) => {
        const s = new Set(my.map((x) => x.nominee_id))
        busy.current.forEach((id) => (prev.has(id) ? s.add(id) : s.delete(id)))
        return s
      })
      setState('ok')
    } catch (e) {
      if (e instanceof DownError) setState('down')
      else setState((v) => (v === 'loading' ? 'ok' : v))
    }
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting
        if (e.isIntersecting) setState((s) => (s === 'idle' ? (load(), 'loading') : s))
      },
      { rootMargin: '600px 0px' },
    )
    obs.observe(el)
    const t = setInterval(() => document.visibilityState === 'visible' && visible.current && load(), 60000)
    const off = onDownChange((d) => d && setState('down'))
    return () => {
      obs.disconnect()
      clearInterval(t)
      off()
    }
  }, [load])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 3500)
    return () => clearTimeout(t)
  }, [msg])

  const down = state === 'down'

  const vote = async (r: AllstarRow, on: boolean) => {
    if (down || busy.current.has(r.id)) return
    if (on && countMine(rows, mine, r.grade) >= ALLSTAR_PER_GRADE) {
      return setMsg({ ok: false, t: `${gradeName[r.grade]}最多选 ${ALLSTAR_PER_GRADE} 人，先取消一个` })
    }
    busy.current.add(r.id)
    const flip = (o: boolean) => {
      setMine((s) => {
        const n = new Set(s)
        if (o) n.add(r.id)
        else n.delete(r.id)
        return n
      })
      setRows((l) => l.map((x) => (x.id === r.id ? { ...x, votes: Math.max(0, x.votes + (o ? 1 : -1)) } : x)))
    }
    flip(on)
    try {
      const n = await voteAllstar(r.id, on)
      setRows((l) => l.map((x) => (x.id === r.id ? { ...x, votes: n } : x)))
    } catch (e) {
      flip(!on)
      setMsg({ ok: false, t: playText(e) })
    } finally {
      busy.current.delete(r.id)
    }
  }

  const nominated = async (id: number, team: string) => {
    let g = team.slice(0, 2) as Grade
    setGrade(g)
    try {
      const list = await fetchAllstars()
      setRows(list)
      const r = list.find((x) => x.id === id)
      // 同名（或常见错字）已在名单里：服务器直接返回那个人，票算到一起
      if (r && r.team !== team) {
        g = r.grade
        setGrade(g)
        setMsg({ ok: true, t: `名单里已经有 ${r.name}（${teamById(r.team)?.name ?? ''}），不重复提名，票都算给他` })
      }
      if (r && !mine.has(id) && countMine(list, mine, g) < ALLSTAR_PER_GRADE) await vote(r, true)
    } catch {
      /* 下次刷新再说 */
    }
  }

  const share = (g: Grade) => {
    const picks = sorted(rows.filter((r) => r.grade === g && mine.has(r.id)))
    if (!picks.length) return setMsg({ ok: false, t: `先在${gradeName[g]}选几个人，再来分享` })
    openShare({
      kicker: 'WUHU CUP ALL-STAR',
      title: `我的${gradeName[g]}全明星首发`,
      subtitle: '五虎杯 2026–27 · 全明星投票',
      rows: picks.map((r) => {
        const t = teamById(r.team)
        return { label: r.name, value: t?.name, hue: t?.hue, strong: true }
      }),
      foot: '你心中的全明星是谁？来五虎杯网站投一票',
    })
  }

  return (
    <section ref={ref} id="allstar" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader
        eyebrow="ALL-STAR"
        title="全明星投票"
        action={<span className="hidden text-xs tracking-widest text-white/45 md:block">每个年级选 {ALLSTAR_PER_GRADE} 人 · 票数前五进首发</span>}
      />
      {down && <MaintenanceBar what="全明星投票" />}

      <p className="-mt-2 mb-6 max-w-2xl text-sm leading-relaxed text-white/60 md:text-[15px]">
        高一、高二各选出一支明星队。每台设备每个年级可以投 {ALLSTAR_PER_GRADE} 人，随时可以改票；没有你想投的人？在下面提名他。
      </p>

      <div className="mb-5 lg:hidden">
        <Segmented
          id="allstar-grade"
          value={grade}
          onChange={setGrade}
          options={[
            ['g1', CONF.g1.name],
            ['g2', CONF.g2.name],
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {(['g1', 'g2'] as Grade[]).map((g) => (
          <div key={g} className={g === grade ? '' : 'hidden lg:block'}>
            <Conference
              grade={g}
              rows={rows.filter((r) => r.grade === g)}
              mine={mine}
              loading={state === 'idle' || state === 'loading'}
              disabled={down}
              onVote={vote}
              onShare={() => share(g)}
              onHidden={(id) => setRows((l) => l.filter((x) => x.id !== id))}
            />
          </div>
        ))}
      </div>

      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.t}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={`fixed inset-x-0 bottom-6 z-[70] mx-auto w-fit max-w-[90vw] rounded-full px-4 py-2 text-sm shadow-lg ring-1 ${
              msg.ok ? 'bg-emerald-500/90 text-white ring-emerald-300/40' : 'bg-ink-900/95 text-rose-300 ring-rose-400/40'
            }`}
            role="status"
          >
            {msg.t}
          </motion.div>
        )}
      </AnimatePresence>

      <Nominate disabled={down} defaultGrade={grade} onDone={nominated} onMsg={setMsg} />
    </section>
  )
}

const sorted = (l: AllstarRow[]) => [...l].sort((a, b) => b.votes - a.votes || a.id - b.id)
const countMine = (rows: AllstarRow[], mine: Set<number>, g: Grade) => rows.filter((r) => r.grade === g && mine.has(r.id)).length

/* ---------------- 一个年级的明星队 ---------------- */

function Conference({
  grade,
  rows,
  mine,
  loading,
  disabled,
  onVote,
  onShare,
  onHidden,
}: {
  grade: Grade
  rows: AllstarRow[]
  mine: Set<number>
  loading: boolean
  disabled: boolean
  onVote: (r: AllstarRow, on: boolean) => void
  onShare: () => void
  onHidden: (id: number) => void
}) {
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  const ranked = useMemo(() => sorted(rows), [rows])
  const starters = ranked.slice(0, 5)
  const bench = ranked.slice(5, 12)
  const my = ranked.filter((r) => mine.has(r.id)).length
  const total = rows.reduce((s, r) => s + r.votes, 0)
  const top = Math.max(1, ranked[0]?.votes ?? 1)
  const filtered = useMemo(() => {
    const k = q.trim()
    if (!k) return ranked
    return ranked.filter((r) => r.name.includes(k) || (teamById(r.team)?.name ?? '').includes(k) || String(teamById(r.team)?.cls) === k)
  }, [ranked, q])
  const list = q || all ? filtered : filtered.slice(0, 12)

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900/70">
      {/* 头部：队名 + 我的选票 */}
      <div className="relative flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.06] px-4 pb-4 pt-5 md:px-5">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: `radial-gradient(120% 90% at 0% 0%, ${grade === 'g1' ? 'rgb(168 85 200 / 0.22)' : 'rgb(56 189 248 / 0.16)'}, transparent 60%)` }}
        />
        <div className="relative">
          <div className="anton text-xs tracking-[0.3em] text-nk-300">{CONF[grade].en}</div>
          <div className="font-display text-2xl font-black tracking-widest">{CONF[grade].name}</div>
          <div className="mt-0.5 text-[11px] tracking-wider text-white/40">
            {rows.length} 位候选人 · 共 {total} 票
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <div className="text-right">
            <div className="text-[11px] tracking-widest text-white/45">我的选票</div>
            <div className="num text-lg font-bold leading-tight">
              <span className={my ? 'text-gold-300' : 'text-white/60'}>{my}</span>
              <span className="text-white/35">/{ALLSTAR_PER_GRADE}</span>
            </div>
            <div className="mt-1 flex gap-0.5">
              {Array.from({ length: ALLSTAR_PER_GRADE }, (_, i) => (
                <span key={i} className={`h-1 w-3.5 rounded-full ${i < my ? 'bg-gold-300' : 'bg-white/10'}`} />
              ))}
            </div>
          </div>
          <button
            onClick={onShare}
            className="ml-1 flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-bold tracking-wider text-white/80 ring-1 ring-white/10 transition hover:bg-nk-500/25 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
            </svg>
            分享首发
          </button>
        </div>
      </div>

      {/* 首发五虎 */}
      <div className="px-3 pb-2 pt-4 md:px-5">
        <div className="mb-2 flex items-center gap-2 text-xs tracking-[0.3em] text-gold-300">
          <span className="h-px w-5 bg-gold-300/60" />
          首发五虎
        </div>
        <div className="grid grid-cols-5 gap-1.5 md:gap-2.5">
          {Array.from({ length: 5 }, (_, i) => {
            const r = starters.at(i)
            return r ? (
              <Jersey key={r.id} r={r} rank={i + 1} on={mine.has(r.id)} disabled={disabled} onVote={onVote} />
            ) : (
              <EmptySlot key={`e${i}`} rank={i + 1} loading={loading} />
            )
          })}
        </div>
      </div>

      {/* 替补席 */}
      {bench.length > 0 && (
        <div className="px-3 pb-1 pt-3 md:px-5">
          <div className="mb-2 flex items-center gap-2 text-xs tracking-[0.3em] text-white/45">
            <span className="h-px w-5 bg-white/25" />
            替补席
          </div>
          <div className="flex flex-wrap gap-1.5">
            {bench.map((r, i) => {
              const t = teamById(r.team)
              return (
                <motion.button
                  layout
                  key={r.id}
                  onClick={() => onVote(r, !mine.has(r.id))}
                  disabled={disabled}
                  className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-xs ring-1 transition disabled:opacity-50 ${
                    mine.has(r.id) ? 'bg-gold-300/15 text-gold-200 ring-gold-300/40' : 'bg-white/[0.04] text-white/75 ring-white/10 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="num grid h-5 w-5 place-items-center rounded-full bg-white/[0.08] text-[10px] text-white/55">{i + 6}</span>
                  <span className="font-bold">{r.name}</span>
                  <span className="text-[10px] text-white/40">{t ? `${t.cls}班` : ''}</span>
                  <span className="num text-[10px] text-white/45">{r.votes}</span>
                </motion.button>
              )
            })}
          </div>
        </div>
      )}

      {/* 全部候选人 */}
      <div className="px-3 pb-4 pt-4 md:px-5">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs tracking-[0.3em] text-white/45">全部候选人</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜名字或班号"
            aria-label={`搜索${gradeName[grade]}候选人`}
            className="ml-auto w-36 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs outline-none placeholder:text-white/30 focus:border-nk-400"
          />
        </div>
        {loading && rows.length === 0 ? (
          <div className="space-y-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-md bg-white/[0.04]" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-md border border-dashed border-white/15 py-6 text-center text-sm text-white/45">
            {q ? '没找到，试试提名他' : `${gradeName[grade]}还没有候选人，来提名第一位全明星！`}
          </div>
        ) : (
          <motion.ul layout className="space-y-1">
            {list.map((r) => {
              const t = teamById(r.team)
              const on = mine.has(r.id)
              const rk = ranked.indexOf(r) + 1
              return (
                <motion.li
                  layout
                  key={r.id}
                  transition={{ duration: 0.4, ease }}
                  className={`relative flex items-center gap-2.5 overflow-hidden rounded-md px-2 py-1.5 ${on ? 'bg-gold-300/[0.07]' : ''}`}
                >
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 -z-0 bg-white/[0.035]"
                    style={{ width: `${(r.votes / top) * 100}%` }}
                  />
                  <span className={`num relative w-6 text-center text-xs font-bold ${rk <= 5 ? 'text-gold-300' : 'text-white/35'}`}>{rk}</span>
                  <TeamBadge team={t} size={28} />
                  <div className="relative min-w-0 flex-1 leading-tight">
                    <div className="truncate text-sm font-bold tracking-wider">{r.name}</div>
                    <div className="text-[11px] text-white/40">
                      {t?.name} · <span className="num">{r.votes}</span> 票
                    </div>
                  </div>
                  <span className="relative">
                    <ReportButton kind="a" id={r.id} onHidden={() => onHidden(r.id)} />
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onVote(r, !on)}
                    disabled={disabled}
                    aria-pressed={on}
                    className={`relative min-w-[64px] rounded-full px-3 py-1.5 text-xs font-bold tracking-wider transition disabled:opacity-40 ${
                      on ? 'bg-gold-300 text-ink-950' : 'bg-nk-500/20 text-nk-200 ring-1 ring-nk-400/40 hover:bg-nk-500/35'
                    }`}
                  >
                    {on ? '✓ 已投' : '投他'}
                  </motion.button>
                </motion.li>
              )
            })}
          </motion.ul>
        )}
        {!q && filtered.length > 12 && (
          <button onClick={() => setAll((v) => !v)} className="mt-2 w-full py-1.5 text-xs font-bold tracking-wider text-nk-300 hover:text-nk-200">
            {all ? '收起 ↑' : `查看全部 ${filtered.length} 位 ↓`}
          </button>
        )}
      </div>
    </div>
  )
}

/** 首发球衣卡 */
function Jersey({ r, rank, on, disabled, onVote }: { r: AllstarRow; rank: number; on: boolean; disabled: boolean; onVote: (r: AllstarRow, on: boolean) => void }) {
  const t = teamById(r.team)
  const hue = t?.hue ?? 285
  const c = t ? teamColor(t) : 'var(--color-nk-300)'
  return (
    <motion.button
      layout
      layoutId={`as-${r.id}`}
      transition={{ duration: 0.5, ease }}
      onClick={() => onVote(r, !on)}
      disabled={disabled}
      aria-pressed={on}
      aria-label={`${r.name}，${t?.name ?? ''}，${r.votes} 票，${on ? '已投，点击取消' : '点击投票'}`}
      className={`group relative flex flex-col items-center overflow-hidden rounded-lg px-0.5 pb-2 pt-1.5 ring-1 transition disabled:cursor-not-allowed ${
        on ? 'bg-gold-300/[0.08] ring-gold-300/50' : 'bg-white/[0.03] ring-white/10 hover:ring-white/25'
      }`}
    >
      {rank === 1 && <span className="anton absolute left-1 top-1 rounded-sm bg-gold-300 px-1 text-[9px] leading-[14px] tracking-wider text-ink-950">MVP</span>}
      <svg viewBox="0 0 100 100" className="w-full max-w-[86px]" aria-hidden>
        <defs>
          <linearGradient id={`jg-${r.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`hsl(${hue} 70% 58%)`} />
            <stop offset="1" stopColor={`hsl(${hue} 70% 30%)`} />
          </linearGradient>
        </defs>
        <path
          d="M32 6h10q8 12 16 0h10l2 14q7 9 16 11v63H14V31q9-2 16-11z"
          fill={`url(#jg-${r.id})`}
          stroke={on ? 'var(--color-gold-300)' : `hsl(${hue} 80% 75% / 0.5)`}
          strokeWidth={on ? 3 : 1.5}
        />
        <path d="M42 6q8 12 16 0" fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="2" />
        <text x="50" y="44" textAnchor="middle" fontSize="9" fontWeight="700" fill="rgb(255 255 255 / 0.85)" letterSpacing="1">
          {t ? `${gradeName[t.grade]}${t.cls}` : ''}
        </text>
        <text x="50" y="80" textAnchor="middle" fontSize="34" fontFamily="Anton, Impact, sans-serif" fill="#fff">
          {rank}
        </text>
      </svg>
      <span className="mt-1 max-w-full truncate px-0.5 text-[13px] font-black tracking-wide md:text-sm">{r.name}</span>
      <span className="num text-[11px] leading-tight" style={{ color: c }}>
        {r.votes} 票
      </span>
      {on && <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-gold-300 text-[9px] font-black text-ink-950">✓</span>}
    </motion.button>
  )
}

function EmptySlot({ rank, loading }: { rank: number; loading: boolean }) {
  return (
    <div className={`flex flex-col items-center rounded-lg px-0.5 pb-2 pt-1.5 border border-dashed border-white/10 ${loading ? 'animate-pulse' : ''}`}>
      <svg viewBox="0 0 100 100" className="w-full max-w-[86px] text-white/20" aria-hidden>
        <path d="M32 6h10q8 12 16 0h10l2 14q7 9 16 11v63H14V31q9-2 16-11z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
        <text x="50" y="80" textAnchor="middle" fontSize="34" fontFamily="Anton, Impact, sans-serif" fill="currentColor">
          {rank}
        </text>
      </svg>
      <span className="mt-1 text-[12px] tracking-wider text-white/35">虚位以待</span>
      <span className="text-[11px] leading-tight text-white/20">— 票</span>
    </div>
  )
}

/* ---------------- 提名 ---------------- */

function Nominate({
  disabled,
  defaultGrade,
  onDone,
  onMsg,
}: {
  disabled: boolean
  defaultGrade: Grade
  onDone: (id: number, team: string) => void
  onMsg: (m: Msg) => void
}) {
  const [name, setName] = useState('')
  const [team, setTeam] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async () => {
    const n = name.replace(/\s/g, '')
    if (!NAME_RE.test(n)) return setErr('名字要 2–4 个汉字')
    if (!team) return setErr('选一下他所在的班级')
    setBusy(true)
    setErr(null)
    try {
      const id = await nominateAllstar(n, team)
      setName('')
      onMsg({ ok: true, t: `已提名 ${n}，快拉同学来投票！` })
      onDone(id, team)
    } catch (e) {
      setErr(playText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, ease }}
      className="mt-6 rounded-xl border border-dashed border-nk-400/30 bg-nk-500/[0.05] p-4 md:flex md:items-center md:gap-5 md:p-5"
    >
      <div className="mb-3 md:mb-0 md:w-56 md:shrink-0">
        <div className="anton text-xs tracking-[0.3em] text-nk-300">NOMINATE</div>
        <div className="font-display text-lg font-black tracking-widest">提名一位全明星</div>
      </div>
      <div className="flex-1">
        <div className="grid grid-cols-[1fr_auto_auto] gap-2">
          <input
            value={name}
            maxLength={5}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && submit()}
            placeholder="同学姓名"
            aria-label="被提名同学的姓名"
            disabled={disabled}
            className="min-w-0 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-[15px] outline-none placeholder:text-white/30 focus:border-nk-400 disabled:opacity-50"
          />
          <select
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            aria-label="所在班级"
            disabled={disabled}
            className="rounded-md border border-white/10 bg-ink-850 px-2 py-2 text-sm outline-none focus:border-nk-400 disabled:opacity-50"
          >
            <option value="">班级</option>
            {(['g1', 'g2'] as Grade[])
              .sort((a, b) => (a === defaultGrade ? -1 : b === defaultGrade ? 1 : 0))
              .map((g) => (
                <optgroup key={g} label={gradeName[g]}>
                  {teams
                    .filter((t) => t.grade === g)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </optgroup>
              ))}
          </select>
          <button
            onClick={submit}
            disabled={busy || disabled}
            className="fx-haptic on-accent rounded-md bg-gradient-to-r from-nk-500 to-nk-700 px-4 text-sm font-bold tracking-widest text-white disabled:opacity-50"
          >
            {busy ? '…' : '提名'}
          </button>
        </div>
        <div className="mt-1.5 min-h-4 text-xs">
          {err ? (
            <span className="text-rose-400">{err}</span>
          ) : (
            <span className="text-white/40">每台设备每天最多提名 5 人；名字只能是同学的真实姓名，恶搞提名会被举报隐藏。</span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
