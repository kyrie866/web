import { useId } from 'react'
import { LOGO_PATHS, LOGO_VIEWBOX } from '../../assets/logoPaths'

/** 卡包外观（原创设计）：紫金铝箔袋，锯齿封口 */
export function PackArt({ className = '', legend = false }: { className?: string; legend?: boolean }) {
  const uid = useId().replace(/:/g, '')
  const teeth = Array.from({ length: 20 }, (_, i) => `L${12 + i * 19 + 9.5} ${i % 2 ? 18 : 8}`).join(' ')
  return (
    <svg viewBox="0 0 400 600" className={`block h-auto w-full drop-shadow-[0_30px_50px_rgb(120_40_200/0.55)] ${className}`} aria-label={legend ? '传奇单卡包' : '五虎卡包'}>
      <defs>
        <linearGradient id={`pk-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2e1065" />
          <stop offset="0.45" stopColor="#7c3aed" />
          <stop offset="0.55" stopColor="#a855f7" />
          <stop offset="1" stopColor="#1e0b3a" />
        </linearGradient>
        <linearGradient id={`pkg-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8841f" />
          <stop offset="0.5" stopColor="#fff3c4" />
          <stop offset="1" stopColor="#b8841f" />
        </linearGradient>
        <linearGradient id={`pks-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.65" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`M12 14 ${teeth} L388 14 V586 H12 Z`} fill={`url(#pk-${uid})`} />
      <rect x="12" y="40" width="376" height="14" fill={`url(#pkg-${uid})`} />
      <rect x="12" y="546" width="376" height="14" fill={`url(#pkg-${uid})`} />
      <g fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="2">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${-200 + i * 45} 600 L${200 + i * 45} 0`} />
        ))}
      </g>
      <svg x="110" y="120" width="180" height="174" viewBox={LOGO_VIEWBOX}>
        {LOGO_PATHS.map((p, i) => (
          <path key={i} d={p.d} fill="#f3ddae" />
        ))}
      </svg>
      <text x="200" y="370" textAnchor="middle" fontSize="58" fontWeight="900" letterSpacing="10" fill={`url(#pkg-${uid})`} style={{ fontFamily: 'var(--font-display)' }}>
        {legend ? '传奇卡包' : '五虎卡包'}
      </text>
      <text x="200" y="410" textAnchor="middle" className="anton" fontSize="20" letterSpacing="8" fill="#fff" fillOpacity="0.7">
        WUHU CUP · SERIES 1
      </text>
      <text x="200" y="480" textAnchor="middle" fontSize="22" fontWeight="700" letterSpacing="4" fill="#fff" fillOpacity="0.85" style={{ fontFamily: 'var(--font-display)' }}>
        {legend ? '1 张 · 必出传奇' : '每包 3 张'}
      </text>
      <rect x="12" y="14" width="376" height="572" fill={`url(#pks-${uid})`} className="pk-shine" />
    </svg>
  )
}
