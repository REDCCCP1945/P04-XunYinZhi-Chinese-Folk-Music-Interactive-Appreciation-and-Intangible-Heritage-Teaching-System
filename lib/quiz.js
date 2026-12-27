"use strict";

const KNOWLEDGE_NODES = [
  { id: "k_erhu", label: "二胡音色辨识", dimension: "timbre" },
  { id: "k_morin", label: "马头琴音色辨识", dimension: "timbre" },
  { id: "k_dizi", label: "笛子音色辨识", dimension: "timbre" },
  { id: "k_pipa", label: "琵琶音色辨识", dimension: "timbre" },
  { id: "k_suona", label: "唢呐音色辨识", dimension: "timbre" },
  { id: "k_gecai", label: "戏曲与民歌体裁辨识", dimension: "style" },
  { id: "k_diyu", label: "陕北与陕南地域风格", dimension: "style" },
  { id: "k_yanchang", label: "独唱与多声部演唱方式", dimension: "appreciation" },
  { id: "k_jiezou", label: "二拍子节奏特征", dimension: "rhythm" },
  { id: "k_qiangdi", label: "羌笛与羌族音乐文化", dimension: "culture" },
  { id: "k_dongge", label: "侗族大歌文化背景", dimension: "culture" },
  { id: "k_zonghe", label: "民族器乐综合鉴赏", dimension: "appreciation" }
];

const QUIZ_TYPES = ["乐器辨识", "体裁辨识", "地域风格辨识", "演唱方式辨识", "节奏特征辨识"];

const ITEM_BANK = [
  {
    id: "q01", type: "乐器辨识", node: "k_erhu", dimension: "timbre", audioKind: "erhu",
    question: "聆听片段，判断主要演奏乐器是？", options: ["二胡", "马头琴", "琵琶", "笛子"], answer: 0, pair: ["二胡", "马头琴"],
    keySegment: { startSec: 0.2, endSec: 0.9, focus: "音色" },
    basis: "二胡频谱质心约1300Hz，音色柔和连贯并带揉弦滑音；马头琴音区更低、共鸣更浑厚，频谱质心约675Hz。"
  },
  {
    id: "q02", type: "乐器辨识", node: "k_morin", dimension: "timbre", audioKind: "morin",
    question: "聆听片段，判断主要演奏乐器是？", options: ["二胡", "马头琴", "古筝", "唢呐"], answer: 1, pair: ["二胡", "马头琴"],
    keySegment: { startSec: 0.2, endSec: 0.9, focus: "音色" },
    basis: "马头琴音色低沉浑厚，低频突出；二胡音区较高、接近人声歌唱性更强。"
  },
  {
    id: "q03", type: "乐器辨识", node: "k_dizi", dimension: "timbre", audioKind: "dizi",
    question: "聆听片段，判断主要演奏乐器是？", options: ["唢呐", "笛子", "葫芦丝", "羌笛"], answer: 1, pair: ["竹笛", "箫"],
    keySegment: { startSec: 0.1, endSec: 0.8, focus: "音色与装饰音" },
    basis: "笛子清脆嘹亮、穿透力强，频谱质心较高且起音轻快；唢呐泛音更丰富、音量更大，葫芦丝音色柔和圆润。"
  },
  {
    id: "q04", type: "乐器辨识", node: "k_pipa", dimension: "timbre", audioKind: "pipa",
    question: "聆听片段，判断主要演奏乐器是？", options: ["琵琶", "阮", "古筝", "二胡"], answer: 0, pair: ["琵琶", "阮"],
    keySegment: { startSec: 0.0, endSec: 0.6, focus: "发音方式" },
    basis: "琵琶颗粒清晰、起音密集，常以弹挑与轮指形成音响；阮音色相对圆润柔和，颗粒感较弱。"
  },
  {
    id: "q05", type: "体裁辨识", node: "k_gecai", dimension: "style", audioKind: "voice",
    question: "聆听片段，判断所属音乐体裁是？", options: ["民歌", "戏曲", "民族器乐", "传统说唱"], answer: 1, pair: ["民歌", "戏曲"],
    keySegment: { startSec: 0.3, endSec: 1.0, focus: "声腔与伴奏" },
    basis: "唱腔高亢激越、以梆子击节、板式变化明显，属于戏曲；民歌一般无固定板式与成套锣鼓伴奏。"
  },
  {
    id: "q06", type: "地域风格辨识", node: "k_diyu", dimension: "style", audioKind: "voice",
    question: "聆听片段，判断其地域风格更接近？", options: ["陕北民歌", "陕南民歌", "花儿", "侗族大歌"], answer: 0, pair: ["陕北民歌", "陕南民歌"],
    keySegment: { startSec: 0.2, endSec: 0.9, focus: "旋律与润腔" },
    basis: "旋律高亢开阔、音程跳进大、润腔自由，符合陕北信天游风格；陕南民歌旋律舒展、与劳动号子联系更紧密。"
  },
  {
    id: "q07", type: "演唱方式辨识", node: "k_yanchang", dimension: "appreciation", audioKind: "voice",
    question: "聆听片段，判断其演唱方式是？", options: ["独唱", "对唱", "多声部合唱", "说唱"], answer: 2, pair: ["独唱", "多声部合唱"],
    keySegment: { startSec: 0.2, endSec: 1.0, focus: "声部层次" },
    basis: "片段中上下两个以上声部同时交织、无指挥无伴奏，属于多声部合唱；独唱只有一个旋律声部。"
  },
  {
    id: "q08", type: "节奏特征辨识", node: "k_jiezou", dimension: "rhythm", audioKind: "drum",
    question: "聆听片段，判断其节奏特征更接近？", options: ["二拍子稳定击奏", "三拍子圆舞曲", "自由散板", "六拍子复合节奏"], answer: 0, pair: ["二拍子", "三拍子"],
    keySegment: { startSec: 0.0, endSec: 0.8, focus: "重音周期" },
    basis: "鼓点重音间隔均匀、以两拍为周期反复，符合二拍子稳定击奏；三拍子重音每三拍出现一次。"
  },
  {
    id: "q09", type: "乐器辨识", node: "k_suona", dimension: "timbre", audioKind: "suona",
    question: "聆听片段，判断主要演奏乐器是？", options: ["唢呐", "羌笛", "笛子", "葫芦丝"], answer: 0, pair: ["唢呐", "羌笛"],
    keySegment: { startSec: 0.1, endSec: 0.8, focus: "音色" },
    basis: "唢呐高亢明亮、泛音丰富、频谱质心约1800Hz且音量宏大；羌笛音色清越苍凉、带双管和音与颤动感。"
  },
  {
    id: "q10", type: "体裁辨识", node: "k_zonghe", dimension: "appreciation", audioKind: "erhu",
    question: "聆听片段，判断所属音乐体裁是？", options: ["民歌", "戏曲", "民族器乐", "传统说唱"], answer: 2, pair: ["民族器乐", "民歌"],
    keySegment: { startSec: 0.3, endSec: 1.1, focus: "器乐旋律" },
    basis: "片段由二胡独奏旋律展开、无唱词与唱腔，属于民族器乐；民歌与戏曲以人声演唱为核心。"
  }
];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function getNode(id) {
  const node = KNOWLEDGE_NODES.find(function (n) { return n.id === id; });
  if (!node) throw new Error("知识点不存在：" + id);
  return node;
}

function listNodes() {
  return KNOWLEDGE_NODES.map(function (n) { return Object.assign({}, n); });
}

function listItems() {
  return ITEM_BANK.map(function (item) { return Object.assign({}, item); });
}

// 按题型与数量生成听辨训练题目（不含答案）
function buildQuiz(options) {
  const opts = options || {};
  const count = Math.max(1, Math.min(ITEM_BANK.length, Number(opts.count || 4)));
  const type = opts.type || "all";
  if (type !== "all" && QUIZ_TYPES.indexOf(type) < 0) throw new Error("听辨题型不存在：" + type);
  let pool;
  if (type === "all") {
    // 综合组卷按题型轮流抽取，避免连续同类题
    const buckets = QUIZ_TYPES.map(function (t) { return ITEM_BANK.filter(function (item) { return item.type === t; }); });
    pool = [];
    let idx = 0;
    let added = true;
    while (added) {
      added = false;
      buckets.forEach(function (bucket) {
        if (bucket[idx]) { pool.push(bucket[idx]); added = true; }
      });
      idx += 1;
    }
  } else {
    pool = ITEM_BANK.filter(function (item) { return item.type === type; });
  }
  if (pool.length === 0) throw new Error("该题型暂无题目");
  const items = [];
  for (let i = 0; i < count; i++) {
    const item = pool[i % pool.length];
    items.push({ id: item.id, type: item.type, question: item.question, options: item.options.slice(), audioKind: item.audioKind });
  }
  return { items: items, total: items.length, type: type };
}

// 批改作答并返回辨识依据、关键片段与薄弱知识点
function gradeAnswers(answers, itemIds) {
  const input = answers || {};
  const ids = Array.isArray(itemIds) && itemIds.length ? itemIds : ITEM_BANK.map(function (item) { return item.id; });
  const results = [];
  let correctCount = 0;
  const weakNodes = [];
  const dimensionStats = {};
  ids.forEach(function (id) {
    const item = ITEM_BANK.find(function (x) { return x.id === id; });
    if (!item) throw new Error("题目不存在：" + id);
    const selected = input[id] === undefined || input[id] === null || input[id] === "" ? -1 : Number(input[id]);
    const correct = selected === item.answer;
    if (correct) correctCount += 1;
    const node = getNode(item.node);
    if (!dimensionStats[item.dimension]) dimensionStats[item.dimension] = { correct: 0, total: 0 };
    dimensionStats[item.dimension].total += 1;
    if (correct) dimensionStats[item.dimension].correct += 1;
    if (!correct && weakNodes.indexOf(item.node) < 0) weakNodes.push(item.node);
    results.push({
      id: item.id, type: item.type, question: item.question, options: item.options,
      selected: selected, answer: item.answer, correct: correct,
      pair: item.pair, node: item.node, nodeLabel: node.label, dimension: item.dimension,
      keySegment: item.keySegment, basis: item.basis
    });
  });
  const total = ids.length;
  const score = total ? Math.round(correctCount / total * 100) : 0;
  return {
    total: total, correctCount: correctCount, score: score, results: results,
    weakNodes: weakNodes,
    weakNodeLabels: weakNodes.map(function (id) { return getNode(id).label; }),
    dimensionStats: dimensionStats
  };
}

module.exports = {
  KNOWLEDGE_NODES: KNOWLEDGE_NODES,
  QUIZ_TYPES: QUIZ_TYPES,
  ITEM_BANK: ITEM_BANK,
  getNode: getNode,
  listNodes: listNodes,
  listItems: listItems,
  buildQuiz: buildQuiz,
  gradeAnswers: gradeAnswers
};
