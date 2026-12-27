"use strict";

const quiz = require("./quiz");

const DIMENSIONS = [
  { key: "timbre", label: "乐器音色辨识" },
  { key: "style", label: "音乐风格理解" },
  { key: "rhythm", label: "节奏感知" },
  { key: "culture", label: "地域文化认知" },
  { key: "appreciation", label: "综合音乐鉴赏" }
];

const PRIOR = 0.25;

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function nextId(prefix, list) {
  let max = 0;
  (list || []).forEach(function (item) {
    const match = new RegExp("^" + prefix + "_(\\d+)$").exec(item.id || "");
    if (match) max = Math.max(max, Number(match[1]));
  });
  const next = max + 1;
  return prefix + "_" + (next < 10 ? "0" + next : String(next));
}

// 简化贝叶斯知识追踪：根据一次作答更新知识点掌握度
function updateMastery(mastery, correct) {
  const slip = 0.1;
  const guess = 0.2;
  const learn = 0.15;
  const m = clamp(mastery, 0.01, 0.99);
  const pCorrect = m * (1 - slip) + (1 - m) * guess;
  const posterior = correct ? (m * (1 - slip)) / pCorrect : (m * slip) / (1 - pCorrect);
  const next = posterior + (1 - posterior) * learn;
  return round3(clamp(next, 0.01, 0.99));
}

function initMastery() {
  const nodes = {};
  quiz.KNOWLEDGE_NODES.forEach(function (n) { nodes[n.id] = PRIOR; });
  const dimensions = {};
  DIMENSIONS.forEach(function (d) { dimensions[d.key] = PRIOR; });
  return { nodes: nodes, dimensions: dimensions };
}

function ensureStudent(db, studentId) {
  db.masteries = db.masteries || {};
  if (!db.masteries[studentId]) db.masteries[studentId] = initMastery();
  quiz.KNOWLEDGE_NODES.forEach(function (n) {
    if (db.masteries[studentId].nodes[n.id] === undefined) db.masteries[studentId].nodes[n.id] = PRIOR;
  });
  DIMENSIONS.forEach(function (d) {
    if (db.masteries[studentId].dimensions[d.key] === undefined) db.masteries[studentId].dimensions[d.key] = PRIOR;
  });
  return db.masteries[studentId];
}

function recomputeDimensions(masteryState) {
  DIMENSIONS.forEach(function (d) {
    const nodes = quiz.KNOWLEDGE_NODES.filter(function (n) { return n.dimension === d.key; });
    if (nodes.length === 0) return;
    const sum = nodes.reduce(function (s, n) { return s + (masteryState.nodes[n.id] || PRIOR); }, 0);
    masteryState.dimensions[d.key] = round3(sum / nodes.length);
  });
}

// 记录一次听辨作答，更新知识点掌握度与五维能力
function recordAttempt(db, input) {
  const studentId = input.studentId;
  if (!studentId) throw new Error("缺少学生");
  const state = ensureStudent(db, studentId);
  const result = quiz.gradeAnswers(input.answers || {}, input.itemIds);
  result.results.forEach(function (item) {
    state.nodes[item.node] = updateMastery(state.nodes[item.node] === undefined ? PRIOR : state.nodes[item.node], item.correct);
  });
  recomputeDimensions(state);
  db.attempts = db.attempts || [];
  const attempt = {
    id: nextId("att", db.attempts),
    studentId: studentId,
    assignmentId: input.assignmentId || "",
    score: result.score,
    correctCount: result.correctCount,
    total: result.total,
    durationSec: Number(input.durationSec || 0),
    weakNodes: result.weakNodes,
    results: result.results,
    at: new Date().toISOString()
  };
  db.attempts.push(attempt);
  return { result: result, attempt: attempt, mastery: state };
}

function findStudent(db, studentId) {
  for (const cls of db.classes || []) {
    const found = cls.students.find(function (s) { return s.id === studentId; });
    if (found) return { cls: cls, student: found };
  }
  return null;
}

function weakNodes(db, studentId, threshold) {
  const limit = threshold === undefined ? 0.6 : threshold;
  const state = ensureStudent(db, studentId);
  return quiz.KNOWLEDGE_NODES.map(function (n) {
    return { nodeId: n.id, label: n.label, dimension: n.dimension, mastery: state.nodes[n.id] };
  }).filter(function (x) { return x.mastery < limit; }).sort(function (a, b) { return a.mastery - b.mastery; });
}

// 针对薄弱知识点生成复习任务与拓展学习内容
function reviewTasks(db, studentId) {
  const weak = weakNodes(db, studentId, 0.6);
  return weak.slice(0, 5).map(function (node) {
    const dim = DIMENSIONS.find(function (d) { return d.key === node.dimension; });
    return {
      nodeId: node.nodeId, label: node.label, dimensionLabel: dim ? dim.label : node.dimension,
      current: node.mastery, target: "掌握度提升至0.60以上",
      action: "复习“" + node.label + "”要点，并完成2道对比听辨题",
      extend: "在地图或知识图谱中查看与“" + node.label + "”关联的乐器、地域与非遗条目"
    };
  });
}

function studentReport(db, studentId) {
  const info = findStudent(db, studentId);
  if (!info) throw new Error("学生不存在：" + studentId);
  const state = ensureStudent(db, studentId);
  const attempts = (db.attempts || []).filter(function (a) { return a.studentId === studentId; });
  const dims = DIMENSIONS.map(function (d) {
    return { key: d.key, label: d.label, value: state.dimensions[d.key] };
  });
  const overall = round3(dims.reduce(function (s, d) { return s + d.value; }, 0) / dims.length);
  const trend = attempts.length >= 2 ? attempts[attempts.length - 1].score - attempts[0].score : 0;
  return {
    studentId: studentId, studentName: info.student.name, className: info.cls.name,
    overall: overall,
    dimensions: dims,
    weakNodes: weakNodes(db, studentId, 0.6),
    reviewTasks: reviewTasks(db, studentId),
    attemptCount: attempts.length,
    totalDuration: attempts.reduce(function (s, a) { return s + (a.durationSec || 0); }, 0),
    lastScore: attempts.length ? attempts[attempts.length - 1].score : 0,
    trend: trend
  };
}

function createAssignment(db, body) {
  const cls = (db.classes || []).find(function (c) { return c.id === body.classId; });
  if (!cls) throw new Error("班级不存在");
  if (!body.title || !String(body.title).trim()) throw new Error("任务标题不能为空");
  const types = ["作业", "专题考试", "课堂听辨竞赛"];
  const type = body.type || "作业";
  if (types.indexOf(type) < 0) throw new Error("任务类型无效：" + type);
  const assignment = {
    id: nextId("asg", db.assignments),
    classId: cls.id,
    className: cls.name,
    title: String(body.title).trim(),
    type: type,
    dueAt: body.dueAt || "",
    quizCount: Number(body.quizCount || 4),
    quizType: body.quizType || "all",
    createdAt: new Date().toISOString()
  };
  db.assignments = db.assignments || [];
  db.assignments.push(assignment);
  return assignment;
}

// 提交作业、专题考试或课堂听辨竞赛作答
function submitAssignment(db, body) {
  const assignment = (db.assignments || []).find(function (a) { return a.id === body.assignmentId; });
  if (!assignment) throw new Error("任务不存在");
  const cls = (db.classes || []).find(function (c) { return c.id === assignment.classId; });
  if (!cls) throw new Error("班级不存在");
  const student = cls.students.find(function (s) { return s.id === body.studentId; });
  if (!student) throw new Error("学生不在该班级");
  const itemIds = Array.isArray(body.itemIds) && body.itemIds.length ? body.itemIds : quiz.ITEM_BANK.map(function (i) { return i.id; });
  const recorded = recordAttempt(db, {
    studentId: student.id, assignmentId: assignment.id, answers: body.answers || {},
    itemIds: itemIds, durationSec: Number(body.durationSec || 0)
  });
  db.submissions = db.submissions || [];
  const submission = {
    id: nextId("sub", db.submissions),
    assignmentId: assignment.id, assignmentTitle: assignment.title, type: assignment.type,
    classId: cls.id, studentId: student.id, studentName: student.name,
    attemptId: recorded.attempt.id, score: recorded.result.score,
    correctCount: recorded.result.correctCount, total: recorded.result.total,
    durationSec: recorded.attempt.durationSec, weakNodes: recorded.result.weakNodes, at: recorded.attempt.at
  };
  db.submissions.push(submission);
  return { submission: submission, result: recorded.result, report: studentReport(db, student.id) };
}

function average(values) {
  if (!values.length) return 0;
  return round3(values.reduce(function (s, v) { return s + v; }, 0) / values.length);
}

// 班级学情报告：五维平均、薄弱知识点分布、学生档案与教学效果统计
function classReport(db, classId) {
  const cls = (db.classes || []).find(function (c) { return c.id === classId; });
  if (!cls) throw new Error("班级不存在");
  const subs = (db.submissions || []).filter(function (s) { return s.classId === cls.id; });
  const reports = cls.students.map(function (s) { return studentReport(db, s.id); });
  const active = reports.filter(function (r) { return r.attemptCount > 0; });
  const dimAverages = DIMENSIONS.map(function (d) {
    return { key: d.key, label: d.label, value: average(active.map(function (r) { return r.dimensions.find(function (x) { return x.key === d.key; }).value; })) };
  });
  const weakCount = {};
  active.forEach(function (r) {
    r.weakNodes.forEach(function (w) { weakCount[w.nodeId] = (weakCount[w.nodeId] || 0) + 1; });
  });
  const weakDistribution = Object.keys(weakCount).map(function (id) {
    return { nodeId: id, label: quiz.getNode(id).label, count: weakCount[id] };
  }).sort(function (a, b) { return b.count - a.count; });
  return {
    classId: cls.id, className: cls.name,
    studentCount: cls.students.length,
    submittedCount: active.length,
    completionRate: cls.students.length ? round3(active.length / cls.students.length) : 0,
    submissionCount: subs.length,
    avgOverall: average(active.map(function (r) { return r.overall; })),
    avgScore: average(active.map(function (r) { return r.lastScore; })),
    dimensionAverages: dimAverages,
    weakDistribution: weakDistribution,
    students: reports,
    teachingStats: {
      totalAttempts: (db.attempts || []).filter(function (a) { return cls.students.some(function (s) { return s.id === a.studentId; }); }).length,
      avgDuration: average(subs.map(function (s) { return s.durationSec || 0; })),
      competitionCount: subs.filter(function (s) { return s.type === "课堂听辨竞赛"; }).length,
      examCount: subs.filter(function (s) { return s.type === "专题考试"; }).length
    }
  };
}

module.exports = {
  DIMENSIONS: DIMENSIONS,
  PRIOR: PRIOR,
  updateMastery: updateMastery,
  initMastery: initMastery,
  recordAttempt: recordAttempt,
  weakNodes: weakNodes,
  reviewTasks: reviewTasks,
  studentReport: studentReport,
  createAssignment: createAssignment,
  submitAssignment: submitAssignment,
  classReport: classReport
};
