/**
 * 五虎卡牌 · 试玩版（只给管理员自己玩）：页面 lab-n3vh5i.html，不在网站任何地方出现。
 * 和正式卡牌频道同一套界面，但不连服务器（见 mockCloud.ts）：虎币无限、开包不限次数，进度只存在这台设备上。
 * 构建：npx vite build -c vite.lab.config.ts（package.json 的 build 已经带上）
 */
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { initTheme } from '../theme'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/noto-sans-sc/900.css'
import '@fontsource/anton/400.css'
import '../index.css'
import { LeagueProvider } from '../state'
import CardsHub from '../components/cards/CardsHub'
import { loadCards } from '../lib/cardStore'
import { resetLab } from './mockCloud'

function Lab() {
  const [ask, setAsk] = useState(false)
  return (
    <LeagueProvider>
      <div className="sticky top-0 z-50 border-b border-white/10 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 md:px-8">
          <div className="min-w-0">
            <div className="font-display text-lg font-black tracking-widest">五虎卡牌 · 试玩版</div>
            <div className="truncate text-[11px] tracking-wider text-white/50">不连服务器 · 虎币无限 · 开包不限次数 · 进度只存在这台设备上，和正式网站无关</div>
          </div>
          {ask ? (
            <div className="flex shrink-0 items-center gap-2 text-xs">
              <button
                className="rounded-full bg-rose-500 px-3 py-1.5 font-bold text-white"
                onClick={() => {
                  resetLab()
                  loadCards(true)
                  setAsk(false)
                }}
              >
                确定清空
              </button>
              <button className="rounded-full bg-white/10 px-3 py-1.5" onClick={() => setAsk(false)}>
                取消
              </button>
            </div>
          ) : (
            <button className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wider hover:bg-white/20" onClick={() => setAsk(true)}>
              清空重来
            </button>
          )}
        </div>
      </div>
      <main className="pb-16">
        <CardsHub />
      </main>
    </LeagueProvider>
  )
}

initTheme()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
)
