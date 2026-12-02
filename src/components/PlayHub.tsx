import { animate, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useLeague } from '../state'
import { goTo } from '../tabs'
import { featureById } from '../features'
import { teamById, teams } from '../data/league'
import { useCheers } from '../lib/cheers'
import { useHomeStats } from '../lib/homeStats'
import { CHAMP_LOCK } from '../lib/cloud'
import { TiltCard } from './ui'
import { showWhatsNew } from './WhatsNew'
import { openFeatureMenu } from './FeatureMenu'
import { CARDS_LIVE } from '../flags'

const ease = [0.16, 1, 0.3, 1] as const

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

function left(ms: number) {
  if (ms <= 0) return '已开赛'
  const h = Math.floor(ms / 3600000)
  if (h >= 24) return `${Math.floor(h / 24)} 天 ${h % 24} 小时后锁定`
  const m = Math.floor((ms % 3600000) / 60000)
  return h ? `${h} 小时 ${m} 分后锁定` : `${m} 分钟后锁定`
}

const fmt = (n: number) => (n >= 100000 ? `${(n / 10000).toFixed(1)}万` : Math.round(n).toLocaleString('zh-CN'))

/** 数字变化时从旧值滚到新值 */
function Num({ value }: { value: number }) {
  const [v, setV] = useState(value)
  const prev = useRef(value)
  useEffect(() => {
    const from = prev.current
    prev.current = value
    if (from === value) return
    const c = animate(from, value, { duration: 0.9, ease, onUpdate: setV })
    return () => c.stop()
  }, [value])
  return <>{fmt(v)}</>
}

type Tile = { id: string; tag: string; stat?: number; unit: string; sub: string; hot?: boolean }

/** 首页「一起来玩」：所有互动玩法的入口，每张卡上都有实时数字，告诉你大家正在玩 */
export default function PlayHub() {
  const now = useNow()
  const { league, home } = useLeague()
  const stats = useHomeStats()
  const { counts } = useCheers()

  const totalCheers = Object.values(counts).reduce((a, b) => a + b, 0) || stats?.cheers || 0
  const ranked = teams.map((t) => ({ t, n: counts[t.id] || 0 })).sort((a, b) => b.n - a.n)
  const homeTeam = home ? teamById(home) : undefined
  const homeRank = homeTeam ? ranked.findIndex((r) => r.t.id === homeTeam.id) + 1 : 0
  const cheerSub = homeTeam && homeRank ? `${homeTeam.name} 人气第 ${homeRank} 名` : ranked[0]?.n ? `人气第一：${ranked[0].t.name}` : '狂点为主队冲人气榜'

  const next = league.games
    .filter((g) => g.A.team && g.B.team && g.status === 'upcoming' && g.startMs > now)
    .sort((x, y) => x.startMs - y.startMs)[0]
  const champLocked = now >= CHAMP_LOCK

  const tiles: Tile[] = [
    { id: 'cheer', tag: 'CHEER', stat: totalCheers || undefined, unit: '次加油', sub: cheerSub, hot: true },
    {
      id: 'talk',
      tag: 'THE STANDS',
      stat: stats ? (stats.comments_today || stats.comments) : undefined,
      unit: stats?.comments_today ? '条今日新留言' : '条留言',
      sub: '回复别人 · 抢本周神评',
      hot: true,
    },
    CARDS_LIVE
      ? { id: 'cards', tag: 'CARDS', stat: stats?.packs, unit: '包已开出', sub: stats?.collectors ? `${stats.collectors} 人在集卡 · 抽传奇球星` : '虎币开卡包 · 组阵容', hot: true }
      : { id: 'ratings', tag: 'RATINGS', stat: stats?.ratings, unit: '次打分', sub: '给球星打星 · 写短评' },
    { id: 'predict', tag: 'PREDICT', stat: stats?.pickers, unit: '人在押虎币', sub: next ? `${next.A.label} vs ${next.B.label} · ${left(next.startMs - now)}` : '押对按彩池分虎币' },
    { id: 'allstar', tag: 'ALL-STAR', stat: stats?.allstar_votes, unit: '票', sub: stats ? `${stats.allstars} 位候选人 · 选首发五虎` : '选出高一、高二首发五虎' },
    { id: 'champion', tag: 'CHAMPION', stat: stats?.champ_picks, unit: '人已押冠军', sub: champLocked ? '已锁定，等开奖' : `押中 +200 · ${left(CHAMP_LOCK - now).replace('锁定', '截止')}` },
  ]

  return (
    <section className="relative mx-auto max-w-7xl px-5 pt-10 md:px-8 md:pt-14" aria-label="一起来玩">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <div className="anton text-sm tracking-[0.3em] text-nk-300">GET IN THE GAME</div>
          <div className="flex items-center gap-2 font-display text-2xl font-black tracking-widest md:text-3xl">
            一起来玩
            <button onClick={showWhatsNew} className="anton rounded bg-rose-500 px-1.5 py-0.5 text-[11px] tracking-[0.2em] text-white">
              NEW
            </button>
          </div>
        </div>
        <button onClick={openFeatureMenu} className="flex items-center gap-1.5 text-sm font-bold tracking-wider text-nk-300 hover:text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
            <circle cx="16.75" cy="16.75" r="3.4" />
          </svg>
          全部功能
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {tiles.map((t, i) => {
          const f = featureById(t.id)!
          return (
            <TiltCard key={t.id} max={6} className="rounded-2xl">
              <motion.button
                onClick={() => goTo(t.id)}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.06, ease }}
                whileTap={{ scale: 0.96 }}
                className="fx-haptic scope-dark group relative flex h-full min-h-[150px] w-full flex-col overflow-hidden rounded-2xl p-3.5 text-left text-white md:min-h-[176px] md:p-5"
                style={{ background: `linear-gradient(140deg, ${f.c1}, ${f.c2})` }}
              >
                <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
                <svg aria-hidden viewBox="0 0 24 24" className="absolute -bottom-3 -right-3 h-20 w-20 text-white/20 transition duration-500 group-hover:-rotate-6 group-hover:scale-110 md:h-28 md:w-28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
                  <path d={f.icon} />
                </svg>
                <span className="relative flex items-center gap-1.5">
                  <span className="anton text-[10px] tracking-[0.25em] text-white/80 md:text-xs">{t.tag}</span>
                  {t.hot && (
                    <span className="flex items-center gap-1 rounded-full bg-black/25 px-1.5 py-px text-[9px] font-black tracking-wider">
                      <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-white" /> 实时
                    </span>
                  )}
                </span>
                <span className="relative mt-0.5 font-display text-[19px] font-black leading-tight tracking-wider md:text-2xl">{f.title}</span>
                <span className="relative mt-auto pt-3">
                  <span className="flex items-baseline gap-1">
                    <span className="anton text-[26px] leading-none md:text-4xl">{t.stat != null ? <Num value={t.stat} /> : '—'}</span>
                    <span className="text-[11px] font-bold text-white/85 md:text-xs">{t.unit}</span>
                  </span>
                  <span className="mt-1.5 flex items-center gap-1 text-[11px] leading-tight text-white/85 md:text-xs">
                    <span className="line-clamp-1">{t.sub}</span>
                    <span aria-hidden className="ml-auto shrink-0 transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </span>
              </motion.button>
            </TiltCard>
          )
        })}
      </div>
    </section>
  )
}
