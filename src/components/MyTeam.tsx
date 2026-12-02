import { motion } from 'motion/react'
import { venueLabel, gradeName, teamColor } from '../data/league'
import { fmtShort, stageName, weekday, type JourneyStep } from '../data/engine'
import { useLeague } from '../state'
import { SectionHeader, StatusChip, TeamBadge } from './ui'
import { CheerButton } from './CheerZone'
import { useCheers } from '../lib/cheers'

const ease = [0.16, 1, 0.3, 1] as const

/** 我的主队：战绩 + 个人赛程（征程时间线） */
export default function MyTeam() {
  const { journey: j, setPicking } = useLeague()
  const { counts } = useCheers()
  if (!j) return null
  const t = j.team
  const c = teamColor(t)
  const cheer = j.finish
    ? j.finish === '冠军'
      ? '王者之师，实至名归！'
      : j.finish === '亚军'
        ? '差之毫厘，虽败犹荣！'
        : '拼到最后一刻，值得骄傲！'
    : j.eliminated
      ? '虽败犹荣，明年再战！'
      : j.steps[0].game.status !== 'final'
        ? '首战即决战，全力以赴！'
        : '下一战，全力以赴！'
  const status = j.finish ?? j.eliminated ?? (j.seat && !j.steps[0].conditional && j.steps[0].game.status === 'final' ? '晋级小组赛' : j.steps[0].game.status === 'final' ? '征程进行中' : '等待首战')

  return (
    <section id="my" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader
        eyebrow="MY TEAM"
        title="我的主队"
        action={
          <button onClick={() => setPicking(true)} className="text-sm tracking-wider text-nk-300 hover:text-white">
            切换主队 →
          </button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.8, ease }}
        className="relative overflow-hidden border border-white/[0.08] p-6 md:p-10"
        style={{ background: `linear-gradient(135deg, hsl(${t.hue} 55% 30% / 0.35), var(--color-ink-900) 55%)` }}
      >
        {/* 超大班号 */}
        <div
          aria-hidden
          className="anton pointer-events-none absolute -right-4 -top-10 text-[220px] leading-none text-transparent select-none md:-top-16 md:text-[340px]"
          style={{ WebkitTextStroke: `1.5px hsl(${t.hue} 80% 70% / 0.18)` }}
        >
          {String(t.cls).padStart(2, '0')}
        </div>
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full blur-3xl" style={{ background: `hsl(${t.hue} 80% 55% / 0.2)` }} />

        <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-5">
            <TeamBadge team={t} size={80} glow />
            <div>
              <div className="text-xs tracking-[0.4em]" style={{ color: c }}>
                {gradeName[t.grade]}年级 · {j.eliminated ? '已淘汰' : j.steps[0].game.status === 'final' && j.seat ? `已晋级 ${j.seat.group}组 ${j.seat.group}${j.seat.seat} 位` : `第一阶段 · 胜者进入 ${j.seat?.group}组`}
              </div>
              <div className="mt-1 font-display text-4xl font-black tracking-[0.15em] md:text-5xl">{t.name}</div>
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-xs tracking-widest text-white/70 ring-1 ring-white/10">
                <span className={`h-1.5 w-1.5 rounded-full ${j.eliminated ? 'bg-white/40' : 'pulse-dot bg-gold-300'}`} />
                {status}
              </div>
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4, duration: 0.7, ease }}
                className="mt-3 font-display text-xl font-black tracking-[0.2em] text-gold-200 md:text-2xl"
              >
                {cheer}
              </motion.div>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <CheerButton team={t} size="sm" />
                <a href="#cheer" className="-mt-7 text-xs tracking-widest text-white/55 hover:text-white">
                  已获 <span className="num text-base font-bold" style={{ color: c }}>{(counts[t.id] || 0).toLocaleString()}</span> 次加油 · 看人气榜 →
                </a>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md bg-white/[0.07] text-center">
            {[
              [j.record.w, '胜'],
              [j.record.l, '负'],
              [j.groupRank ? `#${j.groupRank}` : '—', '小组排名'],
            ].map(([v, l]) => (
              <div key={l as string} className="bg-ink-900 px-5 py-3 md:px-7">
                <div className="anton text-4xl">{v}</div>
                <div className="mt-0.5 text-[11px] tracking-widest text-white/40">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 征程 */}
        <div className="relative mt-10">
          <div className="mb-4 flex items-center gap-3 text-xs tracking-[0.35em] text-white/45">
            主队赛程
            <span className="h-px flex-1 bg-white/10" />
            <span className="num tracking-wider">{j.steps.length} 场</span>
          </div>
          <motion.ol
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-60px' }}
            variants={{ show: { transition: { staggerChildren: 0.1 } } }}
            className="relative grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
          >
            {j.steps.map((s, i) => (
              <Step key={s.game.no} s={s} i={i} last={i === j.steps.length - 1} next={j.next?.game.no === s.game.no} />
            ))}
          </motion.ol>
          {j.eliminated && (
            <p className="mt-4 text-sm text-white/40">主队已结束本届比赛，可以继续在下方关注其他比赛。</p>
          )}
        </div>
      </motion.div>
    </section>
  )
}

function Step({ s, i, next }: { s: JourneyStep; i: number; last: boolean; next: boolean }) {
  const g = s.game
  const me = g[s.side]
  const opp = g[s.side === 'A' ? 'B' : 'A']
  const done = g.status === 'final'
  return (
    <motion.li
      variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}
      className={`relative flex flex-col rounded-md p-4 ${
        s.conditional
          ? 'border border-dashed border-white/15 bg-transparent'
          : next
            ? 'border border-gold-400/40 bg-ink-850/80 shadow-[0_0_40px_-12px_rgb(231_197_138/0.5)]'
            : 'border border-white/[0.08] bg-ink-850/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="num text-xs font-semibold tracking-widest text-white/50">
          STEP {String(i + 1).padStart(2, '0')}
        </span>
        {done ? (
          <span
            className={`num rounded-md px-2 py-0.5 text-xs font-bold tracking-widest ${
              me.win ? 'bg-nk-500/25 text-nk-200' : 'bg-white/[0.06] text-white/45'
            }`}
          >
            {me.win ? 'W 胜' : 'L 负'}
          </span>
        ) : next ? (
          <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] tracking-widest text-gold-300">下一场</span>
        ) : (
          <StatusChip status={g.status} />
        )}
      </div>
      <div className="mt-3 text-sm tracking-wider text-white/75">{stageName(g)}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="anton text-3xl">{fmtShort(g.date)}</span>
        <span className="num text-xs text-white/45">
          {weekday(g.date)} {g.start}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-2.5 border-t border-white/[0.06] pt-3">
        <span className="text-xs text-white/50">对阵</span>
        <TeamBadge team={opp.team} size={26} placeholder={opp.short} />
        <span className="min-w-0 flex-1 truncate font-display text-sm font-bold tracking-wider">
          {opp.team ? opp.label : <span className="font-sans font-normal text-white/50">{opp.hint}</span>}
        </span>
        {done && (
          <span className="num text-lg font-bold">
            <span className={me.win ? 'text-nk-300' : 'text-white/60'}>{me.score}</span>
            <span className="mx-1 text-white/25">:</span>
            <span className="text-white/60">{opp.score}</span>
          </span>
        )}
      </div>
      <div className="mt-2 text-[11px] tracking-wider text-white/45">
        第{g.no}场 · {venueLabel(g.venue)}
        {s.conditional && <span className="ml-2 text-gold-300/80">{s.conditional}</span>}
      </div>
    </motion.li>
  )
}
