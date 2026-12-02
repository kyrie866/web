import { AnimatePresence, motion } from 'motion/react'
import { AccountLink } from './Account'
import PoolVault from './PoolVault'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gradeName, teamById, teams, type Grade } from '../data/league'
import { useLeague } from '../state'
import { getItem, setItem } from '../storage'
import {
  CHAMP_LOCK,
  DownError,
  MARGINS,
  cleanText,
  fetchChampSplit,
  fetchMyChampions,
  fetchWallet,
  claimDaily,
  STAKES,
  type Wallet,
  fetchMyPicks,
  fetchPickBoard,
  fetchPickClassBoard,
  fetchJinxBoard,
  type JinxRow,
  fetchPickGames,
  fetchPickSplit,
  isDown,
  onDownChange,
  pickChampion,
  pickGame,
  playText,
  precheck,
  type ChampSplit,
  type PickBoardRow,
  type PickClassRow,
  type PickGame,
  type PickRow,
} from '../lib/cloud'
import { openShare } from '../lib/share'
import { MaintenanceBar } from './CheerZone'
import { TrophyMark } from './Bracket'
import { SectionHeader, Segmented, TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const
const NICK_KEY = 'wuhu-cup.nick'

type Split = Record<number, { a: number; b: number; ap: number; bp: number }>
type Margin = 1 | 2 | 3

const bucket = (d: number): Margin => (Math.abs(d) <= 5 ? 1 : Math.abs(d) <= 10 ? 2 : 3)
const tName = (id: string | null) => (id ? (teamById(id)?.name ?? id) : '待定')
const hueOf = (id: string | null) => (id ? (teamById(id)?.hue ?? 285) : 285)

/** 「还有 1 天 3 小时」 */
function left(ms: number) {
  if (ms <= 0) return '已锁定'
  const m = Math.floor(ms / 60000)
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  const mm = m % 60
  if (d > 0) return `${d} 天 ${h} 小时后锁定`
  if (h > 0) return `${h} 小时 ${mm} 分后锁定`
  return `${Math.max(1, mm)} 分钟后锁定`
}
function when(iso: string) {
  const d = new Date(iso)
  const wk = '日一二三四五六'[d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 周${wk} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** 赛前竞猜 + 预言家榜 + 冠军竞猜 */
export default function Predict() {
  const { home } = useLeague()
  const [games, setGames] = useState<PickGame[]>([])
  const [split, setSplit] = useState<Split>({})
  const [mine, setMine] = useState<Record<number, PickRow>>({})
  const [board, setBoard] = useState<PickBoardRow[]>([])
  const [classBoard, setClassBoard] = useState<PickClassRow[]>([])
  const [jinx, setJinx] = useState<JinxRow[]>([])
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [claiming, setClaiming] = useState(false)
  const [champSplit, setChampSplit] = useState<ChampSplit[]>([])
  const [myChamp, setMyChamp] = useState<Partial<Record<Grade, string>>>({})
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'down'>('idle')
  const [nick, setNick] = useState(() => getItem(NICK_KEY) || '')
  const [more, setMore] = useState(false)
  const [tab, setTab] = useState<'people' | 'class' | 'jinx'>('people')
  const [now, setNow] = useState(() => Date.now())
  // 手机上默认露 2 场，桌面 4 场
  const [SHOW] = useState(() => (typeof matchMedia === 'function' && matchMedia('(max-width: 639px)').matches ? 2 : 4))
  const ref = useRef<HTMLElement>(null)
  const visible = useRef(false)

  const load = useCallback(async () => {
    if (isDown()) return setState('down')
    try {
      const [g, s, m, b, cb, st, cs, mc, jx] = await Promise.all([
        fetchPickGames(),
        fetchPickSplit(),
        fetchMyPicks(),
        fetchPickBoard(),
        fetchPickClassBoard(),
        fetchWallet(),
        fetchChampSplit(),
        fetchMyChampions(),
        fetchJinxBoard().catch(() => [] as JinxRow[]),
      ])
      setGames(g)
      setSplit(Object.fromEntries(s.map((x) => [x.game_no, { a: x.a_cnt, b: x.b_cnt, ap: x.a_pool ?? 0, bp: x.b_pool ?? 0 }])))
      setMine(Object.fromEntries(m.map((x) => [x.game_no, x])))
      setBoard(b)
      setClassBoard(cb)
      setJinx(jx)
      setWallet(st)
      setChampSplit(cs)
      setMyChamp(Object.fromEntries(mc.map((x) => [x.grade, x.team])))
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
    const tick = setInterval(() => setNow(Date.now()), 15000)
    const off = onDownChange((d) => d && setState('down'))
    return () => {
      obs.disconnect()
      clearInterval(t)
      clearInterval(tick)
      off()
    }
  }, [load])

  const down = state === 'down'
  const open = useMemo(
    () =>
      games
        .filter((g) => g.a && g.b && g.a_score === null && Date.parse(g.start_at) > now)
        .sort((x, y) => Date.parse(x.start_at) - Date.parse(y.start_at) || x.no - y.no),
    [games, now],
  )
  const settled = useMemo(
    () => games.filter((g) => g.a_score !== null && g.b_score !== null && mine[g.no]).sort((x, y) => y.no - x.no),
    [games, mine],
  )
  // 第一阶段输掉的班
  const eliminated = useMemo(() => {
    const s = new Set<string>()
    games.forEach((g) => {
      if (g.stage === 1 && g.a_score !== null && g.b_score !== null && g.a_score !== g.b_score && g.a && g.b) s.add(g.a_score > g.b_score ? g.b : g.a)
    })
    return s
  }, [games])

  const onPicked = (no: number, row: PickRow, sp: { a: number; b: number; a_pool: number; b_pool: number; balance: number }) => {
    setMine((m) => ({ ...m, [no]: row }))
    setSplit((s) => ({ ...s, [no]: { a: sp.a, b: sp.b, ap: sp.a_pool, bp: sp.b_pool } }))
    fetchWallet().then(setWallet).catch(() => {})
  }
  const claim = async () => {
    setClaiming(true)
    try {
      setWallet(await claimDaily())
    } catch {
      /* 忽略 */
    } finally {
      setClaiming(false)
    }
  }

  const share = () => {
    const rows = open
      .filter((g) => mine[g.no])
      .map((g) => {
        const p = mine[g.no]
        const pickT = p.side === 'a' ? g.a : g.b
        return { label: `${tName(g.a)} vs ${tName(g.b)}`, value: `${p.stake} 虎币押 ${tName(pickT)}`, hue: hueOf(pickT) }
      })
    ;(['g1', 'g2'] as Grade[]).forEach((gr) => {
      const t = myChamp[gr]
      if (t) rows.push({ label: `${gradeName[gr]}冠军`, value: tName(t), hue: hueOf(t), strong: true } as (typeof rows)[number])
    })
    if (wallet) rows.unshift({ label: '我的虎币', value: `${wallet.balance}${wallet.settled ? ` · 命中 ${wallet.hits}/${wallet.settled}` : ''}`, hue: 45, strong: true } as (typeof rows)[number])
    openShare({
      kicker: 'WUHU CUP · PREDICT',
      title: `${cleanText(nick) || '我'}的五虎杯预言`,
      subtitle: '不服来战：开赛前都能改，开赛即锁定',
      rows,
      foot: '扫码一起竞猜 · 五虎杯官网',
    })
  }
  const canShare = open.some((g) => mine[g.no]) || !!myChamp.g1 || !!myChamp.g2

  return (
    <section ref={ref} id="predict" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader
        eyebrow="PREDICT"
        title="赛前竞猜"
        action={<span className="hidden text-xs tracking-widest text-white/45 md:block">押虎币 · 猜中按彩池分钱 · 分差也中再奖一半 · 开赛即锁定</span>}
      />
      {down && <MaintenanceBar what="竞猜" />}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* 左：可竞猜的比赛 */}
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="font-display text-lg font-black tracking-widest">下一批可竞猜</div>
            <span className="text-xs text-white/45 md:hidden">押虎币，猜中按彩池分钱</span>
            <div className="ml-auto flex items-center gap-2">
              <input
                value={nick}
                maxLength={16}
                onChange={(e) => setNick(e.target.value)}
                onBlur={() => cleanText(nick) && setItem(NICK_KEY, cleanText(nick))}
                placeholder="预言家昵称（上榜用）"
                aria-label="预言家昵称"
                className="w-40 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs outline-none placeholder:text-white/30 focus:border-nk-400"
              />
            </div>
          </div>

          {state === 'idle' || state === 'loading' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-md bg-white/[0.04]" />
              ))}
            </div>
          ) : open.length === 0 ? (
            <div className="grid min-h-[180px] place-items-center rounded-md border border-dashed border-white/15 px-6 text-center text-sm text-white/50">
              {down ? '竞猜维护中，押过的都还在' : '下一轮对阵还没确定，等上一场结束就开放'}
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <AnimatePresence initial={false}>
                  {(more ? open : open.slice(0, SHOW)).map((g) => (
                    <GameCard key={g.no} g={g} now={now} mine={mine[g.no]} sp={split[g.no]} nick={nick} home={home} disabled={down} balance={wallet?.balance ?? 100} onPicked={onPicked} />
                  ))}
                </AnimatePresence>
              </div>
              {open.length > SHOW && (
                <button onClick={() => setMore((v) => !v)} className="mt-3 w-full rounded-md border border-white/10 py-2 text-xs font-bold tracking-widest text-nk-300 hover:bg-white/[0.04]">
                  {more ? '收起 ↑' : `还有 ${open.length - SHOW} 场可竞猜 ↓`}
                </button>
              )}
            </>
          )}

          {/* 已结算 */}
          {settled.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-xs tracking-[0.3em] text-white/45">我的已结算</div>
              <ul className="divide-y divide-white/[0.06] rounded-md border border-white/[0.08] bg-ink-900/60">
                {settled.map((g) => {
                  const p = mine[g.no]
                  const win = g.a_score! > g.b_score! ? 'a' : 'b'
                  const hit = p.side === win
                  const exact = hit && p.margin === bucket(g.a_score! - g.b_score!)
                  const net = p.net ?? (hit ? 0 : -p.stake)
                  return (
                    <li key={g.no} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="num w-9 shrink-0 text-xs text-white/40">#{g.no}</span>
                      <span className="min-w-0 flex-1 truncate text-white/80">
                        {tName(g.a)} <span className="num font-bold text-white">{g.a_score}:{g.b_score}</span> {tName(g.b)}
                      </span>
                      <span className="hidden shrink-0 text-xs text-white/45 sm:inline">押 {tName(p.side === 'a' ? g.a : g.b)}</span>
                      <span className={`num shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${hit ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/10 text-rose-300'}`}>
                        {hit ? `${exact ? '全中 ' : ''}+${net}` : `${net}`} 虎币
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>

        {/* 右：我的战绩 + 榜单 */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-md border border-white/[0.08] bg-ink-900 p-5">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-nk-500/20 blur-3xl" />
            <div className="anton text-sm tracking-[0.3em] text-gold-300">MY WALLET</div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="font-display text-xl font-black tracking-widest">我的虎币</div>
                <div className="mt-1 flex items-end gap-2">
                  <motion.span key={wallet?.balance ?? 'x'} initial={{ scale: 1.25, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="anton text-5xl leading-none text-gold-300">
                    {wallet ? wallet.balance : '--'}
                  </motion.span>
                  {!!wallet?.locked && <span className="pb-1 text-xs text-white/45">另有 {wallet.locked} 押在场上</span>}
                </div>
              </div>
              <button
                onClick={claim}
                disabled={claiming || !wallet || wallet.claimed || down}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-black tracking-wider transition ${wallet && !wallet.claimed ? 'on-accent animate-pulse bg-gradient-to-r from-gold-300 to-orange-400 text-ink-950' : 'bg-white/[0.06] text-white/45'}`}
              >
                {wallet?.claimed ? '今日已签到' : '签到 +50'}
              </button>
            </div>
            <AccountLink className="mt-2" />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Stat label="命中" value={wallet?.settled ? `${wallet.hits}/${wallet.settled}` : '--'} />
              <Stat label="输掉" value={wallet?.lost ? String(wallet.lost) : '--'} />
              <Stat label="排名" value={wallet?.rk ? `${wallet.rk}` : '--'} sub={wallet?.total ? `/ ${wallet.total}` : undefined} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-white/45">
              每人起始 100 虎币，每天签到 +50。每场押 10–200：押对的人按押注比例分掉这场所有人的虎币，分差也押对再奖押注的一半；押错就没了。冠军竞猜押中 +200。虎币只是游戏积分，不能兑换任何东西。
            </p>
            <button
              onClick={share}
              disabled={!canShare}
              className="on-accent mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-nk-500 to-nk-700 text-sm font-black tracking-[0.2em] text-white transition disabled:opacity-40"
            >
              晒我的竞猜 →
            </button>
          </div>

          <div className="rounded-md border border-white/[0.08] bg-ink-900/70 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Segmented
                id="predict-board"
                size="sm"
                value={tab}
                onChange={setTab}
                options={[
                  ['people', '虎币榜'],
                  ['class', '班级榜'],
                  ['jinx', '毒奶榜'],
                ]}
              />
              <span className="text-[11px] text-white/35">{tab === 'people' ? '虎币前 30 名' : tab === 'class' ? '球迷平均虎币' : '输得最多 · 反着押稳赢'}</span>
            </div>
            {tab === 'people' ? (
              board.length === 0 ? (
                <BoardEmpty />
              ) : (
                <ol className="max-h-[420px] space-y-1 overflow-y-auto overscroll-contain pr-1" data-lenis-prevent>
                  {board.map((r, i) => {
                    const t = r.team ? teamById(r.team) : undefined
                    return (
                      <li key={i} className={`flex items-center gap-3 rounded px-2 py-1.5 text-sm ${r.rk <= 3 ? 'bg-gold-300/[0.06]' : ''}`}>
                        <span className={`num w-6 shrink-0 text-center font-bold ${r.rk === 1 ? 'text-gold-300' : r.rk <= 3 ? 'text-gold-300/80' : 'text-white/40'}`}>{r.rk}</span>
                        <span className="min-w-0 flex-1 truncate font-bold text-white/85">{r.nick}</span>
                        {t && <span className="hidden shrink-0 text-[11px] text-white/40 sm:inline">{t.name}</span>}
                        <span className="num shrink-0 text-xs text-white/45">
                          {r.hits}/{r.settled}
                        </span>
                        <span className="num w-12 shrink-0 text-right font-bold text-gold-300">{r.coins}</span>
                      </li>
                    )
                  })}
                </ol>
              )
            ) : tab === 'jinx' ? (
              jinx.length === 0 ? (
                <div className="rounded-md border border-dashed border-white/15 px-4 py-8 text-center text-sm leading-relaxed text-white/45">暂时没人上榜。猜错最多的人会出现在这里，成为全校的「反向明灯」</div>
              ) : (
                <ol className="max-h-[420px] space-y-1 overflow-y-auto overscroll-contain pr-1" data-lenis-prevent>
                  {jinx.map((r, i) => {
                    const t = r.team ? teamById(r.team) : undefined
                    return (
                      <li key={i} className={`flex items-center gap-3 rounded px-2 py-1.5 text-sm ${i === 0 ? 'bg-emerald-500/[0.08]' : ''}`}>
                        <span className={`num w-6 shrink-0 text-center font-bold ${i === 0 ? 'text-emerald-400' : 'text-white/40'}`}>{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate font-bold text-white/85">
                          {r.nick}
                          {i === 0 && <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">首席毒奶</span>}
                        </span>
                        {t && <span className="hidden shrink-0 text-[11px] text-white/40 sm:inline">{t.name}</span>}
                        <span className="num shrink-0 text-xs text-emerald-300/80">
                          错 {r.misses}/{r.settled} · 输 {r.lost}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              )
            ) : classBoard.length === 0 ? (
              <BoardEmpty />
            ) : (
              <ol className="space-y-1">
                {classBoard.map((r, i) => {
                  const t = teamById(r.team)
                  return (
                    <li key={r.team} className="flex items-center gap-3 rounded px-2 py-1.5 text-sm">
                      <span className={`num w-6 shrink-0 text-center font-bold ${i < 3 ? 'text-gold-300' : 'text-white/40'}`}>{i + 1}</span>
                      <TeamBadge team={t} size={24} />
                      <span className="min-w-0 flex-1 truncate font-bold text-white/85">{t?.name ?? r.team}</span>
                      <span className="shrink-0 text-[11px] text-white/40">{r.fans} 人 · 命中 {r.hit_rate ?? 0}%</span>
                      <span className="num w-12 shrink-0 text-right font-bold text-gold-300">{r.avg_coins}</span>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </div>
      </div>

      <Champion
        now={now}
        split={champSplit}
        mine={myChamp}
        eliminated={eliminated}
        disabled={down}
        onPicked={(gr, team) => {
          const prev = myChamp[gr]
          setMyChamp((m) => ({ ...m, [gr]: team }))
          setChampSplit((s) => {
            const next = s.map((x) => (x.grade === gr && x.team === prev ? { ...x, cnt: Math.max(0, x.cnt - 1) } : x))
            const hit = next.find((x) => x.grade === gr && x.team === team)
            return hit ? next.map((x) => (x === hit ? { ...x, cnt: x.cnt + 1 } : x)) : [...next, { grade: gr, team, cnt: 1 }]
          })
        }}
        onFailed={() => load()}
      />
    </section>
  )
}

function BoardEmpty() {
  return <div className="rounded-md border border-dashed border-white/15 px-4 py-8 text-center text-sm leading-relaxed text-white/45">第 3、4 场（11月23日 12:35）结束后出第一版榜单</div>
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-md bg-white/[0.04] py-2.5">
      <div className="anton text-2xl leading-none text-white">
        {value}
        {sub && <span className="num ml-0.5 text-xs text-white/40">{sub}</span>}
      </div>
      <div className="mt-1 text-[11px] tracking-widest text-white/45">{label}</div>
    </div>
  )
}

/* ---------------- 单场竞猜卡 ---------------- */

function GameCard({
  g,
  now,
  mine,
  sp,
  nick,
  home,
  disabled,
  balance,
  onPicked,
}: {
  g: PickGame
  now: number
  mine?: PickRow
  sp?: { a: number; b: number; ap: number; bp: number }
  nick: string
  home: string | null
  disabled: boolean
  balance: number
  onPicked: (no: number, row: PickRow, sp: { a: number; b: number; a_pool: number; b_pool: number; balance: number }) => void
}) {
  const [side, setSide] = useState<'a' | 'b' | null>(mine?.side ?? null)
  const [margin, setMargin] = useState<Margin>(mine?.margin ?? 2)
  const [stake, setStake] = useState<number>(mine?.stake ?? 20)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  useEffect(() => {
    if (mine) {
      setSide(mine.side)
      setMargin(mine.margin)
      setStake(mine.stake)
    }
  }, [mine])

  const ta = teamById(g.a!)
  const tb = teamById(g.b!)
  const total = (sp?.a ?? 0) + (sp?.b ?? 0)
  const pa = total ? Math.round(((sp?.a ?? 0) / total) * 100) : 50
  const changed = !mine || mine.side !== side || mine.margin !== margin || mine.stake !== stake
  const canUse = balance + (mine?.stake ?? 0)
  // 彩池赔率：押这边赢了能拿回 押注 × 总池 / 这边池（算上自己这一注）
  const ap = (sp?.ap ?? 0) - (mine?.side === 'a' ? mine.stake : 0)
  const bp = (sp?.bp ?? 0) - (mine?.side === 'b' ? mine.stake : 0)
  const odds = (s: 'a' | 'b') => {
    const mineSide = s === 'a' ? ap + stake : bp + stake
    return (ap + bp + stake) / mineSide
  }
  const lockIn = Date.parse(g.start_at) - now

  const submit = async () => {
    if (!side) return setMsg({ ok: false, t: '先选你看好的一方' })
    const n = cleanText(nick)
    if (!n) return setMsg({ ok: false, t: '先在上面填个预言家昵称' })
    const bad = precheck(n, '')
    if (bad) return setMsg({ ok: false, t: bad })
    setBusy(true)
    setMsg(null)
    try {
      const res = await pickGame(g.no, side, margin, stake, n, home)
      setItem(NICK_KEY, n)
      onPicked(g.no, { game_no: g.no, side, margin, stake }, res)
      setMsg({ ok: true, t: mine ? `已改押，剩 ${res.balance} 虎币` : `押了 ${stake} 虎币！开赛前还能改` })
    } catch (e) {
      setMsg({ ok: false, t: playText(e) })
    } finally {
      setBusy(false)
    }
  }

  const teamBtn = (s: 'a' | 'b') => {
    const t = s === 'a' ? ta : tb
    const on = side === s
    return (
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => !disabled && setSide(s)}
        disabled={disabled}
        aria-pressed={on}
        className={`relative flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-md border px-2 py-3 transition ${
          on ? 'border-transparent' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
        }`}
        style={on && t ? { background: `hsl(${t.hue} 70% 50% / 0.16)`, boxShadow: `inset 0 0 0 2px hsl(${t.hue} 80% 65% / 0.8)` } : undefined}
      >
        <TeamBadge team={t} size={40} glow={on} />
        <span className="max-w-full truncate text-sm font-bold">{t?.name}</span>
        <span className="num text-[11px] text-gold-300/90">赔率 ×{odds(s).toFixed(2)}</span>
        {on && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-nk-500 text-[11px] text-white">✓</span>}
      </motion.button>
    )
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease }}
      className="fx-card relative overflow-hidden rounded-md border border-white/[0.08] bg-ink-900/80 p-4"
    >
      <div className="mb-3 flex items-center gap-2 text-[11px] tracking-wider text-white/45">
        <span className="num rounded bg-white/[0.06] px-1.5 py-0.5 font-bold text-white/70">#{g.no}</span>
        <span className="truncate">{when(g.start_at)}</span>
        <span className={`ml-auto shrink-0 ${lockIn < 3600000 ? 'text-rose-400' : 'text-gold-300'}`}>{left(lockIn)}</span>
      </div>

      <div className="flex items-stretch gap-2">
        {teamBtn('a')}
        <PoolVault amount={(sp?.ap ?? 0) + (sp?.bp ?? 0)} people={total} />
        {teamBtn('b')}
      </div>

      {/* 全站看好比例 */}
      <div className="mt-3">
        <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.span className="h-full" style={{ background: `hsl(${ta?.hue ?? 285} 75% 60%)` }} initial={false} animate={{ width: `${total ? pa : 50}%` }} transition={{ duration: 0.6, ease }} />
          <motion.span className="h-full flex-1" style={{ background: `hsl(${tb?.hue ?? 200} 75% 60%)` }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-white/45">
          <span className="num">{total ? `${pa}%` : ''}</span>
          <span>{total ? `全站 ${total} 人押了` : '还没人押，抢个先手'}</span>
          <span className="num">{total ? `${100 - pa}%` : ''}</span>
        </div>
      </div>

      {/* 分差 */}
      <div className="mt-3 flex items-center gap-1.5">
        <span className="shrink-0 text-[11px] text-white/45">赢多少</span>
        {([1, 2, 3] as Margin[]).map((m) => (
          <button
            key={m}
            onClick={() => setMargin(m)}
            disabled={disabled}
            className={`flex-1 rounded-full px-1 py-1 text-[11px] font-bold transition ${margin === m ? 'bg-nk-500 text-white on-accent' : 'bg-white/[0.05] text-white/55 hover:text-white'}`}
          >
            {MARGINS[m]}
          </button>
        ))}
      </div>

      {/* 押多少虎币 */}
      <div className="mt-2 flex items-center gap-1.5">
        <span className="shrink-0 text-[11px] text-white/45">押虎币</span>
        {STAKES.map((v) => (
          <button
            key={v}
            onClick={() => setStake(v)}
            disabled={disabled || v > canUse}
            className={`num flex-1 rounded-full px-1 py-1 text-[11px] font-bold transition disabled:opacity-25 ${stake === v ? 'on-accent bg-gold-400 text-ink-950' : 'bg-white/[0.05] text-white/60 hover:text-white'}`}
          >
            {v}
          </button>
        ))}
      </div>
      {side && (
        <div className="mt-1.5 text-center text-[11px] text-white/50">
          押对按现在赔率能拿回约 <b className="num text-gold-300">{Math.floor(stake * odds(side))}</b> 虎币{margin ? '，分差也对再奖 ' + Math.floor(stake / 2) : ''}
        </div>
      )}

      <button
        onClick={submit}
        disabled={busy || disabled || (!!mine && !changed) || stake > canUse}
        className="fx-haptic on-accent mt-3 flex min-h-10 w-full items-center justify-center rounded-md bg-gradient-to-r from-nk-500 to-nk-700 text-sm font-black tracking-[0.2em] text-white transition disabled:opacity-45"
      >
        {disabled ? '维护中' : busy ? '提交中…' : stake > canUse ? '虎币不够' : mine && !changed ? `已押 ${mine.stake} ✓ 改选项可重押` : mine ? '确认改押' : `押 ${stake} 虎币`}
      </button>
      <div className="mt-1.5 h-4 text-[11px]">{msg && <span className={msg.ok ? 'text-emerald-400' : 'text-rose-400'}>{msg.t}</span>}</div>
    </motion.div>
  )
}

/* ---------------- 冠军竞猜 ---------------- */

function Champion({
  now,
  split,
  mine,
  eliminated,
  disabled,
  onPicked,
  onFailed,
}: {
  now: number
  split: ChampSplit[]
  mine: Partial<Record<Grade, string>>
  eliminated: Set<string>
  disabled: boolean
  onPicked: (g: Grade, team: string) => void
  onFailed: () => void
}) {
  const locked = now >= CHAMP_LOCK
  const [msg, setMsg] = useState<Partial<Record<Grade, { ok: boolean; t: string }>>>({})
  const [busy, setBusy] = useState<string | null>(null)

  const pick = async (gr: Grade, team: string) => {
    if (locked || disabled || busy || eliminated.has(team) || mine[gr] === team) return
    setBusy(team)
    try {
      await pickChampion(gr, team)
      onPicked(gr, team)
      setMsg((m) => ({ ...m, [gr]: { ok: true, t: `已押 ${tName(team)} 夺冠` } }))
    } catch (e) {
      setMsg((m) => ({ ...m, [gr]: { ok: false, t: playText(e) } }))
      onFailed()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div id="champion" className="relative mt-10 overflow-hidden rounded-md border border-gold-300/25 bg-gradient-to-br from-gold-300/[0.07] via-transparent to-nk-500/[0.06] p-5 md:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-6 -top-6 opacity-20 md:opacity-30">
        <TrophyMark size={140} />
      </div>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <div>
          <div className="anton text-sm tracking-[0.3em] text-gold-300">CHAMPION PICK</div>
          <div className="font-display text-2xl font-black tracking-widest">冠军竞猜</div>
        </div>
        <span className={`text-xs ${locked ? 'text-white/45' : 'text-gold-300'}`}>{locked ? '第二阶段已开打，冠军竞猜已锁定' : `第二阶段开打前可改 · ${left(CHAMP_LOCK - now).replace('锁定', '截止')}`}</span>
      </div>
      <p className="mt-1 text-xs text-white/45">每个年级押一个冠军，一直押到决赛。灰色的班已经被淘汰。</p>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {(['g1', 'g2'] as Grade[]).map((gr) => {
          const list = teams.filter((t) => t.grade === gr)
          const rows = split.filter((x) => x.grade === gr)
          const total = rows.reduce((s, x) => s + x.cnt, 0)
          return (
            <div key={gr}>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-bold tracking-widest">{gradeName[gr]}冠军</span>
                <span className="text-[11px] text-white/40">{total ? `${total} 人已押` : '还没人押'}</span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {list.map((t) => {
                  const out = eliminated.has(t.id)
                  const on = mine[gr] === t.id
                  const cnt = rows.find((x) => x.team === t.id)?.cnt ?? 0
                  const pct = total ? Math.round((cnt / total) * 100) : 0
                  return (
                    <motion.button
                      key={t.id}
                      whileTap={out || locked ? undefined : { scale: 0.92 }}
                      onClick={() => pick(gr, t.id)}
                      disabled={out || locked || disabled}
                      aria-pressed={on}
                      title={out ? `${t.name} 已淘汰` : t.name}
                      className={`relative flex flex-col items-center gap-0.5 overflow-hidden rounded-md border py-2 transition ${
                        out ? 'border-white/[0.05] opacity-35' : on ? 'border-transparent' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                      }`}
                      style={on ? { background: `hsl(${t.hue} 70% 50% / 0.18)`, boxShadow: `inset 0 0 0 2px hsl(${t.hue} 80% 65% / 0.85)` } : undefined}
                    >
                      {/* 票数占比做底 */}
                      {!out && pct > 0 && <span aria-hidden className="absolute inset-x-0 bottom-0 bg-gold-300/15" style={{ height: `${pct}%` }} />}
                      <span className={`num relative text-lg font-bold leading-none ${out ? 'line-through' : ''}`} style={{ color: out ? undefined : `hsl(${t.hue} 85% calc(72% * var(--tl, 1)))` }}>
                        {t.cls}
                      </span>
                      <span className="relative text-[10px] text-white/45">{out ? '淘汰' : busy === t.id ? '…' : total ? `${pct}%` : '班'}</span>
                      {on && <span className="absolute right-0.5 top-0.5 text-[10px] text-gold-300">★</span>}
                    </motion.button>
                  )
                })}
              </div>
              <div className="mt-1.5 h-4 text-[11px]">
                {msg[gr] ? (
                  <span className={msg[gr]!.ok ? 'text-emerald-400' : 'text-rose-400'}>{msg[gr]!.t}</span>
                ) : mine[gr] ? (
                  <span className="text-white/50">我押 {tName(mine[gr]!)} 夺冠</span>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
