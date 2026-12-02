import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { teamById, teams } from '../data/league'
import { useLeague } from '../state'
import { getItem, setItem } from '../storage'
import {
  DownError,
  cleanText,
  fetchCommentReplies,
  fetchComments,
  isDown,
  precheck,
  likeComment,
  loadSnapshot,
  onDownChange,
  postComment,
  rejectText,
  replyComment,
  type Comment,
} from '../lib/cloud'
import { MaintenanceBar } from './CheerZone'
import ReportButton from './ReportButton'
import { addMine } from '../lib/mine'
import { rememberMine } from '../lib/notify'
import HotWeek from './HotWeek'
import { Heart, ReplyBox, ReplyButton, ReplyList, ago, type Reply, type ReplyTarget } from './Replies'
import { SectionHeader, Segmented, TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const
const QUICK = ['冲冲冲！', '今天谁是 MVP？', '这球打得太精彩了', '裁判辛苦了', '下一场一定赢！']
const NICK_KEY = 'wuhu-cup.nick'
const LIKED_KEY = 'wuhu-cup.liked'
const COOLDOWN = 20

/** 看台讨论区 */
export default function TalkBoard() {
  const { home } = useLeague()
  const [list, setList] = useState<Comment[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'down'>('idle')
  const [snapAt, setSnapAt] = useState<string | undefined>()
  const sectionRef = useRef<HTMLElement>(null)
  const visible = useRef(false)
  const [sort, setSort] = useState<'new' | 'hot' | 'mine'>('new')
  const [liked, setLiked] = useState<Set<number>>(() => new Set(JSON.parse(getItem(LIKED_KEY) || '[]')))
  const [replies, setReplies] = useState<Record<number, Comment[]>>({})
  const [replying, setReplying] = useState<{ parent: number; target: ReplyTarget } | null>(null)
  const [focus, setFocus] = useState<number | null>(null)

  const toSnapshot = useCallback(async () => {
    const s = await loadSnapshot()
    setSnapAt(s?.at)
    setList((l) => (l.length ? l : (s?.comments ?? [])))
    setState('down')
  }, [])

  const load = useCallback(async () => {
    if (isDown()) return toSnapshot()
    try {
      const server = await fetchComments(60)
      // 点赞数只增不减：本地刚点的赞，服务器还没返回时保留本地值
      setList((prev) => server.map((s) => {
        const p = prev.find((x) => x.id === s.id)
        return p && p.likes > s.likes ? { ...s, likes: p.likes } : s
      }))
      setState('ok')
      // 楼中楼：只拉有回复的主评论
      const ids = server.filter((c) => (c.replies ?? 0) > 0).map((c) => c.id)
      const rs = await fetchCommentReplies(ids).catch(() => null)
      if (rs)
        setReplies((prev) => {
          const g: Record<number, Comment[]> = {}
          for (const r of rs) {
            const old = prev[r.parent_id!]?.find((x) => x.id === r.id)
            ;(g[r.parent_id!] ??= []).push(old && old.likes > r.likes ? { ...r, likes: old.likes } : r)
          }
          return g
        })
    } catch (e) {
      if (e instanceof DownError) toSnapshot()
    }
  }, [toSnapshot])

  // 滚动到讨论区附近才加载；之后只在可见时每 60 秒刷新（省请求）
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting
        if (e.isIntersecting) setState((s) => (s === 'idle' ? (load(), 'loading') : s))
      },
      { rootMargin: '600px 0px' },
    )
    obs.observe(el)
    const t = setInterval(() => document.visibilityState === 'visible' && visible.current && load(), 60000)
    const off = onDownChange((d) => d && toSnapshot())
    return () => {
      obs.disconnect()
      clearInterval(t)
      off()
    }
  }, [load, toSnapshot])

  const like = async (c: { id: number }) => {
    if (liked.has(c.id) || state === 'down') return
    const next = new Set(liked).add(c.id)
    setLiked(next)
    setItem(LIKED_KEY, JSON.stringify([...next].slice(-300)))
    const bump = (x: Comment) => (x.id === c.id ? { ...x, likes: x.likes + 1 } : x)
    setList((l) => l.map(bump))
    setReplies((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.map(bump)])))
    try {
      await likeComment(c.id)
    } catch {
      /* 忽略 */
    }
  }

  const shown = useMemo(() => {
    let l = list
    if (sort === 'mine') l = l.filter((c) => c.team_id && c.team_id === home)
    if (sort === 'hot') l = [...l].sort((a, b) => b.likes - a.likes || b.id - a.id)
    return l
  }, [list, sort, home])

  return (
    <section ref={sectionRef} id="talk" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="THE STANDS" title="看台讨论区" />
      {state === 'down' && <MaintenanceBar at={list.length ? snapAt : undefined} what="发言和点赞" />}

      {list.length >= 4 && <DanmakuStrip list={list} />}
      <HotWeek />

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Composer
          disabled={state === 'down'}
          onPosted={(c) => {
            rememberMine('c', c.id)
            setList((l) => [c, ...l])
            setSort('new')
            setTimeout(load, 1500)
          }}
        />

        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented
              id="talk-sort"
              size="sm"
              value={sort}
              onChange={setSort}
              options={[
                ['new', '最新'],
                ['hot', '最热'],
                ...(home ? ([['mine', '只看主队']] as const) : []),
              ]}
            />
            <span className="num text-xs tracking-widest text-white/40">{list.length} 条留言</span>
          </div>

          {state === 'loading' || state === 'idle' ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-md bg-white/[0.04]" />
              ))}
            </div>
          ) : state === 'down' && list.length === 0 ? (
            <Empty title="看台维护中" sub="留言都还在，防刷升级完成后自动回来" />
          ) : shown.length === 0 ? (
            <Empty title={sort === 'mine' ? '主队看台还空着' : '看台还空着'} sub="来抢沙发，第一个为班级发声！" />
          ) : (
            <motion.ul layout className="columns-1 gap-3 md:columns-2 [&>li]:mb-3">
              <AnimatePresence initial={false}>
                {shown.map((c) => (
                  <CommentCard
                    key={c.id}
                    c={c}
                    liked={liked}
                    disabled={state === 'down'}
                    replies={replies[c.id] ?? []}
                    replying={replying?.parent === c.id ? replying.target : null}
                    focus={focus}
                    onLike={like}
                    onReply={(target) => setReplying((r) => (r?.parent === c.id && r.target.id === target.id ? null : { parent: c.id, target }))}
                    onCancel={() => setReplying(null)}
                    onSend={async (nick, text) => {
                      const target = replying!.target
                      const id = await replyComment(c.id, target.id === c.id ? null : target.id, nick, home ?? null, text)
                      addMine('c', Number(id))
                      const r: Comment = {
                        id,
                        nickname: nick,
                        team_id: home ?? null,
                        content: text,
                        likes: 0,
                        created_at: new Date().toISOString(),
                        parent_id: c.id,
                        reply_to: target.id === c.id ? null : target.nickname,
                      }
                      setReplies((m) => ({ ...m, [c.id]: [...(m[c.id] ?? []), r] }))
                      setList((l) => l.map((x) => (x.id === c.id ? { ...x, replies: (x.replies ?? 0) + 1 } : x)))
                      setFocus(id)
                      setReplying(null)
                      rememberMine('c', c.id, (c.replies ?? 0) + 1)
                      return null
                    }}
                    onHidden={(id) => {
                      if (id === c.id) setList((l) => l.filter((x) => x.id !== c.id))
                      else {
                        setReplies((m) => ({ ...m, [c.id]: (m[c.id] ?? []).filter((x) => x.id !== id) }))
                        setList((l) => l.map((x) => (x.id === c.id ? { ...x, replies: Math.max(0, (x.replies ?? 1) - 1) } : x)))
                      }
                    }}
                  />
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </div>
    </section>
  )
}

function Empty({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="grid min-h-[260px] place-items-center rounded-md border border-dashed border-white/15 text-center">
      <div>
        <svg viewBox="0 0 64 40" className="mx-auto h-12 w-20 text-white/25" fill="none" stroke="currentColor" strokeWidth="1.5">
          {[0, 1, 2].map((r) => (
            <path key={r} d={`M${4 + r * 6} ${34 - r * 11} H${60 - r * 6}`} />
          ))}
          {[0, 1, 2].map((r) => (
            <path key={'v' + r} d={`M${4 + r * 6} ${34 - r * 11} v6 M${60 - r * 6} ${34 - r * 11} v6`} />
          ))}
        </svg>
        <div className="mt-3 font-display text-xl font-black tracking-widest">{title}</div>
        <div className="mt-1 text-sm text-white/45">{sub}</div>
      </div>
    </div>
  )
}

function CommentCard({
  c,
  liked,
  disabled,
  replies,
  replying,
  focus,
  onLike,
  onReply,
  onCancel,
  onSend,
  onHidden,
}: {
  c: Comment
  liked: Set<number>
  disabled: boolean
  replies: Comment[]
  replying: ReplyTarget | null
  focus: number | null
  onLike: (x: { id: number }) => void
  onReply: (t: ReplyTarget) => void
  onCancel: () => void
  onSend: (nick: string, text: string) => Promise<string | null>
  onHidden: (id: number) => void
}) {
  const team = c.team_id ? teamById(c.team_id) : undefined
  const on = liked.has(c.id)
  const count = Math.max(c.replies ?? 0, replies.length)
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease }}
      className="fx-card relative break-inside-avoid overflow-hidden rounded-md border border-white/[0.08] bg-ink-900/70 p-4"
    >
      {team && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: `hsl(${team.hue} 85% 62%)` }} />}
      <div className="flex items-center gap-2.5">
        {team ? (
          <TeamBadge team={team} size={30} />
        ) : (
          <span className="grid h-[30px] w-[30px] place-items-center rounded-[30%] bg-white/[0.06] text-xs text-white/50">观</span>
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-bold tracking-wider">{c.nickname}</div>
          <div className="mt-0.5 text-[11px] tracking-wider text-white/40">
            {team ? `${team.name}球迷` : '路过的观众'} · {ago(c.created_at)}
          </div>
        </div>
      </div>
      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white/85">{c.content}</p>
      <div className="mt-3 flex items-center gap-2">
        <ReportButton kind="c" id={c.id} onHidden={() => onHidden(c.id)} />
        <span className="ml-auto" />
        <ReplyButton count={count} disabled={disabled} active={replying?.id === c.id} onClick={() => onReply({ id: c.id, nickname: c.nickname })} />
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => onLike(c)}
          aria-label="点赞"
          className={`relative flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition ${
            on ? 'bg-rose-500/15 text-rose-400' : 'bg-white/[0.05] text-white/55 hover:text-white'
          }`}
        >
          <motion.span key={String(on)} initial={on ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }} className="grid">
            <Heart on={on} className="h-4 w-4" />
          </motion.span>
          <span className="num font-semibold">{c.likes}</span>
        </motion.button>
      </div>
      <ReplyList items={replies as Reply[]} kind="c" liked={liked} disabled={disabled} focusId={focus} onLike={onLike} onReply={onReply} onHidden={onHidden} />
      <AnimatePresence>{replying && !disabled && <ReplyBox key="box" target={replying} maxLength={140} onSubmit={onSend} onCancel={onCancel} />}</AnimatePresence>
    </motion.li>
  )
}

function Composer({ onPosted, disabled }: { onPosted: (c: Comment) => void; disabled?: boolean }) {
  const { home } = useLeague()
  const [nick, setNick] = useState(() => getItem(NICK_KEY) || '')
  const [team, setTeam] = useState<string>(home ?? '')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [cool, setCool] = useState(0)

  useEffect(() => {
    if (home) setTeam((t) => t || home)
  }, [home])
  useEffect(() => {
    if (cool <= 0) return
    const t = setTimeout(() => setCool((v) => v - 1), 1000)
    return () => clearTimeout(t)
  }, [cool])

  const submit = async () => {
    const n = cleanText(nick)
    const content = cleanText(text)
    if (!n) return setMsg({ ok: false, t: '先起个昵称吧' })
    if (!content) return setMsg({ ok: false, t: '说点什么吧' })
    const bad = precheck(n, content)
    if (bad) return setMsg({ ok: false, t: bad })
    setBusy(true)
    setMsg(null)
    try {
      const id = await postComment(n, team || null, content)
      addMine('c', Number(id))
      setItem(NICK_KEY, n)
      onPosted({ id, nickname: n, team_id: team || null, content, likes: 0, created_at: new Date().toISOString() })
      setText('')
      setCool(COOLDOWN)
      setMsg({ ok: true, t: '发送成功，已上墙！' })
    } catch (e) {
      setMsg({ ok: false, t: rejectText(e) })
      if (/too fast/.test(e instanceof Error ? e.message : '')) setCool(20)
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease }}
      className="relative self-start overflow-hidden border border-white/[0.08] bg-ink-900 p-5 md:p-7 lg:sticky lg:top-24"
    >
      <div className="anton text-sm tracking-[0.3em] text-nk-300">SAY SOMETHING</div>
      <div className="font-display text-2xl font-black tracking-widest">说两句</div>

      <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
        <input
          value={nick}
          maxLength={16}
          onChange={(e) => setNick(e.target.value)}
          placeholder="你的昵称"
          className="min-w-0 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[15px] outline-none placeholder:text-white/30 focus:border-nk-400"
        />
        <select
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          aria-label="支持的班级"
          className="rounded-md border border-white/10 bg-ink-850 px-2 py-2.5 text-sm outline-none focus:border-nk-400"
        >
          <option value="">路过观众</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="relative mt-2">
        <textarea
          id="talk-input"
          value={text}
          maxLength={140}
          rows={4}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submit()}
          placeholder="为主队呐喊、聊聊比赛……"
          className="block w-full resize-none rounded-md border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[15px] leading-relaxed outline-none placeholder:text-white/30 focus:border-nk-400"
        />
        <span className="num pointer-events-none absolute bottom-2 right-3 text-xs text-white/35">{text.length}/140</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            onClick={() => setText((t) => (t ? `${t} ${q}` : q).slice(0, 140))}
            className="rounded-full bg-white/[0.05] px-3 py-1 text-xs tracking-wider text-white/65 ring-1 ring-white/10 transition hover:bg-nk-500/20 hover:text-white"
          >
            {q}
          </button>
        ))}
      </div>

      <button
        onClick={submit}
        disabled={busy || cool > 0 || disabled}
        className="fx-haptic cut on-accent mt-5 flex min-h-12 w-full items-center justify-center gap-2 bg-gradient-to-r from-nk-500 to-nk-700 font-black tracking-[0.2em] text-white transition disabled:opacity-50"
      >
        {disabled ? '维护中，暂不能发言' : busy ? '发送中…' : cool > 0 ? `${cool} 秒后可再发` : '发送上墙 →'}
      </button>

      <div className="mt-3 h-5 text-sm">
        <AnimatePresence mode="wait">
          {msg && (
            <motion.span key={msg.t} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={msg.ok ? 'text-emerald-400' : 'text-rose-400'}>
              {msg.t}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-white/35">文明观赛，理性发言。留言公开展示，不当言论会被管理员隐藏。</p>
    </motion.div>
  )
}

/** 弹幕条：最近留言从右往左飘过 */
function DanmakuStrip({ list }: { list: Comment[] }) {
  const items = list.slice(0, 16)
  const line = [...items, ...items]
  return (
    <div aria-hidden className="relative mb-8 overflow-hidden rounded-md border border-white/[0.06] bg-white/[0.02] py-3 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="marquee flex w-max gap-3 [animation-duration:60s]">
        {line.map((c, i) => {
          const t = c.team_id ? teamById(c.team_id) : undefined
          return (
            <span key={i} className="flex items-center gap-2 whitespace-nowrap rounded-full bg-white/[0.05] px-3 py-1 text-sm">
              {t && <span className="h-2 w-2 rounded-full" style={{ background: `hsl(${t.hue} 85% 62%)` }} />}
              <span className="text-white/45">{c.nickname}：</span>
              <span className="text-white/85">{c.content.length > 24 ? c.content.slice(0, 24) + '…' : c.content}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
