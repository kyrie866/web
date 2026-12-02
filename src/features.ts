/**
 * 全站功能目录：首页「一起来玩」、「全部功能」菜单、频道内小导航都从这里取，
 * 加新功能时在这里加一行，所有入口自动出现。
 */
import type { Tab } from './tabs'
import { CARDS_LIVE } from './flags'

export type Feature = {
  id: string // 区块锚点 id（tabs.ts 的 SECTION_TAB 里也要有）
  tab: Tab
  title: string
  desc: string
  chip: string // 频道内小导航上的短名字
  c1: string
  c2: string
  icon: string
}

const ALL_FEATURES: Feature[] = [
  // 赛事
  { id: 'schedule', tab: 'game', title: '赛程比分', chip: '赛程', desc: '每场时间、场地、比分，可加入日历', c1: '#6366f1', c2: '#a5b4fc', icon: 'M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z' },
  { id: 'bracket', tab: 'game', title: '晋级之路', chip: '晋级', desc: '对阵图和小组积分，比分录入后自动推算', c1: '#c9973f', c2: '#e7c58a', icon: 'M3 5h5v4H3zM3 15h5v4H3zM8 7h3v10H8M11 12h4M15 10h6v4h-6z' },
  // 竞猜 · 投票
  { id: 'ratings', tab: 'play', title: '球星卡评分', chip: '球星卡', desc: '五虎球星卡，给明星球员打星、写短评', c1: '#ec4899', c2: '#f9a8d4', icon: 'M4 19h16M7 16V9M12 16V5M17 16v-4' },
  { id: 'predict', tab: 'play', title: '赛前竞猜', chip: '竞猜', desc: '押虎币猜胜负，押对按彩池分钱，每天签到 +50', c1: '#f43f5e', c2: '#fb923c', icon: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3h5v5M21 3l-6 6' },
  { id: 'champion', tab: 'play', title: '冠军竞猜', chip: '冠军', desc: '押高一、高二冠军，押中 +200 虎币', c1: '#c9973f', c2: '#f3ddae', icon: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4' },
  { id: 'allstar', tab: 'play', title: '全明星投票', chip: '全明星', desc: '提名同学，选出高一、高二首发五虎', c1: '#a855c8', c2: '#f3ddae', icon: 'M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4 5.9 20.9l1.5-6.8L2.2 9.5l6.9-.7z' },
  // 五虎卡牌
  { id: 'cards', tab: 'cards', title: '五虎卡包', chip: '卡包', desc: '用虎币开卡包，抽全明星球员卡和传奇球星卡', c1: '#7c3aed', c2: '#f7d774', icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8l1.5 3 3 .4-2.2 2 .6 3-2.9-1.6-2.9 1.6.6-3-2.2-2 3-.4z' },
  { id: 'lineup', tab: 'cards', title: '我的阵容', chip: '阵容', desc: '选 5 张卡组阵容，班级赢球就得分', c1: '#0ea5e9', c2: '#a855f7', icon: 'M4 20h16M6 16l2-8 4 5 4-5 2 8' },
  { id: 'collection', tab: 'cards', title: '卡牌图鉴', chip: '图鉴', desc: '看全部卡牌，用虎魄合成想要的卡', c1: '#ec4899', c2: '#f9a8d4', icon: 'M4 5h7v14H4zM13 5h7v14h-7z' },
  { id: 'card-board', tab: 'cards', title: '卡牌排行', chip: '排行', desc: '阵容积分榜、收藏家榜和概率公示', c1: '#f59e0b', c2: '#fde68a', icon: 'M4 19h16M7 16V9M12 16V5M17 16v-4' },
  // 加油 · 评论
  { id: 'cheer', tab: 'stands', title: '为班级加油', chip: '加油', desc: '给主队疯狂打 CALL，冲上人气榜第一', c1: '#d946ef', c2: '#f0abfc', icon: 'M3 10v4h3l6 4V6L6 10zm13-2a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14' },
  { id: 'talk', tab: 'stands', title: '看台评论', chip: '评论', desc: '聊比赛、互相回复，点赞最多的上神评', c1: '#0ea5e9', c2: '#7dd3fc', icon: 'M4 4h16v11H9l-5 4zM8 9h8M8 12h5' },
  { id: 'sideline', tab: 'stands', title: '场边花絮', chip: '花絮', desc: '伤病情况、火药味擂台', c1: '#10b981', c2: '#f97316', icon: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z' },
  // 荣誉
  { id: 'legacy', tab: 'honor', title: '冠军殿堂', chip: '传承', desc: '上届冠军的五虎精神传承', c1: '#c9973f', c2: '#e7c58a', icon: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4' },
  { id: 'leaders', tab: 'honor', title: '数据王', chip: '数据王', desc: '得分王、助攻王等各项第一', c1: '#f59e0b', c2: '#fde68a', icon: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z' },
  { id: 'senior-legacy', tab: 'senior', title: '历代五虎精神传承', chip: '高三球员', desc: '现役高三球员球星卡', c1: '#7c3aed', c2: '#e7c58a', icon: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 15h8M9 8h6M9 11h6' },
]

export const FEATURES = ALL_FEATURES.filter((f) => CARDS_LIVE || f.tab !== 'cards')

export const featureById = (id: string) => FEATURES.find((f) => f.id === id)
