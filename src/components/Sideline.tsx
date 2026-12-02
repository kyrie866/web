import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { venueLabel, beefs, beefWatch, games, injuries, teamById, type Injury, type InjuryPart } from '../data/league'
import { fmtShort, stageName, weekday } from '../data/engine'
import { useLeague } from '../state'
import { SectionHeader, TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const
const DAY = 86400000
const firstDay = games.reduce((m, g) => (g.date < m ? g.date : m), games[0].date)
const daysSince = (d: string) => Math.max(0, Math.floor((Date.now() - Date.parse(`${d}T00:00:00+08:00`)) / DAY))

/** 场边花絮：医务室 + 火药味擂台（娱乐板块） */
export default function Sideline() {
  return (
    <section id="sideline" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="SIDELINE STORIES" title="场边花絮" />
      <div className="grid gap-6 lg:grid-cols-2">
        <InjuryBoard />
        <BeefBoard />
      </div>
      <p className="mt-6 text-center text-xs tracking-wider text-white/35">本板块纯属娱乐 · 场上是对手，场下是同学 · 祝每位球员平安下场</p>
    </section>
  )
}

/* =========================================================
 *  医务室 INJURY REPORT
 * ========================================================= */

const PARTS: { part: InjuryPart; x: number; y: number }[] = [
  { part: '头部', x: 50, y: 9 },
  { part: '肩膀', x: 33, y: 24 },
  { part: '手臂', x: 22, y: 40 },
  { part: '手指', x: 15, y: 54 },
  { part: '腰背', x: 50, y: 44 },
  { part: '膝盖', x: 41, y: 72 },
  { part: '脚踝', x: 59, y: 91 },
]
const TIPS = [
  '赛前热身 10 分钟，脚踝会感谢你',
  '抢篮板注意落地，别踩到别人的脚',
  '护踝、护膝，戴上不丢人',
  '喝水！喝水！喝水！',
  '感觉不对就举手换人，不硬撑',
  '剪好指甲，保护队友也保护对手',
]
const STATUS_STYLE: Record<Injury['status'], string> = {
  观察中: 'bg-amber-400/15 text-amber-500',
  缺阵: 'bg-rose-500/15 text-rose-400',
  已归队: 'bg-emerald-500/15 text-emerald-500',
}

function InjuryBoard() {
  const active = injuries.filter((i) => i.status !== '已归队')
  const last = injuries.reduce<string | null>((m, i) => (!m || i.date > m ? i.date : m), null)
  const safeDays = daysSince(last ?? firstDay)
  const byPart = useMemo(() => {
    const m: Partial<Record<InjuryPart, number>> = {}
    active.forEach((i) => (m[i.part] = (m[i.part] || 0) + 1))
    return m
  }, [active])
  const [hover, setHover] = useState<InjuryPart | null>(null)
  const [tip, setTip] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTip((v) => (v + 1) % TIPS.length), 4000)
    return () => clearInterval(t)
  }, [])

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease }}
      className="relative flex flex-col overflow-hidden border border-white/[0.08] bg-ink-900"
    >
      {/* 顶部：心电监护 */}
      <div className="relative border-b border-white/[0.06] bg-gradient-to-r from-emerald-500/[0.07] to-transparent px-5 pt-5 md:px-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="anton flex items-center gap-2 text-sm tracking-[0.3em] text-emerald-500">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
                <path d="M8 2h4v6h6v4h-6v6H8v-6H2V8h6z" />
              </svg>
              INJURY REPORT
            </div>
            <div className="font-display text-3xl font-black tracking-widest">医务室</div>
          </div>
          <Bpm />
        </div>
        <Ecg />
      </div>

      <div className="grid flex-1 gap-5 p-5 md:grid-cols-[150px_1fr] md:p-7">
        {/* 人体图 */}
        <div className="relative mx-auto aspect-[1/2] w-[140px] md:w-full">
          <BodySvg />
          {PARTS.map((p) => {
            const n = byPart[p.part] || 0
            return (
              <button
                key={p.part}
                onMouseEnter={() => setHover(p.part)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover((h) => (h === p.part ? null : p.part))}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-label={`${p.part} ${n} 人`}
              >
                <span className={`block h-3 w-3 rounded-full ring-2 ${n ? 'bg-rose-500 ring-rose-400/40' : 'bg-emerald-400 ring-emerald-400/25'}`} />
                {n > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/60" />}
              </button>
            )
          })}
          <AnimatePresence>
            {hover && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute inset-x-0 -bottom-2 mx-auto w-max rounded-full bg-ink-700 px-3 py-1 text-xs tracking-wider ring-1 ring-white/10"
              >
                {hover} · {byPart[hover] || 0} 人
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col">
          {/* 安全生产看板 */}
          <div className="rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
            <div className="text-xs tracking-[0.3em] text-emerald-500">{last ? '距离上次受伤' : '本届五虎杯已连续'}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="anton text-6xl leading-none text-emerald-500 [text-shadow:0_0_24px_rgb(16_185_129/0.35)]">{String(safeDays).padStart(2, '0')}</span>
              <span className="font-display text-lg font-black tracking-widest">天 {last ? '' : '零伤病'}</span>
            </div>
            <div className="mt-2 text-xs text-white/45">{active.length ? `当前 ${active.length} 人在养伤，早日归队！` : '全员健康，继续保持！'}</div>
          </div>

          {/* 伤病名单 */}
          <div className="mt-4 flex-1">
            {injuries.length === 0 ? (
              <div className="relative grid h-full min-h-[120px] place-items-center rounded-md border border-dashed border-white/15 p-4 text-center">
                <div>
                  <div className="font-display text-lg font-black tracking-widest">病床全空</div>
                  <div className="mt-1 text-xs text-white/45">队医正在场边嗑瓜子，希望他一直这么闲</div>
                </div>
                <motion.span
                  initial={{ scale: 1.6, opacity: 0, rotate: -20 }}
                  whileInView={{ scale: 1, opacity: 1, rotate: -12 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 14 }}
                  className="absolute -right-1 -top-3 rounded-sm border-2 border-emerald-500 px-2 py-0.5 font-display text-sm font-black tracking-widest text-emerald-500"
                >
                  全员健康
                </motion.span>
              </div>
            ) : (
              <ul className="space-y-2">
                {injuries.map((i, k) => {
                  const t = i.team ? teamById(i.team) : undefined
                  return (
                    <li key={k} className="flex items-center gap-3 rounded-md border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                      {t ? <TeamBadge team={t} size={30} /> : <span className="h-[30px] w-[30px]" />}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold tracking-wider">
                          {i.name} <span className="font-normal text-white/45">· {i.part}</span>
                        </div>
                        <div className="truncate text-xs text-white/45">
                          {fmtShort(i.date)} {i.note}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] tracking-widest ${STATUS_STYLE[i.status]}`}>{i.status}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* 队医小贴士 */}
      <div className="flex items-center gap-3 border-t border-white/[0.06] px-5 py-3.5 md:px-7">
        <span className="shrink-0 rounded-sm bg-emerald-500 px-2 py-0.5 text-[11px] font-black tracking-widest text-white">队医提醒</span>
        <div className="relative h-5 flex-1 overflow-hidden text-sm text-white/70">
          <AnimatePresence mode="wait">
            <motion.span key={tip} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0 truncate">
              {TIPS[tip]}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  )
}

function Bpm() {
  const [v, setV] = useState(78)
  useEffect(() => {
    const t = setInterval(() => setV(72 + Math.round(Math.random() * 18)), 1200)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="text-right">
      <div className="anton text-3xl leading-none text-emerald-500">
        {v}
        <motion.span animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 0.8, repeat: Infinity }} className="ml-1 inline-block text-base text-rose-500">
          ♥
        </motion.span>
      </div>
      <div className="num text-[10px] tracking-[0.3em] text-white/40">BPM · 状态良好</div>
    </div>
  )
}

function Ecg() {
  const d = 'M0 20 H60 l6 -2 l5 2 H90 l4 6 l6 -24 l6 30 l5 -10 H150 l6 -3 l6 3 H220 l4 6 l6 -24 l6 30 l5 -10 H280 l6 -3 l6 3 H350 l4 6 l6 -24 l6 30 l5 -10 H410 l6 -3 l6 3 H480'
  return (
    <svg viewBox="0 0 480 40" preserveAspectRatio="none" className="mt-2 h-10 w-full text-emerald-500" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1.5" />
      <motion.path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        initial={{ pathLength: 0.15, pathOffset: 0 }}
        animate={{ pathOffset: [0, 1] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
        style={{ filter: 'drop-shadow(0 0 4px rgb(16 185 129 / 0.7))' }}
      />
    </svg>
  )
}

function BodySvg() {
  return (
    <svg viewBox="0 0 100 200" className="absolute inset-0 h-full w-full text-white/[0.12]" aria-hidden>
      <g fill="currentColor">
        <circle cx="50" cy="16" r="11" />
        <rect x="44" y="27" width="12" height="7" rx="3" />
        <path d="M30 36 Q50 30 70 36 L74 84 Q50 92 26 84 Z" />
        <path d="M30 38 L20 46 L12 104 L19 106 L28 60 Z" />
        <path d="M70 38 L80 46 L88 104 L81 106 L72 60 Z" />
        <path d="M28 86 Q50 94 72 86 L66 140 L62 190 L52 190 L50 120 L48 190 L38 190 L34 140 Z" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.8">
        <path d="M50 40 V84" />
        <circle cx="50" cy="60" r="7" />
      </g>
    </svg>
  )
}

/* =========================================================
 *  火药味擂台 BEEF FILES
 * ========================================================= */

const LEVELS = ['风平浪静', '小有摩擦', '针尖麦芒', '一点就着', '火山爆发']
const CALM_LINES = ['冷静！比赛而已～', '深呼吸，罚球线见', '握个手，还是好同学', '有火气就多投两个三分', '裁判在看着你哦', '灭火成功，继续比赛']

function BeefBoard() {
  const recent = beefs.filter((b) => daysSince(b.date) <= 3)
  const heat = Math.min(4, Math.round(recent.reduce((s, b) => s + b.heat, 0) / 2))
  const shakes = beefs.filter((b) => b.verdict?.includes('握手')).length
  const techs = beefs.filter((b) => b.verdict?.includes('技术犯规')).length
  const [sprays, setSprays] = useState(0)
  const [line, setLine] = useState<string | null>(null)
  const [foam, setFoam] = useState<{ id: number; x: number; y: number; s: number }[]>([])
  const seq = useRef(0)

  const spray = () => {
    setSprays((v) => v + 1)
    setLine(CALM_LINES[Math.floor(Math.random() * CALM_LINES.length)])
    const base = ++seq.current * 100
    setFoam((f) => [
      ...f.slice(-30),
      ...Array.from({ length: 10 }, (_, i) => ({ id: base + i, x: 30 + Math.random() * 260, y: -20 - Math.random() * 120, s: 0.5 + Math.random() }))
    ])
    setTimeout(() => setFoam((f) => f.filter((p) => p.id < base || p.id >= base + 10)), 1400)
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay: 0.1, ease }}
      className="relative flex flex-col overflow-hidden border border-white/[0.08] bg-ink-900"
    >
      {/* 警戒线 */}
      <div className="caution-tape relative overflow-hidden py-1.5" aria-hidden>
        <div className="marquee flex w-max gap-6 whitespace-nowrap text-[11px] font-black tracking-[0.3em] text-ink-950 [animation-duration:22s]">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i}>CAUTION · 场上是对手 场下是同学 ·</span>
          ))}
        </div>
      </div>

      <div className="relative px-5 pt-5 md:px-7">
        <div className="anton flex items-center gap-2 text-sm tracking-[0.3em] text-orange-500">
          <Flame className="h-4 w-4" lit />
          BEEF FILES
        </div>
        <div className="font-display text-3xl font-black tracking-widest">火药味擂台</div>
      </div>

      <div className="grid flex-1 gap-5 p-5 md:grid-cols-[1fr_1.1fr] md:p-7">
        {/* 火药味仪表 */}
        <div className="flex flex-col items-center">
          <Gauge level={heat} />
          <div className="-mt-2 text-center">
            <div className="text-[11px] tracking-[0.3em] text-white/40">当前火药味指数</div>
            <div className="mt-1 font-display text-2xl font-black tracking-widest" style={{ color: `hsl(${140 - heat * 35} 75% 50%)` }}>
              {LEVELS[heat]}
            </div>
          </div>
          <div className="mt-4 grid w-full grid-cols-3 gap-px overflow-hidden rounded-md bg-white/[0.07] text-center">
            {[
              [beefs.length, '冲突'],
              [techs, '技术犯规'],
              [shakes, '握手言和'],
            ].map(([v, l]) => (
              <div key={l} className="bg-ink-900 px-2 py-2.5">
                <div className="anton text-2xl">{v}</div>
                <div className="text-[10px] tracking-widest text-white/40">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 档案 */}
        <div className="flex flex-col">
          <WatchMatch />
          {beefs.length === 0 ? (
            <div className="mt-3 rounded-md border border-dashed border-white/15 px-4 py-3 text-center text-xs text-white/45">
              目前零冲突 · 希望这场也只拼球技、不拼火气
            </div>
          ) : (
            <ul className="space-y-2.5">
              {[...beefs].reverse().map((b, k) => {
                const [a, c] = b.teams.map((id) => teamById(id))
                return (
                  <li key={k} className="relative overflow-hidden rounded-md border border-white/[0.07] bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between text-[11px] tracking-widest text-white/40">
                      <span className="num">
                        CASE #{String(beefs.length - k).padStart(3, '0')} · {fmtShort(b.date)}
                        {b.game ? ` · 第${b.game}场` : ''}
                      </span>
                      <span className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Flame key={i} className="h-3.5 w-3.5" lit={i < b.heat} />
                        ))}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <TeamBadge team={a} size={26} />
                      <span className="anton text-sm text-orange-500">VS</span>
                      <TeamBadge team={c} size={26} />
                      <span className="ml-1 min-w-0 flex-1 truncate text-sm font-bold tracking-wider">{b.title}</span>
                    </div>
                    {b.verdict && <div className="mt-1.5 text-xs text-white/55">裁决：{b.verdict}</div>}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* 灭火器 */}
      <div className="relative flex items-center gap-4 border-t border-white/[0.06] px-5 py-3.5 md:px-7">
        <div className="pointer-events-none absolute bottom-full left-0 h-0 w-full">
          <AnimatePresence>
            {foam.map((p) => (
              <motion.span
                key={p.id}
                initial={{ opacity: 0.9, x: 40, y: 20, scale: 0.3 }}
                animate={{ opacity: 0, x: p.x, y: p.y, scale: p.s * 1.6 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                className="absolute left-0 top-0 h-6 w-6 rounded-full bg-sky-200/80 blur-[1px]"
              />
            ))}
          </AnimatePresence>
        </div>
        <motion.button
          whileTap={{ scale: 0.9, rotate: -8 }}
          onClick={spray}
          className="on-accent flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-b from-rose-500 to-rose-700 px-4 py-2 text-sm font-black tracking-widest text-white shadow-[0_8px_24px_-8px_rgb(244_63_94/0.8)]"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <path d="M9 6h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm1-4h3v3h-3zm3 1h5l2 3-2 1-2-2h-3z" />
          </svg>
          灭火器
        </motion.button>
        <div className="relative h-5 flex-1 overflow-hidden text-sm text-white/65">
          <AnimatePresence mode="wait">
            <motion.span key={sprays} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} className="absolute inset-0 truncate">
              {line ?? '谁上火了？点一下，帮他降降温'}
            </motion.span>
          </AnimatePresence>
        </div>
        {sprays > 0 && <span className="num shrink-0 text-xs text-white/40">已灭火 {sprays} 次</span>}
      </div>
    </motion.article>
  )
}

function Flame({ className = '', lit }: { className?: string; lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} ${lit ? 'text-orange-500' : 'text-white/15'}`} fill="currentColor" aria-hidden>
      <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1 2.5 2 3 0-3-1-6 1-9.5z" />
    </svg>
  )
}

function Gauge({ level }: { level: number }) {
  const angle = -90 + (level / 4) * 180
  return (
    <svg viewBox="0 0 200 120" className="w-full max-w-[240px]" aria-hidden>
      <defs>
        <linearGradient id="gauge-g" x1="0" x2="1">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="16" strokeLinecap="round" className="text-white" />
      <motion.path
        d="M20 100 A80 80 0 0 1 180 100"
        fill="none"
        stroke="url(#gauge-g)"
        strokeWidth="16"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease }}
      />
      {Array.from({ length: 5 }).map((_, i) => {
        const a = ((-180 + i * 45) * Math.PI) / 180
        return <circle key={i} cx={100 + Math.cos(a) * 62} cy={100 + Math.sin(a) * 62} r="2" className="fill-white/30" />
      })}
      <motion.g
        initial={{ rotate: -90 }}
        whileInView={{ rotate: [-90, 60, angle - 6, angle] }}
        viewport={{ once: true }}
        transition={{ duration: 1.8, delay: 0.3, ease: 'easeOut' }}
        style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
      >
        <circle cx="100" cy="100" r="70" fill="transparent" />
        <path d="M97 100 L100 34 L103 100 Z" className="fill-white" />
      </motion.g>
      <circle cx="100" cy="100" r="8" className="fill-white" />
      <circle cx="100" cy="100" r="3" className="fill-ink-900" />
    </svg>
  )
}

/** 火药味擂台：重点关注的一场比赛 */
function WatchMatch() {
  const { league } = useLeague()
  const g = beefWatch ? league.games.find((x) => x.no === beefWatch) : undefined
  if (!g) return null
  const done = g.status === 'final'
  return (
    <div className="relative overflow-hidden rounded-md border border-orange-500/30 bg-gradient-to-br from-orange-500/[0.10] via-transparent to-rose-500/[0.08] p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-black tracking-[0.25em] text-orange-500">
          <Flame className="h-3.5 w-3.5" lit />
          火药味预警 · 重点盯防
        </span>
        <span className="num text-[11px] tracking-widest text-white/45">第 {g.no} 场</span>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {[g.A, g.B].map((s, i) => (
          <div key={i} className={`flex flex-col items-center gap-1.5 ${i === 1 ? 'order-3' : ''}`}>
            <TeamBadge team={s.team} size={46} glow />
            <span className={`font-display text-[15px] font-black tracking-wider ${done && !s.win ? 'text-white/40' : ''}`}>{s.label}</span>
            {done && <span className={`anton text-2xl ${s.win ? 'text-orange-500' : 'text-white/40'}`}>{s.score}</span>}
          </div>
        ))}
        <div className="order-2 flex flex-col items-center">
          <motion.span
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="anton text-4xl text-orange-500 [text-shadow:0_0_18px_rgb(249_115_22/0.5)]"
          >
            VS
          </motion.span>
        </div>
      </div>
      <div className="mt-4 text-center text-xs leading-relaxed text-white/60">
        {fmtShort(g.date)} {weekday(g.date)} {g.start} · {venueLabel(g.venue)} · {stageName(g)}
        <br />
        <span className="text-white/45">{done ? '比赛已结束 · 赛后握手了吗？' : '单败淘汰，输了直接回家 · 裁判请提前热身'}</span>
      </div>
      <motion.span
        initial={{ scale: 1.6, opacity: 0, rotate: 18 }}
        whileInView={{ scale: 1, opacity: 1, rotate: 10 }}
        viewport={{ once: true }}
        transition={{ delay: 0.6, type: 'spring', stiffness: 260, damping: 14 }}
        className="absolute -right-1 top-8 rounded-sm border-2 border-orange-500 px-2 py-0.5 font-display text-xs font-black tracking-widest text-orange-500"
      >
        宿敌对决
      </motion.span>
    </div>
  )
}
