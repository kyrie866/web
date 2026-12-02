import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages 的项目站点地址是 https://<用户名>.github.io/<仓库名>/
// 所以构建时需要把 base 设为 /<仓库名>/。本地开发时保持 /。
// 以后如果绑定了自定义域名（如 wuhucup.com），把 BASE_PATH 改成 '/' 即可。
const BASE_PATH = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base: BASE_PATH,
  plugins: [react(), tailwindcss()],
  build: {
    // 兼容旧版 iPhone（iOS 14+ 的 Safari / 微信内置浏览器）
    target: ['es2020', 'safari14', 'chrome87', 'firefox78'],
    cssTarget: ['safari14', 'chrome87'],
  },
})
