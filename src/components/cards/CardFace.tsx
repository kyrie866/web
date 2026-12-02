import { useId } from 'react'
import { LOGO_PATHS, LOGO_VIEWBOX } from '../../assets/logoPaths'
import { teamById } from '../../data/league'
import { RARITY_NAME, type CatalogCard, type Rarity } from '../../lib/cloud'
import StarCard from '../StarCard'

/** 各稀有度的卡框配色 */
export const RARITY_STYLE: Record<Rarity, { frame: string[]; glow: string; accent: string; text: string }> = {
  animated: { frame: ['#fffbdb', '#fbbf24', '#f97316', '#22d3ee', '#f0fdfa'], glow: '#fb923c', accent: '#67e8f9', text: '#fde68a' },
  legend: { frame: ['#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#f7d774'], glow: '#c084fc', accent: '#f7d774', text: '#fde68a' },
  epic: { frame: ['#fff3c4', '#e8b94a', '#8a6414', '#f5d77a', '#fff3c4'], glow: '#f59e0b', accent: '#fcd34d', text: '#fde68a' },
  rare: { frame: ['#e0f2fe', '#7dd3fc', '#1e40af', '#93c5fd', '#e0f2fe'], glow: '#38bdf8', accent: '#bae6fd', text: '#bae6fd' },
  common: { frame: ['#e2e8f0', '#737f90', '#222a34', '#94a3b8', '#e2e8f0'], glow: '#94a3b8', accent: '#e2e8f0', text: '#e2e8f0' },
}

const OUTER = 'M34 0H466L500 34V628L452 700H48L0 628V34Z'
const INNER = 'M40 12H460L488 40V622L446 688H54L12 622V40Z'

/**
 * 一张卡的正面：有卡面图（用户做的球星卡）就用图，否则按稀有度 + 班级配色自动生成。
 * stars：升星数（0~3），dim：没拥有时变暗
 */
export default function CardFace({ c, stars = 0, dim = false, className = '', tilt = false }: { c: CatalogCard; stars?: number; dim?: boolean; className?: string; tilt?: boolean }) {
  return (
    <div className={`relative ${c.rarity === 'animated' ? 'animated-card' : ''} ${className}`} style={dim ? { filter: 'grayscale(1) brightness(0.45)', opacity: 0.8 } : undefined}>
      {c.art ? (
        <StarCard p={{ id: c.id, name: c.name, team: c.team, number: c.number ?? undefined, card: c.art }} tilt={tilt} />
      ) : (
        <GenCard c={c} />
      )}
      {stars > 0 && (
        <div className="pointer-events-none absolute inset-x-0 -top-1 flex justify-center gap-0.5">
          {Array.from({ length: stars }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className="h-[11%] max-h-5 min-h-2.5 w-auto drop-shadow-[0_1px_3px_rgb(0_0_0/0.7)]">
              <path fill="#fcd34d" stroke="#7c4a03" strokeWidth="1.2" d="M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z" />
            </svg>
          ))}
        </div>
      )}
    </div>
  )
}

/** 自动生成的卡面（没有卡面图的球员卡、班级卡） */
function GenCard({ c }: { c: CatalogCard }) {
  const uid = useId().replace(/:/g, '')
  const id = (s: string) => `${s}-${uid}`
  const t = teamById(c.team)
  const st = RARITY_STYLE[c.rarity]
  const hue = t?.hue ?? 280
  const isTeam = c.kind === 'team'
  const glyph = isTeam ? String(t?.cls ?? '') : c.name.slice(-1)
  const sub = [t?.name, c.number ? `#${c.number}` : null].filter(Boolean).join('  ·  ')
  return (
    <svg viewBox="0 0 500 700" className="block h-auto w-full drop-shadow-[0_14px_24px_rgb(40_10_80/0.45)]" role="img" aria-label={`${c.name} ${RARITY_NAME[c.rarity]}卡 总评 ${c.ovr}`}>
      <defs>
        <linearGradient id={id('f')} x1="0" y1="0" x2="1" y2="1">
          {st.frame.map((col, i) => (
            <stop key={i} offset={i / (st.frame.length - 1)} stopColor={col} />
          ))}
        </linearGradient>
        <radialGradient id={id('bg')} cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor={`hsl(${hue} 70% 52%)`} />
          <stop offset="0.5" stopColor={`hsl(${hue} 60% 24%)`} />
          <stop offset="1" stopColor="#0b0612" />
        </radialGradient>
        <linearGradient id={id('plate')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2035" />
          <stop offset="1" stopColor="#0b0710" />
        </linearGradient>
        <linearGradient id={id('g')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor={st.accent} />
        </linearGradient>
        <pattern id={id('stripe')} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="11" height="22" fill="#fff" />
        </pattern>
        <clipPath id={id('clip')}>
          <path d={INNER} />
        </clipPath>
      </defs>
      <path d={OUTER} fill={`url(#${id('f')})`} />
      <g clipPath={`url(#${id('clip')})`}>
        <rect width="500" height="700" fill={`url(#${id('bg')})`} />
        <rect width="500" height="700" fill={`url(#${id('stripe')})`} opacity="0.05" />
        {/* 篮球纹 */}
        <g fill="none" stroke="#fff" strokeOpacity="0.13" strokeWidth="5">
          <circle cx="250" cy="300" r="190" />
          <path d="M60 300H440M250 110V490M110 165C190 230 190 370 110 435M390 165C310 230 310 370 390 435" />
        </g>
        {/* 主字：球员名字最后一个字 / 班号 */}
        <text x="250" y={isTeam ? 400 : 392} textAnchor="middle" fontSize={isTeam ? 300 : 250} fontWeight="900" fill={`url(#${id('g')})`} fillOpacity="0.95" stroke="#000" strokeOpacity="0.25" strokeWidth="6" style={{ fontFamily: 'var(--font-display)', paintOrder: 'stroke' }}>
          {glyph}
        </text>
        {isTeam && (
          <text x="250" y="470" textAnchor="middle" fontSize="46" fontWeight="900" letterSpacing="14" fill="#fff" fillOpacity="0.85" style={{ fontFamily: 'var(--font-display)' }}>
            班 级 卡
          </text>
        )}
        <rect y="420" width="500" height="280" fill="#000" opacity="0.25" />
      </g>
      <path d={INNER} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="3" />

      {/* 总评 */}
      <g transform="translate(30 30)">
        <path d="M30 0H86L116 30V92L86 122H30L0 92V30Z" fill="#0b0710" fillOpacity="0.85" stroke={`url(#${id('f')})`} strokeWidth="5" />
        <text x="58" y="80" textAnchor="middle" className="anton" fontSize="66" fill={`url(#${id('g')})`}>
          {c.ovr}
        </text>
        <text x="58" y="105" textAnchor="middle" className="anton" fontSize="15" letterSpacing="4" fill="#fff" fillOpacity="0.7">
          OVR
        </text>
      </g>
      {/* 校徽 + 稀有度 */}
      <svg x="404" y="30" width="66" height="64" viewBox={LOGO_VIEWBOX}>
        {LOGO_PATHS.map((p, i) => (
          <path key={i} d={p.d} fill="#fff" fillOpacity="0.9" />
        ))}
      </svg>
      <text x="470" y="128" textAnchor="end" fontSize="26" fontWeight="900" fontStyle="italic" letterSpacing="3" fill={st.text} style={{ fontFamily: 'var(--font-display)' }}>
        {RARITY_NAME[c.rarity]}
      </text>
      {/* 名牌 */}
      <path d="M12 548H190L204 536H296L310 548H488V622L446 688H54L12 622Z" fill={`url(#${id('plate')})`} />
      <path d="M12 548H190L204 536H296L310 548H488" fill="none" stroke={`url(#${id('f')})`} strokeWidth="4" />
      <text x="250" y="584" textAnchor="middle" fontSize="22" fontWeight="700" letterSpacing="4" fill="#fff" fillOpacity="0.65" style={{ fontFamily: 'var(--font-display)' }}>
        {isTeam ? '五虎杯 · 26-27' : sub}
      </text>
      <text x="250" y="650" textAnchor="middle" fontSize={c.name.length > 4 ? 46 : 56} fontWeight="900" letterSpacing="8" fill="#fff" style={{ fontFamily: 'var(--font-display)' }}>
        {c.name}
      </text>
    </svg>
  )
}

/** 卡背：开包时还没翻开的样子，按稀有度发光 */
export function CardBack({ rarity, glow = true }: { rarity: Rarity; glow?: boolean }) {
  const uid = useId().replace(/:/g, '')
  const st = RARITY_STYLE[rarity]
  return (
    <svg viewBox="0 0 500 700" className="block h-auto w-full" aria-hidden>
      <defs>
        <linearGradient id={`cb-f-${uid}`} x1="0" y1="0" x2="1" y2="1">
          {(glow ? st.frame : RARITY_STYLE.common.frame).map((col, i, arr) => (
            <stop key={i} offset={i / (arr.length - 1)} stopColor={col} />
          ))}
        </linearGradient>
        <radialGradient id={`cb-bg-${uid}`} cx="50%" cy="50%" r="70%">
          <stop offset="0" stopColor="#5b21b6" />
          <stop offset="1" stopColor="#12061f" />
        </radialGradient>
        <pattern id={`cb-p-${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 20L20 0L40 20L20 40Z" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="2" />
        </pattern>
      </defs>
      <path d={OUTER} fill={`url(#cb-f-${uid})`} />
      <path d={INNER} fill={`url(#cb-bg-${uid})`} />
      <path d={INNER} fill={`url(#cb-p-${uid})`} />
      <svg x="140" y="220" width="220" height="212" viewBox={LOGO_VIEWBOX}>
        {LOGO_PATHS.map((p, i) => (
          <path key={i} d={p.d} fill="#f3ddae" fillOpacity="0.9" />
        ))}
      </svg>
      <text x="250" y="520" textAnchor="middle" fontSize="44" fontWeight="900" letterSpacing="18" fill="#f3ddae" style={{ fontFamily: 'var(--font-display)' }}>
        五虎卡牌
      </text>
      <text x="250" y="566" textAnchor="middle" className="anton" fontSize="20" letterSpacing="8" fill="#fff" fillOpacity="0.5">
        WUHU CUP 26-27
      </text>
    </svg>
  )
}
