// @name 下饭影视
// @version 1.0.0
// @downloadURL https://raw.githubusercontent.com/wflijunnan/Omnibox/main/下饭影视.js
// @indexs 1

/**
 * 下饭影视（下饭|秒播）—— OmniBox JS 源
 *
 * 协议逻辑抽取自猫爪（kstore）bundle 中 key=juxiafan 的原始模块（App 在线协议），
 * 仅补充了 OmniBox 的 home / category / detail / search / play 适配层。
 *
 * 说明：
 *   - 源站可能随时更换域名或调整签名，如失效请以站点最新版为准；
 *   - 如遇解析失败，日志以 [juxiafan] 开头。
 */
const __OWNER = "wflijunnan", __REPO = "Omnibox";
let OmniBox;
try { OmniBox = require("omnibox_sdk"); } catch (_) { OmniBox = null; }
let runner;
try { runner = require("spider_runner"); } catch (_) { runner = { run() {} }; }

// ===== 抽取自猫爪 bundle 的原始模块（key=juxiafan）=====
const __m = (function () {
var Y2t=Object.create;
var yj=Object.defineProperty;
var Q2t=Object.getOwnPropertyDescriptor;
var K2t=Object.getOwnPropertyNames;
var Z2t=Object.getPrototypeOf;
var J2t=Object.prototype.hasOwnProperty;
var lze=(e,t,n,o)=>{if(t&&typeof t=="object"||typeof t=="function")for(let c of K2t(t))!J2t.call(e,c)&&c!==n&&yj(e,c,{get:()=>t[c],enumerable:!(o=Q2t(t,c))||o.enumerable});return e};
var k0=(e,t,n)=>(n=e!=null?Y2t(Z2t(e)):{},lze(t||!e||!e.__esModule?yj(n,"default",{value:e,enumerable:!0}):n,e));
function S0(e=[],t={},n=void 0){let o={class:e,filters:t};return n&&(o.list=n),o}
var zOt=2147483647;
function Oe({page:e=1,pagecount:t=1,limit:n,total:o,list:c=[]}={}){let u={page:hz(e,1),pagecount:hz(t,1),list:c};return n!==void 0&&(u.limit=hz(n,0)),o!==void 0&&(u.total=hz(o,0)),u}
function c0(e=[]){return{list:e}}
function v0({url:e="",parse:t=0,header:n,format:o,jx:c,extra:u,subs:d,lrc:m,lyric:g,danmaku:y}={}){let A={parse:t,url:e};return n!==void 0&&(A.header=n),o!==void 0&&(A.format=o),c!==void 0&&(A.jx=c),u!==void 0&&(A.extra=u),d!==void 0&&(A.subs=d),m!==void 0&&(A.lrc=m),g!==void 0&&(A.lyric=g),y!==void 0&&(A.danmaku=y),A}
function hz(e,t){let n=Number(e);return Number.isFinite(n)?Math.max(0,Math.min(zOt,Math.floor(n))):t}
function qOt(e){return String(e??"").trim().replace(/\$|#/g," ").replace(/<|>|《|》/g,"").replace(/\s+/g," ").trim()}
function YOt(e){return String(e??"").trim().replace(/\$/g," ").replace(/<|>/g,"").replace(/\s+/g," ").trim()}
function Kr(e,t){return`${qOt(e)}$${String(t??"")}`}
function Hr(e,t){return{name:YOt(e),urls:t.filter(Boolean).map(n=>typeof n=="string"?n:Kr(n.name,n.id)).join("#")}}
function Ai(e){let t=e.filter(n=>n&&n.name&&n.urls);return{vod_play_from:t.map(n=>n.name).join("$$$"),vod_play_url:t.map(n=>n.urls).join("$$$")}}
function o0(e={}){return Wa0({vod_id:e.id??e.vod_id,vod_name:e.name??e.vod_name,vod_pic:e.pic??e.vod_pic,vod_remarks:e.remarks??e.vod_remarks,vod_tag:e.tag??e.vod_tag,type_name:e.typeName??e.type_name,style:e.style})}
function g0(e={}){let t=Wa0({vod_id:e.id??e.vod_id,vod_name:e.name??e.vod_name,vod_pic:e.pic??e.vod_pic,vod_year:e.year??e.vod_year,vod_area:e.area??e.vod_area,vod_actor:e.actor??e.vod_actor,vod_director:e.director??e.vod_director,vod_content:e.content??e.vod_content,vod_tag:e.tag??e.vod_tag,action:e.action,style:e.style});return e.sources&&Object.assign(t,Ai(e.sources)),e.vod_play_from&&(t.vod_play_from=e.vod_play_from),e.vod_play_url&&(t.vod_play_url=e.vod_play_url),t}
function Wa0(e){return Object.fromEntries(Object.entries(e).filter(([,t])=>t!=null))}
var fbe=k0(require("node:http"),1);
var dbe=k0(require("node:https"),1);
var v80=k0(require("node:zlib"),1);
var ug=k0(require("node:crypto"),1);
var _80=["http://43.248.128.122:578"];
var cbe="1.0.23";
var L2r="23";
var M2r="9D3F7BAD0E160DD63437A1D3267AE87C426700E376D505809E1055BBA42C15E9";
var $2r="bwv/apisec/ecdh-signkey/v1";
var U2r="bwv/apisec/ecdh-bodykey/v1";
var w80="/juxiafan/mino_auth";
var F2r=600;
var DP=24;
var S80="okhttp/4.12.0";
var y80=[{type_id:"1",type_name:"\u7535\u5F71"},{type_id:"2",type_name:"\u8FDE\u7EED\u5267"},{type_id:"3",type_name:"\u7EFC\u827A"},{type_id:"4",type_name:"\u52A8\u6F2B"},{type_id:"22",type_name:"\u6F2B\u5267"},{type_id:"20",type_name:"\u77ED\u5267"},{type_id:"21",type_name:"\u5C11\u513F"},{type_id:"23",type_name:"\u7EAA\u5F55\u7247"}];
var W2r=[obe("area","\u5730\u533A","\u5168\u90E8:,\u5927\u9646:\u5927\u9646,\u9999\u6E2F:\u9999\u6E2F,\u53F0\u6E7E:\u53F0\u6E7E,\u7F8E\u56FD:\u7F8E\u56FD,\u65E5\u672C:\u65E5\u672C,\u97E9\u56FD:\u97E9\u56FD,\u82F1\u56FD:\u82F1\u56FD,\u6CD5\u56FD:\u6CD5\u56FD,\u5FB7\u56FD:\u5FB7\u56FD,\u6CF0\u56FD:\u6CF0\u56FD,\u5370\u5EA6:\u5370\u5EA6"),obe("year","\u5E74\u4EFD","\u5168\u90E8:,2026:2026,2025:2025,2024:2024,2023:2023,2022:2022,2021:2021,2020:2020,2019:2019,2018:2018"),obe("sort","\u6392\u5E8F","\u6700\u65B0:time,\u6700\u70ED:hits,\u8BC4\u5206:score,\u672C\u5468:hits_week,\u672C\u6708:hits_month,\u597D\u8BC4:up")];
function E80(e={}){let t=n6r(e.config?.juxiafan?.hosts||e.config?.juxiafan?.url||_80),n={db:e.db,hosts:t,hostIndex:0,siteUrl:t[0],auth:{deviceId:"",risk:"1"},loaded:!1,loadingPromise:null,session:null,filtersCache:new Map};return{meta:{key:"juxiafan",name:"\u4E0B\u996D|\u79D2\u64AD",type:3},async init(){return await HS(n),{}},async home(){await HS(n);let o=Object.fromEntries(y80.map(({type_id:c})=>[c,W2r]));return S0(y80,o,[])},async homeVideo(){return this.category({body:{id:"1",page:1}})},async category(o){await HS(n),await zS(n);let c=o.body||{},u=String(c.id||c.tid||"1"),d=GS(c.page||c.pg||1),m=c.extend||c.filters||{},g=await jZ(n,"/api/v1/category/videos",{type_id:u,year:PP(m.year,"year"),area:PP(m.area,"area"),lang:PP(m.lang,"lang"),class:PP(m.class||m.sub,"class"),sort:PP(m.sort,"sort")||"time",page:String(d),page_size:String(DP)}),y=g?.pagination||{};return Oe({page:d,pagecount:GS(y.total_pages||y.totalPages)||(xbe(g?.videos).length>=DP?d+1:d),limit:DP,total:GS(y.total),list:xbe(g?.videos)})},async detail(o){await HS(n),await zS(n);let c=Array.isArray(o.body?.id)?o.body.id:[o.body?.id],u=[];for(let d of c.filter(Boolean)){let m=String(d).split("|")[0];m&&u.push(await q2r(n,m))}return c0(u)},async play(o){await HS(n),await zS(n);let c=String(o.body?.id||"").trim();if(!c)throw new Error("\u79D2\u770B\u64AD\u653E\u53C2\u6570\u4E3A\u7A7A");let u=c.split("||")[0],d=await jZ(n,"/api/v1/vod/ticket",{token:u},{method:"POST"}),m=Y2r(d?.ticket),g=String(m?.url||"").trim();if(!g)throw new Error("\u79D2\u770B\u64AD\u653E\u5730\u5740\u4E3A\u7A7A");let y=K2r(n,u,m),A=A80(y,g);if(Z2r(y,g)){if(Number(y.parseSecret)===1)throw new Error("\u8BE5\u7EBF\u8DEF\u9700\u8981\u89E3\u6790\u5BC6\u94A5\uFF08\u670D\u52A1\u7AEF\u7F6E parse_secret=1\uFF09");let _=J2r(n,y),S=null;for(let T of _)try{let R=await e6r(T,g,A);if(R.encryption===1)throw new Error("\u89E3\u6790\u7ED3\u679C\u88AB\u52A0\u5BC6");let C=t6r(R.url);if(!C)throw new Error("\u89E3\u6790\u7ED3\u679C\u4E3A\u7A7A");let O=A80(y,C);return v0({parse:0,url:C,header:O,format:sbe(C)})}catch(R){S=R}if(r6r(g))return v0({parse:0,url:g,header:A,format:sbe(g)});if(_.length)return v0({parse:1,url:_[0]+g,header:A});throw S||new Error("\u79D2\u770B\u89E3\u6790\u63A5\u53E3\u4E3A\u7A7A")}return v0({parse:0,url:g,header:A,format:sbe(g)})},async search(o){await HS(n),await zS(n);let c=o.body||{},u=String(c.wd||c.key||"").trim();if(!u)return Oe({list:[]});let d=GS(c.page||c.pg||1),m=await jZ(n,"/api/v1/search",{wd:u,page:String(d),page_size:String(DP)});return Oe({page:d,pagecount:GS(m?.total_pages||m?.totalPages)||d,limit:DP,total:GS(m?.total),list:xbe(m?.hits)})}}}
async function HS(e){if(e.loaded)return;if(e.loadingPromise)return e.loadingPromise;let t=(async()=>{let n=e.db?await e.db.get(w80,{}):{};e.auth=Object.assign({},n&&typeof n=="object"?n:{}),e.auth.deviceId||(e.auth.deviceId=ug.default.randomBytes(8).toString("hex"),e.auth.risk="1",await V2r(e)),e.loaded=!0})();e.loadingPromise=t;try{await t}finally{e.loadingPromise===t&&(e.loadingPromise=null)}}
async function V2r(e){e.db&&await e.db.set(w80,{deviceId:e.auth.deviceId,risk:e.auth.risk})}
async function zS(e,t=!1){let n=e.session;return!t&&n&&Date.now()<n.expiresAt-6e4?n:j2r(e)}
async function j2r(e){if(e.session?.pending)return e.session.pending;let t=(async()=>{let n=ug.default.createECDH("prime256v1");n.generateKeys();let o={platform:"android",version:cbe,device_id:e.auth.deviceId,client_pub:n.getPublicKey().toString("base64"),device_brand:"Xiaomi",device_manufacturer:"Xiaomi",device_model:"BVL-AN16",sig_src:"native",so_version:1},c=await ube(e,"/api/v1/security/init",o,{noSession:!0});if(!c?.session_id||!c?.server_pub)throw new Error("\u79D2\u770B\u5B89\u5168\u534F\u5546\u5931\u8D25");let u=n.computeSecret(Buffer.from(c.server_pub,"base64")),d=Buffer.from(c.session_id,"utf8");return e.session={sessionId:c.session_id,signKey:k80(u,d,Buffer.from($2r,"utf8")),bodyKey:k80(u,d,Buffer.from(U2r,"utf8")),serverTime:Number(c.server_time||Math.floor(Date.now()/1e3)),syncAt:Date.now(),expiresAt:Date.now()+Number(c.expires_in||F2r)*1e3,policy:c.sign_policy||"",pending:null},e.session})();e.session={pending:t};try{return await t}catch(n){throw e.session=null,n}}
async function jZ(e,t,n,o={}){let c=o.method||"GET",u=i6r(n),d=c==="GET"&&u?`${t}?${u}`:t;try{return await ube(e,d,c==="GET"?null:n,o)}catch(m){if(o.retry===!1||!R80(m))throw m;return await zS(e,!0),ube(e,d,c==="GET"?null:n,{...o,retry:!1})}}
async function ube(e,t,n,o={}){let c=null,u=e.hostIndex||0;for(let d=0;d<e.hosts.length;d++){e.hostIndex=(u+d)%e.hosts.length,e.siteUrl=e.hosts[e.hostIndex];try{return await H2r(e,t,n,o)}catch(m){if(c=m,R80(m)||o.noSession)throw m}}throw c||new Error(`\u79D2\u770B\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF1A${t}`)}
async function H2r(e,t,n,o={}){let c=o.method||(n==null?"GET":"POST"),u=c==="GET"?"":JSON.stringify(n??{}),d=o6r(Buffer.from(u,"utf8")),m={"X-Device-Risk":e.auth.risk||"1","X-Version-Code":L2r,"app-os":"android","app-api-verify-sign":M2r,"User-Agent":S80,"Accept-Encoding":"gzip"},g=o.noSession?null:await zS(e);if(g&&g.sessionId){let S=x6r(g),T=ug.default.randomBytes(16).toString("hex"),R=t.split("?")[0],C=a6r(t),O=[c.toUpperCase(),R,C,d,S,T,e.auth.deviceId,g.sessionId,cbe].join(`
`),P=s6r(g.signKey,O);Object.assign(m,{"X-Session-Id":g.sessionId,"X-Timestamp":S,"X-Nonce":T,"X-Sign":P,"X-Body-Sha256":d,"X-App-Version":cbe,"X-Device-Id":e.auth.deviceId})}u&&(m["Content-Type"]="application/json; charset=utf-8",m["Content-Length"]=Buffer.byteLength(u));let y=await G2r(e.siteUrl,c,t,m,u||null);if(y.status!==200)throw new Error(`\u79D2\u770B HTTP ${y.status}`);let A;try{A=JSON.parse(y.text)}catch{throw new Error(`\u79D2\u770B\u975E JSON \u54CD\u5E94: ${y.text.slice(0,120)}`)}if(g&&A?.data&&A.data.enc===1&&A.data.payload){let S=z2r(g.bodyKey,A.data.payload);A={...A,data:S}}let _=Number(A?.code??-1);if(_!==1&&_!==0){let S=new Error(`\u79D2\u770B\u63A5\u53E3 ${_}: ${A?.msg||""}`);throw S.code=_,S}return A.data}
function G2r(e,t,n,o,c){return new Promise((u,d)=>{let m;try{m=new URL(e)}catch{return d(new Error(`\u65E0\u6548\u63A5\u53E3\u5730\u5740\uFF1A${e}`))}let g=m.protocol==="https:",A=(g?dbe.default:fbe.default).request({hostname:m.hostname,port:m.port||(g?443:80),path:n,method:t,headers:o,timeout:15e3},_=>{let S=[];_.on("data",T=>S.push(T)),_.on("end",()=>{let T=Buffer.concat(S);if(String(_.headers["content-encoding"]||"").includes("gzip"))try{T=v80.default.gunzipSync(T)}catch{}u({status:_.statusCode,text:T.toString("utf8")})})});A.on("timeout",()=>A.destroy(new Error("\u8D85\u65F6"))),A.on("error",d),c&&A.write(c),A.end()})}
function z2r(e,t){let n=Buffer.from(String(t),"base64");if(n.length<28)throw new Error("\u5BC6\u6587\u8FC7\u77ED");let o=n.subarray(0,12),c=n.subarray(n.length-16),u=n.subarray(12,n.length-16),d=ug.default.createDecipheriv("aes-256-gcm",e,o);d.setAuthTag(c);let m=Buffer.concat([d.update(u),d.final()]).toString("utf8");return JSON.parse(m)}
async function q2r(e,t){let o=(await jZ(e,"/api/v1/video/detail",{id:t}))?.vod_info||{};if(!o.vod_id&&!o.vod_name)throw new Error("\u79D2\u770B\u8BE6\u60C5\u4E3A\u7A7A");let c=[],u=Array.isArray(o.vod_url_with_player)?o.vod_url_with_player:[];for(let d of u){let m=String(d?.url||"");if(!m)continue;let g={name:String(d?.name||d?.code||""),code:String(d?.code||""),parseApi:String(d?.parse_api||""),parseSecret:Number(d?.parse_secret||0)||0,extraParseApi:String(d?.extra_parse_api||""),userAgent:String(d?.user_agent||""),headers:String(d?.headers||""),linkFeatures:String(d?.link_features||""),unLinkFeatures:String(d?.un_link_features||""),parseAfterConfigEnable:String(d?.parse_after_config_enable||"")==="1",parseAfterConfigFeatures:String(d?.parse_after_config_features||""),parseAfterConfigUserAgent:String(d?.parse_after_config_user_agent||""),parseAfterConfigHeaders:String(d?.parse_after_config_headers||"")},y=[];for(let _ of m.split("#")){let S=_.trim();if(!S)continue;let T=S.indexOf("$"),R=T<0?"":S.slice(0,T),C=T<0?S:S.slice(T+1);C&&(y.push(Kr(R||`\u7B2C${y.length+1}\u96C6`,C)),Q2r(e,C,g))}if(!y.length)continue;let A=String(g.name||g.code||`\u7EBF\u8DEF${c.length+1}`).trim();c.push(Hr(A,y))}return g0({id:String(o.vod_id||t),name:o.vod_name||"",pic:o.vod_pic||o.vod_pic_thumb||"",remarks:o.vod_remarks||"",year:o.vod_year||"",area:o.vod_area||"",lang:o.vod_lang||"",actor:o.vod_actor||"",director:o.vod_director||"",content:o.vod_content||o.vod_blurb||"",...Ai(c)})}
function Y2r(e){let t=String(e||"").trim();if(!t)return null;let n=t.split(".")[0];try{return JSON.parse(Buffer.from(n,"base64").toString("utf8"))?.data||null}catch{return null}}
function Q2r(e,t,n){e.sourceMeta||(e.sourceMeta=new Map),e.sourceMeta.size>2e4&&e.sourceMeta.clear(),e.sourceMeta.set(t,n)}
function K2r(e,t,n){let o=e.sourceMeta&&e.sourceMeta.get(t)||{},c=(u,d)=>{for(let g of u){let y=n?.[g];if(y!=null&&y!=="")return y}let m=o[d];return m??""};return{name:c(["name"],"name"),code:c(["code"],"code"),parseApi:c(["parse_api","parseApi"],"parseApi"),parseSecret:Number(c(["parse_secret","parseSecret"],"parseSecret"))||0,extraParseApi:c(["extra_parse_api","extraParseApi"],"extraParseApi"),userAgent:c(["user_agent","userAgent"],"userAgent"),headers:c(["headers"],"headers"),linkFeatures:c(["link_features","linkFeatures"],"linkFeatures"),unLinkFeatures:c(["un_link_features","unLinkFeatures"],"unLinkFeatures"),parseAfterConfigEnable:String(c(["parse_after_config_enable","parseAfterConfigEnable"],"parseAfterConfigEnable"))==="1",parseAfterConfigFeatures:c(["parse_after_config_features","parseAfterConfigFeatures"],"parseAfterConfigFeatures"),parseAfterConfigUserAgent:c(["parse_after_config_user_agent","parseAfterConfigUserAgent"],"parseAfterConfigUserAgent"),parseAfterConfigHeaders:c(["parse_after_config_headers","parseAfterConfigHeaders"],"parseAfterConfigHeaders")}}
function Z2r(e,t){if(String(e.parseApi||"").trim().length>0)return!0;let n=String(t||"").toLowerCase();return lbe(e.linkFeatures,n)?!1:!!lbe(e.unLinkFeatures,n)}
function lbe(e,t){return String(e||"").split(",").map(o=>o.trim().toLowerCase()).filter(Boolean).some(o=>t.includes(o))}
function J2r(e,t){let n=[],o=c=>{let u=String(c||"").trim();if(!u)return;let d=/^https?:\/\//i.test(u)?u:u.startsWith("/")?e.siteUrl+u:"";d&&!n.includes(d)&&n.push(d)};o(t.parseApi);for(let c of String(t.extraParseApi||"").split(`
`))o(c);return n}
function T80(e,t){for(let n of String(e||"").split(`
`)){let o=n.trim();if(!o)continue;let c=o.indexOf(":");c<=0||(t[o.slice(0,c).trim()]=o.slice(c+1).trim())}return t}
function X2r(e){let t=T80(e.headers,{}),n=String(e.userAgent||"").trim();return t["User-Agent"]=n||S80,t}
function A80(e,t){let n=X2r(e);if(!e.parseAfterConfigEnable||!lbe(e.parseAfterConfigFeatures,String(t||"").toLowerCase()))return n;let o=T80(e.parseAfterConfigHeaders,{}),c=String(e.parseAfterConfigUserAgent||"").trim();return c&&(o["User-Agent"]=c),Object.assign(n,o)}
async function e6r(e,t,n){let o=await I80(e+t,n,8e3);if(!o)throw new Error("\u89E3\u6790\u63A5\u53E3\u54CD\u5E94\u4E3A\u7A7A");let c;try{c=JSON.parse(o.replace(/^\uFEFF/,""))}catch{throw new Error(`\u89E3\u6790\u63A5\u53E3\u975E JSON: ${o.slice(0,80)}`)}return{code:c?.code===void 0||c?.code===null?"":String(c.code),url:c?.url?String(c.url):"",encryption:c?.encryption===void 0||c?.encryption===null?0:Number(c.encryption)}}
function t6r(e){let t=String(e||"").trim();return t?(t=t.split("..").join("."),!/^http:\/\//i.test(t)&&!/^https:\/\//i.test(t)&&(t=`https:${t}`),t):""}
function r6r(e){return/^https?:\/\//i.test(e)&&/\.(m3u8|mp4|flv|mkv|ts|m4v|mov)(\?|#|$)/i.test(e)}
function I80(e,t,n=8e3,o=0){return new Promise(c=>{let u;try{u=new URL(e)}catch{return c("")}let d=u.protocol==="https:",g=(d?dbe.default:fbe.default).request({hostname:u.hostname,port:u.port||(d?443:80),path:u.pathname+u.search,method:"GET",timeout:n,headers:Object.assign({Accept:"*/*"},t||{}),rejectUnauthorized:!1},y=>{if([301,302,303,307,308].includes(y.statusCode)&&y.headers.location&&o<3){y.resume();let _=new URL(y.headers.location,e).toString();return c(I80(_,t,n,o+1))}let A=[];y.on("data",_=>A.push(_)),y.on("end",()=>c(Buffer.concat(A).toString("utf8")))});g.on("timeout",()=>g.destroy(new Error("\u8D85\u65F6"))),g.on("error",()=>c("")),g.end()})}
function obe(e,t,n){return{key:e,name:t,value:n.split(",").map(o=>{let[c,u=""]=o.split(":");return{n:c,v:u}})}}
function n6r(e){let n=(Array.isArray(e)?e:String(e||"").split(/[\s,，|]+/)).map(o=>String(o||"").trim().replace(/\/+$/,"")).filter(Boolean).map(o=>/^https?:\/\//i.test(o)?o:`http://${o}`);return[...new Set([...n,..._80])]}
function i6r(e){if(!e)return"";let t=[];for(let[n,o]of Object.entries(e))o==null||o===""||t.push(`${encodeURIComponent(n)}=${encodeURIComponent(String(o))}`);return t.sort((n,o)=>C80(n.split("=")[0],o.split("=")[0])).join("&")}
function a6r(e){let t=e.split("?")[1]||"";return t?t.split("&").filter(Boolean).map(n=>{let o=n.indexOf("=");return o<0?[n,""]:[n.slice(0,o),n.slice(o+1)]}).sort((n,o)=>C80(n[0],o[0])).map(([n,o])=>`${n}=${o}`).join("&"):""}
function C80(e,t){return e<t?-1:e>t?1:0}
function k80(e,t,n,o=32){let c=ug.default.createHmac("sha256",t).update(e).digest(),u=[],d=Buffer.alloc(0);for(let m=1;Buffer.concat(u).length<o;m++)d=ug.default.createHmac("sha256",c).update(Buffer.concat([d,n,Buffer.from([m])])).digest(),u.push(d);return Buffer.concat(u).subarray(0,o)}
var o6r=e=>ug.default.createHash("sha256").update(e).digest("hex");
var s6r=(e,t)=>ug.default.createHmac("sha256",e).update(t,"utf8").digest("hex");
function x6r(e){return String(e.serverTime+Math.floor((Date.now()-e.syncAt)/1e3))}
function sbe(e){let t=String(e||"").toLowerCase();if(t.includes(".m3u8"))return"application/vnd.apple.mpegurl";if(t.includes(".mp4"))return"video/mp4"}
function xbe(e){return(Array.isArray(e)?e:[]).map(t=>o0({id:t?.vod_id??t?.id,name:t?.vod_name??t?.title,pic:t?.vod_pic??t?.coverUrl,remarks:t?.vod_remarks||t?.updateInfo||t?.vod_score||t?.score||""})).filter(t=>t.vod_id&&t.vod_name)}
function PP(e,t){return e==null?"":typeof e=="object"?String(e[t]??e.v??"").trim():String(e).trim()}
function GS(e){let t=Number.parseInt(e,10);return Number.isFinite(t)&&t>0?t:0}
function R80(e){let t=Number(e?.code);return[4600,4601,4604,4609,401].includes(t)?!0:/签名错误|会话|会话已|登录|token|重新/i.test(String(e?.message||""))}


return { E80 };
})();

function __makeSpider() { return __m.E80({}); }

// ==================== OmniBox 适配层 ====================
function __log(level, msg) {
  try {
    if (OmniBox && typeof OmniBox.log === "function") OmniBox.log(level, "[juxiafan] " + msg);
    else console.log("[" + level + "] [juxiafan] " + msg);
  } catch (_) {}
}
function __str(v) { return v == null ? "" : String(v); }
function __b64e(obj) { return Buffer.from(JSON.stringify(obj), "utf8").toString("base64url"); }
function __b64d(s) { try { return JSON.parse(Buffer.from(String(s), "base64url").toString("utf8")); } catch (_) { return null; } }
function __packPlay(id, flag, others) {
  const o = { i: __str(id), f: __str(flag) };
  if (Array.isArray(others) && others.length) o.c = others;
  return "p:" + __b64e(o);
}
function __unpackPlay(v) {
  const s = __str(v);
  if (s.startsWith("p:")) {
    const o = __b64d(s.slice(2));
    if (o && typeof o === "object") return { i: __str(o.i), f: __str(o.f), c: Array.isArray(o.c) ? o.c : [] };
  }
  return { i: s, f: "", c: [] };
}
function __fixUrl(u) {
  let s = __str(u);
  const m = /\/proxy\/hxq\/([A-Za-z0-9_\-=]+)/.exec(s);
  if (m) {
    try { const p = Buffer.from(m[1], "base64url").toString("utf8"); if (/^https?:\/\//i.test(p)) s = p; } catch (_) {}
  }
  if (s.includes("***")) {
    const first = s.split("***")[0].split("|||")[0];
    if (/^https?:\/\//i.test(first)) s = first;
  }
  return s;
}
async function __sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function __retry(fn, times) {
  const n = times || 2;
  let last;
  for (let i = 0; i < n; i++) {
    try { return await fn(); } catch (e) { last = e; if (i + 1 < n) await __sleep(350); }
  }
  throw last;
}
function __cleanText(v) {
  return __str(v).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").trim();
}
function __mapVod(v) {
  if (!v || typeof v !== "object") return null;
  const id = __str(v.vod_id != null ? v.vod_id : (v.id != null ? v.id : ""));
  if (!id) return null;
  const out = {
    vod_id: id,
    vod_name: __str(v.vod_name || v.name || ""),
    vod_pic: __str(v.vod_pic || v.pic || ""),
    vod_remarks: __str(v.vod_remarks || v.remarks || ""),
  };
  if (v.vod_year) out.vod_year = __str(v.vod_year);
  if (v.vod_area) out.vod_area = __str(v.vod_area);
  if (v.vod_actor) out.vod_actor = __str(v.vod_actor);
  if (v.vod_director) out.vod_director = __str(v.vod_director);
  return out;
}
function __listOf(res) {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.list)) return res.list;
  return [];
}

let __sp = null;
let __spLoading = null;
async function __getSpider() {
  if (__sp) return __sp;
  if (!__spLoading) {
    __spLoading = (async () => {
      const sp = __makeSpider();
      if (sp && typeof sp.init === "function") {
        try { await sp.init({}); } catch (e) { await __log("warn", "init 失败: " + (e && e.message || e)); }
      }
      return sp;
    })().catch((e) => { __spLoading = null; throw e; });
  }
  __sp = await __spLoading;
  return __sp;
}

async function home(params, context) {
  try {
    const sp = await __getSpider();
    const res = (await sp.home()) || {};
    let classes = Array.isArray(res.class) ? res.class : [];
    classes = classes.map((c) => ({ type_id: __str(c.type_id != null ? c.type_id : c.id), type_name: __str(c.type_name || c.name || "") })).filter((c) => c.type_id);
    const filters = (res.filters && typeof res.filters === "object") ? res.filters : {};
    let list = __listOf(res);
    if (!list.length && typeof sp.homeVideo === "function") {
      try { list = __listOf(await sp.homeVideo()); } catch (e) { await __log("warn", "homeVideo 失败: " + (e && e.message || e)); }
    }
    if (!list.length && classes.length && typeof sp.category === "function") {
      try {
        const cid = classes[0].type_id;
        const r = await sp.category({ body: { id: cid, tid: cid, page: 1, pg: 1, extend: {}, filters: {} }, id: cid, tid: cid, page: 1, extend: {}, filters: {} });
        list = __listOf(r);
      } catch (e) { await __log("warn", "首页回退分类失败: " + (e && e.message || e)); }
    }
    const out = list.map(__mapVod).filter(Boolean);
    await __log("info", "home 分类=" + classes.length + " 推荐=" + out.length);
    return { class: classes, filters, list: out };
  } catch (e) {
    await __log("error", "home 失败: " + (e && e.message || e));
    return { class: [], filters: {}, list: [] };
  }
}

async function category(params, context) {
  const page = Math.max(1, Number(params && params.page) || 1);
  try {
    const sp = await __getSpider();
    const id = __str((params && (params.categoryId || params.typeId || params.id)) || "1");
    const flt = (params && (params.filters || params.extend)) || {};
    const body = Object.assign({ id, tid: id, page, pg: page, extend: flt, filters: flt }, flt);
    const res = await sp.category({ body, id, tid: id, page, pg: page, extend: flt, filters: flt });
    const out = __listOf(res).map(__mapVod).filter(Boolean);
    const r = res && !Array.isArray(res) ? res : {};
    const pagecount = Number(r.pagecount) || (out.length >= 20 ? page + 1 : page);
    await __log("info", "category id=" + id + " page=" + page + " 返回=" + out.length);
    return { page: Number(r.page) || page, pagecount, limit: Number(r.limit) || out.length, total: Number(r.total) || out.length, list: out };
  } catch (e) {
    await __log("error", "category 失败: " + (e && e.message || e));
    return { page, pagecount: 0, limit: 0, total: 0, list: [] };
  }
}

async function search(params, context) {
  const page = Math.max(1, Number(params && params.page) || 1);
  const keyword = __str(params && (params.keyword || params.wd || params.key || params.query || "")).trim();
  if (!keyword) return { page, pagecount: 0, limit: 0, total: 0, list: [] };
  try {
    const sp = await __getSpider();
    const body = { wd: keyword, key: keyword, keyword, text: keyword, page, pg: page };
    const res = await sp.search({ body, wd: keyword, key: keyword, page, pg: page });
    const out = __listOf(res).map(__mapVod).filter(Boolean);
    const r = res && !Array.isArray(res) ? res : {};
    await __log("info", "search " + keyword + " 返回=" + out.length);
    return { page: Number(r.page) || page, pagecount: Number(r.pagecount) || (out.length >= 20 ? page + 1 : page), limit: Number(r.limit) || out.length, total: Number(r.total) || out.length, list: out };
  } catch (e) {
    await __log("error", "search 失败: " + (e && e.message || e));
    return { page, pagecount: 0, limit: 0, total: 0, list: [] };
  }
}

function __buildRawSources(d) {
  const sources = [];
  if (Array.isArray(d.vod_play_sources) && d.vod_play_sources.length) {
    for (const s of d.vod_play_sources) {
      if (!s) continue;
      const flag = __str(s.flag || s.from || s.name || "");
      const eps = [];
      (Array.isArray(s.episodes) ? s.episodes : []).forEach((ep, i) => {
        if (!ep) return;
        if (typeof ep === "string") {
          const idx = ep.indexOf("$");
          const nm = idx >= 0 ? ep.slice(0, idx) : "第" + (i + 1) + "集";
          const tg = idx >= 0 ? ep.slice(idx + 1) : ep;
          if (tg) eps.push({ name: nm || ("第" + (i + 1) + "集"), target: __str(tg) });
          return;
        }
        const target = ep.url != null ? ep.url : (ep.id != null ? ep.id : (ep.playId != null ? ep.playId : ep.vod_id));
        if (target == null || target === "") return;
        eps.push({ name: __str(ep.name || ep.title || ("第" + (i + 1) + "集")), target: __str(target) });
      });
      if (eps.length) sources.push({ name: flag || ("线路" + (sources.length + 1)), flag, episodes: eps });
    }
  }
  if (!sources.length) {
    const froms = __str(d.vod_play_from || "").split("$$$");
    const urls = __str(d.vod_play_url || "").split("$$$");
    for (let i = 0; i < urls.length; i++) {
      const flag = __str(froms[i] || ("线路" + (i + 1))).trim();
      const eps = [];
      for (const part of __str(urls[i] || "").split("#")) {
        if (!part) continue;
        const idx = part.indexOf("$");
        const nm = idx >= 0 ? part.slice(0, idx) : ("第" + (eps.length + 1) + "集");
        const tg = idx >= 0 ? part.slice(idx + 1) : part;
        if (!tg) continue;
        eps.push({ name: nm || ("第" + (eps.length + 1) + "集"), target: __str(tg) });
      }
      if (eps.length) sources.push({ name: flag || ("线路" + (i + 1)), flag, episodes: eps });
    }
  }
  return sources;
}

function __buildSources(d) {
  const raw = __buildRawSources(d);
  const MAX_CAND = 4;
  return raw.map((s) => ({
    name: s.name,
    episodes: s.episodes.map((ep, ei) => {
      const others = [];
      for (const o of raw) {
        if (o === s) continue;
        const oe = o.episodes[ei];
        if (!oe) continue;
        if (oe.target === ep.target && o.flag === s.flag) continue;
        others.push([oe.target, o.flag]);
        if (others.length >= MAX_CAND - 1) break;
      }
      return { name: ep.name, playId: __packPlay(ep.target, s.flag, others) };
    }),
  }));
}

async function detail(params, context) {
  const rawId = __str(params && (params.videoId || params.id || params.vodId || params.vod_id || "")).trim();
  if (!rawId) return { list: [] };
  try {
    const sp = await __getSpider();
    const body = { id: rawId };
    const res = await __retry(() => sp.detail({ body, id: rawId }), 2);
    const d = __listOf(res)[0];
    if (!d) return { list: [] };
    const sources = __buildSources(d);
    const item = {
      vod_id: __str(d.vod_id != null ? d.vod_id : rawId),
      vod_name: __str(d.vod_name || ""),
      vod_pic: __str(d.vod_pic || ""),
      vod_remarks: __str(d.vod_remarks || ""),
      vod_content: __cleanText(d.vod_content || d.vod_blurb || ""),
      vod_play_sources: sources,
    };
    for (const k of ["vod_year", "vod_area", "vod_actor", "vod_director", "vod_lang"]) { if (d[k]) item[k] = __str(d[k]); }
    await __log("info", "detail id=" + rawId + " 线路=" + sources.length + " 集数=" + (sources[0] ? sources[0].episodes.length : 0));
    return { list: [item] };
  } catch (e) {
    await __log("error", "detail 失败: " + (e && e.message || e));
    return { list: [] };
  }
}

function __normalizePlay(res, flag) {
  const urls = [];
  const push = (u) => {
    if (!u) return;
    let url, name;
    if (typeof u === "string") { url = u; }
    else { url = __str(u.url || u.playUrl || u.src || ""); name = u.name; }
    url = __fixUrl(url);
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) return;
    urls.push({ name: __str(name || ("线路" + (urls.length + 1))), url });
  };
  if (Array.isArray(res)) res.forEach(push);
  else if (res) {
    if (Array.isArray(res.urls)) res.urls.forEach(push);
    if (res.url) push({ url: res.url, name: res.name });
    if (Array.isArray(res.list)) res.list.forEach(push);
  }
  let header = res && res.header;
  if (Array.isArray(header)) {
    const h = {};
    for (const line of header) { const s = __str(line); const i = s.indexOf(":"); if (i > 0) h[s.slice(0, i).trim()] = s.slice(i + 1).trim(); }
    header = h;
  }
  const parse = res && typeof res.parse !== "undefined" ? Number(res.parse) || 0 : 0;
  return { urls, flag, header: header && typeof header === "object" ? header : {}, parse };
}

async function play(params, context) {
  const pk = __unpackPlay(params && (params.playId || params.id || params.url || ""));
  const flag = pk.f || __str(params && params.flag || "");
  try {
    if (!pk.i && !pk.c.length) throw new Error("缺少播放参数");
    const sp = await __getSpider();
    const cands = [];
    if (pk.i) cands.push([pk.i, flag]);
    for (const c of pk.c) { if (Array.isArray(c) && c.length >= 2) cands.push([__str(c[0]), __str(c[1])]); }
    let best = null;
    let lastErr = null;
    for (const [cid, cflag] of cands) {
      try {
        const body = { id: cid, url: cid, flag: cflag };
        const res = await __retry(() => sp.play({ body, id: cid, flag: cflag }), 1);
        const out = __normalizePlay(res, cflag);
        if (!out.urls.length) { await __log("warn", "play 线路 " + cflag + " 未返回地址"); continue; }
        if (out.parse === 0) { await __log("info", "play 成功 线路=" + cflag + " 返回 " + out.urls.length + " 条"); return { urls: out.urls, flag: cflag, header: out.header, parse: 0 }; }
        if (!best) best = { urls: out.urls, flag: cflag, header: out.header, parse: out.parse };
        await __log("warn", "play 线路 " + cflag + " 返回网页解析地址，尝试其他线路");
      } catch (e) {
        lastErr = e;
        await __log("warn", "play 线路 " + cflag + " 失败: " + (e && e.message || e));
      }
    }
    if (best) { await __log("info", "play 返回解析线路 返回 " + best.urls.length + " 条"); return best; }
    throw lastErr || new Error("播放地址为空");
  } catch (e) {
    await __log("error", "play 失败: " + (e && e.message || e));
    return { urls: [], flag, header: {}, parse: 0 };
  }
}

module.exports = { home, category, detail, search, play };
runner.run(module.exports);
