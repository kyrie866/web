import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { FEATURES } from '../features'
import { TABS, goTo } from '../tabs'
import { showWhatsNew } from './WhatsNew'

let opener: (() => void) | null = null
/** 打开「全部功能」菜单 */
export const openFeatureMenu = () => opener?.()

/** 全部功能：像手机桌面一样一眼看全所有玩法，点一下直达 */
export default function FeatureMenu() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    opener = () => setOpen(true)
    return () => {
      opener = null
    }
  }, [])
  useEffect(() => {
    if (!open) return
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
      removeEventListener('keydown', esc)
    }
  }, [open])
  const go = (id: string) => {
    setOpen(false)
    setTimeout(() => goTo(id), 180)
  }
  let n = 0
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scope-dark fixed inset-0 z-[85] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="全部功能" data-lenis-prevent>
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ y: 80, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative flex max-h-[88svh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-ink-900 text-white ring-1 ring-white/10 sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-5">
              <div>
                <div className="anton text-xs tracking-[0.3em] text-nk-300">EVERYTHING</div>
                <div className="font-display text-2xl font-black tracking-widest">全部功能</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="关闭" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-white/80">
                ✕
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-5 pt-2">
              {TABS.map((t) => {
                const list = FEATURES.filter((f) => f.tab === t.id)
                return (
                  <div key={t.id}>
                    <button onClick={() => go(t.id)} className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-white/45 hover:text-white">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={t.icon} /></svg>
                      {t.label}
                    </button>
                    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {list.map((f) => {
                        const i = n++
                        return (
                          <motion.li key={f.id} initial={{ opacity: 0, y: 14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.06 + i * 0.03, type: 'spring', stiffness: 420, damping: 26 }}>
                            <button onClick={() => go(f.id)} className="group flex h-full w-full flex-col items-center gap-1.5 rounded-2xl bg-white/[0.04] px-1 pb-2.5 pt-3 text-center ring-1 ring-white/[0.06] transition hover:bg-white/[0.08]">
                              <span className="grid h-12 w-12 place-items-center rounded-2xl shadow-lg transition group-hover:-translate-y-0.5" style={{ background: `linear-gradient(135deg, ${f.c1}, ${f.c2})` }}>
                                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
                                  <path d={f.icon} />
                                </svg>
                              </span>
                              <span className="text-[13px] font-bold tracking-wider">{f.title}</span>
                              <span className="line-clamp-2 px-1 text-[10px] leading-tight text-white/45">{f.desc}</span>
                            </button>
                          </motion.li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>
            <div className="shrink-0 border-t border-white/[0.06] px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                onClick={() => {
                  setOpen(false)
                  setTimeout(showWhatsNew, 200)
                }}
                className="w-full rounded-full bg-white/[0.06] py-2.5 text-sm font-bold tracking-widest text-white/70 hover:text-white"
              >
                看看最近更新了什么
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
