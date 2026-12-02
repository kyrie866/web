import { AnimatePresence, motion } from 'motion/react'
import { useState, useId } from 'react'
import { leaders, teamById, type LeaderCategory } from '../data/league'
import { CountUp, SectionHeader, TeamBadge, TiltCard, asset, fadeUp } from './ui'

type Mode = 'avg' | 'total'

export default function Leaders() {
  const [mode, setMode] = useState<Mode>('avg')
  const hasData = leaders.some((c) => [...c.avg, ...c.total].some((l) => l.value !== undefined))
  return (
    <section id="leaders" className="relative py-20 md:py-28">
      {/* 背景光 */}
      <div aria-hidden className="absolute inset-x-0 top-1/3 -z-10 h-[500px] bg-[radial-gradient(ellipse_at_center,rgb(127_37_114/0.25),transparent_65%)]" />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeader
          eyebrow="STAT LEADERS"
          title="数据王"
          action={hasData ? <ModeSwitch mode={mode} setMode={setMode} /> : <span className="text-sm tracking-wider text-white/50">首轮结束后更新</span>}
        />
      </div>

      <motion.div
        variants={{ show: { transition: { staggerChildren: 0.08 } } }}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="no-scrollbar mx-auto flex max-w-7xl snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:grid md:grid-cols-5 md:overflow-visible md:px-8"
      >
        {leaders.map((cat) => (
          <motion.div key={cat.key} variants={fadeUp} className="w-[72vw] shrink-0 snap-center sm:w-[42vw] md:w-auto">
            <LeaderCard cat={cat} mode={mode} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}

function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <div className="relative flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
      {(
        [
          ['avg', '场均'],
          ['total', '总计'],
        ] as const
      ).map(([k, label]) => (
        <button
          key={k}
          onClick={() => setMode(k)}
          className={`relative rounded-full px-4 py-1.5 text-sm tracking-widest transition-colors md:px-5 ${
            mode === k ? 'text-white' : 'text-white/50 hover:text-white/80'
          }`}
        >
          {mode === k && (
            <motion.span
              layoutId="mode-pill"
              className="absolute inset-0 -z-0 rounded-full bg-gradient-to-b from-nk-500 to-nk-700 shadow-[0_4px_20px_-4px_rgb(168_85_200/0.7)]"
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  )
}

function LeaderCard({ cat, mode }: { cat: LeaderCategory; mode: Mode }) {
  const list = cat[mode]
  const top = list[0]
  const t = top?.team ? teamById(top.team) : undefined
  const decimals = mode === 'avg' ? 1 : 0
  const hue = t?.hue ?? 285

  return (
    <TiltCard className="h-full" max={6}>
      <div className="sheen relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-ink-800 via-ink-850 to-ink-900 ring-1 ring-white/[0.08]">
        <div className="relative z-10 flex items-start justify-between p-5 pb-3">
          <div>
            <div className="font-display text-xl font-black tracking-[0.3em]">{cat.label}</div>
            <div className="anton text-xs tracking-[0.3em] text-white/50">{cat.en}</div>
          </div>
          <span className="anton grid h-7 w-7 place-items-center bg-gold-300 text-sm text-ink-950">1</span>
        </div>

        {/* 球员照片 / 球衣插画 */}
        <div className="relative mx-5 aspect-[4/5] overflow-hidden [clip-path:polygon(0_0,100%_0,100%_90%,0_100%)]">
          <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, hsl(${hue} 55% 38%), hsl(${hue} 50% 12%))` }} />
          <div className="halftone absolute inset-0 opacity-60" />
          <AnimatePresence mode="wait">
            <motion.div
              key={(top?.name ?? 'empty') + mode}
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              {top?.photo ? (
                <img
                  src={asset(top.photo)}
                  alt={top.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-[50%_60%] transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className={`grid h-full place-items-center ${top ? '' : 'opacity-40 grayscale'}`}>
                  <div className="w-[70%] rotate-6 transition-transform duration-700 group-hover:rotate-2">
                    <Jersey hue={hue} number={top?.number !== undefined ? String(top.number) : '?'} />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          {/* 底部渐隐 + 号码 */}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-900/90 to-transparent" />
          {top?.number !== undefined && top.photo && (
            <div className="anton absolute bottom-[12%] right-3 text-4xl text-white/90">#{top.number}</div>
          )}
        </div>

        <div className="relative z-10 px-5 pb-5 pt-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={(top?.name ?? 'empty') + mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              <div className={`font-display text-2xl font-black tracking-[0.15em] ${top ? '' : 'text-white/40'}`}>
                {top ? top.name : '虚位以待'}
              </div>
              <div className="mt-1.5 flex min-h-5 items-center gap-2 text-sm text-white/60">
                {t ? (
                  <>
                    <TeamBadge team={t} size={20} />
                    {t.name}
                    {top?.number !== undefined && <span className="num">· #{top.number}</span>}
                  </>
                ) : (
                  <span className="text-white/45">{top ? '' : '首轮比赛结束后揭晓'}</span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="mt-3 flex items-baseline gap-1.5">
            {top?.value !== undefined ? (
              <CountUp key={mode + cat.key} to={top.value} decimals={decimals} className="anton text-5xl leading-none" />
            ) : (
              <span className="anton text-5xl leading-none text-white/20">--</span>
            )}
            <span className="text-xs tracking-widest text-white/50">{mode === 'avg' ? '场均' : '总计'}</span>
          </div>
        </div>

        <div className="relative z-10 mt-auto border-t border-white/[0.06] bg-ink-950/40">
          {[1, 2].map((k) => {
            const p = list[k]
            const pt = p?.team ? teamById(p.team) : undefined
            return (
              <div key={k} className="flex items-center gap-3 border-b border-white/[0.04] px-5 py-3 last:border-b-0">
                <span className="anton w-3 text-sm text-white/45">{k + 1}</span>
                {p?.photo ? (
                  <img src={asset(p.photo)} alt="" className="h-[26px] w-[26px] rounded-[30%] object-cover" />
                ) : (
                  <TeamBadge team={pt} size={26} placeholder="?" />
                )}
                <div className="min-w-0 flex-1">
                  <div className={`truncate text-sm ${p ? 'text-white/85' : 'text-white/45'}`}>{p ? p.name : '待更新'}</div>
                  <div className="text-[11px] text-white/50">{pt?.name ?? '—'}</div>
                </div>
                <span className="anton text-lg text-white/80">{p?.value !== undefined ? p.value.toFixed(decimals) : '--'}</span>
              </div>
            )
          })}
        </div>
      </div>
    </TiltCard>
  )
}

/** 球衣插画（原创几何图形），按球队色相着色 */
function Jersey({ hue, number }: { hue: number; number: string }) {
  const id = 'j' + useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 240" className="w-full opacity-80">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={`hsl(${hue} 65% 52%)`} stopOpacity="0.55" />
          <stop offset="100%" stopColor={`hsl(${hue} 60% 25%)`} stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={id + 'n'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="100%" stopColor={`hsl(${hue} 90% 85%)`} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <path
        d="M58 8 Q100 64 142 8 L170 15 C170 48 177 70 192 82 L192 232 Q100 240 8 232 L8 82 C23 70 30 48 30 15 Z"
        fill={`url(#${id})`}
        stroke={`hsl(${hue} 85% 75% / 0.55)`}
        strokeWidth="1.5"
      />
      {/* 领口与袖口包边 */}
      <path d="M64 12 Q100 56 136 12" fill="none" stroke={`hsl(${hue} 90% 80% / 0.5)`} strokeWidth="5" strokeLinecap="round" />
      <path d="M166 20 C166 50 173 70 186 80" fill="none" stroke={`hsl(${hue} 90% 80% / 0.4)`} strokeWidth="4" strokeLinecap="round" />
      <path d="M34 20 C34 50 27 70 14 80" fill="none" stroke={`hsl(${hue} 90% 80% / 0.4)`} strokeWidth="4" strokeLinecap="round" />
      <text x="100" y="98" textAnchor="middle" fontSize="13" letterSpacing="5" fill="#fff" fillOpacity="0.55" fontFamily="Barlow Condensed" fontWeight="600">
        WUHU
      </text>
      <text x="100" y="176" textAnchor="middle" fontSize="84" fill={`url(#${id}n)`} fontFamily="Barlow Condensed" fontWeight="700">
        {number}
      </text>
    </svg>
  )
}
