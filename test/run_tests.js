"use strict";

const assert = require("assert");
const features = require("../lib/features");
const instruments = require("../lib/instruments");
const mapdata = require("../lib/mapdata");
const stems = require("../lib/stems");
const knowledge = require("../lib/knowledge");
const quiz = require("../lib/quiz");
const learning = require("../lib/learning");
const fieldwork = require("../lib/fieldwork");
const store = require("../lib/store");

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log("PASS " + name);
  } catch (e) {
    console.error("FAIL " + name + ": " + e.message);
    process.exitCode = 1;
  }
}

check("T01 音频特征提取", function () {
  const feat = features.analyze(features.generate("erhu"));
  assert.strictEqual(feat.durationSec, 1.2);
  assert.ok(feat.centroidHz > 1100 && feat.centroidHz < 1500);
  assert.ok(feat.rms > 0 && feat.zcr > 0);
  assert.strictEqual(feat.chroma.length, 12);
  assert.strictEqual(feat.melBands.length, 8);
  assert.ok(feat.pitchMedianHz > 300);
  assert.throws(function () { features.analyze({ samples: [0, 0, 0], sampleRate: 8000 }); }, /采样不足/);
  assert.throws(function () { features.analyze({ samples: new Array(500).fill(0), sampleRate: 8000 }); }, /静音/);
  assert.throws(function () { features.analyze({ samples: new Array(500).fill(0.1), sampleRate: 100 }); }, /采样率/);
});

check("T02 合成音色分类命中", function () {
  const expected = { erhu: "二胡", pipa: "琵琶", dizi: "笛子", suona: "唢呐", guzheng: "古筝", morin: "马头琴", hulusi: "葫芦丝", qiangdi: "羌笛", drum: "鼓", voice: "人声" };
  Object.keys(expected).forEach(function (kind) {
    const result = instruments.classify(features.analyze(features.generate(kind)));
    assert.strictEqual(result.top, expected[kind], kind + " → " + result.top);
  });
});

check("T03 候选置信度与辨识依据", function () {
  const result = instruments.classify(features.analyze(features.generate("erhu")));
  assert.strictEqual(result.candidates.length, 3);
  assert.strictEqual(result.candidates[0].name, "二胡");
  assert.strictEqual(result.candidates[0].category, "拉弦乐器");
  const sum = result.candidates.reduce(function (s, c) { return s + c.confidence; }, 0);
  assert.ok(Math.abs(sum - 1) < 0.01);
  assert.ok(result.candidates[0].basis.indexOf("频谱质心") >= 0);
  assert.ok(result.candidates[0].confidence > result.candidates[1].confidence);
});

check("T04 相似音乐资源检索", function () {
  const feat = features.analyze(features.generate("qiangdi"));
  const similar = instruments.similarResources(feat, 3);
  assert.strictEqual(similar.length, 3);
  assert.ok(similar.some(function (s) { return s.instrument === "羌笛" && s.id === "r08"; }));
  assert.ok(similar[0].reason.indexOf("接近") >= 0);
});

check("T05 文化地图图层切换", function () {
  const tree = mapdata.query("region");
  assert.strictEqual(tree.regions.length, 5);
  const stats = mapdata.stats();
  assert.strictEqual(stats.provinceCount, 13);
  assert.strictEqual(stats.topicCount, 31);
  assert.strictEqual(stats.resourceCount, 23);
  const byInstrument = mapdata.query("instrument", "羌笛");
  assert.ok(byInstrument.groups.length >= 1);
  assert.ok(byInstrument.groups[0].topics.some(function (t) { return t.name === "羌笛"; }));
  const byGenre = mapdata.query("genre");
  const genres = byGenre.groups.map(function (g) { return g.key; });
  assert.ok(genres.indexOf("民歌") >= 0 && genres.indexOf("戏曲") >= 0 && genres.indexOf("民族器乐") >= 0);
  const byEra = mapdata.query("era");
  assert.ok(byEra.groups.length >= 2);
  assert.throws(function () { mapdata.query("unknown"); }, /图层不存在/);
});

check("T06 地区详情与专题资源", function () {
  const shaanxi = mapdata.getProvince("shaanxi");
  assert.strictEqual(shaanxi.topics.length, 5);
  const names = shaanxi.topics.map(function (t) { return t.name; });
  ["陕北民歌", "秦腔", "华阴老腔", "陕南民歌", "汉调桄桄"].forEach(function (n) { assert.ok(names.indexOf(n) >= 0); });
  const sbmg = shaanxi.topics.find(function (t) { return t.id === "t_sbmg"; });
  assert.strictEqual(sbmg.resourceDetails.length, 1);
  assert.strictEqual(sbmg.resourceDetails[0].title, "山丹丹开花红艳艳");
  const sichuan = mapdata.getProvince("sichuan");
  assert.ok(sichuan.topics.some(function (t) { return t.name === "羌笛"; }));
  assert.throws(function () { mapdata.getProvince("unknown"); }, /地区不存在/);
});

check("T07 两个地区对比", function () {
  const cmp = mapdata.compare("shaanxi", "sichuan");
  assert.strictEqual(cmp.rows.length, 7);
  assert.strictEqual(cmp.left.province, "陕西");
  assert.ok(cmp.left.topics.indexOf("秦腔") >= 0);
  assert.ok(cmp.right.instruments.indexOf("羌笛") >= 0);
  assert.ok(cmp.left.categories.indexOf("戏曲") >= 0);
});

check("T08 分层鉴赏初始合奏混音", function () {
  const mix = stems.mix("st_jiangnan", {});
  assert.strictEqual(mix.mode, "合奏");
  assert.strictEqual(mix.activeCount, 4);
  assert.strictEqual(mix.mixEnergy, 2.2);
  assert.strictEqual(mix.balance.length, 4);
});

check("T09 静音与音量调节", function () {
  const muted = stems.mix("st_jiangnan", { wind: { muted: true } });
  assert.strictEqual(muted.mode, "分层");
  assert.strictEqual(muted.activeCount, 3);
  assert.strictEqual(muted.mixEnergy, 1.45);
  const lowered = stems.mix("st_jiangnan", { string: { volume: 0.5 } });
  assert.strictEqual(lowered.mixEnergy, 1.9);
  assert.strictEqual(lowered.balance.find(function (b) { return b.id === "string"; }).level, 0.3);
  assert.throws(function () { stems.mix("st_jiangnan", { wind: { volume: 2 } }); }, /音量/);
  assert.throws(function () { stems.mix("unknown", {}); }, /不存在/);
});

check("T10 独奏模式", function () {
  const solo = stems.mix("st_shaanbei", { voice: { solo: true } });
  assert.strictEqual(solo.mode, "独奏");
  assert.strictEqual(solo.activeCount, 1);
  assert.strictEqual(solo.mixEnergy, 0.85);
  assert.strictEqual(solo.balance.find(function (b) { return b.id === "voice"; }).active, true);
  assert.strictEqual(solo.balance.find(function (b) { return b.id === "wind"; }).active, false);
});

check("T11 频谱包络输出", function () {
  const spec = stems.spectrum("st_jiangnan", { wind: { solo: true } }, 24);
  assert.strictEqual(spec.freqs.length, 24);
  assert.ok(spec.freqs[0] < spec.freqs[23]);
  assert.strictEqual(spec.curves.length, 4);
  const wind = spec.curves.find(function (c) { return c.stemId === "wind"; });
  assert.strictEqual(wind.active, true);
  assert.deepStrictEqual(spec.mixed, wind.values);
  let peakIndex = 0;
  wind.values.forEach(function (v, i) { if (v > wind.values[peakIndex]) peakIndex = i; });
  assert.ok(spec.freqs[peakIndex] > 800 && spec.freqs[peakIndex] < 2200);
});

check("T12 知识图谱数据与出处", function () {
  const graph = knowledge.graphData();
  assert.ok(graph.nodes.length >= 40);
  assert.ok(graph.links.length >= 50);
  knowledge.ENTITIES.forEach(function (e) { assert.ok(e.source && e.source.length > 3, e.id); });
  const stats = knowledge.stats();
  assert.strictEqual(stats.entityCount, graph.nodes.length);
  assert.strictEqual(stats.relationCount, graph.links.length);
  assert.ok(stats.byType["乐器"] === 8 && stats.byType["作品"] === 8);
});

check("T13 图谱关联路径检索", function () {
  const p1 = knowledge.findPath("wk_erquan", "rg_jiangsu");
  assert.strictEqual(p1.found, true);
  assert.strictEqual(p1.hops, 1);
  assert.strictEqual(p1.steps[0].rel, "流行区域");
  const p2 = knowledge.findPath("wk_erquan", "hc_erhu");
  assert.strictEqual(p2.found, true);
  assert.strictEqual(p2.hops, 2);
  assert.deepStrictEqual(p2.steps.map(function (s) { return s.rel; }), ["演奏乐器", "列入非遗"]);
  const p3 = knowledge.findPath("wk_erquan", "gn_huar");
  assert.strictEqual(p3.found, false);
  assert.throws(function () { knowledge.findPath("nope", "rg_jiangsu"); }, /不存在/);
});

check("T14 实体邻居与溯源路径", function () {
  const rels = knowledge.neighbors("ins_erhu");
  assert.ok(rels.some(function (r) { return r.other.id === "wk_erquan" && r.direction === "in"; }));
  assert.ok(rels.some(function (r) { return r.other.id === "hc_erhu" && r.direction === "out"; }));
  const trace = knowledge.traceEntity("wk_qiangdi");
  assert.ok(trace.paths.length >= 3);
  assert.ok(trace.paths.some(function (p) { return p.title.indexOf("列入非遗") >= 0; }));
  assert.ok(trace.sources.length >= 2);
  assert.ok(knowledge.search("羌笛").length >= 2);
});

check("T15 听辨训练组卷", function () {
  const paper = quiz.buildQuiz({ count: 4, type: "all" });
  assert.strictEqual(paper.items.length, 4);
  assert.strictEqual(paper.total, 4);
  paper.items.forEach(function (item) {
    assert.strictEqual(item.options.length, 4);
    assert.strictEqual(item.answer, undefined);
  });
  const instrumental = quiz.buildQuiz({ count: 2, type: "乐器辨识" });
  assert.strictEqual(instrumental.items.length, 2);
  instrumental.items.forEach(function (item) { assert.strictEqual(item.type, "乐器辨识"); });
  assert.throws(function () { quiz.buildQuiz({ type: "未知题型" }); }, /题型不存在/);
});

check("T16 听辨批改与辨识依据", function () {
  const answers = {};
  quiz.ITEM_BANK.forEach(function (item) { answers[item.id] = item.answer; });
  const full = quiz.gradeAnswers(answers);
  assert.strictEqual(full.score, 100);
  assert.strictEqual(full.correctCount, 10);
  assert.strictEqual(full.weakNodes.length, 0);
  const wrong = Object.assign({}, answers, { q01: 1 });
  const graded = quiz.gradeAnswers(wrong);
  assert.strictEqual(graded.score, 90);
  assert.deepStrictEqual(graded.weakNodes, ["k_erhu"]);
  const first = graded.results.find(function (r) { return r.id === "q01"; });
  assert.strictEqual(first.correct, false);
  assert.ok(first.basis.indexOf("二胡") >= 0);
  assert.strictEqual(first.keySegment.focus, "音色");
});

check("T17 掌握度贝叶斯更新", function () {
  assert.strictEqual(learning.updateMastery(0.25, true), 0.66);
  assert.strictEqual(learning.updateMastery(0.25, false), 0.184);
  assert.ok(learning.updateMastery(0.9, true) <= 0.99);
  assert.ok(learning.updateMastery(0.05, false) >= 0.01);
});

check("T18 学习记录与五维能力", function () {
  const db = store.defaultData();
  const answers = {};
  quiz.ITEM_BANK.forEach(function (item) { answers[item.id] = item.answer; });
  const recorded = learning.recordAttempt(db, { studentId: "stu_01", answers: answers, durationSec: 120 });
  assert.strictEqual(recorded.result.score, 100);
  assert.strictEqual(recorded.attempt.id, "att_01");
  assert.strictEqual(recorded.mastery.dimensions.timbre, 0.66);
  const report = learning.studentReport(db, "stu_01");
  assert.strictEqual(report.dimensions.length, 5);
  assert.strictEqual(report.attemptCount, 1);
  assert.strictEqual(report.totalDuration, 120);
  assert.ok(report.overall > 0.55);
  assert.strictEqual(report.dimensions.find(function (d) { return d.key === "timbre"; }).value, 0.66);
  assert.strictEqual(report.dimensions.find(function (d) { return d.key === "culture"; }).value, 0.25);
  const weakIds = report.weakNodes.map(function (w) { return w.nodeId; });
  assert.ok(weakIds.indexOf("k_qiangdi") >= 0 && weakIds.indexOf("k_dongge") >= 0);
  assert.ok(report.reviewTasks.length >= 2);
});

check("T19 薄弱节点与复习任务", function () {
  const db = store.defaultData();
  const answers = {};
  quiz.ITEM_BANK.forEach(function (item) { answers[item.id] = item.answer; });
  answers.q01 = 2;
  answers.q02 = 0;
  learning.recordAttempt(db, { studentId: "stu_02", answers: answers, durationSec: 90 });
  const weak = learning.weakNodes(db, "stu_02", 0.3);
  assert.ok(weak.some(function (w) { return w.nodeId === "k_erhu" && w.mastery < 0.25; }));
  const tasks = learning.reviewTasks(db, "stu_02");
  assert.ok(tasks.length >= 1);
  assert.ok(tasks[0].action.indexOf("复习") >= 0);
  assert.ok(tasks[0].target.indexOf("0.60") >= 0);
});

check("T20 班级任务提交与学情报告", function () {
  const db = store.defaultData();
  const assignment = learning.createAssignment(db, { classId: "cls_01", title: "课堂听辨竞赛", type: "课堂听辨竞赛", quizCount: 4, dueAt: "2026-12-31" });
  assert.strictEqual(assignment.id, "asg_02");
  const itemIds = ["q01", "q02", "q03", "q04"];
  const answers = {};
  itemIds.forEach(function (id) { answers[id] = quiz.ITEM_BANK.find(function (x) { return x.id === id; }).answer; });
  const submitted = learning.submitAssignment(db, { assignmentId: assignment.id, studentId: "stu_01", answers: answers, itemIds: itemIds, durationSec: 150 });
  assert.strictEqual(submitted.result.score, 100);
  assert.strictEqual(submitted.submission.id, "sub_01");
  assert.strictEqual(submitted.submission.type, "课堂听辨竞赛");
  const report = learning.classReport(db, "cls_01");
  assert.strictEqual(report.studentCount, 12);
  assert.strictEqual(report.submittedCount, 1);
  assert.strictEqual(report.completionRate, 0.083);
  assert.strictEqual(report.submissionCount, 1);
  assert.strictEqual(report.teachingStats.competitionCount, 1);
  assert.ok(report.weakDistribution.length >= 8);
  assert.strictEqual(report.students[0].attemptCount, 1);
});

check("T21 非遗采集记录与相似检测", function () {
  const db = store.defaultData();
  const record = fieldwork.createRecord(db, {
    title: "汉江船工号子补充录音", region: "陕西安康", category: "民歌",
    collector: "音乐学2301班 采风小组", date: "2026-12-20", location: "安康汉江沿岸",
    description: "补充采集的船工号子与领唱帮腔说明", mediaNote: "录音1段", keywords: "陕南民歌,号子,汉江"
  });
  assert.strictEqual(record.id, "fw_05");
  assert.strictEqual(record.status, "pending");
  assert.deepStrictEqual(record.keywords, ["陕南民歌", "号子", "汉江"]);
  assert.ok(record.similar.length >= 1);
  assert.ok(record.similar[0].reason.indexOf("共同关键词") >= 0);
  assert.throws(function () { fieldwork.createRecord(db, { region: "陕西安康" }); }, /标题/);
  assert.throws(function () { fieldwork.createRecord(db, { title: "无地区" }); }, /地区/);
});

check("T22 审核入库与校本资源检索", function () {
  const db = store.defaultData();
  const record = fieldwork.createRecord(db, {
    title: "镇巴民歌补充采录", region: "陕西镇巴", category: "民歌",
    description: "镇巴民歌新采录片段与唱词说明", keywords: "镇巴民歌,陕南民歌", date: "2026-12-20"
  });
  const approved = fieldwork.reviewRecord(db, record.id, { decision: "approved", reviewer: "指导教师", comment: "资料完整" });
  assert.strictEqual(approved.record.status, "approved");
  assert.strictEqual(approved.resource.id, "res_04");
  assert.strictEqual(approved.resource.topic, "镇巴民歌");
  assert.strictEqual(approved.resource.source, "田野采集审核入库");
  assert.throws(function () { fieldwork.reviewRecord(db, record.id, { decision: "approved" }); }, /已审核/);
  const rejected = fieldwork.createRecord(db, { title: "待补充的戏曲记录", region: "陕西汉中", category: "戏曲", keywords: "汉中地方戏曲,访谈" });
  const result = fieldwork.reviewRecord(db, rejected.id, { decision: "rejected", reviewer: "指导教师", comment: "信息不足" });
  assert.strictEqual(result.record.status, "rejected");
  assert.strictEqual(result.resource, null);
  const list = fieldwork.listResources(db, { topic: "镇巴民歌" });
  assert.strictEqual(list.length, 2);
  const keyword = fieldwork.listResources(db, { keyword: "汉调桄桄" });
  assert.strictEqual(keyword.length, 1);
  const topics = fieldwork.topicSummary(db).map(function (t) { return t.topic; });
  assert.ok(topics.indexOf("陕南民歌") >= 0 && topics.indexOf("汉调桄桄") >= 0 && topics.indexOf("镇巴民歌") >= 0);
});

console.log("passed " + passed + "/22");
