"use strict";

// 民族乐器与人声典型特征档案（质心Hz、过零率/秒、起音密度/秒、频谱平坦度、主频中位数Hz）
const INSTRUMENTS = [
  {
    name: "二胡", category: "拉弦乐器", region: "江苏、陕西等", synthKind: "erhu",
    target: { centroidHz: 1306, zcr: 877, onsetRate: 1.7, flatness: 0.51, pitchMedianHz: 438 },
    timbre: "音色柔和深沉，接近人声，擅长连贯歌唱性旋律", playing: "坐姿演奏，左手按弦右手运弓，常用滑音与揉弦",
    band: "中频为主，泛音丰富", description: "拉弦乐器代表，广泛用于独奏、合奏与戏曲伴奏。"
  },
  {
    name: "琵琶", category: "弹拨乐器", region: "江苏、浙江等", synthKind: "pipa",
    target: { centroidHz: 1152, zcr: 659, onsetRate: 5.0, flatness: 0.405, pitchMedianHz: 0 },
    timbre: "颗粒清晰、富有弹性，轮指可形成持续音响", playing: "竖抱演奏，左手按品位右手弹挑轮指",
    band: "中高频突出，瞬态明显", description: "弹拨乐器代表，常用于文曲与武曲独奏及合奏。"
  },
  {
    name: "古筝", category: "弹拨乐器", region: "山东、浙江等", synthKind: "guzheng",
    target: { centroidHz: 1121, zcr: 783, onsetRate: 2.5, flatness: 0.416, pitchMedianHz: 0 },
    timbre: "明亮清越、余音悠长，刮奏与摇指富有层次", playing: "平置演奏，右手拨弦左手按滑颤音",
    band: "中频至中高频", description: "弹拨乐器代表，常用于独奏、合奏与地方筝派传承。"
  },
  {
    name: "笛子", category: "吹管乐器", region: "内蒙古、陕西等", synthKind: "dizi",
    target: { centroidHz: 1457, zcr: 1759, onsetRate: 1.7, flatness: 0.43, pitchMedianHz: 875 },
    timbre: "清脆嘹亮、穿透力强，气息控制形成装饰音", playing: "横吹，手指按音孔，以气息与指法装饰旋律",
    band: "中高频", description: "竹制吹管乐器，广泛用于独奏、合奏与地方乐种。"
  },
  {
    name: "唢呐", category: "吹管乐器", region: "山东、陕西等", synthKind: "suona",
    target: { centroidHz: 1812, zcr: 1733, onsetRate: 1.7, flatness: 0.536, pitchMedianHz: 609 },
    timbre: "高亢明亮、音量宏大，泛音丰富", playing: "竖吹，双簧哨片发声，循环换气可奏长音",
    band: "中高频至高频", description: "吹管乐器，常用于民俗仪式、戏曲伴奏与独奏。"
  },
  {
    name: "马头琴", category: "拉弦乐器", region: "内蒙古", synthKind: "morin",
    target: { centroidHz: 675, zcr: 588, onsetRate: 1.7, flatness: 0.27, pitchMedianHz: 188 },
    timbre: "低沉浑厚、接近人声，泛音与滑音富有草原气息", playing: "坐姿演奏，琴箱置于两腿之间，左手按弦右手运弓",
    band: "低频至中频", description: "蒙古族拉弦乐器，用于长调与短调伴奏及独奏。"
  },
  {
    name: "葫芦丝", category: "吹管乐器", region: "云南", synthKind: "hulusi",
    target: { centroidHz: 1019, zcr: 1046, onsetRate: 1.7, flatness: 0.362, pitchMedianHz: 531 },
    timbre: "柔和圆润、略带鼻音，适合抒情旋律", playing: "竖吹，葫芦气室与三管配合发声",
    band: "中频", description: "云南少数民族吹管乐器，常用于民歌与独奏。"
  },
  {
    name: "羌笛", category: "吹管乐器", region: "四川", synthKind: "qiangdi",
    target: { centroidHz: 1682, zcr: 1473, onsetRate: 1.7, flatness: 0.527, pitchMedianHz: 719 },
    timbre: "清越苍凉、带有颤动感，双管并吹形成和音", playing: "竖吹双管，鼓腮换气，以颤音与滑音装饰",
    band: "中高频", description: "羌族传统吹管乐器，与羌族多声部民歌共同构成地域音乐特色。"
  },
  {
    name: "鼓", category: "打击乐器", region: "全国", synthKind: "drum",
    target: { centroidHz: 1673, zcr: 2118, onsetRate: 4.17, flatness: 0.766, pitchMedianHz: 0 },
    timbre: "冲击感强、低频共鸣与噪声成分明显", playing: "手持或置于架上，以鼓槌或手掌击奏",
    band: "低频与宽频噪声", description: "打击乐器，用于节庆、戏曲与合奏中稳定节拍。"
  },
  {
    name: "人声", category: "人声", region: "全国", synthKind: "voice",
    target: { centroidHz: 774, zcr: 439, onsetRate: 1.7, flatness: 0.31, pitchMedianHz: 219 },
    timbre: "以基频与共振峰为主，可独唱或分声部合唱", playing: "气息支持发声，结合咬字与装饰润腔",
    band: "低频至中频", description: "民歌、戏曲与说唱的主要承载方式，含独唱、对唱与多声部合唱。"
  }
];

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function distanceTo(profile, features) {
  const t = profile.target;
  const c = (features.centroidHz - t.centroidHz) / 1000;
  const z = (features.zcr - t.zcr) / 1000;
  const o = (features.onsetRate - t.onsetRate) / 5;
  const f = (features.flatness - t.flatness) / 1;
  let d = c * c + 0.8 * z * z + 0.6 * o * o + 0.8 * f * f;
  if (features.pitchMedianHz > 0 && t.pitchMedianHz > 0) {
    const p = (features.pitchMedianHz - t.pitchMedianHz) / 500;
    d += 0.7 * p * p;
  }
  return Math.sqrt(d);
}

// 按频谱质心、过零率、起音密度、平坦度与主频中位数匹配候选乐器
function classify(features) {
  if (!features || !isFinite(features.centroidHz)) throw new Error("缺少音频特征，无法识别");
  const scored = INSTRUMENTS.map(function (item) {
    const d = distanceTo(item, features);
    return { item: item, distance: round3(d), score: 1 / (1 + d) };
  }).sort(function (a, b) { return a.distance - b.distance; });
  const top = scored.slice(0, 3);
  const sum = top.reduce(function (s, x) { return s + x.score; }, 0);
  const candidates = top.map(function (x) {
    const item = x.item;
    return {
      name: item.name,
      category: item.category,
      confidence: round3(x.score / sum),
      distance: x.distance,
      timbre: item.timbre,
      basis: "频谱质心" + features.centroidHz + "Hz接近" + item.name + "典型值" + item.target.centroidHz + "Hz；过零率" + features.zcr + "/秒；起音密度" + features.onsetRate + "/秒"
    };
  });
  return { top: candidates[0].name, category: candidates[0].category, candidates: candidates };
}

function findInstrument(name) {
  const found = INSTRUMENTS.find(function (i) { return i.name === name; });
  if (!found) throw new Error("乐器档案不存在：" + name);
  return found;
}

// 示例音乐资源库（教学示例与代表性曲目）
const RESOURCES = [
  { id: "r01", title: "二泉映月", province: "陕西", regionId: "shaanxi", instrument: "二胡", genre: "民族器乐", category: "民族器乐", era: "近现代", heritage: "二胡艺术（国家级非遗代表性项目）", synthKind: "erhu", story: "民间音乐家华彦钧（阿炳）创作的二胡名曲，旋律深沉，常作为二胡音色与滑音、揉弦教学的听赏材料。" },
  { id: "r02", title: "十面埋伏", province: "江苏", regionId: "jiangsu", instrument: "琵琶", genre: "民族器乐", category: "民族器乐", era: "传统", heritage: "琵琶艺术（国家级非遗代表性项目）", synthKind: "pipa", story: "琵琶武曲代表，以轮指、扫拂等技法表现激烈场面，适合讲解琵琶颗粒性音色。" },
  { id: "r03", title: "高山流水", province: "浙江", regionId: "zhejiang", instrument: "古筝", genre: "民族器乐", category: "民族器乐", era: "传统", heritage: "古筝艺术（国家级非遗代表性项目）", synthKind: "guzheng", story: "古筝传统名曲，浙江筝派与山东筝派均有传谱，旋律清越，适合讲解刮奏与摇指。" },
  { id: "r04", title: "牧民新歌", province: "内蒙古", regionId: "neimenggu", instrument: "笛子", genre: "民族器乐", category: "民族器乐", era: "近现代", heritage: "笛子艺术（国家级非遗代表性项目）", synthKind: "dizi", story: "以笛子表现草原牧民生活情景，旋律明亮，适合讲解笛子装饰音与气息控制。" },
  { id: "r05", title: "百鸟朝凤", province: "山东", regionId: "shandong", instrument: "唢呐", genre: "民族器乐", category: "民族器乐", era: "传统", heritage: "唢呐艺术（国家级非遗代表性项目）", synthKind: "suona", story: "唢呐传统名曲，以模拟鸟鸣的华彩段落著称，适合讲解唢呐高亢明亮的音色。" },
  { id: "r06", title: "万马奔腾", province: "内蒙古", regionId: "neimenggu", instrument: "马头琴", genre: "民族器乐", category: "民族器乐", era: "近现代", heritage: "蒙古族马头琴音乐（国家级非遗代表性项目）", synthKind: "morin", story: "马头琴代表作，快速弓法与奔马节奏表现草原气象，适合讲解马头琴的低沉音色。" },
  { id: "r07", title: "月光下的凤尾竹", province: "云南", regionId: "yunnan", instrument: "葫芦丝", genre: "民族器乐", category: "民族器乐", era: "近现代", heritage: "葫芦丝艺术（地方非遗代表性项目）", synthKind: "hulusi", story: "葫芦丝代表曲目，旋律柔美，适合讲解葫芦丝柔和圆润的音色。" },
  { id: "r08", title: "羌笛折柳（教学示例）", province: "四川", regionId: "sichuan", instrument: "羌笛", genre: "民族器乐", category: "民族器乐", era: "传统", heritage: "羌笛演奏及制作技艺（国家级非遗代表性项目）", synthKind: "qiangdi", story: "以羌笛双管音色与颤音为原型的教学示例片段，用于讲解羌笛清越苍凉的音色特征。" },
  { id: "r09", title: "山丹丹开花红艳艳", province: "陕西", regionId: "shaanxi", instrument: "人声", genre: "陕北民歌", category: "民歌", era: "近现代", heritage: "陕北民歌（国家级非遗代表性项目）", synthKind: "voice", story: "陕北民歌代表曲目，旋律高亢开阔，多用信天游风格润腔，适合讲解地域风格辨识。" },
  { id: "r10", title: "秦腔·三滴血选段", province: "陕西", regionId: "shaanxi", instrument: "人声", genre: "秦腔", category: "戏曲", era: "传统", heritage: "秦腔（国家级非遗代表性项目）", synthKind: "voice", story: "秦腔传统剧目选段，唱腔高亢激越，以梆子击节，适合讲解戏曲声腔与伴奏。" },
  { id: "r11", title: "华阴老腔·将令一声震山川", province: "陕西", regionId: "shaanxi", instrument: "人声", genre: "华阴老腔", category: "戏曲", era: "传统", heritage: "华阴老腔（国家级非遗代表性项目）", synthKind: "voice", story: "华阴老腔代表唱段，一人领唱众人帮腔，气势豪迈，适合讲解说唱与帮腔特色。" },
  { id: "r12", title: "陕南民歌·汉江号子", province: "陕西", regionId: "shaanxi", instrument: "人声", genre: "陕南民歌", category: "民歌", era: "传统", heritage: "陕南民歌（省级非遗代表性项目）", synthKind: "voice", story: "汉江船工号子，节奏与劳动动作相配合，旋律舒展，适合对比陕北民歌的地域差异。" },
  { id: "r13", title: "蒙古族长调·牧歌", province: "内蒙古", regionId: "neimenggu", instrument: "人声", genre: "蒙古族长调民歌", category: "民歌", era: "传统", heritage: "蒙古族长调民歌（人类非物质文化遗产代表作）", synthKind: "voice", story: "长调节奏自由、装饰音丰富，常以马头琴伴奏，适合讲解长调与短调的区别。" },
  { id: "r14", title: "江南丝竹·欢乐歌", province: "江苏", regionId: "jiangsu", instrument: "笛子", genre: "江南丝竹", category: "民族器乐", era: "传统", heritage: "江南丝竹（国家级非遗代表性项目）", synthKind: "dizi", story: "江南丝竹八大曲之一，笛子与二胡、琵琶相互穿插，适合讲解合奏中的音色分层。" },
  { id: "r15", title: "侗族大歌·蝉之歌", province: "贵州", regionId: "guizhou", instrument: "人声", genre: "侗族大歌", category: "民歌", era: "传统", heritage: "侗族大歌（人类非物质文化遗产代表作）", synthKind: "voice", story: "无指挥无伴奏的多声部民间合唱，模拟蝉鸣，适合讲解多声部民歌与演唱方式。" },
  { id: "r16", title: "羌族多声部民歌·酒歌", province: "四川", regionId: "sichuan", instrument: "人声", genre: "羌族多声部民歌", category: "民歌", era: "传统", heritage: "羌族多声部民歌（国家级非遗代表性项目）", synthKind: "voice", story: "羌族民间多声部演唱形式，与羌笛共同构成羌族音乐文化标识。" },
  { id: "r17", title: "花儿·河州令", province: "甘肃", regionId: "gansu", instrument: "人声", genre: "花儿", category: "民歌", era: "传统", heritage: "花儿（人类非物质文化遗产代表作）", synthKind: "voice", story: "流行于甘青宁地区的山歌，高亢悠长，即兴对唱，适合讲解西北山歌风格。" },
  { id: "r18", title: "十二木卡姆选段", province: "新疆", regionId: "xinjiang", instrument: "人声", genre: "木卡姆", category: "传统说唱", era: "传统", heritage: "新疆维吾尔木卡姆艺术（人类非物质文化遗产代表作）", synthKind: "voice", story: "集歌、舞、乐于一体的大型综合艺术，适合讲解传统说唱与歌舞音乐。" },
  { id: "r19", title: "晋剧·打金枝选段", province: "山西", regionId: "shanxi", instrument: "人声", genre: "晋剧", category: "戏曲", era: "传统", heritage: "晋剧（国家级非遗代表性项目）", synthKind: "voice", story: "晋剧代表剧目选段，唱腔婉转，以梆子击节，适合讲解北方梆子腔剧种。" },
  { id: "r20", title: "昆曲·牡丹亭选段", province: "江苏", regionId: "jiangsu", instrument: "人声", genre: "昆曲", category: "戏曲", era: "传统", heritage: "昆曲（人类非物质文化遗产代表作）", synthKind: "voice", story: "昆曲代表剧目选段，水磨腔细腻婉转，适合讲解戏曲声腔与地域文化。" },
  { id: "r21", title: "越剧·梁祝选段", province: "浙江", regionId: "zhejiang", instrument: "人声", genre: "越剧", category: "戏曲", era: "近现代", heritage: "越剧（国家级非遗代表性项目）", synthKind: "voice", story: "越剧代表剧目选段，唱腔清丽柔美，流行于江南地区。" },
  { id: "r22", title: "花鼓戏·刘海砍樵选段", province: "湖南", regionId: "hunan", instrument: "人声", genre: "花鼓戏", category: "戏曲", era: "传统", heritage: "花鼓戏（国家级非遗代表性项目）", synthKind: "voice", story: "湖南花鼓戏代表剧目选段，载歌载舞，生活气息浓厚。" },
  { id: "r23", title: "广东音乐·彩云追月", province: "广东", regionId: "guangdong", instrument: "二胡", genre: "广东音乐", category: "民族器乐", era: "近现代", heritage: "广东音乐（国家级非遗代表性项目）", synthKind: "erhu", story: "广东音乐代表曲目，旋律流畅，高胡领奏，适合讲解地方乐种与乐器组合。" }
];

// 按特征距离检索相似音乐资源
function similarResources(features, limit) {
  const max = limit || 3;
  const scored = RESOURCES.map(function (res) {
    const profile = INSTRUMENTS.find(function (i) { return i.name === res.instrument; }) || INSTRUMENTS[0];
    const d = distanceTo(profile, features);
    return { res: res, distance: round3(d) };
  }).sort(function (a, b) { return a.distance - b.distance; });
  return scored.slice(0, max).map(function (x) {
    return {
      id: x.res.id, title: x.res.title, province: x.res.province, instrument: x.res.instrument,
      genre: x.res.genre, category: x.res.category, distance: x.distance,
      reason: "音色特征与《" + x.res.title + "》所用" + x.res.instrument + "接近（距离" + x.distance + "）"
    };
  });
}

module.exports = {
  INSTRUMENTS: INSTRUMENTS,
  RESOURCES: RESOURCES,
  distanceTo: distanceTo,
  classify: classify,
  findInstrument: findInstrument,
  similarResources: similarResources
};
