import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { teamById, teams } from '../../data/league'
import { useLeague } from '../../state'
import { getItem, setItem } from '../../storage'
import { goTo } from '../../tabs'
import {
  CRAFT_COST,
  PACK_COST,
  LEGEND_PACK_COST,
  PITY,
  RARITY_NAME,
  cardErrText,
  cleanText,
  craftCard,
  fetchCollectionBoard,
  fetchLineupBoard,
  openPack,
  newRequestId,
  openLegendPack,
  saveLineup,
  type CatalogCard,
  type CollectorRow,
  type LineupRow,
  type PackCard,
  type Rarity,
} from '../../lib/cloud'
import { loadCards, refreshCatalog, setMe, starsOf, useCards } from '../../lib/cardStore'
import { TANG_PLAYER_ID, useTangChallenge } from '../../lib/tangChallenge'
import { SectionHeader, Segmented, TeamBadge } from '../ui'
import CardFace, { RARITY_STYLE } from './CardFace'
import { PackArt } from './PackArt'
import PackOpening from './PackOpening'
import CoinBonus from './CoinBonus'
import { AccountLink } from '../Account'

const ease = [0.16, 1, 0.3, 1] as const
const NICK_KEY = 'wuhu-cup.nick'
const ORDER: Rarity[] = ['animated', 'legend', 'epic', 'rare', 'common']

/** 卡牌频道：卡包 + 阵容 + 图鉴 + 排行 */
export default function CardsHub() {
  const { catalog, me, error } = useCards()
  const tangOpen = useTangChallenge()?.open === true
  useEffect(() => {
    if (tangOpen) void refreshCatalog()
  }, [tangOpen])
  const map = useMemo(() => new Map((catalog ?? []).map((c) => [c.id, c])), [catalog])
  const owned = useMemo(() => new Map((me?.owned ?? []).map((o) => [o.id, o.cnt])), [me])

  return (
    <>
      <PackShop map={map} />
      <CoinBonus />
      <Lineup map={map} owned={owned} />
      <Collection catalog={catalog} owned={owned} />
      <Boards catalog={catalog} />
      {error && !catalog && <div className="mx-auto max-w-7xl px-5 pb-10 text-center text-sm text-white/50 md:px-8">卡牌系统连不上，稍后刷新试试</div>}
    </>
  )
}

/* ---------------- 卡包商店 ---------------- */
function PackShop({ map }: { map: Map<string, CatalogCard> }) {
  const { me } = useCards()
  const [opening, setOpening] = useState<'regular' | 'legend' | null>(null)
  const legendRequest = useRef<string | null>(null)
  const buying = useRef(false)
  const [result, setResult] = useState<PackCard[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const canBuy = !!me && (!!me.free || me.balance >= PACK_COST)

  const canBuyLegend = !!me && (me.balance >= LEGEND_PACK_COST || legendRequest.current !== null)
  const buy = async (mode: 'regular' | 'legend' = 'regular') => {
    if (buying.current) return
    buying.current = true
    setErr(null)
    setResult(null)
    setOpening(mode)
    try {
      if (mode === 'legend' && !legendRequest.current) {
        legendRequest.current = newRequestId()
      }
      const r = mode === 'legend' && legendRequest.current ? await openLegendPack(legendRequest.current) : await openPack()
      if (mode === 'legend') legendRequest.current = null
      setResult(r.cards)
      setMe(r.me)
      if (r.cards.some((c) => !map.has(c.id))) refreshCatalog()
    } catch (e) {
      setErr(cardErrText(e))
    } finally {
      buying.current = false
    }
  }
  const againOk = opening === 'legend' ? canBuyLegend : canBuy

  return (
    <section id="cards" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="WUHU CARDS" title="五虎卡包" />
      <div className="grid items-center gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-12">
        <motion.button
          onClick={() => canBuy && buy()}
          whileHover={canBuy ? { rotate: -2, scale: 1.03 } : undefined}
          whileTap={canBuy ? { scale: 0.96 } : undefined}
          className="mx-auto w-[min(64vw,300px)]"
          aria-label="开一包"
        >
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}>
            <PackArt />
          </motion.div>
        </motion.button>

        <div>
          {/* 钱包 */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="虎币" value={me ? me.balance : '·'} tone="text-gold-300" />
            <Stat label="虎魄" value={me ? me.dust : '·'} tone="text-sky-300" hint="重复卡换来的，能合成指定卡" />
            <Stat label="今日开包" value={me ? `${me.today} 包` : '·'} tone="text-white" />
          </div>
          <div className="mt-1.5 flex items-start justify-between gap-3">
            {/* 虎魄是干什么的：抽到重复卡攒的，在图鉴里点卡就能合成 / 升星 */}
            <button onClick={() => goTo('collection')} className="text-left text-[11px] leading-snug text-sky-300/90 hover:text-sky-200">
              虎魄：重复卡换的，去「图鉴」点任意一张卡就能合成 / 升星（稀有 {CRAFT_COST.rare} · 史诗 {CRAFT_COST.epic} · 传奇 {CRAFT_COST.legend}）→
            </button>
            <AccountLink className="shrink-0" />
          </div>
          {me && (
            <div className="mt-3 rounded-md bg-white/[0.04] px-3 py-2.5 text-xs text-white/60 ring-1 ring-white/[0.06]">
              <div className="flex items-center justify-between">
                <span>传奇保底</span>
                <span className="font-bold text-white">{me.pity >= PITY - 1 ? '下一包必出传奇！' : `再开 ${PITY - me.pity} 包必出传奇`}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,#a855f7,#ff7ac6,#f7d774)' }} initial={{ width: 0 }} animate={{ width: `${(me.pity / PITY) * 100}%` }} transition={{ duration: 0.8, ease }} />
              </div>
            </div>
          )}

          <button
            onClick={() => buy()}
            disabled={!canBuy}
            className="fx-haptic on-accent mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 via-nk-500 to-nk-700 py-4 text-base font-black tracking-[0.2em] text-white shadow-lg shadow-nk-900/40 disabled:from-white/10 disabled:via-white/10 disabled:to-white/10 disabled:text-white/40 disabled:shadow-none"
          >
            {!me ? '加载中…' : me.free ? '今日免费开一包' : me.balance < PACK_COST ? `虎币不够（需要 ${PACK_COST}）` : `开一包 · ${PACK_COST} 虎币`}
          </button>
          {me && !me.free && me.balance < PACK_COST && (
            <button onClick={() => goTo('predict')} className="mt-2 w-full text-center text-sm font-bold text-gold-300">
              去竞猜赢虎币，每天签到也送 50 →
            </button>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/60 bg-gradient-to-br from-[#4b1d76] via-[#2e1652] to-[#1b1039] p-4 text-white shadow-lg shadow-violet-950/40">
            <div>
              <h3 className="text-lg font-black tracking-wide text-amber-200">传奇单卡包</h3>
              <p className="mt-1 text-xs text-violet-100">必出 1 张随机传奇</p>
            </div>
            <button onClick={() => buy('legend')} disabled={!canBuyLegend}
              className="rounded-full bg-amber-300 px-4 py-2.5 text-sm font-black text-amber-950 hover:bg-amber-200 disabled:bg-amber-100/40 disabled:text-white/80">
              {canBuyLegend ? '开启 · ' : '需 '}{LEGEND_PACK_COST} 虎币
            </button>
          </div>
          <ul className="mt-5 space-y-1.5 text-[13px] leading-relaxed text-white/65">
            <li>· 每天第一包免费，之后每包 {PACK_COST} 虎币，每日不限包数</li>
            <li>· 普通包每包 3 张，第三张的传奇、史诗和黑铁概率较高</li>
            <li>· 连开 {PITY} 包没出传奇，第 {PITY} 包必出</li>
            <li>· 抽到重复的卡会升星（最多 ★3），还会给虎魄；虎魄能合成你想要的卡</li>
            <li>· 可通过竞猜、签到和每日宝箱获取虎币</li>
          </ul>
        </div>
      </div>

      <AnimatePresence>
        {opening && (
          <PackOpening
            key="open"
            legend={opening === 'legend'}
            cards={result}
            catalog={map}
            error={err}
            onClose={() => {
              setOpening(null)
              setResult(null)
              setErr(null)
            }}
            onAgain={againOk ? () => buy(opening) : null}
            againLabel={opening === 'legend' ? `再开传奇单卡包 · ${LEGEND_PACK_COST}` : me?.free ? '再开一包 · 免费' : `再开一包 · ${PACK_COST}`}
            onGoLineup={() => {
              setOpening(null)
              setResult(null)
              setTimeout(() => goTo('lineup'), 200)
            }}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

function Stat({ label, value, tone, hint }: { label: string; value: string | number; tone: string; hint?: string }) {
  return (
    <div className="rounded-md bg-white/[0.04] px-2 py-3 ring-1 ring-white/[0.06]" title={hint}>
      <div className={`anton text-2xl leading-none md:text-3xl ${tone}`}>{value}</div>
      <div className="mt-1 text-[11px] tracking-widest text-white/50">{label}</div>
    </div>
  )
}

/* ---------------- 阵容 ---------------- */
function Lineup({ map, owned }: { map: Map<string, CatalogCard>; owned: Map<string, number> }) {
  const { me } = useCards()
  const { home } = useLeague()
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null, null])
  const [dirty, setDirty] = useState(false)
  const [picking, setPicking] = useState<number | null>(null)
  const [nick, setNick] = useState(() => getItem(NICK_KEY) || '')
  const [fan, setFan] = useState<string>('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!me || dirty) return
    const s: (string | null)[] = [null, null, null, null, null]
    me.lineup.forEach((l) => (s[l.slot - 1] = l.id))
    setSlots(s)
    if (me.nick && !nick) setNick(me.nick)
    setFan(me.team ?? home ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me])

  const put = (i: number, id: string | null) => {
    setSlots((s) => s.map((v, j) => (j === i ? id : v === id && id ? null : v)))
    setDirty(true)
    setPicking(null)
  }
  const save = async () => {
    const n = cleanText(nick)
    if (!n) return setMsg({ ok: false, t: '先起个昵称，好上排行榜' })
    setBusy(true)
    setMsg(null)
    try {
      const r = await saveLineup(n, fan || null, slots.filter((x): x is string => !!x))
      setItem(NICK_KEY, n)
      setMe(r)
      setDirty(false)
      setMsg({ ok: true, t: '阵容已保存，下一场开始算分' })
    } catch (e) {
      setMsg({ ok: false, t: cardErrText(e) })
    } finally {
      setBusy(false)
    }
  }
  const ownedCards = useMemo(
    () =>
      [...owned.keys()]
        .map((id) => map.get(id))
        .filter((c): c is CatalogCard => !!c)
        .sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity) || b.ovr - a.ovr),
    [owned, map],
  )

  return (
    <section id="lineup" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="MY LINEUP" title="我的五虎阵容" />
      <div className="rounded-md border border-white/[0.08] bg-ink-900 p-4 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs tracking-widest text-white/50">阵容积分</div>
            <div className="flex items-baseline gap-2">
              <span className="anton text-5xl leading-none text-gradient-nk">{me?.pts ?? 0}</span>
              {me?.rk && <span className="text-sm font-bold text-gold-300">第 {me.rk} 名</span>}
            </div>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-white/55">
            阵容里的卡，<b className="text-white">所属班级每赢一场 +10 分</b>，稀有 +2、史诗 +4、传奇 +6，每颗星再 +1。卡放进阵容之后开打的比赛才算；换下的卡已经拿到的分会保留。决赛日揭晓「首席经理」。
          </p>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2 md:gap-4">
          {slots.map((id, i) => {
            const c = id ? map.get(id) : undefined
            return (
              <button key={i} onClick={() => setPicking(i)} className="group relative text-left" aria-label={c ? `第 ${i + 1} 位：${c.name}，点击更换` : `第 ${i + 1} 位：空，点击选卡`}>
                {c ? (
                  <>
                    <CardFace c={c} stars={starsOf(owned.get(c.id) ?? 1)} dim={false} />
                  </>
                ) : (
                  <div className="grid aspect-[5/7] place-items-center rounded-lg border-2 border-dashed border-white/15 text-3xl text-white/30 transition group-hover:border-nk-400/60 group-hover:text-nk-300">
                    +
                  </div>
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input
            value={nick}
            maxLength={16}
            onChange={(e) => setNick(e.target.value)}
            placeholder="排行榜上的昵称"
            className="rounded-md border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm outline-none placeholder:text-white/30 focus:border-nk-400"
          />
          <select value={fan} onChange={(e) => setFan(e.target.value)} className="rounded-md border border-white/10 bg-ink-850 px-2 py-2.5 text-sm outline-none focus:border-nk-400">
            <option value="">支持的班级</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button onClick={save} disabled={busy || !me} className="on-accent rounded-md bg-gradient-to-r from-nk-500 to-nk-700 px-6 py-2.5 text-sm font-black tracking-widest text-white disabled:opacity-50">
            {busy ? '保存中…' : dirty ? '保存阵容' : '更新'}
          </button>
        </div>
        {msg && <p className={`mt-2 text-sm ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{msg.t}</p>}
        {me && me.owned.length === 0 && <p className="mt-3 text-sm text-white/55">还没有卡，先去上面开一包 ↑</p>}
      </div>

      <AnimatePresence>
        {picking !== null && (
          <Sheet title={`选第 ${picking + 1} 位`} onClose={() => setPicking(null)}>
            {ownedCards.length === 0 ? (
              <p className="py-10 text-center text-sm text-white/55">还没有卡，先去开一包吧</p>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {slots[picking] && (
                  <button onClick={() => put(picking, null)} className="grid aspect-[5/7] place-items-center rounded-lg border-2 border-dashed border-rose-400/40 text-sm font-bold text-rose-300">
                    移出阵容
                  </button>
                )}
                {ownedCards.map((c) => {
                  const inSlot = slots.indexOf(c.id)
                  return (
                    <button key={c.id} onClick={() => put(picking, c.id)} className="relative text-left">
                      <CardFace c={c} stars={starsOf(owned.get(c.id) ?? 1)} />
                      <div className="mt-1 truncate text-center text-[11px] font-bold">{c.name}</div>
                      <div className="text-center text-[10px]" style={{ color: RARITY_STYLE[c.rarity].text }}>{RARITY_NAME[c.rarity]} · {c.art?.ratingLabel ?? c.art?.ovrLabel?.[0] ?? c.ovr}</div>
                      {inSlot >= 0 && <span className="absolute left-1 top-1 rounded bg-nk-500 px-1.5 text-[10px] font-bold text-white">第 {inSlot + 1} 位</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </Sheet>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ---------------- 图鉴 ---------------- */
function Collection({ catalog, owned }: { catalog: CatalogCard[] | null; owned: Map<string, number> }) {
  const { me } = useCards()
  const [filter, setFilter] = useState<'all' | Rarity>('all')
  const [mineOnly, setMineOnly] = useState(false)
  const [open, setOpen] = useState<CatalogCard | null>(null)
  const list = (catalog ?? [])
    .filter((c) => (filter === 'all' || c.rarity === filter) && (!mineOnly || owned.has(c.id)))
    .sort((a, b) => b.ovr - a.ovr || ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity))
  const total = catalog?.length ?? 0
  return (
    <section id="collection" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="COLLECTION" title="卡牌图鉴" action={<span className="text-sm font-bold text-white/60">已收集 {(catalog ?? []).filter((c) => owned.has(c.id)).length} / {total}</span>} />
      <p className="-mt-2 mb-4 text-xs leading-relaxed text-sky-200/80">点任意一张卡：没有的用虎魄<b className="text-white">合成</b>，有的用虎魄<b className="text-white">升星</b>（升星后阵容每场多 1 分）。虎魄来自抽到的重复卡。</p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          id="card-filter"
          size="sm"
          value={filter}
          onChange={(v) => setFilter(v)}
          options={[
            ['all', '全部'],
            ...((catalog ?? []).some((c) => c.rarity === 'animated') ? [['animated', '动画'] as [Rarity | 'all', string]] : []),
            ['legend', '传奇'],
            ['epic', '史诗'],
            ['rare', '稀有'],
            ...((catalog ?? []).some((c) => c.rarity === 'common') ? [['common', '黑铁'] as [Rarity | 'all', string]] : []),
          ]}
        />
        <label className="flex items-center gap-2 text-sm text-white/65">
          <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="h-4 w-4 accent-nk-500" />
          只看我有的
        </label>
      </div>
      {!catalog ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="aspect-[5/7] animate-pulse rounded-lg bg-white/[0.05]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {list.map((c) => {
            const cnt = owned.get(c.id) ?? 0
            return (
              <button key={c.id} onClick={() => setOpen(c)} className="text-left">
                <CardFace c={c} stars={cnt ? starsOf(cnt) : 0} dim={!cnt} />
                <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                  <span className="truncate font-bold">{c.name}</span>
                  <span className="shrink-0" style={{ color: RARITY_STYLE[c.rarity].text }}>
                    {RARITY_NAME[c.rarity]}
                  </span>
                </div>
                <div className="text-[10px] text-white/40">{c.owners} 人拥有</div>
              </button>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <Sheet title={open.name} onClose={() => setOpen(null)}>
            <CardDetail c={open} cnt={owned.get(open.id) ?? 0} dust={me?.dust ?? 0} onDone={() => setOpen(null)} />
          </Sheet>
        )}
      </AnimatePresence>
    </section>
  )
}

function CardDetail({ c, cnt, dust, onDone }: { c: CatalogCard; cnt: number; dust: number; onDone: () => void }) {
  const t = teamById(c.team)
  const cost = CRAFT_COST[c.rarity]
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const maxed = cnt >= 4
  const craft = async () => {
    setBusy(true)
    try {
      const r = await craftCard(c.id)
      setMe(r)
      refreshCatalog()
      setMsg(cnt ? '升星成功！' : '合成成功！')
      setTimeout(onDone, 900)
    } catch (e) {
      setMsg(cardErrText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
      <div className="mx-auto w-[min(60vw,220px)]">
        <CardFace c={c} stars={cnt ? starsOf(cnt) : 0} dim={!cnt} tilt />
      </div>
      <div className="text-sm">
        <div className="flex flex-wrap items-center gap-2">
          {t && <TeamBadge team={t} size={22} />}
          <span className="font-bold">{c.team === 'teachers' ? '老师' : t?.name}</span>
          <span className="rounded px-1.5 py-0.5 text-[11px] font-black" style={{ background: RARITY_STYLE[c.rarity].glow, color: '#fff' }}>
            {RARITY_NAME[c.rarity]}
          </span>
          <span className="anton text-lg text-gold-300">{c.art?.ratingLabel ?? c.art?.ovrLabel?.[0] ?? c.ovr}</span>
        </div>
        <div className="mt-3 space-y-1 text-white/65">
          <div>{c.team === 'teachers' ? '老师卡 · 可编入阵容' : `${c.kind === 'team' ? '班级卡：这个班每赢一场，阵容 +10' : '球员卡：他所在的班每赢一场，阵容 +10'}（稀有度和星级另有加成）`}</div>
          <div>{c.owners} 人拥有 · 我有 {cnt} 张{cnt ? `（★${starsOf(cnt)}）` : ''}</div>
        </div>
        {!maxed ? (
          <button onClick={craft} disabled={busy || dust < cost} className="on-accent mt-4 w-full rounded-full bg-gradient-to-r from-sky-500 to-nk-600 py-3 text-sm font-black tracking-widest text-white disabled:from-white/10 disabled:to-white/10 disabled:text-white/40">
            {cnt ? '用虎魄升星' : '用虎魄合成'} · {cost}（我有 {dust}）
          </button>
        ) : (
          <div className="mt-4 rounded-md bg-gold-400/10 py-3 text-center text-sm font-bold text-gold-300">已满星 ★3</div>
        )}
        {msg && <p className="mt-2 text-center text-sm text-white/75">{msg}</p>}
      </div>
    </div>
  )
}

/* ---------------- 排行 ---------------- */
function Boards({ catalog }: { catalog: CatalogCard[] | null }) {
  const [tab, setTab] = useState<'lineup' | 'collect'>('lineup')
  const [lb, setLb] = useState<LineupRow[] | null>(null)
  const [cb, setCb] = useState<CollectorRow[] | null>(null)
  useEffect(() => {
    fetchLineupBoard().then(setLb).catch(() => setLb([]))
    fetchCollectionBoard().then(setCb).catch(() => setCb([]))
  }, [])
  return (
    <section id="card-board" className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
      <SectionHeader eyebrow="LEADERBOARD" title="卡牌排行" />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-md border border-white/[0.08] bg-ink-900 p-4 md:p-5">
          <Segmented
            id="card-board"
            value={tab}
            onChange={setTab}
            options={[
              ['lineup', '阵容积分'],
              ['collect', '收藏家'],
            ]}
          />
          <ol className="mt-4 space-y-1.5">
            {tab === 'lineup'
              ? (lb ?? []).map((r, i) => (
                  <li key={i} className="flex items-center gap-3 rounded bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="anton w-6 text-center text-white/60">{r.rk}</span>
                    {r.team && teamById(r.team) && <TeamBadge team={teamById(r.team)!} size={20} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{r.nick}</span>
                      <span className="block truncate text-[11px] text-white/45">{(r.cards ?? []).join(' · ')}</span>
                    </span>
                    <span className="anton text-lg text-gold-300">{r.pts}</span>
                  </li>
                ))
              : (cb ?? []).map((r, i) => (
                  <li key={i} className="flex items-center gap-3 rounded bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="anton w-6 text-center text-white/60">{i + 1}</span>
                    {r.team && teamById(r.team) && <TeamBadge team={teamById(r.team)!} size={20} />}
                    <span className="min-w-0 flex-1 truncate font-bold">{r.nick}</span>
                    <span className="text-[11px] text-white/50">传奇 {r.legends} · ★{r.stars}</span>
                    <span className="anton text-lg text-gold-300">{r.uniq}</span>
                  </li>
                ))}
            {((tab === 'lineup' ? lb : cb) ?? []).length === 0 && <li className="py-8 text-center text-sm text-white/45">{(tab === 'lineup' ? lb : cb) === null ? '加载中…' : '还没有人上榜，第一个就是你'}</li>}
          </ol>
        </div>
        <Odds catalog={catalog} />
      </div>
    </section>
  )
}

/** 抽卡概率：和数据库 _pick_rarity 一致；卡池里没有某个稀有度时，按 _draw_card 的规则顺延（先往下，再往上） */
const BASE_ODDS: Record<Rarity, [number, number]> = { animated: [0.05, 0.05], legend: [2, 4], epic: [8, 16], rare: [81.95, 63.95], common: [8, 16] }
function poolOdds(has: Set<Rarity>, slot: 0 | 1) {
  const out = new Map<Rarity, number>()
  for (const r of ORDER) {
    const p = BASE_ODDS[r][slot]
    if (!p) continue
    const start = r === 'animated' && !has.has(r) ? ORDER.indexOf('rare') : ORDER.indexOf(r)
    const to = ORDER.slice(start).find((x) => has.has(x))
    if (to) out.set(to, (out.get(to) ?? 0) + p)
  }
  return out
}

function Odds({ catalog }: { catalog: CatalogCard[] | null }) {
  const has = new Set((catalog ?? []).map((c) => c.rarity))
  const a = poolOdds(has.size ? has : new Set(ORDER), 0)
  const b = poolOdds(has.size ? has : new Set(ORDER), 1)
  const rows: [Rarity, string, string][] = ORDER.filter((r) => a.has(r) || b.has(r)).map((r) => [r, a.get(r) ? `${Number(a.get(r)?.toFixed(2))}%` : '—', b.get(r) ? `${Number(b.get(r)?.toFixed(2))}%` : '—'])
  return (
    <div className="rounded-md border border-white/[0.08] bg-ink-900 p-4 text-sm md:p-5">
      <div className="font-display text-lg font-black tracking-widest">概率公示</div>
      <table className="mt-3 w-full text-left text-[13px]">
        <thead className="text-white/45">
          <tr>
            <th className="py-1 font-normal">稀有度</th>
            <th className="py-1 font-normal">第 1、2 张</th>
            <th className="py-1 font-normal">第 3 张</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([r, a, b]) => (
            <tr key={r} className="border-t border-white/[0.06]">
              <td className="py-1.5 font-bold" style={{ color: RARITY_STYLE[r].text }}>
                {RARITY_NAME[r]}
              </td>
              <td className="py-1.5">{a}</td>
              <td className="py-1.5">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 space-y-1 text-[12px] leading-relaxed text-white/55">
        <li>· 普通包连续 {PITY} 包没出传奇时，最后一包第三张触发保底</li>
        {has.has('animated') && <li>· 动画卡仅在普通包的非保底卡位参与抽取，每张 0.05%。传奇单卡包仍只出传奇。</li>}
        <li>· 每次抽出传奇时，刘佩杭的概率为 0.25%{catalog?.some((c) => c.id === `x-${TANG_PLAYER_ID}`) && '，汤霑的概率为 0.05%'}。适用于普通包、保底及传奇单卡包。其余传奇均分剩余概率。</li>
        <li>· 重复卡：升星给 黑铁 5 / 稀有 15 / 史诗 40 / 传奇 100 / 动画 150 虎魄，满星后翻倍</li>
        <li>· 合成：黑铁 {CRAFT_COST.common} / 稀有 {CRAFT_COST.rare} / 史诗 {CRAFT_COST.epic} / 传奇 {CRAFT_COST.legend} / 动画 {CRAFT_COST.animated} 虎魄</li>
        <li>· 卡池会陆续加入新卡</li>
      </ul>
    </div>
  )
}

/* ---------------- 底部弹层 ---------------- */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
    }
  }, [])
  return (
    <motion.div className="scope-dark fixed inset-0 z-[90] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative flex max-h-[86svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-ink-900 text-white ring-1 ring-white/10 sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-5">
          <div className="font-display text-xl font-black tracking-widest">{title}</div>
          <button onClick={onClose} aria-label="关闭" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-white/80">
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">{children}</div>
      </motion.div>
    </motion.div>
  )
}

export { loadCards }
