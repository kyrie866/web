# 五虎杯 · 篮球赛官网

南开中学 2026–2027 学年五虎杯篮球赛（高中男子组，高一、高二各 12 个班，共 24 支队）官方网站。
手机优先，大部分观众在微信里打开。

- [浏览器直开地址](https://kyrie200910-source.github.io/web/)
- [腾讯云备用入口](https://international-stork-d4bl088a3cbb-1537911276.tcloudbaseapp.com/wuhu/)
- 进展与规划：[docs/进展与规划.md](docs/进展与规划.md)
- 运维手册（改比分、删留言、部署等）：[docs/运维手册.md](docs/运维手册.md)

## 功能一览

网站分 6 个频道，手机底部 Tab 栏切换（最右边是「全部」功能菜单），电脑在顶部导航。每个频道顶部有吸顶小导航，滚动时自动高亮当前板块。

| 频道 | 内容 |
| --- | --- |
| 赛事 | 开场动画、选主队、下一场倒计时、比分滚动条、实时比分（LIVE）、「五虎球星卡」（点卡直接去打分）、「一起来玩」6 宫格入口（带实时人数）、「看台正在聊」最新留言滚动条、赛事进程、我的主队、焦点战、赛程（详情 / 加入日历 / 去押这场）、晋级之路与积分榜（手机可横向看全图） |
| 竞猜 · 投票 | 五虎球星卡 + 球员评分（排在最前）、赛前竞猜（虎币彩池玩法 + 虎币榜 / 班级榜 / 毒奶榜）、冠军竞猜、全明星投票（提名 + 首发五虎）（五星打分、短评、2K 风格徽章在球星卡旁边） |
| 五虎卡牌 | 普通卡包、传奇单卡包和每日虎币宝箱（概率公示、保底、升星、虎魄合成）、我的五虎阵容（班级赢球得分）、卡牌图鉴、阵容积分榜 / 收藏家榜 |
| 加油 · 评论 | 为班级打 CALL 人气榜 + 反作弊公示、看台讨论区（弹幕、楼中楼回复、点赞、举报、删除自己的评论、本周神评、回复红点）、场边花絮（伤病、火药味擂台） |
| 荣誉殿堂 | 上届冠军「五虎精神传承」（照片拼贴 + 原创奖杯）、数据王 |
| 高三传承 | 现役高三球员卡展示 |

所有玩法登记在 `src/features.ts`：首页 6 宫格、「全部」菜单、频道小导航都从这里取，加新功能时加一行即可。

全站还有：夜场 / 青春活力两套配色、苹果风跟手动效、新功能上线提醒（弹窗 + NEW 角标）、分享长图（带二维码）、背景音乐开关。导航提供「录比分」和「发虎币」两个管理入口，分别由服务端校验口令。旧记分后台仍可通过 `#/admin` 访问。

## 技术栈

- 前端：Vite + React 19 + TypeScript，Tailwind CSS v4，Motion（动效），Lenis（电脑端平滑滚动）
- 后端：腾讯云 CloudBase —— 静态网站托管 + PostgreSQL（通过 REST 网关访问，前端只用可公开密钥，所有写操作走数据库函数，服务端限速和内容过滤）
- 兼容：打包目标 Safari 14 / Chrome 87，打包后自动处理 CSS（`scripts-compat-css.mjs`），旧 iPhone 和微信内置浏览器都能打开

## 本地运行

需要 Node.js 22 或更高版本。

```bash
npm install
cp .env.example .env     # 填入 CloudBase 可公开密钥（VITE_CB_PUBLISHABLE_KEY）
npm run dev              # 本地预览
npm run typecheck        # 类型检查
BASE_PATH=./ npm run build   # 打包，产物在 dist/
```

没有 `.env` 也能跑，互动功能会进入「维护模式」（只读快照）。

## 目录结构

```
├─ public/
│  ├─ players/  legacy/        球员照片、上届冠军照片
│  ├─ music/                   背景音乐（只有原创的 wuhu-arena.mp3 进仓库，其余见 放歌说明.txt）
│  ├─ snapshot.json            停服时显示的快照（部署前用 sql/snapshot.sh 刷新）
│  └─ qr.png                   网站二维码
├─ src/
│  ├─ App.tsx                  频道路由、开场 / 选主队流程
│  ├─ tabs.ts                  频道定义和锚点跳转（#/game #/play #/stands #/honor）
│  ├─ features.ts              全部玩法目录（首页入口 / 全部菜单 / 频道小导航共用）
│  ├─ fx.ts                    全站跟手动效
│  ├─ state.tsx                联赛状态（比分优先取记分后台的服务器数据）
│  ├─ data/
│  │  ├─ league.ts             赛程、球队、数据王、明星球员、徽章 ← 日常改数据主要改这里
│  │  ├─ engine.ts             根据比分推算对阵、积分、晋级
│  │  └─ music.ts              背景音乐歌单
│  ├─ lib/
│  │  ├─ cloud.ts              所有后端接口（REST 网关）
│  │  ├─ cheers.ts             加油批量提交
│  │  ├─ homeStats.ts          首页入口上的实时人数
│  │  ├─ share.tsx             分享长图（canvas 本地生成）
│  │  ├─ notify.ts             回复提醒红点
│  │  └─ ics.ts                加入日历
│  └─ components/              各板块组件（Predict 竞猜、AllStar 全明星、PlayerRatings 评分、TalkBoard 看台、AdminPanel 记分后台 …）
├─ sql/                        数据库脚本，按版本顺序执行（schema → v2 … v55），见 docs/运维手册.md
└─ scripts-compat-css.mjs      打包后的 CSS 兼容处理
```

## 部署

正式环境部署在腾讯云 CloudBase 静态托管的 `/wuhu` 路径，步骤见 [docs/运维手册.md](docs/运维手册.md)。

浏览器直开版由 GitHub 副本的 `gh-pages` 分支托管，沿用正式站的 CloudBase 数据。两处地址的浏览器存储分开，已有虎币账号可在直开版登录并继续使用虎币和收藏。

`.github/workflows/deploy.yml` 保留为手动工作流。源代码推送与正式站发布分开进行。

## 不要提交到仓库的东西

`.env`、`cloudbase-key.txt/`（腾讯云密钥、记分口令）、`证据材料/`、`上线包/`、`Claude outputs/`、`_to_delete/`、商业歌曲音频，都已写进 `.gitignore`。
