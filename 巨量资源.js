// @name 巨量资源
// @version 1.0.0
// @author juliang
// @description 巨量资源采集站（api.juliang.live）OmniBox 采集源：首页 / 分类 / 搜索 / 详情 / 播放
// @downloadURL https://raw.githubusercontent.com/Silent1566/OmniBox-Spider/main/影视/采集/巨量资源.js
// @indexs 1
// @dependencies axios

/**
 * OmniBox JS 采集源 —— 巨量资源（MacCMS 风格 JSON 接口）
 *
 * 接口实测要点：
 *  1. 接口：{SITE_API}?ac=videolist&t=分类ID&pg=页码  /  ac=videolist&wd=关键词  /  ac=detail&ids=ID
 *  2. 成功标识为 code === 1；偶发 502 / origin_timeout，需要重试一次
 *  3. vod_id 是 19 位雪花 ID（如 640376816770482682），直接 JSON.parse 会丢精度导致详情查不到，
 *     所以先用正则把大整数 ID 引号化成字符串再解析（parseApiJson）
 *  4. vod_play_from 用 $$$ 分隔线路，vod_play_url 用 $$$ 分隔线路、# 分隔分集、$ 分隔「分集名$地址」
 *     实测线路：jlm3u8（直连 m3u8）、jlplayer（/s/xxx 网页，页面内可提取 m3u8）
 *  5. 筛选仅 year 实测有效；area / lang / by / isend 不稳定或无效，未接入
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

/** 站点接口地址：优先读环境变量 SITE_API，默认值为用户提供的巨量资源接口 */
const SITE_API = (process.env.SITE_API || "https://api.juliang.live/api/provide/vod/").trim();

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** 线路 code -> 展示名；未命中的 code 原样展示 */
const LINE_NAME_MAP = {
  jlm3u8: "M3U8直连",
  jlplayer: "网页线路",
};

/** 年份筛选项（实测 year 参数对全部大分类生效） */
const YEAR_OPTIONS = ["", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015"];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function log(level, method, message) {
  try {
    await OmniBox.log(level, `[juliang][${method}] ${message}`);
  } catch (_) {
    /* 日志失败不影响主流程 */
  }
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/**
 * 解析接口 JSON，并保护 16 位以上的雪花 ID 不丢精度。
 * 例："vod_id":640376816770482682 -> "vod_id":"640376816770482682"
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

/** 站点对象 -> OmniBox 标准 VodItem */
function mapVod(v) {
  const s = v || {};
  return {
    vod_id: String(s.vod_id ?? ""),
    vod_name: String(s.vod_name ?? ""),
    vod_pic: String(s.vod_pic || s.vod_pic_original || ""),
    type_id: String(s.type_id ?? ""),
    type_name: String(s.type_name ?? ""),
    vod_remarks: String(s.vod_remarks ?? ""),
    vod_year: String(s.vod_year ?? ""),
    vod_douban_score: String(s.vod_douban_score ?? ""),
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
    const code = String(froms[idx] ?? "").trim() || `线路${idx + 1}`;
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
    sources.push({ name, episodes });
  });

  return sources;
}

function isHttpUrl(u) {
  return /^https?:\/\//i.test(String(u || ""));
}

function isMediaUrl(u) {
  return /\.(m3u8|mp4)(\?|#|$)/i.test(String(u || ""));
}

function buildHeader(refUrl) {
  const header = { "User-Agent": DEFAULT_UA };
  try {
    header.Referer = new URL(refUrl).origin + "/";
  } catch (_) {
    /* 非法 URL 时只带 UA */
  }
  return header;
}

/** 从播放页 HTML 中提取 m3u8 地址，优先 smart.m3u8（主线路） */
function extractM3u8FromHtml(html) {
  const text = String(html || "").replace(/\\\//g, "/");
  const matched = text.match(/https?:\/\/[^\s"'<>]+?\.m3u8(?:\?[^\s"'<>]*)?/gi) || [];
  const list = [...new Set(matched)];
  return list.find((u) => /smart\.m3u8/i.test(u)) || list[0] || "";
}

/**
 * home：首页分类 + 推荐列表 + 年份筛选
 * @returns {Promise<{class: Array, list: Array, filters: Object}>}
 */
async function home(params, context) {
  try {
    const from = (context || {}).from || "web";
    await log("info", "home", `from=${from}`);

    // 注意：ac=videolist 返回的 class 是 null，取分类必须用 ac=list
    const data = await requestApi({ ac: "list", pg: "1" });
    const rawClass = Array.isArray(data.class) ? data.class : [];
    // 只取一级分类（type_pid=0）展示；二级分类 ID 仍可直接作为 categoryId 使用
    const top = rawClass.filter((c) => toInt(c.type_pid) === 0);
    const classList = (top.length ? top : rawClass).map((c) => ({
      type_id: String(c.type_id ?? ""),
      type_name: String(c.type_name ?? ""),
    }));

    const filters = {};
    const yearFilter = [
      {
        key: "year",
        name: "年份",
        init: "",
        value: YEAR_OPTIONS.map((y) => ({ name: y || "全部", value: y })),
      },
    ];
    classList.forEach((c) => {
      filters[c.type_id] = yearFilter;
    });

    const list = (data.list || []).map(mapVod);
    await log("info", "home", `class=${classList.length}, list=${list.length}, total=${toInt(data.total)}`);
    return { class: classList, list, filters };
  } catch (e) {
    await log("error", "home", `失败: ${e.message}`);
    return { class: [], list: [], filters: {} };
  }
}

/**
 * category：分类分页（支持 year 筛选）
 * @returns {Promise<{page:number, pagecount:number, total:number, list:Array}>}
 */
async function category(params, context) {
  try {
    const categoryId = String((params && params.categoryId) || "1");
    const page = toInt(params && params.page) || 1;
    const filters = pickFilters(params);

    const query = { ac: "videolist", t: categoryId, pg: String(page) };
    const year = String(filters.year ?? filters["年份"] ?? "").trim();
    if (/^(19|20)\d{2}$/.test(year)) query.year = year;

    await log("info", "category", `categoryId=${categoryId}, page=${page}, filters=${JSON.stringify(filters)}`);

    const data = await requestApi(query);
    const list = (data.list || []).map(mapVod);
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
 * detail：详情 + 多条播放线路
 * @returns {Promise<{list: Array}>}
 */
async function detail(params, context) {
  try {
    const videoId = String((params && params.videoId) || "").trim();
    if (!videoId) {
      await log("warn", "detail", "缺少 videoId");
      return { list: [] };
    }

    await log("info", "detail", `videoId=${videoId}`);
    const data = await requestApi({ ac: "detail", ids: videoId });

    const list = (data.list || []).map((v) => {
      const item = {
        ...mapVod(v),
        vod_content: String(v.vod_content ?? ""),
        vod_actor: String(v.vod_actor ?? ""),
        vod_director: String(v.vod_director ?? ""),
        vod_area: String(v.vod_area ?? ""),
        vod_lang: String(v.vod_lang ?? ""),
      };
      const sources = parsePlaySources(v);
      if (sources.length) {
        item.vod_play_sources = sources;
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
    const data = await requestApi({ ac: "videolist", wd: keyword, pg: String(page) });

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
 *   ① playId 本身就是 m3u8/mp4 -> parse=0 直返
 *   ② playId 是网页（jlplayer 线路的 /s/xxx）-> 拉页面提取 m3u8 -> parse=0 直返
 *   ③ 提取失败 -> SDK 嗅探 OmniBox.sniffVideo -> 仍失败则 parse=1 交给客户端嗅探
 * @returns {Promise<{urls:Array, flag:string, header:Object, parse:number}>}
 */
async function play(params, context) {
  const flag = (params && params.flag) || "play";
  const playId = String((params && params.playId) || "").trim();
  try {
    if (!playId) throw new Error("playId 不能为空");
    await log("info", "play", `入参 playId=${playId}, flag=${flag}`);

    // ① 明确媒体直链
    if (isHttpUrl(playId) && isMediaUrl(playId)) {
      const header = buildHeader(playId);
      await log("info", "play", `直链返回 url=${playId}`);
      return { urls: [{ name: "播放", url: playId }], flag, header, parse: 0 };
    }

    // ② 网页线路：拉取页面提取 m3u8
    if (isHttpUrl(playId)) {
      try {
        await log("info", "play", `请求播放页 ${playId}`);
        const res = await OmniBox.request(playId, {
          method: "GET",
          headers: { "User-Agent": DEFAULT_UA, Referer: buildHeader(playId).Referer || "" },
        });
        const html = String((res && res.body) || "");
        if (res && res.statusCode === 200 && html) {
          const mediaUrl = extractM3u8FromHtml(html);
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
