import { useState } from 'react'
import { getItem, setItem } from '../storage'
import { reportItem } from '../lib/cloud'
import { removeMine, useIsMine } from '../lib/mine'

const KEY = 'wuhu-cup.reported'

/** 举报按钮；自己发的评论显示成「删除」 */
export default function ReportButton({ kind, id, onHidden }: { kind: 'c' | 'p' | 'a'; id: number; onHidden?: () => void }) {
  const mine = useIsMine(kind, id)
  if (mine && kind !== 'a') return <DeleteButton kind={kind} id={id} onDeleted={onHidden} />
  return <Report kind={kind} id={id} onHidden={onHidden} />
}

/** 删除自己的评论：点一次变成「确认删除？」，再点才删 */
function DeleteButton({ kind, id, onDeleted }: { kind: 'c' | 'p'; id: number; onDeleted?: () => void }) {
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  return (
    <button
      disabled={busy}
      onClick={async (e) => {
        e.stopPropagation()
        if (!confirm) {
          setConfirm(true)
          setErr(false)
          setTimeout(() => setConfirm(false), 3000)
          return
        }
        setBusy(true)
        try {
          if (await removeMine(kind, id)) onDeleted?.()
          else setErr(true)
        } catch {
          setErr(true)
        } finally {
          setBusy(false)
          setConfirm(false)
        }
      }}
      className={`inline-flex items-center gap-1 text-[11px] tracking-wider transition-colors ${confirm ? 'text-rose-400' : 'text-white/40 hover:text-rose-300'}`}
      title="删除我发的这条"
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
      {busy ? '删除中…' : err ? '没删掉，再试一次' : confirm ? '确认删除？' : '删除'}
    </button>
  )
}

/** 举报：点一次变成「确认举报？」，再点才提交；同一条只能举报一次 */
function Report({ kind, id, onHidden }: { kind: 'c' | 'p' | 'a'; id: number; onHidden?: () => void }) {
  const k = `${kind}${id}`
  const [done, setDone] = useState(() => (JSON.parse(getItem(KEY) || '[]') as string[]).includes(k))
  const [confirm, setConfirm] = useState(false)
  if (done) return <span className="text-[11px] text-white/30">已举报</span>
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation()
        if (!confirm) {
          setConfirm(true)
          setTimeout(() => setConfirm(false), 3000)
          return
        }
        setDone(true)
        const list = JSON.parse(getItem(KEY) || '[]') as string[]
        setItem(KEY, JSON.stringify([...list, k].slice(-300)))
        try {
          if (await reportItem(kind, id)) onHidden?.()
        } catch {
          /* 忽略 */
        }
      }}
      className={`text-[11px] tracking-wider transition-colors ${confirm ? 'text-rose-400' : 'text-white/30 hover:text-white/60'}`}
      title="辱骂、人身攻击、刷屏、泄露隐私的内容可以举报，5 人举报后自动隐藏"
    >
      {confirm ? '确认举报？' : '举报'}
    </button>
  )
}
