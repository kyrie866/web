import { motion } from 'motion/react'
import { useEffect } from 'react'
import { TABS, goTo, useTab, type Tab } from '../tabs'
import { markSeen, startNotify, useDots } from '../lib/notify'
import { useNewTabs } from './WhatsNew'
import { openFeatureMenu } from './FeatureMenu'

/** 各频道红点数：看台 = 我的留言新回复，互动 = 我的短评新回复 */
export function useTabDots(): Partial<Record<Tab, number>> {
  const d = useDots()
  return { stands: d.c, play: d.p }
}

/** 进入频道几秒后把对应回复标为已读 */
export function useSeenOnTab() {
  const tab = useTab()
  useEffect(() => {
    startNotify()
    const k = tab === 'stands' ? 'c' : tab === 'play' ? 'p' : null
    if (!k) return
    const t = setTimeout(() => markSeen(k), 4000)
    return () => clearTimeout(t)
  }, [tab])
}

/** 手机底部频道栏 */
export default function TabBar() {
  const tab = useTab()
  const dots = useTabDots()
  const fresh = useNewTabs()
  useSeenOnTab()
  const inMenu = TABS.some((t) => t.desktopOnly && t.id === tab)
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-ink-950/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="频道">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.filter((t) => !t.desktopOnly).map((t) => {
          const on = t.id === tab
          const n = dots[t.id] ?? 0
          return (
            <li key={t.id}>
              <button onClick={() => goTo(t.id)} aria-current={on ? 'page' : undefined} className="relative flex h-16 w-full flex-col items-center justify-center gap-1">
                {on && <motion.span layoutId="tabbar-pill" className="absolute inset-x-3 inset-y-2 -z-10 rounded-2xl bg-nk-500/15 ring-1 ring-nk-400/30" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <motion.span
                  className="relative"
                  initial={false}
                  animate={on ? { scale: [1, 1.28, 1], y: [0, -4, 0], rotate: [0, -8, 0] } : { scale: 1, y: 0, rotate: 0 }}
                  transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
                >
                  <svg viewBox="0 0 24 24" className={`h-6 w-6 transition-colors ${on ? 'text-nk-300' : 'text-white/45'}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                    <path d={t.icon} />
                  </svg>
                  {fresh[t.id] && n === 0 && (
                    <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }} className="anton absolute -right-5 -top-2 rounded bg-rose-500 px-1 text-[9px] leading-[14px] tracking-wider text-white">
                      NEW
                    </motion.span>
                  )}
                  {n > 0 && <span className="num absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{n > 9 ? '9+' : n}</span>}
                </motion.span>
                <span className={`text-[11px] font-bold tracking-widest ${on ? 'text-white' : 'text-white/50'}`}>{t.short}</span>
              </button>
            </li>
          )
        })}
        <li>
          <button onClick={openFeatureMenu} className="relative flex h-16 w-full flex-col items-center justify-center gap-1" aria-label="全部功能">
            {inMenu && <span className="absolute inset-x-3 inset-y-2 -z-10 rounded-2xl bg-nk-500/15 ring-1 ring-nk-400/30" />}
            <svg viewBox="0 0 24 24" className={`h-6 w-6 ${inMenu ? 'text-nk-300' : 'text-white/45'}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
              <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
              <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
              <circle cx="16.75" cy="16.75" r="3.4" />
            </svg>
            <span className={`text-[11px] font-bold tracking-widest ${inMenu ? 'text-white' : 'text-white/50'}`}>全部</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
