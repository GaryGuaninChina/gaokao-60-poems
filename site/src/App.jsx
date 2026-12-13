import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import React from 'react'
import Aurora from './reactbits/Aurora/Aurora'
import BlurText from './reactbits/BlurText/BlurText'
import SplitText from './reactbits/SplitText/SplitText'
import ShinyText from './reactbits/ShinyText/ShinyText'
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard'
import TiltedCard from './reactbits/TiltedCard/TiltedCard'
import CountUp from './reactbits/CountUp/CountUp'
import ClickSpark from './reactbits/ClickSpark/ClickSpark'
import AnimatedContent from './reactbits/AnimatedContent/AnimatedContent'
import GradientText from './reactbits/GradientText/GradientText'
import Magnet from './reactbits/Magnet/Magnet'
import SplashCursor from './reactbits/SplashCursor/SplashCursor'
import Galaxy from './reactbits/Galaxy/Galaxy'
import GlassSurface from './reactbits/GlassSurface/GlassSurface'
import {
  PIECES, CATEGORIES, DYNASTIES, THEMES, THEME_ALIASES,
  IMAGERY_INDEX, HOT_IMAGERY, HOT_CHARS, matchThemes,
  COLORS, colorCountOf, pieceMatchesColorImagery,
  SENSES, PIECE_META, emotionLabel, ALLUSIONS, pieceAllusions,
  TONGJIA, SENTENCE_PATTERNS, POLYSEMY, POLYSEMY_CHARS, pieceHasPattern
} from './data'
import { ensureAudio, playIntroSwell } from './audio'
import { lookupGloss, lookupWordGloss, lookupSent, splitSentences, GLOSSES_PIECE } from './gloss'

/* 全量篇目（附五感/情绪元数据） */
const ENRICHED = PIECES.map(p => ({
  ...p,
  senses: (PIECE_META[p.id] && PIECE_META[p.id].senses) || [],
  emotion: PIECE_META[p.id] ? PIECE_META[p.id].emotion : 0
}))

async function copyText (t) {
  try {
    await navigator.clipboard.writeText(t)
    return true
  } catch (e) {
    try {
      const ta = document.createElement('textarea')
      ta.value = t
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'
      document.body.appendChild(ta)
      ta.focus(); ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch (e2) { return false }
  }
}

function useOutsideClose (open, ref, onClose) {
  useEffect(() => {
    if (!open) return
    const h = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', h)
    document.addEventListener('touchstart', h)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h) }
  }, [open, ref, onClose])
}

const TYPE_LABEL = { wenyan: '文言文', shi: '诗', ci: '词', qu: '曲' }

/* 卡片底图：纸色 SVG data-uri（跟随深浅色） */
const paperImg = theme => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200'><rect width='300' height='200' fill='${theme === 'light' ? '#f0ebdf' : '#211d15'}'/><rect width='300' height='200' fill='${theme === 'light' ? '#9e2b25' : '#d24b3f'}' opacity='0.035'/></svg>`
)

/* 购物车图标（Python 生成的 SVG，以 data-uri 使用） */
const CART_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='48' height='48'><path d='M4 8 L12 8 L17 30 L40 30 L44 14 L15 14' stroke='#4a453c' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round' fill='none'/><path d='M20 14 L23 30' stroke='#8a8375' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' fill='none'/><path d='M28 17.5 Q34 16.5 38 17.5' stroke='#D97757' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round' fill='none'/><circle cx='21' cy='40' r='4.2' stroke='#4a453c' stroke-width='2.6' fill='none'/><circle cx='37' cy='40' r='4.2' stroke='#4a453c' stroke-width='2.6' fill='none'/><circle cx='21' cy='40' r='1.1' stroke='#4a453c' stroke-width='1.6' fill='#4a453c'/><circle cx='37' cy='40' r='1.1' stroke='#4a453c' stroke-width='1.6' fill='#4a453c'/><path d='M30 22 Q26.6 25.4 26.6 27.8 A3.4 3.4 0 0 0 33.4 27.8 Q33.4 25.4 30 22 Z' fill='#D97757' stroke='none'/></svg>"
)

/* file:// 下 localStorage 可能抛 SecurityError（不透明源），必须安全包装 */
const safeGet = k => { try { return window.localStorage.getItem(k) } catch (e) { return null } }
const safeSet = (k, v) => { try { window.localStorage.setItem(k, v) } catch (e) { /* ignore */ } }

/* WebGL 可用性探测：不支持时优雅跳过 Aurora 背景，绝不影响正文 */
const webglOK = (() => {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch (e) { return false }
})()

/* 错误兜底：任何渲染异常都退回纯静态内容，保证不黑屏 */
class SafeBoundary extends React.Component {
  constructor (props) { super(props); this.state = { err: null } }
  static getDerivedStateFromError (e) { return { err: e } }
  render () {
    if (this.state.err) {
      return (
        <div style={{ maxWidth: 720, margin: '18vh auto', padding: '0 1.5rem', fontFamily: 'inherit' }}>
          <h2 style={{ color: 'var(--accent-ink, #9e2b25)' }}>检索组件未能启动</h2>
          <p style={{ color: 'var(--ink-2, #4a453c)' }}>
            页面动效组件在你的浏览器中不可用。正文文件仍可直接阅读：
            同目录下的「正文.md」包含全部 60 篇原文。
          </p>
        </div>
      )
    }
    return this.props.children
  }
}

/* ================= 字词气泡（悬停查义） ================= */

function GlossTip ({ text, onAdd }) {
  const g = lookupGloss(text)
  if (!g) return null
  return (
    <span className="gloss-wrap">
      {text}
      <span className="gloss-tip" role="tooltip">
        <b>「{text}」</b>
        <span>{g}</span>
        <button
          className="gloss-add"
          onDoubleClick={e => { e.stopPropagation(); onAdd({ kind: '字词', src: text, mean: g }) }}
          title="双击加入字词购物车"
        >双击收藏</button>
      </span>
    </span>
  )
}

/* ================= 字词购物车 ================= */

function CartPanel ({ items, onRemove, onClear, onExport, minimized, setMinimized, theme }) {
  if (minimized) {
    return (
      <button className="cart-mini" onClick={() => setMinimized(false)} aria-label="展开字词购物车">
        <img src={CART_ICON} alt="" width="22" height="22" />
        {items.length > 0 && <i>{items.length}</i>}
      </button>
    )
  }
  // 按篇目分组
  const groups = {}
  for (const it of items) {
    (groups[it.pieceNum + '. ' + it.pieceTitle] = groups[it.pieceNum + '. ' + it.pieceTitle] || []).push(it)
  }
  return (
    <div className={'cart-panel' + (theme === 'dark' ? ' dark' : '')}>
      <div className="cart-head">
        <img src={CART_ICON} alt="" width="20" height="20" />
        <b>字词购物车</b>
        <span className="cart-count">{items.length} 条</span>
        <div className="topbar-spacer" />
        <button className="cart-btn" onClick={() => setMinimized(true)} aria-label="最小化">—</button>
        <button className="cart-btn" onClick={onClear} aria-label="清空" disabled={!items.length}>清空</button>
        <button className="cart-btn primary" onClick={onExport} disabled={!items.length}>导出图片</button>
      </div>
      <div className="cart-body">
        {items.length === 0 && <div className="cart-empty">双击正文中的字、词、句、段的释义，即可收藏到这里</div>}
        {Object.entries(groups).map(([title, arr]) => (
          <div key={title} className="cart-group">
            <div className="cart-group-title">{title}</div>
            {arr.map(it => (
              <div key={it.id} className="cart-item">
                <div className="cart-item-src">
                  <b>{it.src}</b>
                  <span className="cart-kind">{it.kind}</span>
                </div>
                <div className="cart-item-mean">{it.mean}</div>
                <button className="cart-item-del" onClick={() => onRemove(it.id)} aria-label="移除">✕</button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ================= 导出图片（Canvas 绘制，按篇目整理） ================= */

async function exportCartImage (items, theme) {
  const W = 1000
  const LINE = 34
  const PAD = 56
  // 计算高度
  const groups = []
  let idx = 0
  while (idx < items.length) {
    const g = { title: items[idx].pieceNum + '. ' + items[idx].pieceTitle, items: [] }
    while (idx < items.length && items[idx].pieceNum + '. ' + items[idx].pieceTitle === g.title) {
      g.items.push(items[idx]); idx++
    }
    groups.push(g)
  }
  let H = 170 // 头部
  for (const g of groups) {
    H += 58 // 篇名
    for (const it of g.items) {
      const lines = Math.ceil(it.mean.length / 26)
      H += 40 + lines * LINE + 14
    }
  }
  H += 80

  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const ctx = cv.getContext('2d')
  // 背景 #FAF9F5
  ctx.fillStyle = '#FAF9F5'
  ctx.fillRect(0, 0, W, H)

  const SERIF = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, "SimSun", serif'
  const BLACK = '#000000'
  const ACCENT = '#D97757'

  // 头部
  ctx.fillStyle = ACCENT
  ctx.font = `bold 34px ${SERIF}`
  ctx.fillText('字词购物车 · 摘抄笺', PAD, 78)
  ctx.fillStyle = BLACK
  ctx.font = `16px ${SERIF}`
  ctx.fillText(new Date().toLocaleDateString('zh-CN') + ' · 共 ' + items.length + ' 条', PAD, 112)
  ctx.strokeStyle = ACCENT
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(PAD, 130); ctx.lineTo(W - PAD, 130); ctx.stroke()

  let y = 175
  for (const g of groups) {
    ctx.fillStyle = BLACK
    ctx.font = `bold 24px ${SERIF}`
    ctx.fillText(g.title, PAD, y)
    ctx.strokeStyle = ACCENT
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(PAD, y + 12); ctx.lineTo(PAD + 46, y + 12); ctx.stroke()
    y += 58
    for (const it of g.items) {
      // 原文（黑色加粗）
      ctx.fillStyle = BLACK
      ctx.font = `bold 20px ${SERIF}`
      const srcShow = it.src.length > 22 ? it.src.slice(0, 22) + '…' : it.src
      ctx.fillText('「' + srcShow + '」', PAD, y)
      // 类型章（橙）
      ctx.fillStyle = ACCENT
      ctx.font = `14px ${SERIF}`
      ctx.fillText(it.kind, W - PAD - ctx.measureText(it.kind).width, y)
      y += 38
      // 译文（黑色常规，超宽折行）
      ctx.fillStyle = BLACK
      ctx.font = `18px ${SERIF}`
      let rest = it.mean
      while (rest.length > 0) {
        // 逐字断行（中文）
        let n = 0, w = 0
        while (n < rest.length && w < W - PAD * 2 - 24) { w += ctx.measureText(rest[n]).width; n++ }
        ctx.fillText(rest.slice(0, n), PAD + 24, y)
        rest = rest.slice(n)
        y += LINE
      }
      y += 14
    }
  }
  // 页脚
  ctx.fillStyle = ACCENT
  ctx.font = `14px ${SERIF}`
  ctx.fillText('管子AI 实验室 · 高考必背60篇', PAD, H - 34)

  // 下载
  const url = cv.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = '字词购物车.png'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/* ================= 开场动画 ================= */

function Intro ({ onDone, theme }) {
  const [hide, setHide] = useState(false)
  const [audioOn, setAudioOn] = useState(false)
  const startRef = useRef(Date.now())
  const audioStartedRef = useRef(false)
  useEffect(() => {
    const t = setTimeout(() => setHide(true), 3400)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!hide) return
    const t = setTimeout(onDone, 750)
    return () => clearTimeout(t)
  }, [hide, onDone])
  // 浏览器要求用户手势后才能出声：首次点击/按键启动弦乐，再次点击跳过
  const handleActivate = () => {
    if (!audioStartedRef.current) {
      audioStartedRef.current = true
      setAudioOn(true)
      ensureAudio()
      const elapsed = Math.min(3.6, (Date.now() - startRef.current) / 1000)
      playIntroSwell(elapsed)
      return
    }
    setHide(true)
  }
  useEffect(() => {
    const key = e => {
      if (!audioStartedRef.current) handleActivate()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <div className={'intro' + (hide ? ' hide' : '')} onClick={handleActivate}>
      {webglOK && (
        <div className="intro-particles">
          <Galaxy
            density={1.4}
            starSpeed={0.6}
            speed={1.1}
            hueShift={theme === 'light' ? 35 : 20}
            saturation={theme === 'light' ? 0.35 : 0.85}
            glowIntensity={0.55}
            twinkleIntensity={0.6}
            rotationSpeed={0.14}
            mouseRepulsion
            repulsionStrength={3}
            mouseInteraction
          />
        </div>
      )}
      <div className="intro-inner">
        <div className="intro-seal">管子</div>
        <BlurText
          text="管子AI 实验室"
          className="intro-title"
          delay={120}
          animateBy="characters"
        />
        <div className="intro-sub">高考必背 · 六十篇</div>
        <div className={'intro-audio-hint' + (audioOn ? ' on' : '')}>
          {audioOn ? '♪ 弦乐已响起 · 再次点击跳过' : '点击任意处 · 弦乐响起（再次点击跳过）'}
        </div>
      </div>
    </div>
  )
}

/* ================= 搜索建议输入框 ================= */

function SuggestInput ({ label, placeholder, value, onChange, sugs, pick, inputMode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOutsideClose(open, ref, () => setOpen(false))
  return (
    <div className="suggest" ref={ref}>
      <input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={e => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'Enter' && sugs.length === 1) { pick(sugs[0].value); setOpen(false) }
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {value && (
        <button className="sug-caret" aria-label={'清空' + label} onClick={() => { onChange(''); setOpen(false) }}>✕</button>
      )}
      {open && (
        <div className="sug-panel" role="listbox">
          {sugs.length === 0 && inputMode !== 'none' && (
            <div className="sug-empty">{inputMode === 'theme' ? '试试：送别 · 怀古 · 乡愁 · 求贤' : inputMode === 'imagery' ? '试试：月 · 酒 · 雁 · 落木' : inputMode === 'allusion' ? '试试：廉颇 · 庄生梦蝶 · 黍离' : '试试：月 · 愁 · 杜甫 · 亡国之痛'}</div>
          )}
          {sugs.map(s => (
            <button key={s.key} className="sug-item" onClick={() => { pick(s.value); setOpen(false) }}>
              <span className="sug-kind">{s.kind}</span>
              <span>{s.label}</span>
              {s.count != null && <span className="sug-count">{s.count} 篇</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ================= 感官词 / 典故 的高亮切分 ================= */

function findMarks (text, terms, type, payload) {
  const out = []
  for (const t of terms) {
    let idx = 0
    while (t && (idx = text.indexOf(t, idx)) !== -1) {
      out.push({ start: idx, end: idx + t.length, type, payload, len: t.length })
      idx += t.length
    }
  }
  return out
}

/* 正文渲染：悬停查义 + 双击加购物车 + 句级译文提示 */
function renderRich (para, senseTerms, theme, onAllusion, onAdd, onGloss, piece, paraIdx) {
  const text = para
  const aMarks = findMarks(text, ALLUSIONS.flatMap(a => a.terms), 'allusion', null)
  const sMarks = senseTerms ? findMarks(text, senseTerms, 'sense', null) : []
  // 词级语境释义标记：句子中命中的多字词条
  const wMarks = []
  if (piece) {
    const table = (piece && GLOSSES_PIECE[piece.id]) || {}
    for (const seg of splitSentences(text)) {
      for (const w of Object.keys(table)) {
        if (w.length > 1) {
          let idx = 0
          while ((idx = seg.indexOf(w, idx)) !== -1) {
            const abs = text.indexOf(seg) + idx
            wMarks.push({ start: abs, end: abs + w.length, len: w.length, type: 'word', payload: [w, table[w]] })
            idx += w.length
          }
        }
      }
    }
  }
  const all = [...aMarks, ...sMarks, ...wMarks].sort((a, b) => a.start - b.start || b.len - a.len)
  const kept = []
  let lastEnd = -1
  for (const m of all) {
    if (m.start >= lastEnd) { kept.push(m); lastEnd = m.end }
  }
  if (kept.length === 0) {
  // 无典故/感官标记：仍逐字做释义包裹 + 整段译文
  const chars = text.split('')
  return (
    <>
      {chars.map((ch, i) => <GlossWrap key={i} ch={ch} onAdd={onAdd} onGloss={onGloss} piece={piece} />)}
      <ParaGloss text={text} onAdd={onAdd} onGloss={onGloss} piece={piece} />
    </>
  )
}
  const nodes = []
  let pos = 0
  kept.forEach((m, i) => {
    if (m.start > pos) {
      const seg = text.slice(pos, m.start)
      nodes.push(
        <span key={'t' + i}>
          {seg.split('').map((ch, k) => (<GlossWrap key={k} ch={ch} onAdd={onAdd} onGloss={onGloss} piece={piece} />))}
        </span>
      )
    }
    if (m.type === 'allusion') {
      const term = text.slice(m.start, m.end)
      nodes.push(
        <span
          key={'a' + i}
          className="allusion-term"
          role="button"
          tabIndex={0}
          title={term}
          onClick={e => { e.stopPropagation(); onAllusion(term, e.currentTarget.getBoundingClientRect()) }}
          onKeyDown={e => { if (e.key === 'Enter') { onAllusion(term, e.currentTarget.getBoundingClientRect()) } }}
        >{term}</span>
      )
    } else if (m.type === 'word') {
      // 词级语境释义：整词作为一个可点击单元
      const [w, mean] = m.payload
      nodes.push(
        <span
          key={'w' + i}
          className="char-gloss"
          tabIndex={0}
          onClick={e => { e.stopPropagation(); onGloss({ kind: '字词', src: w, mean }, e.currentTarget.getBoundingClientRect()) }}
        >
          {text.slice(m.start, m.end)}
        </span>
      )
    } else {
      const pair = theme === 'light'
        ? ['#8a8375', '#9e2b25', '#4a453c']
        : ['#7d7565', '#e0604f', '#b5ac9a']
      nodes.push(
        <GradientText key={'s' + i} className="sense-mark" colors={pair} animationSpeed={4}>
          {text.slice(m.start, m.end)}
        </GradientText>
      )
    }
    pos = m.end
  })
  if (pos < text.length) {
    const seg = text.slice(pos)
    nodes.push(
      <span key="tail">
        {seg.split('').map((ch, k) => (<GlossWrap key={k} ch={ch} onAdd={onAdd} onGloss={onGloss} piece={piece} />))}
      </span>
    )
  }
  nodes.push(<ParaGloss key="pg" text={text} onAdd={onAdd} onGloss={onGloss} piece={piece} />)
  return nodes
}

/* 单字释义包裹：点击弹出独立浮层 */
function GlossWrap ({ ch, onAdd, onGloss, piece }) {
  // 单字专用释义（篇内单字条目优先，通用单字兜底）
  const g = lookupGloss(piece, ch, '')
  if (!g) return <span>{ch}</span>
  return (
    <span
      className="char-gloss"
      tabIndex={0}
      onClick={e => { e.stopPropagation(); onGloss({ kind: '字词', src: ch, mean: g }, e.currentTarget.getBoundingClientRect()) }}
    >
      {ch}
    </span>
  )
}

/* 段落句级译文：点击句子弹出独立浮层 */
function ParaGloss ({ text, onAdd, onGloss, piece }) {
  const sents = splitSentences(text)
  return (
    <span className="para-gloss">
      {sents.map((s, i) => {
        const tr = lookupSent(piece, s)
        return (
          <span
            key={i}
            className="sent-gloss"
            tabIndex={0}
            onClick={e => { e.stopPropagation(); if (tr) onGloss({ kind: '句', src: s.trim(), mean: tr }, e.currentTarget.getBoundingClientRect()) }}
          >
            {s}
          </span>
        )
      })}
    </span>
  )
}

/* ================= 释义浮层（点击触发，固定定位，点外部关闭） ================= */

function GlossFloat ({ data, theme, onClose, onAdd }) {
  const ref = useRef(null)
  useOutsideClose(true, ref, onClose)
  const W = Math.min(440, window.innerWidth - 24)
  const left = Math.max(12, Math.min(data.rect.left + data.rect.width / 2 - W / 2, window.innerWidth - W - 12))
  const above = data.rect.top > 200
  const style = { left, width: W }
  if (above) style.bottom = window.innerHeight - data.rect.top + 10
  else style.top = data.rect.bottom + 10
  return (
    <div ref={ref} className="gloss-float" style={style}>
      <div className={'gloss-float-card' + (theme === 'dark' ? ' dark' : '')}>
        <button className="glass-close" onClick={onClose} aria-label="关闭">✕</button>
        <div className="gloss-float-head">
          <span className="gloss-float-kind">{data.kind}</span>
          <b>「{data.src}」</b>
        </div>
        <div className="gloss-float-mean">{data.mean}</div>
        <button
          className="cart-btn primary gloss-float-add"
          onClick={() => { onAdd({ kind: data.kind, src: data.src, mean: data.mean }); onClose() }}
        >加入字词购物车</button>
      </div>
    </div>
  )
}

/* ================= 典故弹卡（毛玻璃） ================= */

function AllusionPopup ({ term, rect, theme, onClose }) {
  const ref = useRef(null)
  useOutsideClose(true, ref, onClose)
  const data = ALLUSIONS.find(a => a.terms.includes(term))
  if (!data) return null
  const W = 300
  const left = Math.max(12, Math.min(rect.left + rect.width / 2 - W / 2, window.innerWidth - W - 12))
  const above = rect.top > 240
  const style = { left, width: W }
  if (above) style.bottom = window.innerHeight - rect.top + 12
  else style.top = rect.bottom + 12
  return (
    <div ref={ref} className={'glass-pop' + (above ? ' above' : '')} style={style}>
      <AnimatedContent distance={12} duration={0.35} threshold={0}>
        <div className={'glass-card' + (theme === 'dark' ? ' dark' : '')}>
          <button className="glass-close" onClick={onClose} aria-label="关闭典故卡片">✕</button>
          <div className="glass-term">「{data.terms[0]}」</div>
          <div className="glass-row"><span className="glass-label">出处</span><span>{data.source}</span></div>
          <div className="glass-row"><span className="glass-label">含义</span><span>{data.meaning}</span></div>
        </div>
      </AnimatedContent>
    </div>
  )
}

/* ================= 称呼询问（初次使用） ================= */

function NamePrompt ({ initial, onSubmit, onSkip, theme }) {
  const [value, setValue] = useState(initial || '')
  const ref = useRef(null)
  const inputRef = useRef(null)
  useEffect(() => { inputRef.current && inputRef.current.focus() }, [])
  useOutsideClose(true, ref, onSkip)
  const submit = () => {
    const v = value.trim().slice(0, 12)
    if (!v) return
    onSubmit(v)
  }
  return (
    <div className="name-layer">
      <AnimatedContent distance={16} duration={0.5} threshold={0}>
        <div ref={ref} className={'name-card' + (theme === 'dark' ? ' dark' : '')}>
          <div className="name-q">想让我称呼你什么？</div>
          <input
            ref={inputRef}
            className="name-input"
            value={value}
            maxLength={12}
            placeholder="写下你的称呼（最多12字）"
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') submit() }}
            aria-label="你的称呼"
          />
          <div className="name-actions">
            <button className="act-btn" onClick={submit} disabled={!value.trim()}>就这样称呼我</button>
            <button className="name-skip" onClick={onSkip}>先不用，直接看看</button>
            {initial && <button className="name-skip" onClick={() => { setValue(''); onSubmit('') }}>恢复默认标题</button>}
          </div>
        </div>
      </AnimatedContent>
    </div>
  )
}

/* ================= 五感罗盘 ================= */

function Compass ({ active, onPick, counts }) {
  const R = 78
  return (
    <div className="compass">
      <svg viewBox="0 0 200 200" className="compass-web" aria-hidden="true">
        <polygon points={SENSES.map((s, i) => {
          const a = (-90 + i * 72) * Math.PI / 180
          return `${100 + R * Math.cos(a)},${100 + R * Math.sin(a)}`
        }).join(' ')} fill="none" stroke="var(--line)" strokeWidth="1" />
        {SENSES.map((s, i) => {
          const a = (-90 + i * 72) * Math.PI / 180
          return <line key={i} x1="100" y1="100" x2={100 + R * Math.cos(a)} y2={100 + R * Math.sin(a)} stroke="var(--line)" strokeWidth="1" />
        })}
      </svg>
      {SENSES.map((s, i) => {
        const a = (-90 + i * 72) * Math.PI / 180
        const x = 100 + (R + 14) * Math.cos(a)
        const y = 100 + (R + 14) * Math.sin(a)
        const on = active === s.key
        return (
          <div key={s.key} className="compass-node" style={{ left: (x / 2) + '%', top: (y / 2) + '%' }}>
            <Magnet padding={16} magnetStrength={4}>
              <button
                className={'compass-btn' + (on ? ' on' : '')}
                onClick={() => onPick(on ? null : s.key)}
                aria-pressed={on}
                aria-label={s.label + '，' + (counts[s.key] || 0) + ' 篇'}
              >
                <span className="compass-organ">{s.organ}</span>
                <span className="compass-label">{s.label}</span>
                <span className="compass-count">{counts[s.key] || 0} 篇</span>
              </button>
            </Magnet>
          </div>
        )
      })}
      <div className="compass-center">五感<br />罗盘</div>
    </div>
  )
}

/* ================= 主应用 ================= */

export default function App () {
  const [theme, setTheme] = useState(() => {
    const saved = safeGet('gk60-theme')
    if (saved) return saved
    try {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    } catch (e) { return 'dark' }
  })
  const [introDone, setIntroDone] = useState(false)

  const [view, setView] = useState('home')
  const [detailId, setDetailId] = useState(null)
  const [copyMode, setCopyMode] = useState(false)
  const [toast, setToast] = useState('')
  const [popup, setPopup] = useState(null) // 典故弹卡
  const [glossFloat, setGlossFloat] = useState(null) // 释义浮层 {kind,src,mean,rect}

  const [cat, setCat] = useState('all')
  const [dyn, setDyn] = useState('')
  const [img, setImg] = useState('')
  const [themeQuery, setThemeQuery] = useState('')
  const [q, setQ] = useState('')
  const [colorKey, setColorKey] = useState(null)
  const [colorMode, setColorMode] = useState('char') // char 机械含字 | imagery 意象联想
  const [colorMin, setColorMin] = useState(1)
  const [sense, setSense] = useState(null)
  const [emotion, setEmotion] = useState(null) // -100..100 或 null
  const [allusionQ, setAllusionQ] = useState('')
  const [specialMode, setSpecialMode] = useState(null) // 'pattern' | 'tongjia' | 'poly'
  const [patternKey, setPatternKey] = useState(null)
  const [tongjiaId, setTongjiaId] = useState(null)
  const [tongjiaQ, setTongjiaQ] = useState('')
  const [polyChar, setPolyChar] = useState(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [inkRipple, setInkRipple] = useState(null)
  const [cart, setCart] = useState([]) // 字词购物车
  const [cartMin, setCartMin] = useState(false)
  const [userName, setUserName] = useState(() => { const s = safeGet('gk60-name'); return s == null ? '' : s })
  const [nameAsk, setNameAsk] = useState(() => safeGet('gk60-name') == null)
  const [scrolled, setScrolled] = useState(false)
  const [glassReady, setGlassReady] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // 变形动画结束后再挂载玻璃层，避免宽度过渡期间逐帧重算位移贴图造成卡顿
  useEffect(() => {
    if (!scrolled) { setGlassReady(false); return }
    const t = setTimeout(() => setGlassReady(true), 500)
    return () => clearTimeout(t)
  }, [scrolled])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    safeSet('gk60-theme', theme)
  }, [theme])

  const showToast = useCallback(msg => {
    setToast(msg)
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => setToast(''), 1600)
  }, [])

  const doCopy = useCallback(async (t, msg) => {
    const ok = await copyText(t)
    showToast(ok ? msg || '已复制' : '复制失败，请手动选择文本')
  }, [showToast])

  /* ---- 字词购物车 ---- */
  const addToCart = useCallback(kindPiece => item => {
    setCart(c => {
      if (c.some(x => x.src === item.src && x.mean === item.mean)) return c
      return [...c, { id: Date.now() + Math.random(), pieceNum: kindPiece.num, pieceTitle: kindPiece.title, ...item }]
    })
    showToast('已加入字词购物车')
  }, [showToast])

  /* ---- 颜色匹配 ---- */
  const colorObj = COLORS.find(c => c.key === colorKey)

  /* 水墨涟漪颜色：跟随所选色相，低饱和墨感（HSL：同色相、饱和度约18%、明度按深浅主题） */
  const splashColor = useMemo(() => {
    if (!colorObj) return theme === 'light' ? '#9e8f7e' : '#8a8375'
    const r = parseInt(colorObj.hex.slice(1, 3), 16) / 255
    const g = parseInt(colorObj.hex.slice(3, 5), 16) / 255
    const b = parseInt(colorObj.hex.slice(5, 7), 16) / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    let h = 0
    const l = (max + min) / 2
    const d = max - min
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6)
      else if (max === g) h = 60 * ((b - r) / d + 2)
      else h = 60 * ((r - g) / d + 4)
    }
    if (h < 0) h += 360
    const L = theme === 'light' ? 0.32 : 0.62
    const S = Math.min(0.18, s * 0.45)
    const a = (n) => {
      const k = (n + h / 30) % 12
      return L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    }
    const toHex = v => Math.round(v * 255).toString(16).padStart(2, '0')
    return '#' + toHex(a(0)) + toHex(a(8)) + toHex(a(4))
  }, [colorObj, theme])

  /* 选色：切底纹（低饱和）+ 墨滴涟漪 + SplashCursor 墨水涟漪（仅选中颜色时启用） */
  const pickColor = useCallback((e, c, isOn) => {
    if (isOn) { setColorKey(null); return }
    setColorKey(c.key)
    const rect = e.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const d = 2 * Math.max(
      Math.hypot(x, y),
      Math.hypot(window.innerWidth - x, y),
      Math.hypot(x, window.innerHeight - y),
      Math.hypot(window.innerWidth - x, window.innerHeight - y)
    )
    const tint = theme === 'light' ? c.tintLight : c.tintDark
    setInkRipple({ x, y, size: d, color: tint, id: Date.now() })
  }, [theme])

  /* ---- 典故命中 ---- */
  const allusionTerm = useMemo(() => {
    if (!allusionQ.trim()) return null
    const hit = ALLUSIONS.find(a => a.terms.some(t => t.includes(allusionQ) || allusionQ.includes(t)))
    return hit ? hit.terms.reduce((best, t) => (t.length > best.length ? t : best), hit.terms[0]) : allusionQ.trim()
  }, [allusionQ])

  /* ---- 特别检索当前对象 ---- */
  const pattern = useMemo(() => SENTENCE_PATTERNS.find(p => p.key === patternKey), [patternKey])
  const tongjia = useMemo(() => TONGJIA.find(t => t.id === tongjiaId), [tongjiaId])

  /* ---- 检索匹配 ---- */
  const themeHits = useMemo(() => matchThemes(themeQuery), [themeQuery])

  const matches = useMemo(() => {
    return ENRICHED.filter(p => {
      if (cat !== 'all' && p.type !== cat) return false
      if (dyn && p.dyn !== dyn) return false
      if (img && !p.imagery.some(t => t.includes(img) || img.includes(t))) return false
      if (themeQuery) {
        if (themeHits.length > 0) {
          if (!p.themes.some(t => themeHits.includes(t))) return false
        } else {
          const hay = p.title + p.paras.join('') + p.imagery.join('') + p.author
          if (!hay.includes(themeQuery)) return false
        }
      }
      if (q) {
        const hay = p.title + (p.source || '') + p.author + p.imagery.join('') + p.themes.join('') + p.paras.join('')
        if (!hay.includes(q)) return false
      }
      if (colorObj) {
        if (colorMode === 'char') {
          if (colorCountOf(p, colorObj) < colorMin) return false
        } else if (!pieceMatchesColorImagery(p, colorObj)) return false
      }
      if (sense && !(p.senses || []).includes(sense)) return false
      if (emotion != null && Math.abs((p.emotion || 0) - emotion / 100) > 0.34) return false
      if (allusionTerm) {
        if (!p.paras.join('').includes(allusionTerm)) return false
      }
      if (specialMode === 'pattern' && pattern) {
        if (!pieceHasPattern(p, pattern)) return false
      }
      if (specialMode === 'tongjia' && tongjia) {
        if (p.id !== tongjia.pid) return false
      }
      if (specialMode === 'poly' && polyChar) {
        if (!p.paras.join('').includes(polyChar)) return false
      }
      return true
    })
  }, [cat, dyn, img, themeQuery, q, themeHits, colorObj, colorMode, colorMin, sense, emotion, allusionTerm,
      specialMode, pattern, tongjia, polyChar])

  const specialActive = !!(specialMode === 'pattern' && pattern) ||
    !!(specialMode === 'tongjia' && tongjia) ||
    !!(specialMode === 'poly' && polyChar)

  const activeCount = [
    cat !== 'all', !!dyn, !!img, !!themeQuery, !!q, !!colorKey, !!sense, emotion != null, !!allusionTerm, specialActive
  ].filter(Boolean).length

  const hasFilter = cat !== 'all' || dyn || img || themeQuery || q || colorKey || sense || emotion != null || allusionTerm || specialActive

  // 悬停卡片预览时整页调暗（matches 已在此前定义，无 TDZ）
  useEffect(() => {
    if (view !== 'home') { document.body.classList.remove('dimming'); return }
    const grid = document.querySelector('.map-grid')
    if (!grid) return
    const onOver = e => {
      const shell = e.target.closest && e.target.closest('.pcard-shell')
      if (shell) document.body.classList.add('dimming')
    }
    const onLeave = e => {
      const fromShell = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.pcard-shell')
      if (!fromShell) document.body.classList.remove('dimming')
    }
    grid.addEventListener('mouseover', onOver)
    grid.addEventListener('mouseleave', () => document.body.classList.remove('dimming'))
    grid.addEventListener('mouseout', onLeave)
    return () => {
      grid.removeEventListener('mouseover', onOver)
      grid.removeEventListener('mouseout', onLeave)
      document.body.classList.remove('dimming')
    }
  }, [view, matches])

  /* ---- 特别检索用法卡片数据 ---- */
  const patternCards = useMemo(() => {
    if (specialMode !== 'pattern' || !pattern) return null
    return pattern.examples
      .filter(e => matches.some(m => m.id === e.pid))
      .map(e => ({ ...e, piece: matches.find(m => m.id === e.pid) }))
  }, [specialMode, pattern, matches])

  const polyCards = useMemo(() => {
    if (specialMode !== 'poly' || !polyChar) return null
    const uses = POLYSEMY[polyChar] || []
    return uses.map(u => ({
      ...u,
      quotes: u.quotes
        .filter(x => matches.some(m => m.id === x.pid))
        .map(x => ({ ...x, piece: matches.find(m => m.id === x.pid) }))
    })).filter(u => u.quotes.length > 0)
  }, [specialMode, polyChar, matches])

  /* ---- 建议数据 ---- */
  const imgSugs = useMemo(() => {
    const kw = img.trim()
    const pool = kw
      ? IMAGERY_INDEX.filter(i => i.tag.includes(kw) || kw.includes(i.tag))
      : IMAGERY_INDEX.slice(0, 8)
    return pool.slice(0, 8).map(i => ({ key: 'i' + i.tag, kind: '意象', label: i.tag, value: i.tag, count: i.count }))
  }, [img])

  const themeSugs = useMemo(() => {
    const kw = themeQuery.trim()
    if (!kw) return THEMES.slice(0, 8).map(t => ({ key: 't' + t, kind: '专题', label: t, value: t }))
    const hits = matchThemes(kw)
    return hits.slice(0, 8).map(t => {
      const c = ENRICHED.filter(p => p.themes.includes(t)).length
      return { key: 't' + t, kind: '专题', label: t, value: t, count: c }
    })
  }, [themeQuery])

  const allusionSugs = useMemo(() => {
    const kw = allusionQ.trim()
    if (!kw) {
      return ['廉颇老矣，尚能饭否', '庄生晓梦迷蝴蝶', '《黍离》之悲', '封狼居胥', '周公吐哺', '朱弦已为佳人绝', '盘庚之迁', '谷城公']
        .map(t => ({ key: 'a' + t, kind: '典故', label: t, value: t }))
    }
    const pool = ALLUSIONS.flatMap(a => a.terms).filter(t => t.includes(kw))
    return pool.slice(0, 8).map(t => {
      const c = ENRICHED.filter(p => p.paras.join('').includes(t)).length
      return { key: 'a' + t, kind: '典故', label: t, value: t, count: c }
    })
  }, [allusionQ])

  const qSugs = useMemo(() => {
    const kw = q.trim()
    if (!kw) return []
    const out = []
    for (const p of ENRICHED) {
      if (p.title.includes(kw) || (p.source || '').includes(kw)) out.push({ key: 'p' + p.id, kind: '篇目', label: p.num + '. ' + p.title, value: kw })
      if (out.length >= 4) break
    }
    const authors = [...new Set(ENRICHED.map(p => p.author).filter(a => a.includes(kw)))]
    for (const a of authors.slice(0, 2)) out.push({ key: 'a' + a, kind: '作者', label: a, value: kw })
    for (const i of IMAGERY_INDEX) {
      if (i.tag.includes(kw)) { out.push({ key: 'mi' + i.tag, kind: '意象', label: i.tag, value: i.tag, count: i.count }) }
      if (out.length >= 7) break
    }
    if (kw.length === 1) {
      const h = HOT_CHARS.find(c => c.ch === kw)
      if (h) out.push({ key: 'ch' + h.ch, kind: '字', label: '全文含「' + h.ch + '」', value: h.ch, count: h.count })
    }
    for (const t of THEMES) {
      if (t.includes(kw)) { out.push({ key: 'mt' + t, kind: '专题', label: t, value: t }) }
      if (out.length >= 9) break
    }
    return out.slice(0, 9)
  }, [q])

  /* ---- 五感篇数 ---- */
  const senseCounts = useMemo(() => {
    const m = {}
    for (const s of SENSES) m[s.key] = ENRICHED.filter(p => (p.senses || []).includes(s.key)).length
    return m
  }, [])

  /* ---- 详情 ---- */
  const detail = useMemo(() => ENRICHED.find(p => p.id === detailId), [detailId])
  const detailAllusions = useMemo(() => (detail ? pieceAllusions(detail) : []), [detail])

  // 注入句译文查找器：把 SENT_GLOSS 译文数组与切分后的原句一一对齐
  const openDetail = id => {
    setDetailId(id); setView('detail'); setCopyMode(false); setPopup(null)
    window.scrollTo({ top: 0 })
  }
  const backHome = () => { setView('home'); setDetailId(null); setPopup(null); window.scrollTo({ top: 0 }) }

  const searchByImagery = tag => { setImg(tag); setPanelOpen(true); setView('home'); setDetailId(null); window.scrollTo({ top: 0 }) }
  const searchByTheme = t => { setThemeQuery(t); setPanelOpen(true); setView('home'); setDetailId(null); window.scrollTo({ top: 0 }) }
  const searchByAllusion = t => { setAllusionQ(t); setPanelOpen(true); setView('home'); setDetailId(null); window.scrollTo({ top: 0 }) }

  const related = useMemo(() => {
    if (!detail) return []
    return ENRICHED
      .filter(p => p.id !== detail.id)
      .map(p => ({ p, shared: p.imagery.filter(t => detail.imagery.includes(t)) }))
      .filter(x => x.shared.length > 0 || x.p.themes.some(t => detail.themes.includes(t)))
      .sort((a, b) => b.shared.length - a.shared.length)
      .slice(0, 8)
  }, [detail])

  /* ---- 详情页感官高亮词表 ---- */
  const senseTerms = useMemo(() => {
    if (!sense) return null
    const s = SENSES.find(x => x.key === sense)
    return s ? s.keywords : null
  }, [sense])

  const tongjiaSugs = useMemo(() => {
    const kw = tongjiaQ.trim()
    const list = TONGJIA.map(t => ({
      key: 'tj' + t.id, kind: '通假', label: t.zi + '，同"' + t.ben + '"（' + ((ENRICHED.find(p => p.id === t.pid) || {}).title || '') + '）', value: t.id
    }))
    const filtered = kw ? list.filter(x => x.label.includes(kw)) : list
    return filtered.slice(0, 8)
  }, [tongjiaQ])

  const clearAll = () => {
    setCat('all'); setDyn(''); setImg(''); setThemeQuery(''); setQ('')
    setColorKey(null); setColorMin(1); setSense(null); setEmotion(null); setAllusionQ('')
    setSpecialMode(null); setPatternKey(null); setTongjiaId(null); setPolyChar(null)
  }

  /* ---- 统计 ---- */
  const stats = useMemo(() => ([
    { n: 60, label: '篇目' },
    { n: 20, label: '文言文' },
    { n: ENRICHED.filter(p => p.type === 'shi').length, label: '诗' },
    { n: ENRICHED.filter(p => p.type === 'ci').length, label: '词' },
    { n: ENRICHED.filter(p => p.type === 'qu').length, label: '曲' }
  ]), [])

  const auroraColors = theme === 'light'
    ? ['#c9a227', '#9e2b25', '#3d3a33']
    : ['#9e2b25', '#c9a227', '#2b2a24']

  return (
    <SafeBoundary>
      <ClickSpark sparkColor={theme === 'light' ? '#9e2b25' : '#d24b3f'} sparkSize={9} sparkRadius={10}>
        <div className="app">
          {colorObj && (
            <div className="bg-tint" style={{ background: theme === 'light' ? colorObj.tintLight : colorObj.tintDark }} />
          )}
          {inkRipple && (
            <span
              key={inkRipple.id}
              className="ink-ripple"
              style={{ left: inkRipple.x, top: inkRipple.y, width: inkRipple.size, height: inkRipple.size, background: inkRipple.color }}
              onAnimationEnd={() => setInkRipple(null)}
            />
          )}
          {colorKey && webglOK && (
            <SplashCursor
              key={colorKey}
              RAINBOW_MODE={false}
              COLOR={splashColor}
              SPLAT_RADIUS={0.16}
              DENSITY_DISSIPATION={4}
              TRANSPARENT
            />
          )}
          {!introDone && <Intro onDone={() => setIntroDone(true)} theme={theme} />}
          {introDone && nameAsk && (
            <NamePrompt
              initial={userName}
              theme={theme}
              onSubmit={v => {
                setUserName(v)
                safeSet('gk60-name', v)
                safeSet('gk60-name-set', '1')
                setNameAsk(false)
              }}
              onSkip={() => setNameAsk(false)}
            />
          )}

          <header className={'topbar' + (scrolled ? ' float' : '')}>
            {scrolled && glassReady && (
              <GlassSurface
                className="topbar-glass glass-in"
                width="100%"
                height="100%"
                borderRadius={999}
                backgroundOpacity={0}
                blur={0}
                saturation={1.15}
                displace={0.25}
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              />
            )}
            <div className="topbar-content">
              <div className="seal-logo">管子<br />AI</div>
              <div className="brand">管子AI 实验室<small>高考必背 60 篇 · 检索与背诵</small></div>
              <div className="topbar-spacer" />
              <button className="theme-btn" onClick={() => setNameAsk(true)}>换个称呼</button>
              <button className="theme-btn" onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}>
                {theme === 'light' ? '夜读模式' : '纸墨模式'}
              </button>
            </div>
          </header>

          {view === 'home' && (
            <>
              <section className="hero">
                {webglOK && (
                  <div className="aurora-wrap">
                    <Aurora colorStops={auroraColors} amplitude={0.7} speed={0.35} blend={0.5} />
                  </div>
                )}
                <div className="hero-inner">
                  <p className="hero-eyebrow">部编版 · 统编教材 · 课标推荐背诵篇目</p>
                  <h1>
                    <SplitText key={userName || 'default'} text={userName ? '你好，' + userName : '高考必背六十篇'} splitType="chars" delay={70} duration={1.1}
                      tag="span" textAlign="left" from={{ opacity: 0, y: 24 }} />
                  </h1>
                  <div className="stats">
                    {stats.map((s, i) => (
                      <div key={s.label} style={{ display: 'flex', gap: 'clamp(1.2rem, 4vw, 3.2rem)', alignItems: 'baseline' }}>
                        <div className="stat"><b><CountUp to={s.n} duration={1.6} /></b><span>{s.label}</span></div>
                        {i < stats.length - 1 && <div className="stat-sep" />}
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="searchbar" aria-label="快捷检索">
                <SuggestInput label="字句检索" placeholder="全文检索：任意字词，如 愁 / 明月 / 千古"
                  value={q} onChange={v => setQ(v)} sugs={qSugs} pick={v => setQ(v)} inputMode="any" />
                <button className="panel-toggle" onClick={() => setPanelOpen(o => !o)} aria-expanded={panelOpen}>
                  {panelOpen ? '收起检索面板' : '展开检索面板'}
                  {activeCount > 0 && <i className="panel-badge">{activeCount}</i>}
                </button>
              </section>

              {panelOpen && (
                <>
              <section className="toolbar" aria-label="检索">
                <div className="toolbar-row">
                  <span className="toolbar-label">类别</span>
                  {CATEGORIES.map(c => (
                    <button key={c.key} className={'chip' + (cat === c.key ? ' on' : '')} onClick={() => setCat(c.key)}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="toolbar-row">
                  <span className="toolbar-label">朝代</span>
                  <select className="dyn-select" value={dyn} onChange={e => setDyn(e.target.value)} aria-label="按朝代检索">
                    <option value="">不限</option>
                    {DYNASTIES.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <span className="toolbar-label">意象</span>
                  <SuggestInput label="意象检索" placeholder="键入意象，如 月 / 鸥 / 春雨"
                    value={img} onChange={setImg} sugs={imgSugs} pick={v => setImg(v)} inputMode="imagery" />
                  <span className="toolbar-label">专题</span>
                  <SuggestInput label="专题检索" placeholder="键入主题词，如 送别 / 亡国之痛"
                    value={themeQuery} onChange={setThemeQuery} sugs={themeSugs} pick={v => setThemeQuery(v)} inputMode="theme" />
                </div>
                <div className="toolbar-row">
                  <span className="toolbar-label">典故</span>
                  <SuggestInput label="典故检索" placeholder="键入典故，如 廉颇 / 庄生梦蝶 / 黍离"
                    value={allusionQ} onChange={setAllusionQ} sugs={allusionSugs} pick={v => setAllusionQ(v)} inputMode="allusion" />
                </div>
                <div className="toolbar-row">
                  <span className="toolbar-label">颜色</span>
                  <div className="color-chips">
                    {COLORS.map(c => {
                      const on = colorKey === c.key
                      return (
                        <button key={c.key}
                          className={'color-chip' + (on ? ' on' : '')}
                          onClick={e => pickColor(e, c, on)}
                          aria-pressed={on}
                          aria-label={'颜色' + c.label}
                        >
                          <i className="swatch" style={{ background: c.hex }} />
                          <span>{c.label}</span>
                          {on && colorMode === 'char' && <em>{ENRICHED.filter(p => colorCountOf(p, c) >= colorMin).length}</em>}
                          {on && colorMode === 'imagery' && <em>{ENRICHED.filter(p => pieceMatchesColorImagery(p, c)).length}</em>}
                        </button>
                      )
                    })}
                  </div>
                  <div className="color-opts">
                    <button
                      className={'chip small' + (colorMode === 'char' ? ' on' : '')}
                      onClick={() => setColorMode('char')}
                      title="严格统计文中颜色字"
                    >严格含字</button>
                    <button
                      className={'chip small' + (colorMode === 'imagery' ? ' on' : '')}
                      onClick={() => setColorMode('imagery')}
                      title="由意象联想颜色，不必见字"
                    >意象联想</button>
                    {colorMode === 'char' && (
                      <label className="min-count">
                        含字次数
                        <select value={colorMin} onChange={e => setColorMin(Number(e.target.value))} aria-label="颜色字最少次数">
                          <option value={1}>≥1</option>
                          <option value={2}>≥2</option>
                          <option value={3}>≥3</option>
                          <option value={5}>≥5</option>
                        </select>
                      </label>
                    )}
                  </div>
                </div>
                <div className="toolbar-row">
                  <span className="toolbar-label">特别</span>
                  <button className={'chip' + (specialMode === 'pattern' ? ' on' : '')}
                    onClick={() => { setSpecialMode(specialMode === 'pattern' ? null : 'pattern'); setTongjiaId(null); setPolyChar(null) }}>句式</button>
                  <button className={'chip' + (specialMode === 'tongjia' ? ' on' : '')}
                    onClick={() => { setSpecialMode(specialMode === 'tongjia' ? null : 'tongjia'); setPatternKey(null); setPolyChar(null) }}>通假字</button>
                  <button className={'chip' + (specialMode === 'poly' ? ' on' : '')}
                    onClick={() => { setSpecialMode(specialMode === 'poly' ? null : 'poly'); setPatternKey(null); setTongjiaId(null) }}>一词多义</button>
                  {specialMode === 'pattern' && SENTENCE_PATTERNS.map(pt => (
                    <button key={pt.key} className={'chip small' + (patternKey === pt.key ? ' on' : '')}
                      onClick={() => setPatternKey(patternKey === pt.key ? null : pt.key)}>
                      {pt.label}
                      <em className="chip-cnt">{ENRICHED.filter(p => pieceHasPattern(p, pt)).length}</em>
                    </button>
                  ))}
                  {specialMode === 'poly' && POLYSEMY_CHARS.map(ch => (
                    <button key={ch} className={'chip small' + (polyChar === ch ? ' on' : '')}
                      onClick={() => setPolyChar(polyChar === ch ? null : ch)}>
                      {ch}
                      <em className="chip-cnt">{ENRICHED.filter(p => p.paras.join('').includes(ch)).length}</em>
                    </button>
                  ))}
                </div>
                {specialMode === 'tongjia' && (
                  <div className="toolbar-row">
                    <span className="toolbar-label">通假字</span>
                    <SuggestInput label="通假字检索" placeholder="键入或选择，如 冯（同凭）· 輮 · 莫"
                      value={tongjiaQ} onChange={setTongjiaQ} sugs={tongjiaSugs} pick={v => setTongjiaId(v)} inputMode="none" />
                    {tongjia && (
                      <span className="tongjia-note">
                        <b>「{tongjia.zi}」同「{tongjia.ben}」</b>{tongjia.meaning} · 例：{tongjia.ex}
                      </span>
                    )}
                  </div>
                )}
                <div className="hot-tags">
                  <span className="toolbar-label">热门意象</span>
                  {HOT_IMAGERY.map(t => (
                    <button key={t} className="hot-tag" onClick={() => { setImg(t); setThemeQuery(''); setQ('') }}>{t}</button>
                  ))}
                </div>
              </section>

              {/* 五感罗盘 + 情绪滑条 */}
              <section className="sense-panel">
                <Compass active={sense} onPick={k => setSense(k)} counts={senseCounts} />
                <div className="emotion-box">
                  <div className="emotion-head">
                    <span className="toolbar-label">情绪</span>
                    {emotion == null && <span className="emotion-hint">拖动滑杆，按"沉郁 ↔ 豪迈"的气质就近过滤</span>}
                    {emotion != null && <span className="emotion-cur">{emotionLabel(emotion / 100)}（{matches.length} 篇）<button className="aclear" onClick={() => setEmotion(null)}>关闭</button></span>}
                  </div>
                  <div className="emotion-track">
                    <span className="emo-end">沉郁</span>
                    <input
                      type="range" min="-100" max="100" step="5"
                      value={emotion == null ? 0 : emotion}
                      onChange={e => setEmotion(Number(e.target.value))}
                      aria-label="情绪滑杆：沉郁到豪迈"
                    />
                    <span className="emo-end">豪迈</span>
                  </div>
                  <p className="emotion-note">中段为"平正"之作：赤壁赋、春江花月夜、种树郭橐驼传一类的清正与旷达。</p>
                </div>
              </section>
                </>
              )}

              {hasFilter && (
                <div className="active-filters">
                  {cat !== 'all' && <span className="afilter">类别：{TYPE_LABEL[cat]}<button onClick={() => setCat('all')} aria-label="移除类别筛选">✕</button></span>}
                  {dyn && <span className="afilter">朝代：{dyn}<button onClick={() => setDyn('')} aria-label="移除朝代筛选">✕</button></span>}
                  {img && <span className="afilter">意象：{img}<button onClick={() => setImg('')} aria-label="移除意象筛选">✕</button></span>}
                  {themeQuery && <span className="afilter">专题：{themeQuery}{themeHits.length > 0 && themeHits.some(h => h !== themeQuery) ? ' → ' + themeHits.join(' / ') : ''}<button onClick={() => setThemeQuery('')} aria-label="移除专题筛选">✕</button></span>}
                  {q && <span className="afilter">字句：{q}<button onClick={() => setQ('')} aria-label="移除字句筛选">✕</button></span>}
                  {colorObj && <span className="afilter">颜色：{colorObj.label}（{colorMode === 'char' ? '严格含字≥' + colorMin : '意象联想'}）<button onClick={() => { setColorKey(null); setColorMin(1) }} aria-label="移除颜色筛选">✕</button></span>}
                  {sense && <span className="afilter">五感：{sense}<button onClick={() => setSense(null)} aria-label="移除五感筛选">✕</button></span>}
                  {emotion != null && <span className="afilter">情绪：{emotionLabel(emotion / 100)}<button onClick={() => setEmotion(null)} aria-label="移除情绪筛选">✕</button></span>}
                  {allusionTerm && <span className="afilter">典故：{allusionTerm}<button onClick={() => setAllusionQ('')} aria-label="移除典故筛选">✕</button></span>}
                  {specialMode === 'pattern' && pattern && <span className="afilter">句式：{pattern.label}<button onClick={() => setPatternKey(null)} aria-label="移除句式筛选">✕</button></span>}
                  {specialMode === 'tongjia' && tongjia && <span className="afilter">通假：{tongjia.zi}同{tongjia.ben}<button onClick={() => setTongjiaId(null)} aria-label="移除通假筛选">✕</button></span>}
                  {specialMode === 'poly' && polyChar && <span className="afilter">多义：{polyChar}<button onClick={() => setPolyChar(null)} aria-label="移除多义筛选">✕</button></span>}
                  <button className="aclear" onClick={clearAll}>清空全部</button>
                </div>
              )}

              <div className="result-bar">
                {hasFilter
                  ? <span>命中 <b>{matches.length}</b> / 60 篇{matches.length === 0 ? '，可清空筛选或换个说法' : ''}</span>
                  : <span>全部 <b>60</b> 篇 · 点卡片看全文</span>}
              </div>

              {/* 特别检索：用法卡片（叠加全部其他筛选） */}
              {specialMode === 'poly' && polyCards && polyCards.length > 0 && (
                <section className="usage-grid" aria-label="一词多义用法卡片">
                  {polyCards.map(u => (
                    <SpotlightCard key={u.label} className="usage-card" spotlightColor="rgba(158,43,37,0.10)">
                      <div className="usage-head">
                        <b>{polyChar}</b>
                        <span className="usage-label">{u.label}</span>
                        {u.desc && <span className="usage-desc">{u.desc}</span>}
                        <span className="usage-cnt">{u.quotes.length} 例</span>
                      </div>
                      <ul className="usage-quotes">
                        {u.quotes.map((x, i) => (
                          <li key={i}>
                            <button className="usage-quote" onClick={() => openDetail(x.pid)}>
                              <span className="uq-text">{x.q}</span>
                              <span className="uq-src">{x.piece.num}. {x.piece.title}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </SpotlightCard>
                  ))}
                </section>
              )}

              {specialMode === 'pattern' && pattern && patternCards && patternCards.length > 0 && (
                <section className="usage-grid" aria-label="特殊句式例句卡片">
                  <div className="pattern-head">
                    <b>{pattern.label}</b>
                    <span>虚词标志与翻译见各篇课文注释 · 以下例句受当前全部筛选约束</span>
                  </div>
                  <div className="pattern-quotes">
                    {patternCards.map((e, i) => (
                      <button key={i} className="pattern-quote" onClick={() => openDetail(e.pid)}>
                        <span className="uq-text">{e.q}</span>
                        <span className="uq-src">{e.piece.num}. {e.piece.title}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {matches.length > 0 ? (
                <main className="map-grid">
                  {matches.map(p => {
                    const hits = []
                    if (img) hits.push('意象·' + (p.imagery.find(t => t.includes(img) || img.includes(t)) || img))
                    if (themeQuery && themeHits.length) hits.push('专题·' + p.themes.find(t => themeHits.includes(t)))
                    if (q) hits.push('含「' + q + '」')
                    if (colorObj) {
                      if (colorMode === 'char') {
                        const c = colorCountOf(p, colorObj)
                        if (c > 0) hits.push(colorObj.label + '字×' + c)
                      } else hits.push('意象' + colorObj.label)
                    }
                    if (sense) hits.push('五感·' + sense)
                    if (emotion != null) hits.push('情绪·' + emotionLabel(p.emotion / 100))
                    if (allusionTerm) hits.push('典·' + allusionTerm.slice(0, 8))
                    if (specialMode === 'pattern' && pattern) hits.push('句式·' + pattern.label)
                    if (specialMode === 'tongjia' && tongjia) hits.push('通假·' + tongjia.zi + '同' + tongjia.ben)
                    if (specialMode === 'poly' && polyChar) hits.push('多义·含「' + polyChar + '」')
                    return (
                      <div key={p.id} className="pcard-shell" role="button" tabIndex={0}
                        onClick={() => openDetail(p.id)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(p.id) } }}>
                        <TiltedCard
                          imageSrc={paperImg(theme)}
                          containerHeight='200px'
                          containerWidth='100%'
                          imageHeight='200px'
                          imageWidth='100%'
                          scaleOnHover={1.12}
                          rotateAmplitude={5}
                          showTooltip={false}
                          showMobileWarning={false}
                          displayOverlayContent
                          overlayContent={
                            <>
                              <div className="pcard-glass-static" aria-hidden="true" />
                              <div className="pcard-body">
                                <div className="pcard-num"><i>{p.num}</i><span>{TYPE_LABEL[p.type]}</span></div>
                                <h3 className="pcard-title">{p.title}</h3>
                                <div className="pcard-meta">
                                  <span>{p.author}</span>
                                  <span>{p.dyn}</span>
                                  <span className="pcard-genre">{p.genre}</span>
                                </div>
                                {hits.length > 0 && (
                                  <div className="pcard-hits">
                                    {hits.slice(0, 2).map((h, i) => <span key={i} className="pcard-hit">{h}</span>)}
                                  </div>
                                )}
                              </div>
                            </>
                          }
                        />
                      </div>
                    )
                  })}
                </main>
              ) : (
                <div className="empty">
                  <h3>未检得篇目</h3>
                  <p>换一个词试试，或从热门意象/专题入手：</p>
                  <div className="hot-tags">
                    {['月', '雁', '酒'].map(t => <button key={t} className="hot-tag" onClick={() => { setImg(t); setQ(''); setThemeQuery('') }}>{t}</button>)}
                    {['咏史怀古', '离别相思', '思乡怀人', '归隐田园'].map(t => <button key={t} className="hot-tag" onClick={() => { setThemeQuery(t); setImg(''); setQ('') }}>{t}</button>)}
                    {['唐', '宋', '先秦'].map(t => <button key={t} className="hot-tag" onClick={() => { setDyn(t); setImg(''); setQ('') }}>{t}</button>)}
                  </div>
                </div>
              )}

              <footer className="footer">
                <span>正文依据统编版教材录入 · 篇目为课标推荐背诵 60 篇（高考默写范围）</span>
                <span>管子AI 实验室 · 动效来自 reactbits.dev</span>
              </footer>
            </>
          )}

          {view === 'detail' && detail && (
            <main className="detail">
              <button className="back-btn" onClick={backHome}>← 返回篇目地图</button>

              <div className="detail-head">
                <h2>{detail.num}. {detail.title}</h2>
                <div className="detail-meta">
                  <span>{detail.author}</span>
                  <span>{detail.dyn}</span>
                  <span>{TYPE_LABEL[detail.type]}</span>
                  <span>{detail.genre}</span>
                  <span>情绪基调：{emotionLabel(detail.emotion / 100)}</span>
                  {detail.source && <span>出自 {detail.source}</span>}
                </div>
              </div>

              <div className="detail-actions">
                <button className="act-btn" onClick={() => doCopy(detail.paras.join('\n\n'), '全文已复制')}>复制全文</button>
                <button className={'act-btn ghost' + (copyMode ? ' on' : '')} onClick={() => setCopyMode(m => !m)}>
                  {copyMode ? '逐段复制：开' : '逐段复制：关'}
                </button>
              </div>

              {detail.imagery.length > 0 && (
                <div className="tag-row">
                  <span className="tag-label">意象</span>
                  {detail.imagery.map(t => (
                    <button key={t} className="tag-chip" onClick={() => searchByImagery(t)}>{t}</button>
                  ))}
                </div>
              )}
              <div className="tag-row">
                <span className="tag-label">专题</span>
                {detail.themes.map(t => (
                  <button key={t} className="tag-chip" onClick={() => searchByTheme(t)}>{t}</button>
                ))}
              </div>
              {(detail.senses || []).length > 0 && (
                <div className="tag-row">
                  <span className="tag-label">五感</span>
                  {detail.senses.map(t => (
                    <button key={t} className={'tag-chip' + (sense === t ? ' on' : '')} onClick={() => { setSense(sense === t ? null : t); window.scrollTo({ top: 0 }) }}>{t}</button>
                  ))}
                  {sense && <span className="sense-note">正文以微光标亮{SENSES.find(s => s.key === sense)?.label}词句</span>}
                </div>
              )}
              {detailAllusions.length > 0 && (
                <div className="tag-row">
                  <span className="tag-label">典故</span>
                  {detailAllusions.map(a => (
                    <button key={a.id} className="tag-chip" onClick={e => {
                      const r = e.currentTarget.getBoundingClientRect()
                      setPopup({ term: a.terms.find(t => detail.paras.join('').includes(t)) || a.terms[0], rect: r })
                    }}>{a.terms[0].slice(0, 10)}</button>
                  ))}
                </div>
              )}

              <div className={'text-block' + (copyMode ? ' copy-mode' : '')}>
                {detail.paras.map((para, i) => (
                  <div key={i} className="para">
                    <span className="para-idx">{detail.num}.{i + 1}</span>
                    {renderRich(para, senseTerms, theme, (term, rect) => setPopup({ term, rect }), addToCart(detail), (payload, rect) => setGlossFloat({ ...payload, rect }), detail, i)}
                    <button className="para-copy" onClick={() => doCopy(para, '第 ' + (i + 1) + ' 段已复制')}>复制本段</button>
                  </div>
                ))}
              </div>

              {detailAllusions.length > 0 && (
                <div className="allusion-list">
                  <h3 className="rel-title">本篇典故 · 悬停正文虚线词亦可弹出</h3>
                  <div className="allusion-rows">
                    {detailAllusions.map(a => (
                      <button key={a.id} className="allusion-row" onClick={e => {
                        const r = e.currentTarget.getBoundingClientRect()
                        setPopup({ term: a.terms[0], rect: r })
                      }}>
                        <b>「{a.terms[0]}」</b>
                        <span>{a.meaning}</span>
                        <i>{a.source}</i>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {detail.imagery.length > 0 && (
                <div className="tag-row">
                  <span className="tag-label">同意象</span>
                  {IMAGERY_INDEX.filter(x => detail.imagery.includes(x.tag)).map(x => (
                    <button key={x.tag} className="tag-chip" onClick={() => searchByImagery(x.tag)}>{x.tag}（{x.count}篇）</button>
                  ))}
                </div>
              )}

              {related.length > 0 && (
                <>
                  <h3 className="rel-title">相关篇目</h3>
                  <div className="rel-list">
                    {related.map(({ p, shared }) => (
                      <button key={p.id} className="rel-item" onClick={() => openDetail(p.id)}>
                        {p.num}. {p.title}
                        <i>{shared.length > 0 ? shared[0] : p.themes.find(t => detail.themes.includes(t))}</i>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </main>
          )}

          {glossFloat && (
            <GlossFloat
              data={glossFloat}
              theme={theme}
              onClose={() => setGlossFloat(null)}
              onAdd={addToCart(detail || { num: '', title: '' })}
            />
          )}

          {popup && (
            <AllusionPopup term={popup.term} rect={popup.rect} theme={theme} onClose={() => setPopup(null)} />
          )}

            {toast && (
            <div className="toast-glass">
              <GlassSurface
                width="100%"
                height="100%"
                borderRadius={8}
                backgroundOpacity={0}
                blur={0}
                saturation={1.15}
                displace={0.4}
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              />
              <span className="toast-text">{toast}</span>
            </div>
          )}

          {/* 字词购物车浮窗 */}
          <CartPanel
            items={cart}
            theme={theme}
            minimized={cartMin}
            setMinimized={setCartMin}
            onRemove={id => setCart(c => c.filter(x => x.id !== id))}
            onClear={() => setCart([])}
            onExport={() => exportCartImage(cart, theme)}
          />
        </div>
      </ClickSpark>
    </SafeBoundary>
  )
}
