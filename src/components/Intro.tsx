import { motion } from 'motion/react'
import { useEffect } from 'react'
import { season } from '../data/league'
import LogoMark from './LogoMark'

const ease = [0.16, 1, 0.3, 1] as const

/** 开场动画：校徽铭刻 → 赛事名浮现（每次打开网站播放一次，点击可跳过） */
export default function Intro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    // 系统开启「减少动态效果」时直接跳过开场
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone()
      return
    }
    const t = setTimeout(onDone, 5600)
    const key = (e: KeyboardEvent) => ['Escape', 'Enter', ' '].includes(e.key) && onDone()
    window.addEventListener('keydown', key)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', key)
    }
  }, [onDone])

  return (
    <motion.div
      key="intro"
      onClick={onDone}
      exit={{ opacity: 0, transition: { duration: 0.7, ease } }}
      className="scope-dark fixed inset-0 z-[80] grid cursor-pointer place-items-center overflow-hidden bg-ink-950"
    >
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-nk-600/25 blur-[120px]" />
      <motion.div
        exit={{ scale: 1.25, opacity: 0, filter: 'blur(6px)' }}
        transition={{ duration: 0.7, ease }}
        className="relative flex flex-col items-center"
      >
        <div className="relative h-[46vw] max-h-[260px] w-[46vw] max-w-[260px]">
          {/* 外圈刻度 */}
          <svg viewBox="0 0 200 200" className="absolute -inset-[16%] h-[132%] w-[132%]">
            <motion.circle
              cx="100"
              cy="100"
              r="96"
              fill="none"
              stroke="rgb(231 197 138 / 0.5)"
              strokeWidth="0.5"
              initial={{ pathLength: 0, rotate: -90 }}
              animate={{ pathLength: 1 }}
              style={{ transformOrigin: '100px 100px' }}
              transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1] }}
            />
          </svg>
          <LogoMark animate draw={1.6} delay={0.2} className="h-full w-full drop-shadow-[0_0_24px_rgb(204_139_227/0.5)]" />
        </div>
        <div className="mt-10 flex flex-col items-center gap-2 text-center">
          {[
            ['二十四个班级', 2.0, 'text-base md:text-lg text-white/60 tracking-[0.6em]'],
            ['一座冠军奖杯', 2.45, 'text-base md:text-lg text-white/60 tracking-[0.6em]'],
          ].map(([t, d, cls]) => (
            <motion.div
              key={t as string}
              initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.7, delay: d as number, ease }}
              className={`pl-[0.6em] font-display font-black ${cls}`}
            >
              {t}
            </motion.div>
          ))}
          <div className="mt-3 overflow-hidden">
            <motion.div
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, delay: 3.0, ease }}
              className="font-display text-5xl font-black tracking-[0.2em] text-gold-200 md:text-7xl"
            >
              为荣誉而战
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 3.7 }}
            className="anton mt-4 text-sm tracking-[0.5em] text-white/45"
          >
            WUHU CUP · {season.edition}
          </motion.div>
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 text-[11px] tracking-[0.4em] text-white/25"
      >
        点击或按回车跳过
      </motion.div>
    </motion.div>
  )
}
