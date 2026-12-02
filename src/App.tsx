import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { LeagueProvider, useLeague } from './state'
import { getItem, setItem } from './storage'
import TeamPicker from './components/TeamPicker'
import Intro from './components/Intro'
import Nav from './components/Nav'
import Hero from './components/Hero'
import ScoreTicker from './components/ScoreTicker'
import TangChallenge from './components/TangChallenge'
import Stages from './components/Stages'
import MyTeam from './components/MyTeam'
import RecentGames from './components/RecentGames'
import Schedule from './components/Schedule'
import Bracket from './components/Bracket'
import Leaders from './components/Leaders'
import Footer from './components/Footer'
import CheerZone from './components/CheerZone'
import Sideline from './components/Sideline'
import TalkBoard from './components/TalkBoard'
import PlayerRatings from './components/PlayerRatings'
import Legacy from './components/Legacy'
import SeniorLegacy from './components/SeniorLegacy'
import Predict from './components/Predict'
import AllStar from './components/AllStar'
import PlayHub from './components/PlayHub'
import HomeBuzz from './components/HomeBuzz'
import HomeStars from './components/HomeStars'
import SubNav from './components/SubNav'
import FeatureMenu from './components/FeatureMenu'
import AccountSheet, { AccountNudge } from './components/Account'
import { useHomeStats } from './lib/homeStats'
import LiveBar from './components/LiveBar'
import AdminPanel from './components/AdminPanel'
import DailyScorePanel from './components/DailyScorePanel'
import CoinGrantPanel from './components/CoinGrantPanel'
import CardsHub from './components/cards/CardsHub'
import { CARDS_LIVE } from './flags'
import TabBar from './components/TabBar'
import WhatsNew from './components/WhatsNew'
import MusicPlayer from './components/MusicPlayer'
import { TABS, installAnchorRouting, useTab } from './tabs'
import { installFx } from './fx'
import { Reveal, SloganBand } from './components/ui'

export default function App() {
  const query = new URLSearchParams(location.search)
  if (query.get('coins') === '1') return <CoinGrantPanel />
  if (query.get('score') === '1') return <DailyScorePanel />
  // 记分后台：网址末尾加 #/admin 打开（需要口令）
  if (location.hash.startsWith('#/admin'))
    return (
      <LeagueProvider>
        <AdminPanel />
      </LeagueProvider>
    )
  return (
    // reducedMotion="user"：系统开启「减少动态效果」时自动关闭大部分动画
    <MotionConfig reducedMotion="user">
      <LeagueProvider>
        <div className="grain relative min-h-screen overflow-x-clip">
          <Shell />
        </div>
      </LeagueProvider>
    </MotionConfig>
  )
}

function Shell() {
  const { picking } = useLeague()
  const [intro, setIntro] = useState(() => getItem('wuhu-cup.intro', 'session') !== '1')
  const endIntro = useCallback(() => {
    setIntro(false)
    setItem('wuhu-cup.intro', '1', 'session')
  }, [])
  useSmoothScroll(!picking && !intro)
  return (
    <AnimatePresence mode="wait">
      {intro ? (
        <Intro key="intro" onDone={endIntro} />
      ) : picking ? (
        <TeamPicker key="picker" />
      ) : (
        <motion.div key="site" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          <Nav />
          <Channels />
          <Footer />
          <div aria-hidden className="h-20 lg:hidden" />
          <TabBar />
          <WhatsNew />
          <FeatureMenu />
          <AccountSheet />
          <AccountNudge />
          <MusicPlayer />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 按频道渲染：同一时间只显示一个频道的区块，切换时淡入 */
function Channels() {
  const tab = useTab()
  const stats = useHomeStats()
  useEffect(() => {
    installAnchorRouting()
    installFx()
  }, [])
  // 切频道时按左右方向滑入（像 App 切 Tab）
  const idx = TABS.findIndex((t) => t.id === tab)
  const prev = useRef(idx)
  const dir = idx >= prev.current ? 1 : -1
  useEffect(() => {
    prev.current = idx
  }, [idx])
  return (
    <AnimatePresence mode="wait" initial={false} custom={dir}>
      <motion.main
        key={tab}
        custom={dir}
        variants={{
          enter: (d: number) => ({ opacity: 0, x: d * 56 }),
          center: { opacity: 1, x: 0 },
          exit: (d: number) => ({ opacity: 0, x: d * -56 }),
        }}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ x: { type: 'spring', stiffness: 380, damping: 36 }, opacity: { duration: 0.2 } }}
      >
        {tab === 'game' && (
          <>
            <Hero />
            <TangChallenge />
            <ScoreTicker />
            <LiveBar />
            <aside aria-label="赛事更新公告" className="mx-auto max-w-[1400px] px-5 pt-6 sm:px-8 sm:pt-8">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-nk-400/30 bg-nk-500/10 px-4 py-4 sm:px-6">
                <span className="shrink-0 rounded-full bg-gold-300 px-3 py-1 text-sm font-black text-ink-900">+200 虎币</span>
                <div className="min-w-0 flex-1 basis-56">
                  <h2 className="font-display text-base font-black tracking-wider text-white">赛事更新补偿</h2>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">周四、周五的比分和竞猜结果已补齐。为补偿这几天的更新延迟，11 月 27 日已为当时的所有用户自动发放 200 虎币。</p>
                </div>
                <a href="#predict" className="shrink-0 rounded-full border border-nk-400/35 px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-nk-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-nk-400">查看虎币 →</a>
              </div>
            </aside>
            <HomeStars />
            <Reveal>
              <PlayHub />
            </Reveal>
            <Reveal>
              <HomeBuzz today={stats?.comments_today} />
            </Reveal>
            <Reveal>
              <Stages />
            </Reveal>
            <Reveal>
              <MyTeam />
            </Reveal>
            <Reveal>
              <RecentGames />
            </Reveal>
            <SloganBand words={['为班级而战', 'FIGHT FOR THE CLASS', '每一分都算数', 'NEVER GIVE UP']} />
            <Schedule />
            <Bracket />
          </>
        )}
        {tab === 'play' && (
          <div className="pt-6 md:pt-10">
            <SubNav tab="play" />
            <PlayerRatings />
            <Reveal>
              <Predict />
            </Reveal>
            <SloganBand words={['你押谁赢', 'WHO YOU GOT', '全明星由你选', 'ALL-STAR']} />
            <AllStar />
          </div>
        )}
        {CARDS_LIVE && tab === 'cards' && (
          <div className="pt-6 md:pt-10">
            <SubNav tab="cards" />
            <CardsHub />
          </div>
        )}
        {tab === 'stands' && (
          <div className="pt-6 md:pt-10">
            <SubNav tab="stands" />
            <Reveal>
              <CheerZone />
            </Reveal>
            <Reveal>
              <TalkBoard />
            </Reveal>
            <SloganBand words={['为主队呐喊', 'MAKE SOME NOISE', '文明观赛', '友谊第一']} />
            <Reveal>
              <Sideline />
            </Reveal>
          </div>
        )}
        {tab === 'honor' && (
          <div className="pt-6 md:pt-10">
            <SubNav tab="honor" />
            <Legacy />
            <SloganBand reverse words={['永不言弃', '允公允能', '日新月异', '冠军只有一个']} />
            <Reveal>
              <Leaders />
            </Reveal>
          </div>
        )}
        {tab === 'senior' && <SeniorLegacy />}
      </motion.main>
    </AnimatePresence>
  )
}

/** 桌面端平滑滚动（触屏保持原生滚动） */
function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.1 })
    ;(window as unknown as { __lenis?: Lenis }).__lenis = lenis
    let id = 0
    const raf = (t: number) => {
      lenis.raf(t)
      id = requestAnimationFrame(raf)
    }
    id = requestAnimationFrame(raf)
    return () => {
      cancelAnimationFrame(id)
      lenis.destroy()
    }
  }, [enabled])
}
