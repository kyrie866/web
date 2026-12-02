import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PLAYLIST, type Track } from '../data/music'
import { getItem, setItem } from '../storage'

const KEY = 'wuhu-cup.bgm'
const base = import.meta.env.BASE_URL

/** 背景音乐：右下角唱片按钮，点一下开始 / 暂停；长按或点小箭头展开歌单 */
export default function MusicPlayer() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)

  // 只显示真正存在的文件（HEAD 请求，只取文件头，不下载）
  useEffect(() => {
    let alive = true
    Promise.all(
      PLAYLIST.map((t) =>
        fetch(`${base}music/${t.file}`, { method: 'HEAD', cache: 'no-cache' })
          .then((r) => (r.ok && !(r.headers.get('content-type') ?? '').includes('text/html') ? t : null))
          .catch(() => null),
      ),
    ).then((l) => alive && setTracks(l.filter(Boolean) as Track[]))
    return () => {
      alive = false
    }
  }, [])

  const track = tracks[idx]

  const play = useCallback(
    async (i = idx) => {
      const t = tracks[i]
      if (!t) return
      let a = audio.current
      if (!a) {
        a = new Audio()
        a.preload = 'none'
        audio.current = a
      }
      const src = `${base}music/${t.file}`
      if (!a.src.endsWith(src.replace(/^\.\//, ''))) a.src = src
      try {
        await a.play()
        setIdx(i)
        setPlaying(true)
        setItem(KEY, '1')
      } catch {
        setPlaying(false)
      }
    },
    [idx, tracks],
  )
  const pause = useCallback(() => {
    audio.current?.pause()
    setPlaying(false)
    setItem(KEY, '0')
  }, [])
  const next = useCallback((d = 1) => play((idx + d + tracks.length) % tracks.length), [idx, tracks.length, play])

  // 放完自动下一首；锁屏 / 耳机控制
  useEffect(() => {
    const a = audio.current
    if (!a) return
    const end = () => next(1)
    a.addEventListener('ended', end)
    return () => a.removeEventListener('ended', end)
  }, [next, playing])
  useEffect(() => {
    if (!track || !('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: '五虎杯 BGM', artwork: [{ src: `${base}apple-touch-icon.png`, sizes: '180x180' }] })
    navigator.mediaSession.setActionHandler('play', () => play())
    navigator.mediaSession.setActionHandler('pause', pause)
    navigator.mediaSession.setActionHandler('nexttrack', () => next(1))
    navigator.mediaSession.setActionHandler('previoustrack', () => next(-1))
  }, [track, play, pause, next])

  // 上次是开着的：浏览器不允许自动出声，等用户第一次点页面时接着放
  useEffect(() => {
    if (!tracks.length || getItem(KEY) !== '1') return
    const go = () => play()
    addEventListener('pointerdown', go, { once: true })
    return () => removeEventListener('pointerdown', go)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks.length])

  if (!tracks.length) return null
  return (
    <div className="pointer-events-none fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-3 z-[60] flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            style={{ transformOrigin: '100% 100%' }}
            className="scope-dark pointer-events-auto w-64 overflow-hidden rounded-2xl bg-ink-900/95 p-3 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="anton text-xs tracking-[0.3em] text-nk-300">WUHU BGM</span>
              <button onClick={() => setOpen(false)} aria-label="收起歌单" className="text-white/50 hover:text-white">
                ✕
              </button>
            </div>
            <ul className="space-y-1">
              {tracks.map((t, i) => {
                const on = i === idx
                return (
                  <li key={t.file}>
                    <button
                      onClick={() => (on && playing ? pause() : play(i))}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${on ? 'bg-nk-500/25' : 'hover:bg-white/[0.06]'}`}
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center">{on && playing ? <Bars /> : <span className="num text-xs text-white/40">{i + 1}</span>}</span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm font-bold ${on ? 'text-white' : 'text-white/80'}`}>{t.title}</span>
                        <span className="block truncate text-[11px] text-white/45">{t.artist}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="mt-2 flex items-center justify-center gap-6 border-t border-white/[0.08] pt-2.5">
              <button onClick={() => next(-1)} aria-label="上一首" className="text-white/70 hover:text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>
              </button>
              <button onClick={() => (playing ? pause() : play())} aria-label={playing ? '暂停' : '播放'} className="fx-haptic grid h-11 w-11 place-items-center rounded-full bg-white text-ink-950">
                {playing ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5" fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
                )}
              </button>
              <button onClick={() => next(1)} aria-label="下一首" className="text-white/70 hover:text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-auto flex items-center gap-1.5">
        <AnimatePresence>
          {playing && !open && track && (
            <motion.button
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              onClick={() => setOpen(true)}
              className="scope-dark max-w-[9.5rem] truncate rounded-full bg-ink-900/90 px-3 py-1.5 text-[11px] font-bold text-white/85 shadow-lg ring-1 ring-white/10 backdrop-blur"
            >
              ♪ {track.title}
            </motion.button>
          )}
        </AnimatePresence>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => (playing ? pause() : play())}
          onContextMenu={(e) => {
            e.preventDefault()
            setOpen((v) => !v)
          }}
          aria-label={playing ? '关闭音乐' : '打开音乐'}
          className="fx-haptic relative grid h-12 w-12 place-items-center rounded-full shadow-xl"
        >
          {/* 唱片 */}
          <span className={`absolute inset-0 rounded-full bg-[radial-gradient(circle,#2a1238_0_18%,#0d0614_19%_100%)] ring-2 ${playing ? 'spin-slow ring-nk-400 [animation-duration:4s]' : 'ring-white/20'}`}>
            <span className="absolute inset-[22%] rounded-full border border-white/10" />
            <span className="absolute inset-[34%] rounded-full border border-white/10" />
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-nk-400 to-gold-300" />
          </span>
          {!playing && (
            <span className="relative grid h-5 w-5 place-items-center rounded-full bg-white/90 text-ink-950">
              <svg viewBox="0 0 24 24" className="ml-0.5 h-3 w-3" fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
            </span>
          )}
        </motion.button>
        <button onClick={() => setOpen((v) => !v)} aria-label="歌单" className="scope-dark grid h-8 w-8 place-items-center rounded-full bg-ink-900/90 text-white/80 shadow-lg ring-1 ring-white/10 backdrop-blur">
          <svg viewBox="0 0 24 24" className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 15l6-6 6 6" /></svg>
        </button>
      </div>
    </div>
  )
}

/** 播放中的跳动音柱 */
function Bars() {
  return (
    <span className="flex h-4 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-sm bg-nk-300"
          animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }}
          transition={{ duration: 0.9 + i * 0.15, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}
        />
      ))}
    </span>
  )
}
