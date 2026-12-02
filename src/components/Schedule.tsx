import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { venueLabel, dataUpdatedAt, gradeName, type Grade } from '../data/league'
import { fmtDate, fmtShort, stageName, weekday, type RGame, type Side } from '../data/engine'
import { useLeague } from '../state'
import { Segmented, SectionHeader, StatusChip, TeamBadge } from './ui'
import { downloadIcs, inWeChat } from '../lib/ics'
import { goTo } from '../tabs'

const ease = [0.16, 1, 0.3, 1] as const

export default function Schedule() {
  const { league, home, journey } = useLeague()
  const myGames = useMemo(() => new Set(journey?.steps.map((s) => s.game.no) ?? []), [journey])
  const [grade, setGrade] = useState<'all' | Grade>('all')
  const [stage, setStage] = useState<'all' | '1' | '2' | '3'>('all')
  const [mine, setMine] = useState(false)
  const [open, setOpen] = useState<RGame | null>(null)

  const allDates = useMemo(() => [...new Set(league.games.map((g) => g.date))].sort(), [league])
  const today = new Date(league.now + 8 * 3600_000).toISOString().slice(0, 10)
  const defaultDay = allDates.includes(today) ? today : (allDates.find((d) => d >= today) ?? allDates[allDates.length - 1])
  const [day, setDay] = useState<string>(defaultDay)
  const [dir, setDir] = useState(1)

  const list = useMemo(
    () =>
      league.games
        .filter((g) => grade === 'all' || g.grade === grade)
        .filter((g) => stage === 'all' || String(g.stage) === stage)
        .filter((g) => !mine || myGames.has(g.no))
        .sort((a, b) => a.startMs - b.startMs || (a.venue === 'full' ? 0 : a.venue) - (b.venue === 'full' ? 0 : b.venue) || a.no - b.no),
    [league, grade, stage, mine, myGames],
  )
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    list.forEach((g) => m.set(g.date, (m.get(g.date) ?? 0) + 1))
    return m
  }, [list])
  const days = useMemo(() => {
    const m = new Map<string, RGame[]>()
    list.filter((g) => day === 'all' || g.date === day).forEach((g) => m.set(g.date, [...(m.get(g.date) ?? []), g]))
    return [...m.entries()]
  }, [list, day])

  const pick = (d: string) => {
    const a = d === 'all' ? -1 : allDates.indexOf(d)
    const b = day === 'all' ? -1 : allDates.indexOf(day)
    setDir(a >= b ? 1 : -1)
    setDay(d)
  }
  const step = (k: number) => {
    const enabled = allDates.filter((d) => counts.get(d))
    const idx = enabled.indexOf(day)
    const next = enabled[Math.min(enabled.length - 1, Math.max(0, (idx === -1 ? 0 : idx) + k))]
    if (next) pick(next)
  }
  const toggleMine = () => {
    setMine((m) => !m)
    if (!mine) pick('all')
  }

  // 选中的日期自动滚到日期条中间
  const stripRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const strip = stripRef.current
    const el = strip?.querySelector<HTMLElement>(`[data-day="${day}"]`)
    if (strip && el) strip.scrollTo({ left: el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
  }, [day])

  return (
    <section id="schedule" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader
        eyebrow="SCHEDULE & RESULTS"
        title="赛程与比分"
        action={
          <div className="text-right">
            <button onClick={() => pick(defaultDay)} className="text-sm font-bold tracking-wider text-nk-300 hover:text-white">
              回到今天
            </button>
            <div className="mt-1 hidden text-xs text-white/45 sm:block">比分更新至 {fmtDate(dataUpdatedAt)}</div>
          </div>
        }
      />

      {/* 日期条 */}
      <div className="relative -mx-5 md:mx-0">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-ink-950 to-transparent md:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-ink-950 to-transparent md:hidden" />
        <div className="flex items-stretch gap-2">
          <ArrowBtn dir={-1} onClick={() => step(-1)} />
          <div ref={stripRef} className="no-scrollbar relative flex flex-1 gap-1.5 overflow-x-auto scroll-smooth px-5 py-1 md:px-1">
            <DayChip active={day === 'all'} onClick={() => pick('all')} dayKey="all">
              <span className="text-[10px] tracking-widest text-white/45">ALL</span>
              <span className="mt-0.5 text-base font-bold tracking-widest">全部</span>
              <span className="num mt-1 text-[10px] text-white/40">{list.length} 场</span>
            </DayChip>
            {allDates.map((d) => {
              const n = counts.get(d) ?? 0
              const st = league.games.find((g) => g.date === d)!.stage
              return (
                <DayChip key={d} dayKey={d} active={day === d} disabled={n === 0} onClick={() => pick(d)}>
                  <span className={`text-[10px] tracking-widest ${d === today ? 'text-gold-300' : 'text-white/45'}`}>
                    {d === today ? '今天' : weekday(d)}
                  </span>
                  <span className="num mt-0.5 text-xl font-bold leading-none">{fmtShort(d)}</span>
                  <span className="mt-1.5 flex h-1.5 items-center gap-[3px]">
                    {Array.from({ length: Math.min(n, 4) }).map((_, k) => (
                      <i key={k} className={`h-1 w-1 rounded-full ${st === 3 ? 'bg-gold-300' : st === 2 ? 'bg-nk-300' : 'bg-white/50'}`} />
                    ))}
                  </span>
                </DayChip>
              )
            })}
          </div>
          <ArrowBtn dir={1} onClick={() => step(1)} />
        </div>
      </div>

      {/* 筛选 */}
      <div className="mb-8 mt-4 flex flex-wrap items-center gap-2">
        <Segmented
          id="sch-grade"
          size="sm"
          value={grade}
          onChange={setGrade}
          options={[
            ['all', '全部'],
            ['g1', '高一'],
            ['g2', '高二'],
          ]}
        />
        <Segmented
          id="sch-stage"
          size="sm"
          value={stage}
          onChange={setStage}
          options={[
            ['all', '全部阶段'],
            ['1', '淘汰赛'],
            ['2', '小组赛'],
            ['3', '决赛'],
          ]}
        />
        {home && (
          <button
            onClick={toggleMine}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs tracking-widest ring-1 transition ${
              mine ? 'bg-gold-400/15 text-gold-200 ring-gold-400/40' : 'text-white/55 ring-white/10 hover:text-white'
            }`}
          >
            <span className={`relative h-3.5 w-6 rounded-full transition ${mine ? 'bg-gold-400/70' : 'bg-white/15'}`}>
              <motion.span layout className="absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white" style={{ left: mine ? 12 : 2 }} />
            </span>
            只看主队
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={day + grade + stage + String(mine)}
          custom={dir}
          initial={{ opacity: 0, x: 40 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 * dir }}
          transition={{ duration: 0.35, ease }}
          className="space-y-10 md:space-y-14"
        >
          {days.map(([date, gs]) => (
            <div key={date} className="md:grid md:grid-cols-[150px_1fr] md:gap-8">
              <div className="mb-4 flex items-baseline gap-3 md:sticky md:top-28 md:mb-0 md:block md:self-start">
                <div className={`anton text-4xl md:text-5xl ${date === today ? 'text-gold-300' : ''}`}>{fmtShort(date)}</div>
                <div className="text-sm tracking-[0.3em] text-white/45 md:mt-1">
                  {weekday(date)}
                  {date === today && <span className="ml-2 text-gold-300">今天</span>}
                </div>
                <div className="text-xs tracking-wider text-white/45 md:mt-2">
                  {[...new Set(gs.map((g) => ['第一阶段', '第二阶段', '第三阶段'][g.stage - 1]))].join('、')} · {gs.length} 场
                </div>
              </div>
              <motion.div
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.06 } } }}
                className="grid gap-3 lg:grid-cols-2"
              >
                {gs.map((g) => (
                  <motion.div
                    key={g.no}
                    variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }}
                  >
                    <MatchCard g={g} home={home} onOpen={() => setOpen(g)} />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          ))}
          {days.length === 0 && (
            <div className="rounded-md border border-dashed border-white/10 py-16 text-center text-white/40">
              这一天没有符合条件的比赛
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{open && <MatchModal g={open} home={home} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  )
}

function DayChip({
  children,
  active,
  disabled,
  onClick,
  dayKey,
}: {
  children: React.ReactNode
  active: boolean
  disabled?: boolean
  onClick: () => void
  dayKey: string
}) {
  return (
    <button
      data-day={dayKey}
      onClick={onClick}
      disabled={disabled}
      className={`relative flex min-w-[68px] shrink-0 flex-col items-center rounded-md px-3 py-2.5 transition-colors ${
        disabled ? 'opacity-25' : active ? 'text-white' : 'text-white/75 hover:bg-white/[0.04]'
      }`}
    >
      {active && (
        <motion.span
          layoutId="day-pill"
          className="absolute inset-0 rounded-md bg-gradient-to-b from-nk-500/80 to-nk-800/80 shadow-[0_8px_30px_-8px_rgb(168_85_200/0.8)] ring-1 ring-white/15"
          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
        />
      )}
      <span className="relative flex flex-col items-center">{children}</span>
    </button>
  )
}

function ArrowBtn({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir === 1 ? '后一天' : '前一天'}
      className="hidden w-10 shrink-0 place-items-center rounded-md bg-white/[0.04] text-white/60 ring-1 ring-white/[0.08] transition hover:bg-white/[0.08] hover:text-white md:grid"
    >
      {dir === 1 ? '›' : '‹'}
    </button>
  )
}

function SideRow({ s, align, mineId, big }: { s: Side; align: 'left' | 'right'; mineId?: string | null; big?: boolean }) {
  const mine = !!mineId && s.team?.id === mineId
  const lose = s.win === false
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <TeamBadge team={s.team} size={big ? 64 : 36} placeholder={s.short} glow={mine} />
      <div className="min-w-0">
        <div
          className={`truncate font-display font-bold tracking-widest ${big ? 'text-2xl' : 'text-[15px]'} ${
            lose ? 'text-white/40' : s.team ? 'text-white' : 'text-white/70'
          }`}
        >
          {s.label}
        </div>
        {!s.team && s.hint && <div className="truncate text-[11px] text-white/50">{s.hint}</div>}
        {mine && <div className="text-[10px] tracking-[0.3em] text-gold-300">主队</div>}
      </div>
    </div>
  )
}

function MatchCard({ g, home, onOpen }: { g: RGame; home: string | null; onOpen: () => void }) {
  const mine = !!home && (g.A.team?.id === home || g.B.team?.id === home)
  return (
    <motion.button
      layoutId={`game-${g.no}`}
      onClick={onOpen}
      whileHover={{ y: -2 }}
      className={`sheen group relative block w-full overflow-hidden rounded-md p-4 text-left transition-colors md:p-5 ${
        mine
          ? 'bg-gradient-to-br from-gold-400/[0.09] to-ink-850 ring-1 ring-gold-400/35'
          : g.final === 'champion'
            ? 'bg-gradient-to-br from-nk-600/20 to-ink-850 ring-1 ring-nk-400/30'
            : 'bg-ink-850/80 ring-1 ring-white/[0.07] hover:ring-white/15'
      }`}
    >
      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] tracking-widest text-white/40">
        <span className="flex items-center gap-2">
          <span className="num rounded bg-white/[0.06] px-1.5 py-0.5 font-semibold text-white/60">#{g.no}</span>
          <span>{gradeName[g.grade]} · {stageName(g)}</span>
        </span>
        <StatusChip status={g.status} />
      </div>
      {/* 宽屏：左右对阵 */}
      <div className="relative z-10 mt-4 hidden grid-cols-[1fr_auto_1fr] items-center gap-3 sm:grid">
        <SideRow s={g.A} align="left" mineId={home} />
        <div className="num px-1 text-center">
          {g.status === 'final' ? (
            <span className="text-3xl font-bold">
              <span className={g.A.win ? 'text-white' : 'text-white/50'}>{g.A.score}</span>
              <span className="mx-1.5 text-xl text-white/20">:</span>
              <span className={g.B.win ? 'text-white' : 'text-white/50'}>{g.B.score}</span>
            </span>
          ) : (
            <span className="text-sm font-semibold tracking-[0.3em] text-white/45">VS</span>
          )}
        </div>
        <SideRow s={g.B} align="right" mineId={home} />
      </div>
      {/* 手机：上下两行，比分靠右 */}
      <div className="relative z-10 mt-3 space-y-2 sm:hidden">
        {[g.A, g.B].map((s, k) => (
          <div key={k} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <SideRow s={s} align="left" mineId={home} />
            </div>
            {g.status === 'final' ? (
              <span className={`anton text-2xl ${s.win ? 'text-white' : 'text-white/50'}`}>
                {s.score}
                {s.win && <span className="ml-1.5 inline-block h-1.5 w-1.5 -translate-y-1 rounded-full bg-nk-300" />}
              </span>
            ) : (
              k === 0 && <span className="num text-sm font-semibold text-nk-300">{g.start}</span>
            )}
          </div>
        ))}
      </div>
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/[0.05] pt-3 text-[11px] tracking-wider text-white/40">
        <span className="num">
          {g.start}–{g.end} · {venueLabel(g.venue)} · 执勤 {g.teachers.join('、') || '待定'}
        </span>
        {g.advance && (
          <span className="text-nk-300/80">
            胜者 → {g.advance.group}组 {g.advance.group}
            {g.advance.seat}
          </span>
        )}
        {g.final && <span className="text-gold-300/80">{g.final === 'champion' ? '胜者冠军 · 负者亚军' : '胜者第3 · 负者第4'}</span>}
      </div>
    </motion.button>
  )
}

function MatchModal({ g, home, onClose }: { g: RGame; home: string | null; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    window.addEventListener('keydown', k)
    document.documentElement.style.overflow = 'hidden'
    lenis?.stop()
    return () => {
      window.removeEventListener('keydown', k)
      document.documentElement.style.overflow = ''
      lenis?.start()
    }
  }, [onClose])

  const rows: [string, string][] = [
    ['日期', `${fmtDate(g.date)} ${weekday(g.date)}`],
    ['时间', `${g.start} – ${g.end}`],
    ['场地', venueLabel(g.venue)],
    ['执勤教师', g.teachers.join('、') || '待定'],
    [
      '赛制',
      g.stage === 1
        ? `单败淘汰，胜者进入${gradeName[g.grade]} ${g.advance!.group}组 ${g.advance!.group}${g.advance!.seat} 位`
        : g.stage === 2
          ? `${gradeName[g.grade]} ${g.group}组单循环 第${g.round}轮，计入小组积分`
          : g.final === 'champion'
            ? '胜者冠军，负者亚军'
            : '胜者第 3 名，负者第 4 名',
    ],
  ]

  return (
    <motion.div className="fixed inset-0 z-[70] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute inset-0 bg-ink-950/70 backdrop-blur-md" onClick={onClose} />
      <motion.div
        layoutId={`game-${g.no}`}
        className="relative w-full max-w-lg overflow-hidden rounded-[28px] bg-ink-850 ring-1 ring-white/10"
        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      >
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-nk-600/30 to-transparent" />
        <div className="relative p-6 md:p-8">
          <div className="flex items-center justify-between text-xs tracking-widest text-white/50">
            <span>
              第{g.no}场 · {gradeName[g.grade]} · {stageName(g)}
            </span>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/10" aria-label="关闭">
              ✕
            </button>
          </div>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-start gap-3">
            <ModalSide s={g.A} home={home} />
            <div className="num pt-4 text-center">
              {g.status === 'final' || g.status === 'live' ? (
                <div className="text-5xl font-bold">
                  <span className={g.A.win ? '' : 'text-white/50'}>{g.A.score}</span>
                  <span className="mx-2 text-2xl text-white/20">:</span>
                  <span className={g.B.win ? '' : 'text-white/50'}>{g.B.score}</span>
                </div>
              ) : (
                <div className="text-lg font-semibold tracking-[0.35em] text-white/50">VS</div>
              )}
              <div className="mt-2">
                <StatusChip status={g.status} />
              </div>
            </div>
            <ModalSide s={g.B} home={home} />
          </div>
          <dl className="mt-8 divide-y divide-white/[0.06] rounded-md bg-ink-950/40 ring-1 ring-white/[0.06]">
            {rows.map(([k, v]) => (
              <div key={k} className="flex gap-4 px-4 py-3 text-sm">
                <dt className="w-16 shrink-0 text-white/40">{k}</dt>
                <dd className="text-white/85">{v}</dd>
              </div>
            ))}
          </dl>
          {g.status === 'upcoming' && <ModalActions g={g} onClose={onClose} />}
          <p className="mt-4 text-xs leading-relaxed text-white/45">技术统计（得分、篮板、助攻等）将在比赛数据录入后显示。</p>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ModalSide({ s, home }: { s: Side; home: string | null }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TeamBadge team={s.team} size={64} placeholder={s.short} glow={!!home && s.team?.id === home} />
      <div>
        <div className={`font-display text-lg font-bold tracking-widest ${s.win === false ? 'text-white/45' : ''}`}>{s.label}</div>
        {!s.team && s.hint && <div className="mt-0.5 text-xs text-white/40">{s.hint}</div>}
        {home && s.team?.id === home && <div className="mt-1 text-[10px] tracking-[0.3em] text-gold-300">主队</div>}
      </div>
    </div>
  )
}

function ModalActions({ g, onClose }: { g: RGame; onClose: () => void }) {
  const [hint, setHint] = useState('')
  const known = !!(g.A.team && g.B.team)
  return (
    <div className="mt-4">
      <div className="flex gap-2">
        <button
          onClick={() => {
            if (inWeChat()) return setHint('微信里不能直接加日历：点右上角「…」→「在浏览器打开」后再点一次')
            downloadIcs({
              id: String(g.no),
              title: `五虎杯 ${g.A.label} vs ${g.B.label}`,
              start: g.startMs,
              end: g.endMs,
              place: venueLabel(g.venue),
              note: `第${g.no}场 · ${gradeName[g.grade]} · ${stageName(g)}`,
            })
            setHint('已生成日历文件，打开后点「添加」，开赛前 30 分钟提醒你')
          }}
          className="flex-1 rounded-md bg-white/[0.07] py-2.5 text-sm font-bold tracking-wider ring-1 ring-white/10 hover:bg-white/[0.12]"
        >
          加入日历提醒
        </button>
        {known && (
          <button
            onClick={() => {
              onClose()
              setTimeout(() => goTo('predict'), 250)
            }}
            className="on-accent flex-1 rounded-md bg-gradient-to-r from-rose-500 to-orange-400 py-2.5 text-sm font-black tracking-wider text-white"
          >
            去押这场 →
          </button>
        )}
      </div>
      {hint && <p className="mt-2 text-xs leading-relaxed text-nk-300">{hint}</p>}
    </div>
  )
}
