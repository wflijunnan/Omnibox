# OmniBox 源合集

本仓库收录 **26 个内容源 + 4 个辅助脚本**，均可直接在 OmniBox 中作为 JS 源/拦截器使用：

- **12 个秒播源**：从猫爪源 bundle（`https://9280.kstore.vip/cat/index.js.md5`，2026-12-24 快照，md5 `8710ed25d632befe7e8ace73d2103fb4`）的「秒播」分组按依赖闭包抽取并转写为 OmniBox 适配层（`home / category / search / detail / play`），其中瓜子影视为 v3.3.0 单独重写版
- **14 个上游源**：来自 OmniBox-Spider 合集（采集站、短剧、B站、少儿、网盘、推荐），保留脚本原有逻辑与原有 `@downloadURL`
- **4 个辅助脚本**：TMDB 刮削、弹幕、播放记录三个拦截器 + 推送模板

## 使用方法

OmniBox → 源管理 → 添加 JS 源 / 拦截器，逐个粘贴对应 raw 地址即可（`@name` / `@downloadURL` 已写在文件头部，OmniBox 可自动识别名称并做在线更新）。中文文件名建议使用百分号编码后的地址。

<details>
<summary>全部 30 个 raw 地址（点击展开）</summary>

```
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%83%AD%E6%92%AD.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%83%AD%E6%92%AD%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%B4%9D%E4%B9%90%E8%99%8E.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%8B%B9%E6%9E%9C%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%B2%B3%E9%A9%AC%E7%9F%AD%E5%89%A7.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%96%87%E9%87%87%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E4%B8%8B%E9%A5%AD%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%93%94%E5%93%A9%E5%A4%A7%E5%85%A8.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%92%95%E5%99%9C%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%93%94%E5%93%A9%E6%95%99%E8%82%B2.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8B%AC%E6%92%AD%E5%BA%93.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%B8%88%E5%85%84%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8B%AC%E6%92%AD%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%B7%A8%E9%87%8F%E8%B5%84%E6%BA%90.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%93%9C%E5%AD%90%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%8D%90%E7%89%87APP.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%A4%AA%E5%A5%87%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E9%BB%84%E4%BA%BA%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%9F%9A%E5%AD%90%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%90%89%E5%90%89%E8%B5%84%E6%BA%90.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%B2%89%E7%8C%AA%E5%BD%B1%E8%A7%86.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%98%9F%E6%98%9F%E7%9F%AD%E5%89%A7.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8E%A9%E5%81%B6.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%A6%82%E6%84%8F%E8%B5%84%E6%BA%90.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%9B%98%E6%90%9C.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%B1%86%E7%93%A3%E6%8E%A8%E8%8D%90.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%88%AE%E5%89%8A%E6%8B%A6%E6%88%AA%E5%99%A8.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%BC%B9%E5%B9%95%E6%8B%A6%E6%88%AA%E5%99%A8.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%92%AD%E6%94%BE%E8%AE%B0%E5%BD%95%E6%8B%A6%E6%88%AA%E5%99%A8.js
https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%8E%A8%E9%80%81%E8%84%9A%E6%9C%AC.js
```

</details>

> `@downloadURL` 说明：秒播转写的 12 个源与豆瓣推荐的头部地址指向本仓库 raw；其余脚本保留上游原有 GitHub / gh-proxy 地址，不做改写。

## 内容源排序与自测状态

**排序规则**：按「播放速度 + 搜索」综合排序。
- 播放速度 = `play()` 解析耗时 + 播放地址首字节耗时（越小越快）
- 搜索 = 关键词返回条数 / 搜索耗时（用 `庆余年` 实测；短剧、少儿等用各自可命中的关键词，见备注）
- 综合分 = 播放速度排名 + 搜索排名（不支持搜索或搜索无结果的源记 60 分，因此排在后面）

**测试环境**：Node v24.14.0，直连公网（不走代理），2026-12-29；流程为 `search → detail → play → 首字节探测`（播放列是单次实测中的最优值，网络波动时同一源可能相差一个数量级）。

| 排名 | 源文件 | 类型 | 播放速度（解析 + 首字节） | 搜索（条数 / 耗时） | 自测状态 | 备注 |
|---|---|---|---|---|---|---|
| 1 | [热播.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%83%AD%E6%92%AD.js) | 采集 | 0.1s（解析 83ms + 首字节 50ms） | 2 条 / 39ms | ✅ 正常 | 与“热播影视”同站（上游原生版） |
| 2 | [热播影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%83%AD%E6%92%AD%E5%BD%B1%E8%A7%86.js) | 采集 | 0.2s（解析 112ms + 首字节 54ms） | 2 条 / 41ms | ✅ 正常 | 与“热播”同站（秒播转写版） |
| 3 | [贝乐虎.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%B4%9D%E4%B9%90%E8%99%8E.js) | 少儿 | 0.2s（解析 0ms + 首字节 177ms） | 2 条 / 115ms | ✅ 正常 | 搜索按片名匹配（测“小兔子乖乖”） |
| 4 | [苹果影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%8B%B9%E6%9E%9C%E5%BD%B1%E8%A7%86.js) | 采集 | 0.2s（解析 57ms + 首字节 152ms） | 9 条 / 72ms | ✅ 正常 | — |
| 5 | [河马短剧.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%B2%B3%E9%A9%AC%E7%9F%AD%E5%89%A7.js) | 短剧 | 0.2s（解析 0ms + 首字节 184ms） | 10 条 / 119ms | ✅ 正常 | 搜索需短剧关键词（用“庆余年”为 0 条） |
| 6 | [文采影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%96%87%E9%87%87%E5%BD%B1%E8%A7%86.js) | 采集 | 0.3s（解析 63ms + 首字节 256ms） | 4 条 / 87ms | ✅ 正常 | wex 系列；首页无推荐列表（可用分类/搜索） |
| 7 | [下饭影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E4%B8%8B%E9%A5%AD%E5%BD%B1%E8%A7%86.js) | 采集 | 1.2s（解析 1210ms + 首字节 14ms） | 24 条 / 29ms | ✅ 正常 | — |
| 8 | [哔哩大全.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%93%94%E5%93%A9%E5%A4%A7%E5%85%A8.js) | B站视频 | 0.3s（解析 201ms + 首字节 124ms） | 20 条 / 331ms | ✅ 正常 | B站视频，播放需脚本返回的 Referer |
| 9 | [咕噜影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%92%95%E5%99%9C%E5%BD%B1%E8%A7%86.js) | 采集 | 1.2s（解析 624ms + 首字节 622ms） | 12 条 / 50ms | ✅ 正常 | 已带候选线路回退（旋风VIP常失败） |
| 10 | [哔哩教育.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%93%94%E5%93%A9%E6%95%99%E8%82%B2.js) | B站视频 | 0.3s（解析 201ms + 首字节 124ms） | 20 条 / 331ms | ✅ 正常 | 同哔哩大全，搜索结果为B站视频 |
| 11 | [独播库.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8B%AC%E6%92%AD%E5%BA%93.js) | 采集 | 0.9s（解析 266ms + 首字节 630ms） | 2 条 / 266ms | ✅ 正常 | 与“独播影视”同站（上游原生版） |
| 12 | [师兄影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%B8%88%E5%85%84%E5%BD%B1%E8%A7%86.js) | 采集 | 0.8s（解析 697ms + 首字节 70ms） | 14 条 / 284ms | ✅ 正常 | appv7 系列（远程 wex 配置+加解密） |
| 13 | [独播影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8B%AC%E6%92%AD%E5%BD%B1%E8%A7%86.js) | 采集 | 0.9s（解析 288ms + 首字节 614ms） | 2 条 / 268ms | ✅ 正常 | 与“独播库”同站（秒播转写版） |
| 14 | [巨量资源.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%B7%A8%E9%87%8F%E8%B5%84%E6%BA%90.js) | 采集 | 0.5s（解析 1ms + 首字节 450ms） | 11 条 / 388ms | ✅ 正常 | — |
| 15 | [瓜子影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%93%9C%E5%AD%90%E5%BD%B1%E8%A7%86.js) | 采集 | 0.6s（解析 490ms + 首字节 87ms） | 99 条 / 366ms | ✅ 正常 | 搜索命中最多；播放偶发空线路（已带重试） |
| 16 | [荐片APP.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%8D%90%E7%89%87APP.js) | 采集 | 0.5s（解析 1ms + 首字节 514ms） | 7 条 / 507ms | ✅ 正常 | — |
| 17 | [太奇影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%A4%AA%E5%A5%87%E5%BD%B1%E8%A7%86.js) | 采集 | 1.1s（解析 977ms + 首字节 124ms） | 20 条 / 295ms | ✅ 正常 | — |
| 18 | [黄人影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E9%BB%84%E4%BA%BA%E5%BD%B1%E8%A7%86.js) | 采集 | 8.2s（解析 8171ms + 首字节 63ms） | 19 条 / 154ms | ✅ 正常 | 播放解析偶发 8~20s |
| 19 | [柚子影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%9F%9A%E5%AD%90%E5%BD%B1%E8%A7%86.js) | 采集 | 14.1s（解析 13875ms + 首字节 226ms） | 18 条 / 216ms | ✅ 正常 | 播放解析偏慢（10s 级） |
| 20 | [吉吉资源.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%90%89%E5%90%89%E8%B5%84%E6%BA%90.js) | 采集 | 1.1s（解析 976ms + 首字节 170ms） | 7 条 / 1041ms | ✅ 正常 | — |
| 21 | [粉猪影视.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%B2%89%E7%8C%AA%E5%BD%B1%E8%A7%86.js) | 采集 | 1.7s（解析 1670ms + 首字节 63ms） | 20 条 / 791ms | ✅ 正常 | 偶发首页超时，搜索/详情/播放正常 |
| 22 | [星星短剧.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%98%9F%E6%98%9F%E7%9F%AD%E5%89%A7.js) | 短剧 | 0.1s（解析 0ms + 首字节 150ms） | — | ⚠️ 无搜索 | 原脚本未实现搜索，仅首页/分类 |
| 23 | [玩偶.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%8E%A9%E5%81%B6.js) | 网盘 | — | 6 条 / 1242ms | ⚠️ 播放待验证 | 网盘源，需 OmniBox 网盘能力，本地未验证播放 |
| 24 | [如意资源.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%A6%82%E6%84%8F%E8%B5%84%E6%BA%90.js) | 采集 | — | — | ❌ 不可用 | 接口域名均超时/重置，当前不可用 |
| 25 | [盘搜.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E7%9B%98%E6%90%9C.js) | 网盘搜索 | — | — | ❌ 需配置 | 需配置 PANSOU_API 环境变量，默认空 |
| 26 | [豆瓣推荐.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E8%B1%86%E7%93%A3%E6%8E%A8%E8%8D%90.js) | 推荐 | — | — | ⚠️ 仅推荐 | 仅 home/category 推荐片单，无搜索/详情/播放 |

**状态统计**：✅ 正常 21 个；⚠️ 部分可用 3 个（星星短剧无搜索、玩偶播放待验证、豆瓣推荐仅推荐）；❌ 不可用 / 需配置 2 个（如意资源接口失效、盘搜需配置 `PANSOU_API`）。

> 去重提示：`热播.js` 与 `热播影视.js` 同站（前者上游原生版、后者秒播转写版）；`独播库.js` 与 `独播影视.js` 同站；按需保留一个即可。

## 辅助脚本（非内容源）

| 文件 | 版本 | 用途 | 挂载阶段 |
|---|---|---|---|
| [刮削拦截器.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%88%AE%E5%89%8A%E6%8B%A6%E6%88%AA%E5%99%A8.js) | 1.0.0 | 详情阶段 TMDB 刮削并回填元数据 | detail_before / detail_after |
| [弹幕拦截器.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E5%BC%B9%E5%B9%95%E6%8B%A6%E6%88%AA%E5%99%A8.js) | 1.2.0 | 播放阶段按刮削元数据/标题匹配弹幕 | play_after |
| [播放记录拦截器.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%92%AD%E6%94%BE%E8%AE%B0%E5%BD%95%E6%8B%A6%E6%88%AA%E5%99%A8.js) | 1.2.0 | 播放阶段自动写入播放记录/追剧进度 | play_after |
| [推送脚本.js](https://raw.githubusercontent.com/wflijunnan/Omnibox/main/%E6%8E%A8%E9%80%81%E8%84%9A%E6%9C%AC.js) | 1.0.7 | 推送模板脚本（@push 1） | — |

## 说明与已知问题

- **秒播转写版**：按依赖闭包从 bundle 抽取每个源模块，外挂 OmniBox 适配层；`detail()` 会给每集附带最多 3 条候选线路，`play()` 逐条回退；wex / appv7 系列依赖的 `remoteWexConfig` 已内嵌进脚本，不依赖宿主注入。
- **B站源**（哔哩大全 / 哔哩教育）：搜索结果是 B站视频而非剧集，播放地址带时效签名且需要 `Referer`（脚本返回的 header 已带），直链探测时需带该 header。
- **网盘源**（玩偶 / 盘搜）：依赖 OmniBox 的网盘能力与外部搜索 API，本地桩环境无法完整验证播放；盘搜需设置环境变量 `PANSOU_API` 才能工作。
- **短剧/少儿**：星星短剧原脚本未实现搜索，只能从首页/分类进入；河马短剧与贝乐虎的搜索需用短剧名/儿歌片名（如「重生」「小兔子乖乖」），用「庆余年」会返回 0 条。
- **如意资源**：三个接口域名（cj.rycjapi.com / cj.rytvapi.com / bycj.rytvapi.com）实测均超时或连接被重置，暂时不可用。
- **豆瓣推荐**：只实现首页与分类推荐片单，没有搜索/详情/播放，适合做发现页。
- **测速波动**：同一源两轮实测的解析耗时可能相差数倍（如黄人影视 0.6s~23s、瓜子影视 0.5s~5.7s），排序仅供参考。
- 所有源均只搬运站点原有内容与接口，脚本不存储、不代理视频流。

## 上游与免责

- 秒播 12 源转写自猫爪 bundle（`https://9280.kstore.vip/cat/index.js.md5`），仅做接口适配；其余 14 源与 4 个辅助脚本来自 `Silent1566/OmniBox-Spider` 等上游仓库，保留原 `@downloadURL`。
- 仅用于学习与技术交流，请在 24 小时内删除；请勿用于商业用途。若相关站点要求下线，请提 Issue。
