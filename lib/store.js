"use strict";

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

// 首启样本：合成班级、实训任务与陕南/汉中地方音乐采集记录
function defaultData() {
  const students = [];
  for (let i = 1; i <= 12; i++) {
    const no = i < 10 ? "0" + i : String(i);
    students.push({ id: "stu_" + no, name: "学生" + no });
  }
  const fieldwork = [
    {
      id: "fw_01", title: "陕南民歌《汉江号子》现场录音", region: "陕西安康", category: "民歌",
      collector: "音乐学2301班 采风小组", date: "2026-12-10", location: "安康汉江沿岸（经授权记录）",
      description: "船工号子现场录音与演唱说明，记录号子节奏与劳动动作的配合关系。",
      mediaNote: "录音1段（约2分钟），经演唱者口头授权用于教学。", keywords: ["陕南民歌", "号子", "汉江"],
      status: "approved", reviewer: "指导教师", reviewComment: "资料完整，纳入陕南民歌专题。",
      resourceId: "res_01", createdAt: "2026-12-10T09:00:00.000Z", reviewedAt: "2026-12-11T09:00:00.000Z", similar: []
    },
    {
      id: "fw_02", title: "汉调桄桄唱腔与伴奏录音", region: "陕西汉中", category: "戏曲",
      collector: "音乐学2301班 采风小组", date: "2026-12-12", location: "汉中市汉台区（经授权记录）",
      description: "汉调桄桄经典唱段与梆子伴奏录音，用于课堂赏析与剧种对比。",
      mediaNote: "录音2段（约4分钟），已取得演出团体教学使用许可。", keywords: ["汉调桄桄", "戏曲", "汉中"],
      status: "approved", reviewer: "指导教师", reviewComment: "剧种信息清楚，纳入汉调桄桄专题。",
      resourceId: "res_02", createdAt: "2026-12-12T09:00:00.000Z", reviewedAt: "2026-12-13T09:00:00.000Z", similar: []
    },
    {
      id: "fw_03", title: "镇巴民歌《巴山背二哥》口述与录音", region: "陕西镇巴", category: "民歌",
      collector: "音乐学2301班 采风小组", date: "2026-12-14", location: "汉中市镇巴县（经授权记录）",
      description: "镇巴民歌演唱录音与老艺人访谈整理，包含劳动生活背景介绍。",
      mediaNote: "录音1段（约3分钟）与访谈文字整理稿。", keywords: ["镇巴民歌", "陕南民歌", "背二哥"],
      status: "approved", reviewer: "指导教师", reviewComment: "口述资料翔实，纳入镇巴民歌专题。",
      resourceId: "res_03", createdAt: "2026-12-14T09:00:00.000Z", reviewedAt: "2026-12-15T09:00:00.000Z", similar: []
    },
    {
      id: "fw_04", title: "汉中地方戏曲老艺人访谈记录", region: "陕西汉中", category: "戏曲",
      collector: "音乐学2301班 采风小组", date: "2026-12-16", location: "汉中市南郑区（经授权记录）",
      description: "老艺人口述地方戏曲班社历史与唱腔特点，待整理审核。",
      mediaNote: "访谈文字稿与现场照片说明（未上传原始照片）。", keywords: ["汉中地方戏曲", "戏曲", "访谈"],
      status: "pending", reviewer: "", reviewComment: "",
      createdAt: "2026-12-16T09:00:00.000Z", similar: []
    }
  ];
  const resources = [
    {
      id: "res_01", title: "陕南民歌《汉江号子》现场录音", region: "陕西安康", category: "民歌", topic: "陕南民歌",
      summary: "船工号子现场录音与演唱说明，记录号子节奏与劳动动作的配合关系。",
      keywords: ["陕南民歌", "号子", "汉江"], source: "田野采集审核入库", recordId: "fw_01", createdAt: "2026-12-11T09:00:00.000Z"
    },
    {
      id: "res_02", title: "汉调桄桄唱腔与伴奏录音", region: "陕西汉中", category: "戏曲", topic: "汉调桄桄",
      summary: "汉调桄桄经典唱段与梆子伴奏录音，用于课堂赏析与剧种对比。",
      keywords: ["汉调桄桄", "戏曲", "汉中"], source: "田野采集审核入库", recordId: "fw_02", createdAt: "2026-12-13T09:00:00.000Z"
    },
    {
      id: "res_03", title: "镇巴民歌《巴山背二哥》口述与录音", region: "陕西镇巴", category: "民歌", topic: "镇巴民歌",
      summary: "镇巴民歌演唱录音与老艺人访谈整理，包含劳动生活背景介绍。",
      keywords: ["镇巴民歌", "陕南民歌", "背二哥"], source: "田野采集审核入库", recordId: "fw_03", createdAt: "2026-12-15T09:00:00.000Z"
    }
  ];
  return {
    classes: [{ id: "cls_01", name: "音乐学2301班", students: students, createdAt: "2026-12-27T08:00:00.000Z" }],
    assignments: [{
      id: "asg_01", classId: "cls_01", className: "音乐学2301班", title: "民族乐器音色听辨专题练习",
      type: "作业", dueAt: "2026-12-31", quizCount: 4, quizType: "all", createdAt: "2026-12-27T08:00:00.000Z"
    }],
    masteries: {},
    attempts: [],
    submissions: [],
    fieldwork: fieldwork,
    resources: resources
  };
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

function load() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const seed = defaultData();
    save(seed);
    return seed;
  }
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  db.classes = db.classes || [];
  db.assignments = db.assignments || [];
  db.masteries = db.masteries || {};
  db.attempts = db.attempts || [];
  db.submissions = db.submissions || [];
  db.fieldwork = db.fieldwork || [];
  db.resources = db.resources || [];
  return db;
}

function save(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
}

module.exports = {
  DB_PATH: DB_PATH,
  defaultData: defaultData,
  nextId: nextId,
  load: load,
  save: save
};
