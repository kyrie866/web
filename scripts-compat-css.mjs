// 构建后处理：把 CSS 里的 @layer（iOS 15.4 以下不支持）和 oklch 颜色转成旧浏览器能识别的写法
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import cascadeLayers from '@csstools/postcss-cascade-layers'
import oklab from '@csstools/postcss-oklab-function'

// Printed invitations use this path. Serve the league with the registration dialog open.
fs.copyFileSync('dist/index.html', 'dist/allstar.html')

const dir = 'dist/assets'
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
  const file = path.join(dir, f)
  const css = fs.readFileSync(file, 'utf8')
  const out = await postcss([cascadeLayers(), oklab({ preserve: true })]).process(css, { from: file })
  fs.writeFileSync(file, out.css)
  console.log('compat css:', f, (css.length / 1024).toFixed(0) + 'KB →', (out.css.length / 1024).toFixed(0) + 'KB')
}
