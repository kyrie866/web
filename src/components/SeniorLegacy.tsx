import type { StarPlayer } from '../data/league'
import StarCard from './StarCard'

const players: StarPlayer[] = [
  { id: 'senior-liu-luoyi', name: '刘洛伊', card: { src: 'legacy/senior-players/liu-luoyi.webp', w: 720, h: 922, plate: [360, 796] } },
  { id: 'senior-zhang-jiaqi', name: '张家琦', card: { src: 'legacy/senior-players/zhang-jiaqi.webp', w: 720, h: 922, plate: [360, 806] } },
  { id: 'senior-wang-weiran', name: '王巍然', card: { src: 'legacy/senior-players/wang-weiran.webp', w: 720, h: 922, plate: [360, 810] } },
  { id: 'senior-li-yuanzhao', name: '李沅钊', card: { src: 'legacy/senior-players/li-yuanzhao.webp', w: 720, h: 922, plate: [360, 806] } },
  { id: 'senior-liu-chengjun', name: '刘成君', card: { src: 'legacy/senior-players/liu-chengjun.webp', w: 720, h: 922, plate: [360, 797] } },
  { id: 'senior-bie-cangyou', name: '别苍佑', card: { src: 'legacy/senior-players/bie-cangyou.webp', w: 720, h: 922, plate: [360, 808] } },
  { id: 'senior-zhao-yibo', name: '赵艺博', card: { src: 'legacy/senior-players/zhao-yibo.webp', w: 720, h: 922, plate: [360, 809] } },
  { id: 'senior-ma-yingzhe', name: '马英哲', card: { src: 'legacy/senior-players/ma-yingzhe.webp', w: 720, h: 926, plate: [360, 811] } },
  { id: 'senior-yue-muchen', name: '岳沐辰', card: { src: 'legacy/senior-players/yue-muchen.webp', w: 720, h: 926, plate: [360, 810] } },
]

export default function SeniorLegacy() {
  return (
    <section id="senior-legacy" aria-labelledby="senior-legacy-heading" className="scope-dark relative isolate overflow-hidden bg-[#10071e] pb-16 pt-24 md:pb-24 md:pt-32">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,#50247a_0%,transparent_60%),radial-gradient(ellipse_at_50%_100%,#261644_0%,transparent_64%)]" />
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <header className="text-center">
          <h2 id="senior-legacy-heading" className="gold-metal font-display text-3xl font-black tracking-wide sm:text-5xl lg:text-6xl">
            历代五虎精神传承
          </h2>
          <h3 className="mt-4 flex items-center justify-center gap-4 text-sm font-bold tracking-[0.2em] text-gold-200 sm:text-lg">
            <span aria-hidden className="h-px w-8 bg-gold-300/50 sm:w-16" />
            现役高三球员
            <span aria-hidden className="h-px w-8 bg-gold-300/50 sm:w-16" />
          </h3>
        </header>
        <ul className="mt-8 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-6 md:mt-12 lg:gap-9">
          {players.map((player) => (
            <li key={player.id} className="min-w-0">
              <StarCard p={player} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
