import { useRef, useState, type FormEvent } from 'react'
import { adminGrantCoins, newRequestId } from '../lib/cloud'

const messages: Record<string, string> = {
  'bad token': '管理员密码有误。',
  'account not found': '找不到这个虎币账号，请确认填写的是登录账号名。',
  'bad input': '请填写账号名和大于 0 的整数。',
  'amount too high': '本次发放会超出账号可保存的虎币数量。',
  'request mismatch': '提交已失效，请重新发送。',
  'too fast': '提交太频繁，请稍后再试。',
}

export default function CoinGrantPanel() {
  const [name, setName] = useState('')
  const [token, setToken] = useState('')
  const [amount, setAmount] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const request = useRef<{ key: string; id: string } | undefined>(undefined)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const count = Number(amount)
    const nameKey = name.trim().toLowerCase()
    if (!nameKey || !Number.isInteger(count) || count <= 0 || count > 2147483647) {
      setMessage(messages['bad input'])
      return
    }
    const key = JSON.stringify([nameKey, count])
    const current = request.current?.key === key ? request.current : { key, id: newRequestId() }
    request.current = current
    setPending(true)
    setMessage('')
    try {
      const result = await adminGrantCoins(token, name, count, current.id)
      if (result.ok) {
        request.current = undefined
        setMessage(`已向 ${result.name} 发放 ${result.amount} 虎币。`)
        setToken('')
        setAmount('')
      } else {
        if (result.error === 'request mismatch') request.current = undefined
        setMessage(messages[result.error] ?? '发放失败，请重试。')
      }
    } catch {
      setMessage('连接中断。用相同的账号和数量重试即可确认结果。')
    } finally {
      setPending(false)
    }
  }

  const field = 'mt-1 block w-full rounded-lg border border-white/15 bg-[#171123] px-3 py-2.5 text-white'
  return (
    <main className="scope-dark min-h-screen bg-[#100a1b] px-5 py-10 text-white">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between gap-3 text-sm text-white/75">
          <a href="./" className="hover:text-white">← 回五虎杯</a>
          <a href="?score=1" className="hover:text-white">录比分 →</a>
        </div>
        <h1 className="mt-7 text-3xl font-black">发虎币</h1>
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-white/10 bg-white/5 p-5">
          <label className="block text-sm font-bold">虎币账号名
            <input className={field} autoComplete="off" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} required disabled={pending} />
          </label>
          <label className="block text-sm font-bold">管理员密码
            <input className={field} type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} required disabled={pending} />
          </label>
          <label className="block text-sm font-bold">发送数量
            <input className={field} type="number" min="1" max={2147483647} value={amount} onChange={(e) => setAmount(e.target.value)} required disabled={pending} />
          </label>
          <button className="w-full rounded-full bg-amber-300 px-4 py-3 font-black text-amber-950 disabled:opacity-50" disabled={pending}>
            {pending ? '正在发放…' : '发送虎币'}
          </button>
        </form>
        <p role="status" className="mt-4 text-sm text-amber-200">{message}</p>
      </div>
    </main>
  )
}
