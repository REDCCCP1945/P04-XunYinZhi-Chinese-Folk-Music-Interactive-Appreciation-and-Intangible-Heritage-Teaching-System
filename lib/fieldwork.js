"use strict";

function nextId(prefix, list) {
  let max = 0;
  (list || []).forEach(function (item) {
    const match = new RegExp("^" + prefix + "_(\\d+)$").exec(item.id || "");
    if (match) max = Math.max(max, Number(match[1]));
  });
  const next = max + 1;
  return prefix + "_" + (next < 10 ? "0" + next : String(next));
}

function parseKeywords(input) {
  const raw = Array.isArray(input) ? input.join(",") : String(input || "");
  const list = [];
  raw.split(/[,，、;；\s]+/).forEach(function (k) {
    const word = k.trim();
    if (word && list.indexOf(word) < 0) list.push(word);
  });
  return list;
}

function detectSimilar(db, record) {
  const pool = [];
  (db.fieldwork || []).forEach(function (item) { pool.push({ id: item.id, title: item.title, keywords: item.keywords || [] }); });
  (db.resources || []).forEach(function (item) { pool.push({ id: item.id, title: item.title, keywords: item.keywords || [] }); });
  const results = [];
  pool.forEach(function (item) {
    if (item.id === record.id) return;
    const overlap = record.keywords.filter(function (k) { return item.keywords.indexOf(k) >= 0; });
    if (overlap.length > 0 || (record.title && (item.title.indexOf(record.title) >= 0 || record.title.indexOf(item.title) >= 0))) {
      results.push({ id: item.id, title: item.title, overlap: overlap, reason: overlap.length ? "共同关键词：" + overlap.join("、") : "标题相近" });
    }
  });
  return results.slice(0, 3);
}

// 新建田野采集记录，状态为待审核
function createRecord(db, body) {
  if (!body.title || !String(body.title).trim()) throw new Error("采集标题不能为空");
  if (!body.region || !String(body.region).trim()) throw new Error("采集地区不能为空");
  const keywords = parseKeywords(body.keywords);
  const record = {
    id: nextId("fw", db.fieldwork || []),
    title: String(body.title).trim(),
    region: String(body.region).trim(),
    category: body.category || "民歌",
    collector: body.collector || "音乐学2301班 采风小组",
    date: body.date || new Date().toISOString().slice(0, 10),
    location: body.location || "",
    description: body.description || "",
    mediaNote: body.mediaNote || "",
    keywords: keywords,
    status: "pending",
    reviewer: "",
    reviewComment: "",
    createdAt: new Date().toISOString()
  };
  db.fieldwork = db.fieldwork || [];
  record.similar = detectSimilar(db, record);
  db.fieldwork.push(record);
  return record;
}

function topicOf(record, body) {
  if (body && body.topic) return String(body.topic).trim();
  const text = record.title + " " + record.description + " " + record.keywords.join(" ");
  if (/桄桄/.test(text)) return "汉调桄桄";
  if (/镇巴/.test(text)) return "镇巴民歌";
  if (/汉中/.test(text) && /戏曲|汉调|唱腔/.test(text)) return "汉中地方戏曲";
  if (/陕南|汉江|巴山|安康|商洛/.test(text) || record.region.indexOf("陕南") >= 0) return "陕南民歌";
  return record.region + record.category;
}

// 教师或专业人员审核：通过后纳入校本音乐资源库
function reviewRecord(db, id, body) {
  const record = (db.fieldwork || []).find(function (r) { return r.id === id; });
  if (!record) throw new Error("采集记录不存在：" + id);
  if (record.status !== "pending") throw new Error("该记录已审核，不能重复审核");
  const decision = body.decision;
  if (decision !== "approved" && decision !== "rejected") throw new Error("审核结论应为approved或rejected");
  record.status = decision;
  record.reviewer = body.reviewer || "指导教师";
  record.reviewComment = body.comment || "";
  record.reviewedAt = new Date().toISOString();
  let resource = null;
  if (decision === "approved") {
    db.resources = db.resources || [];
    resource = {
      id: nextId("res", db.resources),
      title: record.title,
      region: record.region,
      category: record.category,
      topic: topicOf(record, body),
      summary: record.description || record.title,
      keywords: record.keywords.slice(),
      source: "田野采集审核入库",
      recordId: record.id,
      createdAt: new Date().toISOString()
    };
    db.resources.push(resource);
    record.resourceId = resource.id;
  }
  return { record: record, resource: resource };
}

function listResources(db, filters) {
  const opts = filters || {};
  return (db.resources || []).filter(function (r) {
    if (opts.topic && r.topic !== opts.topic) return false;
    if (opts.keyword) {
      const key = String(opts.keyword).trim();
      const text = r.title + " " + r.summary + " " + (r.keywords || []).join(" ") + " " + r.region;
      if (text.indexOf(key) < 0) return false;
    }
    return true;
  });
}

function topicSummary(db) {
  const map = {};
  (db.resources || []).forEach(function (r) {
    if (!map[r.topic]) map[r.topic] = { topic: r.topic, count: 0, items: [] };
    map[r.topic].count += 1;
    map[r.topic].items.push({ id: r.id, title: r.title, region: r.region, category: r.category, source: r.source });
  });
  return Object.values(map).sort(function (a, b) { return b.count - a.count || a.topic.localeCompare(b.topic); });
}

module.exports = {
  parseKeywords: parseKeywords,
  detectSimilar: detectSimilar,
  createRecord: createRecord,
  reviewRecord: reviewRecord,
  listResources: listResources,
  topicSummary: topicSummary
};
