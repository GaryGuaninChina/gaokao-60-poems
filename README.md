# 高考必背 60 篇 · 检索与背诵

> 部编版（统编版）高中语文 60 篇必背古诗文的**单文件离线检索网页**：一个 `index.html`，双击即开，无后端、无外链、断网可用。

<p>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-9e2b25?style=flat-square"></a>
  <img alt="single file" src="https://img.shields.io/badge/build-single%20file-4a453c?style=flat-square">
  <img alt="no backend" src="https://img.shields.io/badge/backend-none-4a453c?style=flat-square">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-4a453c?style=flat-square&logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-4a453c?style=flat-square&logo=vite&logoColor=white">
</p>

**在线体验**：<https://garyguaninchina.github.io/gaokao-60-poems/> ｜ **离线版**：下载仓库根目录的 `index.html`，双击即用

---

## 这是什么

《普通高中语文课程标准》附录推荐背诵的 60 篇古诗文（也就是高考默写范围），被整理成一份**可检索、可筛选、可复制**的网页：

- 60 篇正文按教材录入，含逐句释义、典故、通假字、特殊句式、虚词用法；
- 12 个维度交叉检索：类别 / 朝代 / 意象 / 专题 / 字句 / 典故 / 颜色 / 五感 / 情绪 / 句式 / 通假 / 一词多义；
- 全部结果都能一键复制或用图片导出，适合做默写检查、作文素材、组卷备课；
- 只有 HTML + CSS + JS，构建产物是**单个自包含 HTML**，可以塞进 U 盘、发到微信、离线打开。

## 快速开始

| 场景 | 做法 |
| --- | --- |
| 只想用 | 下载根目录的 [`index.html`](./index.html)，双击，浏览器打开即可 |
| 想看纯文本 | 读 [`正文.md`](./正文.md)（全文）或 [`目录.md`](./目录.md)（篇目清单） |
| 想改代码 | 见下方「本地开发」 |

> 页面依赖 WebGL 做开场动画。极少数不支持 WebGL 的浏览器会显示降级提示，此时正文仍可直接阅读 `正文.md`。

## 功能

### 一、十二路检索

| 维度 | 说明 |
| --- | --- |
| 类别 | 文言文 20 / 诗 23 / 词 15 / 曲 2 |
| 朝代 | 先秦、汉、魏晋南北朝、唐、五代、宋、元、明、清 |
| 意象 | 171 个意象标签（月、酒、江水、雁、春雨、落木……），带出现篇数，热门意象一键直达 |
| 专题 | 32 个专题（家国情怀、咏史怀古、归隐田园、离别相思……）；支持模糊识别，"思念"会自动展开成"离别相思 / 思乡怀人 / 闺怨绮思" |
| 字句 | 全文 + 标题 + 作者 + 意象 + 专题全字段匹配；输入单字时提示该字在几篇里出现 |
| 典故 | 50 条典故（廉颇、庄生梦蝶、黍离……）；正文中的典故词带朱砂虚线，悬停弹出出处与含义 |
| 颜色 | 青红黄白黑绿蓝紫八色，两种模式：「严格含字」按字面统计出现次数（可设 ≥1/2/3/5），「意象联想」按意象标签命中 |
| 五感 | 目 / 耳 / 鼻 / 舌 / 身五枚罗盘节点，点击筛出对应感官篇目，详情页高亮相关词句 |
| 情绪 | 「沉郁 ↔ 豪迈」滑动条，60 篇各标情绪值，拖动即按就近原则过滤 |
| 特殊句式 | 判断句、被动句、宾语前置、状语后置、定语后置、省略句、固定句式，每条附例句与出处 |
| 通假字 | 33 条通假（如"冯"同"凭"、"说"同"悦"），检索后给出释义卡 |
| 一词多义 | 17 个虚词（而、之、其、以……）的用法卡，每卡列出对应书证 |

所有条件**可任意叠加**。页面默认只留一条快捷全文检索，其余收在「展开检索面板」里，按钮上的朱砂徽标显示当前生效的维度数。

### 二、阅读与详情页

- 篇目地图：60 张卡片，编号 / 标题 / 作者 / 朝代 / 体裁，鼠标悬停 3D 微倾放大预览；
- 详情页：逐段编号正文、「复制全文」与「逐段复制」（桌面端悬停段落即现按钮）、本篇典故清单、同意象与相关篇目推荐；
- 点击意象 / 专题标签可反向跳回筛选结果。

### 三、字词购物车

双击正文中的字、词、句、段释义即可收藏进「字词购物车」，可单条清除、整页清空，或**导出为图片**——出默写卷、错题本时直接拿去用。

### 四、个性化与观感

- 「夜读模式 / 纸墨模式」双主题，跟随系统偏好，用 `localStorage` 记住；
- 首次访问会问「想让我称呼你什么？」，之后首页标题变成「你好，XX」，可随时更换或恢复默认；
- 开场：印章 + 粒子 + Web Audio 实时合成的弦乐渐强（**无音频文件**，见 `site/src/audio.js`）；
- 响应式：卡片网格降列、工具栏堆叠、移动端 `viewport-fit=cover`，无横向溢出。

## 设计说明

全站刻意避开常见的"AI 生成感"：不用蓝紫渐变与玻璃拟态，单强调色（朱砂 `#9e2b25`，深色模式 `#d24b3f`）且面积不超过 10%；正文用宋体系衬线字族（Noto Serif SC → Songti SC → SimSun）而不是 Inter / 系统默认；以 1px 细线与纸面明度阶梯分层，不堆胶囊徽章；纸纹是静态 SVG 噪点，动效无 bounce / elastic 缓动；没有死按钮，每个可点击元素都有真实行为。

## 本地开发

```bash
cd site
pnpm install     # .npmrc 已指向 npmmirror
pnpm dev         # 本地开发服务器
pnpm build       # 构建单文件，并自动复制到仓库根目录 index.html
```

要求 Node.js 18+、pnpm。

### 目录结构

```
.
├─ index.html            # ★ 构建成品（单文件，GitHub Pages 入口，勿手改）
├─ 正文.md               # 60 篇全文（纯文本，便于校对与二次利用）
├─ 目录.md               # 篇目清单
├─ 录入说明.md           # 教材用字与节选范围的核对记录
├─ site/                 # 源码
│  ├─ index.html         # Vite 入口
│  ├─ src/
│  │  ├─ data.js         # 60 篇结构化数据：类别/朝代/意象/专题/分段正文
│  │  ├─ gloss.js        # 逐句释义
│  │  ├─ sentmap1/2.js   # 句子 → 释义映射
│  │  ├─ App.jsx         # 首页地图 / 详情 / 检索 / 购物车 / 主题
│  │  ├─ audio.js        # 开场弦乐的 Web Audio 合成
│  │  ├─ styles.css      # 纸墨设计系统的深浅色变量
│  │  └─ reactbits/      # 动效组件源码（见下方第三方声明）
│  ├─ vite.config.js     # base './' + vite-plugin-singlefile
│  └─ scripts-postbuild.mjs
└─ docs/开发记录.md      # 各版本功能变更与设计取舍
```

## 技术栈

React 18 + Vite 5，用 `vite-plugin-singlefile` 把全部 JS / CSS / SVG 内联成一个 HTML；动效基于 GSAP 3 与 WebGL（ogl）；动画组件取自 reactbits.dev。

## 内容与版权

- **代码**以 MIT 协议开源，见 [`LICENSE`](./LICENSE)。
- **篇目原文**属统编版高中语文教材内容，著作权归原权利人（人民教育出版社等）。本仓库录入原文仅用于学习、背诵与教学辅助；**页面代码与诗歌原文的版权状态不同，请勿将原文用于商业出版**。
- 若权利人认为本仓库的原文收录不妥，请开 Issue，会尽快移除相应内容。

## 第三方声明

| 依赖 | 协议 |
| --- | --- |
| React / React DOM | MIT |
| GSAP 3、@gsap/react（含 ScrollTrigger、SplitText、Observer） | GreenSock 标准授权（可免费用于本类网站，详见 gsap.com/standard-license）。**注意：GSAP 不是 MIT**，若你要商用，请自行确认授权范围。 |
| ogl | MIT |
| reactbits.dev 组件 | 来自 [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits)，按其 MIT 条款使用；本项目仅对其做了样式覆写与集成 |

## 许可

[MIT](./LICENSE) © 管子AI 实验室
