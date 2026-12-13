// 构建后把单文件成品复制到仓库根目录，作为 GitHub Pages 入口
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const site = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(site, '..')

const dist = path.join(site, 'dist', 'index.html')
const targets = [path.join(root, 'index.html')]

for (const t of targets) {
  fs.copyFileSync(dist, t)
  console.log('copied ->', t)
}
