// 试玩版（lab-n3vh5i.html）单独构建：把卡牌用到的 lib/cloud 换成本机假数据（src/lab/mockCloud.ts），产物放进 dist/
import { defineConfig, mergeConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import base from './vite.config.ts'

const mock = fileURLToPath(new URL('./src/lab/mockCloud.ts', import.meta.url))
const accountStub = fileURLToPath(new URL('./src/lab/accountStub.tsx', import.meta.url))

export default mergeConfig(
  base,
  defineConfig({
    resolve: {
      alias: [
        { find: /^\.\.\/\.\.\/lib\/cloud$/, replacement: mock },
        { find: /^\.\/lib\/cloud$/, replacement: mock },
        { find: /^\.\/cloud$/, replacement: mock },
        { find: /^\.\.\/Account$/, replacement: accountStub },
      ],
    },
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      rollupOptions: { input: { lab: fileURLToPath(new URL('./lab-n3vh5i.html', import.meta.url)) } },
    },
  }),
)
