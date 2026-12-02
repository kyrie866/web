/**
 * 试玩版（lab）的「假服务器」：只给 lab 页面用（vite.lab.config.ts 把所有 lib/cloud 的引用换成这里）。
 * 不联网：卡池用打包时的快照（catalog.json），开包 / 合成 / 阵容全在本机算，存在 localStorage（wuhu-lab.v1），
 * 跟正式网站的虎币、卡、排行榜完全没关系。虎币无限、开包不限次数。
 * 抽卡规则和数据库一致：_pick_rarity / _draw_card / 保底 / 虎魄 / 合成价。
 */
export * from '../lib/cloud'
export async function fetchTangChallenge() { return null }
import type { CatalogCard, CollectorRow, LineupRow, MyCards, PackCard, Rarity } from '../lib/cloud'
import catalogJson from './catalog.json'

const CATALOG = catalogJson as CatalogCard[]
const KEY = 'wuhu-lab.v1'
const ORDER: Rarity[] = ['animated', 'legend', 'epic', 'rare', 'common']
export const LAB_COINS = 999999

type Save = { owned: Record<string, number>; dust: number; pity: number; packs: number; nick: string | null; team: string | null; lineup: { slot: number; id: string; since: string }[] }
const empty = (): Save => ({ owned: {}, dust: 0, pity: 0, packs: 0, nick: null, team: null, lineup: [] })
function load(): Save {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return empty()
  }
}
function save(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* 隐私模式存不了就只在内存里玩 */
  }
}
let mem = load()
const commit = (s: Save) => {
  mem = s
  save(s)
}
/** 清空试玩进度 */
export function resetLab() {
  commit(empty())
}

const delay = <T,>(v: T, ms = 250) => new Promise<T>((r) => setTimeout(() => r(v), ms))

function me(): MyCards {
  const s = mem
  return {
    owned: Object.entries(s.owned).map(([id, cnt]) => ({ id, cnt })),
    dust: s.dust,
    pity: s.pity,
    packs: s.packs,
    today: 0,
    free: false,
    balance: LAB_COINS,
    nick: s.nick,
    team: s.team,
    lineup: s.lineup,
    pts: 0,
    rk: null,
  }
}

function pickRarity(slot: number, force: boolean): Rarity {
  const x = Math.random()
  if (force) return 'legend'
  if (x >= 0.9995) return 'animated'
  if (slot < 3) return x < 0.02 ? 'legend' : x < 0.1 ? 'epic' : x < 0.18 ? 'common' : 'rare'
  return x < 0.04 ? 'legend' : x < 0.2 ? 'epic' : x < 0.36 ? 'common' : 'rare'
}
function drawCard(r: Rarity): CatalogCard {
  const selected = r === 'animated' && !CATALOG.some((c) => c.rarity === r) ? 'rare' : r
  const tries = ORDER.slice(ORDER.indexOf(selected))
  for (const t of tries) {
    const pool = CATALOG.filter((c) => c.rarity === t)
    if (t === 'legend') {
      const teacher = pool.find((c) => c.id === 'x-liu-peihang')
      if (teacher && (pool.length === 1 || Math.random() < 0.0025)) return teacher
      const others = pool.filter((c) => c.id !== 'x-liu-peihang')
      if (others.length) return others[Math.floor(Math.random() * others.length)]
    } else if (pool.length) return pool[Math.floor(Math.random() * pool.length)]
  }
  throw new Error('empty pool')
}
const dustFor = (r: Rarity, maxed: boolean) => ({ animated: 150, legend: 100, epic: 40, rare: 15, common: 5 })[r] * (maxed ? 2 : 1)
const craftCost = (r: Rarity) => ({ animated: 1600, legend: 800, epic: 320, rare: 120, common: 40 })[r]

export const fetchCatalog = () => delay(CATALOG.map((c) => ({ ...c, owners: mem.owned[c.id] ? 1 : 0 })), 150)
export const fetchMyCards = () => delay(me(), 150)
export const fetchScores = () => Promise.resolve([] as never[])

function drawPack(legend: boolean) {
  const s: Save = { ...mem, owned: { ...mem.owned } }
  let legendHit = false
  const cards: PackCard[] = []
  for (let i = 1; i <= (legend ? 1 : 3); i++) {
    const force = i === 3 && !legendHit && s.pity >= 9
    const c = drawCard(legend ? 'legend' : pickRarity(i, force))
    if (c.rarity === 'legend') legendHit = true
    const old = s.owned[c.id]
    let gain = 0
    if (old == null) s.owned[c.id] = 1
    else if (old < 4) {
      s.owned[c.id] = old + 1
      gain = dustFor(c.rarity, false)
    } else gain = dustFor(c.rarity, true)
    s.dust += gain
    cards.push({ id: c.id, rarity: c.rarity, isNew: old == null, stars: Math.min((old ?? 0) + 1, 4) - 1, dust: gain })
  }
  s.packs += 1
  if (!legend) s.pity = legendHit ? 0 : s.pity + 1
  commit(s)
  return delay({ cards, me: me() }, 400)
}

export const openPack = () => drawPack(false)
export const openLegendPack = (_request: string) => drawPack(true)
let bonus: { choice: number; amount: number } | null = null
export const fetchCoinBonus = () => delay(bonus)
export const drawCoinBonus = (choice: number) => {
  bonus ??= { choice, amount: 20 }
  return delay({ draw: bonus, me: me() })
}

export function craftCard(id: string) {
  const c = CATALOG.find((x) => x.id === id)
  if (!c) return Promise.reject(new Error('no card'))
  const cost = craftCost(c.rarity)
  if (mem.dust < cost) return Promise.reject(new Error(`no dust ${mem.dust}`))
  if ((mem.owned[id] ?? 0) >= 4) return Promise.reject(new Error('maxed'))
  commit({ ...mem, dust: mem.dust - cost, owned: { ...mem.owned, [id]: (mem.owned[id] ?? 0) + 1 } })
  return delay(me())
}

export function saveLineup(nick: string, team: string | null, ids: string[]) {
  const n = nick.trim().slice(0, 16)
  if (!n) return Promise.reject(new Error('empty'))
  if (ids.length > 5) return Promise.reject(new Error('too many'))
  if (new Set(ids).size !== ids.length) return Promise.reject(new Error('duplicate'))
  if (ids.some((id) => !mem.owned[id])) return Promise.reject(new Error('not owned'))
  const now = new Date().toISOString()
  const lineup = ids.map((id, i) => {
    const old = mem.lineup.find((x) => x.slot === i + 1 && x.id === id)
    return { slot: i + 1, id, since: old?.since ?? now }
  })
  commit({ ...mem, nick: n, team: team || null, lineup })
  return delay(me())
}

/** 排行榜：试玩版只有自己 */
export const fetchLineupBoard = (): Promise<LineupRow[]> =>
  delay(mem.nick && mem.lineup.length ? [{ nick: `${mem.nick}（试玩）`, team: mem.team, pts: 0, rk: 1, cards: mem.lineup.map((x) => x.id), uniq: Object.keys(mem.owned).length }] : [])
export const fetchCollectionBoard = (): Promise<CollectorRow[]> => {
  const ids = Object.keys(mem.owned)
  if (!ids.length) return delay([])
  const legends = ids.filter((id) => CATALOG.find((c) => c.id === id)?.rarity === 'legend').length
  const stars = Object.values(mem.owned).reduce((a, n) => a + Math.min(n, 4) - 1, 0)
  return delay([{ nick: `${mem.nick ?? '我'}（试玩）`, team: mem.team, uniq: ids.length, legends, stars }])
}
