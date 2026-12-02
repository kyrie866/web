/**
 * 全站动效（苹果风的「跟手」感）：
 * - .fx-card：卡片上一团柔光跟着鼠标 / 手指走
 * - .fx-magnet：主要按钮被鼠标轻轻「吸」过去
 * - .fx-haptic 和底部频道栏：安卓手机点按时轻震一下
 * 所有按钮按下时的弹性缩放在 index.css（:active + scale）
 * 系统开了「减少动态效果」时全部不启用
 */
let installed = false

export function installFx() {
  if (installed || typeof window === 'undefined') return
  installed = true
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  let raf = 0
  let ev: PointerEvent | null = null
  let card: HTMLElement | null = null
  let mag: HTMLElement | null = null

  const off = (el: HTMLElement | null) => el?.style.setProperty('--fx-a', '0')
  const unmag = (el: HTMLElement | null) => {
    el?.style.setProperty('--tx', '0px')
    el?.style.setProperty('--ty', '0px')
  }

  const apply = () => {
    raf = 0
    const e = ev
    if (!e) return
    const t = e.target as Element | null
    const c = (t?.closest?.('.fx-card') as HTMLElement | null) ?? null
    if (card && card !== c) off(card)
    card = c
    if (c) {
      const r = c.getBoundingClientRect()
      c.style.setProperty('--mx', `${e.clientX - r.left}px`)
      c.style.setProperty('--my', `${e.clientY - r.top}px`)
      c.style.setProperty('--fx-a', '1')
    }
    if (e.pointerType === 'mouse') {
      const m = (t?.closest?.('.fx-magnet') as HTMLElement | null) ?? null
      if (mag && mag !== m) unmag(mag)
      mag = m
      if (m) {
        const r = m.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        const k = 0.22
        m.style.setProperty('--tx', `${Math.max(-10, Math.min(10, dx * k))}px`)
        m.style.setProperty('--ty', `${Math.max(-8, Math.min(8, dy * k))}px`)
      }
    }
  }
  const onMove = (e: PointerEvent) => {
    ev = e
    if (!raf) raf = requestAnimationFrame(apply)
  }
  const onUp = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return
    const c = card
    setTimeout(() => off(c), 280)
  }

  addEventListener('pointermove', onMove, { passive: true })
  addEventListener('pointerdown', onMove, { passive: true })
  addEventListener('pointerup', onUp, { passive: true })
  addEventListener('pointercancel', onUp, { passive: true })
  document.addEventListener('mouseleave', () => {
    off(card)
    unmag(mag)
    card = mag = null
  })

  // 轻触震动（只有安卓支持；iOS 会静默忽略）
  addEventListener(
    'click',
    (e) => {
      const t = e.target as Element | null
      if (t?.closest?.('.fx-haptic, nav[aria-label="频道"] button')) navigator.vibrate?.(8)
    },
    true,
  )
}
