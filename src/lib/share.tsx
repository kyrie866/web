/**
 * 分享卡：在手机本地用 canvas 画一张竖版长图（不经过服务器），弹窗里长按保存 / 下载。
 * 微信内置浏览器不支持 download，所以图片用 <img> 展示，提示「长按图片保存」。
 */
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

export type ShareCard = {
  kicker: string
  title: string
  subtitle?: string
  rows: { label: string; value?: string; hue?: number; strong?: boolean }[]
  foot?: string
}

const W = 1080
const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Source Han Sans SC",sans-serif'

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((ok) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = () => ok(null)
    im.src = src
  })
}

function fit(ctx: CanvasRenderingContext2D, s: string, max: number) {
  if (ctx.measureText(s).width <= max) return s
  let t = s
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function renderCard(card: ShareCard): Promise<string> {
  const base = import.meta.env.BASE_URL
  const [logo, qr] = await Promise.all([loadImg(`${base}logo-white.webp`), loadImg(`${base}qr.png`)])
  const rows = card.rows.slice(0, 12)
  const rowH = 112
  const H = 520 + Math.max(1, rows.length) * rowH + 420
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  // 背景：深紫渐变 + 光斑 + 斜纹
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H)
  bg.addColorStop(0, '#2a0f3d')
  bg.addColorStop(0.55, '#14081f')
  bg.addColorStop(1, '#0b0512')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W * 0.85, 120, 10, W * 0.85, 120, 620)
  glow.addColorStop(0, 'rgba(168,85,200,0.55)')
  glow.addColorStop(1, 'rgba(168,85,200,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  ctx.save()
  ctx.globalAlpha = 0.06
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  for (let x = -H; x < W; x += 36) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + H, H)
    ctx.stroke()
  }
  ctx.restore()

  // 顶部：校徽 + 五虎杯
  if (logo) ctx.drawImage(logo, 72, 72, 104, 104)
  ctx.fillStyle = '#ffffff'
  ctx.font = `900 56px ${FONT}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('五虎杯', logo ? 200 : 72, 134)
  ctx.fillStyle = 'rgba(226,184,240,0.75)'
  ctx.font = `600 26px ${FONT}`
  ctx.fillText('WUHU CUP · 2026–2027', logo ? 202 : 72, 172)

  // 小标 + 标题
  ctx.fillStyle = '#e2b8f0'
  ctx.font = `800 34px ${FONT}`
  ctx.fillText(fit(ctx, card.kicker, W - 144), 72, 280)
  const tg = ctx.createLinearGradient(72, 0, W - 72, 0)
  tg.addColorStop(0, '#f3ddae')
  tg.addColorStop(1, '#ffffff')
  ctx.fillStyle = tg
  ctx.font = `900 76px ${FONT}`
  ctx.fillText(fit(ctx, card.title, W - 144), 72, 372)
  if (card.subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.font = `500 30px ${FONT}`
    ctx.fillText(fit(ctx, card.subtitle, W - 144), 72, 428)
  }

  // 行
  let y = 488
  if (!rows.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.font = `500 32px ${FONT}`
    ctx.fillText('还没有内容，快去网站上选一选', 72, y + 64)
  }
  rows.forEach((r, i) => {
    const hue = r.hue ?? 285
    rr(ctx, 72, y, W - 144, rowH - 20, 22)
    ctx.fillStyle = r.strong ? `hsla(${hue},70%,55%,0.28)` : 'rgba(255,255,255,0.06)'
    ctx.fill()
    ctx.strokeStyle = r.strong ? `hsla(${hue},85%,70%,0.8)` : 'rgba(255,255,255,0.10)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = `hsl(${hue},85%,62%)`
    rr(ctx, 72, y, 10, rowH - 20, 5)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.font = `800 30px ${FONT}`
    ctx.fillText(String(i + 1).padStart(2, '0'), 108, y + 58)
    ctx.fillStyle = '#ffffff'
    ctx.font = `800 40px ${FONT}`
    const valW = r.value ? Math.min(420, (ctx.font = `600 30px ${FONT}`, ctx.measureText(r.value).width)) : 0
    ctx.font = `800 40px ${FONT}`
    ctx.fillText(fit(ctx, r.label, W - 144 - 120 - valW - 60), 168, y + 60)
    if (r.value) {
      ctx.font = `600 30px ${FONT}`
      ctx.fillStyle = `hsl(${hue},80%,78%)`
      ctx.textAlign = 'right'
      ctx.fillText(fit(ctx, r.value, 420), W - 108, y + 58)
      ctx.textAlign = 'left'
    }
    y += rowH
  })

  // 底部：二维码 + 说明
  const fy = H - 380
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.setLineDash([10, 10])
  ctx.beginPath()
  ctx.moveTo(72, fy)
  ctx.lineTo(W - 72, fy)
  ctx.stroke()
  ctx.setLineDash([])
  if (qr) {
    rr(ctx, W - 72 - 260, fy + 48, 260, 260, 20)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.drawImage(qr, W - 72 - 250, fy + 58, 240, 240)
  }
  ctx.fillStyle = '#ffffff'
  ctx.font = `900 48px ${FONT}`
  ctx.fillText('扫码来五虎杯', 72, fy + 120)
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `500 30px ${FONT}`
  ctx.fillText(fit(ctx, card.foot ?? '竞猜 · 全明星 · 为班级打 CALL', W - 144 - 300), 72, fy + 174)
  ctx.fillStyle = 'rgba(226,184,240,0.7)'
  ctx.font = `600 26px ${FONT}`
  ctx.fillText('南开中学 · 高中男子组篮球赛', 72, fy + 268)

  return c.toDataURL('image/png')
}

function ShareModal({ card, onClose }: { card: ShareCard; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    renderCard(card).then(setUrl, () => setErr(true))
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [card, onClose])
  return (
    <div className="scope-dark fixed inset-0 z-[95] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="分享图片" data-lenis-prevent>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92svh] w-full max-w-sm flex-col items-center gap-3">
        <div className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain rounded-2xl">
          {url ? (
            <img src={url} alt={card.title} className="block w-full rounded-2xl shadow-2xl" />
          ) : (
            <div className="grid h-80 place-items-center rounded-2xl bg-ink-900 text-sm text-white/60">{err ? '生成失败，截图分享吧' : '正在生成…'}</div>
          )}
        </div>
        <div className="text-center text-sm font-bold tracking-widest text-white">长按图片保存，发到班级群</div>
        <div className="flex gap-2">
          {url && (
            <a href={url} download="五虎杯.png" className="on-accent rounded-full bg-nk-500 px-5 py-2 text-sm font-bold tracking-widest text-white">
              下载图片
            </a>
          )}
          <button onClick={onClose} className="rounded-full bg-white/10 px-5 py-2 text-sm tracking-widest text-white">
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}

/** 打开分享卡弹窗 */
export function openShare(card: ShareCard) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
  lenis?.stop()
  const prev = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  const close = () => {
    document.body.style.overflow = prev
    lenis?.start()
    root.unmount()
    host.remove()
  }
  root.render(<ShareModal card={card} onClose={close} />)
}
