import { motion } from 'motion/react'
import { BADGES, BADGE_TIERS, type BadgeCat, type BadgeTier } from '../data/league'

/**
 * NBA 2K 风格的能力徽章
 * 等级颜色参照 2K：青铜（古铜）→ 白银（银灰）→ 黄金（金黄）→ 名人堂（紫色）→ 传奇（流光彩虹）
 */
export const TIER_STYLE: Record<BadgeTier, { emblem: string; chip: string; ring: string; ink: string; glow: string; en: string }> = {
  青铜: {
    emblem: 'linear-gradient(145deg,#f6d2ad 0%,#c47e47 45%,#7a4220 100%)',
    chip: 'linear-gradient(90deg,rgb(196 126 71 / 0.28),rgb(122 66 32 / 0.12))',
    ring: 'rgb(214 150 100 / 0.55)',
    ink: '#3b1d08',
    glow: 'none',
    en: 'BRONZE',
  },
  白银: {
    emblem: 'linear-gradient(145deg,#ffffff 0%,#c9d1da 45%,#6f7b88 100%)',
    chip: 'linear-gradient(90deg,rgb(201 209 218 / 0.3),rgb(111 123 136 / 0.12))',
    ring: 'rgb(214 222 230 / 0.6)',
    ink: '#1f252c',
    glow: 'none',
    en: 'SILVER',
  },
  黄金: {
    emblem: 'linear-gradient(145deg,#fff6cf 0%,#f2c94c 40%,#b07a10 100%)',
    chip: 'linear-gradient(90deg,rgb(242 201 76 / 0.32),rgb(176 122 16 / 0.12))',
    ring: 'rgb(242 201 76 / 0.7)',
    ink: '#3a2600',
    glow: '0 0 14px -3px rgb(242 201 76 / 0.65)',
    en: 'GOLD',
  },
  名人堂: {
    emblem: 'linear-gradient(145deg,#f4c8ff 0%,#a64dff 45%,#4b1494 100%)',
    chip: 'linear-gradient(90deg,rgb(166 77 255 / 0.36),rgb(75 20 148 / 0.16))',
    ring: 'rgb(196 128 255 / 0.8)',
    ink: '#ffffff',
    glow: '0 0 18px -3px rgb(166 77 255 / 0.8)',
    en: 'HALL OF FAME',
  },
  传奇: {
    emblem: 'conic-gradient(from 210deg,#ff5fa2,#ffcf5c,#5cffb7,#5cc8ff,#b45cff,#ff5fa2)',
    chip: 'linear-gradient(90deg,rgb(255 95 162 / 0.22),rgb(92 200 255 / 0.22),rgb(180 92 255 / 0.22))',
    ring: 'transparent',
    ink: '#1b0b2e',
    glow: '0 0 22px -4px rgb(255 120 200 / 0.75)',
    en: 'LEGEND',
  },
}

const CAT_ICON: Record<BadgeCat, string> = {
  投篮: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  终结: 'M13 2 4 14h6l-1 8 9-12h-6l1-8z',
  组织: 'M4 12h11l-4-4 1.4-1.4L19 13l-6.6 6.4L11 18l4-4H4z',
  防守: 'M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3z',
  篮板: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1 2.1v4.9H6.1A6 6 0 0 1 11 6.1zm2 0A6 6 0 0 1 17.9 11H13zM6.1 13H11v4.9A6 6 0 0 1 6.1 13zm6.9 0h4.9a6 6 0 0 1-4.9 4.9z',
  精神: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z',
}

const HEX = 'polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)'

/** 六边形徽章图标（带等级色、高光） */
export function BadgeEmblem({ tier, cat, size = 22 }: { tier: BadgeTier; cat: BadgeCat; size?: number }) {
  const s = TIER_STYLE[tier]
  const hi = tier === '名人堂' || tier === '传奇'
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size * 1.1 }}>
      {/* 外框（深色描边，让徽章更立体） */}
      <span className="absolute inset-0" style={{ clipPath: HEX, background: tier === '传奇' ? '#1b0b2e' : 'rgb(0 0 0 / 0.35)' }} />
      <span className={`absolute inset-[1.5px] ${tier === '传奇' ? 'badge-legend-spin' : ''}`} style={{ clipPath: HEX, background: s.emblem }} />
      {hi && <span className="badge-sheen absolute inset-[1.5px]" style={{ clipPath: HEX }} />}
      <svg viewBox="0 0 24 24" className="relative" style={{ width: size * 0.55, height: size * 0.55 }}>
        <path d={CAT_ICON[cat]} fill={s.ink} fillOpacity={tier === '名人堂' ? 1 : 0.85} />
      </svg>
    </span>
  )
}

/** 徽章胶囊：图标 + 名字，整条按等级上色 */
export function BadgeChip({ name, tier, size = 'sm' }: { name: string; tier: BadgeTier; size?: 'sm' | 'md' }) {
  const info = BADGES[name]
  const s = TIER_STYLE[tier] ?? TIER_STYLE['青铜']
  const legend = tier === '传奇'
  const chip = (
    <span
      title={`${name} · ${tier}${info ? `：${info.desc}` : ''}`}
      className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-full font-bold tracking-wider text-white/90 ${
        size === 'md' ? 'py-1 pl-1 pr-3 text-[13px]' : 'py-0.5 pl-0.5 pr-2.5 text-[11px]'
      }`}
      style={{ background: s.chip, boxShadow: `inset 0 0 0 1px ${s.ring}, ${s.glow}` }}
    >
      {(tier === '名人堂' || legend) && <span className="badge-sheen pointer-events-none absolute inset-0" />}
      <BadgeEmblem tier={tier} cat={info?.cat ?? '精神'} size={size === 'md' ? 26 : 20} />
      <span className="relative">{name}</span>
    </span>
  )
  if (!legend) return chip
  // 传奇：流光彩虹描边
  return (
    <span className="badge-legend-ring relative inline-flex rounded-full p-[1.5px]" style={{ boxShadow: s.glow }}>
      <span className="inline-flex rounded-full bg-ink-900">{chip}</span>
    </span>
  )
}

/** 等级图例：青铜 → 传奇 */
export function BadgeLegend() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-md border border-white/[0.07] bg-white/[0.02] px-4 py-3"
    >
      <span className="text-xs tracking-[0.3em] text-white/45">徽章等级</span>
      {BADGE_TIERS.map((t, i) => (
        <span key={t} className="flex items-center gap-2">
          <BadgeEmblem tier={t} cat="精神" size={22} />
          <span className="leading-tight">
            <span className={`block text-[13px] font-bold tracking-widest ${t === '传奇' ? 'badge-legend-text' : ''}`}>{t}</span>
            <span className="num block text-[9px] tracking-[0.2em] text-white/35">{TIER_STYLE[t].en}</span>
          </span>
          {i < BADGE_TIERS.length - 1 && <span className="ml-1 text-white/20">›</span>}
        </span>
      ))}
    </motion.div>
  )
}
