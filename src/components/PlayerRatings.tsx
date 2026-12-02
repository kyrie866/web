import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BADGES, BADGE_TIERS, stars as PLAYERS, teamById, type Grade, type StarPlayer } from '../data/league'
import { BadgeChip, BadgeLegend } from './Badge'
import ReportButton from './ReportButton'
import { addMine } from '../lib/mine'
import { rememberMine } from '../lib/notify'
import { Heart, ReplyBox, ReplyButton, ReplyList, type ReplyTarget } from './Replies'
import { getItem, setItem } from '../storage'
import {
  DownError,
  fetchHotComments,
  fetchMyRatings,
  fetchPlayerComments,
  fetchPlayerReplies,
  fetchPlayerStats,
  isDown,
  cleanText,
  precheck,
  likePlayerComment,
  onDownChange,
  postPlayerComment,
  ratePlayer,
  replyPlayerComment,
  rejectText,
  type PlayerComment,
  type PlayerStat,
} from '../lib/cloud'
import { MaintenanceBar } from './CheerZone'
import { SectionHeader, Segmented, TeamBadge, asset } from './ui'
import StarCard from './StarCard'
import { CARDS_LIVE } from '../flags'
import { goTo } from '../tabs'
import { TANG_PLAYER_ID, useTangChallenge } from '../lib/tangChallenge'

const ease = [0.16, 1, 0.3, 1] as const
const NICK_KEY = 'wuhu-cup.nick'
const LIKED_KEY = 'wuhu-cup.liked-pc'
const STAR_WORDS = ['', '有待提高', '还行', '不错', '很强', '封神']

const fmtCount = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n))
const gradeOf = (p: StarPlayer): Grade => (p.team?.startsWith('g1') ? 'g1' : 'g2')
const GRADE_KEY = 'wuhu-cup.ratings-grade'

let pendingOpen: string | null = null
/** 从别处（首页球星卡）打开某个球员的评分面板 */
export function openPlayer(id: string) {
  pendingOpen = id
  dispatchEvent(new CustomEvent('wuhu:open-player', { detail: id }))
}

/** 球员评分：明星球员总评分（5 星打分 → 10 分制），点开可写短评 */
/**
 * 球员评分列表：一行两个人（手机一行一个），卡图 + 徽章 + 直接点星 + 热门短评；点卡片打开详情看全部短评。
 * home：首页「五虎球星卡」用的版本（标题不同、不放徽章说明）。
 */
export default function PlayerRatings({ home = false }: { home?: boolean }) {
  const tangOpen = useTangChallenge()?.open === true
  const players = useMemo(() => tangOpen ? PLAYERS : PLAYERS.filter((p) => p.id !== TANG_PLAYER_ID), [tangOpen])
  const [stats, setStats] = useState<Record<string, PlayerStat>>({})
  const [mine, setMine] = useState<Record<string, number>>({})
  const [hot, setHot] = useState<Record<string, PlayerComment>>({})
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'down'>('idle')
  const [open, setOpen] = useState<StarPlayer | null>(null)
  const [grade, setGradeRaw] = useState<Grade>(() => (getItem(GRADE_KEY) === 'g1' ? 'g1' : 'g2'))
  const setGrade = (g: Grade) => {
    setGradeRaw(g)
    setItem(GRADE_KEY, g)
  }
  const ref = useRef<HTMLElement>(null)
  const visible = useRef(false)

  const load = useCallback(async () => {
    if (isDown()) return setState('down')
    try {
      const [s, m, h] = await Promise.all([fetchPlayerStats(), fetchMyRatings(), fetchHotComments()])
      setStats(Object.fromEntries(s.map((x) => [x.player_id, x])))
      setMine(Object.fromEntries(m.map((x) => [x.player_id, x.score])))
      const top: Record<string, PlayerComment> = {}
      h.forEach((c) => (top[c.player_id] ??= c))
      setHot(top)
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
    const t = setInterval(() => document.visibilityState === 'visible' && visible.current && load(), 90000)
    const off = onDownChange((d) => d && setState('down'))
    return () => {
      obs.disconnect()
      clearInterval(t)
      off()
    }
  }, [load])

  useEffect(() => {
    const go = (id: string | null) => {
      const pl = id && players.find((x) => x.id === id)
      if (!pl) return
      pendingOpen = null
      setGradeRaw(gradeOf(pl))
      setOpen(pl)
      setState((s) => (s === 'idle' ? (load(), 'loading') : s))
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = (id: string | null) => {
      clearTimeout(timer)
      timer = setTimeout(() => go(id), 700)
    }
    if (pendingOpen) schedule(pendingOpen)
    const on = (e: Event) => schedule((e as CustomEvent<string>).detail)
    addEventListener('wuhu:open-player', on)
    return () => {
      clearTimeout(timer)
      removeEventListener('wuhu:open-player', on)
    }
  }, [load, players])

  const rate = async (p: StarPlayer, score: number) => {
    const prev = mine[p.id]
    setMine((m) => ({ ...m, [p.id]: score }))
    try {
      const s = await ratePlayer(p.id, score)
      if (s) setStats((x) => ({ ...x, [p.id]: s }))
      return null
    } catch (e) {
      setMine((m) => ({ ...m, [p.id]: prev }))
      return /too many/.test(e instanceof Error ? e.message : '') ? '这个网络下评分的人太多了，换个网络试试' : rejectText(e)
    }
  }

  const down = state === 'down'
  const total = Object.values(stats).reduce((a, x) => a + (x.cnt || 0), 0)
  const ranked = useMemo(
    () => players.filter((p) => p.pinned || gradeOf(p) === grade).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || Number(!!b.featured) - Number(!!a.featured) || (stats[b.id]?.score10 ?? 0) - (stats[a.id]?.score10 ?? 0) || (stats[b.id]?.cnt ?? 0) - (stats[a.id]?.cnt ?? 0)),
    [players, stats, grade],
  )
  const gradeCount = (g: Grade) => players.filter((p) => !p.pinned && gradeOf(p) === g).length

  return (
    <section ref={ref} id={home ? 'stars-home' : 'ratings'} aria-label={home ? '五虎球星卡' : undefined} className={`relative mx-auto max-w-7xl px-5 md:px-8 ${home ? 'pt-10 md:pt-14' : 'py-20 md:py-28'}`}>
      {home ? (
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <div className="anton text-sm tracking-[0.3em] text-gold-300">STAR CARDS</div>
            <div className="flex items-center gap-2 font-display text-2xl font-black tracking-widest md:text-3xl">
              五虎球星卡
              <span className="anton rounded bg-rose-500 px-1.5 py-0.5 text-[11px] tracking-[0.2em] text-white">NEW</span>
            </div>
            <div className="mt-1 text-xs tracking-wider text-white/50">
              直接点星星打分，点卡片看全部短评{total ? ` · 已有 ${fmtCount(total)} 次打分` : ''}
            </div>
          </div>
          {CARDS_LIVE && (
            <button onClick={() => goTo('cards')} className="on-accent shrink-0 rounded-full bg-gradient-to-r from-nk-500 to-rose-500 px-3.5 py-1.5 text-xs font-black tracking-widest text-white shadow-lg">
              开卡包抽他们 →
            </button>
          )}
        </div>
      ) : (
        <SectionHeader
          eyebrow="STAR CARDS · RATINGS"
          title="球员评分"
          action={<span className="hidden text-xs tracking-widest text-white/45 md:block">每人每名球员一票 · 可随时改分</span>}
        />
      )}
      {down && <MaintenanceBar what="评分和短评" />}
      {!home && <BadgeLegend />}

      <div className="mb-4 flex items-center gap-3">
        <Segmented
          id={home ? 'pr-grade-home' : 'pr-grade'}
          value={grade}
          onChange={setGrade}
          options={[
            ['g1', `高一 · ${gradeCount('g1')}`],
            ['g2', `高二 · ${gradeCount('g2')}`],
          ]}
        />
        <span className="text-xs tracking-wider text-white/40">按年级分开排名</span>
      </div>

      {ranked.length === 0 ? (
        <div className="grid min-h-[200px] place-items-center rounded-md border border-dashed border-white/15 text-center text-white/50">明星球员名单整理中</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          {ranked.map((p, i) => (
            <PlayerCard
              key={p.id}
              p={p}
              rank={i + 1}
              stat={stats[p.id]}
              mine={mine[p.id]}
              hot={hot[p.id]}
              disabled={down}
              loading={state === 'idle' || state === 'loading'}
              onRate={(s) => rate(p, s)}
              onOpen={() => setOpen(p)}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <PlayerSheet
            key={open.id}
            p={open}
            stat={stats[open.id]}
            mine={mine[open.id]}
            disabled={down}
            onRate={(s) => rate(open, s)}
            onClose={() => {
              setOpen(null)
              load()
            }}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

/* ---------------- 卡片 ---------------- */

function Avatar({ p, size }: { p: StarPlayer; size: number }) {
  const t = p.team ? teamById(p.team) : undefined
  const hue = t?.hue ?? 285
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-xl"
      style={{ width: size, height: size * 1.15, background: `linear-gradient(160deg, hsl(${hue} 55% 38%), hsl(${hue} 50% 14%))` }}
    >
      {p.photo ? (
        <img src={asset(p.photo)} alt={p.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
      ) : (
        <span className="anton absolute inset-0 grid place-items-center text-4xl text-white/80">{p.number ?? p.name.slice(-1)}</span>
      )}
      <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15" />
    </div>
  )
}

/** 名字下面的称号 + 2K 风格徽章 */
function Tags({ p, max = 99 }: { p: StarPlayer; max?: number }) {
  const titles = p.titles ?? []
  const badges = [...(p.badges ?? [])].sort((a, b) => BADGE_TIERS.indexOf(b.tier) - BADGE_TIERS.indexOf(a.tier)).slice(0, max)
  if (!titles.length && !badges.length) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {titles.map((t) => (
        <span key={t} className="on-accent inline-flex items-center gap-1 rounded-sm bg-gradient-to-r from-[#fff3c4] to-[#d9a42b] px-2 py-0.5 text-[11px] font-black tracking-widest text-[#3a2700] shadow-[0_2px_10px_-2px_rgb(217_164_43/0.6)]">
          <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" /></svg>
          {t}
        </span>
      ))}
      {badges.map((b) => (
        <BadgeChip key={b.name} name={b.name} tier={b.tier} />
      ))}
    </div>
  )
}

function PlayerCard({
  p,
  rank,
  stat,
  mine,
  hot,
  disabled,
  loading,
  onRate,
  onOpen,
}: {
  p: StarPlayer
  rank: number
  stat?: PlayerStat
  mine?: number
  hot?: PlayerComment
  disabled: boolean
  loading: boolean
  onRate: (s: number) => Promise<string | null>
  onOpen: () => void
}) {
  const t = p.team ? teamById(p.team) : undefined
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flash = (m: string) => {
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(null), 2200)
  }
  const cnt = stat?.cnt ?? 0

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.6, ease }}
      className="fx-card group relative cursor-pointer overflow-hidden rounded-md border border-white/[0.08] bg-ink-900 p-4 transition-colors hover:border-white/20 md:p-5"
      onClick={onOpen}
    >
      <span className="anton pointer-events-none absolute -right-2 -top-6 text-[110px] leading-none text-white/[0.04]">{String(rank).padStart(2, '0')}</span>
      <div className="relative flex gap-4">
        {p.card ? <StarCard p={p} className="w-[44%] max-w-[250px] shrink-0 self-start" /> : <Avatar p={p} size={84} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate font-display text-xl font-black tracking-wider">{p.name}</div>
              <div className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-xs text-white/50">
                {t && <TeamBadge team={t} size={18} />}
                {p.role ?? t?.name ?? '五虎杯'}
                {p.number !== undefined && <span className="num">· #{p.number}</span>}
              </div>
            </div>
            <div className="text-right">
              <div className={`anton text-4xl leading-none ${p.card?.ratingLabel ? 'text-gold-300' : cnt ? 'text-gradient-nk' : 'text-white/25'}`}>{p.card?.ratingLabel ?? (cnt ? Number(stat!.score10).toFixed(1) : loading ? '·' : '--')}</div>
              <div className="mt-1 text-[11px] tracking-wider text-white/45">{cnt ? `${fmtCount(cnt)} 人评分` : '暂无评分'}</div>
            </div>
          </div>
          <Tags p={p} />
        </div>
      </div>

      <div className="relative mt-4 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
        <StarInput
          value={mine}
          disabled={disabled}
          size={30}
          onChange={async (s) => {
            const err = await onRate(s)
            flash(err ?? (mine ? `已改为 ${s} 星 · ${STAR_WORDS[s]}` : `已评 ${s} 星 · ${STAR_WORDS[s]}`))
          }}
        />
        <AnimatePresence mode="wait">
          <motion.span key={msg ?? (mine ? 'm' : 'n')} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="truncate text-xs text-white/50">
            {msg ?? (disabled ? '评分暂停' : mine ? '我的评分' : '点星星打分')}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="relative mt-3 flex items-center gap-3">
        <div className="relative min-w-0 flex-1 rounded-md bg-gold-400/[0.07] px-3 py-2 text-sm text-white/75">
          <span className="anton absolute -left-0.5 -top-2 text-2xl leading-none text-gold-400/50">“</span>
          <span className="block truncate pl-3">
            {hot?.pinned && <span className="mr-1.5 rounded bg-gold-400/20 px-1 py-px text-[10px] font-bold text-gold-300">置顶</span>}
            {hot ? hot.content : '还没有短评，来写第一条'}
          </span>
        </div>
        <span className="shrink-0 text-xs tracking-widest text-white/45 transition-colors group-hover:text-white">短评 →</span>
      </div>
    </motion.article>
  )
}

/** 5 星打分（悬停预览，点击后星星依次弹一下） */
function StarInput({ value, onChange, disabled, size = 26 }: { value?: number; onChange: (v: number) => void; disabled?: boolean; size?: number }) {
  const [hover, setHover] = useState(0)
  const [pop, setPop] = useState(0)
  const shown = hover || value || 0
  return (
    <div className={`flex gap-1 ${disabled ? 'opacity-40' : ''}`} onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="评分">
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.button
          key={i + '-' + pop}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} 星`}
          disabled={disabled}
          onMouseEnter={() => !disabled && setHover(i)}
          onClick={() => {
            if (disabled) return
            setPop((v) => v + 1)
            onChange(i)
          }}
          initial={pop && i <= (value ?? 0) ? { scale: 0.4 } : false}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 14, delay: i * 0.04 }}
          whileTap={{ scale: 0.8 }}
          className="disabled:cursor-not-allowed"
        >
          <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className={i <= shown ? 'text-gold-300 drop-shadow-[0_0_6px_rgb(243_221_174/0.5)]' : 'text-white/15'}>
            <path fill="currentColor" d="M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z" />
          </svg>
        </motion.button>
      ))}
    </div>
  )
}

/* ---------------- 详情 + 短评 ---------------- */

function PlayerSheet({
  p,
  stat,
  mine,
  disabled,
  onRate,
  onClose,
}: {
  p: StarPlayer
  stat?: PlayerStat
  mine?: number
  disabled: boolean
  onRate: (s: number) => Promise<string | null>
  onClose: () => void
}) {
  const [list, setList] = useState<PlayerComment[] | null>(null)
  const [replies, setReplies] = useState<Record<number, PlayerComment[]>>({})
  const [replying, setReplying] = useState<{ parent: number; target: ReplyTarget } | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [order, setOrder] = useState<'hot' | 'new'>('hot')
  const [liked, setLiked] = useState<Set<number>>(() => new Set(JSON.parse(getItem(LIKED_KEY) || '[]')))
  const [nick, setNick] = useState(() => getItem(NICK_KEY) || '')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const t = p.team ? teamById(p.team) : undefined
  const cnt = stat?.cnt ?? 0

  useEffect(() => {
    let alive = true
    setList(null)
    fetchPlayerComments(p.id, order)
      .then(async (l) => {
        if (!alive) return
        setList(l)
        const rs = await fetchPlayerReplies(l.filter((c) => (c.replies ?? 0) > 0).map((c) => c.id)).catch(() => [])
        if (!alive) return
        const g: Record<number, PlayerComment[]> = {}
        for (const r of rs) (g[r.parent_id!] ??= []).push(r)
        setReplies(g)
      })
      .catch(() => alive && setList([]))
    return () => {
      alive = false
    }
  }, [p.id, order])

  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
      removeEventListener('keydown', esc)
    }
  }, [onClose])

  const submit = async () => {
    const n = cleanText(nick)
    const c = cleanText(text)
    if (!n) return setMsg({ ok: false, t: '先起个昵称吧' })
    if (!c) return setMsg({ ok: false, t: '说点什么吧' })
    const bad = precheck(n, c)
    if (bad) return setMsg({ ok: false, t: bad })
    setBusy(true)
    try {
      const id = await postPlayerComment(p.id, n, c)
      addMine('p', Number(id))
      rememberMine('p', id)
      setItem(NICK_KEY, n)
      setList((l) => [{ id, player_id: p.id, created_at: new Date().toISOString(), nickname: n, content: c, score: mine ?? null, likes: 0 }, ...(l ?? [])])
      setText('')
      setMsg({ ok: true, t: '短评已发布' })
    } catch (e) {
      setMsg({ ok: false, t: rejectText(e) })
    } finally {
      setBusy(false)
    }
  }

  const like = async (c: { id: number }) => {
    if (liked.has(c.id) || disabled) return
    const next = new Set(liked).add(c.id)
    setLiked(next)
    setItem(LIKED_KEY, JSON.stringify([...next].slice(-300)))
    const bump = (x: PlayerComment) => (x.id === c.id ? { ...x, likes: x.likes + 1 } : x)
    setList((l) => l?.map(bump) ?? l)
    setReplies((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.map(bump)])))
    likePlayerComment(c.id).catch(() => {})
  }

  const sendReply = async (parent: PlayerComment, target: ReplyTarget, nick: string, text: string) => {
    const id = await replyPlayerComment(parent.id, target.id === parent.id ? null : target.id, nick, text)
    addMine('p', Number(id))
    const r: PlayerComment = {
      id,
      player_id: p.id,
      created_at: new Date().toISOString(),
      nickname: nick,
      content: text,
      score: null,
      likes: 0,
      parent_id: parent.id,
      reply_to: target.id === parent.id ? null : target.nickname,
    }
    setReplies((m) => ({ ...m, [parent.id]: [...(m[parent.id] ?? []), r] }))
    setList((l) => l?.map((x) => (x.id === parent.id ? { ...x, replies: (x.replies ?? 0) + 1 } : x)) ?? l)
    setFocus(id)
    setReplying(null)
    rememberMine('p', parent.id, (parent.replies ?? 0) + 1)
    return null
  }

  const dist = stat ? [stat.s5, stat.s4, stat.s3, stat.s2, stat.s1] : [0, 0, 0, 0, 0]
  const maxD = Math.max(1, ...dist)

  return (
    <motion.div className="fixed inset-0 z-[85] flex items-end justify-center md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.45, ease }}
        className="relative flex max-h-[88svh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-ink-900 md:rounded-2xl"
        data-lenis-prevent
      >
        <button onClick={onClose} aria-label="关闭" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-white/80">
          ✕
        </button>
        <div className="overflow-y-auto overscroll-contain">
          {/* 头部 */}
          <div className="relative flex gap-4 p-5 pb-4">
            {p.card ? <StarCard p={p} className="w-36 shrink-0 self-start sm:w-44" /> : <Avatar p={p} size={96} />}
            <div className="min-w-0 flex-1 pr-8">
              <div className="font-display text-2xl font-black tracking-wider">{p.name}</div>
              <div className="mt-0.5 text-xs text-white/50">
                {p.role ?? t?.name ?? '五虎杯'}
                {p.number !== undefined && ` · #${p.number}`}
              </div>
              <Tags p={p} max={0} />
              <div className="mt-3 flex items-end gap-2">
                <span className={`anton text-5xl leading-none ${p.card?.ratingLabel ? 'text-gold-300' : cnt ? 'text-gradient-nk' : 'text-white/25'}`}>{p.card?.ratingLabel ?? (cnt ? Number(stat!.score10).toFixed(1) : '--')}</span>
                <span className="pb-1 text-xs text-white/45">{cnt ? `${fmtCount(cnt)} 人评分` : '暂无评分'}</span>
              </div>
            </div>
          </div>

          {/* 分布 + 我的评分 */}
          <div className="grid gap-4 border-y border-white/[0.06] px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="space-y-1">
              {dist.map((n, i) => (
                <div key={i} className="flex items-center gap-2 text-[11px] text-white/45">
                  <span className="num w-6">{5 - i}★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.span className="block h-full rounded-full bg-gradient-to-r from-nk-500 to-gold-300" initial={{ width: 0 }} animate={{ width: `${(n / maxD) * 100}%` }} transition={{ duration: 0.8, ease }} />
                  </span>
                  <span className="num w-8 text-right">{n}</span>
                </div>
              ))}
            </div>
            <div className="text-center">
              <div className="mb-1 text-xs tracking-widest text-white/45">{disabled ? '评分暂停' : mine ? `我的评分 · ${STAR_WORDS[mine]}` : '我来打分'}</div>
              <StarInput value={mine} disabled={disabled} size={30} onChange={(s) => onRate(s).then((e) => e && setMsg({ ok: false, t: e }))} />
            </div>
          </div>

          {/* 徽章详情 */}
          {!!p.badges?.length && (
            <div className="border-b border-white/[0.06] px-5 py-4">
              <div className="mb-2 text-xs tracking-[0.3em] text-white/45">能力徽章</div>
              <ul className="space-y-2">
                {[...p.badges]
                  .sort((a, b) => BADGE_TIERS.indexOf(b.tier) - BADGE_TIERS.indexOf(a.tier))
                  .map((b) => (
                    <li key={b.name} className="flex items-center gap-3">
                      <BadgeChip name={b.name} tier={b.tier} size="md" />
                      <span className="min-w-0 flex-1 text-xs text-white/55">{BADGES[b.name]?.desc}</span>
                      <span className="shrink-0 text-[11px] tracking-widest text-white/40">{b.tier}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* 写短评 */}
          <div className="px-5 pt-4">
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <input
                value={nick}
                maxLength={16}
                onChange={(e) => setNick(e.target.value)}
                placeholder="昵称"
                className="min-w-0 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-sm outline-none placeholder:text-white/30 focus:border-nk-400"
              />
              <div className="relative">
                <input
                  value={text}
                  maxLength={80}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  placeholder={disabled ? '维护中，暂不能评论' : `评价一下${p.name}…`}
                  disabled={disabled}
                  className="w-full rounded-md border border-white/10 bg-white/[0.04] py-2 pl-3 pr-16 text-sm outline-none placeholder:text-white/30 focus:border-nk-400 disabled:opacity-50"
                />
                <button
                  onClick={submit}
                  disabled={busy || disabled}
                  className="on-accent absolute right-1 top-1 bottom-1 rounded bg-nk-500 px-3 text-xs font-bold tracking-widest text-white disabled:opacity-40"
                >
                  {busy ? '…' : '发布'}
                </button>
              </div>
            </div>
            <div className="mt-1.5 h-4 text-xs">{msg && <span className={msg.ok ? 'text-emerald-400' : 'text-rose-400'}>{msg.t}</span>}</div>
          </div>

          {/* 短评列表 */}
          <div className="px-5 pb-6">
            <div className="mb-2 flex items-center gap-4 text-sm">
              {(
                [
                  ['hot', '最热'],
                  ['new', '最新'],
                ] as const
              ).map(([k, l]) => (
                <button key={k} onClick={() => setOrder(k)} className={`tracking-widest ${order === k ? 'font-bold text-white' : 'text-white/45'}`}>
                  {l}
                </button>
              ))}
              <span className="ml-auto text-xs text-white/35">{list ? `${list.length} 条短评` : ''}</span>
            </div>
            {list === null ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-md bg-white/[0.04]" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <div className="rounded-md border border-dashed border-white/15 py-8 text-center text-sm text-white/45">{disabled ? '短评区维护中，数据都在' : '还没有短评，来写第一条！'}</div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {list.map((c) => {
                  const rs = replies[c.id] ?? []
                  const on = liked.has(c.id)
                  return (
                    <li key={c.id} className="py-3">
                      <div className="flex items-center gap-2 text-xs text-white/45">
                        <span className="font-bold text-white/75">{c.nickname}</span>
                        {c.pinned && <span className="rounded bg-gold-400/20 px-1 py-px text-[10px] font-bold text-gold-300">置顶</span>}
                        {c.score ? <span className="text-gold-300">{'★'.repeat(c.score)}</span> : null}
                        <span className="ml-auto">
                          <ReportButton kind="p" id={c.id} onHidden={() => setList((l) => l?.filter((x) => x.id !== c.id) ?? l)} />
                        </span>
                      </div>
                      <p className="mt-1 break-words text-[15px] leading-relaxed text-white/85">{c.content}</p>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <ReplyButton
                          count={Math.max(c.replies ?? 0, rs.length)}
                          disabled={disabled}
                          active={replying?.parent === c.id && replying.target.id === c.id}
                          onClick={() => {
                            const t = { id: c.id, nickname: c.nickname }
                            setReplying((r) => (r?.parent === c.id && r.target.id === c.id ? null : { parent: c.id, target: t }))
                          }}
                        />
                        <button
                          onClick={() => like(c)}
                          aria-label="点赞"
                          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${on ? 'bg-rose-500/15 text-rose-400' : 'bg-white/[0.05] text-white/55'}`}
                        >
                          <Heart on={on} />
                          <span className="num font-semibold">{c.likes}</span>
                        </button>
                      </div>
                      <ReplyList
                        items={rs}
                        kind="p"
                        liked={liked}
                        disabled={disabled}
                        focusId={focus}
                        onLike={like}
                        onReply={(t) => setReplying((r) => (r?.parent === c.id && r.target.id === t.id ? null : { parent: c.id, target: t }))}
                        onHidden={(id) => {
                          setReplies((m) => ({ ...m, [c.id]: (m[c.id] ?? []).filter((x) => x.id !== id) }))
                          setList((l) => l?.map((x) => (x.id === c.id ? { ...x, replies: Math.max(0, (x.replies ?? 1) - 1) } : x)) ?? l)
                        }}
                      />
                      <AnimatePresence>
                        {replying?.parent === c.id && !disabled && (
                          <ReplyBox key="box" target={replying.target} maxLength={80} onSubmit={(n, t) => sendReply(c, replying.target, n, t)} onCancel={() => setReplying(null)} />
                        )}
                      </AnimatePresence>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
