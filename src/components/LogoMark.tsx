import { motion } from 'motion/react'
import { useId, useMemo } from 'react'
import { LOGO_PATHS, LOGO_VIEWBOX } from '../assets/logoPaths'

const ALL = LOGO_PATHS.map((p) => p.d).join('')
const [vx, vy, vw, vh] = LOGO_VIEWBOX.split(' ').map(Number)
const cx = vx + vw / 2
const cy = vy + vh / 2

/**
 * 矢量校徽
 * - animate=false：静态矢量图（导航、页脚等）
 * - animate=true ：「铭刻」动画 —— 金色描边由外向内、顺时针逐笔勾勒 → 墨色从中心晕开填满 → 一道高光扫过
 */
export default function LogoMark({
  animate = false,
  delay = 0,
  color = 'var(--color-white)',
  className = '',
  draw = 1.8, // 描边阶段总时长（秒）
  title = '天津市南开中学校徽',
}: {
  animate?: boolean
  delay?: number
  color?: string
  className?: string
  draw?: number
  title?: string
}) {
  const uid = useId().replace(/:/g, '')
  const fillAt = delay + draw * 0.75
  const shineAt = fillAt + 1.1

  const strokes = useMemo(
    () =>
      LOGO_PATHS.map((p, i) => ({
        ...p,
        key: i,
        d0: delay + p.o * draw,
      })),
    [delay, draw],
  )

  if (!animate) {
    return (
      <svg viewBox={LOGO_VIEWBOX} className={className} role="img" aria-label={title}>
        <path d={ALL} style={{ fill: color }} fillRule="evenodd" />
      </svg>
    )
  }

  return (
    <svg viewBox={LOGO_VIEWBOX} className={`overflow-visible ${className}`} role="img" aria-label={title}>
      <defs>
        <linearGradient id={`st-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6e4" />
          <stop offset="45%" stopColor="#e7c58a" />
          <stop offset="100%" stopColor="#cc8be3" />
        </linearGradient>
        <filter id={`gl-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* 填充：从中心向外晕开 */}
        <clipPath id={`rv-${uid}`}>
          <motion.circle
            cx={cx}
            cy={cy}
            initial={{ r: 0 }}
            animate={{ r: Math.max(vw, vh) * 0.75 }}
            transition={{ duration: 1.2, delay: fillAt, ease: [0.65, 0, 0.35, 1] }}
          />
        </clipPath>
        <clipPath id={`lg-${uid}`}>
          <path d={ALL} fillRule="evenodd" clipRule="evenodd" />
        </clipPath>
        <linearGradient id={`sh-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 1. 描边勾勒 */}
      <motion.g
        filter={`url(#gl-${uid})`}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 1, delay: fillAt + 0.9 }}
      >
        {strokes.map((p) => (
          <motion.path
            key={p.key}
            d={p.d}
            fill="none"
            stroke={`url(#st-${uid})`}
            strokeWidth={1.1}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: { duration: 1.1, delay: p.d0, ease: [0.45, 0, 0.25, 1] },
              opacity: { duration: 0.05, delay: p.d0 },
            }}
          />
        ))}
      </motion.g>

      {/* 2. 墨色填满 */}
      <g clipPath={`url(#rv-${uid})`}>
        <path d={ALL} style={{ fill: color }} fillRule="evenodd" />
      </g>

      {/* 3. 高光扫过 */}
      <g clipPath={`url(#lg-${uid})`}>
        <motion.rect
          y={vy}
          height={vh}
          width={vw * 0.35}
          fill={`url(#sh-${uid})`}
          transform={`skewX(-20)`}
          initial={{ x: vx - vw * 0.6 }}
          animate={{ x: vx + vw * 1.4 }}
          transition={{ duration: 1.3, delay: shineAt, ease: [0.4, 0, 0.2, 1] }}
        />
      </g>
    </svg>
  )
}
