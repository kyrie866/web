import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { asset } from './ui'
import { TrophyMark } from './Bracket'

const ease = [0.16, 1, 0.3, 1] as const

/** 上届冠军的照片（public/legacy/ 下） */
const PHOTOS = [
  { src: 'legacy/team.jpg', cap: '冠军合影', sub: '奖状在手 · 全员到齐', pos: '50% 40%' },
  { src: 'legacy/classroom.jpg', cap: '回到教室', sub: '允公允能 · 日新月异', pos: '50% 45%' },
  { src: 'legacy/jerseys.jpg', cap: '16 号 & 22 号', sub: '把名字穿在身上', pos: '50% 35%' },
  { src: 'legacy/court.jpg', cap: '篮筐为证', sub: '挂筐的那一刻', pos: '50% 40%' },
  { src: 'legacy/duo.jpg', cap: '0 号 & 1 号', sub: '并肩作战', pos: '50% 35%' },
  { src: 'legacy/selfie.jpg', cap: '赛后', sub: '笑得最开心的人', pos: '50% 40%' },
] as const
const NUMBERS = ['0', '1', '16', '22', '30', '35']

/** 五虎精神传承：上届冠军（冠军殿堂：聚光灯 + 冠军旗帜 + 巨型奖杯 + 金色彩带 + 冠军相册） */
export default function Legacy() {
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const bigX = useTransform(scrollYProgress, [0, 1], ['6%', '-18%'])
  const cupY = useTransform(scrollYProgress, [0, 1], ['6%', '-6%'])

  return (
    <section ref={ref} id="legacy" className="scope-dark relative overflow-hidden bg-[#0d0806] pb-20 md:pb-28">
      {/* ===== 冠军殿堂（舞台） ===== */}
      <div className="relative">
        {/* 背景：暖金色调、聚光灯、网点 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgb(207_163_95/0.28),transparent_55%),linear-gradient(180deg,#1a0f08,#0d0806)]" />
          <div className="spotlight absolute -top-10 left-[14%] h-[120%] w-[260px] origin-top" style={{ ['--r' as string]: '-18deg' }} />
          <div className="spotlight absolute -top-10 right-[14%] h-[120%] w-[260px] origin-top [animation-delay:-3s]" style={{ ['--r' as string]: '18deg' }} />
          <div className="halftone absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_50%_40%,black,transparent_70%)]" />
          <Confetti />
        </div>

        <div className="relative mx-auto max-w-7xl px-5 pt-20 md:px-8 md:pt-28">
          {/* 标题 */}
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease }}
              className="anton inline-flex items-center gap-3 text-sm tracking-[0.45em] text-gold-300 md:text-base"
            >
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-300" />
              HALL OF CHAMPIONS
              <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold-300" />
            </motion.div>
            <motion.h2 initial="hidden" whileInView="show" viewport={{ once: true }} className="mt-3 overflow-hidden whitespace-nowrap font-display text-[11vw] font-black tracking-wide sm:text-6xl md:text-7xl">
              <motion.span className="gold-metal inline-block" variants={{ hidden: { y: '105%' }, show: { y: 0 } }} transition={{ duration: 0.9, ease }}>
                五虎精神 · 传承
              </motion.span>
            </motion.h2>
          </div>

          {/* 舞台：旗帜 | 奖杯 | 冠军档案 */}
          <div className="relative mt-8 grid items-center gap-8 lg:mt-4 lg:min-h-[640px] lg:grid-cols-[1fr_1.15fr_1fr]">
            {/* 奖杯（手机上做背景） */}
            <motion.div
              style={{ y: cupY }}
              initial={{ opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.4, ease }}
              className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-[560px] w-[520px] max-w-full opacity-40 lg:static lg:order-2 lg:h-[640px] lg:w-full lg:opacity-100"
            >
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} className="h-full w-full">
                <GiantTrophy />
              </motion.div>
            </motion.div>

            {/* 冠军旗帜 */}
            <div className="relative flex justify-center lg:order-1">
              <Banner />
            </div>

            {/* 冠军档案 */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: 0.2, ease }}
              className="relative lg:order-3"
            >
              <div className="gold-plate relative rounded-xl p-[1.5px]">
                <div className="rounded-[10px] bg-[#140c07]/90 p-6 backdrop-blur">
                  <div className="flex items-center justify-between">
                    <span className="anton text-sm tracking-[0.35em] text-gold-300">CHAMPION FILE</span>
                    <span className="text-[11px] tracking-widest text-white/40">冠军档案</span>
                  </div>
                  <dl className="mt-4 space-y-3 text-sm">
                    {[
                      ['届次', '2025–2026 学年 · 高中男子组'],
                      ['冠军', '高一十班'],
                      ['荣誉', '五虎杯 总冠军'],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-4 border-b border-gold-300/10 pb-3">
                        <dt className="w-10 shrink-0 text-white/40">{k}</dt>
                        <dd className={`font-display font-black tracking-wider ${k === '冠军' ? 'gold-metal text-2xl' : 'text-white/90'}`}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-4 text-xs tracking-widest text-white/40">冠军阵容 · 球衣号</div>
                  <div className="mt-2 grid grid-cols-6 gap-1.5">
                    {NUMBERS.map((n, i) => (
                      <motion.span
                        key={n}
                        initial={{ opacity: 0, rotateY: 90 }}
                        whileInView={{ opacity: 1, rotateY: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.4 + i * 0.08, duration: 0.5 }}
                        className="jersey-chip anton grid aspect-[4/5] place-items-center text-xl"
                      >
                        {n}
                      </motion.span>
                    ))}
                  </div>
                  <div className="mt-6 border-l-2 border-gold-300 pl-4">
                    <div className="font-display text-lg font-black leading-snug tracking-wider">冠军会换人，五虎精神不会。</div>
                    <a href="#schedule" className="mt-2 inline-flex items-center gap-2 text-sm font-bold tracking-widest text-gold-300 hover:text-gold-200">
                      今年，轮到谁？ <span aria-hidden>→</span>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ===== 冠军相册 ===== */}
      <div className="relative mx-auto mt-12 max-w-7xl px-5 md:mt-6 md:px-8">
        <motion.div
          aria-hidden
          style={{ x: bigX }}
          className="anton pointer-events-none absolute -top-16 left-0 whitespace-nowrap text-[18vw] leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(231_197_138/0.1)]"
        >
          CHAMPIONS ALBUM
        </motion.div>
        <div className="relative mb-6 flex items-end justify-between gap-4">
          <div>
            <div className="anton text-sm tracking-[0.35em] text-gold-300">CHAMPIONS ALBUM</div>
            <div className="font-display text-3xl font-black tracking-widest md:text-4xl">冠军相册</div>
          </div>
          <span className="text-xs tracking-widest text-white/40">点击照片查看大图</span>
        </div>
        <div className="relative grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <Tile i={0} onOpen={setOpen} className="col-span-2 row-span-2 aspect-square md:aspect-auto" delay={0} />
          <Tile i={1} onOpen={setOpen} className="aspect-[3/4]" delay={0.08} />
          <Tile i={2} onOpen={setOpen} className="aspect-[3/4]" delay={0.16} />
          <Tile i={4} onOpen={setOpen} className="aspect-[3/4]" delay={0.24} />
          <Tile i={5} onOpen={setOpen} className="aspect-[3/4]" delay={0.32} />
          <Tile i={3} onOpen={setOpen} className="col-span-2 aspect-[4/3]" delay={0.1} />
          <NextChampion />
        </div>
      </div>

      <AnimatePresence>{open !== null && <Lightbox index={open} setIndex={setOpen} />}</AnimatePresence>
    </section>
  )
}

/** 留给下一届冠军的空相框 */
function NextChampion() {
  return (
    <motion.a
      href="#bracket"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8, delay: 0.2, ease }}
      className="group relative col-span-2 grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border-2 border-dashed border-gold-300/40 bg-[repeating-linear-gradient(135deg,rgb(231_197_138/0.05)_0_14px,transparent_14px_28px)] text-center transition hover:border-gold-300/80"
    >
      <div>
        <motion.div animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity, repeatDelay: 1.5 }} className="mx-auto w-fit">
          <TrophyMark size={88} />
        </motion.div>
        <div className="anton mt-2 text-sm tracking-[0.4em] text-gold-300">2026–27 CHAMPION</div>
        <div className="mt-1 font-display text-3xl font-black tracking-widest md:text-4xl">虚位以待</div>
        <div className="mt-2 text-sm text-white/55">下一张冠军照，留给你们</div>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold-300/15 px-4 py-1.5 text-xs font-bold tracking-widest text-gold-200 ring-1 ring-gold-300/40 transition group-hover:bg-gold-300/25">
          看看晋级之路 →
        </div>
      </div>
    </motion.a>
  )
}

/** 冠军旗帜（像体育馆顶棚挂的冠军旗），轻轻摆动 */
function Banner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 1, ease }}
      className="relative w-[240px] md:w-[270px]"
    >
      {/* 挂绳 */}
      <div className="absolute -top-10 left-[18%] h-10 w-px bg-gradient-to-b from-transparent to-gold-300/70" />
      <div className="absolute -top-10 right-[18%] h-10 w-px bg-gradient-to-b from-transparent to-gold-300/70" />
      <motion.div
        animate={{ rotate: [-1.6, 1.6, -1.6] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '50% 0%' }}
        className="relative"
      >
        <div className="h-3 rounded-full bg-gradient-to-b from-[#f6e2b6] to-[#9c7232] shadow-lg" />
        <div className="banner-cloth relative -mt-1 px-6 pb-16 pt-7 text-center">
          <div className="text-[11px] font-black tracking-[0.5em] text-gold-200">五 虎 杯</div>
          <div className="mx-auto mt-3 h-px w-16 bg-gold-300/60" />
          <div className="anton mt-4 text-[44px] leading-none tracking-wide text-gold-200 md:text-5xl">CHAMPIONS</div>
          <div className="anton mt-2 text-2xl tracking-[0.2em] text-white">2025–26</div>
          <div className="mt-5 font-display text-4xl font-black tracking-[0.12em] text-white [text-shadow:0_2px_0_rgb(0_0_0/0.35)]">高一十班</div>
          <div className="mt-5 flex justify-center gap-1.5 text-gold-300">
            {Array.from({ length: 5 }).map((_, i) => (
              <svg key={i} viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <path d="M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z" />
              </svg>
            ))}
          </div>
          <div className="mt-4 text-[10px] tracking-[0.3em] text-white/60">NANKAI HIGH SCHOOL</div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** 金色彩带（持续飘落） */
function Confetti() {
  const pieces = Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 999 + n * 77) + 1) / 2) // 固定伪随机，避免每次渲染都变
    return {
      left: `${r(1) * 100}%`,
      delay: `${-r(2) * 12}s`,
      dur: `${8 + r(3) * 8}s`,
      w: 4 + r(4) * 6,
      h: 8 + r(5) * 10,
      c: ['#f3ddae', '#e7c58a', '#cfa35f', '#fff6dc', '#cc8be3'][i % 5],
    }
  })
  return (
    <div className="absolute inset-0">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti absolute -top-6 rounded-[1px]"
          style={{ left: p.left, width: p.w, height: p.h, background: p.c, animationDelay: p.delay, animationDuration: p.dur }}
        />
      ))}
    </div>
  )
}

function Tile({ i, onOpen, className = '', delay = 0 }: { i: number; onOpen: (i: number) => void; className?: string; delay?: number }) {
  const p = PHOTOS[i]
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(i)}
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay, ease }}
      className={`group relative overflow-hidden rounded-xl bg-ink-900 text-left ring-1 ring-white/10 transition hover:ring-gold-300/50 ${className}`}
    >
      <img
        src={asset(p.src)}
        alt={p.cap}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition duration-[1.1s] ease-out group-hover:scale-[1.07] group-hover:saturate-[1.15]"
        style={{ objectPosition: p.pos }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/10 to-transparent" />
      <span className="num absolute right-3 top-3 rounded-full bg-black/35 px-2 py-0.5 text-[10px] tracking-[0.2em] text-white/70 backdrop-blur">
        {String(i + 1).padStart(2, '0')} / {String(PHOTOS.length).padStart(2, '0')}
      </span>
      <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
        <div className="inline-block border-l-2 border-gold-300 pl-2.5">
          <div className="font-display text-base font-black tracking-wider md:text-lg">{p.cap}</div>
          <div className="text-[11px] tracking-wider text-gold-200/80">{p.sub}</div>
        </div>
      </div>
      {/* 金色边角 */}
      {['left-2 top-2 border-l-2 border-t-2', 'right-2 top-2 border-r-2 border-t-2', 'left-2 bottom-2 border-b-2 border-l-2', 'right-2 bottom-2 border-b-2 border-r-2'].map((c) => (
        <span key={c} className={`pointer-events-none absolute h-4 w-4 border-gold-300/70 opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${c}`} />
      ))}
      <span className="pointer-events-none absolute inset-0 rounded-xl ring-0 ring-gold-300/0 transition group-hover:shadow-[inset_0_0_40px_-10px_rgb(231_197_138/0.5)]" />
    </motion.button>
  )
}

/** 大图浏览：左右切换、Esc 关闭、手机左右滑 */
function Lightbox({ index, setIndex }: { index: number; setIndex: (i: number | null) => void }) {
  const [dir, setDir] = useState(0)
  const go = useCallback(
    (d: number) => {
      setDir(d)
      setIndex((index + d + PHOTOS.length) % PHOTOS.length)
    },
    [index, setIndex],
  )
  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
      removeEventListener('keydown', key)
    }
  }, [go, setIndex])
  const p = PHOTOS[index]
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="scope-dark fixed inset-0 z-[90] flex flex-col bg-black/90 backdrop-blur-md"
      onClick={() => setIndex(null)}
    >
      <div className="flex items-center justify-between px-5 py-4 text-sm">
        <span className="num tracking-[0.3em] text-white/60">
          {String(index + 1).padStart(2, '0')} / {String(PHOTOS.length).padStart(2, '0')}
        </span>
        <button aria-label="关闭" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white" onClick={() => setIndex(null)}>
          ✕
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4" onClick={(e) => e.stopPropagation()}>
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.img
            key={index}
            src={asset(p.src)}
            alt={p.cap}
            custom={dir}
            initial={{ opacity: 0, x: dir * 80, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: dir * -80, scale: 0.96 }}
            transition={{ duration: 0.45, ease }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1)
              else if (info.offset.x > 60) go(-1)
            }}
            className="max-h-[72vh] max-w-full select-none rounded-lg object-contain shadow-2xl"
            draggable={false}
          />
        </AnimatePresence>
        {[-1, 1].map((d) => (
          <button
            key={d}
            aria-label={d < 0 ? '上一张' : '下一张'}
            onClick={() => go(d)}
            className={`absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-xl text-white hover:bg-white/20 md:grid ${d < 0 ? 'left-6' : 'right-6'}`}
          >
            {d < 0 ? '‹' : '›'}
          </button>
        ))}
      </div>
      <div className="px-5 pb-8 pt-4 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="font-display text-2xl font-black tracking-wider">{p.cap}</div>
        <div className="mt-1 text-sm tracking-wider text-gold-200/80">{p.sub}</div>
        <div className="mt-4 flex justify-center gap-1.5">
          {PHOTOS.map((_, i) => (
            <button key={i} aria-label={`第 ${i + 1} 张`} onClick={() => go(i - index)} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-gold-300' : 'w-1.5 bg-white/30'}`} />
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/** 背景巨型奖杯：光芒 + 月桂 + 双耳奖杯 + 底座刻字（原创造型） */
function GiantTrophy() {
  const rays = Array.from({ length: 28 })
  return (
    <svg viewBox="0 0 600 760" className="h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <defs>
        <linearGradient id="gt-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6dc" />
          <stop offset="35%" stopColor="#e7c58a" />
          <stop offset="70%" stopColor="#b8873f" />
          <stop offset="100%" stopColor="#6b4a1c" />
        </linearGradient>
        <linearGradient id="gt-shine" x1="0" x2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="gt-glow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#f3ddae" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#cfa35f" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#cfa35f" stopOpacity="0" />
        </radialGradient>
        <clipPath id="gt-cup">
          <path d="M150 120 H450 V150 C450 300 390 380 300 392 C210 380 150 300 150 150 Z" />
        </clipPath>
      </defs>

      {/* 光晕和放射光芒 */}
      <circle cx="300" cy="290" r="330" fill="url(#gt-glow)" />
      <g className="spin-slow" style={{ transformOrigin: '300px 290px', animationDuration: '90s' }} opacity="0.35">
        {rays.map((_, i) => (
          <path key={i} d="M300 290 L292 -60 L308 -60 Z" fill="#e7c58a" opacity={i % 2 ? 0.25 : 0.5} transform={`rotate(${(i * 360) / rays.length} 300 290)`} />
        ))}
      </g>

      <g opacity="0.95">
        {/* 月桂枝 */}
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(300 0) scale(${s} 1) translate(-300 0)`}>
            <path d="M118 560 C70 470 70 330 128 230" fill="none" stroke="url(#gt-gold)" strokeWidth="5" strokeLinecap="round" />
            {Array.from({ length: 9 }).map((_, i) => {
              const t = i / 8
              const y = 545 - t * 300
              const x = 112 - Math.sin(t * Math.PI) * 38 + t * 10
              return (
                <g key={i} transform={`translate(${x} ${y}) rotate(${-35 + t * 25})`}>
                  <ellipse cx="-16" cy="0" rx="20" ry="8" fill="url(#gt-gold)" />
                  <ellipse cx="14" cy="-10" rx="18" ry="7" fill="url(#gt-gold)" transform="rotate(50 14 -10)" />
                </g>
              )
            })}
          </g>
        ))}

        {/* 奖杯把手 */}
        <path d="M152 160 C80 160 70 260 150 300" fill="none" stroke="url(#gt-gold)" strokeWidth="18" strokeLinecap="round" />
        <path d="M448 160 C520 160 530 260 450 300" fill="none" stroke="url(#gt-gold)" strokeWidth="18" strokeLinecap="round" />
        {/* 杯身 */}
        <path d="M150 120 H450 V150 C450 300 390 380 300 392 C210 380 150 300 150 150 Z" fill="url(#gt-gold)" />
        <rect x="138" y="104" width="324" height="26" rx="8" fill="url(#gt-gold)" />
        {/* 杯身上的星和「五」 */}
        <path d="M300 168 l13 28 30 3 -23 20 7 30 -27 -16 -27 16 7 -30 -23 -20 30 -3z" fill="#6b4a1c" opacity="0.55" />
        <text x="300" y="320" textAnchor="middle" fontSize="54" fontWeight="900" fill="#6b4a1c" opacity="0.55" fontFamily="Noto Sans SC, sans-serif">
          五虎
        </text>
        {/* 高光扫过 */}
        <g clipPath="url(#gt-cup)">
          <rect x="-200" y="100" width="120" height="320" fill="url(#gt-shine)" transform="skewX(-18)">
            <animate attributeName="x" values="-200;700;700" keyTimes="0;0.45;1" dur="6s" repeatCount="indefinite" />
          </rect>
        </g>
        {/* 杯颈 + 底座 */}
        <path d="M282 390 H318 L326 470 H274 Z" fill="url(#gt-gold)" />
        <ellipse cx="300" cy="472" rx="70" ry="14" fill="url(#gt-gold)" />
        <path d="M210 500 H390 L404 590 H196 Z" fill="url(#gt-gold)" />
        <rect x="176" y="588" width="248" height="34" rx="6" fill="url(#gt-gold)" />
        <rect x="226" y="520" width="148" height="46" rx="4" fill="#6b4a1c" opacity="0.45" />
        <text x="300" y="551" textAnchor="middle" fontSize="22" fontWeight="900" letterSpacing="6" fill="#fff6dc" opacity="0.85" fontFamily="Noto Sans SC, sans-serif">
          五虎杯
        </text>
      </g>
    </svg>
  )
}
