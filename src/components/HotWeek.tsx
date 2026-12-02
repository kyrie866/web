import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { stars } from '../data/league'
import { fetchHotWeek, type HotItem } from '../lib/cloud'

const ease = [0.16, 1, 0.3, 1] as const
const MEDAL = ['#f3ddae', '#d9dde6', '#e0a477']

/** 本周神评：近 7 天点赞最多的看台留言 + 球员短评（各取前 3，合并后取前 3） */
export default function HotWeek() {
  const [list, setList] = useState<HotItem[]>([])
  useEffect(() => {
    let alive = true
    fetchHotWeek()
      .then((l) => alive && setList([...l].sort((a, b) => b.likes - a.likes).slice(0, 3)))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  if (!list.length) return null
  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-gold-300" fill="currentColor"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" /></svg>
        <span className="font-display text-lg font-black tracking-[0.2em]">本周神评</span>
        <span className="text-xs tracking-wider text-white/40">近 7 天点赞最多</span>
      </div>
      <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {list.map((h, i) => {
          const who = h.kind === 'p' ? stars.find((s) => s.id === h.player_id)?.name : null
          return (
            <motion.div
              key={h.kind + h.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08, ease }}
              className="fx-card relative w-[80%] shrink-0 snap-start overflow-hidden rounded-xl border bg-ink-900/80 p-4 md:w-auto"
              style={{ borderColor: `${MEDAL[i]}55` }}
            >
              <span aria-hidden className="anton absolute -right-1 -top-3 text-6xl" style={{ color: `${MEDAL[i]}22` }}>
                {i + 1}
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="num rounded px-1.5 py-0.5 font-bold text-ink-950" style={{ background: MEDAL[i] }}>
                  No.{i + 1}
                </span>
                <span className="font-bold text-white/80">{h.nickname}</span>
                <span className="text-white/35">{who ? `评 ${who}` : '看台'}</span>
              </div>
              <p className="mt-2 line-clamp-3 break-words text-[15px] leading-relaxed text-white/90">{h.content}</p>
              <div className="mt-2 flex items-center gap-1 text-xs font-bold text-rose-400">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.5 1.1 5.2 3 1.7-1.9 3.2-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" /></svg>
                <span className="num">{h.likes}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
