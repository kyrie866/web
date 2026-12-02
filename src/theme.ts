import { useSyncExternalStore } from 'react'
import { getItem, setItem } from './storage'

/** 两套配色：night = 夜场（深紫）· light = 青春活力（浅紫） */
export type Theme = 'night' | 'light'
const KEY = 'wuhu-cup.theme'
const subs = new Set<() => void>()

const read = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'night')

function apply(t: Theme) {
  const el = document.documentElement
  if (t === 'light') el.dataset.theme = 'light'
  else delete el.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#F7F1FF' : '#0B0612')
  setItem(KEY, t)
  subs.forEach((f) => f())
}

/** 切换主题：支持的浏览器上从点击位置圆形扩散 */
export function toggleTheme(e?: { clientX: number; clientY: number }) {
  const next: Theme = read() === 'light' ? 'night' : 'light'
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(next)
  const x = e?.clientX ?? innerWidth - 40
  const y = e?.clientY ?? 36
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const vt = doc.startViewTransition(() => apply(next))
  vt.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}

export function useTheme() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    read,
  )
}

/** 启动时恢复上次的选择（index.html 里也有一份，防止闪烁） */
export function initTheme() {
  if (getItem(KEY) === 'light') apply('light')
}
