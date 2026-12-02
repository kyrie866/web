import { AnimatePresence, animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { gradeName, teamColor, type Team } from '../data/league'
import { clockOffset } from '../state'

/** public 目录下资源的路径（兼容 GitHub Pages 子路径） */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`

/** 班级队徽：圆角方块 + 班号；未确定的对阵方显示虚线占位 */
export function TeamBadge({
  team,
  size = 36,
  placeholder,
  glow,
}: {
  team?: Team
  size?: number
  placeholder?: string
  glow?: boolean
}) {
  if (!team) {
    return (
      <span
        className="num inline-grid shrink-0 place-items-center rounded-[30%] border border-dashed border-white/20 font-semibold text-white/40"
        style={{ width: size, height: size, fontSize: size * 0.36 }}
        aria-hidden
      >
        {placeholder ?? '?'}
      </span>
    )
  }
  const c = teamColor(team)
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-[30%]"
      style={{
        width: size,
        height: size,
        color: c,
        background: `linear-gradient(150deg, hsl(${team.hue} 70% 55% / 0.28), hsl(${team.hue} 70% 35% / 0.12))`,
        boxShadow: `inset 0 0 0 1px hsl(${team.hue} 80% 70% / 0.4)${glow ? `, 0 0 24px -4px ${c}` : ''}`,
      }}
      aria-hidden
    >
      <span className="num font-bold leading-none" style={{ fontSize: size * (team.cls >= 10 ? 0.42 : 0.5) }}>
        {team.cls}
      </span>
      {size >= 44 && (
        <span className="absolute bottom-[9%] text-[9px] leading-none tracking-widest opacity-70">
          {gradeName[team.grade]}
        </span>
      )}
    </span>
  )
}

/** 每个板块自己的识别色和图标（按英文小标匹配） */
const SECTION_THEME: Record<string, { c1: string; c2: string; icon: string; no: string }> = {
  'MY TEAM': { c1: '#a855c8', c2: '#e2b8f0', no: '', icon: 'M8 3 4 5v4l2 1v11h12V10l2-1V5l-4-2c0 1.7-1.8 3-4 3S8 4.7 8 3z' },
  'NEXT UP': { c1: '#f43f5e', c2: '#fb923c', no: '', icon: 'M13 2 4 14h6l-1 8 9-12h-6l1-8z' },
  'GAME OF THE DAY': { c1: '#f43f5e', c2: '#fb923c', no: '', icon: 'M13 2 4 14h6l-1 8 9-12h-6l1-8z' },
  'SCHEDULE & RESULTS': { c1: '#6366f1', c2: '#a5b4fc', no: '', icon: 'M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 8h3v3H8z' },
  'ROAD TO THE TITLE': { c1: '#c9973f', c2: '#e7c58a', no: '', icon: 'M3 5h5v4H3zM3 15h5v4H3zM8 7h3v10H8M11 12h4M15 10h6v4h-6z' },
  'STAT LEADERS': { c1: '#f59e0b', c2: '#fde68a', no: '', icon: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z' },
  'PLAYER RATINGS': { c1: '#ec4899', c2: '#f9a8d4', no: '', icon: 'M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z' },
  'CHEER SQUAD': { c1: '#d946ef', c2: '#f0abfc', no: '', icon: 'M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14' },
  'SIDELINE STORIES': { c1: '#10b981', c2: '#f97316', no: '', icon: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z' },
  PREDICT: { c1: '#f43f5e', c2: '#fb923c', no: '', icon: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3h5v5M21 3l-6 6' },
  'ALL-STAR': { c1: '#a855c8', c2: '#f3ddae', no: '', icon: 'M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z' },
  'THE STANDS': { c1: '#0ea5e9', c2: '#7dd3fc', no: '', icon: 'M4 4h16v11H9l-5 4zM8 9h8M8 12h5' },
}
const DEFAULT_THEME = { c1: '#a855c8', c2: '#e2b8f0', no: '', icon: '' }

/**
 * 滚动进场（苹果风）：区块从下方进入视口时，从 94% 缩放 + 半透明 + 下沉，跟着滚动位置平滑放大到原样。
 * 注意：里面不能有 position: fixed 的弹窗（transform 会让 fixed 相对这个容器定位）。
 */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 100%', 'start 55%'] })
  const p = useSpring(scrollYProgress, { stiffness: 170, damping: 28, restDelta: 0.001 })
  const scale = useTransform(p, [0, 1], [0.94, 1])
  const opacity = useTransform(p, [0, 1], [0.35, 1])
  const y = useTransform(p, [0, 1], [48, 0])
  return (
    <motion.div ref={ref} style={{ scale, opacity, y, transformOrigin: '50% 0%' }}>
      {children}
    </motion.div>
  )
}

/** 区块标题（赛事海报风）：图标牌 + 编号 + 彩色英文小标 + 超粗中文大标题 + 背景大字水印 + 渐变下划线 */
export function SectionHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string
  title: string
  action?: ReactNode
}) {
  const th = SECTION_THEME[eyebrow] ?? DEFAULT_THEME
  const ease = [0.16, 1, 0.3, 1] as const
  // 背景大字随滚动横移、图标牌随滚动轻转（视差）
  const hRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress: hp } = useScroll({ target: hRef, offset: ['start end', 'end start'] })
  const wmX = useTransform(hp, [0, 1], [90, -90])
  return (
    <div ref={hRef} className="relative isolate mb-8 md:mb-12">
      {/* 背景大字水印 */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease }}
        className="anton pointer-events-none absolute -top-8 right-0 -z-10 hidden whitespace-nowrap text-[120px] leading-none text-transparent select-none md:block lg:text-[150px]"
        style={{ WebkitTextStroke: `1.5px ${th.c1}33`, x: wmX }}
      >
        {eyebrow.split(' ')[0]}
      </motion.div>
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-end gap-4">
          {th.icon && (
            <motion.span
              aria-hidden
              initial={{ scale: 0.3, opacity: 0, rotate: -45 }}
              whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.1 }}
              className="on-accent relative mb-1 hidden h-14 w-14 shrink-0 place-items-center rounded-2xl sm:grid md:h-16 md:w-16"
              style={{ background: `linear-gradient(135deg, ${th.c1}, ${th.c2})`, boxShadow: `0 12px 30px -10px ${th.c1}, inset 0 1px 0 rgb(255 255 255 / 0.35)` }}
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 md:h-8 md:w-8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                <path d={th.icon} />
              </svg>
              {th.no && (
                <span className="num absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink-950 text-[10px] font-bold text-white ring-1" style={{ ['--tw-ring-color' as string]: th.c1 }}>
                  {th.no}
                </span>
              )}
            </motion.span>
          )}
          <div>
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, ease }}
              className="anton mb-1 flex items-center gap-2 text-base tracking-[0.25em] md:text-lg"
              style={{ color: th.c1 }}
            >
              {th.no && <span className="num text-xs font-bold tracking-widest opacity-70 sm:hidden">{th.no} /</span>}
              {eyebrow}
            </motion.div>
            <motion.h2
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
              className="overflow-hidden font-display text-4xl font-black tracking-wide md:text-6xl"
            >
              <motion.span className="inline-block" variants={{ hidden: { y: '105%' }, show: { y: 0 } }} transition={{ duration: 0.8, delay: 0.05, ease }}>
                {title}
              </motion.span>
            </motion.h2>
          </div>
        </div>
        {action}
      </div>
      <motion.div className="relative mt-4 h-[3px]" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}>
        <motion.div
          aria-hidden
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1 } }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
          className="absolute inset-0 origin-left rounded-full"
          style={{ background: `linear-gradient(90deg, ${th.c1}, ${th.c2} 45%, transparent)` }}
        />
        <span aria-hidden className="absolute -top-[3px] left-0 h-[9px] w-[9px] rotate-45" style={{ background: th.c2 }} />
      </motion.div>
    </div>
  )
}

/** 激励口号横幅：随滚动方向平移的超大描边字 */
export function SloganBand({ words, reverse = false }: { words: string[]; reverse?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], reverse ? ['-30%', '0%'] : ['0%', '-30%'])
  const line = [...words, ...words, ...words]
  return (
    <div ref={ref} aria-hidden className="relative overflow-hidden border-y border-white/10 py-5 md:py-7">
      <motion.div style={{ x }} className="flex w-max items-center gap-10 whitespace-nowrap">
        {line.map((w, i) => (
          <span key={i} className="flex items-center gap-10">
            <span
              className={`font-display text-5xl font-black md:text-7xl ${
                i % 2 ? 'stroke-text [-webkit-text-stroke-color:rgb(226_184_240/0.5)]' : 'text-white'
              }`}
            >
              {w}
            </span>
            <span className="h-3 w-3 rotate-45 bg-gold-300 md:h-4 md:w-4" />
          </span>
        ))}
      </motion.div>
    </div>
  )
}

/** 数字从 0 滚动到目标值（进入视口时触发） */
export function CountUp({
  to,
  decimals = 0,
  duration = 1.4,
  className,
}: {
  to: number
  decimals?: number
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setVal(v),
    })
    return () => c.stop()
  }, [inView, to, duration])
  return (
    <span ref={ref} className={className}>
      {val.toFixed(decimals)}
    </span>
  )
}

/** 跟随倾斜的卡片：鼠标悬停 / 手指按住时朝指针方向倾斜，带弹簧回弹 */
export function TiltCard({
  children,
  className = '',
  max = 8,
}: {
  children: ReactNode
  className?: string
  max?: number
}) {
  const x = useMotionValue(0.5)
  const y = useMotionValue(0.5)
  const sx = useSpring(x, { stiffness: 200, damping: 20 })
  const sy = useSpring(y, { stiffness: 200, damping: 20 })
  const rotateY = useTransform(sx, [0, 1], [-max, max])
  const rotateX = useTransform(sy, [0, 1], [max, -max])
  const glowX = useTransform(sx, (v) => `${v * 100}%`)
  const glowY = useTransform(sy, (v) => `${v * 100}%`)

  return (
    <motion.div
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={(e) => {
        // 鼠标：悬停跟随；手指：按住时跟随，松手弹回
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left) / r.width)
        y.set((e.clientY - r.top) / r.height)
      }}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left) / r.width)
        y.set((e.clientY - r.top) / r.height)
      }}
      onPointerUp={(e) => {
        if (e.pointerType === 'mouse') return
        x.set(0.5)
        y.set(0.5)
      }}
      onPointerCancel={() => {
        x.set(0.5)
        y.set(0.5)
      }}
      onPointerLeave={() => {
        x.set(0.5)
        y.set(0.5)
      }}
      className={`group relative ${className}`}
    >
      {/* 跟随鼠标的柔光 */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: useTransform(
            [glowX, glowY] as never,
            ([gx, gy]: string[]) =>
              `radial-gradient(420px circle at ${gx} ${gy}, rgb(168 85 200 / 0.18), transparent 45%)`,
          ),
        }}
      />
      {children}
    </motion.div>
  )
}

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } },
}

/** 胶囊分段切换（带滑块动画） */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  id,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: readonly (readonly [T, string])[]
  id: string
  size?: 'sm' | 'md'
}) {
  return (
    <div className="relative inline-flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
      {options.map(([k, label]) => (
        <button
          key={k}
          onClick={() => onChange(k)}
          className={`relative rounded-full tracking-widest transition-colors ${
            size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm md:px-5'
          } ${value === k ? 'text-white' : 'text-white/50 hover:text-white/80'}`}
        >
          {value === k && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-full bg-gradient-to-b from-nk-500 to-nk-700 shadow-[0_4px_20px_-4px_rgb(168_85_200/0.7)]"
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  )
}

/** 比赛状态标签 */
export function StatusChip({ status }: { status: 'final' | 'live' | 'pending' | 'upcoming' }) {
  const map = {
    final: ['已结束', 'bg-white/[0.06] text-white/55'],
    live: ['进行中', 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30'],
    pending: ['待更新比分', 'bg-gold-400/10 text-gold-300/80'],
    upcoming: ['未开始', 'bg-nk-500/10 text-nk-300/90'],
  } as const
  const [label, cls] = map[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] tracking-widest ${cls}`}>
      {status === 'live' && <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-rose-400" />}
      {label}
    </span>
  )
}

/** 倒计时 */
export function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now() + clockOffset)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + clockOffset), 1000)
    return () => clearInterval(t)
  }, [])
  const diff = Math.max(0, target - now)
  return {
    done: diff === 0,
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff / 3600000) % 24),
    m: Math.floor((diff / 60000) % 60),
    s: Math.floor((diff / 1000) % 60),
  }
}

/** 翻动数字（值变化时上下滑动切换） */
export function FlipNumber({ value, className = '' }: { value: string; className?: string }) {
  return (
    <span className={`relative inline-block overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '-100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
