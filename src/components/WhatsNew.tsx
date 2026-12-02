import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { getItem, setItem } from '../storage'
import { goTo, useTab, type Tab } from '../tabs'
import { openFeatureMenu } from './FeatureMenu'
import { CARDS_LIVE } from '../flags'

/**
 * 新功能提醒：
 * - 每个版本首次打开弹一次介绍卡片
 * - 还没逛过的频道在底部栏 / 顶部导航上挂 NEW，顶部横条引导过去，逛过就消失
 */
const VER = CARDS_LIVE ? 'v7' : 'v4'
const SEEN_MODAL = `wuhu-cup.whatsnew.${VER}`
/** 频道 → 「逛过」的存储键（沿用 v3 的竞猜键，逛过的人不用再看一次） */
const SEEN_TAB: Partial<Record<Tab, string>> = {
  ...(CARDS_LIVE ? { cards: 'wuhu-cup.whatsnew.v5.cards' } : {}),
  stands: 'wuhu-cup.whatsnew.v4.stands',
  play: 'wuhu-cup.whatsnew.v3.play',
}

const seen: Partial<Record<Tab, boolean>> = {}
for (const [t, k] of Object.entries(SEEN_TAB)) seen[t as Tab] = getItem(k) === '1'
let snap = { ...seen }
const subs = new Set<() => void>()
function markSeen(tab: Tab) {
  const k = SEEN_TAB[tab]
  if (!k || seen[tab]) return
  seen[tab] = true
  snap = { ...seen }
  setItem(k, '1')
  subs.forEach((f) => f())
}
/** 还没逛过的频道（挂 NEW） */
export function useNewTabs(): Partial<Record<Tab, boolean>> {
  const s = useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => snap,
  )
  const out: Partial<Record<Tab, boolean>> = {}
  for (const t of Object.keys(SEEN_TAB) as Tab[]) out[t] = !s[t]
  return out
}
/** 兼容旧调用：有任何频道没逛过 */
export function useShowNew() {
  const n = useNewTabs()
  return Object.values(n).some(Boolean)
}

let openModal: (() => void) | null = null
/** 重新打开新功能介绍 */
export const showWhatsNew = () => openModal?.()

const ITEMS_V5 = [
  { to: 'predict', tag: 'ACCOUNT', title: '虎币不再丢', desc: '微信里和浏览器里虎币不一样？在虎币旁边点「换手机 / 浏览器不丢虎币」绑个账号，在哪都能找回', c1: '#10b981', c2: '#6ee7b7', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
  { to: 'cards', tag: 'NEW · CARDS', title: '五虎卡包', desc: '普通包每天首包免费，非保底卡位有机会抽到动画卡。150 虎币的传奇单卡包必出一张传奇。', c1: '#7c3aed', c2: '#f7d774', icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8l1.5 3 3 .4-2.2 2 .6 3-2.9-1.6-2.9 1.6.6-3-2.2-2 3-.4z' },
  { to: 'lineup', tag: 'LINEUP', title: '我的五虎阵容', desc: '选 5 张卡组阵容，卡上的班级每赢一场你就得分，决赛日揭晓首席经理', c1: '#0ea5e9', c2: '#a855f7', icon: 'M4 20h16M6 16l2-8 4 5 4-5 2 8' },
  { to: 'ratings', tag: 'STAR CARDS', title: '球星卡 · 评分', desc: '新增付鸿茁、李茂嘉、汪奇，6 位球星直接点星打分、写短评', c1: '#ec4899', c2: '#f9a8d4', icon: 'M4 19h16M7 16V9M12 16V5M17 16v-4' },
  { to: 'predict', tag: '虎币', title: '竞猜赢虎币', desc: '押对按彩池分虎币，每天签到 +50，虎币拿来开卡包', c1: '#f59e0b', c2: '#fde68a', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 2-3 1-3 2 1.3 1.8 3 1.8 3-.8 3-1.8M12 6v12' },
  { to: 'cheer', tag: 'CHEER', title: '为班级打 CALL', desc: '刷票一律作废，真实人气才算数', c1: '#d946ef', c2: '#f0abfc', icon: 'M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14' },
]
const ITEMS_V4 = [
  { to: 'cheer', tag: 'CHEER', title: '为班级打 CALL', desc: '人气票在底部「加油评论」频道最上面。狂点为主队加油，冲上全校人气榜第一', c1: '#d946ef', c2: '#f0abfc', icon: 'M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14' },
  { to: 'ratings', tag: 'STAR CARDS', title: '球星卡 · 评分', desc: '康睿、娄家皓、杨轩雨的球星卡上线，点卡就能打分写短评', c1: '#ec4899', c2: '#f9a8d4', icon: 'M4 19h16M7 16V9M12 16V5M17 16v-4' },
  { to: 'talk', tag: 'THE STANDS', title: '看台评论', desc: '和全校一起聊比赛，可以回复别人、删自己的评论；有人回你会亮红点', c1: '#0ea5e9', c2: '#7dd3fc', icon: 'M4 4h16v11H9l-5 4zM8 9h8M8 12h5' },
  { to: 'menu', tag: 'MENU', title: '「全部」菜单', desc: '底部栏最右边的「全部」，所有玩法一眼看全，点一下直达', c1: '#6366f1', c2: '#a5b4fc', icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  { to: 'predict', tag: '虎币', title: '虎币竞猜', desc: '每人 100 虎币，每天签到 +50。押对按彩池分走所有人的虎币，冷门押中直接暴富', c1: '#f59e0b', c2: '#fde68a', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 2-3 1-3 2 1.3 1.8 3 1.8 3-.8 3-1.8M12 6v12' },
  { to: 'allstar', tag: 'ALL-STAR', title: '全明星投票', desc: '提名你心中的球星，高一、高二各选首发五虎', c1: '#a855c8', c2: '#f3ddae', icon: 'M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z' },
]
const ITEMS = CARDS_LIVE ? ITEMS_V5 : ITEMS_V4

export default function WhatsNew() {
  const [open, setOpen] = useState(false)
  const tab = useTab()
  useEffect(() => {
    openModal = () => setOpen(true)
    if (getItem(SEEN_MODAL) !== '1') {
      const t = setTimeout(() => setOpen(true), 1200)
      return () => clearTimeout(t)
    }
  }, [])
  useEffect(() => {
    // 停留 1.5 秒才算逛过，避免一闪而过就把 NEW 清掉
    const t = setTimeout(() => markSeen(tab), 1500)
    return () => clearTimeout(t)
  }, [tab])
  useEffect(() => {
    if (!open) return
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
    }
  }, [open])
  const close = () => {
    setOpen(false)
    setItem(SEEN_MODAL, '1')
  }
  const go = (to: string) => {
    close()
    setTimeout(() => (to === 'menu' ? openFeatureMenu() : goTo(to)), 220)
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scope-dark fixed inset-0 z-[90] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="新功能上线" data-lenis-prevent>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={close} />
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="relative flex max-h-[90svh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-ink-900 text-white ring-1 ring-white/10 sm:rounded-3xl"
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-nk-500 via-nk-700 to-ink-900 px-6 pb-6 pt-7">
              <span aria-hidden className="anton absolute -right-3 -top-6 text-[120px] leading-none text-white/10">{CARDS_LIVE ? 'CARDS' : 'CALL'}</span>
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15, type: 'spring' }} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-black tracking-[0.25em]">
                <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-gold-300" /> NEW
              </motion.div>
              <div className="mt-3 font-display text-3xl font-black tracking-widest">{CARDS_LIVE ? '五虎卡牌上线' : '人气票 · 评论在这'}</div>
              <p className="mt-1 text-sm text-white/80">{CARDS_LIVE ? '虎币能开卡包了：抽卡、升星、组阵容、冲排行' : '「加油评论」有了专属频道，所有玩法点一下直达'}</p>
              <button onClick={close} aria-label="关闭" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/25 text-white/90">
                ✕
              </button>
            </div>
            <ul className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
              {ITEMS.map((it, i) => (
                <motion.li key={it.title} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.07 }}>
                  <button onClick={() => go(it.to)} className="group flex w-full items-center gap-3 rounded-2xl bg-white/[0.05] p-3 text-left ring-1 ring-white/[0.08] transition hover:bg-white/[0.09] active:scale-[0.98]">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: `linear-gradient(135deg, ${it.c1}, ${it.c2})` }}>
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
                        <path d={it.icon} />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="anton block text-[10px] tracking-[0.3em]" style={{ color: it.c2 }}>
                        {it.tag}
                      </span>
                      <span className="block font-display text-base font-black tracking-wider">{it.title}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-white/60">{it.desc}</span>
                    </span>
                    <span className="shrink-0 text-white/40 transition group-hover:translate-x-1 group-hover:text-white">→</span>
                  </button>
                </motion.li>
              ))}
            </ul>
            <div className="border-t border-white/[0.06] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button onClick={() => go(CARDS_LIVE ? 'cards' : 'cheer')} className="fx-haptic on-accent w-full rounded-full bg-gradient-to-r from-rose-500 via-nk-500 to-nk-700 py-3.5 font-black tracking-[0.25em] text-white shadow-lg">
                {CARDS_LIVE ? '去开第一包 →' : '先去给班级打 CALL →'}
              </button>
              <p className="mt-2 text-center text-[11px] text-white/40">以后点底部栏「全部」，所有玩法都能找到</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 顶部「新功能」横条：有没逛过的频道就引导过去（在导航栏下面） */
const BANNER: Partial<Record<Tab, { text: string; cta: string }>> = {
  ...(CARDS_LIVE ? { cards: { text: '五虎卡牌上线：虎币开卡包、组阵容', cta: '去开包' } } : {}),
  stands: { text: '人气票、评论都在「加油评论」', cta: '去看看' },
  play: { text: '虎币竞猜上线：每天签到 +50，押对分彩池', cta: '去玩' },
}
export function NewBanner() {
  const fresh = useNewTabs()
  const tab = useTab()
  const target = (Object.keys(BANNER) as Tab[]).find((t) => fresh[t] && t !== tab)
  if (!target) return null
  const b = BANNER[target]!
  return (
    <motion.button
      key={target}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      onClick={() => goTo(target)}
      className="scope-dark relative block w-full overflow-hidden bg-gradient-to-r from-rose-500 via-nk-600 to-nk-500 text-white"
    >
      <span className="mx-auto flex max-w-7xl items-center gap-2 px-5 py-2 text-[13px] font-bold tracking-wider md:px-8">
        <span className="anton shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] tracking-[0.2em] text-rose-600">NEW</span>
        <span className="min-w-0 flex-1 truncate text-left">{b.text}</span>
        <span className="shrink-0 rounded-full bg-black/20 px-2.5 py-0.5 text-xs">{b.cta} →</span>
      </span>
    </motion.button>
  )
}
