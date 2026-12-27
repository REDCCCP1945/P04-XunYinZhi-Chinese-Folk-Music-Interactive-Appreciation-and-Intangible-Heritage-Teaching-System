"use strict";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function median(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort(function (a, b) { return a - b; });
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = values.slice().sort(function (a, b) { return a - b; });
  const idx = clamp(Math.round((sorted.length - 1) * p), 0, sorted.length - 1);
  return sorted[idx];
}

// 对单帧计算离散傅里叶变换幅度谱（仅实部与虚部合并后的幅度）
function dftMagnitude(frame) {
  const N = frame.length;
  const half = N / 2;
  const mag = new Array(half).fill(0);
  for (let k = 1; k < half; k++) {
    let re = 0;
    let im = 0;
    const w = 2 * Math.PI * k / N;
    for (let i = 0; i < N; i++) {
      re += frame[i] * Math.cos(w * i);
      im -= frame[i] * Math.sin(w * i);
    }
    mag[k] = Math.sqrt(re * re + im * im);
  }
  return mag;
}

// 从PCM采样提取简化音频特征：RMS、过零率、频谱质心、滚降、平坦度、通量、色度、主频、节奏与梅尔带能量
function analyze(input) {
  const samples = input && input.samples;
  const sr = Number(input && input.sampleRate);
  if (!Array.isArray(samples) || samples.length < 256) throw new Error("音频采样不足（至少256个采样点）");
  if (!isFinite(sr) || sr < 4000 || sr > 48000) throw new Error("采样率需在4000–48000Hz之间");
  const n = samples.length;
  let energy = 0;
  let crossings = 0;
  for (let i = 0; i < n; i++) {
    const s = Number(samples[i]) || 0;
    energy += s * s;
    if (i > 0 && ((samples[i - 1] >= 0) !== (s >= 0))) crossings += 1;
  }
  const rms = Math.sqrt(energy / n);
  if (rms < 1e-6) throw new Error("音频为静音，无法提取特征");
  const durationSec = n / sr;
  const zcr = crossings / durationSec;

  const frameSize = 256;
  const hop = 128;
  const df = sr / frameSize;
  const frameRms = [];
  const chroma = new Array(12).fill(0);
  const mel = new Array(8).fill(0);
  const melEdges = [];
  for (let b = 0; b <= 8; b++) melEdges.push(100 * Math.pow((sr / 2) / 100, b / 8));
  const pitchList = [];
  let centroidSum = 0;
  let rolloffSum = 0;
  let flatSum = 0;
  let fluxSum = 0;
  let frameCount = 0;
  let prevNorm = null;
  let prevRms = 0;
  let onsets = 0;
  const onsetEnvelope = [];
  for (let start = 0; start + frameSize <= n; start += hop) {
    const frame = [];
    let fe = 0;
    for (let i = 0; i < frameSize; i++) {
      const v = Number(samples[start + i]) || 0;
      frame.push(v);
      fe += v * v;
    }
    const frms = Math.sqrt(fe / frameSize);
    frameRms.push(frms);
    const diff = frms - prevRms;
    onsetEnvelope.push(diff > 0 ? diff : 0);
    if (frms > prevRms * 1.6 && frms > rms * 0.35) onsets += 1;
    prevRms = frms;
    if (frms < rms * 0.15) {
      prevNorm = null;
      continue;
    }
    const mag = dftMagnitude(frame);
    let total = 0;
    let weighted = 0;
    let logSum = 0;
    let maxMag = 0;
    let maxBin = 2;
    const norm = new Array(mag.length).fill(0);
    for (let k = 1; k < mag.length; k++) {
      const m = mag[k];
      total += m;
      weighted += m * k * df;
      logSum += Math.log(m + 1e-9);
      norm[k] = m;
      if (m > maxMag) { maxMag = m; maxBin = k; }
    }
    if (total <= 1e-9) continue;
    for (let k = 1; k < mag.length; k++) norm[k] /= total;
    const centroid = weighted / total;
    let cum = 0;
    let rolloff = 0;
    for (let k = 1; k < mag.length; k++) {
      cum += mag[k];
      if (cum >= total * 0.85) { rolloff = k * df; break; }
    }
    const arith = total / (mag.length - 1);
    const geo = Math.exp(logSum / (mag.length - 1));
    const flatness = clamp(geo / (arith + 1e-9), 0, 1);
    let flux = 0;
    if (prevNorm) {
      for (let k = 1; k < norm.length; k++) flux += Math.abs(norm[k] - prevNorm[k]);
    }
    prevNorm = norm;
    // 色度与梅尔带能量
    for (let k = 1; k < mag.length; k++) {
      const f = k * df;
      if (f >= 60 && f <= 4000) {
        const midi = 69 + 12 * Math.log2(f / 440);
        const pc = ((Math.round(midi) % 12) + 12) % 12;
        chroma[pc] += mag[k];
      }
      for (let b = 0; b < 8; b++) {
        if (f >= melEdges[b] && f < melEdges[b + 1]) {
          mel[b] += mag[k] * mag[k];
          break;
        }
      }
    }
    if (maxMag > total * 0.12) pitchList.push(maxBin * df);
    centroidSum += centroid;
    rolloffSum += rolloff;
    flatSum += flatness;
    fluxSum += flux;
    frameCount += 1;
  }
  if (frameCount === 0) throw new Error("音频有效帧不足，无法提取特征");
  const chromaSum = chroma.reduce(function (s, v) { return s + v; }, 0) || 1;
  const chromaNorm = chroma.map(function (v) { return round3(v / chromaSum); });
  let dominant = 0;
  for (let i = 1; i < 12; i++) if (chromaNorm[i] > chromaNorm[dominant]) dominant = i;
  const melSum = mel.reduce(function (s, v) { return s + v; }, 0) || 1;
  const melNorm = mel.map(function (v) { return round3(Math.log10(1 + v / melSum * 1000) / 3); });
  const pitchMedian = round3(median(pitchList));
  const p10 = percentile(pitchList, 0.1);
  const p90 = percentile(pitchList, 0.9);
  const pitchRange = p10 > 0 && p90 > 0 ? round3(12 * Math.log2(p90 / p10)) : 0;
  // 节奏估计：对起音包络做自相关，搜索60–180 BPM
  let tempoBpm = 0;
  if (onsets >= 2) {
    const frameRate = sr / hop;
    let best = 0;
    for (let bpm = 60; bpm <= 180; bpm += 2) {
      const lag = Math.round(frameRate * 60 / bpm);
      if (lag <= 0 || lag >= onsetEnvelope.length) continue;
      let ac = 0;
      for (let i = 0; i + lag < onsetEnvelope.length; i++) ac += onsetEnvelope[i] * onsetEnvelope[i + lag];
      if (ac > best) { best = ac; tempoBpm = bpm; }
    }
    if (best <= 0) tempoBpm = 0;
  }
  const centroidHz = round3(centroidSum / frameCount);
  const flatness = round3(flatSum / frameCount);
  return {
    durationSec: round3(durationSec),
    sampleRate: sr,
    rms: round3(rms),
    zcr: round3(zcr),
    centroidHz: centroidHz,
    rolloffHz: round3(rolloffSum / frameCount),
    flatness: flatness,
    flux: round3(fluxSum / frameCount),
    tonality: round3(1 - flatness),
    chroma: chromaNorm,
    dominantChroma: NOTE_NAMES[dominant],
    dominantChromaIndex: dominant,
    melBands: melNorm,
    pitchMedianHz: pitchMedian,
    pitchRangeSemitones: pitchRange,
    pitchContour: pitchList.slice(0, 16).map(function (v) { return round3(v); }),
    onsetRate: round3(onsets / durationSec),
    tempoBpm: tempoBpm,
    frameCount: frameCount
  };
}

// 伪随机噪声，保证合成样本可复现
function lcg(seed) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return function () {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const TONE_SPECS = {
  erhu: { f0: 440, harmonics: [1, 0.6, 0.4, 0.28, 0.2, 0.14, 0.1, 0.07], vibratoHz: 5.5, vibratoDepth: 0.006, envelope: "sustain", noise: 0.004, duration: 1.2 },
  pipa: { f0: 330, harmonics: [1, 0.8, 0.65, 0.5, 0.4, 0.3, 0.22, 0.16, 0.12], vibratoHz: 0, vibratoDepth: 0, envelope: "pluck", noise: 0.004, duration: 1.2, plucks: 4 },
  dizi: { f0: 880, harmonics: [1, 0.35, 0.15, 0.08], vibratoHz: 5, vibratoDepth: 0.004, envelope: "sustain", noise: 0.015, duration: 1.2 },
  suona: { f0: 587, harmonics: [1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.25, 0.2, 0.15], vibratoHz: 6, vibratoDepth: 0.005, envelope: "sustain", noise: 0.008, duration: 1.2 },
  guzheng: { f0: 392, harmonics: [1, 0.7, 0.5, 0.35, 0.25, 0.15, 0.1, 0.06], vibratoHz: 0, vibratoDepth: 0, envelope: "pluck", noise: 0.004, duration: 1.2, plucks: 3 },
  morin: { f0: 196, harmonics: [1, 0.75, 0.5, 0.35, 0.25, 0.15], vibratoHz: 5, vibratoDepth: 0.01, envelope: "sustain", noise: 0.005, duration: 1.2 },
  hulusi: { f0: 523, harmonics: [1, 0.4, 0.2, 0.1], vibratoHz: 5, vibratoDepth: 0.006, envelope: "sustain", noise: 0.006, duration: 1.2 },
  qiangdi: { f0: 740, harmonics: [1, 0.6, 0.4, 0.28, 0.18, 0.12], vibratoHz: 5.5, vibratoDepth: 0.007, envelope: "sustain", noise: 0.008, duration: 1.2 },
  drum: { f0: 85, harmonics: [1, 0.3, 0.1], vibratoHz: 0, vibratoDepth: 0, envelope: "burst", noise: 0.35, duration: 1.2, plucks: 5 },
  voice: { f0: 220, harmonics: [1, 0.7, 0.5, 0.35, 0.25, 0.18, 0.12], vibratoHz: 5, vibratoDepth: 0.012, envelope: "sustain", noise: 0.008, duration: 1.2 }
};

// 合成民族乐器/人声/打击乐示例片段，用于界面演示与测试
function generate(kind, options) {
  const spec = TONE_SPECS[kind];
  if (!spec) throw new Error("不支持的合成音色：" + kind);
  const opts = options || {};
  const sr = opts.sampleRate || 8000;
  const duration = opts.duration || spec.duration;
  const total = Math.floor(sr * duration);
  const samples = new Array(total).fill(0);
  const rand = lcg(opts.seed || 20261227);
  const plucks = spec.plucks || 1;
  const segment = duration / plucks;
  for (let i = 0; i < total; i++) {
    const t = i / sr;
    const segIndex = Math.min(plucks - 1, Math.floor(t / segment));
    const tLocal = t - segIndex * segment;
    const phaseMod = spec.vibratoDepth * Math.sin(2 * Math.PI * spec.vibratoHz * t);
    let value = 0;
    for (let h = 0; h < spec.harmonics.length; h++) {
      const freq = spec.f0 * (h + 1) * (1 + phaseMod);
      if (freq >= sr / 2) break;
      value += spec.harmonics[h] * Math.sin(2 * Math.PI * freq * t);
    }
    let env = 1;
    if (spec.envelope === "sustain") {
      env = Math.min(1, tLocal / 0.04) * Math.min(1, (segment - tLocal) / 0.05 + 0.2);
    } else if (spec.envelope === "pluck") {
      env = Math.min(1, tLocal / 0.004) * Math.exp(-tLocal / (segment * 0.35));
    } else if (spec.envelope === "burst") {
      env = Math.min(1, tLocal / 0.003) * Math.exp(-tLocal / 0.06);
    }
    value = value / spec.harmonics.length * env;
    if (spec.noise > 0) value += spec.noise * (rand() - 0.5) * 2 * env;
    samples[i] = clamp(value * 0.8, -1, 1);
  }
  return { kind: kind, sampleRate: sr, samples: samples };
}

module.exports = {
  NOTE_NAMES: NOTE_NAMES,
  analyze: analyze,
  generate: generate,
  TONE_SPECS: TONE_SPECS
};
