import { LOGO_PATHS, LOGO_VIEWBOX } from '../assets/logoPaths'
import { teamById, type StarPlayer } from '../data/league'
import { TiltCard, asset } from './ui'

/**
 * 球星卡：卡面图（透明底）+ 名牌上叠名字和班级，原来的队标位置盖上校徽。
 * 叠字用和卡面同尺寸的 SVG，任意大小都对得齐。
 * tools/make-card.mjs 生成的卡名字、校徽已经画在图里，card 不带 logo / plate，这里就什么都不叠。
 */
export default function StarCard({ p, className = '', tilt = true, sizes }: { p: StarPlayer; className?: string; tilt?: boolean; sizes?: string }) {
  const c = p.card
  if (!c) return null
  const t = p.team ? teamById(p.team) : undefined
  const mask = `url(${asset(c.src)})`
  const logo = c.logo
  const plate = c.plate
  const cover = c.plateCover
  const ovrLabel = c.ovrLabel
  const k = plate?.[2] ?? 1
  const body = (
    <div className="relative" style={{ aspectRatio: `${c.w} / ${c.h}` }}>
      <img src={asset(c.src)} alt={[p.name, c.ratingLabel ?? ovrLabel?.[0], '球星卡'].filter(Boolean).join(' ')} loading="lazy" decoding="async" sizes={sizes} className="absolute inset-0 h-full w-full select-none drop-shadow-[0_18px_30px_rgb(60_10_110/0.45)]" draggable={false} />
      {(logo || plate || ovrLabel) && (
        <svg viewBox={`0 0 ${c.w} ${c.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id={`sc-${p.id}`} cx="50%" cy="40%" r="60%">
              <stop offset="0" stopColor="#3a1f5c" />
              <stop offset="1" stopColor="#120820" />
            </radialGradient>
            <linearGradient id={`sc-ring-${p.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="0.5" stopColor="#e7c58a" />
              <stop offset="1" stopColor="#a8761c" />
            </linearGradient>
          </defs>
          {/* 校徽盖住原来的队标 */}
          {logo && (
            <>
              <circle cx={logo[0]} cy={logo[1]} r={logo[2]} fill={`url(#sc-${p.id})`} stroke={`url(#sc-ring-${p.id})`} strokeWidth={logo[2] / 10} />
              <svg x={logo[0] - logo[2] * 0.72} y={logo[1] - logo[2] * 0.72} width={logo[2] * 1.44} height={logo[2] * 1.44} viewBox={LOGO_VIEWBOX}>
                {LOGO_PATHS.map((d, i) => (
                  <path key={i} d={d.d} fill="#fff" />
                ))}
              </svg>
            </>
          )}
          {/* 名牌：班级 + 名字（plate 第三个数是字号缩放，名牌窄的卡用） */}
          {plate && (
            <>
              {cover && <rect x={cover[0]} y={cover[1]} width={cover[2]} height={cover[3]} rx="6" fill="#0a1221" />}
              <text x={plate[0]} y={plate[1] - 24 * k} textAnchor="middle" fontSize={26 * k} fontWeight="700" letterSpacing={4 * k} fill="#fff" fillOpacity="0.8" style={{ fontFamily: 'var(--font-display)', paintOrder: 'stroke' }} stroke="#000" strokeOpacity="0.45" strokeWidth={4 * k}>
                {[t?.name, p.number != null ? `#${p.number}` : null].filter(Boolean).join('  ·  ')}
              </text>
              <text x={plate[0]} y={plate[1] + 38 * k} textAnchor="middle" fontSize={66 * k} fontWeight="900" letterSpacing={10 * k} fill="#fff" style={{ fontFamily: 'var(--font-display)', paintOrder: 'stroke' }} stroke="#000" strokeOpacity="0.55" strokeWidth={8 * k}>
                {p.name}
              </text>
            </>
          )}
          {ovrLabel && (
            <text x={ovrLabel[1]} y={ovrLabel[2]} textAnchor="middle" fontSize="36" letterSpacing="2" fill="#0a382b" stroke="#f4ffe9" strokeWidth="2.5" style={{ fontFamily: 'Anton, sans-serif', paintOrder: 'stroke' }}>
              {ovrLabel[0]}
            </text>
          )}
        </svg>
      )}
      {/* 全息流光，只在卡面形状内 */}
      <span aria-hidden className="sc-holo pointer-events-none absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }} />
    </div>
  )
  return tilt ? (
    <TiltCard max={9} className={className}>
      {body}
    </TiltCard>
  ) : (
    <div className={className}>{body}</div>
  )
}
