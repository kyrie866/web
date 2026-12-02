import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { teamById } from '../../data/league'
import { RARITY_NAME, type CatalogCard, type PackCard } from '../../lib/cloud'
import { TeamBadge } from '../ui'
import CardFace, { CardBack } from './CardFace'

/**
 * 抽中传奇卡的专属揭晓（参考 2K MyTEAM 抽到顶级卡时的「出场」演出 + FIFA 式逐项揭晓）：
 *   1. 蓄力：全屏变暗，传奇卡背放大到中间，越抖越厉害，彩虹光越来越强，光点往中间吸
 *   2. 逐项揭晓：「传奇」→ 班级 → 总评，每出一项都砸一下、屏幕震一下
 *   3. 爆发：白闪 + 冲击波 + 火花炸开，卡片旋转翻面放大，背后旋转光芒，彩带落下
 *   4. 停在高光画面，点「收下」回到三张卡
 */
type Phase = 'charge' | 'info' | 'burst'
const RAINBOW = 'conic-gradient(from 0deg, #f7d774, #ff7ac6, #a855f7, #38bdf8, #34d399, #f7d774)'

export default function LegendReveal({ pc, c, onDone }: { pc: PackCard; c?: CatalogCard; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('charge')
  const [step, setStep] = useState(0) // 逐项揭晓到第几项
  const shake = useAnimationControls()
  const t = c ? teamById(c.team) : undefined
  const ovrLabel = c?.art?.ratingLabel ?? c?.art?.ovrLabel?.[0]
  const ovr = c?.ovr
  const rarity = RARITY_NAME[pc.rarity]
  const amp = phase === 'charge' ? 1 : 1.5 + step * 0.6
  const info = useMemo(
    () => [
      { k: 'r', node: <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg,#f7d774,#ff7ac6,#a855f7,#38bdf8)' }}>{rarity.split('').join(' ')}</span> },
      { k: 't', node: <span className="flex items-center gap-3">{t && <TeamBadge team={t} size={44} />}{t?.name ?? '五虎杯'}</span> },
      { k: 'o', node: <span className="anton text-gold-300">{ovrLabel ?? ovr ?? '??'}</span> },
    ],
    [ovrLabel, ovr, rarity, t],
  )

  const bump = (power: number) => {
    shake.start({ x: [0, -power, power, -power * 0.6, power * 0.6, 0], y: [0, power * 0.5, -power * 0.5, 0], transition: { duration: 0.35 } })
    navigator.vibrate?.(Math.round(power * 6))
  }

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = []
    const at = (ms: number, f: () => void) => ts.push(setTimeout(f, ms))
    navigator.vibrate?.([20, 80, 20, 80, 40])
    at(1700, () => (setPhase('info'), setStep(1), bump(10)))
    at(2450, () => (setStep(2), bump(12)))
    at(3200, () => (setStep(3), bump(16)))
    at(4100, () => (setPhase('burst'), bump(26), navigator.vibrate?.([60, 40, 120])))
    return () => ts.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const skip = () => {
    if (phase !== 'burst') {
      setStep(3)
      setPhase('burst')
      bump(20)
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[96] overflow-hidden bg-black text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={phase === 'burst' ? undefined : skip}
      role="dialog"
      aria-label={`抽中${rarity}卡`}
    >
      <motion.div animate={shake} className="absolute inset-0 flex flex-col items-center justify-center">
        {/* 背景：彩虹光晕，蓄力时越来越亮 */}
        <motion.div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-3xl"
          style={{ background: RAINBOW }}
          animate={phase === 'burst' ? { opacity: 0.35, rotate: 360 } : { opacity: [0.05, 0.3], rotate: 180 }}
          transition={phase === 'burst' ? { rotate: { repeat: Infinity, duration: 14, ease: 'linear' }, opacity: { duration: 0.6 } } : { duration: 3.6, ease: 'easeIn' }}
        />
        {/* 旋转光芒 */}
        {phase === 'burst' && (
          <motion.div
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2"
            style={{
              background: 'repeating-conic-gradient(from 0deg, rgb(255 255 255 / 0.16) 0deg 5deg, transparent 5deg 15deg)',
              WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 55%)',
              maskImage: 'radial-gradient(circle, black 0%, transparent 55%)',
            }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1, rotate: 360 }}
            transition={{ rotate: { repeat: Infinity, duration: 20, ease: 'linear' }, default: { duration: 0.8 } }}
          />
        )}
        {/* 蓄力：光点往中间吸 */}
        {phase !== 'burst' && <Inflow />}

        {/* 卡片 */}
        <div className="relative w-[min(62vw,300px)]" style={{ perspective: 1200 }}>
          {phase !== 'burst' ? (
            <motion.div
              initial={{ scale: 0.3, opacity: 0, y: 80 }}
              animate={{
                scale: [0.3, 1, 1.03, 1, 1.05, 1],
                opacity: 1,
                y: 0,
                // 越到后面抖得越厉害
                x: [0, -2, 2, -3, 3, -5, 5, -6, 6, 0].map((v) => v * amp),
                rotate: [0, -1, 1, -1.5, 1.5, -2.5, 2.5, -3, 3, 0].map((v) => v * amp),
              }}
              transition={{ scale: { duration: 1.2 }, y: { duration: 0.7 }, opacity: { duration: 0.4 }, x: { repeat: Infinity, duration: 0.45 / Math.min(amp, 2.2) }, rotate: { repeat: Infinity, duration: 0.45 / Math.min(amp, 2.2) } }}
              className="relative"
            >
              <motion.div aria-hidden className="absolute -inset-6 rounded-[2rem] blur-2xl" style={{ background: RAINBOW }} animate={{ opacity: [0.4, 1, 0.4], scale: [0.95, 1.08, 0.95] }} transition={{ repeat: Infinity, duration: 0.5 }} />
              <div className="relative">
                <CardBack rarity={pc.rarity} />
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ rotateY: 0, scale: 0.6 }} animate={{ rotateY: 540, scale: [0.6, 1.25, 1] }} transition={{ rotateY: { duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }, scale: { duration: 1.1, times: [0, 0.6, 1] } }} style={{ transformStyle: 'preserve-3d' }} className="relative">
              <motion.div aria-hidden className="absolute -inset-8 rounded-[2rem] blur-2xl" style={{ background: RAINBOW }} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 1.6 }} />
              {/* 转 540° 后正面朝外：所以正面放在「背面」那一侧 */}
              <div style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                <CardBack rarity={pc.rarity} />
              </div>
              <div className="absolute inset-0" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                {c && <CardFace c={c} stars={pc.stars} />}
                <Sheen />
              </div>
            </motion.div>
          )}
        </div>

        {/* 逐项揭晓 */}
        <div className="pointer-events-none absolute inset-x-0 top-[9%] flex h-28 items-center justify-center font-display text-6xl font-black tracking-[0.2em] md:text-7xl">
          <AnimatePresence>
            {phase === 'info' && step > 0 && (
              <motion.div
                key={'band' + step}
                aria-hidden
                className="absolute inset-x-0 top-1/2 h-24 -translate-y-1/2"
                style={{ background: 'linear-gradient(90deg, transparent, rgb(168 85 247 / 0.55), rgb(255 122 198 / 0.55), transparent)' }}
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: 1, opacity: [1, 0.55] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              />
            )}
          </AnimatePresence>
          <AnimatePresence>
            {phase === 'info' && step > 0 && (
              <motion.div
                key={info[step - 1].k}
                initial={{ scale: 2.6, opacity: 0, filter: 'blur(12px)' }}
                animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
                exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.28, ease: [0.2, 0.9, 0.3, 1.3] }}
                className="absolute inset-0 flex items-center justify-center drop-shadow-[0_0_24px_rgb(255_255_255/0.45)]"
              >
                {info[step - 1].node}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {phase === 'charge' && (
          <motion.div className="pointer-events-none absolute bottom-[14%] text-sm tracking-[0.6em] text-white/70" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 0.6 }}>
            有 大 的 要 来 了
          </motion.div>
        )}

        {/* 爆发：白闪 + 冲击波 + 火花 + 彩带 */}
        {phase === 'burst' && (
          <>
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} />
            {[0, 0.15].map((d) => (
              <motion.div
                key={d}
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-white"
                initial={{ scale: 0.2, opacity: 1 }}
                animate={{ scale: 9, opacity: 0 }}
                transition={{ duration: 0.9, delay: d, ease: 'easeOut' }}
              />
            ))}
            <Sparks />
            <Rain />
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0, duration: 0.5 }} className="relative mt-6 text-center">
              <div className="bg-clip-text font-display text-4xl font-black tracking-[0.25em] text-transparent md:text-5xl" style={{ backgroundImage: 'linear-gradient(90deg,#fff3c4,#f7d774,#ff7ac6,#a855f7,#38bdf8)' }}>
                {c?.name ?? `${rarity}球星`}
              </div>
              <div className="mt-2 text-sm font-bold tracking-[0.3em] text-white/75">
                {rarity} · {t?.name ?? (c?.team === 'teachers' ? '老师' : '')} · {ovrLabel ?? `总评 ${ovr ?? ''}`} · {pc.isNew ? 'NEW!' : `★${pc.stars}`}
              </div>
              <button onClick={onDone} className="on-accent pointer-events-auto mt-6 rounded-full bg-gradient-to-r from-amber-300 via-pink-400 to-violet-500 px-10 py-3 text-sm font-black tracking-[0.3em] text-ink-950 shadow-[0_0_30px_rgb(255_122_198/0.6)]">
                收 下
              </button>
            </motion.div>
          </>
        )}
      </motion.div>
      {phase !== 'burst' && (
        <button onClick={skip} className="absolute right-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/60">
          跳过
        </button>
      )}
    </motion.div>
  )
}

/** 蓄力时从四周往中间吸的光点 */
function Inflow() {
  const dots = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2 + Math.random() * 0.3
        const r = 55 + Math.random() * 25
        return { x: Math.cos(a) * r, y: Math.sin(a) * r, d: 0.9 + Math.random() * 0.8, delay: Math.random() * 1.2, s: 3 + Math.random() * 4, c: ['#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#fff'][i % 5] }
      }),
    [],
  )
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {dots.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full"
          style={{ width: p.s, height: p.s, background: p.c, boxShadow: `0 0 10px ${p.c}` }}
          initial={{ x: `${p.x}vmin`, y: `${p.y}vmin`, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: [0, 1, 0] }}
          transition={{ duration: p.d, delay: p.delay, repeat: Infinity, ease: 'easeIn' }}
        />
      ))}
    </div>
  )
}

/** 爆发时从中间炸开的火花 */
function Sparks() {
  const bits = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => {
        const a = Math.random() * Math.PI * 2
        const r = 30 + Math.random() * 45
        return { x: Math.cos(a) * r, y: Math.sin(a) * r, w: 3 + Math.random() * 5, l: 10 + Math.random() * 26, rot: (a * 180) / Math.PI, d: 0.7 + Math.random() * 0.6, c: ['#fff3c4', '#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#fff'][i % 6] }
      }),
    [],
  )
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full"
          style={{ width: b.l, height: b.w, background: b.c, boxShadow: `0 0 12px ${b.c}`, rotate: b.rot }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: `${b.x}vmin`, y: `${b.y}vmin`, opacity: 0, scale: 0.4 }}
          transition={{ duration: b.d, ease: [0.1, 0.8, 0.3, 1] }}
        />
      ))}
    </div>
  )
}

/** 彩带雨 */
function Rain() {
  const bits = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        x: Math.random() * 100,
        d: 2.2 + Math.random() * 1.8,
        delay: 0.3 + Math.random() * 1.2,
        r: Math.random() * 900 - 450,
        c: ['#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#fff', '#34d399'][i % 6],
        w: 6 + Math.random() * 8,
      })),
    [],
  )
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute top-[-6%] block rounded-sm"
          style={{ left: `${b.x}%`, width: b.w, height: b.w * 0.45, background: b.c }}
          initial={{ y: 0, rotate: 0 }}
          animate={{ y: '115vh', rotate: b.r }}
          transition={{ duration: b.d, delay: b.delay, ease: 'easeIn', repeat: 1 }}
        />
      ))}
    </div>
  )
}

/** 卡面上来回扫的高光 */
function Sheen() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[6%]"
      style={{ mixBlendMode: 'overlay' }}
    >
      <motion.div
        className="absolute -inset-y-10 w-1/3"
        style={{ background: 'linear-gradient(100deg, transparent, rgb(255 255 255 / 0.85), transparent)' }}
        initial={{ x: '-120%' }}
        animate={{ x: '360%' }}
        transition={{ duration: 1.4, delay: 1.1, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}
      />
    </motion.div>
  )
}
