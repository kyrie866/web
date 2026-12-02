import { gradeName } from '../data/league'
import { fmtShort } from '../data/engine'
import { useLeague } from '../state'

/** 金色赛果条：已结束显示比分，未开始显示时间，无限滚动、悬停暂停 */
export default function ScoreTicker() {
  const { league, home } = useLeague()
  const done = league.games.filter((g) => g.status === 'final' || g.status === 'pending').slice(-6)
  const rest = league.games.filter((g) => g.status === 'upcoming' || g.status === 'live').sort((a, b) => a.startMs - b.startMs).slice(0, 8)
  const items = [...done, ...rest]
  const loop = [...items, ...items]
  return (
    <div className="relative overflow-hidden bg-gold-300 text-ink-950">
      <div className="marquee flex w-max">
        {loop.map((g, i) => {
          const fin = g.status === 'final'
          const mine = !!home && (g.A.team?.id === home || g.B.team?.id === home)
          const tag = fin ? 'FINAL' : g.status === 'live' ? 'LIVE' : g.status === 'pending' ? '待更新' : fmtShort(g.date)
          return (
            <a
              href="#schedule"
              key={i}
              className={`flex items-center gap-3 whitespace-nowrap px-7 py-3.5 text-[15px] font-black tracking-wide md:text-base ${mine ? 'bg-ink-950 text-gold-200' : ''}`}
            >
              <span className={`anton text-sm tracking-[0.15em] ${g.status === 'live' ? 'text-rose-700' : 'opacity-60'}`}>{tag}</span>
              <span className="text-xs font-bold opacity-60">{gradeName[g.grade]}</span>
              <span className={fin && !g.A.win ? 'opacity-50' : ''}>{g.A.team ? g.A.label : g.A.short || g.A.label}</span>
              <span className="anton text-lg font-normal">
                {fin ? (
                  <>
                    {g.A.score}
                    <span className="mx-1 opacity-40">–</span>
                    {g.B.score}
                  </>
                ) : (
                  <span className="opacity-50">{g.status === 'upcoming' ? g.start : 'VS'}</span>
                )}
              </span>
              <span className={fin && !g.B.win ? 'opacity-50' : ''}>{g.B.team ? g.B.label : g.B.short || g.B.label}</span>
              <span className="ml-4 h-2 w-2 rotate-45 bg-ink-950/30" />
            </a>
          )
        })}
      </div>
    </div>
  )
}
