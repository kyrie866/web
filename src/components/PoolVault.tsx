import { animate, motion, useAnimationControls } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'

/**
 * 竞猜每场中间的「彩池小金库」：会动的金色宝箱，箱子里不停冒金币，底下用金色数字写彩池总共多少虎币。
 * 彩池变大时数字从旧值滚到新值，宝箱跳一下、多冒几枚金币。
 */
export default function PoolVault({ amount, people }: { amount: number; people: number }) {
  const [shown, setShown] = useState(amount)
  const prev = useRef(amount)
  const bump = useAnimationControls()
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    const from = prev.current
    prev.current = amount
    if (from === amount) return
    const c = animate(from, amount, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setShown(Math.round(v)) })
    if (amount > from) {
      bump.start({ scale: [1, 1.18, 0.95, 1], rotate: [0, -6, 4, 0], transition: { duration: 0.6 } })
      setBurst((b) => b + 1)
    }
    return () => c.stop()
  }, [amount, bump])

  const big = amount >= 1000
  const uid = useId().replace(/:/g, '')
  const gold = `pv-gold-${uid}`
  const wood = `pv-wood-${uid}`
  const clip = `pv-clip-${uid}`
  return (
    <div className="flex w-[74px] shrink-0 flex-col items-center justify-center" aria-label={`彩池 ${amount} 虎币`} title={`彩池：${people} 人一共押了 ${amount} 虎币`}>
      <div className="anton text-[10px] tracking-[0.35em] text-gold-300/80">彩池</div>
      <motion.div animate={bump} className="relative h-[46px] w-[56px]">
        {/* 光晕 */}
        <motion.div
          aria-hidden
          className="absolute inset-0 rounded-full blur-md"
          style={{ background: 'radial-gradient(circle, rgb(251 191 36 / 0.55), transparent 70%)' }}
          animate={{ opacity: amount ? [0.45, 0.9, 0.45] : 0.2, scale: [0.9, 1.08, 0.9] }}
          transition={{ repeat: Infinity, duration: 2.2 }}
        />
        {/* 往上冒的金币 */}
        {amount > 0 &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={`${burst}-${i}`}
              aria-hidden
              className="absolute left-1/2 top-[14px] block h-[9px] w-[9px] rounded-full border border-amber-700/60"
              style={{ background: 'radial-gradient(circle at 35% 35%, #fff7d6, #fbbf24 55%, #b45309)', marginLeft: (i - 1) * 9 - 4.5 }}
              initial={{ y: 0, opacity: 0, scale: 0.6 }}
              animate={{ y: [-2, -22 - i * 4], opacity: [0, 1, 0], scale: [0.6, 1, 0.8], rotate: [0, 180] }}
              transition={{ duration: 1.3, delay: i * 0.45, repeat: Infinity, repeatDelay: big ? 0.3 : 1.2, ease: 'easeOut' }}
            />
          ))}
        {/* 宝箱 */}
        <motion.svg viewBox="0 0 56 46" className="relative h-full w-full drop-shadow-[0_3px_6px_rgb(0_0_0/0.5)]" animate={{ y: [0, -1.5, 0] }} transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}>
          <defs>
            <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff1b8" />
              <stop offset="0.45" stopColor="#fbbf24" />
              <stop offset="1" stopColor="#a16207" />
            </linearGradient>
            <linearGradient id={wood} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7c2d12" />
              <stop offset="1" stopColor="#431407" />
            </linearGradient>
            <clipPath id={clip}>
              <rect x="6" y="19" width="44" height="23" rx="3" />
            </clipPath>
          </defs>
          {/* 箱里的金币堆 */}
          <ellipse cx="28" cy="19" rx="18" ry="6" fill="#fbbf24" />
          <circle cx="20" cy="17" r="4" fill="#fde68a" stroke="#b45309" strokeWidth="0.8" />
          <circle cx="29" cy="15" r="4.5" fill="#fde68a" stroke="#b45309" strokeWidth="0.8" />
          <circle cx="37" cy="17.5" r="4" fill="#fde68a" stroke="#b45309" strokeWidth="0.8" />
          {/* 打开的箱盖 */}
          <path d="M8 16 Q8 3 28 3 Q48 3 48 16 L44 14 Q43 7 28 7 Q13 7 12 14 Z" fill={`url(#${wood})`} stroke={`url(#${gold})`} strokeWidth="2" />
          {/* 箱身 */}
          <rect x="6" y="19" width="44" height="23" rx="3" fill={`url(#${wood})`} stroke={`url(#${gold})`} strokeWidth="2.2" />
          <rect x="6" y="25" width="44" height="3.2" fill={`url(#${gold})`} />
          <rect x="13" y="19" width="3" height="23" fill={`url(#${gold})`} opacity="0.85" />
          <rect x="40" y="19" width="3" height="23" fill={`url(#${gold})`} opacity="0.85" />
          {/* 锁 */}
          <rect x="23.5" y="23" width="9" height="11" rx="1.6" fill={`url(#${gold})`} stroke="#78350f" strokeWidth="0.8" />
          <circle cx="28" cy="27.6" r="1.5" fill="#451a03" />
          <rect x="27.3" y="28.4" width="1.4" height="3" fill="#451a03" />
          {/* 高光 */}
          <g clipPath={`url(#${clip})`}>
            <motion.rect x="-20" y="0" width="10" height="46" fill="#fff" opacity="0.35" transform="skewX(-20)" animate={{ x: [-20, 70] }} transition={{ repeat: Infinity, duration: 1.2, repeatDelay: 2.6, ease: 'easeInOut' }} />
          </g>
        </motion.svg>
      </motion.div>
      <div
        className="num mt-0.5 bg-clip-text text-lg font-black leading-none tracking-tight text-transparent"
        style={{ backgroundImage: 'linear-gradient(180deg, #fff3c4 0%, #fcd34d 45%, #d97706 100%)', filter: 'drop-shadow(0 0 6px rgb(251 191 36 / 0.45))' }}
      >
        {shown.toLocaleString()}
      </div>
      <div className="text-[9px] tracking-widest text-gold-300/60">虎币</div>
    </div>
  )
}
