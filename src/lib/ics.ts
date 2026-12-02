/** 生成比赛日历提醒（.ics）：开赛前 30 分钟提醒。微信内置浏览器不支持下载文件，需要用浏览器打开。 */
export const inWeChat = () => /MicroMessenger/i.test(navigator.userAgent)

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function downloadIcs(o: { id: string; title: string; start: number; end: number; place: string; note: string }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WUHU CUP//CN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${o.id}@wuhu-cup`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(o.start)}`,
    `DTEND:${stamp(o.end)}`,
    `SUMMARY:${o.title}`,
    `LOCATION:${o.place}`,
    `DESCRIPTION:${o.note}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${o.title} 30 分钟后开赛`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `五虎杯-第${o.id}场.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
