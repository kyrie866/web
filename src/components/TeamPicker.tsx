import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { gradeName, season, teamColor, teams, type Grade, type Team } from '../data/league'
import { fmtDate } from '../data/engine'
import { useLeague } from '../state'
import { Segmented, TeamBadge } from './ui'
import LogoMark from './LogoMark'

const ease = [0.16, 1, 0.3, 1] as const

/** 进入网站前的「选择主队」页 */
export default function TeamPicker() {
  const { league, home, setHome, setPicking } = useLeague()
  const [grade, setGrade] = useState<Grade>(home?.startsWith('g2') ? 'g2' : 'g1')
  const [sel, setSel] = useState<string | null>(home)
  const [leaving, setLeaving] = useState<Team | null>(null)
  const selTeam = teams.find((t) => t.id === sel)

  const firstGame = useMemo(() => {
    const m = new Map<string, { date: string; start: string; opp: string; no: number; result?: string }>()
    for (const g of league.games.filter((x) => x.stage === 1)) {
      const done = g.status === 'final'
      m.set(g.A.team!.id, { date: g.date, start: g.start, opp: g.B.label, no: g.no, result: done ? (g.A.win ? '已晋级' : '已淘汰') : undefined })
      m.set(g.B.team!.id, { date: g.date, start: g.start, opp: g.A.label, no: g.no, result: done ? (g.B.win ? '已晋级' : '已淘汰') : undefined })
    }
    return m
  }, [league])

  const enter = () => {
    if (!selTeam) return
    setLeaving(selTeam)
    setTimeout(() => {
      setHome(selTeam.id)
      setPicking(false)
      window.scrollTo(0, 0)
    }, 1300)
  }
  const skip = () => {
    setHome(home) // 保持原样，仅记录本次已跳过
    setPicking(false)
    window.scrollTo(0, 0)
  }

  return (
    <motion.div
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.6, ease }}
      className="relative min-h-[100svh] overflow-hidden pb-40"
    >
      <PickerBackground />

      {/* 顶部 */}
      <div className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 pt-6 md:px-8 md:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease }}
          className="flex items-center gap-3"
        >
          <LogoMark className="h-10 w-10" />
          <div className="leading-tight">
            <div className="font-display text-lg font-black tracking-[0.18em]">{season.name}</div>
            <div className="num text-[10px] font-semibold tracking-[0.3em] text-nk-300/70">WUHU CUP 2026–27</div>
          </div>
        </motion.div>
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          onClick={skip}
          className="group flex items-center gap-1.5 rounded-full px-4 py-2 text-sm tracking-wider text-white/50 ring-1 ring-white/10 transition hover:text-white hover:ring-white/25"
        >
          {home ? '返回' : '先随便看看'}
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </motion.button>
      </div>

      {/* 标题 */}
      <div className="relative z-10 mx-auto max-w-6xl px-5 pt-12 text-center md:px-8 md:pt-16">
        <motion.div
          initial={{ opacity: 0, letterSpacing: '0.8em' }}
          animate={{ opacity: 1, letterSpacing: '0.4em' }}
          transition={{ duration: 1.4, delay: 0.3, ease }}
          className="num text-xs font-semibold text-nk-300/80 md:text-sm"
        >
          CHOOSE YOUR SIDE
        </motion.div>
        <h1 className="mt-4 font-display text-4xl font-black tracking-[0.14em] md:text-6xl">
          {'选择你的主队'.split('').map((c, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, delay: 0.45 + i * 0.07, ease }}
              className="text-gradient-nk inline-block"
            >
              {c}
            </motion.span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.8 }}
          className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/50 md:text-base"
        >
          这一次，为你的班级呐喊。选好主队，首页就会为你展示它的赛程、战绩和晋级之路。
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.7, ease }}
          className="mt-8 flex justify-center"
        >
          <Segmented
            id="picker-grade"
            value={grade}
            onChange={setGrade}
            options={[
              ['g1', '高一年级'],
              ['g2', '高二年级'],
            ]}
          />
        </motion.div>
      </div>

      {/* 班级卡片 */}
      <div className="relative z-10 mx-auto mt-10 max-w-6xl px-4 md:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={grade}
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              show: { transition: { staggerChildren: 0.035, delayChildren: 0.1 } },
              exit: { opacity: 0, transition: { duration: 0.2 } },
            }}
            className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:gap-4 lg:grid-cols-6"
          >
            {teams
              .filter((t) => t.grade === grade)
              .map((t) => (
                <TeamCard
                  key={t.id}
                  t={t}
                  selected={sel === t.id}
                  info={firstGame.get(t.id)}
                  onClick={() => setSel(t.id)}
                />
              ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 底部确认条 */}
      <AnimatePresence>
        {selTeam && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-8"
          >
            <div className="conic-border mx-auto max-w-2xl rounded-[28px] p-px">
              <div className="flex items-center gap-4 rounded-[27px] bg-ink-900/95 p-3 pl-4 backdrop-blur-xl md:p-4 md:pl-5">
                <TeamBadge team={selTeam} size={48} glow />
                <div className="min-w-0 flex-1">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={selTeam.id}
                      initial={{ y: 14, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -14, opacity: 0 }}
                      transition={{ duration: 0.35, ease }}
                    >
                      <div className="font-display text-lg font-bold tracking-widest md:text-xl">{selTeam.name}</div>
                      <div className="truncate text-xs text-white/45 md:text-sm">
                        {firstGame.get(selTeam.id)!.result ? `${firstGame.get(selTeam.id)!.result} · ` : '首战 · '}
                        {fmtDate(firstGame.get(selTeam.id)!.date)} {firstGame.get(selTeam.id)!.start} · 对阵{' '}
                        {firstGame.get(selTeam.id)!.opp}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
                <button
                  onClick={enter}
                  className="cut group relative min-h-12 shrink-0 overflow-hidden bg-white px-6 text-sm font-black tracking-wider text-ink-950 active:scale-[0.97] md:px-8 md:text-[15px]"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-nk-300/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  进入五虎杯 →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 进入时的转场：以主队颜色铺满屏幕 */}
      <AnimatePresence>
        {leaving && (
          <motion.div
            initial={{ clipPath: 'circle(0% at 50% 92%)' }}
            animate={{ clipPath: 'circle(150% at 50% 92%)' }}
            transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
            className="fixed inset-0 z-50 grid place-items-center"
            style={{
              background: `radial-gradient(circle at 50% 60%, hsl(${leaving.hue} 60% 30%), var(--color-ink-950) 75%)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.5, ease }}
              className="text-center"
            >
              <div className="anton text-[30vw] leading-none md:text-[15rem]" style={{ color: teamColor(leaving, 82) }}>
                {String(leaving.cls).padStart(2, '0')}
              </div>
              <div className="font-display text-2xl font-black tracking-[0.4em] md:text-3xl">{leaving.name}</div>
              <motion.div
                initial={{ opacity: 0, y: 10, letterSpacing: '0.8em' }}
                animate={{ opacity: 1, y: 0, letterSpacing: '0.4em' }}
                transition={{ delay: 0.45, duration: 0.6, ease }}
                className="mt-4 font-display text-lg font-black text-gold-200 md:text-xl"
              >
                为荣誉而战！
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function TeamCard({
  t,
  selected,
  info,
  onClick,
}: {
  t: Team
  selected: boolean
  info?: { date: string; start: string; opp: string; no: number; result?: string }
  onClick: () => void
}) {
  const c = teamColor(t)
  return (
    <motion.button
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.94 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease } },
      }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="group relative aspect-[4/5] overflow-hidden rounded-2xl text-left md:aspect-[5/6] md:rounded-3xl"
      style={{
        background: selected
          ? `linear-gradient(160deg, hsl(${t.hue} 60% 40% / 0.45), hsl(${t.hue} 50% 15% / 0.6))`
          : 'linear-gradient(160deg, color-mix(in srgb, var(--color-white) 6%, transparent), color-mix(in srgb, var(--color-white) 2%, transparent))',
        boxShadow: selected
          ? `inset 0 0 0 1.5px ${c}, 0 20px 50px -20px hsl(${t.hue} 80% 60% / 0.8)`
          : 'inset 0 0 0 1px color-mix(in srgb, var(--color-white) 10%, transparent)',
        transition: 'background .4s, box-shadow .4s',
      }}
    >
      {/* 悬停光 */}
      <span
        className="pointer-events-none absolute -bottom-1/3 left-1/2 h-2/3 w-[120%] -translate-x-1/2 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-60"
        style={{ background: `hsl(${t.hue} 80% 55% / 0.5)` }}
      />
      <div className="relative flex h-full flex-col p-3 md:p-4">
        <div className="flex items-center justify-between text-[10px] tracking-[0.3em] text-white/40 md:text-xs">
          <span>{gradeName[t.grade]}</span>
          <AnimatePresence>
            {selected && (
              <motion.span
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                className="grid h-5 w-5 place-items-center rounded-full text-ink-950 md:h-6 md:w-6"
                style={{ background: c }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-auto">
          <div
            className="anton text-[13vw] leading-[0.9] transition-colors duration-300 sm:text-6xl md:text-7xl"
            style={{
              color: selected ? '#fff' : 'transparent',
              WebkitTextStroke: selected ? '0' : `1.5px ${c}`,
            }}
          >
            {String(t.cls).padStart(2, '0')}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-display text-sm font-bold tracking-[0.3em] md:text-base">班</span>
            {info && (
              <span className="num hidden truncate text-[11px] tracking-wider text-white/50 md:inline">
                {info.result ?? `首战 ${info.date.slice(5).replace('-', '.')}`}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.button>
  )
}

function PickerBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="aurora absolute -top-1/4 left-1/2 h-[700px] w-[900px] -translate-x-1/2 rounded-full bg-nk-600/25 blur-[140px]" />
      <div className="absolute -bottom-1/3 -left-1/4 h-[600px] w-[600px] rounded-full bg-nk-800/40 blur-[140px]" />
      <div className="absolute -right-1/4 bottom-0 h-[500px] w-[500px] rounded-full bg-[hsl(200_70%_40%/0.12)] blur-[140px]" />
      {/* 中圈 + 三分线 */}
      <svg viewBox="0 0 1000 1000" className="absolute left-1/2 top-[38%] h-[1100px] w-[1100px] -translate-x-1/2 -translate-y-1/2 opacity-[0.07]">
        {[120, 300, 470].map((r, i) => (
          <motion.circle
            key={r}
            cx="500"
            cy="500"
            r={r}
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.4, delay: 0.2 + i * 0.25, ease: [0.65, 0, 0.35, 1] }}
          />
        ))}
        <motion.path
          d="M0 500 H1000"
          stroke="white"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2, delay: 0.4, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,var(--color-ink-950)_90%)]" />
    </div>
  )
}
