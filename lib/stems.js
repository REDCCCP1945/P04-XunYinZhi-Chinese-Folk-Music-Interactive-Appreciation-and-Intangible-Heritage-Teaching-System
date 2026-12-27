"use strict";

// 分层鉴赏示例曲目：每首作品按吹管、拉弦、弹拨、打击与人声拆分音轨
const PIECES = [
  {
    id: "st_jiangnan", title: "江南丝竹·欢乐歌（分层示例）", region: "江苏", bpm: 92, durationSec: 60,
    note: "示例音轨能量与频段为教学演示数据，用于说明分层鉴赏交互，不代表真实录音。",
    stems: [
      { id: "wind", name: "吹管乐器", instrument: "笛子", energy: 0.75, centerHz: 1400, widthHz: 620, band: "中高频", melody: "主旋律与加花装饰", color: "#2f6f9f" },
      { id: "string", name: "拉弦乐器", instrument: "二胡", energy: 0.6, centerHz: 1080, widthHz: 520, band: "中频", melody: "对位旋律与长音衬托", color: "#c06a1f" },
      { id: "pluck", name: "弹拨乐器", instrument: "琵琶", energy: 0.55, centerHz: 1220, widthHz: 480, band: "中高频", melody: "颗粒性伴奏与穿插", color: "#5c8a3c" },
      { id: "perc", name: "打击乐器", instrument: "鼓与板", energy: 0.3, centerHz: 320, widthHz: 220, band: "低频", melody: "稳定节拍与段落提示", color: "#8a4b6f" }
    ]
  },
  {
    id: "st_shaanbei", title: "陕北民歌·山丹丹（分层示例）", region: "陕西", bpm: 76, durationSec: 52,
    note: "示例音轨用于讲解民歌演唱与唢呐、打击乐的层次关系，不代表真实录音。",
    stems: [
      { id: "voice", name: "人声", instrument: "民歌演唱", energy: 0.85, centerHz: 800, widthHz: 420, band: "中频", melody: "信天游风格主旋律", color: "#2f6f9f" },
      { id: "wind", name: "吹管乐器", instrument: "唢呐", energy: 0.45, centerHz: 1700, widthHz: 560, band: "中高频", melody: "段落呼应与前奏", color: "#c06a1f" },
      { id: "perc", name: "打击乐器", instrument: "鼓", energy: 0.35, centerHz: 300, widthHz: 200, band: "低频", melody: "节拍支撑", color: "#5c8a3c" }
    ]
  },
  {
    id: "st_qiang", title: "羌族多声部民歌（分层示例）", region: "四川", bpm: 68, durationSec: 58,
    note: "示例音轨用于讲解人声多声部与羌笛的音色层次，不代表真实录音。",
    stems: [
      { id: "voice", name: "人声", instrument: "多声部演唱", energy: 0.85, centerHz: 780, widthHz: 400, band: "中频", melody: "上下声部交织", color: "#2f6f9f" },
      { id: "wind", name: "吹管乐器", instrument: "羌笛", energy: 0.5, centerHz: 1650, widthHz: 520, band: "中高频", melody: "引子与间奏", color: "#c06a1f" },
      { id: "perc", name: "打击乐器", instrument: "羊皮鼓", energy: 0.25, centerHz: 280, widthHz: 180, band: "低频", melody: "仪式节拍", color: "#5c8a3c" }
    ]
  }
];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function listPieces() {
  return PIECES.map(function (p) {
    return { id: p.id, title: p.title, region: p.region, bpm: p.bpm, durationSec: p.durationSec, stemCount: p.stems.length, note: p.note };
  });
}

function getPiece(pieceId) {
  const piece = PIECES.find(function (p) { return p.id === pieceId; });
  if (!piece) throw new Error("分层曲目不存在：" + pieceId);
  return piece;
}

function normalizeControls(piece, controls) {
  const input = controls || {};
  const states = piece.stems.map(function (stem) {
    const ctrl = input[stem.id] || {};
    const volume = ctrl.volume === undefined ? 1 : Number(ctrl.volume);
    if (!isFinite(volume) || volume < 0 || volume > 1) throw new Error("音量需在0–1之间：" + stem.id);
    return { stem: stem, muted: !!ctrl.muted, solo: !!ctrl.solo, volume: volume };
  });
  const soloState = states.find(function (s) { return s.solo; });
  return states.map(function (s) {
    const active = soloState ? (s === soloState) : (!s.muted && s.volume > 0);
    return {
      id: s.stem.id, name: s.stem.name, instrument: s.stem.instrument, band: s.stem.band,
      color: s.stem.color, melody: s.stem.melody, centerHz: s.stem.centerHz, widthHz: s.stem.widthHz,
      muted: s.muted, solo: s.solo, volume: s.volume,
      active: active, level: active ? round3(s.stem.energy * s.volume) : 0
    };
  });
}

// 计算当前混音状态：激活音轨、能量、声部平衡与模式
function mix(pieceId, controls) {
  const piece = getPiece(pieceId);
  const states = normalizeControls(piece, controls);
  const active = states.filter(function (s) { return s.active; });
  const mutedCount = states.filter(function (s) { return s.muted && !s.solo; }).length;
  const mixEnergy = active.reduce(function (sum, s) { return sum + s.level; }, 0);
  const maxLevel = Math.max.apply(null, states.map(function (s) { return s.level; }).concat([0.0001]));
  return {
    pieceId: piece.id, title: piece.title, mode: active.length === 1 && states.some(function (s) { return s.solo; }) ? "独奏" : (mutedCount > 0 || active.length < states.length ? "分层" : "合奏"),
    activeCount: active.length, totalCount: states.length,
    mixEnergy: round3(mixEnergy),
    balance: states.map(function (s) {
      return {
        id: s.id, name: s.name, instrument: s.instrument, active: s.active, muted: s.muted, solo: s.solo,
        volume: s.volume, level: s.level, percent: maxLevel > 0 ? round3(s.level / maxLevel) : 0, color: s.color
      };
    })
  };
}

// 生成用于频谱展示的简化频谱包络（高斯频带叠加二次谐波）
function spectrum(pieceId, controls, bins) {
  const piece = getPiece(pieceId);
  const count = bins || 36;
  const states = normalizeControls(piece, controls);
  const freqs = [];
  for (let i = 0; i < count; i++) freqs.push(Math.round(60 * Math.pow(4000 / 60, i / (count - 1))));
  const curves = [];
  const mixed = new Array(count).fill(0);
  states.forEach(function (s) {
    const values = freqs.map(function (f) {
      const base = Math.exp(-Math.pow((f - s.centerHz) / s.widthHz, 2));
      const second = 0.35 * Math.exp(-Math.pow((f - s.centerHz * 2) / s.widthHz, 2));
      const raw = (base + second) * s.level;
      return round3(raw);
    });
    if (s.active) {
      values.forEach(function (v, i) { mixed[i] += v; });
    }
    curves.push({ stemId: s.id, name: s.name, instrument: s.instrument, color: s.color, active: s.active, values: values });
  });
  return { freqs: freqs, curves: curves, mixed: mixed.map(round3) };
}

module.exports = {
  PIECES: PIECES,
  listPieces: listPieces,
  getPiece: getPiece,
  mix: mix,
  spectrum: spectrum
};
