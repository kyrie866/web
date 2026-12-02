import { useTangChallenge } from '../lib/tangChallenge'

const beijingDate = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export default function TangChallenge() {
  const challenge = useTangChallenge()
  const winner = challenge?.winner
  const starts = challenge ? beijingDate.format(new Date(challenge.opensAt)) : '11月29日 19:00'

  return (
    <section aria-labelledby="tang-challenge-title" className="mx-auto max-w-[1400px] px-5 pt-6 sm:px-8 sm:pt-8">
      <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950 via-ink-900 to-ink-900 px-5 py-5 text-white sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="tang-challenge-title" className="font-display text-2xl font-black tracking-wide sm:text-3xl">寻找汤霑挑战</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              首位抽到高二1班汤霑传奇卡的玩家，自动获得 <strong className="text-gold-300">1,000 虎币</strong>。
            </p>
            <p className="mt-1 text-sm text-white/65">北京时间 {starts} 开抽。每抽到一张传奇卡，抽中汤霑的概率为 0.05%。</p>
          </div>
          {challenge?.open && !winner && (
            <a href="#cards" className="rounded-full bg-cyan-300 px-5 py-2 text-sm font-black text-ink-900 hover:bg-cyan-200">去抽卡 →</a>
          )}
        </div>
        <div aria-live="polite" className="mt-4 break-words border-t border-white/15 pt-3 text-sm text-white/80">
          {winner
            ? <>首位抽中者 <strong className="text-cyan-200">{winner.name}</strong> · 北京时间 {beijingDate.format(new Date(winner.at))} · 1,000 虎币已发放</>
            : <>首位抽中者 · {challenge?.open ? '等待首位玩家抽中' : challenge ? '活动尚未开始' : '正在确认活动状态'}</>}
        </div>
      </div>
    </section>
  )
}
