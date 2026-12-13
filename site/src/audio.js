// 开场弦乐：Web Audio 合成（无外部音频文件）
// 结构（总长约 4.3s，与开场动画等长）：
//   0.0s  低音开放五度（C2-G2-C3）庄重铺垫
//   0.9s  三度揭示（E3-G3-C4）明亮起来
//   2.4s  悬留 D4（挂留音）
//   2.9s  全奏：C 大调加九和弦三层叠加，渐强推至顶点
//   之后自然衰减，余韵混入首页淡入
// 音色：双锯齿波微失谐 + 三角波低八度，低通滤波扫频 + 揉弦（LFO），合成大厅混响

let ctx = null
let played = false

export function ensureAudio () {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function makeHallIR (ac, seconds = 2.4, decay = 3.2) {
  const rate = ac.sampleRate
  const len = Math.floor(rate * seconds)
  const buf = ac.createBuffer(2, len, rate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
  }
  return buf
}

function stringVoice (ac, dest, freq, t0, dur, gain, opt = {}) {
  const { detune = 7, cutoff = 2100, sub = false } = opt
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(Math.max(500, freq * 4), t0)
  lp.frequency.linearRampToValueAtTime(Math.max(1200, cutoff), t0 + dur * 0.55)

  const gn = ac.createGain()
  const atk = Math.min(0.85, dur * 0.42)
  gn.gain.setValueAtTime(0.0001, t0)
  gn.gain.linearRampToValueAtTime(gain, t0 + atk)
  gn.gain.setValueAtTime(gain, t0 + Math.max(atk, dur * 0.68))
  gn.gain.linearRampToValueAtTime(0.0001, t0 + dur)

  const oscs = []
  const mk = (type, det) => {
    const o = ac.createOscillator()
    o.type = type
    o.frequency.value = freq
    if (det) o.detune.value = det
    o.connect(lp)
    o.start(t0)
    o.stop(t0 + dur + 0.15)
    oscs.push(o)
    return o
  }
  mk('sawtooth', -detune)
  mk('sawtooth', detune)
  if (sub) mk('triangle', 0), oscs[oscs.length - 1].frequency.value = freq / 2

  // 揉弦：LFO 轻微调制音高
  const lfo = ac.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 5.4
  const lg = ac.createGain()
  lg.gain.value = Math.min(9, freq * 0.008)
  lfo.connect(lg)
  oscs.slice(0, 2).forEach(o => lg.connect(o.detune))
  lfo.start(t0)
  lfo.stop(t0 + dur + 0.1)

  lp.connect(gn)
  gn.connect(dest)
}

export function playIntroSwell (elapsed = 0) {
  const ac = ensureAudio()
  if (!ac || played) return
  played = true
  window.__swellPlayed = true

  const now = ac.currentTime + 0.05
  const L = 4.3

  const master = ac.createGain()
  master.gain.value = 0.9
  const comp = ac.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 4
  master.connect(comp)
  comp.connect(ac.destination)

  // 大厅混响
  const conv = ac.createConvolver()
  conv.buffer = makeHallIR(ac)
  const wet = ac.createGain()
  wet.gain.value = 0.4
  master.connect(conv)
  conv.connect(wet)
  wet.connect(ac.destination)

  const at = t => now + Math.max(0.02, t - elapsed)
  const remain = (t, dur) => (t < elapsed ? Math.max(0.25, dur - (elapsed - t)) : dur)

  // 和弦表：[起始s, 音名频率数组, 时长s, 音量, 低八度副振荡?]
  const N = {
    C2: 65.41, G2: 98.0, C3: 130.81, E3: 164.81, F3: 174.61,
    G3: 196.0, A3: 220.0, C4: 261.63, D4: 293.66, E4: 329.63,
    G4: 392.0, C5: 523.25, E5: 659.25, G5: 783.99
  }

  const chords = [
    [0.0, [N.C2, N.G2, N.C3], 2.9, 0.10, true],           // 低音开放五度
    [0.9, [N.E3, N.G3, N.C4], 2.6, 0.075],                // 三度揭示
    [2.4, [N.D4], 0.85, 0.05],                            // 挂留 D
    [2.9, [N.C3, N.G3, N.C4, N.E4, N.G4], 1.75, 0.085],   // 全奏 I
    [3.15, [N.C5, N.E5, N.G5], 1.5, 0.05],                // 高音层闪烁
    [3.3, [N.E4], 1.5, 0.05]                              // 挂留解决
  ]

  chords.forEach(([t, freqs, dur, g, sub]) => {
    const dd = remain(t, dur)
    if (dd < 0.3) return
    const t0 = at(t)
    freqs.forEach((f, i) => {
      stringVoice(ac, master, f, t0, dd, g * (i === 0 && sub ? 1.2 : 1), {
        detune: 5 + i * 2,
        cutoff: 1400 + f * 3,
        sub: sub && i === 0
      })
    })
  })
}
