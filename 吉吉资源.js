// @name 吉吉资源
// @version 1.0.0
// @author juliang
// @description 吉吉资源采集站（caiji.jjzyapi.com）OmniBox 采集源：首页 / 分类 / 搜索 / 详情 / 播放
// @downloadURL https://raw.githubusercontent.com/Silent1566/OmniBox-Spider/main/影视/采集/吉吉资源.js
// @indexs 1
// @dependencies axios

/**
 * OmniBox JS 采集源 —— 吉吉资源（MacCMS 风格 JSON 接口）
 *
 * 接口实测要点（2026-12-19）：
 *  1. 接口：{SITE_API}?ac=list 取分类；?ac=detail&t=分类ID&pg=页码 取分类列表；
 *     ?ac=detail&wd=关键词&pg=页码 搜索；?ac=detail&ids=ID 取详情；成功标识 code === 1
 *  2. ★ 坑：一级分类（type_pid=0，如 1=电影片 / 2=连续剧 / 3=综艺片 / 4=动漫片 / 38=网站公告）
 *     作为 t 参数查询时几乎全部返回 0 条（仅 2 返回 1 条），只有叶子分类（type_pid≠0）才有数据。
 *     所以 home 的分类栏直接平铺叶子分类，不再展示一级分类。
 *  3. ★ 坑：ac=list 返回的列表项没有 vod_pic 等字段；首页推荐、分类、搜索统一用 ac=detail 才带封面。
 *  4. 筛选：仅 year（支持 2024、2010_2019 这类区间）与 area 实测生效；
 *     lang / by / isend / letter 实测被忽略（total 不变），未接入。
 *  5. 线路两条：jjm3u8 直接是 m3u8 直链；jjzy 是网页线路，播放页内嵌
 *     `const url = "/xxx/index.m3u8?sign=..."`，可取到真实直链。两条线路集数一致，实测均可播放。
 */

let OmniBox;
try {
  OmniBox = require("omnibox_sdk");
} catch (_) {
  // 仅用于本地 node 调试，正式环境仍使用 omnibox_sdk
  OmniBox = {
    async log(level, message) {
      console.log(`[${level}] ${message}`);
    },
    async request() {
      throw new Error("本地调试环境无 omnibox_sdk，无法发起请求");
    },
  };
}

let runner;
try {
  runner = require("spider_runner");
} catch (_) {
  runner = { run() {} };
}

/** 站点接口地址：优先读环境变量 SITE_API，默认值为用户提供的吉吉资源接口（http/https 均可用） */
const SITE_API = (process.env.SITE_API || "https://caiji.jjzyapi.com/api.php/provide/vod/").trim();

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** 线路 code -> 展示名；未命中的 code 原样展示 */
const LINE_NAME_MAP = {
  jjm3u8: "M3U8直连",
  jjzy: "网页线路",
};

/** 分类缓存（ac=list 的 class 字段），12 小时 */
const CLASS_CACHE_KEY = "jjzy:class:v1";
const CLASS_CACHE_TTL = 12 * 3600;

/** 年份筛选项（实测 year 支持 2024 与 2010_2019 这类区间） */
const YEAR_LIST = [
  "2026", "2025", "2024", "2023", "2022", "2021", "2020",
  "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012",
  "2010_2019", "2000_2009", "1990_1999",
];

/** 地区筛选项（实测 area 生效；站点数据里 "大陆" 覆盖 "中国大陆/内地" 等写法） */
const AREA_LIST = [
  "大陆", "香港", "台湾", "美国", "英国", "日本", "韩国", "泰国",
  "法国", "德国", "印度", "意大利", "西班牙", "加拿大", "澳大利亚", "俄罗斯",
];

const YEAR_SET = new Set(YEAR_LIST);
const AREA_SET = new Set(AREA_LIST);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function log(level, method, message) {
  try {
    await OmniBox.log(level, `[jjzy][${method}] ${message}`);
  } catch (_) {
    /* 日志失败不影响主流程 */
  }
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/**
 * 解析接口 JSON，并保护 16 位以上的大整数 ID 不丢精度。
 * @param {string} raw
 * @returns {Object}
 */
function parseApiJson(raw) {
  const text = String(raw || "").trim();
  const safe = text.replace(/"([A-Za-z0-9_]*[Ii][Dd])":(\d{16,})/g, '"$1":"$2"');
  return JSON.parse(safe);
}

/**
 * 统一请求封装：拼参 -> 打日志 -> 状态码判断 -> JSON 解析 -> code 校验，失败重试一次。
 * @param {Object} params 查询参数，空值会被剔除
 * @returns {Promise<Object>}
 */
async function requestApi(params = {}) {
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => [k, String(v)]);
  const qs = new URLSearchParams(entries).toString();
  const base = SITE_API.replace(/\/$/, "");
  const url = qs ? `${base}?${qs}` : base;

  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await log("info", "request", `第${attempt}次请求 ${url}`);
      const res = await OmniBox.request(url, {
        method: "GET",
        headers: { "User-Agent": DEFAULT_UA, Accept: "application/json, text/plain, */*" },
      });
      const bodyText = String((res && res.body) || "");
      if (!res || res.statusCode !== 200) {
        throw new Error(`HTTP ${res && res.statusCode}: ${bodyText.slice(0, 120)}`);
      }

      let data;
      try {
        data = parseApiJson(bodyText);
      } catch (_) {
        throw new Error(`响应不是合法 JSON: ${bodyText.slice(0, 80)}`);
      }

      const code = data ? data.code : undefined;
      if (code !== 1 && code !== "1") {
        throw new Error(`接口异常 code=${code} msg=${(data && (data.msg || data.message)) || ""}`);
      }
      return data;
    } catch (e) {
      lastErr = e;
      if (attempt < 2) await sleep(800);
    }
  }
  throw lastErr || new Error("请求失败");
}

async function getCacheJson(key) {
  try {
    if (typeof OmniBox.getCache !== "function") return null;
    const val = await OmniBox.getCache(key);
    if (val === null || val === undefined || val === "") return null;
    if (typeof val === "string") {
      try {
        return JSON.parse(val);
      } catch (_) {
        return null;
      }
    }
    return val;
  } catch (_) {
    return null;
  }
}

async function setCacheJson(key, value, ttl) {
  try {
    if (typeof OmniBox.setCache !== "function") return;
    await OmniBox.setCache(key, JSON.stringify(value), ttl);
  } catch (_) {
    /* 缓存失败不阻塞主链路 */
  }
}

/**
 * 把 class 字段整理成可直接展示的分类列表。
 * ★ 只保留叶子分类（type_pid≠0）：一级分类 t=1/3/4 查询都是 0 条，点了必空。
 * @param {Array} rawClass
 * @returns {Array<{type_id:string,type_name:string}>}
 */
function buildClassList(rawClass) {
  const all = (Array.isArray(rawClass) ? rawClass : []).filter(
    (c) => c && c.type_id !== undefined && c.type_id !== null
  );
  const leaves = all.filter((c) => toInt(c.type_pid) !== 0);
  const picked = leaves.length ? leaves : all;
  const seen = new Set();
  const out = [];
  for (const c of picked) {
    const id = String(c.type_id);
    if (id === "38" || seen.has(id)) continue; // 38=网站公告，非影视内容
    seen.add(id);
    out.push({
      type_id: id,
      type_name: String(c.type_name || "").trim() || `分类${id}`,
    });
  }
  return out;
}

async function loadClassList() {
  const cached = await getCacheJson(CLASS_CACHE_KEY);
  if (Array.isArray(cached) && cached.length) {
    await log("info", "class", `命中分类缓存，共 ${cached.length} 个`);
    return cached;
  }
  const data = await requestApi({ ac: "list", pg: "1" });
  const classList = buildClassList(data.class);
  if (classList.length) {
    await setCacheJson(CLASS_CACHE_KEY, classList, CLASS_CACHE_TTL);
  }
  return classList;
}

/** 分类筛选器：年份 + 地区（实测仅这两项生效） */
function buildFilterOptions() {
  return [
    {
      key: "year",
      name: "年份",
      init: "",
      value: [{ name: "全部", value: "" }].concat(
        YEAR_LIST.map((y) => ({
          name: y.indexOf("_") >= 0 ? y.replace("_", "-") : y,
          value: y,
        }))
      ),
    },
    {
      key: "area",
      name: "地区",
      init: "",
      value: [{ name: "全部", value: "" }].concat(
        AREA_LIST.map((a) => ({ name: a, value: a }))
      ),
    },
  ];
}

/** 站点评分：优先 vod_douban_score，其次 vod_score（0 视为无评分） */
function pickScore(s) {
  const raw = s.vod_douban_score !== undefined && s.vod_douban_score !== null && s.vod_douban_score !== ""
    ? s.vod_douban_score
    : s.vod_score;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return "";
  return n.toFixed(1);
}

/** 站点对象 -> OmniBox 标准 VodItem */
function mapVod(v) {
  const s = v || {};
  return {
    vod_id: String(s.vod_id === undefined || s.vod_id === null ? "" : s.vod_id),
    vod_name: String(s.vod_name === undefined || s.vod_name === null ? "" : s.vod_name),
    vod_pic: String(s.vod_pic || s.vod_pic_thumb || s.vod_pic_slide || ""),
    type_id: String(s.type_id === undefined || s.type_id === null ? "" : s.type_id),
    type_name: String(s.type_name === undefined || s.type_name === null ? "" : s.type_name),
    vod_remarks: String(s.vod_remarks === undefined || s.vod_remarks === null ? "" : s.vod_remarks),
    vod_year: String(s.vod_year === undefined || s.vod_year === null ? "" : s.vod_year),
    vod_douban_score: pickScore(s),
  };
}

/** 兼容宿主下发的多种筛选参数名 */
function pickFilters(params) {
  const raw = (params && (params.filters || params.extend || params.ext || params.filter)) || {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) || {};
    } catch (_) {
      return {};
    }
  }
  return raw && typeof raw === "object" ? raw : {};
}

/** 拆分 vod_play_from / vod_play_url 为结构化线路 */
function parsePlaySources(v) {
  const froms = String((v && v.vod_play_from) || "").split("$$$");
  const lines = String((v && v.vod_play_url) || "").split("$$$");
  const sources = [];
  const nameCount = {};

  lines.forEach((line, idx) => {
    const code = String(froms[idx] === undefined || froms[idx] === null ? "" : froms[idx]).trim() || `线路${idx + 1}`;
    const episodes = [];

    String(line || "")
      .split("#")
      .forEach((seg, i) => {
        const s = seg.trim();
        if (!s) return;
        const pos = s.indexOf("$");
        const name = pos >= 0 ? s.slice(0, pos).trim() : "";
        const playId = pos >= 0 ? s.slice(pos + 1).trim() : s;
        if (!playId) return;
        episodes.push({ name: name || `第${i + 1}集`, playId });
      });

    if (!episodes.length) return;

    let name = LINE_NAME_MAP[code] || code;
    if (nameCount[name]) {
      nameCount[name] += 1;
      name = `${name}${nameCount[name]}`;
    } else {
      nameCount[name] = 1;
    }
    sources.push({ name, code, episodes });
  });

  return sources;
}

function isHttpUrl(u) {
  return /^https?:\/\//i.test(String(u || ""));
}

function isMediaUrl(u) {
  return /\.(m3u8|mp4)(\?|#|$)/i.test(String(u || ""));
}

function originOf(u) {
  try {
    const x = new URL(u);
    return `${x.protocol}//${x.host}`;
  } catch (_) {
    return "";
  }
}

function buildHeader(refUrl) {
  const header = { "User-Agent": DEFAULT_UA };
  const origin = originOf(refUrl);
  if (origin) header.Referer = `${origin}/`;
  return header;
}

/**
 * 从 jjzy 网页线路的播放页 HTML 中提取真实媒体直链。
 * 页面内嵌：const url = "/20261031/63180_03884408/index.m3u8?sign=xxx"（相对路径，需基于页面 URL 解析）
 * @param {string} html
 * @param {string} pageUrl
 * @returns {string} 绝对媒体地址；找不到返回 ""
 */
function extractMediaFromPage(html, pageUrl) {
  const text = String(html || "");
  const candidates = [];

  // ① 主路径：const/let/var url = "..."（站点前端播放器初始化变量）
  const varMatch = text.match(/(?:const|let|var)\s+url\s*=\s*["']([^"']+)["']/i);
  if (varMatch && varMatch[1]) candidates.push(varMatch[1]);

  // ② 兜底：页面里直接出现完整 m3u8/mp4 地址（含被转义的 \/）
  const unescaped = text.replace(/\\\//g, "/");
  const absMatch = unescaped.match(/https?:\/\/[^\s"'<>]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?/i);
  if (absMatch) candidates.push(absMatch[0]);

  // ③ 兜底：引号包裹的相对/绝对媒体路径
  const quotedMatch = unescaped.match(/["']([^"'\s]+?\.(?:m3u8|mp4)(?:\?[^"'\s]*)?)["']/i);
  if (quotedMatch && quotedMatch[1]) candidates.push(quotedMatch[1]);

  for (const raw of candidates) {
    try {
      const abs = new URL(raw, pageUrl).toString();
      if (isMediaUrl(abs)) return abs;
    } catch (_) {
      /* 尝试下一个候选 */
    }
  }
  return "";
}

/**
 * home：首页分类 + 推荐列表 + 筛选器
 * @returns {Promise<{class: Array, list: Array, filters: Object}>}
 */
async function home(params, context) {
  try {
    const from = (context || {}).from || "web";
    await log("info", "home", `from=${from}`);

    // 分类走 ac=list（缓存 12h）；推荐列表走 ac=detail（ac=list 的列表项没有封面图）
    let classList = [];
    try {
      classList = await loadClassList();
    } catch (e) {
      await log("warn", "home", `分类加载失败，降级为空分类: ${e.message}`);
    }

    const data = await requestApi({ ac: "detail", pg: "1" });
    const list = (data.list || []).map(mapVod);

    const filters = {};
    if (classList.length) {
      const options = buildFilterOptions();
      classList.forEach((c) => {
        filters[c.type_id] = options;
      });
    }

    await log("info", "home", `class=${classList.length}, list=${list.length}, total=${toInt(data.total)}`);
    return { class: classList, list, filters };
  } catch (e) {
    await log("error", "home", `失败: ${e.message}`);
    return { class: [], list: [], filters: {} };
  }
}

/**
 * category：分类分页（仅叶子分类有数据；支持 year / area 筛选）
 * @returns {Promise<{page:number, pagecount:number, total:number, list:Array}>}
 */
async function category(params, context) {
  try {
    const categoryId = String((params && params.categoryId) || "1").trim() || "1";
    const page = toInt(params && params.page) || 1;
    const filters = pickFilters(params);

    const query = { ac: "detail", t: categoryId, pg: String(page) };
    const year = String(filters.year === undefined || filters.year === null ? "" : filters.year).trim();
    if (YEAR_SET.has(year)) query.year = year;
    const area = String(filters.area === undefined || filters.area === null ? "" : filters.area).trim();
    if (AREA_SET.has(area)) query.area = area;

    await log("info", "category", `categoryId=${categoryId}, page=${page}, filters=${JSON.stringify(filters)}, query=${JSON.stringify(query)}`);

    const data = await requestApi(query);
    let list = (data.list || []).map(mapVod);
    if (!list.length && page === 1) {
      await log("warn", "category", `分类 ${categoryId} 返回 0 条（一级分类无数据，请使用叶子分类 ID）`);
    }
    await log("info", "category", `返回 ${list.length} 条, pagecount=${toInt(data.pagecount)}, total=${toInt(data.total)}`);

    return {
      page: toInt(data.page) || page,
      pagecount: toInt(data.pagecount),
      total: toInt(data.total),
      list,
    };
  } catch (e) {
    await log("error", "category", `失败: ${e.message}`);
    return { page: 1, pagecount: 0, total: 0, list: [] };
  }
}

/**
 * detail：详情 + 多条播放线路（同时回填旧链路字段 vod_play_from / vod_play_url）
 * @returns {Promise<{list: Array}>}
 */
async function detail(params, context) {
  try {
    const videoId = String(
      (params && (params.videoId || params.video_id || params.vod_id || params.id)) || ""
    ).trim();
    if (!videoId) {
      await log("warn", "detail", "缺少 videoId");
      return { list: [] };
    }

    await log("info", "detail", `videoId=${videoId}`);
    const data = await requestApi({ ac: "detail", ids: videoId });

    const list = (data.list || []).map((v) => {
      const item = {
        ...mapVod(v),
        vod_content: String(v.vod_content === undefined || v.vod_content === null ? "" : v.vod_content),
        vod_actor: String(v.vod_actor === undefined || v.vod_actor === null ? "" : v.vod_actor),
        vod_director: String(v.vod_director === undefined || v.vod_director === null ? "" : v.vod_director),
        vod_area: String(v.vod_area === undefined || v.vod_area === null ? "" : v.vod_area),
        vod_lang: String(v.vod_lang === undefined || v.vod_lang === null ? "" : v.vod_lang),
      };

      const sources = parsePlaySources(v);
      if (sources.length) {
        item.vod_play_sources = sources.map((s) => ({ name: s.name, episodes: s.episodes }));
        // 兼容只认旧字段的客户端
        item.vod_play_from = sources.map((s) => s.name).join("$$$");
        item.vod_play_url = sources
          .map((s) => s.episodes.map((ep) => `${ep.name}$${ep.playId}`).join("#"))
          .join("$$$");
      }
      return item;
    });

    await log(
      "info",
      "detail",
      `返回 ${list.length} 条, 线路=${list
        .map((x) => (x.vod_play_sources || []).map((s) => `${s.name}(${s.episodes.length})`).join("+") || "无")
        .join(" | ")}`
    );
    return { list };
  } catch (e) {
    await log("error", "detail", `失败: ${e.message}`);
    return { list: [] };
  }
}

/**
 * search：关键词搜索
 * @returns {Promise<{page:number, pagecount:number, total:number, list:Array}>}
 */
async function search(params, context) {
  try {
    const keyword = String((params && (params.keyword || params.wd)) || "").trim();
    const page = toInt(params && params.page) || 1;
    if (!keyword) return { page: 1, pagecount: 0, total: 0, list: [] };

    await log("info", "search", `keyword=${keyword}, page=${page}`);
    const data = await requestApi({ ac: "detail", wd: keyword, pg: String(page) });

    const list = (data.list || []).map(mapVod);
    await log("info", "search", `返回 ${list.length} 条, total=${toInt(data.total)}`);

    return {
      page: toInt(data.page) || page,
      pagecount: toInt(data.pagecount),
      total: toInt(data.total),
      list,
    };
  } catch (e) {
    await log("error", "search", `失败: ${e.message}`);
    return { page: 1, pagecount: 0, total: 0, list: [] };
  }
}

/**
 * play：三段式兜底
 *   ① playId 本身就是 m3u8/mp4（jjm3u8 线路）-> parse=0 直返
 *   ② playId 是 jjzy 网页线路播放页 -> 拉页面提取内嵌 m3u8（const url="/xxx/index.m3u8?sign=..."）-> parse=0 直返
 *   ③ 页面提取失败 -> SDK 嗅探 OmniBox.sniffVideo -> 仍失败则 parse=1 交给客户端嗅探
 * @returns {Promise<{urls:Array, flag:string, header:Object, parse:number}>}
 */
async function play(params, context) {
  const flag = (params && params.flag) || "play";
  const playId = String((params && params.playId) || "").trim();
  try {
    if (!playId) throw new Error("playId 不能为空");
    const from = (context || {}).from || "web";
    await log("info", "play", `入参 playId=${playId}, flag=${flag}, from=${from}`);

    // ① 明确媒体直链
    if (isHttpUrl(playId) && isMediaUrl(playId)) {
      const header = buildHeader(playId);
      await log("info", "play", `直链返回 url=${playId}`);
      return { urls: [{ name: "播放", url: playId }], flag, header, parse: 0 };
    }

    // ② 网页线路：拉取播放页提取内嵌 m3u8
    if (isHttpUrl(playId)) {
      try {
        await log("info", "play", `请求播放页 ${playId}`);
        const res = await OmniBox.request(playId, {
          method: "GET",
          headers: buildHeader(playId),
        });
        const html = String((res && res.body) || "");
        if (res && res.statusCode === 200 && html) {
          const mediaUrl = extractMediaFromPage(html, playId);
          if (mediaUrl) {
            const header = buildHeader(mediaUrl);
            await log("info", "play", `播放页提取成功 url=${mediaUrl}`);
            return { urls: [{ name: "播放", url: mediaUrl }], flag, header, parse: 0 };
          }
          await log("warn", "play", `播放页未提取到 m3u8, bodyLen=${html.length}`);
        } else {
          await log("warn", "play", `播放页请求异常 status=${res && res.statusCode}`);
        }
      } catch (e) {
        await log("warn", "play", `播放页解析失败: ${e.message}`);
      }

      // ③ SDK 嗅探
      if (typeof OmniBox.sniffVideo === "function") {
        try {
          const header = buildHeader(playId);
          await log("info", "play", `嗅探 start url=${playId}`);
          const sniffed = await OmniBox.sniffVideo(playId, header);
          if (sniffed && sniffed.url) {
            await log("info", "play", `嗅探成功 url=${sniffed.url}`);
            return {
              urls: [{ name: "播放", url: sniffed.url }],
              flag,
              header: { ...header, ...(sniffed.header || {}) },
              parse: 0,
            };
          }
          await log("warn", "play", "SDK 嗅探无结果，回退 parse=1");
        } catch (e) {
          await log("warn", "play", `SDK 嗅探失败: ${e.message}，回退 parse=1`);
        }
      }
    }

    // ④ 兜底：交给客户端嗅探
    await log("info", "play", `兜底 parse=1 url=${playId}`);
    return { urls: [{ name: "播放", url: playId }], flag, header: buildHeader(playId), parse: 1 };
  } catch (e) {
    await log("error", "play", `失败: ${e.message}`);
    return { url: "", flag, header: {} };
  }
}

module.exports = { home, category, detail, search, play };

// 必须保留：由 runner 从 stdin 读 method/params/context 并分发到对应 handler
runner.run(module.exports);
