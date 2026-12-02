/**
 * 频道（页面分区）：功能变多以后，一屏一屏往下翻太乱，按用途分成 4 个频道。
 * 地址栏用 #/play 这种形式；旧的区块锚点（#talk、#ratings…）会自动跳到所在频道再滚动过去。
 */
import { useSyncExternalStore } from 'react'
import { CARDS_LIVE } from './flags'

export type Tab = 'game' | 'play' | 'cards' | 'stands' | 'honor' | 'senior'

const ALL_TABS: { id: Tab; label: string; short: string; icon: string; desktopOnly?: boolean }[] = [
  { id: 'game', label: '赛事', short: '赛事', icon: 'M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z' },
  { id: 'play', label: '竞猜 · 投票', short: '竞猜投票', icon: 'M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z' },
  { id: 'cards', label: '五虎卡牌', short: '卡牌', icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8l1.5 3 3 .4-2.2 2 .6 3-2.9-1.6-2.9 1.6.6-3-2.2-2 3-.4z' },
  { id: 'stands', label: '加油 · 评论', short: '加油评论', icon: 'M4 4h16v11H9l-5 4zM8 9h8M8 12h5' },
  { id: 'honor', label: '荣誉殿堂', short: '荣誉', desktopOnly: CARDS_LIVE, icon: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4' },
  { id: 'senior', label: '高三传承', short: '高三传承', desktopOnly: true, icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 15h8M9 8h6M9 11h6' },
]
export const TABS = ALL_TABS.filter((t) => CARDS_LIVE || t.id !== 'cards')

/** 每个区块属于哪个频道 */
export const SECTION_TAB: Record<string, Tab> = {
  top: 'game',
  my: 'game',
  recent: 'game',
  schedule: 'game',
  bracket: 'game',
  predict: 'play',
  champion: 'play',
  allstar: 'play',
  ratings: 'play',
  ...(CARDS_LIVE ? { cards: 'cards', lineup: 'cards', collection: 'cards', 'card-board': 'cards' } : {}),
  cheer: 'stands',
  talk: 'stands',
  sideline: 'stands',
  legacy: 'honor',
  'senior-legacy': 'senior',
  leaders: 'honor',
}

const isTab = (s: string): s is Tab => TABS.some((t) => t.id === s)

function fromHash(): { tab: Tab; target?: string } {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  if (isTab(h)) return { tab: h }
  if (SECTION_TAB[h]) return { tab: SECTION_TAB[h], target: h }
  return { tab: 'game' }
}

let state = fromHash()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

function scrollToId(id: string | undefined) {
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: number | HTMLElement, o?: object) => void } }).__lenis
  if (!id || id === 'top') {
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else scrollTo({ top: 0 })
    return
  }
  let tries = 0
  let fixes = 0
  const go = () => {
    const el = document.getElementById(id)
    if (el) {
      // 固定顶栏 + 频道内小导航会盖住区块顶部：让区块内容（去掉自身上边距）正好露在它们下面
      const hdr = document.querySelector('header')?.getBoundingClientRect().height ?? 64
      const sub = document.querySelector('[data-subnav]')?.getBoundingClientRect().height ?? 0
      const pad = Math.min(parseFloat(getComputedStyle(el).paddingTop) || 0, 120)
      const offset = Math.min(0, pad - hdr - sub - 16)
      if (lenis) lenis.scrollTo(el, { offset })
      else scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset, behavior: 'smooth' })
      // 滚动途中上面的区块可能还在加载、把目标顶下去 → 停下后再校正一次
      if (fixes++ < 2)
        setTimeout(() => {
          const top = el.getBoundingClientRect().top
          if (Math.abs(top + offset) > 40 && scrollY + innerHeight < document.documentElement.scrollHeight - 4) go()
        }, 1300)
    } else if (tries++ < 30) setTimeout(go, 50)
  }
  requestAnimationFrame(go)
}

/** 跳到频道或某个区块 */
export function goTo(target: string) {
  const tab: Tab | undefined = isTab(target) ? target : SECTION_TAB[target]
  if (!tab) return
  const changed = tab !== state.tab
  state = { tab, target: isTab(target) ? undefined : target }
  history.replaceState(null, '', `#/${tab}`)
  emit()
  if (changed && isTab(target)) scrollToId('top')
  else scrollToId(state.target)
}

export function useTab() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state.tab,
  )
}

let installed = false
/** 接管页面内所有 #锚点 链接：先切频道再滚动 */
export function installAnchorRouting() {
  if (installed) return
  installed = true
  addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!a) return
      const id = a.getAttribute('href')!.replace(/^#\/?/, '')
      if (!isTab(id) && !SECTION_TAB[id]) return
      e.preventDefault()
      e.stopPropagation()
      goTo(id)
    },
    true,
  )
  addEventListener('hashchange', () => {
    const s = fromHash()
    if (s.tab !== state.tab || s.target) goTo(s.target ?? s.tab)
  })
  // 首次打开带区块锚点（如分享出去的 #talk）
  if (state.target) setTimeout(() => scrollToId(state.target), 400)
}
