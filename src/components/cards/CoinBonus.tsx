import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { cardErrText, drawCoinBonus, fetchCoinBonus, type CoinBonusResult } from '../../lib/cloud'
import { setMe } from '../../lib/cardStore'

export default function CoinBonus() {
  const [result, setResult] = useState<CoinBonusResult | null | undefined>(undefined)
  const [opening, setOpening] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchCoinBonus().then(setResult).catch(() => setResult(null))
  }, [])

  async function open(choice: number) {
    if (result !== null || opening !== null) return
    setOpening(choice)
    setError('')
    try {
      const next = await drawCoinBonus(choice)
      setResult(next.draw)
      setMe(next.me)
    } catch (e) {
      setError(cardErrText(e))
    } finally {
      setOpening(null)
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-5 pb-12 md:px-8">
      <div className="rounded-2xl border border-gold-300/25 bg-gradient-to-br from-amber-500/15 to-transparent px-5 py-6 md:px-8">
        <h2 className="text-xl font-black text-gold-300">每日虎币宝箱</h2>
        <p className="mt-1 text-sm text-white/75">每天免费选一个宝箱，至少获得 20 虎币。</p>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-md sm:gap-3">
          {[1, 2, 3].map((choice) => (
            <motion.button key={choice} whileTap={{ scale: 0.94 }} disabled={result !== null || opening !== null} onClick={() => open(choice)}
              className={`min-h-20 rounded-xl border px-1 py-2 text-sm font-bold ${result?.choice === choice ? 'border-gold-300 bg-amber-300/25 text-gold-300' : 'border-gold-300/25 bg-black/25 text-white hover:bg-amber-300/15 disabled:opacity-65'}`}>
              <span aria-hidden className="block text-xl">{result?.choice === choice ? '✦' : '🔒'}</span>
              {result?.choice === choice ? `+${result.amount} 虎币` : opening === choice ? '开启中…' : `${choice} 号宝箱`}
            </motion.button>
          ))}
        </div>
        <p role="status" className="mt-3 text-sm text-gold-300">{error || (result ? `今日已领取 ${result.amount} 虎币，明天再来。` : '')}</p>
        <details className="mt-3 text-xs text-white/65">
          <summary className="cursor-pointer">奖励概率</summary>
          <p className="mt-2">20 虎币 35% · 35 虎币 30% · 50 虎币 20% · 75 虎币 12% · 120 虎币 3%</p>
        </details>
      </div>
    </section>
  )
}
