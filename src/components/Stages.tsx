import { motion } from 'motion/react'
import { games, stages } from '../data/league'
import { fmtShort, toMs } from '../data/engine'
import { useLeague } from '../state'
import { CountUp } from './ui'

const ease = [0.16, 1, 0.3, 1] as const
const START = toMs('2026-11-20', '00:00')
const END = toMs('2026-12-04', '23:59')

/** 赛事进程：三个阶段的时间轴 + 关键数字 */
export default function Stages() {
  const { league } = useLeague()
  // 进度只按已录入比分的比赛计算，不按日期推算
  const finals = league.games.filter((g) => g.status === 'final')
  const done = finals.length
  const lastEnd = finals.reduce((m, g) => Math.max(m, g.endMs), 0)
  const pct = done ? Math.min(1, Math.max(0, (lastEnd - START) / (END - START))) : 0
  const firstOpen = league.games.find((g) => g.status !== 'final')
  const segs = stages.map((s) => {
    const a = (toMs(s.from, '00:00') - START) / (END - START)
    const b = (toMs(s.to, '23:59') - START) / (END - START)
    return { ...s, a, b, count: games.filter((g) => g.stage === s.id).length }
  })
  const current = done && firstOpen ? segs.find((s) => s.id === firstOpen.stage) : undefined

  return (
    <section className="relative mx-auto max-w-7xl px-5 pt-16 md:px-8 md:pt-24">
      {/* 关键数字 */}
      <div className="grid grid-cols-2 gap-px overflow-hidden bg-white/[0.08] md:grid-cols-4">
        {[
          [24, '支队伍', 'TEAMS'],
          [28, '场比赛', 'GAMES'],
          [done, '场已完赛', 'PLAYED'],
          [15, '天赛程', 'DAYS'],
        ].map(([n, label, en], i) => (
          <motion.div
            key={en as string}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="relative bg-ink-950 px-5 py-6 md:px-8 md:py-8"
          >
            <div className="num text-[10px] font-semibold tracking-[0.35em] text-nk-400/80">{en}</div>
            <div className="mt-2 flex items-baseline gap-2">
              <CountUp to={n as number} className="anton text-5xl md:text-6xl" />
              <span className="text-sm tracking-widest text-white/50">{label}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 时间轴（桌面） */}
      <div className="relative mt-14 hidden md:block">
        <div className="relative h-[3px] rounded-full bg-white/[0.08]">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: `${pct * 100}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1.8, ease }}
            className="progress-bar absolute inset-y-0 left-0 rounded-full shadow-[0_0_16px_rgb(204_139_227/0.7)]"
          />
          {segs.slice(1).map((s) => (
            <span key={s.id} className="absolute -top-1.5 h-[15px] w-px bg-white/20" style={{ left: `${s.a * 100}%` }} />
          ))}
          {pct > 0 && pct < 1 && (
            <motion.div
              initial={{ left: 0, opacity: 0 }}
              whileInView={{ left: `${pct * 100}%`, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.8, ease }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="absolute inset-0 -m-2 animate-ping rounded-full bg-gold-300/40" />
              <span className="relative block h-3 w-3 rounded-full bg-gold-300 ring-4 ring-gold-300/20" />
              <span className="absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.3em] text-gold-300">
                当前进度
              </span>
            </motion.div>
          )}
        </div>
        <div className="relative mt-10 h-28">
          {segs.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.3 + i * 0.12, ease }}
              className="absolute top-0 pr-4"
              style={{ left: `${s.a * 100}%`, width: `${(s.b - s.a) * 100}%`, minWidth: 180 }}
            >
              <div className="flex items-center gap-2">
                <span className={`num text-sm font-bold ${current?.id === s.id ? 'text-gold-300' : 'text-nk-400'}`}>0{s.id}</span>
                <span className="font-display text-lg font-bold tracking-widest">{s.title}</span>
                {current?.id === s.id && (
                  <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] tracking-widest text-gold-300">进行中</span>
                )}
                {!done && s.id === 1 && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-widest text-white/70">即将开始</span>}
              </div>
              <div className="num mt-1 text-sm tracking-wider text-white/45">
                {fmtShort(s.from)} – {fmtShort(s.to)} · {s.count} 场
              </div>
              <div className="mt-1 text-xs leading-relaxed text-white/50">{s.desc}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 时间轴（手机） */}
      <div className="mt-10 space-y-0 md:hidden">
        {segs.map((s, i) => {
          const state = league.games.filter((g) => g.stage === s.id).every((g) => g.status === 'final') ? 'done' : current?.id === s.id ? 'now' : 'next'
          return (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1, ease }}
              className="relative flex gap-4 pb-7 last:pb-0"
            >
              <div className="flex flex-col items-center">
                <span
                  className={`mt-1 h-3 w-3 shrink-0 rounded-full ${
                    state === 'now' ? 'bg-gold-300 ring-4 ring-gold-300/20' : state === 'done' ? 'bg-nk-400' : 'bg-white/15'
                  }`}
                />
                {i < segs.length - 1 && <span className={`mt-1 w-px flex-1 ${state === 'done' ? 'bg-nk-400/60' : 'bg-white/10'}`} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="num text-sm font-bold text-nk-400">0{s.id}</span>
                  <span className="font-display text-lg font-bold tracking-widest">{s.title}</span>
                  {state === 'now' && <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] tracking-widest text-gold-300">进行中</span>}
                  {!done && s.id === 1 && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-widest text-white/70">即将开始</span>}
                </div>
                <div className="num mt-0.5 text-sm text-white/45">
                  {fmtShort(s.from)} – {fmtShort(s.to)} · {s.count} 场
                </div>
                <div className="mt-0.5 text-xs text-white/50">{s.desc}</div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
