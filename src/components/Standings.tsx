import { motion } from 'motion/react'
import { gradeName, type GroupKey } from '../data/league'
import { useLeague } from '../state'
import { TeamBadge } from './ui'

const ease = [0.16, 1, 0.3, 1] as const

/** 小组积分榜（当前年级的 A、B 两组） */
export default function Standings() {
  const { league, grade, home } = useLeague()
  return (
    <div className="mt-20">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <div className="num mb-1 text-xs font-semibold tracking-[0.3em] text-nk-400">GROUP STANDINGS</div>
          <h3 className="font-display text-2xl font-black tracking-wide md:text-3xl">{gradeName[grade]} · 小组积分榜</h3>
        </div>
        <div className="hidden gap-4 text-[11px] tracking-widest text-white/40 sm:flex">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-gold-300" />进冠亚军决赛</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-nk-400" />进三四名决赛</span>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {(['A', 'B'] as GroupKey[]).map((k, gi) => {
          const t = league.groups[grade][k]
          const played = t.rows.some((r) => r.played)
          return (
            <motion.div
              key={grade + k}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.7, delay: gi * 0.1, ease }}
              className="overflow-hidden rounded-md border border-white/[0.08] bg-gradient-to-b from-ink-800/80 to-ink-900/80"
            >
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <span className="font-display text-xl font-black">{k} 组</span>
                <span className="text-xs tracking-widest text-white/40">
                  {t.games.filter((g) => g.status === 'final').length}/3 场
                </span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[11px] tracking-[0.2em] text-white/50">
                    <th className="py-3 pl-5 text-left font-normal">#</th>
                    <th className="py-3 text-left font-normal">球队</th>
                    <th className="py-3 font-normal">胜</th>
                    <th className="py-3 font-normal">负</th>
                    <th className="hidden py-3 font-normal sm:table-cell">得分</th>
                    <th className="hidden py-3 font-normal sm:table-cell">失分</th>
                    <th className="py-3 pr-5 font-normal">净胜</th>
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r, i) => {
                    const diff = r.pf - r.pa
                    const me = !!home && r.team?.id === home
                    return (
                      <motion.tr
                        layout
                        key={r.seat}
                        transition={{ duration: 0.6, ease }}
                        className={`border-t border-white/[0.04] text-center ${me ? 'bg-gold-400/[0.06]' : ''}`}
                      >
                        <td className="py-3.5 pl-5 text-left">
                          <span className="flex items-center gap-2">
                            <i
                              className={`h-5 w-[3px] rounded-full ${
                                !played ? 'bg-white/10' : i === 0 ? 'bg-gold-300' : i === 1 ? 'bg-nk-400' : 'bg-white/10'
                              }`}
                            />
                            <span className="num text-base font-bold text-white/70">{played ? i + 1 : '-'}</span>
                          </span>
                        </td>
                        <td className="py-3.5 text-left">
                          <span className="flex items-center gap-2.5">
                            <TeamBadge team={r.team} size={28} placeholder={`${k}${r.seat}`} glow={me} />
                            <span className="min-w-0">
                              <span className={`block truncate ${r.team ? 'font-display font-bold tracking-wider' : 'text-white/45'} ${me ? 'text-gold-200' : ''}`}>
                                {r.team ? r.label : `${k}${r.seat} 待定`}
                              </span>
                              {!r.team && <span className="block text-[11px] text-white/45">{r.hint}</span>}
                            </span>
                          </span>
                        </td>
                        <td className="num text-base font-semibold">{r.w}</td>
                        <td className="num text-base text-white/55">{r.l}</td>
                        <td className="num hidden text-white/60 sm:table-cell">{r.pf}</td>
                        <td className="num hidden text-white/60 sm:table-cell">{r.pa}</td>
                        <td className={`num pr-5 font-semibold ${diff > 0 ? 'text-emerald-300/90' : diff < 0 ? 'text-rose-300/80' : 'text-white/40'}`}>
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </motion.div>
          )
        })}
      </div>
      <p className="mt-4 text-xs tracking-wider text-white/45">排名依次比较：胜场 → 净胜分 → 总得分（以组委会规程为准）</p>
    </div>
  )
}
