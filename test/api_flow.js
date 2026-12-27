"use strict";

const assert = require("assert");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const PORT = 4199;
const BASE = "http://127.0.0.1:" + PORT;
const DATA = path.join(__dirname, "..", "data", "db.json");

async function req(method, p, body) {
  const res = await fetch(BASE + p, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(method + " " + p + " -> " + res.status + " " + (data.error || ""));
  return data;
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function main() {
  if (fs.existsSync(DATA)) fs.unlinkSync(DATA);
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: Object.assign({}, process.env, { PORT: String(PORT) }),
    stdio: "ignore"
  });
  let passed = 0;
  try {
    for (let i = 0; i < 40; i++) {
      try { await req("GET", "/api/health"); break; } catch (e) { await sleep(150); }
    }
    const health = await req("GET", "/api/health");
    assert.strictEqual(health.ok, true);
    assert.strictEqual(health.name, "寻音志");
    assert.strictEqual(health.version, "V1.0");
    passed += 1;

    const state = await req("GET", "/api/state");
    assert.strictEqual(state.classes[0].students.length, 12);
    assert.strictEqual(state.mapStats.topicCount, 31);
    assert.ok(state.graphStats.entityCount >= 40);
    assert.strictEqual(state.nodes.length, 12);
    assert.strictEqual(state.quizTypes.length, 5);
    passed += 1;

    const samples = await req("GET", "/api/audio/samples");
    assert.strictEqual(samples.samples.length, 10);
    passed += 1;

    const erhu = await req("POST", "/api/audio/analyze", { kind: "erhu" });
    assert.strictEqual(erhu.classification.top, "二胡");
    assert.strictEqual(erhu.classification.candidates.length, 3);
    assert.strictEqual(erhu.similar.length, 3);
    assert.ok(erhu.features.centroidHz > 1000);
    passed += 1;

    const qiangdi = await req("POST", "/api/audio/analyze", { kind: "qiangdi" });
    assert.strictEqual(qiangdi.classification.top, "羌笛");
    passed += 1;

    const map = await req("GET", "/api/map");
    assert.strictEqual(map.layers.length, 4);
    assert.strictEqual(map.tree.regions.length, 5);
    const instLayer = await req("GET", "/api/map/query?layer=instrument&filter=" + encodeURIComponent("羌笛"));
    assert.ok(instLayer.groups.some(function (g) { return g.topics.some(function (t) { return t.name === "羌笛"; }); }));
    passed += 1;

    const shaanxi = await req("GET", "/api/map/province/shaanxi");
    assert.strictEqual(shaanxi.topics.length, 5);
    const cmp = await req("GET", "/api/map/compare?a=shaanxi&b=sichuan");
    assert.strictEqual(cmp.rows.length, 7);
    assert.ok(cmp.right.instruments.indexOf("羌笛") >= 0);
    passed += 1;

    const stemsList = await req("GET", "/api/stems");
    assert.strictEqual(stemsList.pieces.length, 3);
    const mix = await req("POST", "/api/stems/mix", { pieceId: "st_jiangnan", controls: { wind: { solo: true } } });
    assert.strictEqual(mix.mix.mode, "独奏");
    assert.strictEqual(mix.mix.activeCount, 1);
    assert.strictEqual(mix.spectrum.curves.length, 4);
    passed += 1;

    const graph = await req("GET", "/api/knowledge");
    assert.ok(graph.graph.nodes.length >= 40);
    assert.ok(graph.graph.links.length >= 50);
    const pathRes = await req("GET", "/api/knowledge/path?from=wk_erquan&to=hc_erhu");
    assert.strictEqual(pathRes.found, true);
    assert.strictEqual(pathRes.hops, 2);
    const entity = await req("GET", "/api/knowledge/entity/ins_erhu");
    assert.ok(entity.relations.length >= 3);
    assert.ok(entity.trace.paths.length >= 3);
    passed += 1;

    const paper = await req("GET", "/api/quiz?count=4&type=" + encodeURIComponent("乐器辨识"));
    assert.strictEqual(paper.items.length, 4);
    assert.ok(paper.items.every(function (item) { return item.type === "乐器辨识"; }));
    passed += 1;

    const allAnswers = { q01: 0, q02: 1, q03: 1, q04: 0, q05: 1, q06: 0, q07: 2, q08: 0, q09: 0, q10: 2 };
    const graded = await req("POST", "/api/quiz/grade", { answers: allAnswers });
    assert.strictEqual(graded.score, 100);
    assert.strictEqual(graded.weakNodes.length, 0);
    passed += 1;

    const attempt = await req("POST", "/api/attempts", { studentId: "stu_01", answers: allAnswers, durationSec: 120 });
    assert.strictEqual(attempt.attempt.id, "att_01");
    assert.strictEqual(attempt.report.dimensions.length, 5);
    assert.strictEqual(attempt.report.attemptCount, 1);
    passed += 1;

    const assignment = await req("POST", "/api/assignments", { classId: "cls_01", title: "课堂听辨竞赛", type: "课堂听辨竞赛", quizCount: 4 });
    assert.strictEqual(assignment.id, "asg_02");
    const itemIds = ["q01", "q02", "q03", "q04"];
    const answers = { q01: 0, q02: 1, q03: 1, q04: 0 };
    const submitted = await req("POST", "/api/submissions", { assignmentId: assignment.id, studentId: "stu_01", answers: answers, itemIds: itemIds, durationSec: 150 });
    assert.strictEqual(submitted.result.score, 100);
    assert.strictEqual(submitted.submission.id, "sub_01");
    const report = await req("GET", "/api/report/class?classId=cls_01");
    assert.strictEqual(report.studentCount, 12);
    assert.strictEqual(report.submittedCount, 1);
    assert.strictEqual(report.completionRate, 0.083);
    assert.ok(report.weakDistribution.length >= 1);
    passed += 1;

    const fw = await req("GET", "/api/fieldwork");
    assert.strictEqual(fw.records.length, 4);
    assert.strictEqual(fw.topics.length, 3);
    const created = await req("POST", "/api/fieldwork", {
      title: "汉江船工号子补充录音", region: "陕西安康", category: "民歌",
      description: "补充采集的船工号子与领唱帮腔说明", keywords: "陕南民歌,号子,汉江"
    });
    assert.strictEqual(created.id, "fw_05");
    assert.strictEqual(created.status, "pending");
    assert.ok(created.similar.length >= 1);
    const approved = await req("POST", "/api/fieldwork/fw_05/review", { decision: "approved", reviewer: "指导教师", comment: "资料完整" });
    assert.strictEqual(approved.resource.topic, "陕南民歌");
    assert.strictEqual(approved.resource.id, "res_04");
    const resources = await req("GET", "/api/resources?topic=" + encodeURIComponent("陕南民歌"));
    assert.strictEqual(resources.resources.length, 2);
    passed += 1;

    const html = await fetch(BASE + "/").then(function (r) { return r.text(); });
    assert.ok(html.indexOf("寻音志") >= 0);
    const js = await fetch(BASE + "/js/app.js").then(function (r) { return r.text(); });
    assert.ok(js.indexOf("renderQuiz") >= 0);
    passed += 1;

    console.log("api flow passed " + passed);
  } finally {
    child.kill();
    await sleep(200);
    if (fs.existsSync(DATA)) fs.unlinkSync(DATA);
  }
}

main().catch(function (e) { console.error("FAIL", e.message); process.exitCode = 1; });
