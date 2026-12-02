/**
 * 浏览器存储的安全封装：存储不可用（或单文件演示版禁用）时退回内存，不影响页面运行。
 */
const NO_STORAGE = import.meta.env.VITE_NO_STORAGE === '1'
const mem = new Map<string, string>()

function store(kind: 'local' | 'session'): Storage | null {
  if (NO_STORAGE) return null
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

export function getItem(key: string, kind: 'local' | 'session' = 'local') {
  try {
    return store(kind)?.getItem(key) ?? mem.get(kind + key) ?? null
  } catch {
    return mem.get(kind + key) ?? null
  }
}
export function setItem(key: string, value: string | null, kind: 'local' | 'session' = 'local') {
  if (value === null) mem.delete(kind + key)
  else mem.set(kind + key, value)
  try {
    const s = store(kind)
    if (!s) return
    if (value === null) s.removeItem(key)
    else s.setItem(key, value)
  } catch {
    /* 忽略 */
  }
}
