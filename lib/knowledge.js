"use strict";

const SOURCE_HERITAGE = "国家级非物质文化遗产代表性项目名录（公开信息）";
const SOURCE_TEACHING = "项目组根据公开音乐常识整理（教学参考）";
const SOURCE_BOOK = "《中国传统音乐概论》教学参考";
const SOURCE_HISTORY = "《乐府杂录》等音乐史料（教学参考）";

const ENTITIES = [
  // 乐器
  { id: "ins_erhu", name: "二胡", type: "乐器", desc: "拉弦乐器，音色柔和深沉，接近人声，擅长滑音与揉弦。", source: SOURCE_TEACHING },
  { id: "ins_pipa", name: "琵琶", type: "乐器", desc: "弹拨乐器，颗粒清晰，轮指可形成持续音响。", source: SOURCE_TEACHING },
  { id: "ins_guzheng", name: "古筝", type: "乐器", desc: "弹拨乐器，音色明亮清越，余音悠长。", source: SOURCE_TEACHING },
  { id: "ins_dizi", name: "笛子", type: "乐器", desc: "竹制吹管乐器，清脆嘹亮，装饰音丰富。", source: SOURCE_TEACHING },
  { id: "ins_suona", name: "唢呐", type: "乐器", desc: "吹管乐器，高亢明亮、音量宏大，常用于民俗仪式与戏曲伴奏。", source: SOURCE_TEACHING },
  { id: "ins_morin", name: "马头琴", type: "乐器", desc: "蒙古族拉弦乐器，音色低沉浑厚。", source: SOURCE_TEACHING },
  { id: "ins_hulusi", name: "葫芦丝", type: "乐器", desc: "云南少数民族吹管乐器，音色柔和圆润。", source: SOURCE_TEACHING },
  { id: "ins_qiangdi", name: "羌笛", type: "乐器", desc: "羌族双管吹奏乐器，音色清越苍凉。", source: SOURCE_HERITAGE },
  // 作品
  { id: "wk_erquan", name: "二泉映月", type: "作品", desc: "二胡名曲，旋律深沉，常用于讲解二胡滑音与揉弦。", source: SOURCE_TEACHING },
  { id: "wk_shimian", name: "十面埋伏", type: "作品", desc: "琵琶武曲代表，以轮指、扫拂等技法表现激烈场面。", source: SOURCE_TEACHING },
  { id: "wk_gaoshan", name: "高山流水", type: "作品", desc: "古筝传统名曲，浙江筝派与山东筝派均有传谱。", source: SOURCE_TEACHING },
  { id: "wk_mumin", name: "牧民新歌", type: "作品", desc: "笛子名曲，表现草原牧民生活情景。", source: SOURCE_TEACHING },
  { id: "wk_bainiao", name: "百鸟朝凤", type: "作品", desc: "唢呐传统名曲，以模拟鸟鸣的华彩段落著称。", source: SOURCE_TEACHING },
  { id: "wk_wamma", name: "万马奔腾", type: "作品", desc: "马头琴代表作，表现草原奔马气象。", source: SOURCE_TEACHING },
  { id: "wk_yueguang", name: "月光下的凤尾竹", type: "作品", desc: "葫芦丝代表曲目，旋律柔美。", source: SOURCE_TEACHING },
  { id: "wk_qiangdi", name: "羌笛折柳（教学示例）", type: "作品", desc: "以羌笛双管音色与颤音为原型的教学示例片段。", source: SOURCE_TEACHING },
  // 流派与乐种
  { id: "gn_sbmg", name: "陕北民歌", type: "流派", desc: "包括信天游、小调与劳动号子，旋律高亢开阔。", source: SOURCE_HERITAGE },
  { id: "gn_qinqiang", name: "秦腔", type: "流派", desc: "流行于西北的梆子腔剧种，唱腔高亢激越。", source: SOURCE_HERITAGE },
  { id: "gn_hualao", name: "华阴老腔", type: "流派", desc: "陕西华阴一带的传统说唱与戏曲形式。", source: SOURCE_HERITAGE },
  { id: "gn_snmg", name: "陕南民歌", type: "流派", desc: "流行于汉中、安康、商洛等地的民歌，旋律舒展。", source: SOURCE_HERITAGE },
  { id: "gn_jiangnan", name: "江南丝竹", type: "流派", desc: "江南地区小型合奏乐种，乐器相互穿插。", source: SOURCE_HERITAGE },
  { id: "gn_changdiao", name: "蒙古族长调民歌", type: "流派", desc: "节奏自由、装饰音丰富的草原民歌。", source: SOURCE_HERITAGE },
  { id: "gn_dongge", name: "侗族大歌", type: "流派", desc: "无指挥无伴奏的多声部民间合唱。", source: SOURCE_HERITAGE },
  { id: "gn_qiangsong", name: "羌族多声部民歌", type: "流派", desc: "羌族民间多声部演唱形式。", source: SOURCE_HERITAGE },
  { id: "gn_huar", name: "花儿", type: "流派", desc: "流行于甘青宁地区的山歌，高亢悠长，即兴对唱。", source: SOURCE_HERITAGE },
  // 区域
  { id: "rg_shaanxi", name: "陕西", type: "区域", desc: "陕北高原、关中平原与陕南秦巴山区音乐风格差异明显。", source: SOURCE_TEACHING },
  { id: "rg_jiangsu", name: "江苏", type: "区域", desc: "江南丝竹、昆曲与二胡、琵琶艺术的重要传承地。", source: SOURCE_TEACHING },
  { id: "rg_zhejiang", name: "浙江", type: "区域", desc: "越剧与古筝浙江筝派流行。", source: SOURCE_TEACHING },
  { id: "rg_neimenggu", name: "内蒙古", type: "区域", desc: "草原音乐文化代表，长调、马头琴与短调民歌并称。", source: SOURCE_TEACHING },
  { id: "rg_shandong", name: "山东", type: "区域", desc: "唢呐与琴书流行，民间器乐传统深厚。", source: SOURCE_TEACHING },
  { id: "rg_sichuan", name: "四川", type: "区域", desc: "羌笛与羌族多声部民歌是重要文化标识。", source: SOURCE_TEACHING },
  { id: "rg_yunnan", name: "云南", type: "区域", desc: "民族众多，葫芦丝与傣族民歌广为流传。", source: SOURCE_TEACHING },
  { id: "rg_guizhou", name: "贵州", type: "区域", desc: "山地多民族聚居，侗族大歌等多声部民歌闻名。", source: SOURCE_TEACHING },
  { id: "rg_gansu", name: "甘肃", type: "区域", desc: "河西走廊与黄土高原交汇，花儿为代表。", source: SOURCE_TEACHING },
  // 非遗项目
  { id: "hc_erhu", name: "二胡艺术", type: "非遗", desc: "国家级非物质文化遗产代表性项目。", source: SOURCE_HERITAGE },
  { id: "hc_qinqiang", name: "秦腔", type: "非遗", desc: "国家级非物质文化遗产代表性项目。", source: SOURCE_HERITAGE },
  { id: "hc_qiangdi", name: "羌笛演奏及制作技艺", type: "非遗", desc: "国家级非物质文化遗产代表性项目。", source: SOURCE_HERITAGE },
  { id: "hc_morin", name: "蒙古族马头琴音乐", type: "非遗", desc: "国家级非物质文化遗产代表性项目。", source: SOURCE_HERITAGE },
  { id: "hc_dongge", name: "侗族大歌", type: "非遗", desc: "人类非物质文化遗产代表作。", source: SOURCE_HERITAGE },
  { id: "hc_jiangnan", name: "江南丝竹", type: "非遗", desc: "国家级非物质文化遗产代表性项目。", source: SOURCE_HERITAGE },
  { id: "hc_changdiao", name: "蒙古族长调民歌", type: "非遗", desc: "人类非物质文化遗产代表作。", source: SOURCE_HERITAGE },
  // 民俗
  { id: "cu_nadam", name: "那达慕", type: "民俗", desc: "蒙古族传统节庆活动，常伴长调、马头琴与歌舞。", source: SOURCE_TEACHING },
  { id: "cu_qiangnian", name: "羌年", type: "民俗", desc: "羌族传统年节，伴有民歌、羌笛与羊皮鼓。", source: SOURCE_TEACHING },
  // 传承人与文献
  { id: "ih_abing", name: "华彦钧（阿炳）", type: "传承人", desc: "民间音乐家，二胡名曲《二泉映月》的创作者。", source: SOURCE_TEACHING },
  { id: "ih_qiangdi", name: "羌笛传承人群体", type: "传承人", desc: "四川羌族地区从事羌笛制作与演奏的传承群体。", source: SOURCE_HERITAGE },
  { id: "lit_zgct", name: "《中国传统音乐概论》", type: "文献", desc: "中国传统音乐教学参考教材。", source: SOURCE_BOOK },
  { id: "lit_yuefu", name: "《乐府杂录》", type: "文献", desc: "唐代段安节所撰音乐史料，常用于了解唐代乐器与乐部。", source: SOURCE_HISTORY }
];

const RELATIONS = [
  { from: "wk_erquan", to: "ins_erhu", rel: "演奏乐器" },
  { from: "wk_erquan", to: "rg_jiangsu", rel: "流行区域" },
  { from: "wk_erquan", to: "ih_abing", rel: "创作者" },
  { from: "ins_erhu", to: "rg_jiangsu", rel: "流行区域" },
  { from: "ins_erhu", to: "hc_erhu", rel: "列入非遗" },
  { from: "hc_erhu", to: "rg_jiangsu", rel: "流布区域" },
  { from: "wk_shimian", to: "ins_pipa", rel: "演奏乐器" },
  { from: "wk_shimian", to: "rg_jiangsu", rel: "流行区域" },
  { from: "ins_pipa", to: "rg_jiangsu", rel: "流行区域" },
  { from: "wk_gaoshan", to: "ins_guzheng", rel: "演奏乐器" },
  { from: "wk_gaoshan", to: "rg_zhejiang", rel: "流行区域" },
  { from: "ins_guzheng", to: "rg_zhejiang", rel: "流行区域" },
  { from: "wk_mumin", to: "ins_dizi", rel: "演奏乐器" },
  { from: "wk_mumin", to: "rg_neimenggu", rel: "流行区域" },
  { from: "ins_dizi", to: "rg_neimenggu", rel: "流行区域" },
  { from: "ins_dizi", to: "gn_jiangnan", rel: "常用于乐种" },
  { from: "wk_bainiao", to: "ins_suona", rel: "演奏乐器" },
  { from: "wk_bainiao", to: "rg_shandong", rel: "流行区域" },
  { from: "ins_suona", to: "rg_shandong", rel: "流行区域" },
  { from: "wk_wamma", to: "ins_morin", rel: "演奏乐器" },
  { from: "wk_wamma", to: "rg_neimenggu", rel: "流行区域" },
  { from: "ins_morin", to: "rg_neimenggu", rel: "流行区域" },
  { from: "ins_morin", to: "hc_morin", rel: "列入非遗" },
  { from: "ins_morin", to: "gn_changdiao", rel: "常用于乐种" },
  { from: "wk_yueguang", to: "ins_hulusi", rel: "演奏乐器" },
  { from: "wk_yueguang", to: "rg_yunnan", rel: "流行区域" },
  { from: "ins_hulusi", to: "rg_yunnan", rel: "流行区域" },
  { from: "wk_qiangdi", to: "ins_qiangdi", rel: "演奏乐器" },
  { from: "wk_qiangdi", to: "rg_sichuan", rel: "流行区域" },
  { from: "ins_qiangdi", to: "rg_sichuan", rel: "流行区域" },
  { from: "ins_qiangdi", to: "hc_qiangdi", rel: "列入非遗" },
  { from: "ins_qiangdi", to: "gn_qiangsong", rel: "常用于乐种" },
  { from: "gn_qiangsong", to: "rg_sichuan", rel: "流行区域" },
  { from: "gn_qiangsong", to: "cu_qiangnian", rel: "关联民俗" },
  { from: "ins_qiangdi", to: "cu_qiangnian", rel: "关联民俗" },
  { from: "hc_qiangdi", to: "ih_qiangdi", rel: "传承主体" },
  { from: "gn_sbmg", to: "rg_shaanxi", rel: "流行区域" },
  { from: "gn_qinqiang", to: "rg_shaanxi", rel: "流行区域" },
  { from: "gn_qinqiang", to: "hc_qinqiang", rel: "列入非遗" },
  { from: "gn_hualao", to: "rg_shaanxi", rel: "流行区域" },
  { from: "gn_snmg", to: "rg_shaanxi", rel: "流行区域" },
  { from: "gn_huar", to: "rg_gansu", rel: "流行区域" },
  { from: "gn_jiangnan", to: "rg_jiangsu", rel: "流行区域" },
  { from: "gn_jiangnan", to: "hc_jiangnan", rel: "列入非遗" },
  { from: "gn_changdiao", to: "rg_neimenggu", rel: "流行区域" },
  { from: "gn_changdiao", to: "hc_changdiao", rel: "列入非遗" },
  { from: "gn_changdiao", to: "cu_nadam", rel: "关联民俗" },
  { from: "ins_morin", to: "cu_nadam", rel: "关联民俗" },
  { from: "gn_dongge", to: "rg_guizhou", rel: "流行区域" },
  { from: "gn_dongge", to: "hc_dongge", rel: "列入非遗" },
  { from: "lit_yuefu", to: "ins_qiangdi", rel: "记载参考" },
  { from: "lit_zgct", to: "gn_sbmg", rel: "收录参考" },
  { from: "lit_zgct", to: "gn_dongge", rel: "收录参考" },
  { from: "lit_zgct", to: "ins_erhu", rel: "收录参考" }
];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function getEntity(id) {
  const entity = ENTITIES.find(function (e) { return e.id === id; });
  if (!entity) throw new Error("知识图谱实体不存在：" + id);
  return entity;
}

function graphData() {
  return {
    nodes: ENTITIES.map(function (e) { return { id: e.id, name: e.name, type: e.type }; }),
    links: RELATIONS.map(function (r) { return { source: r.from, target: r.to, rel: r.rel }; })
  };
}

function listEntities(type) {
  const list = type ? ENTITIES.filter(function (e) { return e.type === type; }) : ENTITIES;
  return list.map(function (e) { return { id: e.id, name: e.name, type: e.type, desc: e.desc, source: e.source }; });
}

function neighbors(id) {
  getEntity(id);
  const relations = [];
  RELATIONS.forEach(function (r) {
    if (r.from === id) {
      const other = getEntity(r.to);
      relations.push({ rel: r.rel, direction: "out", other: { id: other.id, name: other.name, type: other.type } });
    } else if (r.to === id) {
      const other = getEntity(r.from);
      relations.push({ rel: r.rel, direction: "in", other: { id: other.id, name: other.name, type: other.type } });
    }
  });
  return relations;
}

// 广度优先搜索两个实体之间的关联路径
function findPath(fromId, toId) {
  getEntity(fromId);
  getEntity(toId);
  if (fromId === toId) return { found: true, hops: 0, nodes: [getEntity(fromId)], steps: [] };
  const adjacency = {};
  ENTITIES.forEach(function (e) { adjacency[e.id] = []; });
  RELATIONS.forEach(function (r) {
    adjacency[r.from].push({ to: r.to, rel: r.rel, direction: "正向" });
    adjacency[r.to].push({ to: r.from, rel: r.rel, direction: "反向" });
  });
  const queue = [fromId];
  const visited = {};
  visited[fromId] = { prev: null, step: null };
  while (queue.length) {
    const current = queue.shift();
    for (const edge of adjacency[current]) {
      if (visited[edge.to]) continue;
      visited[edge.to] = { prev: current, step: { from: current, to: edge.to, rel: edge.rel, direction: edge.direction } };
      if (edge.to === toId) {
        const steps = [];
        let cursor = toId;
        while (visited[cursor].prev !== null) {
          steps.unshift(visited[cursor].step);
          cursor = visited[cursor].prev;
        }
        return {
          found: true, hops: steps.length,
          nodes: [fromId].concat(steps.map(function (s) { return s.to; })).map(getEntity),
          steps: steps.map(function (s) {
            return { from: getEntity(s.from).name, fromId: s.from, rel: s.rel, direction: s.direction, to: getEntity(s.to).name, toId: s.to };
          })
        };
      }
      queue.push(edge.to);
    }
  }
  return { found: false, hops: -1, nodes: [], steps: [] };
}

// 由某实体出发的1–2跳溯源路径与出处
function traceEntity(id) {
  const entity = getEntity(id);
  const paths = [];
  const sources = [entity.source];
  const firstEdges = RELATIONS.filter(function (r) { return r.from === id; });
  firstEdges.forEach(function (r1) {
    const mid = getEntity(r1.to);
    if (sources.indexOf(mid.source) < 0) sources.push(mid.source);
    paths.push({ title: entity.name + " —" + r1.rel + "→ " + mid.name, steps: [{ from: entity.name, to: mid.name, rel: r1.rel }], sources: [entity.source, mid.source] });
    const secondEdges = RELATIONS.filter(function (r) { return r.from === r1.to; });
    secondEdges.forEach(function (r2) {
      const end = getEntity(r2.to);
      if (sources.indexOf(end.source) < 0) sources.push(end.source);
      paths.push({
        title: entity.name + " —" + r1.rel + "→ " + mid.name + " —" + r2.rel + "→ " + end.name,
        steps: [{ from: entity.name, to: mid.name, rel: r1.rel }, { from: mid.name, to: end.name, rel: r2.rel }],
        sources: [entity.source, mid.source, end.source]
      });
    });
  });
  return { entity: entity, paths: paths.slice(0, 12), totalPaths: paths.length, sources: sources };
}

function search(keyword) {
  const key = String(keyword || "").trim();
  if (!key) return [];
  return ENTITIES.filter(function (e) { return e.name.indexOf(key) >= 0 || e.desc.indexOf(key) >= 0 || e.type === key; })
    .map(function (e) { return { id: e.id, name: e.name, type: e.type, desc: e.desc, source: e.source }; });
}

function stats() {
  const byType = {};
  ENTITIES.forEach(function (e) { byType[e.type] = (byType[e.type] || 0) + 1; });
  const relTypes = {};
  RELATIONS.forEach(function (r) { relTypes[r.rel] = (relTypes[r.rel] || 0) + 1; });
  return { entityCount: ENTITIES.length, relationCount: RELATIONS.length, byType: byType, relTypes: relTypes, sourceCount: new Set(ENTITIES.map(function (e) { return e.source; })).size };
}

module.exports = {
  ENTITIES: ENTITIES,
  RELATIONS: RELATIONS,
  getEntity: getEntity,
  graphData: graphData,
  listEntities: listEntities,
  neighbors: neighbors,
  findPath: findPath,
  traceEntity: traceEntity,
  search: search,
  stats: stats
};
