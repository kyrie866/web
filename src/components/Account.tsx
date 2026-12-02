/**
 * 虎币账号：网站没有登录，身份是浏览器里的设备号。换浏览器（微信 ↔ Safari）、清缓存、换手机就会变成新身份、虎币从 100 重来。
 * 这里让大家给当前设备绑一个「账号名 + 数字密码」，在别的地方登录就能用回同一份虎币、卡和竞猜。
 * openAccount() 打开；<AccountLink /> 是放在虎币旁边的小入口。
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { accountBind, accountErrText, accountLogin, accountMe, adoptDevice, fetchWallet } from '../lib/cloud'
import { getItem, setItem } from '../storage'

let opener: ((mode?: Mode) => void) | null = null
type Mode = 'save' | 'login'
export const openAccount = (mode?: Mode) => opener?.(mode)

export function AccountLink({ className = '' }: { className?: string }) {
  const [name, setName] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    accountMe()
      .then((r) => setName(r.name))
      .catch(() => setName(undefined))
    const on = (e: Event) => setName((e as CustomEvent<string>).detail)
    addEventListener('wuhu:account', on)
    return () => removeEventListener('wuhu:account', on)
  }, [])
  return (
    <button onClick={() => openAccount()} className={`text-[11px] font-bold tracking-wider text-nk-300 underline decoration-nk-300/40 underline-offset-4 hover:text-white ${className}`}>
      {name ? `账号：${name}` : '换手机 / 浏览器不丢虎币 →'}
    </button>
  )
}

export default function AccountSheet() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>('save')
  const [me, setMe] = useState<string | null | undefined>(undefined)
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)

  useEffect(() => {
    opener = (m) => {
      setOpen(true)
      setMsg(null)
      setPin('')
      setPin2('')
      accountMe()
        .then((r) => {
          setMe(r.name)
          if (r.name) setName(r.name)
          setMode(m ?? (r.name ? 'login' : 'save'))
        })
        .catch(() => {
          setMe(undefined)
          setMode(m ?? 'save')
        })
    }
    return () => {
      opener = null
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis
    lenis?.stop()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => {
      lenis?.start()
      removeEventListener('keydown', esc)
    }
  }, [open])

  const submit = async () => {
    setMsg(null)
    if (mode === 'save' && pin !== pin2) return setMsg({ ok: false, t: '两次密码不一样' })
    setBusy(true)
    try {
      if (mode === 'save') {
        const r = await accountBind(name, pin)
        setMe(r.name)
        dispatchEvent(new CustomEvent('wuhu:account', { detail: r.name }))
        setMsg({ ok: true, t: r.changed ? '密码改好了' : `绑好了！以后在别的手机或浏览器，点「找回我的虎币」输入「${r.name}」和密码就行` })
      } else {
        const r = await accountLogin(name, pin)
        adoptDevice(r.device)
        setMsg({ ok: true, t: `欢迎回来，${r.name}！正在切换…` })
        setTimeout(() => location.reload(), 900)
      }
    } catch (e) {
      setMsg({ ok: false, t: accountErrText(e) })
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full rounded-md bg-white/[0.06] px-3 py-2.5 text-base outline-none ring-1 ring-white/10 placeholder:text-white/30 focus:ring-nk-400'
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div
            role="dialog"
            aria-label="虎币账号"
            data-lenis-prevent
            className="scope-dark max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-white/10 bg-ink-900 p-5 text-white shadow-2xl md:rounded-2xl"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="anton text-xs tracking-[0.3em] text-gold-300">MY ACCOUNT</div>
                <div className="font-display text-xl font-black tracking-widest">虎币账号</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="关闭" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-lg leading-none">
                ×
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/60">
              网站不用注册，虎币、卡牌、竞猜都记在<b className="text-white">这个浏览器</b>里。微信里打开和浏览器里打开、清了缓存、换了手机，都会变成一个新身份、虎币从 100 重来。
              给现在这个身份起个账号名、设个密码，在别的地方登录就能用回同一份。
            </p>
            {me && (
              <div className="mt-3 rounded-md bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 ring-1 ring-emerald-400/20">
                这个浏览器已绑定账号「<b>{me}</b>」
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-white/[0.05] p-1 text-sm font-bold">
              {(
                [
                  ['save', me ? '改密码' : '保存我的虎币'],
                  ['login', '找回我的虎币'],
                ] as [Mode, string][]
              ).map(([k, t]) => (
                <button key={k} onClick={() => (setMode(k), setMsg(null))} className={`rounded-full py-2 transition ${mode === k ? 'bg-nk-500 text-white' : 'text-white/55'}`}>
                  {t}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="text-[11px] text-white/45">{mode === 'save' ? (me ? '输入账号名和新密码' : '在你虎币最多的那个浏览器里绑定（就是现在这个吗？）') : '在别的浏览器 / 手机上绑定过的账号，在这里登录'}</div>
              <input className={input} placeholder="账号名（2~16 个字，中文 / 字母 / 数字）" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} disabled={mode === 'save' && !!me} />
              <input className={input} placeholder="密码（4~8 位数字）" inputMode="numeric" type="password" value={pin} maxLength={8} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
              {mode === 'save' && <input className={input} placeholder="再输一次密码" inputMode="numeric" type="password" value={pin2} maxLength={8} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />}
              {mode === 'login' && <div className="text-[11px] leading-relaxed text-amber-200/80">登录后，这个浏览器现在的虎币和卡会换成账号里的那一份（现在这份不会合并过去）。</div>}
              <button
                onClick={submit}
                disabled={busy || name.trim().length < 2 || pin.length < 4 || (mode === 'save' && pin2.length < 4)}
                className="on-accent w-full rounded-full bg-gradient-to-r from-nk-500 to-rose-500 py-3 text-sm font-black tracking-[0.2em] text-white disabled:from-white/10 disabled:to-white/10 disabled:text-white/40"
              >
                {busy ? '请稍等…' : mode === 'save' ? (me ? '改密码' : '绑定') : '登录并切换'}
              </button>
              {msg && <div className={`text-center text-xs ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{msg.t}</div>}
              <div className="pt-1 text-center text-[11px] text-white/35">密码只存加密后的样子；别把账号密码告诉别人，不然虎币会被人用掉</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * 底部小提示（打开网站 8 秒后看一次）：
 * - 新身份（100 虎币、没押过）→「以前玩过？虎币不见了 → 找回」，每次打开都提示，直到他押注 / 绑定 / 点掉
 * - 有虎币但没绑账号 →「绑个账号，换浏览器也不丢」，一天提示一次
 */
export function AccountNudge() {
  const [kind, setKind] = useState<null | { fresh: boolean; coins: number }>(null)
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        if (getItem('wuhu-cup.nudge.off', 'session')) return
        const [me, w] = await Promise.all([accountMe(), fetchWallet()])
        if (me.name) return
        const fresh = w.balance === 100 && !w.settled && !w.locked
        if (!fresh) {
          const today = new Date().toDateString()
          if (getItem('wuhu-cup.nudge.day') === today) return
          setItem('wuhu-cup.nudge.day', today)
        }
        setKind({ fresh, coins: w.balance })
      } catch {
        /* 接口不通就不提示 */
      }
    }, 8000)
    const off = () => setKind(null)
    addEventListener('wuhu:account', off)
    return () => {
      clearTimeout(t)
      removeEventListener('wuhu:account', off)
    }
  }, [])
  const close = () => {
    setItem('wuhu-cup.nudge.off', '1', 'session')
    setKind(null)
  }
  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-md items-center gap-3 rounded-xl border border-emerald-400/25 bg-ink-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur md:bottom-6"
          role="status"
        >
          <div className="min-w-0 flex-1 text-xs leading-relaxed text-white/75">
            {kind.fresh ? (
              <>
                <b className="text-white">以前玩过？虎币不见了</b>多半是换了浏览器（微信 ↔ 浏览器）或清了缓存，原来的虎币还在。绑过账号的点这里找回
              </>
            ) : (
              <>
                你有 <b className="text-gold-300">{kind.coins}</b> 虎币。<b className="text-white">绑个账号</b>，换浏览器、清缓存、换手机都不会丢
              </>
            )}
          </div>
          <button
            onClick={() => {
              openAccount(kind.fresh ? 'login' : 'save')
              close()
            }}
            className="on-accent shrink-0 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-xs font-black tracking-wider text-white"
          >
            {kind.fresh ? '找回' : '绑定'}
          </button>
          <button onClick={close} aria-label="关闭提示" className="shrink-0 text-lg leading-none text-white/40">
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
