// @name 瓜子影视
// @version 3.3.0
// @downloadURL https://raw.githubusercontent.com/wflijunnan/Omnibox/main/瓜子影视.js
// @indexs 1

/**
 * 瓜子影视（瓜子|秒播）—— OmniBox JS 源
 *
 * 协议对齐猫爪源引导壳（catpaw-shell）最新真身里 key=guazi 的模块（App 3.0.6.5）：
 *   - 设备登录：POST /App/Authentication/Device/signIn（403 用户不存在时再走 signUp）
 *   - 刷新令牌：POST /App/Authentication/Authenticator/refresh
 *   - 首页聚合：POST /App/IndexList/index     { ns, nt, pid }
 *   - 分类列表：POST /App/IndexList/indexList { area, sub, year, pageSize, sort, page, tid }
 *   - 搜索：    POST /App/Index/findMoreVod   { keywords, ns, nt, order_val }
 *   - 播放信息：POST /App/IndexPlay/playInfo  { token_id, vod_id, mobile_time, token }
 *   - 线路列表：POST /App/Resource/Vod/showOne { d_id }
 *   - 分集列表：POST /App/Resource/Vurl/show  { vurl_cloud_id, vod_d_id }
 *   - 取流地址：POST /App/Resource/VurlDetail/showOne
 *                { domain_type, vod_id, type:"play", resolution, vurl_id }
 *
 * 包络细节：
 *   - 每次请求随机生成 16 位 hex 的 AES key/iv（作为 UTF-8 字节），业务参数 AES-128-CBC（大写 hex）；
 *   - RSA(1024) 公钥加密 { key, iv } 得到 keys，响应里的 keys 用内置私钥解出 { key, iv } 再解 response_key；
 *   - 签名：token_id=..,token=..,phone_type=1,request_key=..,app_id=1,time=..,keys=..<SALT> → MD5 大写；
 *   - time / mobile_time 以服务端 Date 头校准过的秒级时间戳为准；
 *   - 设备 old_key 是按客户端算法生成的 18 字节授权串（时间戳 + 版本 + 校验），new_key 为 SHA1(随机串)。
 *   - 请求必须用原生 https 直发并保持请求头顺序（User-Agent 在最后），走宿主 SDK 请求会被重排，
 *     服务端会返回过期链接（表现为播放地址有效期不足）。
 *     v3.1.0 起所有 API 请求优先走原生 https，失败才回退 SDK 请求。
 *   - v3.2.0 登录自愈：逐个域名记录失败原因；signIn 报“用户不存在”才注册，注册返回“已存在”时回头再登录；
 *     全部域名登录失败会换一台新设备重试一次（解决缓存设备在服务端失效/风控导致的 HTTP 500）；
 *     刷新 token 遇到“格式错误-auid / 请清空本地 token”直接清空重登，非登录类错误（网络/5xx）暂时沿用旧 token。
 *   - v3.2.1 封面域名 images.67c6c7a.com 被 DNS 污染直连失败，输出前统一改写为图片代理。
 *   - v3.3.0 图片链路自适应：启动时探测可用的封面取图方式（OmniBox 后端代理 → 原始直连 → i0.wp.com →
 *     wsrv.nl），第一个探测成功的缓存 7 天；v3.2.1 默认的 i0.wp.com 在国内多数网络不可达，不再写死；
 *     /view/photo/... 这类豆瓣海报路径原图片域没有文件，改由 img1.doubanio.com 直出；
 *     列表 vod_id 的 meta 增加版本号，强制刷新客户端缓存的旧详情响应（旧详情里还是失效的封面地址）。
 *
 * 播放：直链为 m3u8，必须带播放器 UA（Lavf/57.83.100）和 Referer（取不到时用默认值）；链接里的
 * yyyyMMddHHmmss 段是过期时间，剩余不足 120s 会重新取流重试。所有响应都带该 header。
 *
 * 环境变量：
 *   GUAZI_API_HOST    可选，自定义 API 域名（如 https://sdapi.jgmewb4n.com），留空自动轮换内置域名
 *   GUAZI_IMAGE_PROXY 可选，自定义封面图代理模板（支持 {url}/{raw}/{path} 占位符），
 *                     不设置时自动探测可用代理；填 off / none / 0 关闭改写、直接返回原图地址
 */

const crypto = require("crypto");
const zlib = require("zlib");

let OmniBox;
try {
  OmniBox = require("omnibox_sdk");
} catch (_) {
  // 本地 node 直接调试时的最小兜底（生产环境不会走到这里）
  OmniBox = {
    async log(level, message) {
      console.log(`[${level}] ${message}`);
    },
    async request(url, options = {}) {
      // 使用 node http/https 原生请求（避免 fetch 丢弃 Referer 等头、保持与生产 SDK 一致的传输行为）
      const lib = /^https:/i.test(url) ? require("https") : require("http");
      return await new Promise((resolve, reject) => {
        const u = new URL(url);
        const body = options.body ? String(options.body) : "";
        const headers = Object.assign({}, options.headers || {});
        if (body) headers["Content-Length"] = String(Buffer.byteLength(body));
        const req = lib.request(
          {
            hostname: u.hostname,
            port: u.port || (/^https:/i.test(url) ? 443 : 80),
            path: u.pathname + (u.search || ""),
            method: options.method || "GET",
            headers,
            timeout: 20000,
          },
          (res) => {
            const chunks = [];
            const zlib = require("zlib");
            const enc = String(res.headers["content-encoding"] || "").toLowerCase();
            const st = enc === "gzip" ? res.pipe(zlib.createGunzip()) : res;
            st.on("data", (c) => chunks.push(c));
            st.on("end", () => {
              const h = {};
              for (const k of Object.keys(res.headers)) h[k] = res.headers[k];
              resolve({
                statusCode: res.statusCode,
                headers: h,
                body: Buffer.concat(chunks).toString("utf8"),
              });
            });
            st.on("error", reject);
          }
        );
        req.on("timeout", () => req.destroy(new Error("timeout")));
        req.on("error", reject);
        if (body) req.write(body);
        req.end();
      });
    },
    async getCache() {
      return null;
    },
    async setCache() {
      return false;
    },
  };
}

let runner;
try {
  runner = require("spider_runner");
} catch (_) {
  runner = { run() {} };
}

// ==================== 常量 ====================

const VERSION = "3.3.0";

const IMG_PREFIX = "https://images.67c6c7a.com";
// 封面域名 images.67c6c7a.com 在国内常见 DNS 污染（解析到 Facebook IP）直连失败；
// 上一版默认的 i0.wp.com（WordPress Photon）国内多数网络也不可达。
// 现在改为启动时探测：优先用 OmniBox 后端图片代理（同源最稳），其次原图直连，再次 i0.wp.com、wsrv.nl。
// 可用环境变量 GUAZI_IMAGE_PROXY 覆盖模板（{url}/{raw}/{path}）或填 off 关闭改写。
const IMG_PROXY_RAW = String(process.env.GUAZI_IMAGE_PROXY || "").trim();
const IMG_PROXY_OFF = /^(off|none|false|0|direct|raw)$/i.test(IMG_PROXY_RAW);
const IMG_PROXY_TPL = IMG_PROXY_RAW
  ? /\{url\}|\{raw\}|\{path\}/.test(IMG_PROXY_RAW)
    ? IMG_PROXY_RAW
    : IMG_PROXY_RAW.includes("?")
    ? IMG_PROXY_RAW + "{url}"
    : IMG_PROXY_RAW + "?url={url}"
  : "";
const IMG_MODE_KEY = "guazi:imgmode:v330";
const IMG_MODE_TTL = 604800;
const IMG_SAMPLE_PATH = "/upload/vod/2024-05/p2907968100.jpg";
const IMG_STATE = { loaded: false, mode: "", base: "" };

const GZ_PLAY_UA = "Lavf/57.83.100";
const GZ_PLAY_REFERER = "http://WJiZxLXA2.com/";
const GZ_IS_AD_RE = /wanglaoshi|xn--fiqs8s|\/hls2?\/index\.m3u8/i;

// App 3.0.6.5 请求头/签名参数
const GZ_CODE = "GZ0007";
const GZ_VER = "2611020";
const GZ_APIVER = "3.0.6.5";
const GZ_PKG = "com.a10f54a602.a81184c924.tfb7cf713a20261215";
const GZ_API_UA = "okhttp/3.12.0";
const GZ_SALT = "*&zvdvdvddbfikkkumtmdwqppp?|4Y!s!2br";

const GZ_PUB = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDUM5+/y8sPsWkd1/RQS64X259E
UwxFXFE5HlA65MqrxnPs0JqoSRojSDy5QhwvROlaD6TwRQHKMY2OAZ6SnQeUJsCh
TEFIR9qUkwrs3/MVUMxjsv6JS6Oe/juclyJGTgVmDhB55EafXsD0SQYVj/QXXsxR
6ewR5E2kL52yAAD4yQIDAQAB
-----END PUBLIC KEY-----`;

const GZ_PRIV = `-----BEGIN PRIVATE KEY-----
MIICdgIBADANBgkqhkiG9w0BAQEFAASCAmAwggJcAgEAAoGAe6hKrWLi1zQmjTT1
ozbE4QdFeJGNxubxld6GrFGximxfMsMB6BpJhpcTouAqywAFppiKetUBBbXwYsYU
1wNr648XVmPmCMCy4rY8vdliFnbMUj086DU6Z+/oXBdWU3/b1G0DN3E9wULRSwcK
ZT3wj/cCI1vsCm3gj2R5SqkA9Y0CAwEAAQKBgAJH+4CxV0/zBVcLiBCHvSANm0l7
HetybTh/j2p0Y1sTXro4ALwAaCTUeqdBjWiLSo9lNwDHFyq8zX90+gNxa7c5EqcW
V9FmlVXr8VhfBzcZo1nXeNdXFT7tQ2yah/odtdcx+vRMSGJd1t/5k5bDd9wAvYdI
DblMAg+wiKKZ5KcdAkEA1cCakEN4NexkF5tHPRrR6XOY/XHfkqXxEhMqmNbB9U34
saTJnLWIHC8IXys6Qmzz30TtzCjuOqKRRy+FMM4TdwJBAJQZFPjsGC+RqcG5UvVM
iMPhnwe/bXEehShK86yJK/g/UiKrO87h3aEu5gcJqBygTq3BBBoH2md3pr/W+hUM
WBsCQQChfhTIrdDinKi6lRxrdBnn0Ohjg2cwuqK5zzU9p/N+S9x7Ck8wUI53DKm8
jUJE8WAG7WLj/oCOWEh+ic6NIwTdAkEAj0X8nhx6AXsgCYRql1klbqtVmL8+95KZ
K7PnLWG/IfjQUy3pPGoSaZ7fdquG8bq8oyf5+dzjE/oTXcByS+6XRQJAP/5ciy1b
L3NhUhsaOVy55MHXnPjdcTX0FaLi+ybXZIfIQ2P4rb19mVq1feMbCXhz+L1rG8oa
t5lYKfpe8k83ZA==
-----END PRIVATE KEY-----`;

const GZ_HOSTS = [
  "https://sdapi.jgmewb4n.com",
  "https://api.p76mu6jj.com",
  "https://api.rzk2tkr9.com",
  "https://sdapi.cvnfdfgq.com",
  "https://sdapi.xp835x6v.com",
];

const GUAZI_API_HOST = String(process.env.GUAZI_API_HOST || "")
  .trim()
  .replace(/\/+$/, "");

const PAGE_SIZE = 30;
const PLAY_MAX_LINES = 2;
const MIN_LINK_TTL = 120;
const STREAM_RETRIES = 5;
const TOKEN_TTL = 1800;
const PLAY_REF_TTL = 300;
const AUTH_KEY = "guazi:auth:v320";
const AUTH_TTL = 604800;
const HOME_KEY = "guazi:home:v330";
const SEARCH_KEY = "guazi:search:v330";
const TOKEN_VER = "3065-v3";

// ==================== 分类与筛选 ====================

const CATEGORIES = [
  { tid: "1", name: "电影" },
  { tid: "2", name: "电视剧" },
  { tid: "3", name: "动漫" },
  { tid: "4", name: "综艺" },
  { tid: "64", name: "短剧" },
  { tid: "72", name: "音乐" },
  { tid: "74", name: "AI漫剧" },
  { tid: "73", name: "电影解说" },
  { tid: "71", name: "体育解说" },
  { tid: "70", name: "电竞解说" },
];

const SUB_FILTERS = {
  "1": [
    ["动作片", "5"],
    ["悬疑片", "29"],
    ["喜剧片", "6"],
    ["爱情片", "7"],
    ["科幻片", "8"],
    ["恐怖片", "9"],
    ["剧情片", "10"],
    ["战争片", "11"],
    ["动画片", "36"],
    ["纪录片", "20"],
    ["灾难片", "38"],
    ["犯罪片", "61"],
  ],
  "2": [
    ["国产剧", "12"],
    ["香港剧", "13"],
    ["台湾剧", "14"],
    ["欧美剧", "15"],
    ["日本剧", "16"],
    ["韩国剧", "17"],
    ["海外剧", "18"],
    ["泰国剧", "19"],
    ["新加坡剧", "69"],
  ],
  "3": [
    ["中国动漫", "30"],
    ["日本动漫", "31"],
    ["欧美动漫", "33"],
  ],
  "4": [
    ["大陆综艺", "22"],
    ["港台综艺", "23"],
    ["日韩综艺", "24"],
    ["欧美综艺", "25"],
  ],
};

const AREA_OPTIONS = [
  "",
  "大陆",
  "香港",
  "台湾",
  "日本",
  "韩国",
  "美国",
  "英国",
  "欧美",
  "泰国",
  "新加坡",
  "印度",
  "法国",
  "德国",
  "意大利",
  "西班牙",
  "俄罗斯",
  "加拿大",
  "其他",
];

const YEAR_OPTIONS = [
  "",
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
  "2020",
  "2019",
  "2018",
  "2017",
  "2016",
  "2015",
];

const SORT_OPTIONS = [
  ["最新", "d_id"],
  ["最热", "d_hits"],
  ["评分", "d_score"],
];

function buildFilters() {
  const out = {};
  for (const c of CATEGORIES) {
    const arr = [];
    const subs = SUB_FILTERS[c.tid];
    if (subs) {
      arr.push({
        key: "sub",
        name: "类型",
        value: [{ n: "全部", v: "" }, ...subs.map(([n, v]) => ({ n, v }))],
      });
    }
    arr.push({
      key: "area",
      name: "地区",
      value: AREA_OPTIONS.map((a) => ({ n: a || "全部", v: a })),
    });
    arr.push({
      key: "year",
      name: "年份",
      value: YEAR_OPTIONS.map((y) => ({ n: y || "全部", v: y })),
    });
    arr.push({
      key: "sort",
      name: "排序",
      value: SORT_OPTIONS.map(([n, v]) => ({ n, v })),
    });
    out[c.tid] = arr;
  }
  return out;
}

// ==================== 日志 ====================

async function logInfo(msg) {
  try {
    await OmniBox.log("info", `[guazi] ${msg}`);
  } catch (_) {}
}
async function logWarn(msg) {
  try {
    await OmniBox.log("warn", `[guazi] ${msg}`);
  } catch (_) {}
}
async function logError(msg) {
  try {
    await OmniBox.log("error", `[guazi] ${msg}`);
  } catch (_) {}
}

// ==================== 基础工具 ====================

function str(v) {
  return typeof v === "string" ? v : v === null || v === undefined ? "" : String(v);
}
function num(v) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? 0 : n;
}
function digits(v) {
  return str(v).replace(/\D+/g, "");
}
function trim(v) {
  return str(v).replace(/^\s+|\s+$/g, "");
}
function pick(v, fallback) {
  const s = trim(v);
  return s ? s : fallback || "";
}
function asJson(v) {
  if (v && typeof v === "object") return v;
  try {
    return JSON.parse(String(v));
  } catch (_) {
    return null;
  }
}
function asArray(v) {
  return Array.isArray(v) ? v : [];
}
function asObject(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
function asRows(v) {
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.list)) return v.list;
  return [];
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function gzError(msg, code) {
  const e = new Error(msg);
  e.code = code || "unavailable";
  return e;
}
function snippet(v, max) {
  const s = typeof v === "string" ? v : str(v);
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > (max || 140) ? `${one.slice(0, max || 140)}…` : one;
}
function hostOf(url) {
  const m = /^https?:\/\/([^/]+)/i.exec(str(url));
  return m ? m[1] : "";
}
function kbNow() {
  return Math.floor(Date.now() / 1000);
}

// ==================== 加密 ====================

function md5Hex(text) {
  return crypto.createHash("md5").update(String(text), "utf8").digest("hex");
}
function md5Upper(text) {
  return md5Hex(text).toUpperCase();
}

function aesEncryptHex(text, key, iv) {
  const cipher = crypto.createCipheriv(
    "aes-128-cbc",
    Buffer.from(String(key), "utf8"),
    Buffer.from(String(iv), "utf8")
  );
  return Buffer.concat([cipher.update(String(text), "utf8"), cipher.final()])
    .toString("hex")
    .toUpperCase();
}

function aesDecryptHex(hex, key, iv) {
  const decipher = crypto.createDecipheriv(
    "aes-128-cbc",
    Buffer.from(String(key), "utf8"),
    Buffer.from(String(iv), "utf8")
  );
  return Buffer.concat([
    decipher.update(Buffer.from(String(hex), "hex")),
    decipher.final(),
  ]).toString("utf8");
}

function rsaEncrypt(text) {
  return crypto
    .publicEncrypt(
      { key: GZ_PUB, padding: crypto.constants.RSA_PKCS1_PADDING },
      Buffer.from(String(text), "utf8")
    )
    .toString("base64");
}

function rsaDecrypt(b64) {
  const buf = Buffer.from(String(b64 || ""), "base64");
  try {
    return crypto
      .privateDecrypt(
        { key: GZ_PRIV, padding: crypto.constants.RSA_PKCS1_PADDING },
        buf
      )
      .toString("utf8");
  } catch (_) {
    // 兼容服务端未填标准 PKCS#1 padding 的情况
    try {
      const raw = crypto.privateDecrypt(
        { key: GZ_PRIV, padding: crypto.constants.RSA_NO_PADDING },
        buf
      );
      if (raw[0] !== 0x00 || raw[1] !== 0x02) return null;
      const split = raw.indexOf(0x00, 2);
      if (split < 10) return null;
      return raw.slice(split + 1).toString("utf8");
    } catch (_e) {
      return null;
    }
  }
}

// ==================== 设备指纹（对齐 App 客户端） ====================

function dqHash(text) {
  let t = 0;
  for (const ch of String(text)) t = (Math.imul(t, 31) + ch.charCodeAt(0)) | 0;
  return t;
}

function gh0(buf) {
  const mac = crypto
    .createHmac("sha1", "d6fc3a4a06adbde89223bvefedc24fecde188aaa9161")
    .update(buf.subarray(0, 14))
    .digest("base64");
  return dqHash(mac);
}

function makeOldKey() {
  const e = crypto.randomBytes(18);
  e.writeUInt32BE(kbNow() >>> 0, 0);
  e[8] = 3;
  e[9] = 0;
  e.writeInt32BE(dqHash(crypto.randomBytes(16).toString("base64")), 10);
  e.writeInt32BE(gh0(e), 14);
  return e.toString("base64");
}

function validOldKey(key) {
  const s = String(key || "");
  if (!/^[A-Za-z0-9+/]{24}$/.test(s)) return false;
  try {
    const t = Buffer.from(s, "base64");
    return t.length === 18 && t[8] === 3 && t[9] === 0 && t.readInt32BE(14) === gh0(t);
  } catch (_) {
    return false;
  }
}

const PHONE_MODELS = [
  ["Xiaomi", "Xiaomi", "Redmi K30", "phoenix", "phoenix", "qcom", "QKQ1.191014.001"],
  ["samsung", "samsung", "SM-S9180", "dm3q", "kalama", "qcom"],
  ["samsung", "samsung", "SM-S9280", "e3q", "pineapple", "qcom"],
  ["Xiaomi", "Xiaomi", "2211133C", "fuxi", "kalama", "qcom"],
  ["Xiaomi", "Xiaomi", "23127PN0CC", "houji", "pineapple", "qcom"],
  ["Xiaomi", "Redmi", "23013RK75C", "socrates", "kalama", "qcom"],
  ["OnePlus", "OnePlus", "PJD110", "OP595DL1", "pineapple", "qcom"],
  ["OPPO", "OPPO", "PHB110", "OP594DL1", "kalama", "qcom"],
  ["vivo", "vivo", "V2307A", "PD2307", "kalama", "qcom"],
];

function makeDevice() {
  const m = PHONE_MODELS[crypto.randomInt(PHONE_MODELS.length)];
  const [t, n, o, c, u, d] = m;
  const build = m[6] || "UP1A.231005.007";
  const g = "unknown";
  const y = crypto.randomBytes(8).toString("hex");
  const seed =
    "3883756" + [u, n, c, d, build, o, c, g].map((x) => x.length % 10).join("");
  const s = Buffer.alloc(16);
  s.writeBigInt64BE(BigInt(dqHash(seed)));
  s.writeBigInt64BE(BigInt(dqHash(g)), 8);
  const t1 = crypto
    .createHash("sha1")
    .update([y, g, s.toString("hex")].join("|"))
    .digest("hex");
  return {
    phoneModel: (t + "-" + o).replace(/[ _]/g, "").toLowerCase(),
    newKey: t1.toUpperCase(),
    oldKey: makeOldKey(),
  };
}

// ==================== 状态与鉴权 ====================

const GZ_STATE = {
  hostIndex: 0,
  device: null,
  token: "",
  tokenId: "",
  tokenRefreshedAt: 0,
  serverClockOffsetMs: 0,
  serverClockKnown: false,
  playRef: "",
  playRefLoadedAt: 0,
  authLoaded: false,
  authPromise: null,
};

let GZ_AUTH_LOADING = null;

class GzNeedSignUp extends Error {}

function qhe() {
  return Math.floor(
    (Date.now() + (GZ_STATE.serverClockKnown ? GZ_STATE.serverClockOffsetMs : 0)) / 1000
  );
}

async function cacheGet(key) {
  try {
    if (typeof OmniBox.getCache !== "function") return null;
    const v = await OmniBox.getCache(key);
    if (v === null || v === undefined) return null;
    if (typeof v === "string") {
      try {
        return JSON.parse(v);
      } catch (_) {
        return v;
      }
    }
    return v;
  } catch (_) {
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds) {
  try {
    if (typeof OmniBox.setCache !== "function") return;
    await OmniBox.setCache(key, JSON.stringify(value), ttlSeconds);
  } catch (_) {}
}

async function gzLoadAuth() {
  if (GZ_STATE.authLoaded) return;
  if (!GZ_AUTH_LOADING) {
    GZ_AUTH_LOADING = (async () => {
      try {
        const saved = asObject(await cacheGet(AUTH_KEY));
        const dev = asObject(saved.device);
        if (dev.newKey && dev.phoneModel && validOldKey(dev.oldKey)) {
          GZ_STATE.device = {
            phoneModel: str(dev.phoneModel),
            newKey: str(dev.newKey),
            oldKey: str(dev.oldKey),
          };
          if (saved.token && str(saved.tokenVer) === TOKEN_VER) {
            GZ_STATE.token = str(saved.token);
            GZ_STATE.tokenId = str(saved.tokenId);
            GZ_STATE.tokenRefreshedAt = num(saved.tokenRefreshedAt);
          }
        }
      } catch (_) {}
      GZ_STATE.authLoaded = true;
    })().finally(() => {
      GZ_AUTH_LOADING = null;
    });
  }
  await GZ_AUTH_LOADING;
}

async function gzSaveAuth() {
  try {
    await cacheSet(
      AUTH_KEY,
      {
        device: GZ_STATE.device,
        token: GZ_STATE.token,
        tokenVer: TOKEN_VER,
        tokenId: GZ_STATE.tokenId,
        tokenRefreshedAt: GZ_STATE.tokenRefreshedAt,
      },
      AUTH_TTL
    );
  } catch (_) {}
}

// ==================== 协议请求 ====================

function gzHosts() {
  const out = [];
  if (GUAZI_API_HOST && /^https?:\/\//i.test(GUAZI_API_HOST)) out.push(GUAZI_API_HOST);
  for (const h of GZ_HOSTS) {
    if (!out.includes(h)) out.push(h);
  }
  return out;
}

function gzHeaders(host, bodyLength) {
  // 注意：请求头顺序与 App 客户端保持一致（User-Agent 放最后）。
  // 服务端会按请求特征判定客户端，头顺序异常时返回的播放地址会带过期时间戳（约 -10 分钟），
  // 表现为“播放地址已过期或有效期不足”。
  const h = {
    code: GZ_CODE,
    lang: "zh_cn",
    "Cache-Control": "no-cache",
    Version: GZ_VER,
    PackageName: GZ_PKG,
    Ver: GZ_APIVER,
    "api-ver": GZ_APIVER,
    Referer: host,
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (bodyLength !== undefined) h["Content-Length"] = String(bodyLength);
  h.Host = hostOf(host);
  h.Connection = "Keep-Alive";
  h["Accept-Encoding"] = "gzip";
  h["User-Agent"] = GZ_API_UA;
  return h;
}

function gzPayload(params) {
  const time = String(qhe());
  // 每次请求随机生成 16 字节(hex 16 字符)的 AES key/iv
  const key = crypto.randomBytes(8).toString("hex");
  const iv = crypto.randomBytes(8).toString("hex");
  const requestKey = aesEncryptHex(JSON.stringify(params || {}), key, iv);
  const keys = rsaEncrypt(JSON.stringify({ key, iv }));
  const m = {
    token: GZ_STATE.token || "",
    token_id: "",
    phone_type: "1",
    time,
    phone_model: GZ_STATE.device ? GZ_STATE.device.phoneModel : "",
    keys,
    request_key: requestKey,
    signature: "",
    app_id: "1",
    ad_version: "1",
  };
  m.signature = md5Upper(
    `token_id=${m.token_id},token=${m.token},phone_type=${m.phone_type},` +
      `request_key=${m.request_key},app_id=${m.app_id},time=${m.time},keys=${m.keys}${GZ_SALT}`
  );
  return new URLSearchParams(m).toString();
}

let nodeHttp = null;
try {
  nodeHttp = {
    https: require("https"),
    http: require("http"),
  };
} catch (_) {
  nodeHttp = null;
}

function gzRawPost(host, path, body, headers) {
  return new Promise((resolve, reject) => {
    let u;
    try {
      u = new URL(host + path);
    } catch (e) {
      reject(e);
      return;
    }
    const lib = u.protocol === "http:" ? nodeHttp.http : nodeHttp.https;
    const req = lib.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === "http:" ? 80 : 443),
        path: u.pathname + (u.search || ""),
        method: "POST",
        headers,
        timeout: 15000,
      },
      (res) => {
        const chunks = [];
        res.on("error", reject);
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          let buf = Buffer.concat(chunks);
          const enc = String(res.headers["content-encoding"] || "").toLowerCase();
          try {
            if (enc === "gzip") buf = zlib.gunzipSync(buf);
            else if (enc === "deflate") buf = zlib.inflateSync(buf);
            else if (enc === "br" && typeof zlib.brotliDecompressSync === "function") {
              buf = zlib.brotliDecompressSync(buf);
            }
          } catch (_) {}
          resolve({
            statusCode: res.statusCode,
            headers: res.headers || {},
            body: buf.toString("utf8"),
          });
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

async function gzPost(host, path, params) {
  const body = gzPayload(params);
  const headers = gzHeaders(host, Buffer.byteLength(body));
  let res = null;
  // 优先原生 https：必须严格保持请求头顺序（User-Agent 最后），
  // 宿主 SDK 的 request 往往会改写/重排请求头，服务端会据此返回已过期的播放地址。
  if (nodeHttp) {
    try {
      res = await gzRawPost(host, path, body, headers);
    } catch (e) {
      await logWarn(`原生请求失败 ${hostOf(host)}${path}: ${e.message}，回退 SDK 请求`);
    }
  }
  if (!res) {
    // SDK 请求（axios/undici）可能拒绝 Host/Connection/Content-Length，回退时去掉
    const sdkHeaders = {};
    for (const k of Object.keys(headers)) {
      if (k === "Host" || k === "Connection" || k === "Content-Length") continue;
      sdkHeaders[k] = headers[k];
    }
    res = await OmniBox.request(host + path, {
      method: "POST",
      headers: sdkHeaders,
      body,
    });
  }
  const status = num(res && res.statusCode);
  const hdrs = (res && res.headers) || {};

  // 用响应 Date 头校准服务端时钟（time / mobile_time 依赖它）
  const dateRaw = hdrs.date || hdrs.Date;
  const serverMs = Date.parse(String(dateRaw || ""));
  if (Number.isFinite(serverMs)) {
    GZ_STATE.serverClockOffsetMs = serverMs - Date.now();
    GZ_STATE.serverClockKnown = true;
  }

  let bodyText = res ? res.body : "";
  if (bodyText && typeof bodyText !== "string") {
    // SDK 未自动解压时兜底
    try {
      bodyText = zlib.gunzipSync(Buffer.from(bodyText)).toString("utf8");
    } catch (_) {
      bodyText = String(bodyText);
    }
  } else if (typeof bodyText === "string" && bodyText.slice(0, 2) === "\x1f\x8b") {
    try {
      bodyText = zlib.gunzipSync(Buffer.from(bodyText, "binary")).toString("utf8");
    } catch (_) {}
  }
  if (!res || status < 200 || status >= 300) {
    throw gzError(
      `HTTP ${status || "无响应"} ${hostOf(host)}${path} ${snippet(bodyText, 80)}`
    );
  }
  const json = asJson(bodyText);
  if (!json) {
    const ct = hdrs["content-type"] || hdrs["Content-Type"] || "";
    const snip = snippet(bodyText, 140);
    await logWarn(`非 JSON 响应 ${hostOf(host)}${path} status=${status} ct=${ct} body=${snip}`);
    throw gzError(`响应不是合法 JSON: ${snip}`);
  }
  return json;
}

async function gzCallAt(host, path, params) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    // playInfo 需要额外带 token_id / mobile_time / token
    const payload =
      path === "/App/IndexPlay/playInfo" && params && params.vod_id !== undefined
        ? {
            token_id: GZ_STATE.tokenId,
            vod_id: params.vod_id,
            mobile_time: qhe(),
            token: GZ_STATE.token,
          }
        : params || {};

    const json = await gzPost(host, path, payload);
    const msg = str(json && json.msg);

    if (
      path === "/App/Authentication/Device/signIn" &&
      msg.includes("用户不存在")
    ) {
      throw new GzNeedSignUp();
    }
    if (msg.includes("签名错误")) {
      lastErr = gzError(`瓜子签名错误 ${hostOf(host)}${path}`);
      // Date 头已校准过时钟，重发一次
      if (attempt === 0 && GZ_STATE.serverClockKnown) continue;
      throw lastErr;
    }
    if (
      Object.prototype.hasOwnProperty.call(json || {}, "code") &&
      Number(json.code) !== 200
    ) {
      const e = gzError(`瓜子业务错误 code=${json.code}: ${msg}`);
      e.bizCode = Number(json.code);
      e.bizMsg = msg;
      throw e;
    }
    const data = json && json.data;
    if (!data || !data.keys || !data.response_key) {
      throw gzError(`瓜子接口无数据 ${hostOf(host)}${path}`);
    }
    let ki;
    try {
      ki = JSON.parse(rsaDecrypt(data.keys));
    } catch (_) {
      throw gzError("响应密钥解析失败");
    }
    if (!ki || !ki.key || !ki.iv) throw gzError("响应密钥不完整");
    try {
      return JSON.parse(aesDecryptHex(data.response_key, ki.key, ki.iv));
    } catch (_) {
      throw gzError(`响应无法解密 ${hostOf(host)}${path}`);
    }
  }
  throw lastErr || gzError("请求失败");
}

function gzIsAuthError(e) {
  return /登录状态已失效|token.*不能为空|token 过期时间|重新打开\s*App|重新.*登录|非官方渠道|账号.*(禁用|异常|封)|格式错误[-\s]*auid|清空本地\s*token|code[= ]*(401|301)/i.test(
    str(e && e.message)
  );
}

async function gzSleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function gzApiOnce(path, params) {
  const hosts = gzHosts();
  const start = GZ_STATE.hostIndex % hosts.length;
  let lastErr = null;
  for (let i = 0; i < hosts.length; i++) {
    const idx = (start + i) % hosts.length;
    const host = hosts[idx];
    try {
      const r = await gzCallAt(host, path, params);
      GZ_STATE.hostIndex = idx;
      return r;
    } catch (e) {
      if (e instanceof GzNeedSignUp || gzIsAuthError(e)) throw e;
      lastErr = e;
      // 限流/假错误换域名重试；其它业务错误直接抛出
      const biz = e && e.bizCode;
      if (biz !== undefined && ![300, 404, 429].includes(biz)) throw e;
    }
  }
  throw lastErr || gzError(`瓜子接口不可用：${path}`);
}

async function gzApi(path, params) {
  await gzEnsureToken();
  try {
    return await gzApiOnce(path, params);
  } catch (e) {
    if (e instanceof GzNeedSignUp || !gzIsAuthError(e)) throw e;
    await logWarn(`token 失效，重新登录: ${e.message}`);
    await gzEnsureToken(true);
    return await gzApiOnce(path, params);
  }
}

async function gzEnsureToken(force) {
  if (!force && GZ_STATE.token && kbNow() - GZ_STATE.tokenRefreshedAt < TOKEN_TTL) {
    return GZ_STATE.token;
  }
  if (GZ_STATE.authPromise) return GZ_STATE.authPromise;
  GZ_STATE.authPromise = gzAuthFlow(!!force).finally(() => {
    GZ_STATE.authPromise = null;
  });
  return GZ_STATE.authPromise;
}

async function gzAuthFlow(force) {
  await gzLoadAuth();
  if (GZ_STATE.token && (force || kbNow() - GZ_STATE.tokenRefreshedAt >= TOKEN_TTL)) {
    try {
      return await gzRefreshToken();
    } catch (e) {
      await logWarn(`刷新 token 失败: ${e.message}`);
      // 网络抖动或服务端 5xx 不代表 token 失效：先沿用旧 token，
      // 业务接口真报登录态错误时 gzApi 会再触发强制重登
      if (GZ_STATE.token && !gzIsAuthError(e)) {
        return GZ_STATE.token;
      }
      GZ_STATE.token = "";
      GZ_STATE.tokenId = "";
      GZ_STATE.tokenRefreshedAt = 0;
      await gzSaveAuth();
    }
  }
  if (GZ_STATE.token && kbNow() - GZ_STATE.tokenRefreshedAt < TOKEN_TTL) {
    return GZ_STATE.token;
  }
  return await gzLogin();
}

async function gzRefreshToken() {
  const hosts = gzHosts();
  const start = GZ_STATE.hostIndex % hosts.length;
  let lastErr = null;
  for (let i = 0; i < hosts.length; i++) {
    const idx = (start + i) % hosts.length;
    try {
      const d = await gzCallAt(hosts[idx], "/App/Authentication/Authenticator/refresh", {});
      if (!d || !d.token) throw gzError("刷新接口未返回 token");
      GZ_STATE.token = str(d.token);
      GZ_STATE.tokenId = str(d.app_user_id || GZ_STATE.tokenId);
      GZ_STATE.tokenRefreshedAt = kbNow();
      GZ_STATE.hostIndex = idx;
      await gzSaveAuth();
      return GZ_STATE.token;
    } catch (e) {
      lastErr = e;
      if (gzIsAuthError(e)) break;
    }
  }
  throw lastErr || gzError("token 刷新失败");
}

async function gzTryLoginOnHosts(dev) {
  const body = { new_key: dev.newKey, old_key: dev.oldKey };
  const hosts = gzHosts();
  const start = GZ_STATE.hostIndex % hosts.length;
  const errors = [];
  for (let i = 0; i < hosts.length; i++) {
    const idx = (start + i) % hosts.length;
    const host = hosts[idx];
    let data = null;
    try {
      data = await gzCallAt(host, "/App/Authentication/Device/signIn", body);
    } catch (e) {
      if (e instanceof GzNeedSignUp) {
        try {
          data = await gzCallAt(host, "/App/Authentication/Device/signUp", body);
        } catch (e2) {
          // 注册表写后读延迟/节点不同步时会报“用户已经存在”，回头再用设备号登录一次
          if (/已经存在|已存在|以设备号登/.test(str(e2.bizMsg || e2.message))) {
            try {
              data = await gzCallAt(host, "/App/Authentication/Device/signIn", body);
            } catch (e3) {
              errors.push(`${hostOf(host)}: ${e3.message}`);
              await logWarn(`登录失败 host=${hostOf(host)}: ${e3.message}`);
              continue;
            }
          } else {
            errors.push(`${hostOf(host)}: ${e2.message}`);
            await logWarn(`注册失败 host=${hostOf(host)}: ${e2.message}`);
            continue;
          }
        }
      } else {
        errors.push(`${hostOf(host)}: ${e.message}`);
        await logWarn(`登录失败 host=${hostOf(host)}: ${e.message}`);
        continue;
      }
    }
    if (data && data.token) {
      GZ_STATE.token = str(data.token);
      GZ_STATE.tokenId = str(data.app_user_id || "");
      GZ_STATE.tokenRefreshedAt = kbNow();
      GZ_STATE.hostIndex = idx;
      await gzSaveAuth();
      await logInfo(`设备登录成功 host=${hostOf(host)} tokenId=${GZ_STATE.tokenId}`);
      return GZ_STATE.token;
    }
    errors.push(`${hostOf(host)}: 未返回 token`);
  }
  const err = gzError(errors[errors.length - 1] || "设备登录失败");
  err.loginErrors = errors;
  throw err;
}

async function gzLogin() {
  await gzLoadAuth();
  if (!GZ_STATE.device) {
    GZ_STATE.device = makeDevice();
    await gzSaveAuth();
  }
  let lastErr = null;
  // 两轮：第二轮换新设备。缓存里的设备可能已在服务端失效/被风控，
  // 继续拿它 signIn 会被服务端直接打回 HTTP 500，换设备即可恢复。
  for (let round = 0; round < 2; round++) {
    try {
      return await gzTryLoginOnHosts(GZ_STATE.device);
    } catch (e) {
      lastErr = e;
      if (round === 0) {
        await logWarn(`设备登录全部域名失败，换新设备重试: ${e.message}`);
        GZ_STATE.device = makeDevice();
        GZ_STATE.token = "";
        GZ_STATE.tokenId = "";
        GZ_STATE.tokenRefreshedAt = 0;
        await gzSaveAuth();
        await gzSleep(600);
      }
    }
  }
  throw lastErr || gzError("设备登录失败");
}

// ==================== 封面图片 ====================

function gzImgProbe(url, timeout) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      resolve(ok);
    };
    try {
      const u = new URL(url);
      const lib = u.protocol === "http:" ? require("http") : require("https");
      const req = lib.request(
        {
          hostname: u.hostname,
          port: u.port || (u.protocol === "http:" ? 80 : 443),
          path: u.pathname + (u.search || ""),
          method: "GET",
          headers: {
            "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
            Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          },
          timeout,
        },
        (res) => {
          const ct = String(res.headers["content-type"] || "").toLowerCase();
          const ok = (res.statusCode === 200 || res.statusCode === 206) && /^image\//.test(ct);
          res.destroy();
          finish(ok);
        }
      );
      req.on("timeout", () => {
        req.destroy();
        finish(false);
      });
      req.on("error", () => finish(false));
      req.end();
    } catch (_) {
      finish(false);
    }
  });
}

function gzImgWsrv(url) {
  const raw = String(url).replace(/^https?:\/\//i, "");
  return `https://wsrv.nl/?url=${encodeURIComponent(raw)}&w=480&output=jpg`;
}

function gzApplyTpl(tpl, u) {
  const raw = u.replace(/^https?:\/\//i, "");
  const fullEnc = encodeURIComponent(u);
  const rawEnc = encodeURIComponent(raw);
  return tpl
    .replace("{url}", () => fullEnc)
    .replace("{raw}", () => rawEnc)
    .replace("{path}", () => raw);
}

// 启动时确定封面取图方式，结果缓存 7 天；环境变量显式指定时跳过探测
async function gzInitImage(context) {
  const base = str(context && context.baseURL).replace(/\/+$/, "");
  if (IMG_STATE.loaded) {
    if (base) IMG_STATE.base = IMG_STATE.base || base;
    return;
  }
  if (IMG_PROXY_RAW) {
    IMG_STATE.mode = IMG_PROXY_OFF ? "off" : "env";
    IMG_STATE.loaded = true;
    return;
  }
  const saved = asObject(await cacheGet(IMG_MODE_KEY));
  if (saved && saved.mode && (saved.mode !== "base" || saved.base === base)) {
    IMG_STATE.mode = str(saved.mode);
    IMG_STATE.base = base;
    IMG_STATE.loaded = true;
    return;
  }

  const sample = IMG_PREFIX + IMG_SAMPLE_PATH;
  const samplePath = sample.replace(/^https?:\/\//i, "");
  let chosen = "";
  // 优先用 OmniBox 后端图片代理：同源加载，客户端不需要解析被污染的域名
  if (base) {
    if (await gzImgProbe(`${base}/api/proxy/image?url=${encodeURIComponent(sample)}`, 4000)) {
      chosen = "base";
    }
  }
  if (!chosen) {
    const probes = [
      { mode: "direct", ok: gzImgProbe(sample, 5000) },
      { mode: "wp", ok: gzImgProbe(`https://i0.wp.com/${samplePath}`, 8000) },
      { mode: "wsrv", ok: gzImgProbe(gzImgWsrv(sample), 12000) },
    ];
    const results = await Promise.all(probes.map((p) => p.ok));
    for (let i = 0; i < probes.length; i++) {
      if (results[i]) {
        chosen = probes[i].mode;
        break;
      }
    }
  }
  const reachable = !!chosen;
  if (!chosen) chosen = base ? "base" : "direct";
  IMG_STATE.mode = chosen;
  IMG_STATE.base = base;
  IMG_STATE.loaded = true;
  if (reachable) {
    await cacheSet(IMG_MODE_KEY, { mode: chosen, base }, IMG_MODE_TTL);
  }
  await logInfo(`[image] 封面取图方式=${chosen}${base ? ` base=${base}` : ""}`);
}

function gzImageUrl(url) {
  const u = trim(url);
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) return u;
  // 豆瓣海报路径（/view/photo/...）原图片域没有对应文件，改由豆瓣 CDN 直出
  if (/\/view\/photo\//i.test(u)) {
    const m = /\/view\/photo\/.*$/i.exec(u);
    if (m) return "https://img1.doubanio.com" + m[0];
  }
  if (!/^https?:\/\/images\.67c6c7a\.com\//i.test(u)) return u;

  const mode = IMG_STATE.mode;
  if (mode === "env") return gzApplyTpl(IMG_PROXY_TPL, u);
  if (mode === "off" || mode === "direct") return u;
  if (mode === "base" && IMG_STATE.base) {
    return `${IMG_STATE.base}/api/proxy/image?url=${encodeURIComponent(u)}`;
  }
  if (mode === "wsrv") return gzImgWsrv(u);
  if (mode === "wp") return "https://i0.wp.com/" + u.replace(/^https?:\/\//i, "");
  return u;
}

function normRows(rows) {
  const out = [];
  for (const item of asArray(rows)) {
    const r = asObject(item);
    const id = digits(r.vod_id || r.id);
    if (!id) continue;
    const continu = num(r.vod_continu);
    const total =
      continu || num(r.vod_total) || num(r.d_total) || num(r.total);
    const remark =
      trim(r.new_continue || r.vod_remarks) ||
      (continu === 0 && !num(r.vod_total) ? "电影" : "");
    out.push({
      id,
      title: pick(r.title || r.vod_name || r.c_name, "未命名"),
      cover: trim(r.pic || r.vod_pic || r.c_pic),
      year: str(trim(r.vod_year)).slice(0, 4),
      score: trim(r.score || r.vod_scroe || r.vod_douban_score),
      total,
      area: trim(r.vod_area),
      remark,
      desc: trim(r.cf_name),
    });
  }
  return out;
}

function buildRemark(row) {
  const bits = [];
  if (row.year) bits.push(str(row.year).slice(0, 4));
  if (row.remark) bits.push(row.remark);
  else if (row.total > 0) bits.push(`共${row.total}集`);
  if (!bits.length && row.desc) bits.push(row.desc);
  return bits.join(" · ");
}

function mapVod(row) {
  return {
    vod_id: packRef(row.id, row),
    vod_name: row.title,
    vod_pic: gzImageUrl(row.cover),
    type_id: "",
    type_name: "",
    vod_remarks: buildRemark(row),
    vod_year: str(row.year).slice(0, 4),
    vod_douban_score: row.score || "",
  };
}

// ==================== ref 打包（列表 → 详情 透传元数据） ====================

function b64uEncode(s) {
  return Buffer.from(String(s), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function b64uDecode(s) {
  let t = String(s).replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  return Buffer.from(t, "base64").toString("utf8");
}

function packRef(id, row) {
  const payload = {
    t: pick(row.title),
    c: row.cover || "",
    s: pick(row.score),
    y: pick(row.year),
    n: num(row.total),
    r: pick(row.remark),
    a: pick(row.area),
    v: 330,
  };
  if (!payload.t && !payload.c) return id;
  return `${id}~${b64uEncode(JSON.stringify(payload))}`;
}

function unpackRef(refId) {
  const s = str(refId);
  const i = s.indexOf("~");
  if (i < 0) return { id: digits(s), meta: null };
  const id = digits(s.slice(0, i));
  let meta = null;
  try {
    const m = JSON.parse(b64uDecode(s.slice(i + 1)));
    if (m && typeof m === "object") meta = m;
  } catch (_) {
    meta = null;
  }
  return { id, meta };
}

// ==================== 详情数据 ====================

function gzParseParam(text) {
  const s = str(text).replace(/&amp;/g, "&").replace(/^\?/, "");
  const out = {};
  for (const kv of s.split("&")) {
    const i = kv.indexOf("=");
    if (i <= 0) continue;
    out[kv.slice(0, i)] = kv.slice(i + 1);
  }
  return out;
}

function gzResRank(res) {
  const s = str(res).toLowerCase();
  if (s === "4k" || s === "2160") return 2160;
  if (s === "2k" || s === "1440") return 1440;
  const n = parseInt(s.replace(/\D+/g, ""), 10);
  return Number.isNaN(n) ? 0 : n;
}

function gzBuildPlayId(vurlId, param) {
  if (!param) return str(vurlId);
  return `${str(vurlId)}|||p:${b64uEncode(param)}`;
}

function gzReadPlayId(raw) {
  const s = str(raw);
  const i = s.indexOf("|||");
  if (i < 0) return { id: digits(s), param: "" };
  const id = digits(s.slice(0, i));
  const tail = s.slice(i + 3);
  if (tail.startsWith("p:")) {
    try {
      return { id, param: b64uDecode(tail.slice(2)) };
    } catch (_) {
      return { id, param: "" };
    }
  }
  // 兼容宿主直接传入原始 query 串
  return { id, param: /=/.test(tail) ? tail : "" };
}

async function loadDetailMeta(vodId) {
  const tasks = [
    gzApi("/App/IndexPlay/playInfo", { vod_id: String(vodId) }).catch((e) => {
      logWarn(`playInfo 失败 vod=${vodId}: ${e.message}`);
      return null;
    }),
    gzApi("/App/Resource/Vod/showOne", { d_id: String(vodId) }).catch((e) => {
      logWarn(`线路列表失败 vod=${vodId}: ${e.message}`);
      return null;
    }),
  ];
  const [info, vod] = await Promise.all(tasks);
  const vodInfo = asObject(info && info.vodInfo);

  const found = [];
  for (const c of asArray(vod && vod.vurl_clouds)) {
    const o = asObject(c);
    const cid = digits(o.id);
    if (!cid) continue;
    if (found.some((x) => x.id === cid)) continue;
    found.push({ id: cid, name: pick(o.name, `线路${found.length + 1}`) });
  }
  // 默认优先 vurl_cloud_id=2（官方线路），其余依次追加
  const main = found.find((c) => c.id === "2") || { id: "2", name: "官方线路" };
  const clouds = [main, ...found.filter((c) => c.id !== "2")];
  return { vodInfo, clouds };
}

async function loadEpisodes(vodId, cloudId) {
  const d = await gzApi("/App/Resource/Vurl/show", {
    vurl_cloud_id: String(cloudId),
    vod_d_id: String(vodId),
  });
  return asRows(d);
}

function gzBuildEpisodes(vodId, rows) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const item = asObject(rows[i]);
    const play = asObject(item.play);
    const keys = Object.keys(play)
      .filter((k) => {
        const ent = asObject(play[k]);
        if (str(ent.show_type) === "2") return false;
        return !!digits(gzParseParam(ent.param).vurl_id);
      })
      .sort((a, b) => gzResRank(b) - gzResRank(a));
    if (!keys.length) continue;

    let param = trim(asObject(play[keys[0]]).param);
    if (!param) continue;
    const q = gzParseParam(param);
    if (!q.vod_d_id && !q.vod_id) param += `&vod_id=${vodId}`;
    const vurlId = digits(q.vurl_id || item.id);
    if (!vurlId) continue;

    const titleRaw = trim(item.title);
    let name;
    if (rows.length === 1) {
      name = !titleRaw || /^\d+$/.test(titleRaw) ? "正片" : titleRaw;
    } else if (/^\d+$/.test(titleRaw)) {
      name = `第${parseInt(titleRaw, 10)}集`;
    } else {
      name = titleRaw || `第${i + 1}集`;
    }
    out.push({ name, playId: gzBuildPlayId(vurlId, param) });
  }
  return out;
}

// ==================== 播放 ====================

function gzIsAdUrl(u) {
  const s = str(u);
  if (!s) return false;
  return GZ_IS_AD_RE.test(s);
}

async function gzPlayRef() {
  if (GZ_STATE.playRef && kbNow() - GZ_STATE.playRefLoadedAt < PLAY_REF_TTL) {
    return GZ_STATE.playRef;
  }
  let ref = "";
  try {
    const ui = await gzApi("/App/UserInfo/getUserInfo", {});
    ref = trim(ui && ui.playRef);
  } catch (_) {}
  GZ_STATE.playRef = /^https?:\/\//i.test(ref) ? ref : GZ_PLAY_REFERER;
  GZ_STATE.playRefLoadedAt = kbNow();
  return GZ_STATE.playRef;
}

async function gzPlayHeader() {
  const ref = await gzPlayRef();
  return { "User-Agent": GZ_PLAY_UA, Referer: ref };
}

function gzLinkRemainingSeconds(url) {
  const seg = str(url).split("/")[4] || "";
  if (!/^\d{14}$/.test(seg)) return null;
  const ms = Date.parse(
    `${seg.slice(0, 4)}-${seg.slice(4, 6)}-${seg.slice(6, 8)}T` +
      `${seg.slice(8, 10)}:${seg.slice(10, 12)}:${seg.slice(12, 14)}+08:00`
  );
  if (!Number.isFinite(ms)) return null;
  return Math.round((ms - qhe() * 1000) / 1000);
}

async function gzFetchStream(body) {
  let lastErr = null;
  for (let attempt = 0; attempt < STREAM_RETRIES; attempt++) {
    const d = await gzApi("/App/Resource/VurlDetail/showOne", body);
    const url = trim(d && (d.url || d.play_url || d.m3u8_url));
    if (!/^https?:\/\//i.test(url)) throw gzError("播放地址为空");
    const left = gzLinkRemainingSeconds(url);
    if (left === null || left >= MIN_LINK_TTL) return url;
    lastErr = gzError(`播放地址有效期不足(${left}s)`);
    if (attempt + 1 < STREAM_RETRIES) await delay(120 + attempt * 80);
  }
  throw lastErr || gzError("瓜子播放地址已过期或有效期不足");
}

// ==================== OmniBox handlers ====================

async function home(params, context) {
  try {
    await gzInitImage(context);
    const classList = CATEGORIES.map((c) => ({ type_id: c.tid, type_name: c.name }));
    const filters = buildFilters();
    let list = [];
    try {
      const cached = await cacheGet(HOME_KEY);
      if (cached && Array.isArray(cached.list) && cached.list.length) {
        list = cached.list;
      } else {
        const d = await gzApi("/App/IndexList/index", {
          ns: "",
          nt: kbNow(),
          pid: "1",
        });
        const seen = {};
        const rows = [];
        for (const g of asRows(d)) {
          for (const it of asRows(asObject(g).list)) {
            const id = digits(asObject(it).vod_id);
            if (!id || seen[id]) continue;
            seen[id] = 1;
            rows.push(it);
          }
        }
        list = normRows(rows).map(mapVod);
        if (list.length) await cacheSet(HOME_KEY, { list }, 300);
      }
    } catch (e) {
      await logWarn(`[home] 推荐加载失败: ${e.message}`);
    }
    await logInfo(`[home] class=${classList.length}, list=${list.length}`);
    return { class: classList, list, filters };
  } catch (e) {
    await logError(`[home] 失败: ${e.message}`);
    return { class: [], list: [] };
  }
}

async function category(params, context) {
  try {
    await gzInitImage(context);
    const raw = str((params && (params.categoryId || params.typeId || params.id)) || "");
    let tid = digits(raw);
    if (raw.startsWith("lib:")) tid = digits(raw.split(":")[1] || "") || "1";
    if (!tid) tid = "1";
    const page = Math.max(1, num(params && params.page) || 1);
    const f = asObject((params && (params.filters || params.extend)) || {});
    const sub = trim(f.sub);
    const area = trim(f.area);
    const year = trim(f.year);
    const sort = pick(f.sort, "d_id");
    await logInfo(
      `[category] tid=${tid}, page=${page}, sub=${sub}, area=${area}, year=${year}, sort=${sort}`
    );

    const d = await gzApi("/App/IndexList/indexList", {
      area: area || "0",
      sub,
      year: year || "0",
      pageSize: String(PAGE_SIZE),
      sort,
      page: String(page),
      tid,
    });
    const rows = normRows(asRows(d));
    const total = num(d && d.total);
    const list = rows.map(mapVod);
    const pagecount =
      total > 0
        ? Math.min(100, Math.ceil(total / PAGE_SIZE))
        : rows.length >= PAGE_SIZE
        ? page + 1
        : page;
    await logInfo(`[category] tid=${tid} 返回 ${list.length} 条, total=${total}`);
    return { page, pagecount, total: total || list.length, list };
  } catch (e) {
    await logError(`[category] 失败: ${e.message}`);
    return { page: 1, pagecount: 0, total: 0, list: [] };
  }
}

async function detail(params, context) {
  try {
    await gzInitImage(context);
    const videoId = str((params && (params.videoId || params.id || params.vodId)) || "");
    if (!videoId) return { list: [] };
    const parsed = unpackRef(videoId);
    const vodId = parsed.id;
    const meta = parsed.meta || {};
    if (!vodId) return { list: [] };

    await logInfo(`[detail] videoId=${vodId}, hasMeta=${!!parsed.meta}`);
    const { vodInfo, clouds } = await loadDetailMeta(vodId);

    const sources = [];
    for (const cloud of clouds) {
      try {
        const rows = await loadEpisodes(vodId, cloud.id);
        const eps = gzBuildEpisodes(vodId, rows);
        if (eps.length) {
          sources.push({
            name: pick(cloud.name, "瓜子线路"),
            episodes: eps,
          });
        }
      } catch (e) {
        await logWarn(`[detail] 线路 ${cloud.id} 加载失败: ${e.message}`);
      }
    }
    if (!sources.length) await logWarn(`[detail] catalog-empty vod_id=${vodId}`);
    if (!sources.length && !trim(vodInfo.vod_name) && !trim(meta.t)) {
      return { list: [] };
    }

    let cover = trim(vodInfo.vod_pic || meta.c);
    if (!cover) {
      // 详情接口偶尔不带封面（列表里有），用片名回查一次
      const titleKey = trim(vodInfo.vod_name);
      if (titleKey) {
        try {
          const sd = await gzApi("/App/Index/findMoreVod", {
            keywords: titleKey,
            ns: "",
            nt: kbNow(),
            order_val: "1",
          });
          const hits = normRows(asRows(sd));
          const hit = hits.find((x) => x.id === String(vodId)) || hits[0];
          if (hit && hit.cover) cover = hit.cover;
        } catch (e) {
          await logWarn(`[detail] 封面回查失败: ${e.message}`);
        }
      }
    }
    if (cover && !/^https?:\/\//i.test(cover)) {
      cover = cover.startsWith("/") ? IMG_PREFIX + cover : `${IMG_PREFIX}/${cover}`;
    }
    const title = pick(vodInfo.vod_name, meta.t || `瓜子影视 ${vodId}`);
    const remarks = pick(vodInfo.new_continue, meta.r);
    const totalEps = sources.reduce((m, s) => Math.max(m, s.episodes.length), 0);

    let remarkText = remarks;
    if (!remarkText) {
      if (num(vodInfo.vod_continu) === 0 && !num(vodInfo.vod_total)) remarkText = "电影";
      else if (totalEps > 0) remarkText = `全${totalEps}集`;
    }

    const item = {
      vod_id: videoId,
      vod_name: title,
      vod_pic: gzImageUrl(cover),
      vod_year: pick(vodInfo.vod_year, meta.y).slice(0, 4),
      vod_area: pick(vodInfo.vod_area, meta.a),
      vod_actor: trim(vodInfo.vod_actor),
      vod_director: trim(vodInfo.vod_director),
      vod_douban_score: pick(vodInfo.vod_scroe || vodInfo.vod_douban_score, meta.s),
      vod_remarks: remarkText,
      vod_content: trim(vodInfo.vod_use_content),
      vod_play_sources: sources,
    };
    await logInfo(`[detail] 《${title}》线路=${sources.length}, 集数=${totalEps}`);
    return { list: [item] };
  } catch (e) {
    await logError(`[detail] 失败: ${e.message}`);
    return { list: [] };
  }
}

async function search(params, context) {
  try {
    await gzInitImage(context);
    const keyword = trim(
      (params && (params.keyword || params.wd || params.q || params.kw)) || ""
    );
    const page = Math.max(1, num(params && params.page) || 1);
    if (!keyword) return { page: 1, pagecount: 1, total: 0, list: [] };
    if (page > 1) return { page, pagecount: 1, total: 0, list: [] };

    await logInfo(`[search] keyword=${keyword}, page=${page}`);
    const key = `${SEARCH_KEY}:${md5Hex(keyword)}`;
    const cached = await cacheGet(key);
    if (cached && Array.isArray(cached.list)) {
      await logInfo(`[search] 命中缓存 ${cached.list.length} 条`);
      return { page: 1, pagecount: 1, total: cached.list.length, list: cached.list };
    }

    const d = await gzApi("/App/Index/findMoreVod", {
      keywords: keyword,
      ns: "",
      nt: kbNow(),
      order_val: "1",
    });
    const rows = normRows(asRows(d));
    const list = rows.map(mapVod);
    if (list.length) await cacheSet(key, { list }, 300);
    await logInfo(`[search] 返回 ${list.length} 条`);
    return { page: 1, pagecount: 1, total: list.length, list };
  } catch (e) {
    await logError(`[search] 失败: ${e.message}`);
    return { page: 1, pagecount: 0, total: 0, list: [] };
  }
}

async function play(params, context) {
  const flag = (params && params.flag) || "play";
  let header = { "User-Agent": GZ_PLAY_UA, Referer: GZ_PLAY_REFERER };
  try {
    const rawId = str((params && (params.playId || params.id)) || "");
    if (!rawId) throw new Error("playId 不能为空");
    let { id: vurlId, param } = gzReadPlayId(rawId);

    // 兼容宿主直接拿影片级 vod_id（packed ref）调 play：取第一条线路第一集
    if (!param && rawId.includes("~")) {
      const vodId = unpackRef(rawId).id;
      if (vodId) {
        try {
          const { clouds } = await loadDetailMeta(vodId);
          for (const cloud of clouds) {
            const eps = gzBuildEpisodes(vodId, await loadEpisodes(vodId, cloud.id));
            if (eps.length) {
              const first = gzReadPlayId(eps[0].playId);
              vurlId = first.id;
              param = first.param;
              break;
            }
          }
        } catch (e) {
          await logWarn(`[play] 回退取第一集失败: ${e.message}`);
        }
      }
    }
    if (!param) {
      await logWarn(`[play] 缺少播放参数 playId=${rawId}`);
      return { urls: [], flag, header, parse: 0 };
    }

    const q = gzParseParam(param);
    const vid = digits(q.vurl_id || vurlId);
    if (!vid) throw new Error("播放参数缺少 vurl_id");
    const vodId = digits(q.vod_d_id || q.vod_id);
    const domainType = trim(q.domain_type) || "8";

    header = await gzPlayHeader();
    await logInfo(`[play] vurlId=${vid}, vodId=${vodId}, flag=${flag}`);

    const order = [];
    for (const r of [str(q.resolution).toLowerCase(), "1080", "720", "480"]) {
      if (!r || order.includes(r) || !/^\d{3,4}$/.test(r)) continue;
      order.push(r);
    }

    const urls = [];
    const seen = {};
    let lastErr = null;
    for (const res of order) {
      if (urls.length >= PLAY_MAX_LINES) break;
      try {
        const url = await gzFetchStream({
          domain_type: domainType,
          vod_id: vodId,
          type: "play",
          resolution: res,
          vurl_id: String(vid),
        });
        if (seen[url]) continue;
        seen[url] = 1;
        urls.push({ name: `线路${urls.length + 1} · ${res}P`, url });
      } catch (e) {
        lastErr = e;
        await logWarn(`[play] ${res}P 取流失败: ${e.message}`);
      }
    }
    if (!urls.length) throw lastErr || new Error("瓜子播放地址为空");
    await logInfo(`[play] 返回 ${urls.length} 条线路，首条=${urls[0].url}`);
    return { urls, flag, header, parse: 0 };
  } catch (e) {
    if (/会员|付费|购买|充值|VIP/i.test(str(e && e.message))) {
      await logWarn(`[play] 站方会员专享: ${e.message}`);
    } else {
      await logError(`[play] 失败: ${e.message}`);
    }
    return { urls: [], flag, header, parse: 0 };
  }
}

module.exports = { home, category, detail, search, play };

runner.run(module.exports);
