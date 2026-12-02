import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { venueLabel, season } from '../data/league'
import { fmtDate, stageName, weekday, type RGame, type Side } from '../data/engine'
import { useLeague } from '../state'
import { FlipNumber, asset, useCountdown } from './ui'
import LogoMark from './LogoMark'

const ease = [0.16, 1, 0.3, 1] as const

/** 首屏轮播的激励口号 */
const SLOGANS = ['为班级而战', '每一分都算数', '永不言弃', '冠军只有一个', '允公允能 · 日新月异']

export default function Hero() {
  // 鼠标视差
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 20 })
  const sy = useSpring(my, { stiffness: 60, damping: 20 })
  const logoX = useTransform(sx, (v) => v * 18)
  const logoY = useTransform(sy, (v) => v * 18)
  const glowX = useTransform(sx, (v) => v * -40)
  const glowY = useTransform(sy, (v) => v * -40)
  // 滚动视差：背景大字慢速上移
  const { scrollY } = useScroll()
  const bigY = useTransform(scrollY, [0, 800], [0, -160])
  const bigX = useTransform(scrollY, [0, 800], [0, -120])

  return (
    <section
      id="top"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        mx.set(e.clientX / window.innerWidth - 0.5)
        my.set(e.clientY / window.innerHeight - 0.5)
      }}
      className="relative isolate min-h-[100svh] overflow-hidden"
    >
      <HeroBackground glowX={glowX} glowY={glowY} />

      {/* 背景超大描边英文 */}
      <motion.div
        aria-hidden
        style={{ y: bigY, x: bigX }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: 0.3 }}
        className="anton stroke-text pointer-events-none absolute -left-4 top-[16%] -z-10 whitespace-nowrap text-[34vw] leading-[0.85] select-none lg:text-[25vw]"
      >
        WUHU 26
      </motion.div>

      {/* 右侧竖排小字（海报细节） */}
      <div
        aria-hidden
        className="anton pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 text-xs tracking-[0.5em] text-white/45 [writing-mode:vertical-rl] md:block"
      >
        NANKAI HIGH SCHOOL · EST. 1904 · TIANJIN
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pb-[300px] pt-28 md:px-8 md:pb-[250px] md:pt-36 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="relative">
          {/* 手机：校徽作为水印 */}
          <div aria-hidden className="pointer-events-none absolute -right-[20vw] -top-[14vw] w-[74vw] max-w-[520px] opacity-[0.14] lg:hidden">
            <LogoMark animate delay={0.3} draw={1.6} />
          </div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease }}
            className="cut inline-block bg-gold-300 px-4 py-2 text-xs font-black tracking-[0.3em] text-ink-950 md:text-sm"
          >
            {season.edition} · {season.division}
          </motion.div>

          <h1 className="relative mt-5 font-display text-[23vw] font-black leading-[0.92] tracking-[-0.02em] sm:text-[9rem] lg:text-[13rem]">
            {season.name.split('').map((ch, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={{ y: '110%', rotate: 8 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ duration: 1, delay: 0.45 + i * 0.12, ease }}
                >
                  {ch}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.95, ease }}
            className="mt-4 text-sm font-medium tracking-[0.2em] text-white/75 sm:text-base md:text-xl md:tracking-[0.35em]"
          >
            24 支队伍 · 28 场比赛 · 一个冠军
          </motion.p>

          <RotatingSlogan />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.3, ease }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <a
              href="#schedule"
              className="fx-magnet cut group relative inline-flex min-h-12 items-center gap-2 overflow-hidden bg-white px-8 text-[15px] font-black tracking-[0.15em] text-ink-950"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-nk-300/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              查看赛程 <span className="transition-transform group-hover:translate-x-1">→</span>
            </a>
            <a
              href="#cheer"
              className="fx-magnet cut inline-flex min-h-12 items-center gap-2 bg-white/[0.08] px-7 text-[15px] font-black tracking-[0.15em] text-white ring-1 ring-inset ring-white/25 hover:bg-white/[0.14]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"><path d="M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14" /></svg>
              为班级打 CALL
            </a>
          </motion.div>
        </div>

        {/* 桌面：光拱 + 校徽铭刻动画 */}
        <div className="hidden justify-center lg:flex">
          <motion.div style={{ x: logoX, y: logoY }} className="relative aspect-square w-full max-w-[400px]">
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.6, delay: 0.2, ease }}
              className="absolute -inset-[18%] rounded-full bg-[radial-gradient(circle,rgb(168_85_200/0.45)_0%,rgb(127_37_114/0.18)_40%,transparent_68%)] blur-2xl"
            />
            <motion.svg
              viewBox="0 0 200 200"
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              transition={{ duration: 2, delay: 0.3, ease }}
              className="absolute -inset-[9%] h-[118%] w-[118%]"
            >
              <g className="spin-slow" style={{ transformOrigin: '100px 100px' }}>
                {Array.from({ length: 72 }).map((_, i) => (
                  <line
                    key={i}
                    x1="100"
                    y1="2"
                    x2="100"
                    y2={i % 6 === 0 ? 8 : 5}
                    stroke={i % 6 === 0 ? 'rgb(243 221 174 / 0.8)' : 'rgb(255 255 255 / 0.18)'}
                    strokeWidth={i % 6 === 0 ? 0.8 : 0.5}
                    transform={`rotate(${i * 5} 100 100)`}
                  />
                ))}
              </g>
            </motion.svg>
            <svg viewBox="0 0 200 200" className="absolute -inset-[3%] h-[106%] w-[106%] -rotate-90">
              <defs>
                <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f3ddae" />
                  <stop offset="50%" stopColor="#cc8be3" />
                  <stop offset="100%" stopColor="#7f2572" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              <motion.circle
                cx="100"
                cy="100"
                r="98"
                fill="none"
                stroke="url(#ring)"
                strokeWidth="0.8"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.2, delay: 0.4, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
            <LogoMark animate delay={0.5} draw={1.7} className="relative h-full w-full p-[8%] drop-shadow-[0_0_30px_rgb(204_139_227/0.45)]" />
          </motion.div>
        </div>
      </div>

      <NextBand />
    </section>
  )
}

/** 轮播口号：逐字模糊浮现 */
function RotatingSlogan() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % SLOGANS.length), 2800)
    return () => clearInterval(t)
  }, [])
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.1 }}
      className="mt-6 flex h-10 items-center gap-4 md:h-12"
    >
      <span className="h-[3px] w-10 bg-gold-300 md:w-14" />
      <AnimatePresence mode="wait">
        <motion.span key={i} className="flex font-display text-2xl font-black tracking-[0.18em] text-gold-200 md:text-3xl">
          {SLOGANS[i].split('').map((c, k) => (
            <motion.span
              key={k}
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.25, delay: k * 0.02 } }}
              transition={{ duration: 0.5, delay: k * 0.05, ease }}
              className="inline-block whitespace-pre"
            >
              {c}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  )
}

function HeroBackground({ glowX, glowY }: { glowX: any; glowY: any }) {
  const photo = season.heroPhoto
  return (
    <div aria-hidden className="absolute inset-0 -z-20">
      {photo ? (
        <>
          {/* 照片做紫黑双色调处理 */}
          <img src={asset(photo)} alt="" className="absolute inset-0 h-full w-full object-cover grayscale contrast-125" />
          <div className="absolute inset-0 bg-nk-700 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        </>
      ) : (
        <>
          <div className="hero-sky absolute inset-0 bg-[radial-gradient(ellipse_at_72%_35%,#8e36ae_0%,#4a1450_32%,#160a1f_68%,#0b0612_100%)]" />
          {/* 光拱 */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 2, delay: 0.2, ease }}
            className="absolute right-[4%] top-[10%] hidden h-[70%] w-[34%] rounded-t-full bg-gradient-to-b from-nk-200/25 to-transparent lg:block"
          />
        </>
      )}
      <motion.div style={{ x: glowX, y: glowY }} className="absolute -top-40 right-[-10%] h-[720px] w-[720px] rounded-full bg-nk-500/20 blur-[140px]" />
      <div className="halftone absolute inset-0 [mask-image:linear-gradient(115deg,transparent_25%,black_70%)]" />
      {/* 球场线条 */}
      <svg viewBox="0 0 940 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full text-white opacity-[0.07]">
        {[
          'M20 20 H920 V480 H20 Z',
          'M470 20 V480',
          'M470 190 a60 60 0 1 1 0 120 a60 60 0 1 1 0 -120',
          'M20 50 H160 A230 230 0 0 1 160 450 H20',
          'M920 50 H780 A230 230 0 0 0 780 450 H920',
        ].map((d, i) => (
          <motion.path
            key={i}
            d={d}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.4, delay: 0.2 + i * 0.12, ease: [0.65, 0, 0.35, 1] }}
          />
        ))}
      </svg>
    </div>
  )
}

/* ---------------- 底部斜切色带：下一场 + 倒计时 ---------------- */

function NextBand() {
  const { journey, league, setPicking } = useLeague()
  const step = journey?.next
  const g: RGame | undefined = journey ? step?.game : league.games.find((x) => x.status === 'upcoming' || x.status === 'live')
  const mine = journey && step ? step.game[step.side] : undefined
  const opp = journey && step ? step.game[step.side === 'A' ? 'B' : 'A'] : undefined

  const label = (s?: Side, fallback?: string) => (s?.team ? s.label : (s?.hint ?? fallback ?? ''))

  return (
    <div className="scope-dark absolute inset-x-0 bottom-0">
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ duration: 1, delay: 1.5, ease }}
        className="relative"
      >
        <div className="absolute inset-0 bg-nk-600 [clip-path:polygon(0_22%,100%_0,100%_100%,0_100%)]" />
        <div className="halftone absolute inset-0 opacity-40 [clip-path:polygon(0_22%,100%_0,100%_100%,0_100%)] [mask-image:linear-gradient(90deg,transparent_40%,black)]" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-5 pb-6 pt-14 md:flex-row md:items-end md:justify-between md:px-8 md:pb-8 md:pt-16">
          {journey && !g ? (
            <div>
              <div className="text-xs font-black tracking-[0.35em] text-gold-300">我的主队 · {journey.team.name}</div>
              <div className="mt-2 font-display text-2xl font-black tracking-wide md:text-4xl">
                {journey.finish ? `最终名次：${journey.finish}` : '虽败犹荣，明年再战！'}
              </div>
            </div>
          ) : g ? (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-black tracking-[0.3em] text-gold-300 md:text-xs">
                  {journey ? `${journey.team.name} · ` : ''}下一场 · 第 {g.no} 场 · {stageName(g)}
                  {step?.conditional && <span className="ml-2 text-white/70">（{step.conditional}）</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 font-display text-2xl font-black tracking-wide md:text-4xl">
                  <span>{journey ? journey.team.name : label(g.A)}</span>
                  <span className="anton text-xl font-normal text-white/50 md:text-3xl">VS</span>
                  <span className={opp && !opp.team ? 'text-white/70' : ''}>{journey ? label(opp) : label(g.B)}</span>
                </div>
                <div className="mt-1 text-xs tracking-wider text-white/75 md:hidden">
                  {fmtDate(g.date)} {weekday(g.date)} {g.start} · {venueLabel(g.venue)}
                </div>
              </div>
              <Countdown g={g} mineLabel={mine?.label} />
            </>
          ) : (
            <div className="font-display text-2xl font-black md:text-4xl">本届五虎杯已圆满落幕</div>
          )}
          {!journey && (
            <button onClick={() => setPicking(true)} className="cut absolute right-5 top-6 bg-white/15 px-4 py-1.5 text-xs font-black tracking-widest md:static md:hidden">
              选择主队
            </button>
          )}
        </div>
      </motion.div>
    </div>
  )
}

function Countdown({ g }: { g: RGame; mineLabel?: string }) {
  const c = useCountdown(g.startMs)
  // 赛程表上的时间已过但还没有比分：不显示归零的倒计时
  if (c.done && g.status !== 'live') {
    return (
      <div className="text-left md:text-right">
        <div className="anton text-4xl leading-none md:text-5xl">{g.start}</div>
        <div className="mt-1 text-xs tracking-wider text-white/80">
          {fmtDate(g.date)} {weekday(g.date)} · {venueLabel(g.venue)} · 以组委会通知为准
        </div>
      </div>
    )
  }
  if (g.status === 'live') {
    return (
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-2 font-display text-lg font-black tracking-widest">
          <span className="pulse-dot h-3 w-3 rounded-full bg-rose-400" /> LIVE
        </span>
        {g.A.score != null && g.B.score != null && (
          <span className="anton text-5xl leading-none md:text-6xl">
            {g.A.score} <span className="text-white/50">:</span> {g.B.score}
          </span>
        )}
      </div>
    )
  }
  const cells: [string, number][] = [
    ['天', c.d],
    ['时', c.h],
    ['分', c.m],
    ['秒', c.s],
  ]
  return (
    <div className="flex items-end gap-2 md:gap-3">
      {cells.map(([l, v], i) => (
        <div key={l} className="flex items-end gap-2 md:gap-3">
          <div className="text-center">
            <FlipNumber value={String(v).padStart(2, '0')} className="anton h-12 text-5xl leading-[3rem] md:h-16 md:text-[64px] md:leading-[4rem]" />
            <div className="text-[11px] tracking-[0.3em] text-white/70">{l}</div>
          </div>
          {i < 3 && <span className="anton pb-5 text-3xl text-white/50 md:text-4xl">:</span>}
        </div>
      ))}
      <div className="ml-3 hidden pb-1 text-right text-sm leading-relaxed tracking-wider text-white/85 md:block">
        {fmtDate(g.date)} {weekday(g.date)} {g.start}
        <br />
        {venueLabel(g.venue)}
      </div>
    </div>
  )
}
