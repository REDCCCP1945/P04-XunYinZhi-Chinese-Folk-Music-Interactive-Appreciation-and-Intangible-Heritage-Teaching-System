"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const store = require("./lib/store");
const features = require("./lib/features");
const instruments = require("./lib/instruments");
const mapdata = require("./lib/mapdata");
const stems = require("./lib/stems");
const knowledge = require("./lib/knowledge");
const quiz = require("./lib/quiz");
const learning = require("./lib/learning");
const fieldwork = require("./lib/fieldwork");

const PORT = Number(process.env.PORT || 4109);
const PUBLIC_DIR = path.join(__dirname, "public");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

const SAMPLE_KINDS = [
  { kind: "erhu", label: "二胡示例片段" },
  { kind: "pipa", label: "琵琶示例片段" },
  { kind: "dizi", label: "笛子示例片段" },
  { kind: "suona", label: "唢呐示例片段" },
  { kind: "guzheng", label: "古筝示例片段" },
  { kind: "morin", label: "马头琴示例片段" },
  { kind: "hulusi", label: "葫芦丝示例片段" },
  { kind: "qiangdi", label: "羌笛示例片段" },
  { kind: "drum", label: "鼓示例片段" },
  { kind: "voice", label: "人声示例片段" }
];

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(text) });
  res.end(text);
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on("data", function (c) {
      size += c.length;
      if (size > 8 * 1024 * 1024) {
        reject(new Error("请求体超过8MiB"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", function () {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error("JSON格式错误"));
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "/index.html" : pathname;
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  res.end(fs.readFileSync(file));
}

async function handleApi(req, res, pathname, method) {
  const db = store.load();
  const url = new URL(req.url, "http://127.0.0.1");

  if (method === "GET" && pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, name: "寻音志", version: "V1.0", port: PORT });
  }
  if (method === "GET" && pathname === "/api/state") {
    return sendJson(res, 200, {
      classes: db.classes, assignments: db.assignments,
      fieldworkCount: db.fieldwork.length, pendingCount: db.fieldwork.filter(function (f) { return f.status === "pending"; }).length,
      resourceCount: db.resources.length, attemptCount: db.attempts.length, submissionCount: db.submissions.length,
      mapStats: mapdata.stats(), graphStats: knowledge.stats(),
      nodes: quiz.listNodes(), quizTypes: quiz.QUIZ_TYPES
    });
  }
  if (method === "GET" && pathname === "/api/audio/samples") {
    return sendJson(res, 200, { samples: SAMPLE_KINDS });
  }
  if (method === "POST" && pathname === "/api/audio/analyze") {
    const body = await readBody(req);
    let audio;
    if (body.kind) {
      audio = features.generate(body.kind);
    } else if (Array.isArray(body.samples)) {
      audio = { samples: body.samples, sampleRate: Number(body.sampleRate || 8000) };
    } else {
      throw new Error("请提供合成音色kind或PCM采样samples");
    }
    const feat = features.analyze(audio);
    const classification = instruments.classify(feat);
    const similar = instruments.similarResources(feat, 3);
    return sendJson(res, 200, { kind: body.kind || "custom", features: feat, classification: classification, similar: similar });
  }
  if (method === "GET" && pathname === "/api/map") {
    return sendJson(res, 200, { layers: mapdata.LAYERS, tree: mapdata.query("region"), stats: mapdata.stats() });
  }
  if (method === "GET" && pathname === "/api/map/query") {
    const layer = url.searchParams.get("layer") || "region";
    const filter = url.searchParams.get("filter") || "";
    return sendJson(res, 200, mapdata.query(layer, filter));
  }
  if (method === "GET" && pathname === "/api/map/compare") {
    const a = url.searchParams.get("a");
    const b = url.searchParams.get("b");
    if (!a || !b) throw new Error("请提供两个地区编号");
    return sendJson(res, 200, mapdata.compare(a, b));
  }
  const provinceMatch = /^\/api\/map\/province\/([^/]+)$/.exec(pathname);
  if (provinceMatch && method === "GET") {
    return sendJson(res, 200, mapdata.getProvince(provinceMatch[1]));
  }
  if (method === "GET" && pathname === "/api/stems") {
    return sendJson(res, 200, { pieces: stems.listPieces() });
  }
  if (method === "POST" && pathname === "/api/stems/mix") {
    const body = await readBody(req);
    const mix = stems.mix(body.pieceId, body.controls || {});
    const spec = stems.spectrum(body.pieceId, body.controls || {}, 36);
    return sendJson(res, 200, { mix: mix, spectrum: spec });
  }
  if (method === "GET" && pathname === "/api/knowledge") {
    return sendJson(res, 200, {
      graph: knowledge.graphData(), stats: knowledge.stats(),
      types: ["乐器", "作品", "流派", "区域", "非遗", "民俗", "传承人", "文献"],
      entities: knowledge.listEntities()
    });
  }
  if (method === "GET" && pathname === "/api/knowledge/search") {
    return sendJson(res, 200, { items: knowledge.search(url.searchParams.get("q") || "") });
  }
  if (method === "GET" && pathname === "/api/knowledge/path") {
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    if (!from || !to) throw new Error("请提供起点与终点实体");
    return sendJson(res, 200, knowledge.findPath(from, to));
  }
  const entityMatch = /^\/api\/knowledge\/entity\/([^/]+)$/.exec(pathname);
  if (entityMatch && method === "GET") {
    const entity = knowledge.getEntity(entityMatch[1]);
    return sendJson(res, 200, { entity: entity, relations: knowledge.neighbors(entity.id), trace: knowledge.traceEntity(entity.id) });
  }
  if (method === "GET" && pathname === "/api/quiz") {
    const count = Number(url.searchParams.get("count") || 4);
    const type = url.searchParams.get("type") || "all";
    return sendJson(res, 200, quiz.buildQuiz({ count: count, type: type }));
  }
  if (method === "POST" && pathname === "/api/quiz/grade") {
    const body = await readBody(req);
    return sendJson(res, 200, quiz.gradeAnswers(body.answers || {}, body.itemIds));
  }
  if (method === "POST" && pathname === "/api/attempts") {
    const body = await readBody(req);
    const recorded = learning.recordAttempt(db, {
      studentId: body.studentId || "stu_01", assignmentId: body.assignmentId || "",
      answers: body.answers || {}, itemIds: body.itemIds, durationSec: Number(body.durationSec || 0)
    });
    store.save(db);
    return sendJson(res, 200, {
      result: recorded.result, attempt: recorded.attempt,
      report: learning.studentReport(db, body.studentId || "stu_01")
    });
  }
  if (method === "GET" && pathname === "/api/report/student") {
    const studentId = url.searchParams.get("studentId") || "stu_01";
    return sendJson(res, 200, learning.studentReport(db, studentId));
  }
  if (method === "POST" && pathname === "/api/assignments") {
    const body = await readBody(req);
    const assignment = learning.createAssignment(db, body);
    store.save(db);
    return sendJson(res, 200, assignment);
  }
  if (method === "POST" && pathname === "/api/submissions") {
    const body = await readBody(req);
    const result = learning.submitAssignment(db, body);
    store.save(db);
    return sendJson(res, 200, result);
  }
  if (method === "GET" && pathname === "/api/report/class") {
    const classId = url.searchParams.get("classId") || (db.classes[0] && db.classes[0].id);
    if (!classId) throw new Error("尚未创建班级");
    return sendJson(res, 200, learning.classReport(db, classId));
  }
  if (method === "GET" && pathname === "/api/fieldwork") {
    return sendJson(res, 200, {
      records: db.fieldwork, resources: db.resources, topics: fieldwork.topicSummary(db)
    });
  }
  if (method === "POST" && pathname === "/api/fieldwork") {
    const body = await readBody(req);
    const record = fieldwork.createRecord(db, body);
    store.save(db);
    return sendJson(res, 200, record);
  }
  const reviewMatch = /^\/api\/fieldwork\/([^/]+)\/review$/.exec(pathname);
  if (reviewMatch && method === "POST") {
    const body = await readBody(req);
    const result = fieldwork.reviewRecord(db, reviewMatch[1], body);
    store.save(db);
    return sendJson(res, 200, result);
  }
  if (method === "GET" && pathname === "/api/resources") {
    return sendJson(res, 200, {
      resources: fieldwork.listResources(db, { topic: url.searchParams.get("topic") || "", keyword: url.searchParams.get("keyword") || "" }),
      topics: fieldwork.topicSummary(db)
    });
  }
  return sendJson(res, 404, { error: "接口不存在" });
}

const server = http.createServer(function (req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname.startsWith("/api/")) {
    handleApi(req, res, url.pathname, req.method).catch(function (err) {
      sendJson(res, 400, { error: err.message || String(err) });
    });
    return;
  }
  serveStatic(req, res, url.pathname);
});

if (require.main === module) {
  server.listen(PORT, "127.0.0.1", function () {
    console.log("寻音志 V1.0 http://127.0.0.1:" + PORT);
  });
}

module.exports = { server: server, handleApi: handleApi };
