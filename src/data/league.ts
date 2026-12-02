/**
 * ============================================================
 *  五虎杯 · 2026–2027 学年 · 高中男子组（24 支队）
 *  赛程来源：主办方赛程表
 *
 *  ★ 日常更新只需要改两处：
 *    1. 比赛打完后，在 results 里填比分
 *    2. 数据王（leaders）
 *    3. 首页大图（season.heroPhoto，可选）
 * ============================================================
 */

export type Grade = 'g1' | 'g2'
export type GroupKey = 'A' | 'B'

export const season = {
  name: '五虎杯',
  fullName: '五虎杯篮球比赛',
  edition: '2026–2027 学年',
  division: '高中男子组',
  organizer: '天津市南开中学',
  motto: '允公允能 · 日新月异',
  /** 首页大图：放在 public/ 下的照片文件名，如 'hero.jpg'；留空则显示紫色光影背景 */
  heroPhoto: '' as string,
  format: '第一阶段单败淘汰（12→6）· 第二阶段两组各 3 队单循环 · 决赛日组内第 1 争冠亚军、第 2 争三四名',
}

export const gradeName: Record<Grade, string> = { g1: '高一', g2: '高二' }

/* ---------------- 队伍：高一、高二各 12 个班 ---------------- */

export type Team = {
  id: string // 例：g1-2 = 高一2班
  grade: Grade
  cls: number
  name: string
  hue: number // 队伍色相（高一偏紫红，高二偏青蓝）
}

export const teams: Team[] = (['g1', 'g2'] as Grade[]).flatMap((grade) =>
  Array.from({ length: 12 }, (_, i) => {
    const cls = i + 1
    const hue = grade === 'g1' ? 262 + i * 6.5 : 178 + i * 6.5
    return { id: `${grade}-${cls}`, grade, cls, name: `${gradeName[grade]}${cls}班`, hue }
  }),
)

export const teamById = (id: string) => teams.find((t) => t.id === id)
// --tl：亮色主题下把队色压暗，保证在浅色底上看得清
export const teamColor = (t: Team, l = 74) => `hsl(${t.hue} 85% calc(${l}% * var(--tl, 1)))`

/* ---------------- 赛程 ---------------- */

/** 对阵的一方：可能是确定的队伍，也可能要等前面的比赛结果 */
export type Slot =
  | { kind: 'team'; team: string }
  | { kind: 'seat'; grade: Grade; group: GroupKey; seat: 1 | 2 | 3 } // 小组席位 A1/A2/A3…（由首轮胜者填入）
  | { kind: 'rank'; grade: Grade; group: GroupKey; rank: 1 | 2 } // 小组第 N 名

export type Game = {
  no: number // 场次
  stage: 1 | 2 | 3
  grade: Grade
  date: string // YYYY-MM-DD（北京时间）
  start: string // HH:mm
  end: string
  venue: 1 | 2 | 'full' // 场地
  teachers: string[] // 执勤教师
  a: Slot
  b: Slot
  advance?: { group: GroupKey; seat: 1 | 2 | 3 } // 第一阶段：胜者去向
  group?: GroupKey // 第二阶段：所属小组
  round?: number // 第二阶段：第几轮
  final?: 'champion' | 'third' // 第三阶段
}

const T = (team: string): Slot => ({ kind: 'team', team })
const S = (grade: Grade, group: GroupKey, seat: 1 | 2 | 3): Slot => ({ kind: 'seat', grade, group, seat })
const R = (grade: Grade, group: GroupKey, rank: 1 | 2): Slot => ({ kind: 'rank', grade, group, rank })
const AM = ['10:15', '11:00'] as const
const NOON = ['12:35', '13:20'] as const

export const venueLabel = (venue: Game['venue']) => venue === 'full' ? '篮球馆全场' : `${venue} 号场地`

type Raw = [no: number, date: string, time: readonly [string, string], venue: Game['venue'], teachers: string]

function g(raw: Raw, rest: Omit<Game, 'no' | 'date' | 'start' | 'end' | 'venue' | 'teachers'>): Game {
  const [no, date, [start, end], venue, teachers] = raw
  return { no, date, start, end, venue, teachers: teachers ? teachers.split('、') : [], ...rest }
}

export const games: Game[] = [
  // ===== 第一阶段 · 单败淘汰 =====
  g([1, '2026-11-20', NOON, 1, '刘佩杭'], { stage: 1, grade: 'g1', a: T('g1-2'), b: T('g1-6'), advance: { group: 'A', seat: 1 } }),
  g([2, '2026-11-20', NOON, 2, '陈世纪'], { stage: 1, grade: 'g2', a: T('g2-9'), b: T('g2-5'), advance: { group: 'A', seat: 1 } }),
  g([3, '2026-11-23', NOON, 1, '张纬'], { stage: 1, grade: 'g1', a: T('g1-11'), b: T('g1-9'), advance: { group: 'B', seat: 2 } }),
  g([4, '2026-11-23', NOON, 2, '刘慧娟'], { stage: 1, grade: 'g2', a: T('g2-4'), b: T('g2-8'), advance: { group: 'A', seat: 2 } }),
  g([5, '2026-11-24', AM, 1, '张纬'], { stage: 1, grade: 'g1', a: T('g1-7'), b: T('g1-5'), advance: { group: 'B', seat: 1 } }),
  g([6, '2026-11-24', NOON, 2, '刘佩杭'], { stage: 1, grade: 'g2', a: T('g2-12'), b: T('g2-6'), advance: { group: 'B', seat: 1 } }),
  g([7, '2026-11-24', AM, 1, '张纬'], { stage: 1, grade: 'g1', a: T('g1-12'), b: T('g1-8'), advance: { group: 'A', seat: 2 } }),
  g([8, '2026-11-24', NOON, 2, '刘爽'], { stage: 1, grade: 'g2', a: T('g2-10'), b: T('g2-11'), advance: { group: 'A', seat: 3 } }),
  g([9, '2026-11-25', NOON, 1, '王仙桃'], { stage: 1, grade: 'g1', a: T('g1-3'), b: T('g1-4'), advance: { group: 'A', seat: 3 } }),
  g([10, '2026-11-25', AM, 2, '刘佩杭'], { stage: 1, grade: 'g2', a: T('g2-1'), b: T('g2-7'), advance: { group: 'B', seat: 2 } }),
  g([11, '2026-11-25', NOON, 1, '张纬'], { stage: 1, grade: 'g1', a: T('g1-1'), b: T('g1-10'), advance: { group: 'B', seat: 3 } }),
  // 赛程表原文为「高二2班 vs 高二4班」，手写更正为高二3班
  g([12, '2026-11-25', AM, 2, '陈世纪'], { stage: 1, grade: 'g2', a: T('g2-2'), b: T('g2-3'), advance: { group: 'B', seat: 3 } }),

  // ===== 第二阶段 · 小组循环 =====
  g([13, '2026-11-26', NOON, 1, '张静、刘佩杭'], { stage: 2, grade: 'g1', group: 'A', round: 1, a: S('g1', 'A', 1), b: S('g1', 'A', 2) }),
  g([14, '2026-11-26', NOON, 2, '朱宁、张静'], { stage: 2, grade: 'g2', group: 'A', round: 1, a: S('g2', 'A', 1), b: S('g2', 'A', 2) }),
  g([15, '2026-11-27', NOON, 1, '刘爽、于怀武'], { stage: 2, grade: 'g1', group: 'B', round: 1, a: S('g1', 'B', 1), b: S('g1', 'B', 2) }),
  g([16, '2026-11-27', NOON, 2, '刘佩杭、张静'], { stage: 2, grade: 'g2', group: 'B', round: 1, a: S('g2', 'B', 1), b: S('g2', 'B', 2) }),
  g([17, '2026-11-30', NOON, 1, '张纬、王仙桃'], { stage: 2, grade: 'g1', group: 'A', round: 2, a: S('g1', 'A', 2), b: S('g1', 'A', 3) }),
  g([18, '2026-11-30', NOON, 2, '刘慧娟、陈世纪'], { stage: 2, grade: 'g2', group: 'A', round: 2, a: S('g2', 'A', 2), b: S('g2', 'A', 3) }),
  g([19, '2026-12-01', AM, 1, '张纬、刘佩杭'], { stage: 2, grade: 'g1', group: 'B', round: 2, a: S('g1', 'B', 2), b: S('g1', 'B', 3) }),
  g([20, '2026-12-03', NOON, 2, ''], { stage: 2, grade: 'g2', group: 'B', round: 2, a: S('g2', 'B', 2), b: S('g2', 'B', 3) }),
  g([21, '2026-12-01', NOON, 1, '刘佩杭、张纬'], { stage: 2, grade: 'g1', group: 'A', round: 3, a: S('g1', 'A', 3), b: S('g1', 'A', 1) }),
  g([22, '2026-12-01', NOON, 2, '于怀武、刘爽'], { stage: 2, grade: 'g2', group: 'A', round: 3, a: S('g2', 'A', 3), b: S('g2', 'A', 1) }),
  g([23, '2026-12-02', NOON, 1, '朱宁、肖熠'], { stage: 2, grade: 'g1', group: 'B', round: 3, a: S('g1', 'B', 3), b: S('g1', 'B', 1) }),
  g([24, '2026-12-02', AM, 2, '刘慧娟、陈世纪'], { stage: 2, grade: 'g2', group: 'B', round: 3, a: S('g2', 'B', 3), b: S('g2', 'B', 1) }),

  // ===== 第三阶段 · 名次决赛 =====
  // 三四名赛按原赛程安排，冠亚军决赛各占一个比赛日并使用全馆。
  g([25, '2026-12-03', NOON, 1, '朱宁、肖熠'], { stage: 3, grade: 'g1', final: 'third', a: R('g1', 'A', 2), b: R('g1', 'B', 2) }),
  g([26, '2026-12-08', NOON, 'full', '刘佩杭、张纬'], { stage: 3, grade: 'g1', final: 'champion', a: R('g1', 'A', 1), b: R('g1', 'B', 1) }),
  g([27, '2026-12-04', NOON, 1, '刘佩杭、张纬'], { stage: 3, grade: 'g2', final: 'third', a: R('g2', 'A', 2), b: R('g2', 'B', 2) }),
  g([28, '2026-12-09', NOON, 'full', '朱宁、肖熠'], { stage: 3, grade: 'g2', final: 'champion', a: R('g2', 'A', 1), b: R('g2', 'B', 1) }),
]

export const stages = [
  { id: 1 as const, name: '第一阶段', title: '单败淘汰', en: 'KNOCKOUT', from: '2026-11-20', to: '2026-11-25', desc: '每个年级 12 进 6，胜者进入小组' },
  { id: 2 as const, name: '第二阶段', title: '小组循环', en: 'GROUP STAGE', from: '2026-11-26', to: '2026-12-03', desc: 'A、B 两组各 3 队单循环' },
  { id: 3 as const, name: '第三阶段', title: '名次决赛', en: 'FINALS', from: '2026-12-03', to: '2026-12-09', desc: '组内第 1 争冠亚军，第 2 争三四名' },
]

/* ---------------- 比分（真实数据填这里） ----------------
 * 格式：场次: [a 方得分, b 方得分]
 * 例：1: [48, 42]  表示第 1 场 高一2班 48 : 42 高一6班
 */
export const results: Record<number, [number, number]> = {
  1: [11, 35], // 高一2班 11 : 35 高一6班
  2: [26, 4], // 高二9班 26 : 4 高二5班
  3: [26, 24], // 高一11班 26 : 24 高一9班
  4: [17, 18], // 高二4班 17 : 18 高二8班
  5: [22, 11], // 高一7班 22 : 11 高一5班
  6: [15, 31], // 高二12班 15 : 31 高二6班
  7: [28, 8], // 高一12班 28 : 8 高一8班
  8: [12, 36], // 高二10班 12 : 36 高二11班
  9: [21, 26], // 高一3班 21 : 26 高一4班
  10: [39, 14], // 高二1班 39 : 14 高二7班
  11: [24, 6], // 高一1班 24 : 6 高一10班
  12: [10, 7], // 高二2班 10 : 7 高二3班
  13: [12, 28], // 高一6班 12 : 28 高一12班
  14: [24, 21], // 高二9班 24 : 21 高二8班
  15: [20, 14], // 高一7班 20 : 14 高一11班
  16: [26, 18], // 高二6班 26 : 18 高二1班
}

/** 数据（比分、数据王）最后更新的日期，显示在页面上，每次更新数据时顺手改一下 */
export const dataUpdatedAt = '2026-11-27'

/* ---------------- 数据王 ---------------- */

/**
 * 数据王的一名球员。只有 name 必填，其余知道多少填多少：
 * - team：班级 id，如 'g1-2'（高一2班）
 * - number：球衣号码
 * - value：数据（场均或总计）
 * - photo：照片，放在 public/players/ 下，填 'players/文件名.jpg'；不填则显示球衣插画
 */
export type Leader = { name: string; team?: string; number?: number; value?: number; photo?: string }
export type LeaderCategory = {
  key: string
  label: string
  en: string
  avg: Leader[]
  total: Leader[]
}

function cat(key: string, label: string, en: string, avg: Leader[] = [], total: Leader[] = []): LeaderCategory {
  return { key, label, en, avg, total }
}

/**
 * 数据王：每项填前三名（场均 avg / 总计 total）。还没有数据时留空，页面会显示「待更新」。
 * 示例：cat('pts', '得分', 'POINTS', [{ name: '张三', team: 'g1-2', number: 23, value: 21.5 }, …], [...])
 */
export const leaders: LeaderCategory[] = [
  cat(
    'pts',
    '得分',
    'POINTS',
    [{ name: '娄家皓', photo: 'players/lou-jiahao.jpg' }],
    [{ name: '娄家皓', photo: 'players/lou-jiahao.jpg' }],
  ),
  cat('reb', '篮板', 'REBOUNDS'),
  cat(
    'ast',
    '助攻',
    'ASSISTS',
    [{ name: '杨轩雨', photo: 'players/yang-xuanyu-2.jpg' }],
    [{ name: '杨轩雨', photo: 'players/yang-xuanyu-2.jpg' }],
  ),
  cat(
    'stl',
    '抢断',
    'STEALS',
    [{ name: '曹景淅', team: 'g2-12', photo: 'players/cao-jingxi.jpg' }],
    [{ name: '曹景淅', team: 'g2-12', photo: 'players/cao-jingxi.jpg' }],
  ),
  cat('blk', '盖帽', 'BLOCKS'),
]

/* ---------------- 医务室（娱乐板块） ----------------
 * 有人受伤就加一条；伤好了把 status 改成 '已归队'。没有就留空，页面显示「全员健康」。
 * 例：{ name: '张三', team: 'g1-2', part: '脚踝', status: '观察中', date: '2026-11-24', note: '落地踩脚，冰敷中' }
 * part 可选：'头部' | '肩膀' | '手臂' | '手指' | '腰背' | '膝盖' | '脚踝' | '其他'
 * status 可选：'观察中' | '缺阵' | '已归队'
 */
export type InjuryPart = '头部' | '肩膀' | '手臂' | '手指' | '腰背' | '膝盖' | '脚踝' | '其他'
export type Injury = {
  name: string
  team?: string
  part: InjuryPart
  status: '观察中' | '缺阵' | '已归队'
  date: string
  note?: string
}
export const injuries: Injury[] = [
  { name: '田亚运', team: 'g2-10', part: '其他', status: '观察中', date: '2026-11-24', note: '比赛中受伤，祝早日康复' },
]

/* ---------------- 火药味擂台（娱乐板块） ----------------
 * 场上起冲突（推搡、口角、技术犯规等）记一条。heat 是火药味 1~5 级。
 * verdict 写处理结果，比如「技术犯规各一次」「赛后握手言和」。
 * 例：{ date: '2026-11-24', game: 5, teams: ['g1-7', 'g1-5'], heat: 3, title: '篮板球卡位起争执', verdict: '裁判警告，赛后握手言和' }
 */
export type Beef = {
  date: string
  game?: number
  teams: [string, string]
  heat: 1 | 2 | 3 | 4 | 5
  title: string
  verdict?: string
}
export const beefs: Beef[] = []

/** 火药味擂台重点关注的比赛（场次号）。不需要时改成 null */
export const beefWatch: number | null = 10 // 高二1班 vs 高二7班

/* ---------------- 球员评分（明星球员） ----------------
 * id：英文小写和横线，例 'yang-xuanyu'（新增球员后还要在数据库 star_players 表里加同样的 id）
 * titles：称号，如 '得分王'（显示为金色称号牌）
 * badges：仿 NBA 2K 的能力徽章，名字从下面 BADGES 里选，等级从低到高：青铜 / 白银 / 黄金 / 名人堂 / 传奇
 *   例：badges: [{ name: '背身大师', tier: '黄金' }, { name: '关键先生', tier: '名人堂' }]
 * photo：放在 public/players/ 下
 */
export type BadgeTier = '青铜' | '白银' | '黄金' | '名人堂' | '传奇'
/** 等级从低到高 */
export const BADGE_TIERS: BadgeTier[] = ['青铜', '白银', '黄金', '名人堂', '传奇']
export type BadgeCat = '投篮' | '终结' | '组织' | '防守' | '篮板' | '精神'
/** 徽章库（参考 NBA 2K 系列的徽章体系） */
export const BADGES: Record<string, { cat: BadgeCat; desc: string }> = {
  // 投篮
  定点射手: { cat: '投篮', desc: '无人防守时接球投篮极准' },
  角落专家: { cat: '投篮', desc: '底角三分命中率超高' },
  射程无限: { cat: '投篮', desc: '超远距离三分也能投进' },
  高难度投篮: { cat: '投篮', desc: '运球后、受干扰也能命中' },
  后仰大师: { cat: '投篮', desc: '后仰跳投难以封盖' },
  中投专家: { cat: '投篮', desc: '中距离稳定得分' },
  百步穿杨: { cat: '投篮', desc: '出手就准，哪个位置都能投' },
  // 终结
  背身大师: { cat: '终结', desc: '背身单打碾压对手' },
  隔扣大师: { cat: '终结', desc: '敢于在人头上暴扣' },
  抛投大师: { cat: '终结', desc: '小抛投屡试不爽' },
  欧洲步之王: { cat: '终结', desc: '欧洲步上篮晃过防守' },
  空接终结者: { cat: '终结', desc: '空中接力稳稳终结' },
  弹簧腿: { cat: '终结', desc: '弹跳惊人，篮下拔地而起' },
  打不死: { cat: '终结', desc: '对抗中依然能完成上篮' },
  // 组织
  脚踝终结者: { cat: '组织', desc: '变向晃倒对手' },
  传球大师: { cat: '组织', desc: '妙传送出空位机会' },
  球场统帅: { cat: '组织', desc: '指挥全队攻防' },
  快攻发动机: { cat: '组织', desc: '抢断/篮板后迅速推进' },
  // 防守
  锁死防守者: { cat: '防守', desc: '贴身防守让对手窒息' },
  盖帽高手: { cat: '防守', desc: '护框能力出众' },
  抢断大师: { cat: '防守', desc: '手快，抢断频频' },
  护框者: { cat: '防守', desc: '禁区里的守门员' },
  // 篮板
  篮板吸尘器: { cat: '篮板', desc: '前后场篮板通吃' },
  卡位大师: { cat: '篮板', desc: '卡位扎实，篮板稳拿' },
  // 精神
  空中领航: { cat: '精神', desc: '领航者主题徽章' },
  裁判长: { cat: '精神', desc: '裁判长专属徽章' },
  吉吉国王: { cat: '精神', desc: '关键时刻带动全队，稳住比赛节奏' },
  关键先生: { cat: '精神', desc: '关键时刻敢出手、能命中' },
  接管比赛: { cat: '精神', desc: '手感来了谁也拦不住' },
  永动机: { cat: '精神', desc: '体能充沛，全场飞奔' },
  更衣室领袖: { cat: '精神', desc: '球队的精神核心' },
  全能战士: { cat: '精神', desc: '攻防样样都行，哪里需要去哪里' },
}
/** 球星卡：透明底卡面图 + 名牌上叠字的位置（坐标按 720 宽的卡面算） */
export type StarCardArt = {
  src: string
  w: number
  h: number
  /** 卡面原本的队标位置，盖上校徽：[中心 x, 中心 y, 半径]（tools/make-card.mjs 做的卡已自带校徽，不填） */
  logo?: [number, number, number]
  /** 名牌上写名字的位置：[中心 x, 中心 y, 字号缩放(可省，默认 1)]（自带名字的卡不填） */
  plate?: [number, number] | [number, number, number]
  /** 覆盖原名的底板：[左上 x, 左上 y, 宽, 高] */
  plateCover?: [number, number, number, number]
  /** 卡面总评标识：[文字, 中心 x, 基线 y] */
  ovrLabel?: [string, number, number]
  ratingLabel?: 'GOAT'
}
export type StarPlayer = {
  id: string
  name: string
  team?: string
  number?: number
  photo?: string
  card?: StarCardArt
  titles?: string[]
  role?: '老师'
  pinned?: boolean
  featured?: boolean
  badges?: { name: string; tier: BadgeTier }[]
}
export const stars: StarPlayer[] = [
  { id: 'tang-zhan', name: '汤霑', team: 'g2-1', number: 13, featured: true, card: { src: 'players/cards/tang-zhan-lightning.webp', w: 720, h: 991, plate: [360, 829, 0.83] } },
  { id: 'li-wenbo', name: '李文博', team: 'g2-3', card: { src: 'players/cards/li-wenbo-alumni.webp', w: 500, h: 709, plate: [255, 595, 0.73] } },
  { id: 'yi-haotong', name: '伊浩铜', team: 'g2-6', card: { src: 'players/cards/yi-haotong-season3.webp', w: 720, h: 947 }, badges: [{ name: '定点射手', tier: '传奇' }, { name: '高难度投篮', tier: '名人堂' }, { name: '关键先生', tier: '黄金' }] },
  { id: 'tian-weiqi', name: '田伟棋', team: 'g2-6', featured: true, card: { src: 'players/cards/tian-weiqi-flash-solo.webp', w: 720, h: 955, plate: [360, 836, 0.88] }, badges: [{ name: '快攻发动机', tier: '传奇' }, { name: '弹簧腿', tier: '名人堂' }, { name: '脚踝终结者', tier: '黄金' }] },
  { id: 'wang-zexuan', name: '王泽暄', team: 'g2-7', number: 23, card: { src: 'players/cards/wang-zexuan-splash.webp', w: 720, h: 908, plate: [359, 805, 0.86] }, badges: [{ name: '定点射手', tier: '传奇' }, { name: '射程无限', tier: '名人堂' }, { name: '高难度投篮', tier: '名人堂' }] },
  {id: 'liu-peihang', name: '刘佩杭', role: '老师', pinned: true, number: 7, card: {src: 'players/cards/liu-peihang-goat.webp', w: 720, h: 962, ratingLabel: 'GOAT'}, badges: [{ name: '空中领航', tier: '传奇' }, { name: '球场统帅', tier: '传奇' }, { name: '更衣室领袖', tier: '名人堂' }, { name: '传球大师', tier: '名人堂' }]},
  {id: 'fan-yichen', name: '樊一宸', team: 'g2-8', number: 67, card: {src: 'players/cards/fan-yichen-glow.webp', w: 720, h: 1001}, badges: [{ name: '裁判长', tier: '传奇' }, { name: '更衣室领袖', tier: '名人堂' }, { name: '球场统帅', tier: '名人堂' }]},
  {id: 'xu-langjun', name: '徐朗珺', team: 'g2-3', number: 0, card: {src: 'players/cards/xu-langjun-heat.webp', w: 720, h: 870, plate: [354, 767, 0.82]}, badges: [{ name: '接管比赛', tier: '传奇' }, { name: '脚踝终结者', tier: '名人堂' }, { name: '快攻发动机', tier: '名人堂' }] },
  {id: 'cui-liming', name: '崔立铭', team: 'g2-6', number: 88, card: {src: 'players/cards/cui-liming-battlegrounds.webp', w: 720, h: 960, plate: [360, 808, 0.95]}, badges: [{ name: '高难度投篮', tier: '传奇' }, { name: '射程无限', tier: '名人堂' }, { name: '百步穿杨', tier: '名人堂' }] },
  { id: 'cao-jingxi', name: '曹景淅', team: 'g2-12', card: { src: 'players/cards/cao-jingxi-battlegrounds.webp', w: 720, h: 931, plate: [360, 811, 0.92] }, badges: [{ name: '传球大师', tier: '传奇' }, { name: '球场统帅', tier: '名人堂' }, { name: '快攻发动机', tier: '名人堂' }] },
  {id: 'xing-xuanhao', name: '邢轩昊', team: 'g1-6', card: {src: 'players/cards/xing-xuanhao-ratings.webp', w: 720, h: 935, plate: [372, 815, 0.9]}, badges: [{ name: '脚踝终结者', tier: '传奇' }, { name: '欧洲步之王', tier: '名人堂' }, { name: '快攻发动机', tier: '名人堂' }] },
  { id: 'lou-jiahao', name: '娄家皓', team: 'g2-9', photo: 'players/lou-jiahao.jpg', card: { src: 'players/cards/lou-jiahao.webp', w: 720, h: 1055, logo: [640, 940, 52], plate: [345, 940] }, titles: ['得分王'], badges: [{ name: '接管比赛', tier: '传奇' }, { name: '关键先生', tier: '名人堂' }, { name: '高难度投篮', tier: '名人堂' }] },
  { id: 'kang-rui', name: '康睿', team: 'g2-5', photo: 'players/kang-rui.jpg', card: { src: 'players/cards/kang-rui.webp', w: 720, h: 924, logo: [617, 805, 52], plate: [350, 805] }, badges: [{ name: '脚踝终结者', tier: '传奇' }, { name: '快攻发动机', tier: '名人堂' }, { name: '永动机', tier: '黄金' }] },
  { id: 'yang-xuanyu', name: '杨轩雨', team: 'g2-9', number: 23, photo: 'players/yang-xuanyu-2.jpg', card: { src: 'players/cards/yang-xuanyu.webp', w: 720, h: 962, logo: [622, 822, 52], plate: [350, 822] }, titles: ['助攻王'], badges: [{ name: '传球大师', tier: '传奇' }, { name: '球场统帅', tier: '名人堂' }, { name: '定点射手', tier: '黄金' }] },
  { id: 'fu-hongzhuo', name: '付鸿茁', team: 'g2-4', number: 67, card: { src: 'players/cards/fu-hongzhuo-warp-zone.webp', w: 720, h: 960, logo: [593, 682, 49], plate: [374, 744, 0.85], plateCover: [260, 710, 235, 86] }, badges: [{ name: '全能战士', tier: '传奇' }, { name: '弹簧腿', tier: '名人堂' }, { name: '百步穿杨', tier: '名人堂' }] },
  { id: 'li-maojia', name: '李茂嘉', team: 'g2-11', card: { src: 'players/cards/li-maojia.webp', w: 720, h: 978, logo: [604, 737, 42], plate: [370, 815, 0.95] }, badges: [{ name: '快攻发动机', tier: '传奇' }, { name: '打不死', tier: '名人堂' }, { name: '篮板吸尘器', tier: '黄金' }] },
  { id: 'wang-qi', name: '汪奇', team: 'g2-11', card: { src: 'players/cards/wang-qi-void.webp', w: 720, h: 926, logo: [610, 805, 50], plate: [344, 799] }, badges: [{ name: '背身大师', tier: '传奇' }, { name: '篮板吸尘器', tier: '名人堂' }, { name: '护框者', tier: '名人堂' }] },
  { id: 'han-huayi', name: '韩华懿', team: 'g1-12', card: { src: 'players/cards/han-huayi-pink.webp', w: 720, h: 971, plate: [352, 861, 0.82] }, badges: [{ name: '定点射手', tier: '传奇' }, { name: '射程无限', tier: '名人堂' }, { name: '关键先生', tier: '黄金' }] },
  {
    id: 'wang-yuhan', name: '王喻涵', team: 'g2-1',
    card: { src: 'players/cards/wang-yuhan.webp', w: 720, h: 927, plate: [360, 830, 0.62], ovrLabel: ['GOAT', 545, 112] },
    badges: [
      { name: '背身大师', tier: '传奇' },
      { name: '护框者', tier: '传奇' },
      { name: '篮板吸尘器', tier: '名人堂' },
    ],
  },
  { id: 'sun-zhe', name: '孙喆', team: 'g2-8', card: { src: 'players/cards/sun-zhe.webp', w: 720, h: 926, plate: [330, 822] }, badges: [{ name: '吉吉国王', tier: '传奇' }, { name: '球场统帅', tier: '名人堂' }, { name: '关键先生', tier: '黄金' }] },
  { id: 'li-haiwei', name: '李海威', team: 'g2-9', card: { src: 'players/cards/li-haiwei.webp', w: 720, h: 926, plate: [360, 824, 0.9] }, badges: [{ name: '弹簧腿', tier: '传奇' }, { name: '隔扣大师', tier: '名人堂' }, { name: '快攻发动机', tier: '名人堂' }] },
]
