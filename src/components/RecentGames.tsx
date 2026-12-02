import { motion } from 'motion/react'
import { venueLabel, gradeName } from '../data/league'
import { fmtDate, fmtShort, stageName, weekday, type RGame, type Side } from '../data/engine'
import { useLeague } from '../state'
import { CountUp, SectionHeader, StatusChip, TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const

/** 焦点战：一场主打比赛（双方颜色斜切对撞）+ 其后几场 */
export default function RecentGames() {
  const { league, home, journey } = useLeague()
  const live = league.games.find((g) => g.status === 'live')
  const lastFinal = [...league.games].filter((g) => g.status === 'final').sort((a, b) => b.startMs - a.startMs)[0]
  const upcoming = league.games.filter((g) => g.status === 'upcoming').sort((a, b) => a.startMs - b.startMs)
  const featured = live ?? journey?.next?.game ?? lastFinal ?? upcoming[0] ?? league.games[0]
  const more = upcoming.filter((g) => g.no !== featured.no).slice(0, 3)

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader
        eyebrow={featured.status === 'final' ? 'GAME OF THE DAY' : 'NEXT UP'}
        title="焦点战"
        action={
          <a href="#schedule" className="hidden text-sm font-bold tracking-wider text-nk-300 hover:text-white sm:block">
            全部赛程 →
          </a>
        }
      />
      <Clash g={featured} home={home} />

      {more.length > 0 && (
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {more.map((g, i) => (
            <motion.a
              href="#schedule"
              key={g.no}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.08, ease }}
              className="fx-card sheen group flex items-center gap-4 bg-ink-850 p-4 ring-1 ring-white/[0.07] transition hover:ring-white/20"
            >
              <div className="w-14 shrink-0 text-center">
                <div className="anton text-2xl leading-none">{fmtShort(g.date)}</div>
                <div className="mt-1 text-[11px] tracking-widest text-white/45">{weekday(g.date)}</div>
              </div>
              <div className="min-w-0 flex-1 border-l border-white/10 pl-4">
                <div className="text-[11px] tracking-widest text-white/45">
                  #{g.no} · {gradeName[g.grade]} · {stageName(g)}
                </div>
                <div className="mt-1 truncate font-display text-[15px] font-black tracking-wide">
                  {name(g.A)} <span className="anton font-normal text-white/40">VS</span> {name(g.B)}
                </div>
              </div>
              <div className="anton text-xl text-nk-300">{g.start}</div>
            </motion.a>
          ))}
        </div>
      )}
    </section>
  )
}

const name = (s: Side) => (s.team ? s.label : s.short || s.label)

function Clash({ g, home }: { g: RGame; home: string | null }) {
  const done = g.status === 'final'
  const ha = g.A.team?.hue ?? 285
  const hb = g.B.team?.hue ?? 220
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-100px' }}
      className="scope-dark relative min-h-[380px] overflow-hidden md:h-[360px] md:min-h-0"
    >
      <motion.div
        variants={{ hidden: { x: '-30%', opacity: 0 }, show: { x: 0, opacity: 1, transition: { duration: 0.9, ease } } }}
        className="absolute inset-0 [clip-path:polygon(0_0,58%_0,42%_100%,0_100%)]"
        style={{ background: `linear-gradient(120deg, hsl(${ha} 55% 38%), hsl(${ha} 60% 14%))` }}
      />
      <motion.div
        variants={{ hidden: { x: '30%', opacity: 0 }, show: { x: 0, opacity: 1, transition: { duration: 0.9, ease } } }}
        className="absolute inset-0 [clip-path:polygon(58%_0,100%_0,100%_100%,42%_100%)]"
        style={{ background: `linear-gradient(300deg, hsl(${hb} 55% 32%), hsl(${hb} 60% 12%))` }}
      />
      <div className="halftone absolute inset-0 opacity-70" />
      {/* 斜切处的闪光线 */}
      <motion.div
        variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { delay: 0.7, duration: 0.4 } } }}
        className="absolute inset-0 [clip-path:polygon(57.6%_0,58.4%_0,42.4%_100%,41.6%_100%)] bg-gold-200"
      />

      <div className="relative grid h-full grid-cols-1 items-center gap-6 px-6 py-8 md:grid-cols-3 md:px-12 md:py-0">
        <ClashSide s={g.A} align="left" home={home} done={done} />
        <motion.div
          variants={{ hidden: { scale: 1.6, opacity: 0 }, show: { scale: 1, opacity: 1, transition: { delay: 0.55, duration: 0.6, ease } } }}
          className="text-center"
        >
          {done ? (
            <div className="anton text-[96px] leading-none md:text-[150px]">
              <CountUp to={g.A.score!} className={g.A.win ? '' : 'text-white/45'} />
              <span className="mx-2 text-white/45">:</span>
              <CountUp to={g.B.score!} className={g.B.win ? '' : 'text-white/45'} />
            </div>
          ) : (
            <div>
              <div className="anton text-[96px] leading-none text-white/90 md:text-[140px]">VS</div>
              <div className="anton mt-2 text-3xl text-gold-200">{g.start}</div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs tracking-[0.25em] text-white/75">
            第 {g.no} 场 · {fmtDate(g.date)} {weekday(g.date)} · {venueLabel(g.venue)}
            <StatusChip status={g.status} />
          </div>
        </motion.div>
        <ClashSide s={g.B} align="right" home={home} done={done} />
      </div>
    </motion.div>
  )
}

function ClashSide({ s, align, home, done }: { s: Side; align: 'left' | 'right'; home: string | null; done: boolean }) {
  const me = !!home && s.team?.id === home
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, x: align === 'left' ? -30 : 30 },
        show: { opacity: 1, x: 0, transition: { delay: 0.35, duration: 0.7, ease } },
      }}
      className={align === 'right' ? 'md:text-right' : ''}
    >
      <div className={`flex items-center gap-3 ${align === 'right' ? 'md:flex-row-reverse' : ''}`}>
        <TeamBadge team={s.team} size={44} placeholder={s.short} glow={me} />
        <div className="text-xs tracking-[0.35em] text-white/70">{s.team ? `${s.team.grade === 'g1' ? '高一' : '高二'}年级` : s.hint}</div>
      </div>
      <div className={`mt-3 font-display text-5xl font-black leading-tight md:text-6xl ${done && !s.win ? 'text-white/55' : ''}`}>
        {s.team ? s.label : s.short || s.label}
      </div>
      {me && <div className="cut mt-3 inline-block bg-gold-300 px-3 py-1 text-xs font-black tracking-[0.25em] text-ink-950">我的主队</div>}
      {done && s.win && !me && <div className="cut mt-3 inline-block bg-white px-3 py-1 text-xs font-black tracking-[0.25em] text-ink-950">胜</div>}
    </motion.div>
  )
}
