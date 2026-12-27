"use strict";

const instruments = require("./instruments");

const LAYERS = [
  { id: "region", name: "按地理区域" },
  { id: "instrument", name: "按乐器类别" },
  { id: "genre", name: "按音乐体裁" },
  { id: "era", name: "按历史时期" }
];

const REGIONS = [
  {
    id: "northwest", name: "西北地区", intro: "高原与丝路沿线，民歌高亢、梆子腔与花儿流行。",
    provinces: [
      {
        id: "shaanxi", name: "陕西", intro: "陕北高原、关中平原与陕南秦巴山区音乐风格差异明显，民歌、戏曲与器乐资源丰富。",
        topics: [
          { id: "t_sbmg", name: "陕北民歌", category: "民歌", heritage: "国家级非物质文化遗产", instruments: ["人声", "唢呐"], resources: ["r09"], desc: "包括信天游、小调与劳动号子，旋律高亢开阔，即兴性强。" },
          { id: "t_qinqiang", name: "秦腔", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡", "鼓"], resources: ["r10"], desc: "流行于西北的梆子腔剧种，唱腔高亢激越，以梆子击节。" },
          { id: "t_hualao", name: "华阴老腔", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "鼓"], resources: ["r11"], desc: "陕西华阴一带的传统说唱与戏曲形式，一人领唱众人帮腔。" },
          { id: "t_snmg", name: "陕南民歌", category: "民歌", heritage: "省级非物质文化遗产", instruments: ["人声"], resources: ["r12"], desc: "流行于汉中、安康、商洛等地的民歌，旋律舒展，与劳动号子联系紧密。" },
          { id: "t_handiao", name: "汉调桄桄", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡"], resources: [], desc: "流行于汉中一带的古老剧种，以梆子击节，唱腔兼具秦腔与汉调特点。" }
        ]
      },
      {
        id: "gansu", name: "甘肃", intro: "河西走廊与黄土高原交汇，花儿与陇剧为代表。",
        topics: [
          { id: "t_huaer", name: "花儿", category: "民歌", heritage: "人类非物质文化遗产代表作", instruments: ["人声"], resources: ["r17"], desc: "流行于甘青宁地区的山歌，高亢悠长，即兴对唱。" },
          { id: "t_longju", name: "陇剧", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡"], resources: [], desc: "甘肃地方戏曲剧种，唱腔吸收陇东道情特点。" }
        ]
      },
      {
        id: "xinjiang", name: "新疆", intro: "丝路要冲，木卡姆集歌、舞、乐于一体。",
        topics: [
          { id: "t_muqam", name: "十二木卡姆", category: "传统说唱", heritage: "人类非物质文化遗产代表作", instruments: ["人声", "鼓"], resources: ["r18"], desc: "维吾尔族大型综合艺术，包含歌、舞、乐与器乐间奏。" }
        ]
      }
    ]
  },
  {
    id: "southwest", name: "西南地区", intro: "多民族聚居，多声部民歌与特色吹管乐器集中。",
    provinces: [
      {
        id: "sichuan", name: "四川", intro: "川西高原与盆地并存，羌笛与羌族多声部民歌是重要文化标识。",
        topics: [
          { id: "t_qiangdi", name: "羌笛", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["羌笛"], resources: ["r08"], desc: "羌族双管吹奏乐器，音色清越苍凉，常用于独奏与民歌伴奏。" },
          { id: "t_qiangsong", name: "羌族多声部民歌", category: "民歌", heritage: "国家级非物质文化遗产", instruments: ["人声"], resources: ["r16"], desc: "羌族民间多声部演唱形式，与羌笛共同构成羌族音乐文化标识。" },
          { id: "t_chuanju", name: "川剧", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "鼓"], resources: [], desc: "流行于四川及周边地区的戏曲剧种，高腔与帮腔特色鲜明。" }
        ]
      },
      {
        id: "yunnan", name: "云南", intro: "民族众多，葫芦丝与傣族民歌广为流传。",
        topics: [
          { id: "t_hulusi", name: "葫芦丝音乐", category: "民族器乐", heritage: "地方非物质文化遗产", instruments: ["葫芦丝"], resources: ["r07"], desc: "葫芦丝音色柔和圆润，常用于独奏与民歌伴奏。" },
          { id: "t_daige", name: "傣族民歌", category: "民歌", heritage: "省级非物质文化遗产", instruments: ["人声", "葫芦丝"], resources: [], desc: "旋律柔美，与水文化、节庆活动联系紧密。" }
        ]
      },
      {
        id: "guizhou", name: "贵州", intro: "山地多民族聚居，侗族大歌等多声部民歌闻名。",
        topics: [
          { id: "t_dongge", name: "侗族大歌", category: "民歌", heritage: "人类非物质文化遗产代表作", instruments: ["人声"], resources: ["r15"], desc: "无指挥无伴奏的多声部民间合唱，模拟自然声响。" },
          { id: "t_miaoge", name: "苗族飞歌", category: "民歌", heritage: "国家级非物质文化遗产", instruments: ["人声"], resources: [], desc: "苗族山歌，音调高亢，节奏自由。" }
        ]
      }
    ]
  },
  {
    id: "north", name: "华北地区", intro: "草原与黄土高原相接，长调、马头琴与梆子腔剧种集中。",
    provinces: [
      {
        id: "neimenggu", name: "内蒙古", intro: "草原音乐文化代表，长调、马头琴与短调民歌并称。",
        topics: [
          { id: "t_changdiao", name: "蒙古族长调", category: "民歌", heritage: "人类非物质文化遗产代表作", instruments: ["人声", "马头琴"], resources: ["r13"], desc: "节奏自由、装饰音丰富，常以马头琴伴奏。" },
          { id: "t_morin", name: "马头琴音乐", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["马头琴"], resources: ["r06"], desc: "马头琴音色低沉浑厚，适合表现草原气象。" },
          { id: "t_duandiao", name: "蒙古族短调", category: "民歌", heritage: "国家级非物质文化遗产", instruments: ["人声", "马头琴"], resources: [], desc: "节奏规整、结构短小，常伴随舞蹈与节庆活动。" }
        ]
      },
      {
        id: "shanxi", name: "山西", intro: "晋剧与民歌小调流行，梆子腔系统的重要区域。",
        topics: [
          { id: "t_jinju", name: "晋剧", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡", "鼓"], resources: ["r19"], desc: "山西地方戏曲剧种，唱腔婉转，以梆子击节。" },
          { id: "t_zuoquan", name: "左权开花调", category: "民歌", heritage: "国家级非物质文化遗产", instruments: ["人声"], resources: [], desc: "山西左权一带的山歌小调，歌词多以上下句对答展开。" }
        ]
      }
    ]
  },
  {
    id: "east", name: "华东地区", intro: "江南水乡与齐鲁大地，丝竹、戏曲与古筝艺术繁荣。",
    provinces: [
      {
        id: "shandong", name: "山东", intro: "唢呐与琴书流行，民间器乐传统深厚。",
        topics: [
          { id: "t_suona", name: "唢呐艺术", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["唢呐"], resources: ["r05"], desc: "唢呐音量宏大、技巧丰富，广泛用于民俗仪式与独奏。" },
          { id: "t_qinshu", name: "山东琴书", category: "传统说唱", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡"], resources: [], desc: "以唱为主、说唱结合的地方曲艺形式。" }
        ]
      },
      {
        id: "jiangsu", name: "江苏", intro: "江南丝竹、昆曲与二胡、琵琶艺术的重要传承地。",
        topics: [
          { id: "t_sizhu", name: "江南丝竹", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["笛子", "二胡", "琵琶"], resources: ["r14"], desc: "江南地区小型合奏乐种，乐器相互穿插、音色细腻。" },
          { id: "t_erhu", name: "二胡艺术", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["二胡"], resources: ["r01"], desc: "二胡音色接近人声，擅长歌唱性旋律与滑音、揉弦。" },
          { id: "t_pipa", name: "琵琶艺术", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["琵琶"], resources: ["r02"], desc: "琵琶流派纷呈，文曲细腻、武曲激昂。" },
          { id: "t_kunqu", name: "昆曲", category: "戏曲", heritage: "人类非物质文化遗产代表作", instruments: ["人声", "笛子"], resources: ["r20"], desc: "水磨腔细腻婉转，被誉为百戏之祖。" }
        ]
      },
      {
        id: "zhejiang", name: "浙江", intro: "越剧与古筝浙江筝派流行，丝竹与戏曲并盛。",
        topics: [
          { id: "t_yueju", name: "越剧", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡"], resources: ["r21"], desc: "流行于江南的戏曲剧种，唱腔清丽柔美。" },
          { id: "t_zheng", name: "古筝艺术", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["古筝"], resources: ["r03"], desc: "古筝流派众多，浙江筝派以清越细腻见长。" }
        ]
      }
    ]
  },
  {
    id: "south", name: "华南地区", intro: "岭南与湖湘，地方乐种与戏曲特色鲜明。",
    provinces: [
      {
        id: "hunan", name: "湖南", intro: "花鼓戏流行，载歌载舞、生活气息浓厚。",
        topics: [
          { id: "t_huagu", name: "花鼓戏", category: "戏曲", heritage: "国家级非物质文化遗产", instruments: ["人声", "二胡", "鼓"], resources: ["r22"], desc: "湖南花鼓戏代表剧目载歌载舞，唱腔明快。" }
        ]
      },
      {
        id: "guangdong", name: "广东", intro: "广东音乐与粤剧构成岭南音乐文化代表。",
        topics: [
          { id: "t_guangyue", name: "广东音乐", category: "民族器乐", heritage: "国家级非物质文化遗产", instruments: ["二胡", "琵琶"], resources: ["r23"], desc: "以高胡领奏的地方乐种，旋律流畅、节奏明快。" },
          { id: "t_yueju2", name: "粤剧", category: "戏曲", heritage: "人类非物质文化遗产代表作", instruments: ["人声", "二胡"], resources: [], desc: "流行于粤语地区的戏曲剧种，唱腔丰富。" }
        ]
      }
    ]
  }
];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function resourceDetails(ids) {
  return (ids || []).map(function (id) {
    return instruments.RESOURCES.find(function (r) { return r.id === id; });
  }).filter(Boolean);
}

// 返回地区树概要（用于地图导航）
function listRegions() {
  return REGIONS.map(function (region) {
    return {
      id: region.id, name: region.name, intro: region.intro,
      provinces: region.provinces.map(function (p) {
        const resCount = p.topics.reduce(function (s, t) { return s + t.resources.length; }, 0);
        return { id: p.id, name: p.name, topicCount: p.topics.length, resourceCount: resCount, intro: p.intro };
      })
    };
  });
}

function getProvince(id) {
  for (const region of REGIONS) {
    const found = region.provinces.find(function (p) { return p.id === id; });
    if (found) {
      return {
        id: found.id, name: found.name, intro: found.intro, regionId: region.id, regionName: region.name,
        topics: found.topics.map(function (t) {
          return Object.assign({}, t, { resourceDetails: resourceDetails(t.resources), provinceId: found.id, provinceName: found.name });
        })
      };
    }
  }
  throw new Error("地区不存在：" + id);
}

// 按区域、乐器类别、音乐体裁或历史时期切换地图图层
function query(layer, filter) {
  const layerId = layer || "region";
  if (!LAYERS.some(function (l) { return l.id === layerId; })) throw new Error("地图图层不存在：" + layerId);
  if (layerId === "region") {
    return { layer: "region", layerName: "按地理区域", regions: listRegions() };
  }
  const groups = {};
  REGIONS.forEach(function (region) {
    region.provinces.forEach(function (p) {
      p.topics.forEach(function (t) {
        let key = "";
        let name = "";
        if (layerId === "instrument") {
          key = (filter && filter !== "全部") ? filter : "全部乐器";
          if (filter && filter !== "全部") {
            const hit = t.instruments.indexOf(filter) >= 0;
            if (!hit) return;
          } else {
            key = t.instruments[0];
            name = t.instruments[0] + "类";
          }
        } else if (layerId === "genre") {
          key = t.category;
          name = t.category;
        } else if (layerId === "era") {
          const first = resourceDetails(t.resources)[0];
          const era = first ? first.era : "传统";
          key = era;
          name = era + "时期";
        }
        if (!groups[key]) groups[key] = { key: key, name: name || key, topics: [] };
        groups[key].topics.push({
          topicId: t.id, name: t.name, category: t.category, heritage: t.heritage,
          provinceId: p.id, provinceName: p.name, regionName: region.name,
          resources: t.resources.slice()
        });
      });
    });
  });
  return { layer: layerId, layerName: (LAYERS.find(function (l) { return l.id === layerId; }) || {}).name, groups: Object.values(groups) };
}

// 两个地区的专题对比
function compare(aId, bId) {
  const a = getProvince(aId);
  const b = getProvince(bId);
  function summary(p) {
    const categories = [];
    const instrumentsSet = [];
    let heritageCount = 0;
    p.topics.forEach(function (t) {
      if (categories.indexOf(t.category) < 0) categories.push(t.category);
      if (/非物质文化遗产/.test(t.heritage)) heritageCount += 1;
      t.instruments.forEach(function (ins) { if (instrumentsSet.indexOf(ins) < 0) instrumentsSet.push(ins); });
    });
    return {
      province: p.name, region: p.regionName,
      topics: p.topics.map(function (t) { return t.name; }).join("、"),
      categories: categories.join("、"),
      instruments: instrumentsSet.join("、"),
      heritageCount: heritageCount,
      resourceCount: p.topics.reduce(function (s, t) { return s + t.resources.length; }, 0),
      style: p.intro
    };
  }
  const left = summary(a);
  const right = summary(b);
  return {
    left: left, right: right,
    rows: [
      { item: "所属区域", left: left.region, right: right.region },
      { item: "代表性专题", left: left.topics, right: right.topics },
      { item: "主要体裁", left: left.categories, right: right.categories },
      { item: "代表乐器与人声", left: left.instruments, right: right.instruments },
      { item: "非遗相关专题数", left: String(left.heritageCount), right: String(right.heritageCount) },
      { item: "示范音乐资源数", left: String(left.resourceCount), right: String(right.resourceCount) },
      { item: "风格特点", left: left.style, right: right.style }
    ]
  };
}

function findTopic(topicId) {
  for (const region of REGIONS) {
    for (const p of region.provinces) {
      const t = p.topics.find(function (x) { return x.id === topicId; });
      if (t) return { region: region.name, province: p.name, provinceId: p.id, topic: t, resources: resourceDetails(t.resources) };
    }
  }
  throw new Error("专题不存在：" + topicId);
}

function stats() {
  let provinceCount = 0;
  let topicCount = 0;
  let heritageCount = 0;
  REGIONS.forEach(function (r) {
    provinceCount += r.provinces.length;
    r.provinces.forEach(function (p) {
      topicCount += p.topics.length;
      p.topics.forEach(function (t) { if (/非物质文化遗产/.test(t.heritage)) heritageCount += 1; });
    });
  });
  return {
    regionCount: REGIONS.length, provinceCount: provinceCount, topicCount: topicCount,
    heritageTopicCount: heritageCount, resourceCount: instruments.RESOURCES.length,
    layerCount: LAYERS.length
  };
}

module.exports = {
  LAYERS: LAYERS,
  REGIONS: REGIONS,
  listRegions: listRegions,
  getProvince: getProvince,
  query: query,
  compare: compare,
  findTopic: findTopic,
  stats: stats
};
