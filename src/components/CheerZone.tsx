import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { gradeName, teamById, teamColor, teams, type Grade, type Team } from '../data/league'
import { useLeague } from '../state'
import { cheer, useCheers } from '../lib/cheers'
import { SectionHeader, Segmented, TeamBadge } from './ui'
import AntiCheat from './AntiCheat'

const ease = [0.16, 1, 0.3, 1] as const
const COMBO_WORDS = ['', '', '', '好球！', '热起来了！', '全场沸腾！', '无人能挡！', '传奇啦啦队！']

type Burst = { id: number; x: number; r: number; kind: 'num' | 'ball' | 'star' }

/** 加油按钮 + 飘字特效（主队卡片和加油区共用） */
export function CheerButton({ team, size = 'lg' }: { team: Team; size?: 'lg' | 'sm' }) {
  const [bursts, setBursts] = useState<Burst[]>([])
  const [combo, setCombo] = useState(0)
  const comboTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const seq = useRef(0)
  const ctl = useAnimationControls()
  const c = teamColor(team)

  const { mode } = useCheers()
  const [note, setNote] = useState<string | null>(null)
  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hit = () => {
    if (!cheer(team.id)) {
      setNote(mode === 'live' ? '手速太快啦，歇一会儿再点' : '互动区维护中，暂不能加油')
      clearTimeout(noteTimer.current)
      noteTimer.current = setTimeout(() => setNote(null), 1800)
      return
    }
    navigator.vibrate?.(8)
    const id = ++seq.current
    const kinds: Burst['kind'][] = ['num', 'num', 'ball', 'star']
    setBursts((b) => [...b.slice(-14), { id, x: (Math.random() - 0.5) * 120, r: (Math.random() - 0.5) * 40, kind: kinds[id % 4] }])
    setTimeout(() => setBursts((b) => b.filter((v) => v.id !== id)), 1100)
    setCombo((v) => v + 1)
    clearTimeout(comboTimer.current)
    comboTimer.current = setTimeout(() => setCombo(0), 1400)
    ctl.start({ scale: [1, 0.9, 1.06, 1], transition: { duration: 0.35 } })
  }

  const big = size === 'lg'
  const word = COMBO_WORDS[Math.min(Math.floor(combo / 5), COMBO_WORDS.length - 1)]

  return (
    <div className="relative inline-flex flex-col items-center">
      <div className="pointer-events-none absolute inset-x-0 bottom-1/2 h-0">
        <AnimatePresence>
          {bursts.map((b) => (
            <motion.span
              key={b.id}
              initial={{ opacity: 0, y: 0, x: b.x * 0.2, scale: 0.6, rotate: 0 }}
              animate={{ opacity: [0, 1, 1, 0], y: big ? -150 : -90, x: b.x, scale: 1.1, rotate: b.r }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="absolute left-1/2 top-0 -translate-x-1/2"
            >
              {b.kind === 'num' ? (
                <span className="anton text-2xl" style={{ color: c, textShadow: '0 2px 12px rgb(0 0 0 / 0.25)' }}>
                  +1
                </span>
              ) : b.kind === 'ball' ? (
                <BallIcon className="h-6 w-6 text-gold-400" />
              ) : (
                <svg viewBox="0 0 20 20" className="h-5 w-5" style={{ color: c }}>
                  <path d="M10 1l2.6 6.1 6.4.6-4.9 4.3 1.5 6.4L10 15l-5.6 3.4 1.5-6.4L1 7.7l6.4-.6z" fill="currentColor" />
                </svg>
              )}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <motion.button
        animate={ctl}
        whileHover={{ scale: 1.03 }}
        onClick={hit}
        aria-label={`为${team.name}加油`}
        className={`on-accent group relative grid select-none place-items-center rounded-full ${
          big ? 'h-44 w-44 md:h-52 md:w-52' : 'h-14 px-6'
        }`}
        style={{
          background: `radial-gradient(circle at 35% 30%, hsl(${team.hue} 90% 68%), hsl(${team.hue} 75% 42%) 60%, hsl(${team.hue} 70% 26%))`,
          boxShadow: `0 20px 60px -18px hsl(${team.hue} 90% 55% / 0.8), inset 0 -6px 18px rgb(0 0 0 / 0.25), inset 0 4px 10px rgb(255 255 255 / 0.25)`,
        }}
      >
        {big && (
          <>
            <span className="absolute inset-0 animate-ping rounded-full opacity-20 [animation-duration:2.4s]" style={{ background: c }} />
            <span className="absolute -inset-3 rounded-full border border-dashed opacity-40 spin-slow" style={{ borderColor: c }} />
          </>
        )}
        <span className={`relative flex items-center gap-2 whitespace-nowrap font-display font-black tracking-[0.2em] text-white ${big ? 'flex-col text-2xl' : 'text-base'}`}>
          <BallIcon className={big ? 'h-12 w-12 transition-transform duration-500 group-active:rotate-90' : 'h-5 w-5'} />
          {big ? '加油！' : `为${team.name}加油`}
        </span>
      </motion.button>

      <div className={`h-7 ${big ? 'mt-4' : 'mt-2'}`}>
        <AnimatePresence mode="wait">
          {note ? (
            <motion.div key="note" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="whitespace-nowrap text-xs tracking-widest text-white/60">
              {note}
            </motion.div>
          ) : combo > 1 && (
            <motion.div
              key="combo"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-baseline gap-2 font-display font-black tracking-widest text-gold-300"
            >
              <motion.span key={combo} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="anton text-2xl">
                ×{combo}
              </motion.span>
              <span className="text-sm">{word || '连击'}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function BallIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2v20M5 5c3 3 3 11 0 14M19 5c-3 3-3 11 0 14" />
    </svg>
  )
}

/** 加油区：主队打 call + 24 队人气榜 */
export default function CheerZone() {
  const { home, setPicking, grade: g0 } = useLeague()
  const homeTeam = home ? teamById(home) : undefined
  const { counts, mode, snapshotAt, limited } = useCheers()
  const [grade, setGrade] = useState<Grade>(homeTeam?.grade ?? g0 ?? 'g1')

  const total = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts])
  const list = useMemo(
    () =>
      teams
        .filter((t) => t.grade === grade)
        .map((t) => ({ t, n: counts[t.id] || 0 }))
        .sort((a, b) => b.n - a.n || a.t.cls - b.t.cls),
    [counts, grade],
  )
  const max = Math.max(1, ...list.map((x) => x.n))
  const homeRank = homeTeam ? teams.filter((t) => t.grade === homeTeam.grade).filter((t) => (counts[t.id] || 0) > (counts[homeTeam.id] || 0)).length + 1 : 0

  return (
    <section id="cheer" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="CHEER SQUAD" title="为班级打 CALL" />
      {mode === 'snapshot' && <MaintenanceBar at={snapshotAt} />}

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        {/* 打 call 台 */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.8, ease }}
          className="relative overflow-hidden border border-white/[0.08] bg-ink-900 p-6 md:p-10"
        >
          <div className="halftone pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(circle_at_50%_45%,black,transparent_70%)]" />
          {homeTeam ? (
            <div className="relative flex flex-col items-center text-center">
              <div className="flex items-center gap-3">
                <TeamBadge team={homeTeam} size={40} />
                <div className="text-left">
                  <div className="text-xs tracking-[0.3em] text-white/45">我的主队</div>
                  <div className="font-display text-2xl font-black tracking-[0.15em]">{homeTeam.name}</div>
                </div>
              </div>
              <div className="mt-10">
                <CheerButton team={homeTeam} />
              </div>
              <div className="mt-2 grid w-full grid-cols-2 gap-px overflow-hidden rounded-md bg-white/[0.07]">
                <div className="bg-ink-900 px-4 py-4">
                  <div className="anton text-4xl" style={{ color: teamColor(homeTeam) }}>
                    {(counts[homeTeam.id] || 0).toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] tracking-widest text-white/45">累计加油</div>
                </div>
                <div className="bg-ink-900 px-4 py-4">
                  <div className="anton text-4xl">#{homeRank}</div>
                  <div className="mt-1 text-[11px] tracking-widest text-white/45">{gradeName[homeTeam.grade]}人气排名</div>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-white/50">狂点按钮为主队攒人气，所有同学的点击实时汇总。</p>
            </div>
          ) : (
            <div className="relative flex min-h-[360px] flex-col items-center justify-center text-center">
              <BallIcon className="h-16 w-16 text-nk-400" />
              <div className="mt-5 font-display text-2xl font-black tracking-widest">先选一个主队</div>
              <p className="mt-2 text-sm text-white/50">选好主队，就能为它疯狂打 call</p>
              <button onClick={() => setPicking(true)} className="cut on-accent mt-6 bg-nk-500 px-8 py-3 font-black tracking-[0.15em] text-white">
                选择主队 →
              </button>
            </div>
          )}
        </motion.div>

        {/* 人气榜 */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.8, delay: 0.1, ease }}
          className="border border-white/[0.08] bg-ink-900/60 p-5 md:p-7"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="anton text-sm tracking-[0.3em] text-nk-300">HYPE BOARD</div>
              <div className="font-display text-2xl font-black tracking-widest">人气榜</div>
            </div>
            <Segmented
              id="cheer-grade"
              size="sm"
              value={grade}
              onChange={setGrade}
              options={[
                ['g1', '高一'],
                ['g2', '高二'],
              ]}
            />
          </div>
          <ol className="space-y-1.5">
            {list.map(({ t, n }, i) => (
              <motion.li
                layout
                key={t.id}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-md px-3 py-2 ${t.id === home ? 'ring-1 ring-gold-400/50' : ''}`}
              >
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 left-0 rounded-md"
                  initial={false}
                  animate={{ width: `${(n / max) * 100}%` }}
                  transition={{ duration: 0.8, ease }}
                  style={{ background: `linear-gradient(90deg, hsl(${t.hue} 80% 60% / 0.08), hsl(${t.hue} 80% 60% / 0.28))` }}
                />
                <span className={`anton relative w-6 text-center text-lg ${i < 3 && n > 0 ? 'text-gold-300' : 'text-white/35'}`}>{i + 1}</span>
                <TeamBadge team={t} size={28} />
                <span className="relative flex-1 truncate font-display text-[15px] font-bold tracking-wider">
                  {t.name}
                  {i === 0 && n > 0 && <span className="ml-2 align-middle text-[10px] tracking-widest text-gold-300">人气王</span>}
                </span>
                <span className="num relative w-16 text-right text-lg font-bold tabular-nums">{n.toLocaleString()}</span>
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={() => cheer(t.id)}
                  aria-label={`为${t.name}加油`}
                  className="relative grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-white/70 ring-1 ring-white/10 transition hover:bg-nk-500 hover:text-white"
                >
                  +
                </motion.button>
              </motion.li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-xs tracking-widest text-white/45">
            <span>
              全场累计加油 <span className="num text-base font-bold text-white">{total.toLocaleString()}</span> 次
            </span>
            <span>{mode === 'snapshot' ? '维护中 · 显示的是快照' : limited ? '点太快的部分不计入（防刷）' : '每分钟自动刷新 · 刷票一律作废'}</span>
          </div>
        </motion.div>
      </div>
      <AntiCheat />
    </section>
  )
}

/** 维护提示条（后端停服时显示） */
export function MaintenanceBar({ at, what = '加油' }: { at?: string; what?: string }) {
  const time = at ? new Date(at) : null
  return (
    <div className="mb-6 flex items-start gap-3 rounded-md border border-gold-400/30 bg-gold-400/[0.07] px-4 py-3 text-sm leading-relaxed text-white/80">
      <span className="pulse-dot mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-300" />
      <span>
        互动区正在升级防刷系统，{what}暂时关闭，数据都在、不会丢失。
        {time && (
          <span className="text-white/50">
            {' '}
            下方为 {time.getMonth() + 1}月{time.getDate()}日 {String(time.getHours()).padStart(2, '0')}:{String(time.getMinutes()).padStart(2, '0')} 的快照。
          </span>
        )}
      </span>
    </div>
  )
}
