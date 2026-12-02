import { AnimatePresence, motion } from 'motion/react'
import { venueLabel, gradeName } from '../data/league'
import { useLeague } from '../state'
import { TeamBadge } from './ui'

/** 正在进行的比赛（记分员录入的实时比分，15 秒刷新） */
export default function LiveBar() {
  const { league } = useLeague()
  const live = league.games.filter((g) => g.status === 'live')
  return (
    <AnimatePresence>
      {live.length > 0 && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="relative mx-auto max-w-7xl overflow-hidden px-5 pt-8 md:px-8"
          aria-label="正在进行"
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-rose-500" />
            <span className="anton tracking-[0.3em] text-rose-400">LIVE</span>
            <span className="font-display text-lg font-black tracking-widest">正在比赛</span>
            <span className="text-xs text-white/40">比分由现场记分员录入，每 15 秒刷新</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {live.map((g) => (
              <div key={g.no} className="scope-dark relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 to-nk-700 p-4 text-white shadow-lg">
                <div className="mb-2 text-[11px] tracking-widest text-white/70">
                  #{g.no} · {gradeName[g.grade]} · {venueLabel(g.venue)}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    {g.A.team && <TeamBadge team={g.A.team} size={34} />}
                    <span className="truncate font-display text-base font-black md:text-lg">{g.A.label}</span>
                  </div>
                  <motion.div key={`${g.A.score}-${g.B.score}`} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="anton shrink-0 text-4xl tabular-nums">
                    {g.A.score} : {g.B.score}
                  </motion.div>
                  <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                    <span className="truncate text-right font-display text-base font-black md:text-lg">{g.B.label}</span>
                    {g.B.team && <TeamBadge team={g.B.team} size={34} />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
