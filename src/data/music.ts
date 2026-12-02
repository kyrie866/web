/**
 * 背景音乐歌单。音频文件放在 public/music/ 下（文件名要和这里的 file 一致），
 * 网站会自动检测哪些文件存在，只显示能播的歌；一首都没有时不显示音乐按钮。
 * 建议用 128kbps 以内的 mp3（每首 3–4 MB），省流量也省云开发资源点。
 */
export type Track = { file: string; title: string; artist: string }

export const PLAYLIST: Track[] = [
  // 用户提供的音频（11-22）
  { file: 'iloveuihateu.mp3', title: 'ILoveUIHateU', artist: 'Playboi Carti' },
  // 原创合成（观众声浪 + 大鼓 + 「Let's go」拍手 + 球馆风琴 Charge 号角），可以放心公开播放
  { file: 'wuhu-arena.mp3', title: '五虎杯主场', artist: '五虎杯原创 · 球馆氛围' },
  // 下面这些需要用户自己提供有权使用的音频文件（放进 public/music/，文件名一致）才会出现
  { file: 'power.mp3', title: 'POWER', artist: 'Kanye West' },
  { file: 'jesus-walks.mp3', title: 'Jesus Walks', artist: 'Kanye West' },
  { file: 'in-paris.mp3', title: 'N****s in Paris', artist: 'JAY-Z & Kanye West' },
  { file: 'laugh-now-cry-later.mp3', title: 'Laugh Now Cry Later', artist: 'Drake ft. Lil Durk' },
  { file: 'sicko-mode.mp3', title: 'SICKO MODE', artist: 'Travis Scott' },
  { file: 'pushin-p.mp3', title: 'pushin P', artist: 'Gunna & Future ft. Young Thug' },
]
