import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { fetchAnticheat, type AnticheatStats } from '../lib/cloud'
import { teamById } from '../data/league'

const fmt = (n: number) => Number(n).toLocaleString('zh-CN')

/** 反作弊公示：刷的票一律作废，并公开作废了多少 */
export default function AntiCheat() {
  const [s, setS] = useState<AnticheatStats | null>(null)
  const [teams, setTeams] = useState<{ team_id: string; n: number }[]>([])
  useEffect(() => {
    let alive = true
    const load = () =>
      fetchAnticheat()
        .then(([a, b]) => {
          if (!alive) return
          setS(a)
          setTeams(b)
        })
        .catch(() => {})
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 120000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])
  if (!s) return null
  const total = Number(s.voided) + Number(s.blocked)
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="scope-dark relative mt-6 overflow-hidden rounded-md border border-rose-500/30 bg-[#140812] p-5 md:p-7"
      aria-label="反作弊公示"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(135deg, #f43f5e 0 14px, transparent 14px 28px)' }} />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 shadow-lg shadow-rose-900/40">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
              <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4" />
            </svg>
          </span>
          <div>
            <div className="anton text-xs tracking-[0.3em] text-rose-400">ANTI-CHEAT</div>
            <div className="font-display text-xl font-black tracking-widest text-white">反作弊公示</div>
          </div>
        </div>
        <div className="text-right">
          <div className="anton text-3xl leading-none text-rose-400 md:text-4xl">{fmt(total)}</div>
          <div className="mt-1 text-xs tracking-widest text-white/50">次刷票已作废 / 拦截</div>
        </div>
      </div>

      <ul className="relative mt-5 grid gap-2 text-[13px] leading-relaxed text-white/75 md:grid-cols-3">
        <li className="rounded bg-white/[0.04] px-3 py-2.5">
          <b className="text-white">刷的票一律作废</b>：用脚本、假设备号、机房服务器刷的加油不计入，已经刷进去的全部扣回
        </li>
        <li className="rounded bg-white/[0.04] px-3 py-2.5">
          <b className="text-white">自动封禁 7 天</b>：被系统抓到的网络 7 天内加油、评论、竞猜、投票、评分全部停用，过去 48 小时的加油一并作废
        </li>
        <li className="rounded bg-white/[0.04] px-3 py-2.5">
          <b className="text-white">不连坐</b>：被刷的班级只扣掉假票，同学们真实的加油照常保留
        </li>
      </ul>

      <div className="relative mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs tracking-wider text-white/50">
        <span>
          已作废 <b className="num text-white">{fmt(s.voided)}</b>
        </span>
        <span>
          自动拦截 <b className="num text-white">{fmt(s.blocked)}</b>（今天 {fmt(s.blocked_today)}）
        </span>
        <span>
          处罚记录 <b className="num text-white">{s.bans}</b> 次 · 正在封禁 <b className="num text-white">{s.banned_now}</b> 个网络
        </span>
      </div>

      {teams.length > 0 && (
        <div className="relative mt-4 border-t border-white/[0.08] pt-3">
          <div className="mb-2 text-xs tracking-widest text-white/40">被刷的班级（假票已扣除）</div>
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => (
              <span key={t.team_id} className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-200 ring-1 ring-rose-500/30">
                {teamById(t.team_id)?.name ?? t.team_id} <span className="num font-normal text-rose-300/80">−{fmt(t.n)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}
