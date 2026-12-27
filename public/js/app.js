"use strict";

const state = {
  samples: [],
  features: null,
  classification: null,
  similar: [],
  mapLayers: [],
  mapTree: null,
  mapStats: null,
  currentProvince: null,
  pieces: [],
  currentPiece: null,
  controls: {},
  mix: null,
  spectrum: null,
  graph: null,
  entities: [],
  types: [],
  currentEntityId: null,
  path: null,
  quiz: null,
  quizResult: null,
  lastAnswers: null,
  classes: [],
  report: null,
  fieldwork: null,
  classReport: null
};

const TYPE_COLORS = {
  "乐器": "#2f6f9f", "作品": "#c06a1f", "流派": "#5c8a3c", "区域": "#8a4b6f",
  "非遗": "#b42318", "民俗": "#7a5c2e", "传承人": "#3d6b7d", "文献": "#6b6b6b"
};

async function api(method, path, body) {
  const res = await fetch(path, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || ("请求失败 " + res.status));
  return data;
}

function $(id) { return document.getElementById(id); }

function esc(text) {
  return String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function setMsg(id, text, isError) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.className = "msg" + (isError ? " error" : "");
}

function table(headers, rows) {
  return '<table class="grid"><tr>' + headers.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr>" +
    rows.map(function (row) {
      return "<tr>" + row.map(function (cell) { return "<td>" + cell + "</td>"; }).join("") + "</tr>";
    }).join("") + "</table>";
}

function badge(text, cls) {
  return '<span class="badge ' + (cls || "") + '">' + esc(text) + "</span>";
}

/* ============ 视图切换 ============ */
function showView(name) {
  document.querySelectorAll("#nav button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.view === name);
  });
  document.querySelectorAll(".view").forEach(function (v) {
    v.classList.toggle("active", v.id === "view-" + name);
  });
  if (name === "dashboard") loadDashboard();
  if (name === "stems" && state.currentPiece) drawStemsCanvas();
  if (name === "knowledge") drawGraphCanvas();
  if (name === "quiz" && !state.quiz) buildQuiz();
  if (name === "fieldwork") loadFieldwork();
  if (name === "learning") loadStudentOptions();
  if (name === "class") loadClassOptions();
}

/* ============ 画布绘制 ============ */
function drawAudioCanvas(features) {
  const canvas = $("au-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fbfdfe";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#173a5e";
  ctx.font = "12px Microsoft YaHei";
  ctx.fillText("12维色度特征", 16, 20);
  ctx.fillText("8维梅尔带能量", 280, 20);
  const chroma = features.chroma;
  const maxChroma = Math.max.apply(null, chroma.concat([0.0001]));
  const barW = 16;
  for (let i = 0; i < 12; i++) {
    const h = chroma[i] / maxChroma * 150;
    ctx.fillStyle = i === features.dominantChromaIndex ? "#c06a1f" : "#2f6f9f";
    ctx.fillRect(20 + i * (barW + 2), 210 - h, barW, h);
    ctx.fillStyle = "#33444b";
    ctx.font = "10px Microsoft YaHei";
    ctx.fillText(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][i], 22 + i * (barW + 2), 226);
  }
  const mel = features.melBands;
  const maxMel = Math.max.apply(null, mel.concat([0.0001]));
  for (let i = 0; i < 8; i++) {
    const h = mel[i] / maxMel * 150;
    ctx.fillStyle = "#5c8a3c";
    ctx.fillRect(284 + i * 26, 210 - h, 20, h);
    ctx.fillStyle = "#33444b";
    ctx.font = "10px Microsoft YaHei";
    ctx.fillText("B" + (i + 1), 288 + i * 26, 226);
  }
  ctx.fillStyle = "#607080";
  ctx.font = "11.5px Microsoft YaHei";
  ctx.fillText("主色度：" + features.dominantChroma + "　频谱质心：" + features.centroidHz + " Hz　过零率：" + features.zcr + "/s", 16, 256);
  ctx.fillText("起音密度：" + features.onsetRate + "/s　主频中位数：" + features.pitchMedianHz + " Hz", 16, 272);
}

function drawStemsCanvas() {
  const canvas = $("st-canvas");
  if (!canvas || !state.spectrum) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fbfdfe";
  ctx.fillRect(0, 0, W, H);
  const spec = state.spectrum;
  const x0 = 46;
  const y0 = 26;
  const w = W - x0 - 16;
  const h = H - y0 - 34;
  let maxVal = 0.0001;
  spec.mixed.forEach(function (v) { if (v > maxVal) maxVal = v; });
  spec.curves.forEach(function (c) { c.values.forEach(function (v) { if (v > maxVal) maxVal = v; }); });
  ctx.strokeStyle = "#e4edf3";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = y0 + h - h * i / 4;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
    ctx.stroke();
    ctx.fillStyle = "#607080";
    ctx.font = "10px Microsoft YaHei";
    ctx.fillText((maxVal * i / 4).toFixed(2), 4, y + 3);
  }
  [100, 300, 1000, 3000].forEach(function (f) {
    const idx = spec.freqs.findIndex(function (v) { return v >= f; });
    if (idx < 0) return;
    const x = x0 + idx / (spec.freqs.length - 1) * w;
    ctx.strokeStyle = "#e4edf3";
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + h);
    ctx.stroke();
    ctx.fillStyle = "#607080";
    ctx.font = "10px Microsoft YaHei";
    ctx.fillText(f + "Hz", x - 12, H - 10);
  });
  spec.curves.forEach(function (c) {
    ctx.strokeStyle = c.active ? c.color : "#c3ced6";
    ctx.lineWidth = c.active ? 2 : 1;
    if (!c.active) ctx.setLineDash([4, 4]);
    ctx.beginPath();
    c.values.forEach(function (v, i) {
      const x = x0 + i / (c.values.length - 1) * w;
      const y = y0 + h - v / maxVal * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  });
  ctx.strokeStyle = "#173a5e";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  spec.mixed.forEach(function (v, i) {
    const x = x0 + i / (spec.mixed.length - 1) * w;
    const y = y0 + h - v / maxVal * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  let lx = 16;
  spec.curves.forEach(function (c) {
    ctx.fillStyle = c.active ? c.color : "#9aa8b2";
    ctx.fillRect(lx, 8, 10, 10);
    ctx.fillStyle = "#33444b";
    ctx.font = "11px Microsoft YaHei";
    ctx.fillText(c.name, lx + 14, 17);
    lx += 14 + ctx.measureText(c.name).width + 14;
  });
}

function drawGraphCanvas() {
  const canvas = $("kg-canvas");
  if (!canvas || !state.graph) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fbfdfe";
  ctx.fillRect(0, 0, W, H);
  const typeCenters = {
    "作品": { x: 100, y: 92 }, "乐器": { x: 130, y: 205 }, "流派": { x: 280, y: 66 },
    "区域": { x: 452, y: 112 }, "非遗": { x: 462, y: 232 }, "民俗": { x: 380, y: 330 },
    "传承人": { x: 230, y: 344 }, "文献": { x: 80, y: 322 }
  };
  const positions = {};
  const byType = {};
  state.graph.nodes.forEach(function (n) {
    if (!byType[n.type]) byType[n.type] = [];
    byType[n.type].push(n);
  });
  Object.keys(byType).forEach(function (type) {
    const list = byType[type];
    const center = typeCenters[type] || { x: 280, y: 200 };
    const radius = Math.min(58, 14 + list.length * 4);
    list.forEach(function (n, i) {
      const angle = -Math.PI / 2 + i * 2 * Math.PI / list.length;
      positions[n.id] = { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) * 0.85 };
    });
  });
  ctx.strokeStyle = "#d7e2ea";
  ctx.lineWidth = 0.8;
  state.graph.links.forEach(function (link) {
    const a = positions[link.source];
    const b = positions[link.target];
    if (!a || !b) return;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });
  state.graph.nodes.forEach(function (n) {
    const p = positions[n.id];
    const color = TYPE_COLORS[n.type] || "#173a5e";
    const highlight = state.currentEntityId === n.id;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, highlight ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (highlight) {
      ctx.strokeStyle = "#b42318";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (highlight || n.type !== "区域" || n.id === "rg_shaanxi" || n.id === "rg_sichuan") {
      ctx.fillStyle = highlight ? "#b42318" : "#33444b";
      ctx.font = (highlight ? "bold " : "") + "10px Microsoft YaHei";
      ctx.fillText(n.name, p.x + 7, p.y - 5);
    }
  });
  let lx = 10;
  Object.keys(TYPE_COLORS).forEach(function (type) {
    ctx.fillStyle = TYPE_COLORS[type];
    ctx.beginPath();
    ctx.arc(lx + 5, H - 10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#33444b";
    ctx.font = "11px Microsoft YaHei";
    ctx.fillText(type, lx + 12, H - 6);
    lx += 20 + ctx.measureText(type).width + 10;
  });
}

/* ============ 工作台 ============ */
async function loadDashboard() {
  try {
    const st = await api("GET", "/api/state");
    const report = await api("GET", "/api/report/class?classId=" + (st.classes[0] ? st.classes[0].id : ""));
    state.classReport = report;
    $("dash-cards").innerHTML =
      '<div class="card"><strong>10</strong><span>民族乐器与人声档案</span></div>' +
      '<div class="card"><strong>' + st.mapStats.topicCount + '</strong><span>文化地图专题</span></div>' +
      '<div class="card"><strong>' + st.graphStats.entityCount + '</strong><span>知识图谱实体</span></div>' +
      '<div class="card"><strong>' + st.resourceCount + '</strong><span>校本资源条目</span></div>';
    const active = report.students.filter(function (s) { return s.attemptCount > 0; });
    if (!active.length) {
      $("dash-latest").innerHTML = '<p class="hint">尚无学习记录。请先在“听辨训练”完成一次作答，再查看学习评价与班级报告。</p>';
      return;
    }
    $("dash-latest").innerHTML = table(["学号", "姓名", "作答次数", "最近得分", "综合掌握度", "薄弱知识点数"], active.map(function (s) {
      return [esc(s.studentId), esc(s.studentName), s.attemptCount, s.lastScore, s.overall, s.weakNodes.length];
    })) + '<p class="hint" style="margin-top:8px">图谱关系 ' + st.graphStats.relationCount + " 条，地图覆盖 " + st.mapStats.provinceCount + " 个省级地区。</p>";
  } catch (e) {
    $("dash-latest").textContent = "加载失败：" + e.message;
  }
}

/* ============ 音频识别 ============ */
async function audioAnalyze() {
  try {
    const kind = $("au-kind").value;
    const data = await api("POST", "/api/audio/analyze", { kind: kind });
    state.features = data.features;
    state.classification = data.classification;
    state.similar = data.similar;
    drawAudioCanvas(data.features);
    const c = data.classification;
    $("au-candidates").innerHTML = table(["排名", "候选", "类别", "置信度", "辨识依据"], c.candidates.map(function (item, i) {
      return [i + 1, badge(item.name, i === 0 ? "ok" : ""), esc(item.category), (item.confidence * 100).toFixed(1) + "%", esc(item.basis)];
    })) + '<p class="hint" style="margin-top:6px">最可能：<strong>' + esc(c.top) + "</strong>（" + esc(c.category) + "）</p>";
    const f = data.features;
    $("au-features").innerHTML = table(["特征", "数值"], [
      ["片段时长", f.durationSec + " 秒"],
      ["采样率", f.sampleRate + " Hz"],
      ["均方根能量 RMS", f.rms],
      ["过零率", f.zcr + " 次/秒"],
      ["频谱质心", f.centroidHz + " Hz"],
      ["85%滚降频率", f.rolloffHz + " Hz"],
      ["频谱平坦度", f.flatness],
      ["频谱通量", f.flux],
      ["主频中位数", f.pitchMedianHz + " Hz"],
      ["音域跨度", f.pitchRangeSemitones + " 半音"],
      ["主色度", f.dominantChroma],
      ["起音密度", f.onsetRate + " 次/秒"],
      ["估计速度", f.tempoBpm + " BPM"]
    ]);
    $("au-similar").innerHTML = table(["相似资源", "地区", "乐器", "体裁", "特征距离", "推荐理由"], data.similar.map(function (s) {
      return [esc(s.title), esc(s.province), esc(s.instrument), esc(s.genre), s.distance, esc(s.reason)];
    }));
    setMsg("au-msg", "识别完成：最可能为 " + c.top + "（置信度 " + (c.candidates[0].confidence * 100).toFixed(1) + "%）");
  } catch (e) { setMsg("au-msg", e.message, true); }
}

/* ============ 文化地图 ============ */
async function loadMap() {
  try {
    const data = await api("GET", "/api/map");
    state.mapLayers = data.layers;
    state.mapTree = data.tree;
    state.mapStats = data.stats;
    $("map-layer").innerHTML = data.layers.map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + "</option>"; }).join("");
    const provinces = [];
    data.tree.regions.forEach(function (r) {
      r.provinces.forEach(function (p) { provinces.push({ id: p.id, name: p.name, region: r.name }); });
    });
    const options = provinces.map(function (p) { return '<option value="' + p.id + '">' + esc(p.region + " · " + p.name) + "</option>"; }).join("");
    $("cmp-a").innerHTML = options;
    $("cmp-b").innerHTML = options;
    $("cmp-a").value = "shaanxi";
    $("cmp-b").value = "sichuan";
    renderMapTree(data.tree.regions);
    await loadProvince("shaanxi");
  } catch (e) { setMsg("map-msg", e.message, true); }
}

function renderMapTree(regions) {
  $("map-tree").innerHTML = regions.map(function (region) {
    return '<div class="region-block"><strong>' + esc(region.name) + '</strong><div class="hint">' + esc(region.intro) + '</div>' +
      '<div class="province-row">' + region.provinces.map(function (p) {
        return '<span class="chip' + (state.currentProvince && state.currentProvince.id === p.id ? " active" : "") + '" data-province="' + p.id + '">' +
          esc(p.name) + "（专题 " + p.topicCount + " · 资源 " + p.resourceCount + "）</span>";
      }).join("") + "</div></div>";
  }).join("");
  document.querySelectorAll("#map-tree .chip[data-province]").forEach(function (el) {
    el.addEventListener("click", function () { loadProvince(el.dataset.province); });
  });
}

async function loadProvince(id) {
  try {
    const p = await api("GET", "/api/map/province/" + id);
    state.currentProvince = p;
    renderMapTree(state.mapTree.regions);
    const topicRows = p.topics.map(function (t) {
      return [esc(t.name), badge(t.category, t.category === "戏曲" ? "warn" : ""), esc(t.heritage), esc(t.instruments.join("、")), t.resources.length];
    });
    const resBlocks = [];
    p.topics.forEach(function (t) {
      t.resourceDetails.forEach(function (r) {
        resBlocks.push('<div class="timeline-row"><span class="t">' + esc(r.instrument) + '</span><span><strong>' + esc(r.title) + "</strong>（" + esc(r.genre) + "）— " + esc(r.story) + "</span></div>");
      });
    });
    $("map-detail").innerHTML =
      "<p><strong>" + esc(p.regionName + " · " + p.name) + "</strong>：" + esc(p.intro) + "</p>" +
      table(["专题", "体裁", "非遗级别", "关联乐器与人声", "示范资源"], topicRows) +
      '<h2 style="margin-top:10px">专题代表资源</h2>' + (resBlocks.length ? resBlocks.join("") : '<p class="hint">该地区暂无示范资源，可通过“非遗采集”补充。</p>');
    setMsg("map-msg", "已切换至 " + p.name + "：共 " + p.topics.length + " 个专题");
  } catch (e) { setMsg("map-msg", e.message, true); }
}

async function mapRun() {
  try {
    const layer = $("map-layer").value;
    const filter = $("map-filter").value;
    const data = await api("GET", "/api/map/query?layer=" + layer + "&filter=" + encodeURIComponent(filter));
    if (layer === "region") {
      const tree = await api("GET", "/api/map");
      renderMapTree(tree.tree.regions);
    } else {
      $("map-tree").innerHTML = data.groups.map(function (g) {
        return '<div class="region-block"><strong>' + esc(g.name) + '</strong> <span class="hint">（' + g.topics.length + ' 个专题）</span><div class="province-row">' +
          g.topics.map(function (t) {
            return '<span class="chip topic" data-province="' + t.provinceId + '">' + esc(t.name) + " · " + esc(t.provinceName) + "</span>";
          }).join("") + "</div></div>";
      }).join("");
      document.querySelectorAll("#map-tree .chip[data-province]").forEach(function (el) {
        el.addEventListener("click", function () { loadProvince(el.dataset.province); });
      });
    }
    setMsg("map-msg", "已切换图层：" + data.layerName + (filter ? "（筛选：" + filter + "）" : ""));
  } catch (e) { setMsg("map-msg", e.message, true); }
}

function updateMapFilter() {
  const layer = $("map-layer").value;
  const select = $("map-filter");
  if (layer === "instrument") {
    select.disabled = false;
    select.innerHTML = ["全部", "人声", "二胡", "琵琶", "古筝", "笛子", "唢呐", "马头琴", "葫芦丝", "羌笛"].map(function (v) {
      return '<option value="' + v + '">' + v + "</option>";
    }).join("");
  } else {
    select.disabled = true;
    select.innerHTML = '<option value="">全部</option>';
  }
}

async function compareRun() {
  try {
    const a = $("cmp-a").value;
    const b = $("cmp-b").value;
    const data = await api("GET", "/api/map/compare?a=" + a + "&b=" + b);
    $("cmp-result").innerHTML = table(["对比项", data.left.province, data.right.province], data.rows.map(function (row) {
      return [esc(row.item), esc(row.left), esc(row.right)];
    }));
    setMsg("map-msg", "已完成 " + data.left.province + " 与 " + data.right.province + " 的音乐文化对比");
  } catch (e) { setMsg("map-msg", e.message, true); }
}

/* ============ 分层鉴赏 ============ */
async function loadStems() {
  try {
    const data = await api("GET", "/api/stems");
    state.pieces = data.pieces;
    $("st-piece").innerHTML = data.pieces.map(function (p) { return '<option value="' + p.id + '">' + esc(p.title) + "</option>"; }).join("");
    await loadPiece(data.pieces[0].id);
  } catch (e) { setMsg("st-msg", e.message, true); }
}

async function loadPiece(id) {
  state.currentPiece = state.pieces.find(function (p) { return p.id === id; }) || state.pieces[0];
  state.controls = {};
  await applyMix();
}

async function applyMix() {
  try {
    const data = await api("POST", "/api/stems/mix", { pieceId: state.currentPiece.id, controls: state.controls });
    state.mix = data.mix;
    state.spectrum = data.spectrum;
    renderStemCards();
    drawStemsCanvas();
    $("st-summary").innerHTML = table(["指标", "状态"], [
      ["当前模式", badge(data.mix.mode, data.mix.mode === "独奏" ? "ok" : (data.mix.mode === "分层" ? "warn" : ""))],
      ["激活音轨", data.mix.activeCount + " / " + data.mix.totalCount],
      ["混音总能量", data.mix.mixEnergy]
    ]) + table(["音轨", "乐器", "状态", "音量", "能量", "相对平衡"], data.mix.balance.map(function (b) {
      return [esc(b.name), esc(b.instrument), b.active ? badge("激活", "ok") : badge("静音", ""), b.volume, b.level, Math.round(b.percent * 100) + "%"];
    })) + '<p class="hint" style="margin-top:6px">' + esc(state.currentPiece.note) + "</p>";
    setMsg("st-msg", "当前模式：" + data.mix.mode + "，激活音轨 " + data.mix.activeCount + " 条，混音能量 " + data.mix.mixEnergy);
  } catch (e) { setMsg("st-msg", e.message, true); }
}

function renderStemCards() {
  if (!state.mix) return;
  $("st-stems").innerHTML = state.mix.balance.map(function (b) {
    const ctrl = state.controls[b.id] || {};
    const cls = "stem-card" + (b.active ? " active" : "") + (b.muted && !b.solo ? " muted" : "");
    return '<div class="' + cls + '" style="border-top:3px solid ' + b.color + '">' +
      "<strong>" + esc(b.name) + " · " + esc(b.instrument) + '</strong><div class="sub">' + esc(b.instrument) + " · 能量 " + b.level + " · " + (b.active ? "正在发声" : "已静音") + "</div>" +
      '<div class="actions"><button data-act="solo" data-stem="' + b.id + '" class="' + (ctrl.solo ? "on" : "") + '">独奏</button>' +
      '<button data-act="mute" data-stem="' + b.id + '" class="' + (ctrl.muted ? "on" : "") + '">静音</button></div></div>';
  }).join("");
  document.querySelectorAll("#st-stems button[data-act]").forEach(function (btn) {
    btn.addEventListener("click", function () { stemAction(btn.dataset.act, btn.dataset.stem); });
  });
}

function stemAction(act, stemId) {
  const controls = state.controls;
  if (act === "solo") {
    const isSolo = controls[stemId] && controls[stemId].solo;
    if (isSolo) {
      delete controls[stemId];
    } else {
      state.controls = {};
      state.controls[stemId] = { solo: true };
    }
  } else if (act === "mute") {
    if (controls[stemId] && controls[stemId].solo) {
      delete controls[stemId];
    } else {
      controls[stemId] = Object.assign({}, controls[stemId] || {}, { muted: !(controls[stemId] && controls[stemId].muted) });
    }
  }
  applyMix();
}

/* ============ 知识图谱 ============ */
async function loadKnowledge() {
  try {
    const data = await api("GET", "/api/knowledge");
    state.graph = data.graph;
    state.entities = data.entities;
    state.types = data.types;
    const options = data.entities.map(function (e) { return '<option value="' + e.id + '">' + esc(e.type + " · " + e.name) + "</option>"; }).join("");
    $("kg-from").innerHTML = options;
    $("kg-to").innerHTML = options;
    $("kg-from").value = "wk_erquan";
    $("kg-to").value = "hc_erhu";
    renderEntityChips(data.entities);
    drawGraphCanvas();
  } catch (e) { setMsg("kg-search-result", e.message, true); }
}

function renderEntityChips(list) {
  $("kg-entities").innerHTML = list.map(function (e) {
    return '<span class="entity-chip" data-id="' + e.id + '">' + esc(e.name) + '<span class="t">' + esc(e.type) + "</span></span>";
  }).join("");
  document.querySelectorAll("#kg-entities .entity-chip").forEach(function (el) {
    el.addEventListener("click", function () { loadEntity(el.dataset.id); });
  });
}

async function loadEntity(id) {
  try {
    const data = await api("GET", "/api/knowledge/entity/" + id);
    state.currentEntityId = id;
    drawGraphCanvas();
    const e = data.entity;
    const relRows = data.relations.map(function (r) {
      return [r.direction === "out" ? "→ 指向" : "← 来自", esc(r.rel), esc(r.other.type + " · " + r.other.name)];
    });
    const paths = data.trace.paths.map(function (p) {
      return '<div class="timeline-row"><span class="t">' + p.steps.length + '跳</span><span><strong>' + esc(p.title) + "</strong><br><span class=\"hint\">出处：" + esc(p.sources.join("；")) + "</span></span></div>";
    }).join("");
    $("kg-detail").innerHTML =
      "<p><strong>" + esc(e.name) + "</strong> " + badge(e.type, "ok") + "　" + esc(e.desc) + "</p>" +
      '<p class="hint">资料来源：' + esc(e.source) + "</p>" +
      table(["方向", "关系", "关联实体"], relRows) +
      '<h2 style="margin-top:10px">溯源关联路径（' + data.trace.totalPaths + '条，展示前' + data.trace.paths.length + '条）</h2>' + paths +
      '<p class="hint">涉及出处：' + esc(data.trace.sources.join("；")) + "</p>";
  } catch (e) { setMsg("kg-search-result", e.message, true); }
}

async function findPath() {
  try {
    const from = $("kg-from").value;
    const to = $("kg-to").value;
    const data = await api("GET", "/api/knowledge/path?from=" + from + "&to=" + to);
    state.path = data;
    if (!data.found) {
      $("kg-path-result").innerHTML = '<p class="hint">未找到两者之间的关联路径。</p>';
      return;
    }
    $("kg-path-result").innerHTML = "<p>共 <strong>" + data.hops + "</strong> 跳：</p>" +
      table(["步骤", "起点", "关系", "方向", "终点"], data.steps.map(function (s, i) {
        return [i + 1, esc(s.from), badge(s.rel, "warn"), s.direction, esc(s.to)];
      })) + '<p class="hint">路径实体：' + data.nodes.map(function (n) { return esc(n.name + "（" + n.type + "）"); }).join(" → ") + "</p>";
  } catch (e) { $("kg-path-result").textContent = e.message; }
}

async function searchEntity() {
  try {
    const q = $("kg-search").value;
    const data = await api("GET", "/api/knowledge/search?q=" + encodeURIComponent(q));
    if (!data.items.length) {
      $("kg-search-result").innerHTML = '<p class="hint">未找到与“' + esc(q) + '”相关的实体。</p>';
      return;
    }
    $("kg-search-result").innerHTML = table(["实体", "类型", "说明"], data.items.map(function (e) {
      return ['<span class="entity-chip" data-id="' + e.id + '">' + esc(e.name) + "</span>", esc(e.type), esc(e.desc)];
    }));
    document.querySelectorAll("#kg-search-result .entity-chip").forEach(function (el) {
      el.addEventListener("click", function () { loadEntity(el.dataset.id); });
    });
  } catch (e) { setMsg("kg-search-result", e.message, true); }
}

/* ============ 听辨训练 ============ */
async function buildQuiz() {
  try {
    const type = $("qz-type").value;
    const count = Number($("qz-count").value || 4);
    const data = await api("GET", "/api/quiz?count=" + count + "&type=" + encodeURIComponent(type));
    state.quiz = data;
    state.quizResult = null;
    state.lastAnswers = null;
    renderQuiz();
    setMsg("qz-msg", "已生成 " + data.total + " 道听辨题，请选择答案后点击“提交作答”");
  } catch (e) { setMsg("qz-msg", e.message, true); }
}

function renderQuiz() {
  if (!state.quiz) return;
  $("qz-form").innerHTML = state.quiz.items.map(function (item, idx) {
    const options = item.options.map(function (opt, i) {
      return '<label><input type="radio" name="q_' + item.id + '" value="' + i + '"> ' + String.fromCharCode(65 + i) + ". " + esc(opt) + "</label>";
    }).join("");
    return '<div class="quiz-item" data-id="' + item.id + '"><h3>第' + (idx + 1) + "题【" + esc(item.type) + "】" + esc(item.question) + '</h3><div class="hint">试听片段：' + esc(item.audioKind) + " 示例音色</div>" + options + "</div>";
  }).join("");
  $("qz-result").innerHTML = "";
}

async function submitQuiz() {
  try {
    if (!state.quiz) await buildQuiz();
    const answers = {};
    const itemIds = [];
    let unanswered = 0;
    state.quiz.items.forEach(function (item) {
      itemIds.push(item.id);
      const checked = document.querySelector('input[name="q_' + item.id + '"]:checked');
      if (!checked) unanswered += 1;
      else answers[item.id] = Number(checked.value);
    });
    if (unanswered > 0) {
      setMsg("qz-msg", "还有 " + unanswered + " 道题未作答，请完成后提交", true);
      return;
    }
    const graded = await api("POST", "/api/quiz/grade", { answers: answers, itemIds: itemIds });
    state.quizResult = graded;
    state.lastAnswers = answers;
    await api("POST", "/api/attempts", { studentId: "stu_01", answers: answers, itemIds: itemIds, durationSec: 120 });
    renderQuizResult();
    setMsg("qz-msg", "提交成功：得分 " + graded.score + "（" + graded.correctCount + "/" + graded.total + "），已更新知识点掌握度");
  } catch (e) { setMsg("qz-msg", e.message, true); }
}

function renderQuizResult() {
  const r = state.quizResult;
  if (!r) return;
  $("qz-result").innerHTML = table(["得分", "正确题数", "薄弱知识点", "建议"], [[
    "<strong>" + r.score + "</strong>", r.correctCount + " / " + r.total,
    r.weakNodeLabels.length ? r.weakNodeLabels.map(function (l) { return badge(l, "warn"); }).join("") : badge("全部掌握", "ok"),
    r.weakNodeLabels.length ? "查看下方辨识依据，并到“学习评价”完成针对性复习任务" : "保持当前听辨训练强度"
  ]]);
  document.querySelectorAll("#qz-form .quiz-item").forEach(function (el) {
    const id = el.dataset.id;
    const result = r.results.find(function (x) { return x.id === id; });
    if (!result) return;
    el.querySelectorAll("label").forEach(function (label, i) {
      const text = label.textContent;
      label.className = "";
      if (i === result.answer) label.classList.add("ok");
      if (i === result.selected && !result.correct) label.classList.add("bad");
    });
    const old = el.querySelector(".basis");
    if (old) old.remove();
    const div = document.createElement("div");
    div.className = "basis";
    div.innerHTML = "<strong>" + (result.correct ? "回答正确" : "回答错误") + "</strong>　关键片段：" + result.keySegment.startSec.toFixed(1) + "–" + result.keySegment.endSec.toFixed(1) + "秒（" + esc(result.keySegment.focus) + "）<br>辨识依据：" + esc(result.basis);
    el.appendChild(div);
  });
}

/* ============ 非遗采集 ============ */
async function loadFieldwork() {
  try {
    const data = await api("GET", "/api/fieldwork");
    state.fieldwork = data;
    $("fw-topics").innerHTML = data.topics.map(function (t) {
      return '<div class="timeline-row"><span class="t">' + t.count + '条</span><span><strong>' + esc(t.topic) + "</strong>：" + t.items.map(function (i) { return esc(i.title); }).join("；") + "</span></div>";
    }).join("");
    $("fw-resources").innerHTML = table(["编号", "资源标题", "地区", "类别", "专题", "来源"], data.resources.map(function (r) {
      return [esc(r.id), esc(r.title), esc(r.region), esc(r.category), badge(r.topic, "warn"), esc(r.source)];
    }));
    $("fw-records").innerHTML = table(["编号", "标题", "地区", "类别", "采集人", "日期", "关键词", "状态", "审核", "操作"], data.records.map(function (r) {
      const statusBadge = r.status === "approved" ? badge("已通过", "ok") : (r.status === "rejected" ? badge("已驳回", "bad") : badge("待审核", "warn"));
      const actions = r.status === "pending"
        ? '<button class="secondary" data-fw-act="approved" data-id="' + r.id + '">通过</button> <button data-fw-act="rejected" data-id="' + r.id + '">驳回</button>'
        : (r.resourceId ? "已入库 " + esc(r.resourceId) : "—");
      return [esc(r.id), esc(r.title), esc(r.region), esc(r.category), esc(r.collector), esc(r.date), esc((r.keywords || []).join("、")), statusBadge, esc(r.reviewer || "—"), actions];
    }));
    document.querySelectorAll("#fw-records button[data-fw-act]").forEach(function (btn) {
      btn.addEventListener("click", function () { reviewFieldwork(btn.dataset.id, btn.dataset.fwAct); });
    });
  } catch (e) { setMsg("fw-msg", e.message, true); }
}

async function addFieldwork() {
  try {
    const body = {
      title: $("fw-title").value, region: $("fw-region").value, category: $("fw-category").value,
      collector: $("fw-collector").value, date: $("fw-date").value, location: $("fw-location").value,
      description: $("fw-desc").value, mediaNote: $("fw-media").value, keywords: $("fw-keywords").value
    };
    const record = await api("POST", "/api/fieldwork", body);
    setMsg("fw-msg", "已登记 " + record.id + "（待审核）" + (record.similar.length ? "；相似资源检测：" + record.similar.map(function (s) { return s.title + "（" + s.reason + "）"; }).join("；") : "；未检测到相似资源"));
    await loadFieldwork();
  } catch (e) { setMsg("fw-msg", e.message, true); }
}

async function reviewFieldwork(id, decision) {
  try {
    const result = await api("POST", "/api/fieldwork/" + id + "/review", {
      decision: decision, reviewer: "指导教师",
      comment: decision === "approved" ? "资料完整，审核通过" : "需补充采集信息"
    });
    setMsg("fw-msg", decision === "approved" ? "已审核通过：" + result.record.id + " 入库为 " + result.resource.id + "（专题：" + result.resource.topic + "）" : "已驳回：" + result.record.id);
    await loadFieldwork();
  } catch (e) { setMsg("fw-msg", e.message, true); }
}

/* ============ 学习评价 ============ */
async function loadStudentOptions() {
  try {
    const st = await api("GET", "/api/state");
    state.classes = st.classes;
    const select = $("ln-student");
    const options = [];
    st.classes.forEach(function (c) {
      c.students.forEach(function (s) { options.push('<option value="' + s.id + '">' + esc(c.name + " · " + s.name + "（" + s.id + "）") + "</option>"); });
    });
    const current = select.value;
    select.innerHTML = options.join("");
    if (current) select.value = current;
    if (!state.report) await loadStudentReport();
  } catch (e) { setMsg("ln-msg", e.message, true); }
}

async function loadStudentReport() {
  try {
    const studentId = $("ln-student").value || "stu_01";
    const report = await api("GET", "/api/report/student?studentId=" + studentId);
    state.report = report;
    $("ln-dims").innerHTML = report.dimensions.map(function (d) {
      return '<div class="dim-card"><strong>' + d.value.toFixed(2) + "</strong><span>" + esc(d.label) + "</span></div>";
    }).join("") + '<div class="dim-card total"><strong>' + report.overall.toFixed(2) + '</strong><span>综合掌握度</span></div>';
    $("ln-weak").innerHTML = report.weakNodes.length
      ? table(["薄弱知识点", "所属维度", "当前掌握度"], report.weakNodes.map(function (w) {
          const dim = report.dimensions.find(function (d) { return d.key === w.dimension; });
          return [esc(w.label), dim ? esc(dim.label) : esc(w.dimension), w.mastery.toFixed(2)];
        }))
      : '<p class="hint">暂无薄弱知识点，全部知识点掌握度均达到0.60以上。</p>';
    $("ln-tasks").innerHTML = report.reviewTasks.length
      ? report.reviewTasks.map(function (t) {
          return '<div class="quiz-item"><h3>' + esc(t.label) + "（" + esc(t.dimensionLabel) + "）</h3>" +
            '<div class="hint">当前掌握度 ' + t.current.toFixed(2) + " → 目标：" + esc(t.target) + "</div>" +
            "<div>任务：" + esc(t.action) + "</div><div class=\"hint\">拓展：" + esc(t.extend) + "</div></div>";
        }).join("")
      : '<p class="hint">当前无需追加复习任务。</p>';
    setMsg("ln-msg", "已载入 " + report.studentName + " 学习报告：综合掌握度 " + report.overall.toFixed(2) + "，作答 " + report.attemptCount + " 次，薄弱知识点 " + report.weakNodes.length + " 个");
  } catch (e) { setMsg("ln-msg", e.message, true); }
}

/* ============ 课堂管理 ============ */
async function loadClassOptions() {
  try {
    const st = await api("GET", "/api/state");
    state.classes = st.classes;
    const select = $("cm-class");
    const current = select.value;
    select.innerHTML = st.classes.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("");
    if (current) select.value = current;
  } catch (e) { $("cm-cards").textContent = e.message; }
}

async function runClassReport() {
  try {
    const classId = $("cm-class").value || "cls_01";
    const report = await api("GET", "/api/report/class?classId=" + classId);
    state.classReport = report;
    $("cm-cards").innerHTML =
      '<div class="card"><strong>' + report.studentCount + '</strong><span>班级人数</span></div>' +
      '<div class="card"><strong>' + report.submittedCount + '</strong><span>已参与学生</span></div>' +
      '<div class="card"><strong>' + Math.round(report.completionRate * 100) + '%</strong><span>参与率</span></div>' +
      '<div class="card"><strong>' + report.avgOverall.toFixed(2) + '</strong><span>班级平均掌握度</span></div>';
    $("cm-weak").innerHTML = report.weakDistribution.length
      ? table(["薄弱知识点", "薄弱学生数"], report.weakDistribution.map(function (w) { return [esc(w.label), w.count]; }))
      : '<p class="hint">暂无薄弱知识点分布数据。</p>';
    $("cm-dims").innerHTML = table(["维度", "班级平均"], report.dimensionAverages.map(function (d) { return [esc(d.label), d.value.toFixed(2)]; })) +
      table(["教学统计", "数值"], [
        ["提交次数", report.submissionCount],
        ["累计作答次数", report.teachingStats.totalAttempts],
        ["课堂听辨竞赛提交", report.teachingStats.competitionCount],
        ["专题考试提交", report.teachingStats.examCount],
        ["平均作答时长（秒）", report.teachingStats.avgDuration]
      ]);
    $("cm-students").innerHTML = table(["学号", "姓名", "作答次数", "最近得分", "综合掌握度", "趋势", "薄弱知识点数"], report.students.map(function (s) {
      return [esc(s.studentId), esc(s.studentName), s.attemptCount, s.lastScore, s.overall.toFixed(2), s.trend > 0 ? "+" + s.trend : String(s.trend), s.weakNodes.length];
    }));
  } catch (e) { $("cm-cards").textContent = e.message; }
}

async function addAssignment() {
  try {
    const assignment = await api("POST", "/api/assignments", {
      classId: $("cm-class").value || "cls_01", title: $("cm-asg-title").value,
      type: $("cm-asg-type").value, quizCount: Number($("cm-asg-count").value || 4), dueAt: $("cm-asg-due").value
    });
    setMsg("cm-asg-msg", "已布置" + assignment.type + "：" + assignment.title + "（" + assignment.quizCount + "题，截止 " + (assignment.dueAt || "未设置") + "）");
  } catch (e) { setMsg("cm-asg-msg", e.message, true); }
}

/* ============ 初始化 ============ */
async function init() {
  document.querySelectorAll("#nav button").forEach(function (btn) {
    btn.addEventListener("click", function () { showView(btn.dataset.view); });
  });
  try {
    const samples = await api("GET", "/api/audio/samples");
    state.samples = samples.samples;
    $("au-kind").innerHTML = samples.samples.map(function (s) { return '<option value="' + s.kind + '">' + esc(s.label) + "</option>"; }).join("");
  } catch (e) { setMsg("au-msg", e.message, true); }
  try {
    const st = await api("GET", "/api/state");
    state.classes = st.classes;
    $("qz-type").innerHTML = '<option value="all">综合（全部题型）</option>' + st.quizTypes.map(function (t) { return '<option value="' + t + '">' + esc(t) + "</option>"; }).join("");
  } catch (e) { setMsg("qz-msg", e.message, true); }

  $("au-run").addEventListener("click", audioAnalyze);
  $("map-layer").addEventListener("change", updateMapFilter);
  $("map-run").addEventListener("click", mapRun);
  $("cmp-run").addEventListener("click", compareRun);
  $("st-load").addEventListener("click", function () { loadPiece($("st-piece").value); });
  $("st-reset").addEventListener("click", function () { state.controls = {}; applyMix(); });
  $("kg-search-btn").addEventListener("click", searchEntity);
  $("kg-path").addEventListener("click", findPath);
  $("qz-build").addEventListener("click", buildQuiz);
  $("qz-submit").addEventListener("click", submitQuiz);
  $("fw-add").addEventListener("click", addFieldwork);
  $("ln-load").addEventListener("click", loadStudentReport);
  $("cm-report").addEventListener("click", runClassReport);
  $("cm-asg-add").addEventListener("click", addAssignment);

  await Promise.all([loadMap(), loadStems(), loadKnowledge()]);
  await loadDashboard();
}

document.addEventListener("DOMContentLoaded", init);
