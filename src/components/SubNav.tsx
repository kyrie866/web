import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { FEATURES } from '../features'
import { goTo, type Tab } from '../tabs'

/** 频道内吸顶小导航：一眼看到这个频道里有哪些玩法，点一下滚过去；滚动时自动高亮当前区块 */
export default function SubNav({ tab }: { tab: Tab }) {
  const items = FEATURES.filter((f) => f.tab === tab)
  const [active, setActive] = useState(items[0]?.id)
  const bar = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf = 0
    const calc = () => {
      raf = 0
      const line = (bar.current?.getBoundingClientRect().bottom ?? 120) + 140
      let cur = items[0]?.id
      for (const f of items) {
        const el = document.getElementById(f.id)
        if (el && el.getBoundingClientRect().top <= line) cur = f.id
      }
      // 到底了就高亮最后一个
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = items[items.length - 1]?.id
      setActive(cur)
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(calc)
    }
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    const t = setTimeout(calc, 300)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  // 当前项滚进可视范围（只横向滚动这一行，不动页面）
  useEffect(() => {
    const r = row.current
    const el = r?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (!r || !el) return
    const left = el.offsetLeft - r.clientWidth / 2 + el.offsetWidth / 2
    r.scrollTo({ left, behavior: 'smooth' })
  }, [active])

  if (items.length < 2) return null
  return (
    <div ref={bar} data-subnav className="sticky z-40" style={{ top: 'var(--hdr, 64px)' }}>
      <div className="border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
        <div ref={row} className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-2.5 md:justify-center md:px-8">
          {items.map((f) => {
            const on = f.id === active
            return (
              <button
                key={f.id}
                data-id={f.id}
                onClick={() => {
                  setActive(f.id)
                  goTo(f.id)
                }}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold tracking-wider transition-colors ${on ? 'on-accent text-white' : 'text-white/55 hover:text-white'}`}
              >
                {on && <motion.span layoutId={`subnav-${tab}`} className="absolute inset-0 -z-10 rounded-full ring-1 ring-white/20" style={{ background: `linear-gradient(135deg, ${f.c1}cc, ${f.c2}99)` }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                  <path d={f.icon} />
                </svg>
                {f.chip}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
