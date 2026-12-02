/**
 * 赛事计算：根据赛程 + 比分，推算每场对阵的双方、比赛状态、小组积分、晋级情况。
 * 一般不需要修改这个文件。
 */
import {
  games as rawGames,
  gradeName,
  teamById,
  type Game,
  type Grade,
  type GroupKey,
  type Slot,
  type Team,
} from './league'

export type Status = 'final' | 'live' | 'pending' | 'upcoming'

export type Side = {
  slot: Slot
  team?: Team
  label: string // 显示名称：确定时为班级名，未确定时为 "A1" 等
  hint?: string // 未确定时的说明，如 "第1场胜者"
  short: string // 未确定时队徽里的简写，如 A1
  score?: number
  win?: boolean
}

export type RGame = Game & {
  A: Side
  B: Side
  status: Status
  startMs: number
  endMs: number
  winner?: string
}

export type GroupRow = {
  seat: 1 | 2 | 3
  team?: Team
  label: string
  hint?: string
  w: number
  l: number
  pf: number
  pa: number
  played: number
}

export type GroupTable = {
  grade: Grade
  group: GroupKey
  rows: GroupRow[] // 已排序
  complete: boolean
  games: RGame[]
}

export type League = {
  games: RGame[]
  groups: Record<Grade, Record<GroupKey, GroupTable>>
  now: number
}

export const toMs = (date: string, time: string) => Date.parse(`${date}T${time}:00+08:00`)

export function buildLeague(results: Record<number, [number, number]>, now: number, live: Record<number, [number, number]> = {}): League {
  const byNo = new Map<number, RGame>()

  const winnerOf = (no: number) => byNo.get(no)?.winner

  const seatSource = (grade: Grade, group: GroupKey, seat: number) =>
    rawGames.find((x) => x.stage === 1 && x.grade === grade && x.advance?.group === group && x.advance.seat === seat)!

  const resolveSeat = (grade: Grade, group: GroupKey, seat: number) => {
    const src = seatSource(grade, group, seat)
    const w = winnerOf(src.no)
    return { team: w ? teamById(w) : undefined, label: `${group}${seat}`, hint: `第${src.no}场胜者` }
  }

  const groups = {} as League['groups']

  const resolve = (s: Slot): Omit<Side, 'slot'> => {
    if (s.kind === 'team') {
      const t = teamById(s.team)!
      return { team: t, label: t.name, short: '' }
    }
    if (s.kind === 'seat') {
      const r = resolveSeat(s.grade, s.group, s.seat)
      return { team: r.team, label: r.team ? r.team.name : r.label, hint: r.hint, short: r.label }
    }
    const table = groups[s.grade]?.[s.group]
    const row = table?.complete ? table.rows[s.rank - 1] : undefined
    return {
      team: row?.team,
      label: row?.team ? row.team.name : `${s.group}组第${s.rank}名`,
      hint: `${gradeName[s.grade]}${s.group}组第${s.rank}名`,
      short: s.group,
    }
  }

  const make = (g: Game): RGame => {
    const startMs = toMs(g.date, g.start)
    const endMs = toMs(g.date, g.end)
    const A: Side = { slot: g.a, ...resolve(g.a) }
    const B: Side = { slot: g.b, ...resolve(g.b) }
    const r = results[g.no]
    // 比赛状态只看有没有录入比分：没录入就一律算「未开始」，不按日期猜测（避免实际未打却显示「进行中/待更新」）
    let status: Status = 'upcoming'
    void now
    let winner: string | undefined
    if (r) {
      status = 'final'
      A.score = r[0]
      B.score = r[1]
      A.win = r[0] > r[1]
      B.win = r[1] > r[0]
      winner = A.win ? A.team?.id : B.win ? B.team?.id : undefined
    } else if (live[g.no]) {
      // 记分员正在录入的实时比分：显示「进行中」，不算胜负、不影响晋级
      status = 'live'
      A.score = live[g.no][0]
      B.score = live[g.no][1]
    }
    return { ...g, A, B, status, startMs, endMs, winner }
  }

  // 按阶段顺序计算：第一阶段 → 小组 → 决赛
  rawGames.filter((g) => g.stage === 1).forEach((g) => byNo.set(g.no, make(g)))
  rawGames.filter((g) => g.stage === 2).forEach((g) => byNo.set(g.no, make(g)))

  for (const grade of ['g1', 'g2'] as Grade[]) {
    groups[grade] = {} as Record<GroupKey, GroupTable>
    for (const group of ['A', 'B'] as GroupKey[]) {
      const gg = [...byNo.values()].filter((x) => x.stage === 2 && x.grade === grade && x.group === group)
      const rows: GroupRow[] = ([1, 2, 3] as const).map((seat) => {
        const r = resolveSeat(grade, group, seat)
        return { seat, team: r.team, label: r.team ? r.team.name : r.label, hint: r.hint, w: 0, l: 0, pf: 0, pa: 0, played: 0 }
      })
      for (const x of gg) {
        if (x.status !== 'final') continue
        const sa = (x.a as { seat: number }).seat
        const sb = (x.b as { seat: number }).seat
        const ra = rows[sa - 1]
        const rb = rows[sb - 1]
        ra.played++
        rb.played++
        ra.pf += x.A.score!
        ra.pa += x.B.score!
        rb.pf += x.B.score!
        rb.pa += x.A.score!
        if (x.A.win) {
          ra.w++
          rb.l++
        } else {
          rb.w++
          ra.l++
        }
      }
      const anyPlayed = rows.some((r) => r.played > 0)
      const sorted = anyPlayed
        ? [...rows].sort((a, b) => b.w - a.w || b.pf - b.pa - (a.pf - a.pa) || b.pf - a.pf || a.seat - b.seat)
        : rows
      groups[grade][group] = { grade, group, rows: sorted, complete: gg.every((x) => x.status === 'final'), games: gg }
    }
  }

  rawGames.filter((g) => g.stage === 3).forEach((g) => byNo.set(g.no, make(g)))

  return { games: rawGames.map((g) => byNo.get(g.no)!), groups, now }
}

/* ---------------- 主队视角 ---------------- */

export type JourneyStep = {
  game: RGame
  side: 'A' | 'B'
  conditional?: string // 还不确定能否打这场时的说明，如 "若首轮获胜"
}

export type Journey = {
  team: Team
  steps: JourneyStep[]
  eliminated?: string // 被淘汰时的说明
  record: { w: number; l: number }
  seat?: { group: GroupKey; seat: number }
  groupRank?: number
  next?: JourneyStep
  finish?: string // 最终名次
}

export function teamJourney(league: League, teamId: string): Journey | undefined {
  const team = teamById(teamId)
  if (!team) return
  const steps: JourneyStep[] = []
  const record = { w: 0, l: 0 }
  const tally = (g: RGame, side: 'A' | 'B') => {
    if (g.status !== 'final') return
    if (g[side].win) record.w++
    else record.l++
  }

  const first = league.games.find((g) => g.stage === 1 && (g.A.team?.id === teamId || g.B.team?.id === teamId))!
  const fSide = first.A.team?.id === teamId ? 'A' : 'B'
  steps.push({ game: first, side: fSide })
  tally(first, fSide)

  const j: Journey = { team, steps, record }
  if (first.status === 'final' && !first[fSide].win) {
    j.eliminated = '止步第一阶段'
  } else {
    const adv = first.advance!
    j.seat = { group: adv.group, seat: adv.seat }
    const cond = first.status === 'final' ? undefined : `若第${first.no}场获胜`
    const gg = league.games.filter(
      (g) =>
        g.stage === 2 &&
        g.grade === team.grade &&
        g.group === adv.group &&
        ((g.a as { seat?: number }).seat === adv.seat || (g.b as { seat?: number }).seat === adv.seat),
    )
    for (const g of gg) {
      const side = (g.a as { seat: number }).seat === adv.seat ? 'A' : 'B'
      steps.push({ game: g, side, conditional: cond })
      tally(g, side)
    }
    const table = league.groups[team.grade][adv.group]
    if (!cond) {
      const idx = table.rows.findIndex((r) => r.team?.id === teamId)
      if (table.rows.some((r) => r.played)) j.groupRank = idx + 1
      if (table.complete) {
        if (idx === 2) j.eliminated = '小组第 3 名'
        else {
          const fin = league.games.find(
            (g) => g.stage === 3 && g.grade === team.grade && g.final === (idx === 0 ? 'champion' : 'third'),
          )!
          const side = fin.A.team?.id === teamId ? 'A' : 'B'
          steps.push({ game: fin, side })
          tally(fin, side)
          if (fin.status === 'final') {
            const won = fin[side].win
            j.finish = idx === 0 ? (won ? '冠军' : '亚军') : won ? '季军' : '第 4 名'
          }
        }
      }
    }
    if (!table.complete || cond) {
      const fins = league.games.filter((g) => g.stage === 3 && g.grade === team.grade)
      for (const fin of fins.sort((a, b) => (a.final === 'champion' ? -1 : 1))) {
        const side = (fin.a as { group: GroupKey }).group === adv.group ? 'A' : 'B'
        steps.push({
          game: fin,
          side,
          conditional: fin.final === 'champion' ? `若小组第 1 名` : `若小组第 2 名`,
        })
      }
    }
  }
  j.next = steps.find((s) => s.game.status === 'upcoming' || s.game.status === 'live')
  if (j.eliminated) j.next = undefined
  return j
}

/* ---------------- 格式化 ---------------- */

const WEEK = ['日', '一', '二', '三', '四', '五', '六']
export const fmtDate = (d: string) => {
  const [, m, day] = d.split('-').map(Number)
  return `${m}月${day}日`
}
export const fmtShort = (d: string) => {
  const [, m, day] = d.split('-')
  return `${Number(m)}.${day}`
}
export const weekday = (d: string) => `周${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}`
export const stageName = (g: Game) =>
  g.stage === 1 ? '第一阶段' : g.stage === 2 ? `${g.group}组 · 第${g.round}轮` : g.final === 'champion' ? '冠亚军决赛' : '三四名决赛'
export const statusLabel: Record<Status, string> = {
  final: '已结束',
  live: '进行中',
  pending: '待更新',
  upcoming: '未开始',
}
