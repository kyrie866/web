import { useEffect, useState, type FormEvent } from 'react'
import { teamById } from '../data/league'
import { fetchPickGames, submitDailyResult, type PickGame } from '../lib/cloud'

const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' })
const messages: Record<string, string> = {
  'bad token': '管理员密码有误。',
  'bad score': '请填写 0 至 300 的整数，终场比分不能打平。',
  'unavailable game': '这场比赛当前无法录入。',
  'already final': '这场比赛已经录入终场比分。',
  'too fast': '提交太频繁，请稍后再试。',
}

export default function DailyScorePanel() {
  const [games, setGames] = useState<PickGame[] | null>(null)
  const [selected, setSelected] = useState('')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const today = dateFormat.format()
  const game = games?.find((row) => String(row.no) === selected)

  useEffect(() => {
    fetchPickGames().then((rows) => setGames(rows.filter((row) => row.a && row.b && dateFormat.format(new Date(row.start_at)) === today)))
      .catch(() => setMessage('赛程加载失败，请刷新后重试。'))
  }, [today])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!game || pending) return
    const scoreA = Number(a)
    const scoreB = Number(b)
    if (scoreA === scoreB) {
      setMessage(messages['bad score'])
      return
    }
    setPending(true)
    setMessage('')
    try {
      const response = await submitDailyResult(password, game.no, scoreA, scoreB)
      if (response.error) {
        setMessage(messages[response.error] ?? '提交失败，请重试。')
        return
      }
      setGames((rows) => rows?.map((row) => row.no === game.no ? { ...row, a_score: scoreA, b_score: scoreB } : row) ?? null)
      setSelected('')
      setA('')
      setB('')
      setPassword('')
      setMessage('终场比分已发布，本场竞猜虎币已自动结算。')
    } catch {
      setMessage('连接失败。可用相同比分重试。')
    } finally {
      setPending(false)
    }
  }

  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-[#171123] px-3 py-2.5 text-white'
  const name = (id: string | null) => id ? teamById(id)?.name ?? id : ''
  const canEnter = (row: PickGame) => Date.parse(row.start_at) <= Date.now() && (row.a_score == null || row.b_score == null)

  return (
    <main className="scope-dark min-h-screen bg-[#100a1b] px-5 py-10 text-white">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between gap-3 text-sm text-white/75">
          <a href="./" className="hover:text-white">← 回五虎杯</a>
          <a href="?coins=1" className="hover:text-white">发虎币 →</a>
        </div>
        <h1 className="mt-7 text-3xl font-black">录入当日比分</h1>
        <p className="mt-2 text-sm text-white/70">{today}（北京时间）。提交终场比分后，系统自动结算本场竞猜虎币。</p>
        {games && <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-white/10 bg-white/5 p-5">
          <label className="block text-sm font-bold">当日比赛
            <select required className={field} value={selected} disabled={pending} onChange={(event) => { setSelected(event.target.value); setA(''); setB(''); setMessage('') }}>
              <option value="">{games.length ? '选择一场比赛' : '今天暂无比赛'}</option>
              {games.map((row) => <option key={row.no} value={row.no} disabled={!canEnter(row)}>
                {name(row.a)} 对 {name(row.b)}{row.a_score != null && row.b_score != null ? `（已结算 ${row.a_score}:${row.b_score}）` : canEnter(row) ? '' : '（未开赛）'}
              </option>)}
            </select>
          </label>
          {game && <>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-bold">{name(game.a)} 得分<input className={field} type="number" min="0" max="300" value={a} onChange={(event) => setA(event.target.value)} required disabled={pending} /></label>
              <label className="text-sm font-bold">{name(game.b)} 得分<input className={field} type="number" min="0" max="300" value={b} onChange={(event) => setB(event.target.value)} required disabled={pending} /></label>
            </div>
            <label className="block text-sm font-bold">管理员密码<input className={field} type="password" autoComplete="off" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={pending} /></label>
            <button disabled={pending} className="w-full rounded-full bg-violet-600 px-4 py-3 font-bold disabled:opacity-50">{pending ? '提交中…' : '发布终场比分并结算'}</button>
          </>}
        </form>}
        <p role="status" className="mt-4 text-sm text-amber-200">{message || (!games ? '正在加载当日比赛…' : '')}</p>
      </div>
    </main>
  )
}
