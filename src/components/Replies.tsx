import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { teamById } from '../data/league'
import { getItem, setItem } from '../storage'
import { cleanText, precheck, rejectText } from '../lib/cloud'
import ReportButton from './ReportButton'

const NICK_KEY = 'wuhu-cup.nick'
const COLLAPSED = 2

export type Reply = { id: number; nickname: string; content: string; likes: number; created_at: string; reply_to?: string | null; team_id?: string | null }
export type ReplyTarget = { id: number; nickname: string }

export function ago(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000
  if (s < 60) return '刚刚'
  if (s < 3600) return `${Math.floor(s / 60)} 分钟前`
  if (s < 86400) return `${Math.floor(s / 3600)} 小时前`
  const d = new Date(iso)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function Heart({ on, className = 'h-3.5 w-3.5' }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.5 1.1 5.2 3 1.7-1.9 3.2-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" />
    </svg>
  )
}

/** 「回复」小按钮（带回复数） */
export function ReplyButton({ count, active, onClick, disabled }: { count?: number; active?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label="回复"
      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition disabled:opacity-40 ${
        active ? 'bg-nk-500/20 text-nk-200' : 'bg-white/[0.05] text-white/55 hover:text-white'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M4 5h16v11H9l-5 4z" />
      </svg>
      <span className="num font-semibold">{count ? count : '回复'}</span>
    </button>
  )
}

/** 楼中楼：主评论下面的回复列表（默认只露 2 条，可展开） */
export function ReplyList({
  items,
  kind,
  liked,
  disabled,
  focusId,
  onLike,
  onReply,
  onHidden,
}: {
  items: Reply[]
  kind: 'c' | 'p'
  liked: Set<number>
  disabled?: boolean
  /** 刚发的那条：自动展开并高亮 */
  focusId?: number | null
  onLike: (r: Reply) => void
  onReply: (t: ReplyTarget) => void
  onHidden: (id: number) => void
}) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (focusId && items.findIndex((r) => r.id === focusId) >= COLLAPSED) setOpen(true)
  }, [focusId, items])
  if (!items.length) return null
  const shown = open ? items : items.slice(0, COLLAPSED)
  const rest = items.length - COLLAPSED
  return (
    <div className="mt-3 rounded-md bg-white/[0.035] px-3 py-1 ring-1 ring-inset ring-white/[0.05]">
      <ul className="divide-y divide-white/[0.05]">
        <AnimatePresence initial={false}>
          {shown.map((r) => {
            const t = r.team_id ? teamById(r.team_id) : undefined
            return (
              <motion.li
                key={r.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className={`overflow-hidden ${focusId === r.id ? 'reply-flash' : ''}`}
              >
                <div className="py-2">
                  <p className="break-words text-[14px] leading-relaxed text-white/80">
                    {t && <span aria-hidden className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: `hsl(${t.hue} 85% 62%)` }} />}
                    <span className="font-bold text-white/90">{r.nickname}</span>
                    {r.reply_to && (
                      <>
                        <span className="mx-1 text-white/40">回复</span>
                        <span className="font-bold text-nk-300">@{r.reply_to}</span>
                      </>
                    )}
                    <span className="text-white/40">：</span>
                    <span className="whitespace-pre-wrap">{r.content}</span>
                  </p>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-white/35">
                    <span>{ago(r.created_at)}</span>
                    <button
                      onClick={() => onLike(r)}
                      disabled={disabled}
                      aria-label="点赞"
                      className={`flex items-center gap-1 transition ${liked.has(r.id) ? 'text-rose-400' : 'hover:text-white/70'}`}
                    >
                      <Heart on={liked.has(r.id)} className="h-3 w-3" />
                      {r.likes > 0 && <span className="num">{r.likes}</span>}
                    </button>
                    <button onClick={() => onReply({ id: r.id, nickname: r.nickname })} disabled={disabled} className="transition hover:text-white/70 disabled:opacity-40">
                      回复
                    </button>
                    <span className="ml-auto">
                      <ReportButton kind={kind} id={r.id} onHidden={() => onHidden(r.id)} />
                    </span>
                  </div>
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {rest > 0 && (
        <button onClick={() => setOpen((v) => !v)} className="w-full border-t border-white/[0.05] py-2 text-left text-xs font-bold tracking-wider text-nk-300 hover:text-nk-200">
          {open ? '收起回复 ↑' : `展开剩余 ${rest} 条回复 ↓`}
        </button>
      )}
    </div>
  )
}

/** 回复输入框：昵称记在本地，第一次回复时才需要填 */
export function ReplyBox({
  target,
  maxLength,
  onSubmit,
  onCancel,
}: {
  target: ReplyTarget
  maxLength: number
  /** 返回 null 表示成功，否则返回错误原因 */
  onSubmit: (nick: string, text: string) => Promise<string | null>
  onCancel: () => void
}) {
  const [nick, setNick] = useState(() => getItem(NICK_KEY) || '')
  const [editNick, setEditNick] = useState(() => !getItem(NICK_KEY))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!editNick) ref.current?.focus({ preventScroll: true })
  }, [target.id, editNick])

  const send = async () => {
    const n = cleanText(nick)
    const c = cleanText(text)
    if (!n) return setErr('先起个昵称吧')
    if (!c) return setErr('说点什么吧')
    const bad = precheck(n, c)
    if (bad) return setErr(bad)
    setBusy(true)
    setErr(null)
    const e = await onSubmit(n, c).catch((x) => rejectText(x))
    setBusy(false)
    if (e) return setErr(e)
    setItem(NICK_KEY, n)
    setText('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden"
    >
      <div className="mt-3 rounded-md border border-nk-400/40 bg-ink-850/80 p-2.5">
        <div className="mb-1.5 flex items-center gap-2 text-[11px] text-white/45">
          {editNick ? (
            <input
              value={nick}
              maxLength={16}
              onChange={(e) => setNick(e.target.value)}
              placeholder="你的昵称"
              aria-label="昵称"
              className="w-28 rounded border border-white/10 bg-white/[0.04] px-2 py-1 text-xs text-white outline-none placeholder:text-white/30 focus:border-nk-400"
            />
          ) : (
            <span>
              以 <b className="text-white/75">{nick}</b> 的身份
              <button onClick={() => setEditNick(true)} className="ml-1 text-nk-300 underline-offset-2 hover:underline">
                改
              </button>
            </span>
          )}
          <span className="min-w-0 truncate">
            回复 <b className="text-nk-300">@{target.nickname}</b>
          </span>
          <button onClick={onCancel} className="ml-auto shrink-0 px-1 text-white/40 hover:text-white" aria-label="取消回复">
            取消
          </button>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            ref={ref}
            value={text}
            maxLength={maxLength}
            rows={1}
            onChange={(e) => {
              setText(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
              if (e.key === 'Escape') onCancel()
            }}
            placeholder={`回复 ${target.nickname}…`}
            className="block min-h-9 flex-1 resize-none rounded border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[14px] leading-relaxed outline-none placeholder:text-white/30 focus:border-nk-400"
          />
          <button onClick={send} disabled={busy} className="on-accent h-9 shrink-0 rounded bg-nk-500 px-3.5 text-xs font-bold tracking-widest text-white disabled:opacity-40">
            {busy ? '…' : '回复'}
          </button>
        </div>
        <div className="mt-1 flex justify-between text-[11px]">
          <span className="text-rose-400">{err}</span>
          <span className="num text-white/30">
            {text.length}/{maxLength}
          </span>
        </div>
      </div>
    </motion.div>
  )
}
