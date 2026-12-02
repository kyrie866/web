import LogoMark from './LogoMark'
import { dataUpdatedAt, season } from '../data/league'
import { fmtDate } from '../data/engine'


export default function Footer() {
  return (
    <footer className="relative mt-10 overflow-hidden border-t border-white/[0.06]">
      {/* 收尾口号 */}
      <div className="scope-dark relative overflow-hidden bg-nk-600">
        <div className="halftone absolute inset-0 opacity-50" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 md:flex-row md:items-end md:justify-between md:px-8 md:py-20">
          <div>
            <div className="anton text-lg tracking-[0.3em] text-gold-200">ARE YOU READY?</div>
            <div className="mt-2 font-display text-4xl font-black leading-tight md:text-7xl">
              下一个冠军，
              <br />
              会是你的班级吗？
            </div>
          </div>
          <a href="#cheer" className="fx-magnet cut inline-flex min-h-12 items-center self-start bg-white px-8 text-[15px] font-black tracking-[0.15em] text-ink-950 md:self-auto">
            为主队呐喊 →
          </a>
        </div>
      </div>
      {/* 超大淡色字标 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -bottom-[0.32em] text-center font-display text-[30vw] leading-none font-black tracking-[0.1em] text-white/[0.025] select-none md:text-[18rem]"
      >
        {season.name}
      </div>
      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-4">
          <LogoMark className="h-14 w-14 opacity-90" />
          <div>
            <div className="font-display text-xl font-black tracking-[0.2em]">{season.fullName}</div>
            <div className="mt-1 text-xs tracking-[0.25em] text-white/40">
              主办：{season.organizer} · {season.motto}
            </div>
          </div>
        </div>
        <div className="text-xs leading-relaxed tracking-wider text-white/45 md:text-right">
          <div>数据更新至 {fmtDate(dataUpdatedAt)} · 赛程与比分以组委会公布为准</div>
          <div className="num mt-1 tracking-[0.2em]">© 2026 WUHU CUP · NANKAI HIGH SCHOOL</div>

        </div>
      </div>
    </footer>
  )
}
