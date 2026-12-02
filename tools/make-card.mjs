// 球星卡生成器：抠好的球员照片（tools/cutouts/<id>.png + .json）+ 原创卡框 → public/players/cards/<id>.webp
// 用法：node tools/make-card.mjs [id ...]        不写 id 就把 tools/cards.json 里的全做一遍
// 先用 tools/cutout.py 抠图，它会顺带量出头顶、脸的中轴和头宽，这里按这三个数把人摆正：
//   “脸的中轴”和“身体重心”取中间对准卡片正中（只按脸对，被挡掉半边身子的人会显得偏；只按身子对，头又歪），
//   头顶统一在同一高度，头宽统一，所以每张卡里的人一样大、一样居中。个别想微调的在 cards.json 里写 dx / dy / zoom
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { chromium } = createRequire(import.meta.url)('playwright')
const OUT_W = 720 // 成品宽度，高度 = 720 * 700 / 500 = 1008

const PALETTE = {
  animated: { label: '动画', en: 'ANIMATED', frame: ['#fff3ad', '#f97316', '#06b6d4', '#5eead4', '#fff3ad'], bg: ['#f97316', '#164e63', '#172554', '#090821'], plate: ['#153b46', '#0a1020'], glow: '#fb923c', accent: '#67e8f9' },
  common: { label: '黑铁', en: 'BLACK IRON', frame: ['#e2e8f0', '#737f90', '#222a34', '#94a3b8', '#e2e8f0'], bg: ['#596774', '#273442', '#131a24', '#080a0f'], plate: ['#232c38', '#090f16'], glow: '#94a3b8', accent: '#e2e8f0' },
  rare: { label: '稀有', en: 'RARE', frame: ['#e0f2fe', '#7dd3fc', '#1e40af', '#93c5fd', '#e0f2fe'], bg: ['#3b82f6', '#1d4ed8', '#0b1f5c', '#040a22'], plate: ['#0f1b45', '#050816'], glow: '#38bdf8', accent: '#bae6fd' },
  epic: { label: '史诗', en: 'EPIC', frame: ['#fff3c4', '#e8b94a', '#8a6414', '#f5d77a', '#fff3c4'], bg: ['#f59e0b', '#9a5b06', '#3b2003', '#120a01'], plate: ['#33210a', '#0f0903'], glow: '#fbbf24', accent: '#fde68a' },
  legend: { label: '传奇', en: 'LEGEND', frame: ['#f7d774', '#ff7ac6', '#a855f7', '#38bdf8', '#f7d774'], bg: ['#d946ef', '#6d28d9', '#220a45', '#0a0418'], plate: ['#2a0b3d', '#0c0414'], glow: '#e879f9', accent: '#f5d0fe' },
}

const OUTER = 'M34 0H466L500 34V628L452 700H48L0 628V34Z'
const INNER = 'M40 12H460L488 40V622L446 688H54L12 622V40Z'
const HEAD_TOP = 116 // 头顶在卡上的高度
const HEAD_W = 126 // 头（连头发）在卡上的宽度：越大人越近，126 大约是“腰部以上”的取景
const PLATE_Y = 548 // 名牌上沿

const b64 = (p) => readFileSync(p).toString('base64')
const anton = b64(join(ROOT, 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'))
const logoSrc = readFileSync(join(ROOT, 'src/assets/logoPaths.ts'), 'utf8')
const LOGO_VIEWBOX = logoSrc.match(/LOGO_VIEWBOX = '([^']+)'/)[1]
const LOGO_PATHS = [...logoSrc.matchAll(/d: '([^']+)'/g)].map((m) => m[1])

/** 虎纹：从卡边伸进来的一条锥形纹，左右镜像 */
function stripe(y, len, thick, curve) {
  return `M0 ${y - thick} C ${len * 0.45} ${y - thick + curve}, ${len * 0.8} ${y + curve * 0.6}, ${len} ${y + curve} C ${len * 0.7} ${y + curve * 0.4 + thick * 0.3}, ${len * 0.35} ${y + thick * 0.9}, 0 ${y + thick} Z`
}

function cardSvg(c) {
  const pal = PALETTE[c.rarity]
  const m = JSON.parse(readFileSync(join(ROOT, 'tools/cutouts', `${c.id}.json`), 'utf8'))
  const s = (HEAD_W / m.headW) * (c.zoom ?? 1)
  const iw = m.w * s
  const ih = m.h * s
  // scene 模式（整段抠图，旁边队友也在）只按脸对中
  const axis = m.bodyCx != null && !m.scene ? (m.cx + m.bodyCx) / 2 : m.cx
  const ix = 250 - axis * s + (c.dx ?? 0)
  const iy = HEAD_TOP - m.top * s + (c.dy ?? 0)
  const photo = b64(join(ROOT, 'tools/cutouts', `${c.id}.png`))
  const stops = (arr) => arr.map((col, i) => `<stop offset="${i / (arr.length - 1)}" stop-color="${col}"/>`).join('')
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    const a1 = a - 0.045
    const a2 = a + 0.045
    const R = 700
    return `<path d="M250 230L${250 + Math.cos(a1) * R} ${230 + Math.sin(a1) * R}L${250 + Math.cos(a2) * R} ${230 + Math.sin(a2) * R}Z" opacity="${i % 2 ? 0.05 : 0.09}"/>`
  }).join('')
  const stripes = [
    [150, 120, 10, 18],
    [205, 92, 8, 14],
    [300, 128, 11, 20],
    [360, 84, 7, 12],
    [440, 110, 9, 16],
  ]
    .map(([y, l, t, cv]) => `<path d="${stripe(y, l, t, cv)}"/><path d="${stripe(y, l, t, cv)}" transform="translate(500 0) scale(-1 1)"/>`)
    .join('')
  const num = String(c.number ?? c.mark ?? '') // 背景大字：球衣号，照片里看不到号码时用 mark（比如班号）
  const sub = [c.team, c.number != null ? `#${c.number}` : null].filter(Boolean).join('  ·  ')
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="500" height="700">
  <defs>
    <style>
      @font-face { font-family: Anton; src: url(data:font/woff2;base64,${anton}) format('woff2'); }
      .anton { font-family: Anton, sans-serif; }
      .cjk { font-family: 'Noto Sans CJK SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif; font-weight: 900; }
    </style>
    <linearGradient id="f" x1="0" y1="0" x2="1" y2="1">${stops(pal.frame)}</linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0.35">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="bg" cx="50%" cy="34%" r="72%">
      <stop offset="0" stop-color="${pal.bg[0]}"/><stop offset="0.35" stop-color="${pal.bg[1]}"/><stop offset="0.72" stop-color="${pal.bg[2]}"/><stop offset="1" stop-color="${pal.bg[3]}"/>
    </radialGradient>
    <radialGradient id="halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${pal.accent}" stop-opacity="0.55"/><stop offset="0.6" stop-color="${pal.glow}" stop-opacity="0.18"/><stop offset="1" stop-color="${pal.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${pal.accent}"/></linearGradient>
    <linearGradient id="numg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.accent}" stop-opacity="0.32"/><stop offset="1" stop-color="${pal.accent}" stop-opacity="0.04"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.plate[0]}"/><stop offset="1" stop-color="${pal.plate[1]}"/></linearGradient>
    <linearGradient id="fadeb" gradientUnits="userSpaceOnUse" x1="0" y1="470" x2="0" y2="${PLATE_Y + 4}">
      <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="pm" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700"><rect width="500" height="700" fill="url(#fadeb)"/></mask>
    <linearGradient id="fadeh" gradientUnits="userSpaceOnUse" x1="12" y1="0" x2="488" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.13" stop-color="#fff"/><stop offset="0.87" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="ph" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700"><rect width="500" height="700" fill="url(#fadeh)"/></mask>
    <pattern id="dia" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.4" height="18" fill="#fff"/><rect width="18" height="1.4" fill="#fff"/></pattern>
    <filter id="rim" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d"/>
      <feFlood flood-color="${pal.accent}" result="c1"/><feComposite in="c1" in2="d" operator="in" result="edge"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="b"/>
      <feFlood flood-color="${pal.glow}" flood-opacity="0.75" result="c2"/><feComposite in="c2" in2="b" operator="in" result="glow"/>
      <feComponentTransfer in="SourceGraphic" result="pic"><feFuncR type="linear" slope="1.06" intercept="-0.02"/><feFuncG type="linear" slope="1.06" intercept="-0.02"/><feFuncB type="linear" slope="1.06" intercept="-0.01"/></feComponentTransfer>
      <feMerge><feMergeNode in="glow"/><feMergeNode in="edge"/><feMergeNode in="pic"/></feMerge>
    </filter>
    <radialGradient id="spot" gradientUnits="userSpaceOnUse" cx="250" cy="330" r="280" gradientTransform="translate(250 330) scale(0.78 1.2) translate(-250 -330)">
      <stop offset="0" stop-color="${pal.bg[3]}" stop-opacity="0"/><stop offset="0.6" stop-color="${pal.bg[3]}" stop-opacity="0"/>
      <stop offset="0.85" stop-color="${pal.bg[3]}" stop-opacity="0.5"/><stop offset="1" stop-color="${pal.bg[3]}" stop-opacity="0.7"/>
    </radialGradient>
    <mask id="am" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700" style="mask-type:alpha"><image href="data:image/png;base64,${photo}" x="${ix.toFixed(1)}" y="${iy.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" preserveAspectRatio="none"/></mask>
    <clipPath id="clip"><path d="${INNER}"/></clipPath>
  </defs>

  <path d="${OUTER}" fill="url(#f)"/>
  <path d="${OUTER}" fill="url(#sheen)" opacity="0.6"/>
  <g clip-path="url(#clip)">
    <rect width="500" height="700" fill="url(#bg)"/>
    <g fill="#fff">${rays}</g>
    <rect width="500" height="700" fill="url(#dia)" opacity="0.05"/>
    <g fill="${pal.accent}" opacity="0.16">${stripes}</g>
    <circle cx="250" cy="250" r="190" fill="url(#halo)"/>
    <g fill="none" stroke="${pal.accent}" stroke-linecap="round">
      <circle cx="250" cy="250" r="168" stroke-opacity="0.22" stroke-width="2"/>
      <path d="M118 145A168 168 0 0 1 382 145" stroke-opacity="0.55" stroke-width="4"/>
      <circle cx="250" cy="250" r="186" stroke-opacity="0.12" stroke-width="1.5" stroke-dasharray="3 9"/>
    </g>
    <text x="250" y="${num.length > 1 ? 420 : 430}" text-anchor="middle" class="anton" font-size="${num.length > 1 ? 330 : 360}" fill="url(#numg)" stroke="${pal.accent}" stroke-opacity="0.35" stroke-width="2.5">${num}</text>
    <text class="anton" font-size="30" letter-spacing="7" fill="${pal.accent}" fill-opacity="0.45" transform="translate(48 ${PLATE_Y - 20}) rotate(-90)">${c.pinyin}</text>
    <text class="anton" font-size="13" letter-spacing="5" fill="#fff" fill-opacity="0.35" transform="translate(462 ${PLATE_Y - 20}) rotate(-90)">WUHU CUP · 26-27</text>
    <g mask="url(#ph)"><g mask="url(#pm)">
      <image href="data:image/png;base64,${photo}" x="${ix.toFixed(1)}" y="${iy.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" filter="url(#rim)" preserveAspectRatio="none"/>
      ${m.scene ? '<rect width="500" height="700" fill="url(#spot)" mask="url(#am)"/>' : ''}
    </g></g>
    <rect y="${PLATE_Y - 70}" width="500" height="70" fill="url(#plate)" opacity="0" />
  </g>
  <path d="${INNER}" fill="none" stroke="#000" stroke-opacity="0.45" stroke-width="3"/>
  <path d="${INNER}" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="1" transform="translate(250 350) scale(0.985) translate(-250 -350)"/>

  <!-- 名牌 -->
  <path d="M12 ${PLATE_Y}H190L204 ${PLATE_Y - 12}H296L310 ${PLATE_Y}H488V622L446 688H54L12 622Z" fill="url(#plate)"/>
  <path d="M12 ${PLATE_Y}H190L204 ${PLATE_Y - 12}H296L310 ${PLATE_Y}H488" fill="none" stroke="url(#f)" stroke-width="4"/>
  <text x="250" y="${PLATE_Y + (c.caption ? 27 : 34)}" text-anchor="middle" class="cjk" font-size="21" letter-spacing="4" fill="#fff" fill-opacity="0.7">${sub}</text>
  <text x="250" y="${PLATE_Y + (c.caption ? 77 : 96)}" text-anchor="middle" class="cjk" font-size="${c.caption ? 44 : c.name.length > 3 ? 48 : 58}" letter-spacing="10" fill="url(#g)">${c.name}</text>
  ${c.caption
    ? `<text x="250" y="${PLATE_Y + 105}" text-anchor="middle" class="cjk" font-size="17" fill="#fff">${c.caption[0]}</text>
       <text x="250" y="${PLATE_Y + 129}" text-anchor="middle" class="cjk" font-size="19" letter-spacing="4" fill="${pal.accent}">${c.caption[1]}</text>`
    : `<text x="250" y="${PLATE_Y + 124}" text-anchor="middle" class="anton" font-size="15" letter-spacing="7" fill="${pal.accent}" fill-opacity="0.6">${c.pinyin}</text>`}

  <!-- 总评 -->
  <g transform="translate(30 30)">
    <path d="M30 0H86L116 30V92L86 122H30L0 92V30Z" fill="${pal.plate[1]}" fill-opacity="0.88" stroke="url(#f)" stroke-width="5"/>
    <path d="M30 0H86L116 30V92L86 122H30L0 92V30Z" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="1" transform="translate(58 61) scale(0.88) translate(-58 -61)"/>
    <text x="58" y="80" text-anchor="middle" class="anton" font-size="66" fill="url(#g)">${c.ovr}</text>
    <text x="58" y="105" text-anchor="middle" class="anton" font-size="15" letter-spacing="4" fill="#fff" fill-opacity="0.7">OVR</text>
  </g>
  <!-- 校徽 + 稀有度 -->
  <svg x="404" y="30" width="66" height="64" viewBox="${LOGO_VIEWBOX}">
    ${LOGO_PATHS.map((d) => `<path d="${d}" fill="#fff" fill-opacity="0.92"/>`).join('')}
  </svg>
  <text x="470" y="128" text-anchor="end" class="cjk" font-size="26" font-style="italic" letter-spacing="3" fill="${pal.accent}">${pal.label}</text>
</svg>`
}

const all = JSON.parse(readFileSync(join(ROOT, 'tools/cards.json'), 'utf8'))
const want = process.argv.slice(2)
const list = want.length ? all.filter((c) => want.includes(c.id)) : all
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
const python = process.platform === 'win32' ? 'python' : 'python3'
const scratch = mkdtempSync(join(tmpdir(), 'wuhu-card-'))
const png = join(scratch, 'card.png')
try {
  const page = await browser.newPage({ viewport: { width: 500, height: 700 }, deviceScaleFactor: OUT_W / 500 })
  for (const c of list) {
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${cardSvg(c)}</body></html>`)
    await page.evaluate(() => document.fonts.ready)
    await page.locator('svg').first().screenshot({ path: png, omitBackground: true })
    const out = join(ROOT, 'public/players/cards', `${c.file ?? c.id}.webp`)
    execFileSync(python, ['-c', "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], 'WEBP', quality=88, method=6)", png, out])
    console.log('done', c.id, out)
  }
} finally {
  await browser.close()
  try {
    unlinkSync(png)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  rmdirSync(scratch)
}
