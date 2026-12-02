import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { RARITY_NAME, type CatalogCard, type PackCard } from '../../lib/cloud'
import CardFace, { CardBack, RARITY_STYLE } from './CardFace'
import { PackArt } from './PackArt'
import LegendReveal from './LegendReveal'

const ease = [0.16, 1, 0.3, 1] as const

/**
 * 开包动画：卡包抖动 → 撕开 → 三张背面朝上的卡（按稀有度发光）→ 点一张翻一张
 * cards 为 null 时表示还在等服务器，卡包一直抖
 */
export default function PackOpening({
  cards,
  legend,
  catalog,
  error,
  onClose,
  onAgain,
  againLabel,
  onGoLineup,
}: {
  cards: PackCard[] | null
  legend: boolean
  catalog: Map<string, CatalogCard>
  error: string | null
  onClose: () => void
  onAgain: (() => void) | null
  againLabel: string
  onGoLineup: () => void
}) {
  const [torn, setTorn] = useState(false)
  const [flipped, setFlipped] = useState<Record<number, boolean>>({})
  const [autoFlip, setAutoFlip] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  /** 正在播「抽中传奇」专属揭晓的那张卡 */
  const [legendIdx, setLegendIdx] = useState<number | null>(null)

  useEffect(() => {
    if (!cards) {
      setTorn(false)
      setFlipped({})
      setAutoFlip(false)
      return
    }
    const t = setTimeout(() => setTorn(true), 650)
    return () => clearTimeout(t)
  }, [cards])

  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
    }
  }, [])

  const reveal = (i: number) => setFlipped((f) => ({ ...f, [i]: true }))
  const flip = (i: number) => {
    if (!cards || flipped[i] || legendIdx !== null) return
    const r = cards[i].rarity
    // 传奇：先播专属揭晓（LegendReveal），播完再在卡位上翻开
    if (r === 'legend' || r === 'animated') return setLegendIdx(i)
    reveal(i)
    if (r === 'epic') {
      setFlash(r)
      navigator.vibrate?.(20)
      setTimeout(() => setFlash(null), 900)
    }
  }
  // 全部翻开：传奇放到最后压轴
  const allFlipped = !!cards && cards.every((_, i) => flipped[i])
  useEffect(() => {
    if (!cards || !torn || !autoFlip || legendIdx !== null) return
    const remaining = cards.map((_, i) => i).filter((i) => !flipped[i])
    const next = remaining.find((i) => cards[i].rarity !== 'legend' && cards[i].rarity !== 'animated') ?? remaining.find((i) => cards[i].rarity === 'legend') ?? remaining[0]
    if (next === undefined) return
    const timer = setTimeout(() => flip(next), 300)
    return () => clearTimeout(timer)
  })
  const best = useMemo(() => {
    if (!cards) return null
    const order = ['animated', 'legend', 'epic', 'rare', 'common']
    return [...cards].sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity))[0]
  }, [cards])

  return (
    <motion.div className="scope-dark fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-hidden bg-[#07030d]/95 px-4 text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent role="dialog" aria-modal="true" aria-label="开卡包">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgb(124_58_237/0.35),transparent_60%)]" />
      <button onClick={onClose} aria-label="关闭" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white/80">
        ✕
      </button>

      {/* 闪光（史诗 / 传奇） */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash}
            className="pointer-events-none absolute inset-0 z-20"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.85, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: flash === 'legend' ? 1.4 : 0.8 }}
            style={{ background: flash === 'legend' ? 'conic-gradient(from 0deg, #f7d774, #ff7ac6, #a855f7, #38bdf8, #f7d774)' : 'radial-gradient(circle, #fcd34d, transparent 70%)' }}
          />
        )}
      </AnimatePresence>
      {flash === 'legend' && <Confetti />}
      <AnimatePresence>
        {cards && legendIdx !== null && (
          <LegendReveal
            key={legendIdx}
            pc={cards[legendIdx]}
            c={catalog.get(cards[legendIdx].id)}
            onDone={() => {
              reveal(legendIdx)
              setLegendIdx(null)
              setFlash('legend')
              setTimeout(() => setFlash(null), 1600)
            }}
          />
        )}
      </AnimatePresence>

      {error ? (
        <div className="relative text-center">
          <div className="text-lg font-bold">{error}</div>
          <button onClick={onClose} className="mt-6 rounded-full bg-white/10 px-6 py-2.5 text-sm font-bold">
            知道了
          </button>
        </div>
      ) : !torn ? (
        <motion.div
          className="relative w-[min(62vw,260px)] cursor-pointer"
          initial={{ scale: 0.6, y: 40, opacity: 0 }}
          animate={cards ? { scale: [1, 1.08, 0.9], rotate: [0, -6, 6, 0], opacity: [1, 1, 0] } : { scale: 1, y: 0, opacity: 1, rotate: [0, -2, 2, -2, 0] }}
          transition={cards ? { duration: 0.65, ease } : { rotate: { repeat: Infinity, duration: 0.5 }, default: { duration: 0.5, ease } }}
        >
          <PackArt legend={legend} />
          <div className="mt-4 text-center text-sm tracking-[0.3em] text-white/60">{cards ? '撕开！' : '正在开包…'}</div>
        </motion.div>
      ) : (
        <div className="relative w-full max-w-3xl">
          <div className="mb-5 text-center text-sm tracking-[0.25em] text-white/60">{allFlipped ? (best ? `本包最佳：${RARITY_NAME[best.rarity]}` : '') : '点卡片翻开'}</div>
          <div className="flex items-start justify-center gap-3 sm:gap-6">
            {cards!.map((pc, i) => {
              const c = catalog.get(pc.id)
              const st = RARITY_STYLE[pc.rarity]
              const on = flipped[i]
              return (
                <motion.div
                  key={i}
                  className={cards!.length === 1 ? "relative w-[min(62vw,250px)]" : "relative w-[30%] max-w-[210px]"}
                  initial={{ y: 120, opacity: 0, rotate: (i - 1) * 8 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  transition={{ delay: 0.12 * i, duration: 0.6, ease }}
                >
                  {/* 背面发光：稀有度预告 */}
                  {!on && pc.rarity !== 'common' && (
                    <motion.div
                      aria-hidden
                      className="absolute -inset-3 rounded-3xl blur-xl"
                      style={{ background: pc.rarity === 'legend' ? 'conic-gradient(from 0deg, #f7d774, #ff7ac6, #a855f7, #38bdf8, #f7d774)' : st.glow }}
                      animate={{ opacity: [0.35, 0.85, 0.35], scale: [0.96, 1.04, 0.96] }}
                      transition={{ repeat: Infinity, duration: pc.rarity === 'legend' ? 0.9 : 1.4 }}
                    />
                  )}
                  <button onClick={() => flip(i)} className="relative block w-full" style={{ perspective: 900 }} aria-label={on ? c?.name : `翻开第 ${i + 1} 张`}>
                    <motion.div className="relative" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: on ? 180 : 0 }} transition={{ duration: 0.7, ease }}>
                      <div style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                        <CardBack rarity={pc.rarity} />
                      </div>
                      <div className="absolute inset-0" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                        {c && <CardFace c={c} stars={pc.stars} />}
                      </div>
                    </motion.div>
                  </button>
                  <AnimatePresence>
                    {on && (
                      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="mt-2 text-center">
                        <div className="truncate text-sm font-black tracking-wider">{c?.name}</div>
                        <div className="mt-0.5 text-[11px] font-bold" style={{ color: st.text }}>
                          {RARITY_NAME[pc.rarity]}
                          {' · '}
                          {dupText(pc)}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {!allFlipped ? (
              <button onClick={() => setAutoFlip(true)} className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold tracking-widest">
                全部翻开
              </button>
            ) : (
              <>
                {onAgain && (
                  <button onClick={onAgain} className="on-accent rounded-full bg-gradient-to-r from-rose-500 via-nk-500 to-nk-700 px-7 py-3 text-sm font-black tracking-[0.2em] text-white shadow-lg">
                    {againLabel}
                  </button>
                )}
                <button onClick={onGoLineup} className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold tracking-widest">
                  去组阵容
                </button>
                <button onClick={onClose} className="rounded-full px-4 py-3 text-sm font-bold tracking-widest text-white/60">
                  收下
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}

const BASE_DUST = { animated: 150, legend: 100, epic: 40, rare: 15, common: 5 } as const
/** 重复卡说明：新卡 / 升星 / 满星 */
function dupText(pc: PackCard) {
  if (pc.isNew) return 'NEW!'
  if (pc.dust > BASE_DUST[pc.rarity]) return `已满星 · +${pc.dust} 虎魄`
  return `升到 ★${pc.stars} · +${pc.dust} 虎魄`
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        x: Math.random() * 100,
        d: 1.6 + Math.random() * 1.4,
        delay: Math.random() * 0.3,
        r: Math.random() * 720 - 360,
        c: ['#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#fff'][i % 5],
        w: 6 + Math.random() * 8,
      })),
    [],
  )
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute top-[-5%] block rounded-sm"
          style={{ left: `${b.x}%`, width: b.w, height: b.w * 0.45, background: b.c }}
          initial={{ y: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '115vh', rotate: b.r, opacity: [1, 1, 0.6] }}
          transition={{ duration: b.d, delay: b.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  )
}
