import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { fetchComments, type Comment } from '../lib/cloud'
import { teamById, teamColor } from '../data/league'
import { goTo } from '../tabs'
import { ago } from './Replies'

const ease = [0.16, 1, 0.3, 1] as const

/** 打开看台并把光标放进留言框 */
export function startComment() {
  goTo('talk')
  setTimeout(() => {
    const el = document.getElementById('talk-input') as HTMLTextAreaElement | null
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el.focus({ preventScroll: true })
  }, 700)
}

/** 首页「看台正在聊」：最新留言滚动条 + 说两句入口，让评论区不用去找 */
export default function HomeBuzz({ today }: { today?: number }) {
  const [list, setList] = useState<Comment[] | null>(null)
  useEffect(() => {
    let alive = true
    const load = () =>
      fetchComments(14)
        .then((r) => alive && setList(r.filter((c) => c.content.trim())))
        .catch(() => alive && setList((l) => l ?? []))
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 60000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])

  const items = list ?? []
  // 少于 4 条时不滚动，直接排开
  const rolling = items.length >= 4
  const row = rolling ? [...items, ...items] : items

  return (
    <section className="relative mx-auto max-w-7xl px-5 pt-8 md:px-8 md:pt-10" aria-label="看台正在聊">
      <div className="fx-card overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08]">
        <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-4 md:px-5">
          <button onClick={() => goTo('talk')} className="flex min-w-0 items-center gap-2 text-left">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-400" />
            </span>
            <span className="font-display text-lg font-black tracking-widest">看台正在聊</span>
            {today ? <span className="num shrink-0 rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-bold text-sky-400">今天 +{today}</span> : null}
          </button>
          <button onClick={() => goTo('talk')} className="shrink-0 text-sm font-bold tracking-wider text-white/55 hover:text-white">
            全部 →
          </button>
        </div>

        <div className="relative py-3" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)' }}>
          {list === null ? (
            <div className="flex gap-3 px-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[74px] w-60 shrink-0 animate-pulse rounded-xl bg-white/[0.05]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-3 text-sm text-white/50 md:px-5">还没人说话，来抢沙发 →</div>
          ) : (
            <div className={`flex w-max ${rolling ? 'marquee' : 'gap-3 px-4'}`} style={rolling ? { animationDuration: `${items.length * 5}s` } : undefined}>
              {row.map((c, i) => {
                const t = c.team_id ? teamById(c.team_id) : undefined
                return (
                  <button
                    key={`${c.id}-${i}`}
                    onClick={() => goTo('talk')}
                    aria-hidden={i >= items.length || undefined}
                    tabIndex={i >= items.length ? -1 : undefined}
                    className={`flex w-60 shrink-0 flex-col gap-1 rounded-xl ${rolling ? 'mr-3' : ''} bg-white/[0.05] px-3.5 py-2.5 text-left ring-1 ring-white/[0.06] transition hover:bg-white/[0.09] md:w-72`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] text-white/45">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: t ? teamColor(t, 62) : 'currentColor' }} />
                      <span className="truncate font-bold text-white/70">{c.nickname || '路过观众'}</span>
                      {t && <span className="shrink-0">{t.name}</span>}
                      <span className="ml-auto shrink-0">{ago(c.created_at)}</span>
                    </span>
                    <span className="line-clamp-2 text-[13px] leading-snug text-white/85">{c.content}</span>
                    {(c.likes > 0 || (c.replies ?? 0) > 0) && (
                      <span className="num flex gap-3 text-[11px] text-white/40">
                        {c.likes > 0 && <span>♥ {c.likes}</span>}
                        {(c.replies ?? 0) > 0 && <span>{c.replies} 条回复</span>}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex gap-2 px-4 pb-4 md:px-5">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={startComment}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease }}
            className="on-accent flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-nk-500 text-sm font-black tracking-[0.2em] text-white shadow-lg shadow-sky-500/20"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"><path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" /></svg>
            我也说两句
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => goTo('cheer')}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.08, ease }}
            className="on-accent flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-rose-500 text-sm font-black tracking-[0.2em] text-white shadow-lg shadow-fuchsia-500/20"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"><path d="M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8" /></svg>
            给班级打 CALL
          </motion.button>
        </div>
      </div>
    </section>
  )
}
