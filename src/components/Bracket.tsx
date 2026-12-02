import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { gradeName, type Grade, type GroupKey } from '../data/league'
import { fmtShort, type GroupTable, type RGame, type Side } from '../data/engine'
import { useLeague } from '../state'
import { Segmented, SectionHeader, TeamBadge } from './ui'
import Standings from './Standings'

const ease = [0.16, 1, 0.3, 1] as const
const W = 1200
const H = 640
const R1W = 240
const R1H = 76
const GX = 340
const GW = 280
const GHEAD = 48
const GROW = 52
const FX = 740
const FW = 240
const ROWH = 38

const r1Y: Record<GroupKey, number[]> = {
  A: [72, 168, 264],
  B: [384, 480, 576],
}
const gTop: Record<GroupKey, number> = { A: 66, B: 378 }
const rowY = (k: GroupKey, seat: number) => gTop[k] + GHEAD + GROW * (seat - 1) + GROW / 2
const gMid = (k: GroupKey) => gTop[k] + (GHEAD + GROW * 3) / 2
const fY = { champion: 230, third: 470 }

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const mx = (x1 + x2) / 2
  return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`
}

export default function Bracket() {
  const { grade, setGrade } = useLeague()
  const [view, setView] = useState<'map' | 'list'>('map')
  const [full, setFull] = useState(false)
  const wide = useMedia('(min-width: 1024px)')

  return (
    <section id="bracket" className="relative py-20 md:py-28">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,rgb(142_54_174/0.16),transparent_60%)]" />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeader
          eyebrow="ROAD TO THE TITLE"
          title="晋级之路"
          action={
            <Segmented
              id="bracket-grade"
              value={grade}
              onChange={(v: Grade) => setGrade(v)}
              options={[
                ['g1', '高一'],
                ['g2', '高二'],
              ]}
            />
          }
        />

        {wide ? (
          /* ---------- 桌面端：完整对阵图 ---------- */
          <BracketCanvas key={grade} className="mx-auto" />
        ) : (
          /* ---------- 手机 / 平板：可滑动的横版对阵图 + 列表 ---------- */
          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <Segmented
                id="bracket-view"
                size="sm"
                value={view}
                onChange={setView}
                options={[
                  ['map', '对阵图'],
                  ['list', '列表'],
                ]}
              />
              {view === 'map' && (
                <button
                  onClick={() => setFull(true)}
                  className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs tracking-widest text-white/75 ring-1 ring-white/10 active:scale-95"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="6" width="18" height="12" rx="2" />
                    <path d="M7 3.5 9 6M17 20.5 15 18" />
                  </svg>
                  横屏全览
                </button>
              )}
            </div>
            {view === 'map' ? <SwipeBracket key={grade} /> : <BracketList />}
          </div>
        )}

        <Standings />
      </div>

      <AnimatePresence>{full && <LandscapeBracket key="full" onClose={() => setFull(false)} />}</AnimatePresence>
    </section>
  )
}

function useMedia(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q)
    const f = () => setM(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [q])
  return m
}

/** 完整的横版对阵图（1200×640 画布），桌面直接显示，手机按比例缩放 */
function BracketCanvas({ className = '', play = 'view', scale = 1 }: { className?: string; play?: 'view' | 'now'; scale?: number }) {
  const { league, grade, home } = useLeague()
  const [hover, setHover] = useState<string | null>(null)
  const uid = useId().replace(/:/g, '')
  const focus = hover ?? home
  const gs = league.games.filter((g) => g.grade === grade)
  const r1 = (k: GroupKey) => [1, 2, 3].map((seat) => gs.find((g) => g.stage === 1 && g.advance?.group === k && g.advance.seat === seat)!)
  const champ = gs.find((g) => g.final === 'champion')!
  const third = gs.find((g) => g.final === 'third')!
  const groups = league.groups[grade]

  type L = {
    d: string
    lit: boolean
    team?: string
    delay: number
    gold?: boolean
  }
  const links: L[] = []
  ;(['A', 'B'] as GroupKey[]).forEach((k) => {
    r1(k).forEach((g, i) =>
      links.push({
        d: curve(R1W, r1Y[k][i], GX, rowY(k, i + 1)),
        lit: g.status === 'final',
        team: g.winner,
        delay: 0.6,
      }),
    )
    const done = groups[k].complete
    const off = k === 'A' ? -ROWH / 2 : ROWH / 2
    links.push({
      d: curve(GX + GW, gMid(k), FX, fY.champion + off),
      lit: done,
      team: groups[k].rows[0].team?.id,
      delay: 1.3,
      gold: true,
    })
    links.push({
      d: curve(GX + GW, gMid(k), FX, fY.third + off),
      lit: done,
      team: groups[k].rows[1].team?.id,
      delay: 1.3,
    })
  })
  links.push({
    d: `M${FX + FW} ${fY.champion} H${FX + FW + 46}`,
    lit: champ.status === 'final',
    team: champ.winner,
    delay: 2,
    gold: true,
  })

  const anim =
    play === 'now'
      ? { initial: 'hidden', animate: 'show' }
      : {
          initial: 'hidden',
          whileInView: 'show',
          viewport: { once: true, margin: '-60px' },
        }

  return (
    <div className={className} style={{ width: W * scale, height: H * scale }}>
      <div
        className="origin-top-left"
        style={{
          width: W,
          height: H,
          transform: scale === 1 ? undefined : `scale(${scale})`,
        }}
      >
        <motion.div {...anim} className="relative" style={{ width: W, height: H }} onMouseLeave={() => setHover(null)}>
          {[
            ['第一阶段 · 单败淘汰', 0, R1W],
            ['第二阶段 · 小组循环', GX, GW],
            ['第三阶段 · 名次决赛', FX, FW],
          ].map(([t, x, w]) => (
            <div
              key={t as string}
              className="absolute top-0 text-center text-xs tracking-[0.3em] text-white/40"
              style={{ left: x as number, width: w as number }}
            >
              {t}
            </div>
          ))}

          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id={`${uid}-nk`} x1="0" x2="1">
                <stop offset="0%" stopColor="#8e36ae" />
                <stop offset="100%" stopColor="#cc8be3" />
              </linearGradient>
              <linearGradient id={`${uid}-gold`} x1="0" x2="1">
                <stop offset="0%" stopColor="#cc8be3" />
                <stop offset="100%" stopColor="#e7c58a" />
              </linearGradient>
              <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {links.map((l, i) => {
              const hl = !!focus && !!l.team && l.team === focus
              const dim = !!hover && !hl
              return (
                <g key={i} style={{ opacity: dim ? 0.2 : 1, transition: 'opacity .3s' }}>
                  <path
                    d={l.d}
                    fill="none"
                    style={{
                      stroke: 'color-mix(in srgb, var(--color-white) 8%, transparent)',
                    }}
                    strokeWidth="1.5"
                  />
                  <motion.path
                    d={l.d}
                    fill="none"
                    stroke={hl ? 'var(--color-gold-300)' : l.lit ? `url(#${uid}-${l.gold ? 'gold' : 'nk'})` : 'currentColor'}
                    className="text-white/25"
                    strokeWidth={hl ? 2.5 : l.lit ? 2 : 1.2}
                    strokeDasharray={l.lit ? undefined : '4 6'}
                    strokeLinecap="round"
                    filter={l.lit || hl ? `url(#${uid}-glow)` : undefined}
                    variants={{
                      hidden: { pathLength: 0 },
                      show: {
                        pathLength: 1,
                        transition: {
                          duration: 1,
                          delay: l.delay,
                          ease: [0.65, 0, 0.35, 1],
                        },
                      },
                    }}
                  />
                </g>
              )
            })}
          </svg>

          {(['A', 'B'] as GroupKey[]).map((k) =>
            r1(k).map((g, i) => (
              <Appear key={g.no} delay={0.15 + i * 0.06 + (k === 'B' ? 0.2 : 0)} style={{ left: 0, top: r1Y[k][i] - R1H / 2, width: R1W }}>
                <MiniMatch
                  g={g}
                  focus={focus}
                  hover={hover}
                  setHover={setHover}
                  tag={`#${g.no} · ${fmtShort(g.date)} · 胜者 → ${g.advance!.group}${g.advance!.seat}`}
                />
              </Appear>
            )),
          )}

          {(['A', 'B'] as GroupKey[]).map((k) => (
            <Appear key={k} delay={0.9 + (k === 'B' ? 0.1 : 0)} style={{ left: GX, top: gTop[k], width: GW }}>
              <GroupCard t={groups[k]} focus={focus} hover={hover} setHover={setHover} />
            </Appear>
          ))}

          {[champ, third].map((g) => (
            <Appear key={g.no} delay={1.6} style={{ left: FX, top: fY[g.final!] - ROWH, width: FW }}>
              <div
                className={`absolute -top-7 left-0 right-0 text-center text-xs tracking-[0.35em] ${g.final === 'champion' ? 'text-gold-300' : 'text-white/50'}`}
              >
                {g.final === 'champion' ? '冠亚军决赛' : '三四名决赛'} · {fmtShort(g.date)}
              </div>
              <MiniMatch g={g} focus={focus} hover={hover} setHover={setHover} final={g.final} />
            </Appear>
          ))}

          <Appear delay={2.2} style={{ left: FX + FW + 46, top: fY.champion - 52, width: 170 }}>
            <Trophy g={champ} />
          </Appear>
          <Appear delay={2.2} style={{ left: FX + FW + 46, top: fY.third - 28, width: 170 }}>
            <Medal g={third} />
          </Appear>
        </motion.div>
      </div>
    </div>
  )
}

const STOPS = [
  ['淘汰赛', 0],
  ['小组赛', GX - 24],
  ['决赛', FX - 24],
] as const

/** 手机：横向滑动的对阵图，可缩放，顶部阶段按钮可快速跳转 */
function SwipeBracket() {
  const ZOOMS = [0.46, 0.62, 0.8]
  const [z, setZ] = useState(1)
  const s = ZOOMS[z]
  const ref = useRef<HTMLDivElement>(null)
  const [x, setX] = useState(0)
  const [maxX, setMaxX] = useState(1)
  const [hint, setHint] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = () => {
      setX(el.scrollLeft)
      setMaxX(Math.max(1, el.scrollWidth - el.clientWidth))
      if (el.scrollLeft > 20) setHint(false)
    }
    f()
    el.addEventListener('scroll', f, { passive: true })
    addEventListener('resize', f)
    return () => {
      el.removeEventListener('scroll', f)
      removeEventListener('resize', f)
    }
  }, [s])

  const active = STOPS.reduce((a, [, sx], i) => (x + 40 >= sx * s ? i : a), 0)
  const go = (sx: number) => ref.current?.scrollTo({ left: sx * s, behavior: 'smooth' })
  const zoom = (d: number) => {
    const el = ref.current
    const nz = Math.min(ZOOMS.length - 1, Math.max(0, z + d))
    if (!el || nz === z) return
    // 以可视区域中心为基准缩放
    const center = (el.scrollLeft + el.clientWidth / 2) / s
    setZ(nz)
    requestAnimationFrame(() => el.scrollTo({ left: center * ZOOMS[nz] - el.clientWidth / 2 }))
  }

  return (
    <div className="-mx-5 md:-mx-8">
      {/* 阶段导航 + 缩放 */}
      <div className="flex items-center gap-2 px-5 md:px-8">
        <div className="flex flex-1 gap-1">
          {STOPS.map(([label, sx], i) => (
            <button
              key={label}
              onClick={() => go(sx)}
              className={`relative flex-1 rounded-full py-1.5 text-xs tracking-widest transition-colors ${active === i ? 'text-white' : 'text-white/45'}`}
            >
              {active === i && (
                <motion.span
                  layoutId="bracket-stop"
                  className="absolute inset-0 rounded-full bg-white/[0.08] ring-1 ring-white/15"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">
                <span className="num mr-1 text-nk-300">0{i + 1}</span>
                {label}
              </span>
            </button>
          ))}
        </div>
        <div className="flex overflow-hidden rounded-full ring-1 ring-white/10">
          {[
            [-1, '−', '缩小'],
            [1, '+', '放大'],
          ].map(([d, l, a]) => (
            <button
              key={a as string}
              aria-label={a as string}
              onClick={() => zoom(d as number)}
              disabled={(d === -1 && z === 0) || (d === 1 && z === ZOOMS.length - 1)}
              className="grid h-8 w-9 place-items-center bg-white/[0.05] text-lg leading-none text-white/75 disabled:text-white/20"
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* 进度条 */}
      <div className="mx-5 mt-3 h-[3px] overflow-hidden rounded-full bg-white/[0.06] md:mx-8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-nk-500 to-gold-300"
          style={{
            width: `${Math.max(12, (x / maxX) * 100)}%`,
            transition: 'width .15s',
          }}
        />
      </div>

      <div className="relative">
        <div ref={ref} className="no-scrollbar overflow-x-auto overscroll-x-contain scroll-smooth">
          <div className="px-5 pb-4 pt-8 md:px-8" style={{ width: W * s + 80 }}>
            <BracketCanvas scale={s} />
          </div>
        </div>
        {/* 两侧渐隐，提示还有内容 */}
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-ink-950 to-transparent transition-opacity ${x > 4 ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-ink-950 to-transparent transition-opacity ${x < maxX - 4 ? 'opacity-100' : 'opacity-0'}`}
        />
        <AnimatePresence>
          {hint && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 1.2 }}
              className="pointer-events-none absolute bottom-6 right-6 flex items-center gap-2 rounded-full bg-ink-700/90 px-3 py-1.5 text-xs tracking-widest text-white/80 shadow-lg ring-1 ring-white/10 backdrop-blur"
            >
              <motion.span
                animate={{ x: [0, -10, 0] }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                ←
              </motion.span>
              左右滑动查看
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** 横屏全览：竖着拿手机时把整张对阵图旋转 90° 铺满屏幕 */
function LandscapeBracket({ onClose }: { onClose: () => void }) {
  const [vp, setVp] = useState(() => ({ w: innerWidth, h: innerHeight }))
  useEffect(() => {
    const f = () => setVp({ w: innerWidth, h: innerHeight })
    addEventListener('resize', f)
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('resize', f)
      removeEventListener('keydown', esc)
      document.body.style.overflow = prev
      lenis?.start()
    }
  }, [onClose])

  const portrait = vp.h > vp.w
  const boxW = portrait ? vp.h : vp.w // 旋转后的可用宽
  const boxH = portrait ? vp.w : vp.h
  const PAD = 28
  const s = Math.min((boxW - PAD * 2) / W, (boxH - PAD * 2 - 24) / H)
  const { grade, setGrade } = useLeague()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] overflow-hidden bg-ink-950"
      onClick={onClose}
    >
      <motion.div
        initial={{ rotate: 0, scale: 0.9, opacity: 0 }}
        animate={{ rotate: portrait ? 90 : 0, scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.6, ease }}
        className="absolute left-1/2 top-1/2 flex flex-col items-center justify-center"
        style={{
          width: boxW,
          height: boxH,
          marginLeft: -boxW / 2,
          marginTop: -boxH / 2,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgb(142_54_174/0.22),transparent_65%)]"
        />
        <div className="relative mb-2 flex w-full items-center justify-between px-7">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-black tracking-[0.2em]">晋级之路</span>
            <Segmented
              id="bracket-grade-full"
              size="sm"
              value={grade}
              onChange={(v: Grade) => setGrade(v)}
              options={[
                ['g1', '高一'],
                ['g2', '高二'],
              ]}
            />
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.08] text-white/80 ring-1 ring-white/15"
          >
            ✕
          </button>
        </div>
        <BracketCanvas key={grade} scale={s} play="now" />
      </motion.div>
    </motion.div>
  )
}

/** 手机：列表视图（按阶段竖排） */
function BracketList() {
  const { league, grade, home } = useLeague()
  const focus = home
  const gs = league.games.filter((g) => g.grade === grade)
  const r1 = (k: GroupKey) => [1, 2, 3].map((seat) => gs.find((g) => g.stage === 1 && g.advance?.group === k && g.advance.seat === seat)!)
  const champ = gs.find((g) => g.final === 'champion')!
  const third = gs.find((g) => g.final === 'third')!
  const groups = league.groups[grade]
  const noop = () => {}
  return (
    <div className="space-y-10">
      <Block title="第一阶段 · 单败淘汰">
        <div className="grid gap-3 sm:grid-cols-2">
          {[...r1('A'), ...r1('B')].map((g) => (
            <MiniMatch
              key={g.no}
              g={g}
              focus={focus}
              hover={null}
              setHover={noop}
              tagInside
              tag={`#${g.no} · ${fmtShort(g.date)} ${g.start} · 胜者 → ${g.advance!.group}${g.advance!.seat}`}
            />
          ))}
        </div>
      </Block>
      <Block title="第二阶段 · 小组循环">
        <div className="grid gap-3 sm:grid-cols-2">
          {(['A', 'B'] as GroupKey[]).map((k) => (
            <GroupCard key={k} t={groups[k]} focus={focus} hover={null} setHover={noop} />
          ))}
        </div>
      </Block>
      <Block title="第三阶段 · 名次决赛">
        <div className="mb-6 flex justify-center">
          <Trophy g={champ} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[champ, third].map((g) => (
            <div key={g.no}>
              <div className={`mb-2 text-xs tracking-[0.3em] ${g.final === 'champion' ? 'text-gold-300' : 'text-white/50'}`}>
                {g.final === 'champion' ? '冠亚军决赛' : '三四名决赛'} · {fmtShort(g.date)} {g.start}
              </div>
              <MiniMatch g={g} focus={focus} hover={null} setHover={noop} final={g.final} />
            </div>
          ))}
        </div>
      </Block>
    </div>
  )
}

function Appear({ children, delay, style }: { children: React.ReactNode; delay: number; style: React.CSSProperties }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.97 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.7, delay, ease },
        },
      }}
      className="absolute"
      style={style}
    >
      {children}
    </motion.div>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-4 flex items-center gap-3 text-xs tracking-[0.35em] text-white/45">
        {title}
        <span className="h-px flex-1 bg-white/10" />
      </div>
      {children}
    </div>
  )
}

type HoverProps = {
  focus: string | null
  hover: string | null
  setHover: (t: string | null) => void
}

function MiniMatch(
  props: {
    g: RGame
    tag?: string
    tagInside?: boolean
    final?: 'champion' | 'third'
  } & HoverProps,
) {
  const { tag, tagInside } = props
  return (
    <div className="relative">
      {tag && !tagInside && <div className="num absolute -top-[15px] left-1 text-[10px] tracking-widest text-white/45">{tag}</div>}
      {tag && tagInside && <div className="num mb-1.5 text-[11px] tracking-widest text-white/50">{tag}</div>}
      <MatchBox {...props} />
    </div>
  )
}

function MatchBox({ g, focus, hover, setHover, final }: { g: RGame; final?: 'champion' | 'third' } & HoverProps) {
  const ids = [g.A.team?.id, g.B.team?.id]
  const involved = !!focus && ids.includes(focus)
  const dim = !!hover && !ids.includes(hover)
  return (
    <motion.div
      animate={{ opacity: dim ? 0.35 : 1, scale: hover && involved ? 1.03 : 1 }}
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-md border backdrop-blur ${
        final === 'champion'
          ? 'border-gold-400/40 bg-gradient-to-b from-ink-700/90 to-ink-850/90 shadow-[0_0_40px_-10px_rgb(231_197_138/0.4)]'
          : involved
            ? 'border-gold-300/45 bg-ink-800/90 shadow-[0_0_30px_-10px_rgb(243_221_174/0.5)]'
            : 'border-white/[0.08] bg-ink-800/80'
      }`}
    >
      {[g.A, g.B].map((s, i) => (
        <SideLine key={i} s={s} first={i === 0} done={g.status === 'final'} setHover={setHover} focus={focus} />
      ))}
    </motion.div>
  )
}

function SideLine({
  s,
  first,
  done,
  setHover,
  focus,
}: {
  s: Side
  first: boolean
  done: boolean
  setHover: (t: string | null) => void
  focus: string | null
}) {
  const me = !!focus && s.team?.id === focus
  return (
    <div
      onMouseEnter={() => s.team && setHover(s.team.id)}
      className={`flex h-[38px] items-center gap-2.5 px-3 ${first ? 'border-b border-white/[0.06]' : ''} ${s.win ? 'bg-nk-500/[0.08]' : ''}`}
    >
      <TeamBadge team={s.team} size={22} placeholder={s.short} />
      <span
        className={`flex-1 truncate text-[14px] tracking-wider ${s.team ? 'font-display font-bold' : 'text-xs text-white/45'} ${
          me ? 'text-gold-200' : done && !s.win ? 'text-white/40' : ''
        }`}
      >
        {s.team ? s.label : (s.hint ?? s.label)}
      </span>
      {done ? (
        <span className={`num text-base font-bold ${s.win ? 'text-nk-300' : 'text-white/50'}`}>{s.score}</span>
      ) : (
        <span className="num text-xs text-white/25">—</span>
      )}
      {s.win && <span className="h-1.5 w-1.5 rounded-full bg-nk-300 shadow-[0_0_8px_#e2b8f0]" />}
    </div>
  )
}

function GroupCard({ t, focus, hover, setHover }: { t: GroupTable } & HoverProps) {
  const bySeat = [...t.rows].sort((a, b) => a.seat - b.seat)
  const rankOf = (seat: number) => t.rows.findIndex((r) => r.seat === seat) + 1
  const played = t.rows.some((r) => r.played)
  return (
    <div className="overflow-hidden rounded-md border border-white/[0.09] bg-gradient-to-b from-ink-800/95 to-ink-850/95 backdrop-blur">
      <div className="flex h-12 items-center justify-between border-b border-white/[0.06] px-4">
        <span className="flex items-baseline gap-2">
          <span className="font-display text-xl font-black">{t.group}组</span>
          <span className="text-[11px] tracking-widest text-white/40">{gradeName[t.grade]} · 单循环</span>
        </span>
        <span className={`text-[10px] tracking-widest ${t.complete ? 'text-nk-300' : played ? 'text-gold-300/80' : 'text-white/50'}`}>
          {t.complete ? '已完成' : played ? '进行中' : '未开始'}
        </span>
      </div>
      {bySeat.map((r) => {
        const me = !!focus && r.team?.id === focus
        const dim = !!hover && r.team?.id !== hover
        return (
          <div
            key={r.seat}
            onMouseEnter={() => r.team && setHover(r.team.id)}
            className={`flex h-[52px] items-center gap-3 border-b border-white/[0.04] px-4 transition-opacity last:border-b-0 ${dim ? 'opacity-40' : ''} ${
              me ? 'bg-gold-400/[0.07]' : ''
            }`}
          >
            <span className="num w-6 text-xs font-semibold text-white/50">
              {t.group}
              {r.seat}
            </span>
            <TeamBadge team={r.team} size={28} placeholder={`${t.group}${r.seat}`} glow={me} />
            <div className="min-w-0 flex-1">
              <div className={`truncate text-sm ${r.team ? 'font-display font-bold tracking-wider' : 'text-white/45'} ${me ? 'text-gold-200' : ''}`}>
                {r.team ? r.label : r.hint}
              </div>
            </div>
            <span className="num text-sm font-semibold text-white/70">
              {r.w}-{r.l}
            </span>
            {played && (
              <span
                className={`num grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold ${
                  rankOf(r.seat) === 1
                    ? 'bg-gold-400/20 text-gold-300'
                    : rankOf(r.seat) === 2
                      ? 'bg-nk-500/20 text-nk-300'
                      : 'bg-white/[0.06] text-white/40'
                }`}
              >
                {rankOf(r.seat)}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Trophy({ g }: { g: RGame }) {
  const winner = g.status === 'final' ? (g.A.win ? g.A : g.B) : null
  return (
    <div className="flex flex-col items-center text-center">
      <TrophyMark size={104} />
      <div className="mt-2 font-display text-sm tracking-[0.5em] text-gold-300">{winner ? winner.label : '冠 军'}</div>
      <div className="num mt-0.5 text-[10px] tracking-[0.4em] text-white/50">{winner ? 'CHAMPION' : 'TO BE CROWNED'}</div>
    </div>
  )
}

function Medal({ g }: { g: RGame }) {
  const winner = g.status === 'final' ? (g.A.win ? g.A : g.B) : null
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-[#f1d3b3] to-[#a7744d] text-ink-950 shadow-[0_0_30px_-6px_rgb(214_160_110/0.6)]">
        <span className="num text-xl font-bold">3</span>
      </div>
      <div className="mt-2 font-display text-xs tracking-[0.4em] text-[#e6c3a0]">{winner ? winner.label : '季 军'}</div>
    </div>
  )
}

export function TrophyMark({ size }: { size: number }) {
  const gid = 'gold-' + useId().replace(/:/g, '')
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full bg-gold-400/25 blur-2xl" />
      <svg viewBox="0 0 100 100" className="relative h-full w-full">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff6e4" />
            <stop offset="55%" stopColor="#e7c58a" />
            <stop offset="100%" stopColor="#a8792f" />
          </linearGradient>
        </defs>
        <g fill={`url(#${gid})`}>
          <path d="M30 18 H70 V40 C70 54 61 63 50 63 C39 63 30 54 30 40 Z" />
          <path d="M30 24 H20 C20 36 25 43 33 45 L32 40 C27 38 25 34 25 29 H30 Z M70 24 H80 C80 36 75 43 67 45 L68 40 C73 38 75 34 75 29 H70 Z" />
          <rect x="46" y="62" width="8" height="12" />
          <path d="M36 74 H64 L66 82 H34 Z" />
          <rect x="30" y="82" width="40" height="5" rx="1" />
        </g>
        <path d="M38 24 C38 40 42 50 48 56" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  )
}
