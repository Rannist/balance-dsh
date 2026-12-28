// dsh 插件：余额与当前会话消耗
// 服务端：注册 /balance 命令 + /balance-api HTTP 接口（供 Web UI 插件直接渲染）
// 只引 Node 标准库（不是 @deepseek-ai/dsh-*），用于读取磁盘上实际安装的版本号。
import { statSync, readFileSync, readdirSync, existsSync, rmSync, copyFileSync, mkdirSync, unlinkSync } from "node:fs";
// `homedir()` 用于「父级分组找 sessions 目录」的兜底候选：Electron 主进程里
// `process.env.USERPROFILE` 偶尔拿不到，而 homedir() 走系统 API，稳定。
import { homedir } from "node:os";
import { createTranslator, discoverLocalePacks, normalizeLanguageSetting } from "./locale-packs.js";

export const name = "balance-dsh";

/** 这份事件里有没有「真的花了钱」的调用：assistant/message 或 compaction/summary 带 usage。
 *
 *  用来判断服务路给出的结果算不算数 —— 见 inspectPersistedSession 里那段判断。
 *  只看 `data.usage != null`，不看 `usage.totalTokens > 0`：一次 0 token 的调用也是真事件，
 *  拿它当中止判据会把「刚开跑还没产生 token」误判成读取失败，于是每次都去解一遍磁盘。
 */
function hasBillableEvents(events) {
  if (!Array.isArray(events)) return false;
  for (const ev of events) {
    if (ev == null || typeof ev !== "object") continue;
    if (ev.type !== "assistant/message" && ev.type !== "compaction/summary") continue;
    if (ev.data != null && ev.data.usage != null) return true;
  }
  return false;
}

/**
 * 跨 DSH 版本读取会话，且不在模块加载阶段绑定可能被删除的命名导出。
 *
 * 服务路两条：旧版 `sessionController.inspect`（0.2.x 及更早，带 typeof 守卫）、
 * 新版 `sessionQuery.observeSession`。⚠️ 2026-12-14（DSH 0.3.0-rc.1）：`inspect` 已被移除，
 * `@deepseek-ai/dsh-api-remotes` 也不再导出 `inspectApiRemoteSession`（那条分支已删）。
 *
 * ⚠️ 2026-11-28：服务路**只认「可见会话」**，子代理会话一条都读不出来。
 * 实测磁盘上那个子会话有 94 个带 usage 的 assistant/message，服务路全返回空 →
 * subagentUsage.totalTokens 恒 0 → 客户端 hasSubagent 判假 →「子代理」三行整段不渲染
 * （用户：「怎么看不到子智能体花费了」）。所以服务路没给出事件时，再走一次磁盘兜底。
 */
async function inspectPersistedSession(ctx, sessionId, preferDisk = false) {
  // ⚠️ **这层 try 不能省**（2026-11-28 第二次踩）：服务层对**子代理会话**会直接抛
  // （它们不在 sessionController 的可见范围里，`inspect` 抛错而不是返回空）。
  // 不接住就冒泡出函数，**下面的磁盘兜底一行都执行不到** —— 加了兜底等于没加，
  // 现象还是「子代理花费是 0」。原来这个 throw 是给调用方 catch 的，现在收在这一层。
  let viaService = null;
  try {
    viaService = await inspectPersistedViaService(ctx, sessionId);
  } catch {
    viaService = null;
  }
  // ⚠️ **判据是「有没有带 usage 的事件」，不是「events 非空」**（2026-11-28 第三次踩）：
  // 服务路对**子代理会话**会返回 `{meta, events: [若干条]}` —— 有事件，但全是
  // `request/header`、`session/title` 这类，**一条 usage 都没有**。原来只判
  // `events.length > 0`，就把这份空壳当成成功结果返回了，磁盘兜底永远轮不到执行。
  // 症状正是「别的对话（子代理早就落盘、服务路能读到 usage）正常，当前这个不行」。
  // ⚠️ **`preferDisk` 时服务路结果一概不信**（2026-11-28）：子代理会话的服务路会返回
  // **残缺事件**（有 usage、能过 hasBillableEvents，但只有几万 token，而磁盘上是一千多万），
  // 这种"看起来成功"的结果比失败更难查。子代理路径一律传 true。
  if (!preferDisk && viaService != null && hasBillableEvents(viaService.events)) {
    return viaService;
  }
  const viaDisk = await readSessionFromDisk(ctx, sessionId);
  if (viaDisk != null) return viaDisk;
  if (viaService != null) return viaService;
  throw new Error("当前 DeepSeek Harness 未提供兼容的持久化会话读取接口");
}

/** 服务路（原 inspectPersistedSession 实现，语义不变；全不可用时返回 null）。
 *
 *  事件**优先取 `observation.events`**（0.3.0 里它标了 @deprecated 但仍然在、且包含
 *  「打断轮次」的合成收尾事件，内容与 2.x 完全一致 —— 换成 readEvents 会少那几个收尾事件，
 *  虽然它们不带 usage、不影响金额，但没必要改已验证的行为）。只有 `events` 真的没了
 *  （将来删掉）才退回 `data.readEvents()`，保证向后可用。
 */
async function inspectPersistedViaService(ctx, sessionId) {
  const getService = typeof ctx?.get === "function" ? ctx.get.bind(ctx) : null;

  const sessionController = getService?.("sessionController");
  if (typeof sessionController?.inspect === "function") {
    return sessionController.inspect(sessionId);
  }

  const sessionQuery = getService?.("sessionQuery");
  // 0.3.0-rc.4 起优先 readSession：一次返回经回放校验、已做内存打断轮次平衡的完整原始日志
  // （header + inheritedEventCount + events），不再读已弃用的 observation.events。
  // readSession 不可用或回放校验抛错时，继续走 observeSession；都拿不到再由调用方磁盘兜底。
  if (typeof sessionQuery?.readSession === "function") {
    try {
      const snapshot = await sessionQuery.readSession(sessionId);
      if (snapshot != null && Array.isArray(snapshot.events)) {
        return { meta: snapshot.session ?? snapshot.header ?? null, events: [...snapshot.events] };
      }
    } catch {
      /* 回放校验失败 / 后端异常：退回 observeSession */
    }
  }
  if (typeof sessionQuery?.observeSession !== "function") return null;

  const observation = await sessionQuery.observeSession(sessionId, { projectionMode: "none" });
  try {
    let events = Array.isArray(observation?.events) ? [...observation.events] : null;
    if (events === null) {
      const data = observation?.data;
      events = data != null && typeof data.readEvents === "function" ? [...(await data.readEvents())] : [];
    }
    return { meta: observation?.header, events };
  } finally {
    observation?.[Symbol.dispose]?.();
  }
}

// ── 持久化读取缓存（掉帧与"加载慢"的根治点）──────────────────────────────────
// 一次 inspect 就是把整个 zstd 文件**逐帧解压 + 逐行 JSON.parse**。本机实测：
//   35.8 MB 的会话 = 19331 帧、解压后 134 MB、单次 **723 ms**（另外两个 689 / 735 ms）。
// 这是**同步 CPU**，而插件与 DSH 同进程 —— 它一跑，整个界面就掉帧；/balance-api
// 撞上它，插件就是"加载慢"。更糟的是每次轮询都会重放（主会话回读 + 每个子代理各一次）。
//
// 所以：**会话内容没变，就绝不解第二遍**。指纹取 sessionController.list() 的 updatedAt
// （只读 header，很便宜），变了才重读。轮询期因此是 0 磁盘开销。
const PERSIST_CACHE_MAX = 240;               // 最多缓存多少个会话
// ⚠️ 只管条数是不够的（2026-10-31 全量审查）：单个大会话解压后就有 134 MB
// （实测 35.8 MB zstd → 19331 帧），240 个就是几十 GB。插件和 DSH 同进程，
// 真撞上就是整个应用 OOM —— 不是掉帧、不是慢，是直接崩。
// 所以再加一道字节预算，两条谁先到就淘汰谁；Map 插入序 + 命中者挪尾 = LRU。
const PERSIST_CACHE_BYTES = 512 * 1024 * 1024;
// 软预算管不住「热条目不许淘汰」时的总量（单个大会话就 524 MiB 估算值），所以再加一道
// 硬上限：过线之后连热条目一起按 LRU 淘汰。慢一点好过把整个 DSH 拖进 GC 泥潭。
const PERSIST_CACHE_HARD_BYTES = 768 * 1024 * 1024;
const PERSIST_CACHE_TTL_MS = 30 * 60 * 1000;  // 指纹可用时：半小时没再访问就丢，别无限长
// 指纹拿不到（旧版 DSH 没有 sessionController.list）时只能用时间兜底 —— 此时必须
// 给一个很短的保质期，否则内容更新了也要等半小时才看见。代价是这种情况下仍会
// 每 5 秒重解压一次，但这已经是"能用"的下限了。
const PERSIST_STAMPLESS_TTL_MS = 5 * 1000;
const SESSION_STAMP_TTL_MS = 5 * 1000;        // 指纹来源（会话列表）缓存 5 秒
// `?session=` 走持久化回退时的最短重解压间隔。对话进行中会话每轮都在写，
// 指纹必然每次都变；不节流就是「每个 chunk 一轮 800 ms 同步解压」。
// 4 秒的滞后在这个场景里感知不到（余额轮询本身 60 秒一轮）。
const SESSION_REREAD_MIN_MS = 4 * 1000;
// 自适应冷却的上下限（2026-11-24）：按「这个会话上一次真读盘花了多久」现算。
// 会话大小差好几个数量级 —— 新开的会话解压 20 ms，这个 27 MB / 85 MB 解压后的会话要 560 ms。
// 写死一个数必然两头不讨好：小会话被拖慢、大会话还是卡。
// 目标：让「真读盘」始终只占约 1/12 的墙钟时间，剩下 11/12 留给 DSH 自己。
const SESSION_REREAD_MAX_MS = 15 * 1000;
// 每个会话上一次**真正解压**的耗时（ms）。只由成功路径写，失败不参与（失败本来就没解出东西）。
// ⚠️ 必须 capSessionMap 限长，否则跨月累积上千个会话 id 永不回收。
const sessionReadCost = new Map();

/** 这个会话该冷却多久才允许再读盘。测过就按耗时现算，没测过用默认值。 */
function sessionRereadMinMs(sessionId) {
  const measured = sessionReadCost.get(sessionId);
  if (typeof measured !== "number" || !Number.isFinite(measured) || measured <= 0) {
    return SESSION_REREAD_MIN_MS;
  }
  // ×12 = 「读盘占 1/12」。夹在 [MIN, MAX] 之间：
  // 小会话被抬到 4 秒下限（再快也没意义，客户端本来就 600ms 问一次）；
  // 大会话最高 15 秒封顶（再长用户会觉得金额卡死了）。
  return Math.min(SESSION_REREAD_MAX_MS, Math.max(SESSION_REREAD_MIN_MS, Math.round(measured * 12)));
}
// 子会话的重读间隔已并入 sessionRereadMinMs（2026-11-24）：原来写死 15 秒，
// 但 fork 队友的日志是父会话全量副本、体量从小到几百 MB 都有，写死一样两头不讨好。
// 现在和父会话走同一套「按上次解压耗时现算 + [4s, 15s] 夹值」。
// 注意子会话数字只是**补充信息**（团队补拉本来就 15 秒一轮），所以上限 15 秒对它是够的。
// 子代理整体结果的短期备忘（同 rootKey + 配置）。`?session=` 一次请求里
// 会连着问好几处（消耗行 / 团队补拉 / 今日增量），1.5 秒内复用同一份，
// 端到端把这段从 36~97 ms 压到 0。子会话本身有 15 秒节流，这里不会让数字更旧。
const SUBAGENT_MEMO_MS = 1500;
const subagentMemo = new Map(); // rootKey -> { at, configSig, value }
// 「DSH 正在装载这个会话，插件让路」的窗口（2026-11-02 第四轮）。
// 用户报的是**DSH 自己的「载入历史…」慢**（「我说的是加载对话历史 是聊天记录」），
// 而插件原本会在同一个窗口里解压同一个 65 MB 文件 —— 两个同步解压抢一条线程，载入被拖长。
// 窗口内插件**一个字节都不读盘**（返回 usage:null + loading:true）。
// 6 秒是安全上界：实测这类会话解压 0.3~0.9 s，正常情况远用不到；超过窗口说明会话根本没进内存
// （例如被 DSH 卸载），那时必须退回读盘，否则那个对话会永远显示 ≈¥—。
const LOADING_COURTESY_MS = 6 * 1000;
// sessionId -> 第一次观察到「DSH 正在装载」的时刻（键按归一化 id，两边 id 形态不同）
const sessionLoadingSince = new Map();
function noteSessionLoading(sessionId) {
  const key = sessionIdKey(sessionId);
  const at = sessionLoadingSince.get(key);
  if (at !== void 0) return at;
  const now = Date.now();
  sessionLoadingSince.set(key, now);
  if (sessionLoadingSince.size > 128) {
    const oldest = sessionLoadingSince.keys().next().value;
    if (oldest !== void 0) sessionLoadingSince.delete(oldest);
  }
  return now;
}
/** 拿到 live 会话（装载结束）就把让路窗口清掉，下次再装载重新计时。 */
function clearSessionLoading(sessionId) {
  sessionLoadingSince.delete(sessionIdKey(sessionId));
  return 0;
}
/** 这个会话此刻是不是还在「DSH 正在装载、插件让路」的窗口里（今日扫描也用它跳过读盘）。 */
function isSessionYielding(sessionId) {
  const at = sessionLoadingSince.get(sessionIdKey(sessionId));
  return at !== void 0 && Date.now() - at < LOADING_COURTESY_MS;
}

// ── 会话焦点：切走就放弃上一个会话的计算（2026-11-22）────────────────────────
//
// 用户原话：「就是从 a 切到 b 对话 并且 a 对话没有计算完 就需要直接暂停并取消 a 的计算
// 直接计算 b 的 以此类推。目前的现状就是如果从 A 较大的对话并没有计算完成切到 B 对话
// 这时 B 对话需要加载很久」。
//
// 客户端那一半 2.1.x 就做了（client.js 的 abortOtherSessionUsage 会 abort 上一个
// `?session=` 请求），但 **HTTP 断开不会让 handler 停下来**：服务端照旧把那个会话解压完，
// 而插件和 DSH 同进程、解压又是同步的 —— B 的请求只能排队等 A 解压完，这就是「B 加载很久」。
//
// 这里补服务端那一半：记住「客户端最新关心的是哪个会话」，旧请求在**每一个解压开始之前**
// 自查一次，发现已被取代就立刻放弃剩余工作、返回 `loading: true`。
// 正在跑的同步解压掐不断（那是 DSH 内部 inspect），但**排队中的、还没开始的那些不会启动**，
// 所以 B 不必等 A 走完全程。
//
// ⚠️ 必须有 TTL：焦点过期就一律放行，否则客户端很久不发请求时，任何 `?session=` 都会被
// 判成「已被取代」，那个对话会永远停在 ≈¥—。
const FOCUS_TTL_MS = 20 * 1000;
let focusSessionId = "";
let focusAt = 0;
/** 客户端又关心某个会话了（每次带 `session=` 的请求都会调）。 */
function noteFocusSession(sessionId) {
  if (typeof sessionId !== "string" || sessionId === "") return;
  focusSessionId = sessionId;
  focusAt = Date.now();
}
/** 这个会话现在还算「客户端正关心的」吗？过期一律 true（放行），绝不把请求饿死。 */
function isFocusSession(sessionId) {
  if (Date.now() - focusAt > FOCUS_TTL_MS) return true;
  if (focusSessionId === "") return true;
  return sessionIdKey(sessionId) === sessionIdKey(focusSessionId);
}
/** 内部哨兵：只为跳出「持久化读取」那段 try，不是错误（catch 里要认出来，别记成 persistedError）。 */
const SESSION_FOCUS_DROPPED = Symbol("session-focus-dropped");
/** `inspectPersistedCached` 的哨兵返回值：调用方要求「失焦就别解压」，而这个会话已经失焦。
 *  ⚠️ 必须与「读到 0 条事件」区分开 —— 后者是内容为空，前者是**我们主动没读**。 */
const PERSIST_STALE_SKIPPED = Symbol("persist-stale-skipped");

// ── 每次 `?session=` 的耗时留痕（2026-11-22）────────────────────────────────
//
// 用户报「从历史较长的对话切到 B，B 的消耗加载变慢」，但静态测服务端只有 4~40ms，
// 光看代码猜不出慢在哪。这里把最近 8 次 `?session=` 的真实耗时（含「这次有没有解压」
// 这个关键判断）记进环形数组，`?diag=1` 直接带出来 —— 复现一次就能看出是服务端慢、
// 是解压、还是客户端在等。
// ⚠️ 只在内存里留最后 8 条，固定大小，不影响任何业务路径。
const SESSION_TIMINGS_MAX = 8;
const sessionTimings = [];
function noteSessionTiming(rec) {
  if (rec == null || typeof rec !== "object") return;
  sessionTimings.push(rec);
  while (sessionTimings.length > SESSION_TIMINGS_MAX) sessionTimings.shift();
}

// ── 「这个会话还在往内存里灌事件」的判据（2026-11-02 第五轮之二）──────────────
//
// 用户两张截图都是 `载入历史...`，并补了一句：「这个对话的加载比较慢 因为消耗量很多
// 但是我在这个对话没有加载完的时候切到图二对话 还是会加载很慢」。
//
// `sessions.get(id)` 有值**不代表装载完了**：DSH 会把会话对象先放进服务，事件数组随后
// 一批批填进去。这时候插件去 `sumSessionUsage` 就是把一个还在长的 7 万条数组整段遍历
// （实测 240 ms/次），并且每轮签名都变 → 备忘永远 miss → 每 600 ms 重烧一次。
// 判据取「事件条数还在大幅增长」：装载一次涨几千条，正常流式一轮只涨 1~2 条，
// 所以 delta > LIVE_MOUNT_EVENT_DELTA 视为「还在装载」，这一轮什么都不算。
// 上限 LIVE_MOUNT_MAX_SKIPS 轮：真有超长会话一直涨，也只让路三拍（约 1.8 秒），
// 之后照常算 —— 宁可慢，也不能永远不出数。
const LIVE_MOUNT_EVENT_DELTA = 20;
const LIVE_MOUNT_MAX_SKIPS = 3;
const liveMountProbe = new Map(); // 归一化 id -> { count, skips }

/**
 * 记录这次看到的事件条数，回答「还在装载吗」。
 * 首次看到（没历史）不算装载；条数持平就是装载完了，计数一并清零。
 */
function noteLiveEventCount(sessionId, count) {
  const key = sessionIdKey(sessionId);
  const prev = liveMountProbe.get(key);
  if (prev === void 0) {
    liveMountProbe.set(key, { count, skips: 0 });
    return false;
  }
  let skips = 0;
  let mounting = false;
  if (count - prev.count > LIVE_MOUNT_EVENT_DELTA && prev.skips < LIVE_MOUNT_MAX_SKIPS) {
    mounting = true;
    skips = prev.skips + 1;
  }
  if (liveMountProbe.size > 128 && !liveMountProbe.has(key)) {
    liveMountProbe.clear();
  }
  liveMountProbe.set(key, { count, skips });
  return mounting;
}

const persistCache = new Map();    // sessionId -> { stamp, at, value, size }（插入序 = LRU 序）
const persistInFlight = new Map(); // sessionId -> Promise（同会话并发单飞）
// 当前缓存里所有 events 的估算总字节（estimateBytes 的累加）。
// 维护成一个变量而不是每次遍历求和：淘汰循环里会反复用到，O(n) 不可接受。
let persistCacheBytes = 0;
let sessionStampCache = { at: 0, map: new Map() };

/** sessionId -> updatedAt 指纹表。列表很便宜（不读事件），但仍缓存 5 秒挡掉连打。 */
async function sessionStampMap(ctx) {
  const now = Date.now();
  if (now - sessionStampCache.at < SESSION_STAMP_TTL_MS) return sessionStampCache.map;
  const map = new Map();
  const collect = (res) => {
    const items = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
    for (const it of items) {
      const id = it?.sessionId ?? it?.id;
      if (typeof id !== "string" || id === "") continue;
      // 新版是 updatedAt，旧版是 createdAt；都没有就留空串（等于"可能变了"）
      map.set(id, String(it?.updatedAt ?? it?.createdAt ?? ""));
    }
  };
  try {
    const getService = typeof ctx?.get === "function" ? ctx.get.bind(ctx) : null;
    const controller = getService?.("sessionController");
    if (typeof controller?.list === "function") {
      collect(await controller.list());
    } else {
      const persistence = getService?.("sessionPersistence");
      if (typeof persistence?.list === "function") collect(await persistence.list());
    }
  } catch {
    // 列表拿不到：指纹退化成空串，缓存仍有效（只是内容变了也会命中，见下方注释）
  }
  sessionStampCache = { at: now, map };
  return map;
}

/** 带指纹缓存的持久化读取。所有需要「读某个会话全部事件」的地方都必须走这里。
 *
 *  `minIntervalMs`：同一会话两次**真正解压**之间的最短间隔。默认 0 = 只看指纹。
 *  跑 `?session=` 时必须传一个正值 —— 正在对话的会话每轮都在写，`updatedAt` 指纹
 *  每次都变，只看指纹等于「每来一次请求就把 46 MB zstd 重新解压一遍」（实测单次
 *  约 800 ms 同步 CPU，插件与 DSH 同进程，界面直接掉帧）。传 4 秒后最多滞后 4 秒
 *  拿到最新数字，而余额/今日本来就是几十秒一轮的节奏，感知不到。
 */
const persistReadAt = new Map(); // sessionId -> 上次真正解压的时刻
// 按会话增长的表一律夹上限（2026-10-31 第二十二轮审计）：Map 保持插入序，淘汰最旧的键。
const PERSIST_READ_MAX = 240;
function capSessionMap(map, max = PERSIST_READ_MAX) {
  while (map.size > max) {
    const oldest = map.keys().next();
    if (oldest.done) return;
    map.delete(oldest.value);
  }
}

// ── 会话消耗「加载慢」的两处根治点（2026-10-31）────────────────────────────
//
// ① live 会话的 id 形态：客户端传的是**裸 UUID**（DSH 的 sessionId prop），而
//    `sessions.get()` 认的是 `session-<uuid>`。实测（2.1.4 / DSH 2.0.4 本机）：
//      sessions.get("9877db7c-…")          → undefined（sessionLoading=true → 走磁盘）
//      sessions.get("session-9877db7c-…")  → 会话对象（persisted=null，一次磁盘都不碰）
//    也就是说快路径一直是死代码，每次刷新都在解压整份会话文件。这里两种形态都试。
//
// ② 每次请求都整份重算：一轮 `?session=` 里光 sumEventsUsage 自己就要遍历 5 趟
//    （模型切换点 / step 起点 / 网页工具 / 图片 / 主循环），再加 detectModel、
//    sessionEvents、collectTeamMembers 各一趟。实测 78544 事件 / 65 MB 的会话
//    单次聚合 ≈ 240 ms，子代理路径再 +150 ms。而流式输出时客户端大约每 600 ms
//    就问一次 —— 主进程被这堆纯计算占掉四成，整个界面跟着卡。
//    所以按「会话 id + 内容签名 + 配置签名」把聚合结果记下来：内容没变就是一次
//    Map 命中，0 遍历。
const PERSIST_HOT_MS = 120 * 1000;           // 最近 2 分钟用过的会话不许被淘汰
const persistHotAt = new Map();              // sessionId -> 最近一次被请求的时刻

/** 同一个会话的两种 id 写法（裸 UUID / session-<uuid>），先去重再按顺序试。 */
function sessionIdForms(id) {
  if (typeof id !== "string" || id === "") return [];
  const forms = [id];
  const bare = id.startsWith("session-") ? id.slice("session-".length) : id;
  const prefixed = `session-${bare}`;
  if (bare !== "" && bare !== id) forms.push(bare);
  if (prefixed !== id) forms.push(prefixed);
  return [...new Set(forms)];
}

/** 从 sessions 服务里取 live 会话，两种 id 形态都试。取不到返回 undefined。 */
function pickLiveSession(sessions, id) {
  for (const form of sessionIdForms(id)) {
    try {
      const session = sessions.get(form);
      if (session !== void 0 && session !== null) return session;
    } catch {
      // 服务内部抛错当作「没拿到」，继续试下一种写法
    }
  }
  return void 0;
}

/** 事件数组的内容签名：条数 + 末条事件时刻。流式追加会同时改这两个值。 */
function eventsSignature(events) {
  if (!Array.isArray(events)) return "0\u0000";
  const n = events.length;
  const last = n > 0 ? events[n - 1] : null;
  const stamp = last == null ? "" : String(last.time ?? last.seq ?? last.id ?? "");
  return `${n}\u0000${stamp}`;
}

// 配置签名的格式版本。改了取值范围就 +1：旧条目在载入时被直接丢弃，
// 否则它们永远不可能命中，却白占 AGG_CACHE_MAX 的额度。
// v3（2026-11-26）：补上 peakWeekdays（peakRuleOf 会读它，漏了就等于改周几不失效）。
// v4（2026-11-26）：拼上 syncedPricingAt —— 手动同步来的价格会变，但版本号不跟着变，
//   不把同步时刻拼进来，缓存里的旧金额会一直显示到过期，等于白同步。
const AGG_SIG_VERSION = "v4";

/**
 * 配置签名：**只有真正影响计费的字段**才进来。
 *
 * ⚠️ 曾经是 `JSON.stringify(整份 config)`（只 delete 掉 apiKey），代价实测过：
 * 用户改「余额刷新间隔」「低余额阈值」「扫描会话数上限」「余额行样式」这些
 * 与钱毫无关系的设置，也会让**全部会话**的聚合缓存一起作废、下次全部重新解压。
 * 2026-11-26 拆 balance-session-usage.json：66 条里 34 条（51.5%）是这么浪费的，
 * 表现为同一个会话、同一个文件指纹却存了好几份，差异只在 statsSessionLimit 之类。
 *
 * 计费真正依赖的，一处都不能漏：
 *   ① config 里的：peakWindows / peakWeekdays / peakMultiplier / peak（旧布尔，等价 ×2）/
 *      priceByModel / price（旧的兜底价对象）
 *   ② config 外的：内置价表 MODEL_PRICING + LEGACY_MODEL_PRICING + FLASH_REPRICED_AT +
 *      WEB_TOOL_BILLING_START / WEB_TOOL_PRICE_PER_CALL + 节假日日历 CN_CALENDAR
 * ② 全都在代码里，升级版本才可能变 —— 所以直接把 PLUGIN_VERSION 拼进签名：
 *  版本一变旧缓存自动作废，不用维护第二个人工版本号，也不可能忘。
 * 取不到就退化成随机串（等于不缓存），宁可慢也不能算错。
 */
function configSignature(config) {
  try {
    const c = config ?? {};
    return (
      AGG_SIG_VERSION +
      "|" +
      PLUGIN_VERSION +
      "|" +
      String(c.syncedPricingAt ?? 0) +
      "|" +
      String(c.priceBaseline?.at ?? 0) +
      "|" +
      JSON.stringify({
        peakWindows: c.peakWindows ?? null,
        peakWeekdays: c.peakWeekdays ?? null,
        peakMultiplier: c.peakMultiplier ?? null,
        peak: c.peak ?? null,
        priceByModel: c.priceByModel ?? null,
        price: c.price ?? null,
      })
    );
  } catch {
    return `?${Math.random()}`;
  }
}

const USAGE_MEMO_MAX = 96;
const usageMemo = new Map(); // key -> 任意聚合结果（插入序 = LRU 序）

/** 按 key 缓存一次聚合结果。**只缓存纯计算结果**，不缓存事件数组本身。 */
function memoSessionUsage(key, compute) {
  const hit = usageMemo.get(key);
  if (hit !== undefined) {
    usageMemo.delete(key);
    usageMemo.set(key, hit);
    return hit;
  }
  const value = compute();
  usageMemo.set(key, value);
  while (usageMemo.size > USAGE_MEMO_MAX) {
    const oldest = usageMemo.keys().next();
    if (oldest.done) break;
    usageMemo.delete(oldest.value);
  }
  return value;
}

// ── 会话级聚合缓存：跨请求、跨重启都别再解压同一份文件（2026-11-01）─────────────
//
// 症状（用户 2026-11-01：「怎么有的对话加载这么慢」）：点开一个几万帧的老对话，消耗行
// 要转很久。第一次读就是整份 zstd **逐帧解压 + 逐行 parse**（本机 65 MB / 78544 帧：
// 解压 665 ms + parse 655 ms），而且每重启一次 DSH 就要为每个会话再付一次。
//
// 解法：把**已经算好的聚合**按「会话 id + updatedAt 指纹 + 配置签名」存下来 ——
// 内存一份，磁盘一份（`<dshHome>/balance-session-usage.json`）。
// 指纹没变 ⇒ 文件没被写过 ⇒ 早先算出的 usage 与重新解压的结果**逐位相等**，可以整段跳过解压。
// 指纹一变就是 miss，走原路径，算完再写回来 —— 这套东西只会让人「少等」，不会让数字「算错」：
//   * 键里带 configSignature（改价 / 改峰谷时段 → 全部失效重算）；
//   * 存的是 ownEventsOf() 切过前缀的聚合（fork 会话不会把父会话历史算两遍）；
//   * 同时存按日桶（byDay），今日增量就不必再为了「今天这一桶」去解压整份会话。
const AGG_CACHE_FILENAME = "balance-session-usage.json";
// 默认条数上限。用户可在设置页「聚合缓存条数上限」里改（见 aggCacheLimit）。
const AGG_CACHE_MAX = 320;
// 设置页能调到的硬上限。载入旧文件时按它裁 —— 那一刻还没有 config，
// 若按默认 320 裁，用户设成 960 的那部分会被白白截掉。
const AGG_CACHE_HARD_MAX = 5000;
// 孤儿临时文件的清扫门槛：`writeJsonAtomic` 正常路径是「写 → rename」，毫秒级；
// 只有进程被打断才会留下。给 10 分钟，绝不会扫掉正在写的那个。
const TEMP_SWEEP_MIN_AGE_MS = 10 * 60 * 1000;
// 自更新备份（`<dshHome>/balance-update-backup/<旧版本>-<时间戳>/`）的保留策略：
// 就地覆盖那条路每更新一次留一份（约 843 KB），原来**一份都不删**，长期更新会一直堆。
// 只保留最近 3 份（回滚够用）+ 超过 30 天的一份也不留；就地覆盖那条路才产生备份，
// 走 pnpm 的 registry 装法在备份代码之前就 return 了，完全不碰这里。
const UPDATE_BACKUP_KEEP = 3;
const UPDATE_BACKUP_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const AGG_FLUSH_DELAY_MS = 1200;
const aggCache = new Map(); // key -> { usage, model, byDay }
let aggCacheFile = "";      // 空串 = 定位不到 dshHome，只走内存
let aggCacheReady = false;
let aggFlushTimer = null;

/** 聚合缓存的键：归一化会话 id + 指纹 + 配置签名。 */
function aggCacheKey(sessionId, stamp, config) {
  return `${sessionIdKey(String(sessionId ?? ""))}\u0000${stamp}\u0000${configSignature(config)}`;
}

/** 用户设置里的缓存条数上限；没设 / 非法就退回默认 320。 */
function aggCacheLimit(config) {
  const n = Number(config?.aggCacheMax);
  if (!Number.isFinite(n)) return AGG_CACHE_MAX;
  return Math.min(AGG_CACHE_HARD_MAX, Math.max(100, Math.round(n)));
}

function trimAggCache(max = AGG_CACHE_MAX) {
  while (aggCache.size > max) {
    const oldest = aggCache.keys().next();
    if (oldest.done) return;
    aggCache.delete(oldest.value);
  }
}

async function ensureAggCacheLoaded(ctx) {
  if (aggCacheReady) return;
  aggCacheReady = true;
  aggCacheFile = siblingFilePath(ctx, AGG_CACHE_FILENAME);
  if (aggCacheFile === "") return;
  try {
    const { readFile } = await import("node:fs/promises");
    const parsed = JSON.parse(await readFile(aggCacheFile, "utf8"));
    const entries = Array.isArray(parsed?.entries) ? parsed.entries : [];
    for (const e of entries) {
      if (e == null || typeof e !== "object") continue;
      if (typeof e.k !== "string" || e.k === "") continue;
      if (e.u == null || typeof e.u !== "object") continue;
      // 只收当前签名格式的条目。旧格式（键里没有 "v2|"）永远不可能命中新签名，
      // 留着只会挤占 AGG_CACHE_MAX 的额度，把能命中的会话顶出去。
      const sigPart = String(e.k.split("\u0000")[2] ?? "");
      if (!sigPart.startsWith(AGG_SIG_VERSION + "|")) continue;
      aggCache.set(e.k, {
        usage: e.u,
        model: typeof e.m === "string" ? e.m : "",
        byDay: e.d != null && typeof e.d === "object" ? e.d : null,
      });
    }
    // 载入这一刻还拿不到用户设置，按硬上限裁即可；真正的上限在 putAggCache 里按 config 生效。
    trimAggCache(AGG_CACHE_HARD_MAX);
  } catch {
    // 文件不存在 / 读坏 → 当空缓存，全部走解压路径（慢一点，但数字对）
  }
}

/** 查聚合缓存。指纹为空（列表拿不到）时一律不命中 —— 那等于「不知道文件变没变」。 */
function getAggCache(sessionId, stamp, config) {
  if (stamp === "" || stamp == null) return null;
  return aggCache.get(aggCacheKey(sessionId, stamp, config)) ?? null;
}

function putAggCache(ctx, sessionId, stamp, config, value) {
  if (stamp === "" || stamp == null || value == null || value.usage == null) return;
  aggCache.set(aggCacheKey(sessionId, stamp, config), {
    usage: value.usage,
    model: value.model ?? "",
    byDay: value.byDay ?? null,
  });
  trimAggCache(aggCacheLimit(config));
  scheduleAggFlush(ctx);
}

function scheduleAggFlush(ctx) {
  if (aggFlushTimer !== null) return;
  aggFlushTimer = setTimeout(() => {
    aggFlushTimer = null;
    void flushAggCache(ctx);
  }, AGG_FLUSH_DELAY_MS);
  // 不能因为写缓存把进程吊住
  if (typeof aggFlushTimer?.unref === "function") aggFlushTimer.unref();
}

async function flushAggCache(ctx) {
  try {
    await ensureAggCacheLoaded(ctx);
    if (aggCacheFile === "") return;
    const entries = [...aggCache.entries()].map(([k, v]) => ({ k, u: v.usage, m: v.model, d: v.byDay ?? null }));
    await writeJsonAtomic(aggCacheFile, { v: 1, at: Date.now(), entries });
  } catch {
    // 写不进去只影响下次启动的速度，不影响金额：静默丢弃
  }
}

/** 把一份事件按北京日期汇总（只留最近 STATS_DAYS 天），供今日增量与聚合缓存复用。 */
function sessionDailyBuckets(events, config, fallbackModel) {
  const out = {};
  try {
    const days = new Map();
    const cutoffMs = beijingDayStart(Date.now()) - (STATS_DAYS - 1) * 24 * 60 * 60 * 1000;
    collectDailyUsage(events, config, fallbackModel, cutoffMs, days, "");
    for (const [date, day] of days) {
      out[date] = { cost: Number(day.cost) || 0, totalTokens: Number(day.totalTokens) || 0 };
    }
  } catch {
    return null;
  }
  return out;
}

async function inspectPersistedCached(ctx, sessionId, minIntervalMs = 0, opts = null) {
  if (typeof sessionId !== "string" || sessionId === "") return null;
  // 每帧按 7 KB 估算占用：实测 35.8 MB 的 zstd 会话 = 19331 帧 / 解压后 134 MB
  // （约 6.9 KB/帧）。⚠️ 2026-10-31 第二十二轮审计：原来写 4096，低估约 40% ——
  // 512 MB 的预算实际能吃到 ~800 MB 常驻，和 DSH 同进程时会 OOM。
  // 这个数只用来做淘汰决策，不参与任何计费。
  const estimateBytes = (value) => {
    const events = value?.events;
    return Array.isArray(events) ? events.length * 7000 : 0;
  };
  const dropEntry = (key) => {
    const rec = persistCache.get(key);
    if (rec !== undefined) {
      persistCache.delete(key);
      persistCacheBytes -= rec.size ?? 0;
    }
    // persistReadAt 也必须跟着删：否则跨月累积上千个会话 id 永远不会回收。
    persistReadAt.delete(key);
    persistHotAt.delete(key);
  };
  const now = Date.now();
  // 记「最近被请求过」：淘汰时热条目一律不动（见下方 pickEvictable）。
  persistHotAt.set(sessionId, now);
  capSessionMap(persistHotAt);
  const stamps = await sessionStampMap(ctx);
  // ⚠️ 列表里有这条 id，但 updatedAt/createdAt 都是空（新版本 DSH 的某些条目如此）时，
  // 指纹恒为 ""，`hit.stamp === stamp` 永远成立 → 走 30 分钟长效 TTL，内容更新了也读到
  // 冻结的旧事件（2026-10-31 第二十二轮审计）。所以「空指纹」一律按拿不到指纹处理。
  const hasStamp = stamps.has(sessionId) && stamps.get(sessionId) !== "";
  const stamp = hasStamp ? stamps.get(sessionId) : "";

  const hit = persistCache.get(sessionId);
  // 命中条件：指纹相同 + 未过期。指纹可用时给 30 分钟长效（内容一变指纹就不同，
  // 立刻失效）；拿不到指纹时只有 5 秒保质期 —— 否则内容更新了也要等半小时才看见。
  const ttl = hasStamp ? PERSIST_CACHE_TTL_MS : PERSIST_STAMPLESS_TTL_MS;
  if (hit !== undefined && hit.stamp === stamp && now - hit.at < ttl) {
    // 命中要把这一项挪到 Map 末尾 —— Map 保持插入序，淘汰取第一个键，
    // 不挪就等于 FIFO：正在用的那个大会话会被后面进来的小会话挤掉，
    // 下一轮又得重解压一遍 134 MB。
    persistCache.delete(sessionId);
    persistCache.set(sessionId, hit);
    return hit.value;
  }
  // 指纹变了但还没到最短重读间隔：先把上一份给出去，别为了几秒的新鲜度去解压 46 MB。
  if (minIntervalMs > 0 && hit !== undefined) {
    const lastAt = persistReadAt.get(sessionId) ?? 0;
    if (now - lastAt < minIntervalMs) return hit.value;
  }

  const running = persistInFlight.get(sessionId);
  if (running !== undefined) return running;

  // ⚠️ **真要解压前的最后一道闸**（2026-11-22，`opts.yieldWhenStale`）：
  // 今日重算会扫「今天动过的所有会话」，其中可能有用户刚切走的大会话 —— 那时客户端
  // 只想看当前对话，替它把上一个 65 MB 会话解压一遍纯属白烧 CPU（还和 DSH 抢同一条线程，
  // 表现就是「切到 B 之后 B 要加载很久」）。所以 `yieldWhenStale` 的调用方在这里再自查一次
  // 会话焦点，已被取代就**不启动解压**，用一个明确的哨兵值告诉调用方「这个会话我跳过了」——
  // ⚠️ 绝不能返回空事件数组冒充「这个会话没有消耗」，那会造出假 0（2.1.9 踩过）。
  if (opts !== null && opts !== void 0 && opts.yieldWhenStale === true && !isFocusSession(sessionId)) {
    return PERSIST_STALE_SKIPPED;
  }

  const task = (async () => {
    try {
      const readStartedAt = Date.now();
      const value = await inspectPersistedSession(ctx, sessionId, opts != null && opts.preferDisk === true);
      // 记这次解压花了多久 —— 下一拍 sessionRereadMinMs() 靠它决定冷却时长。
      // 放在 value 拿到之后：抛异常说明没解出东西，不能拿半截耗时去缩短/拉长节流。
      sessionReadCost.set(sessionId, Date.now() - readStartedAt);
      capSessionMap(sessionReadCost);
      // 覆盖同一会话时先把旧那份的字节数扣掉，否则总量只增不减。
      if (persistCache.has(sessionId)) dropEntry(sessionId);
      const size = estimateBytes(value);
      persistCache.set(sessionId, { stamp, at: Date.now(), value, size });
      persistCacheBytes += size;
      persistReadAt.set(sessionId, Date.now());
      // ⚠️ 淘汰必须同时看**条数**和**字节数**（2026-10-31 全量审查）。
      // 原来只看 240 条：单个大会话解压后就是 134 MB，240 个就是几十 GB，
      // 而插件和 DSH 同进程 —— 真撞上就是整个应用 OOM，不是掉几帧。
      // 条数保留是为了兜住「很多小会话」那种情况（字节预算对它们不敏感）。
      //
      // ⚠️ **热条目绝不淘汰**（2026-10-31：「会话消耗加载怎么这么慢」的根因之一）。
      // estimateBytes 按 7 KB/帧估算，78544 帧的会话就是 **524 MiB**，已经超过
      // PERSIST_CACHE_BYTES（512 MiB）。旧逻辑只要插入任何一个子会话就超预算，
      // 于是当场把这份父会话淘汰掉 —— 下一次请求整份 65 MB 重新解压（实测 300 ms
      // 同步 CPU），而 sessionLoading 让它每个请求都吃这一刀。用户感知就是
      // 「打开这个对话后一直很慢、流式输出也在卡」。
      // 现在改成：只在**冷**条目里挑牺牲者；全是热的就暂时超预算，靠条件里的
      // PERSIST_CACHE_MAX 兜住条数上限（无界增长仍然被挡住）。
      const pickEvictable = (hard) => {
        for (const key of persistCache.keys()) {
          if (key === sessionId) continue; // 本次正在用的，绝不淘汰
          if (!hard && now - (persistHotAt.get(key) ?? 0) < PERSIST_HOT_MS) continue; // 热的一律留着
          return key;
        }
        return void 0;
      };
      while (
        persistCache.size > PERSIST_CACHE_MAX ||
        (persistCacheBytes > PERSIST_CACHE_BYTES && persistCache.size > 1)
      ) {
        // ⚠️ **硬上限必须能淘汰热条目**（2026-11-01：用户「怎么优化完之后这么慢了」）。
        // 只按 512 MiB 软预算 + 热条目不许动，等于把字节预算废掉了：几个大会话各自
        // 100+ MB 全留在进程里，DSH 与插件同进程 → 驻留内存一路涨，GC 压力反过来
        // 让整个界面变慢（实测 DSH 主进程 1040 MB）。软预算下热条目仍然保命，
        // 过 PERSIST_CACHE_HARD_BYTES 后一律按 LRU 淘汰 —— 这时慢一点好过拖垮整个应用。
        const hard = persistCacheBytes > PERSIST_CACHE_HARD_BYTES;
        const victim = pickEvictable(hard);
        if (victim === undefined) break;
        dropEntry(victim);
      }
      return value;
    } catch (err) {
      // ⚠️ 读失败必须把这个会话的缓存条目一并扔掉（2026-11-01 审计 P1-2）。
      // 命中判据在 try 之外：一旦成功过一份、之后文件损坏/被截断，命中分支会继续把
      // 那份旧事件发出去，最长 PERSIST_CACHE_TTL_MS（30 分钟）—— 用户看到的是「会话被清空了
      // 金额却还在」。失败即失效，下一次自然重读；节流仍由 persistReadAt 负责，不会打满磁盘。
      if (persistCache.has(sessionId)) dropEntry(sessionId);
      throw err;
    } finally {
      persistInFlight.delete(sessionId);
      // ⚠️ 失败也要记重读时刻（2026-10-31 第二十二轮审计）：这条只写在成功路径时，
      // 大会话文件损坏/被占的情况下 minIntervalMs 的节流永远不生效 ——
      // `?session=` 每次请求都完整解压一遍（约 800 ms 同步 CPU），切会话还会再试第二个 id。
      if (minIntervalMs > 0) persistReadAt.set(sessionId, Date.now());
      capSessionMap(persistReadAt);
    }
  })();
  persistInFlight.set(sessionId, task);
  return task;
}

const DEEPSEEK_BALANCE_URL = "https://api.deepseek.com/user/balance";

// DeepSeek 目录价（人民币/百万 tokens），按模型区分。默认取 2026-08-17 生效的
// V4 峰谷定价之空闲时段价；高峰时段（每日 9:00 / 14:00）价格为下表 2 倍，
// 可在 config.peak: true 时统一翻倍，或在 config.price 中逐项覆盖。
// V4-Flash 空闲：输入未命中 1 / 命中 0.02 / 输出 4（北京时间 2026-09-10 12:00 起的新价）
// V4-Pro   空闲：输入未命中 4.5 / 命中 0.15 / 输出 13.5（官方 2026-09-14 后继续提供，计费不变）
const MODEL_PRICING = {
  "deepseek-v4-flash": { inputCnyPerMillion: 1, cacheReadCnyPerMillion: 0.02, cacheWriteCnyPerMillion: 0, outputCnyPerMillion: 4 },
  "deepseek-v4-pro": { inputCnyPerMillion: 4.5, cacheReadCnyPerMillion: 0.15, cacheWriteCnyPerMillion: 0, outputCnyPerMillion: 13.5 },
  // 旧模型兜底（V3.2 时代目录价）
  "deepseek-chat": { inputCnyPerMillion: 2, cacheReadCnyPerMillion: 0.5, cacheWriteCnyPerMillion: 0, outputCnyPerMillion: 3 },
  "deepseek-reasoner": { inputCnyPerMillion: 4, cacheReadCnyPerMillion: 1, cacheWriteCnyPerMillion: 0, outputCnyPerMillion: 16 },
};
const FALLBACK_PRICING = MODEL_PRICING["deepseek-v4-flash"];

// ── 同步花了多少钱：token 估算 + 按价表折算 ────────────────────────────────
// llm 的流式接口目前只稳定给文本，没有可靠的 usage 字段，所以自己数。
// 中文字符约 0.6 token、其余约 4 字符 1 token —— 宁可略高估，不要报得比真实便宜。
/** 估一段文本的 token 数。 */
function countApproxTokens(value) {
  const text = String(value ?? "");
  if (text === "") return 0;
  const cjk = (text.match(/[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length;
  return Math.ceil(cjk * 0.6 + (text.length - cjk) / 4);
}

/** 按模型单价把 token 折成人民币。拿不到单价就用 flash（最便宜那档，保守）。 */
function tokensToCny(inputTokens, outputTokens, modelId) {
  const key = String(modelId ?? "").replace(/^[^/]+\//, "");
  const price = MODEL_PRICING[key] ?? FALLBACK_PRICING;
  const cny =
    (Number(inputTokens) * Number(price.inputCnyPerMillion ?? 0) +
      Number(outputTokens) * Number(price.outputCnyPerMillion ?? 0)) /
    1e6;
  return Math.round(cny * 1e6) / 1e6;
}

/** 一次模型调用的用量账本。inputText / outputText 传原文，函数自己数。 */
function makeUsage(inputText, outputText, modelId) {
  const inputTokens = countApproxTokens(inputText);
  const outputTokens = countApproxTokens(outputText);
  return {
    inputTokens,
    outputTokens,
    costCny: tokensToCny(inputTokens, outputTokens, modelId),
    model: String(modelId ?? ""),
  };
}

/** 把多次调用的账本加总。 */
function sumUsage(list) {
  const items = (Array.isArray(list) ? list : []).filter(Boolean);
  if (items.length === 0) return null;
  let inputTokens = 0;
  let outputTokens = 0;
  let costCny = 0;
  for (const u of items) {
    inputTokens += Number(u.inputTokens ?? 0);
    outputTokens += Number(u.outputTokens ?? 0);
    costCny += Number(u.costCny ?? 0);
  }
  return {
    inputTokens,
    outputTokens,
    costCny: Math.round(costCny * 1e6) / 1e6,
    model: items[0].model ?? "",
    calls: items.length,
  };
}

// ── 官方定价同步（手动触发） ─────────────────────────────────────────────
// 用户在设置页点「立即同步」才跑。目的不是省一次手填，而是**官方改价 / 改时段后
// 不用等插件发版**：代码里的 MODEL_PRICING 和 DEFAULT_PEAK_WINDOWS 是死的，
// 官网一调整，这里的数字就得跟着改、跟着发版。
//
// 两条路径：
//   1. 正则解析（0 成本、结果确定）—— 页面结构没变时走这条，绝大多数情况。
//   2. 模型解析（消耗 token）—— 正则失配才用。官方把 <table> 换成 <div>、
//      把「元」改成「¥」、加一列新模型，正则当场失效，模型能读懂改版后的页面，
//      所以「以后不更新插件也能跟上官方」这件事只有第二条路能兑现。
//
// ⚠️ 中文页是 CNY、英文页是 USD（比例约 6.7）。必须抓中文页，否则价格差 6 倍多。
const PRICING_SYNC_URL = "https://api-docs.deepseek.com/zh-cn/quick_start/pricing";
const PRICING_SYNC_TIMEOUT_MS = 15000;
// 交给模型的是纯文本，太长没意义（页面 27 KB，正文约 8 KB）
const PRICING_MODEL_TEXT_MAX = 12000;

/** 从官方文档 HTML 里抽出「可见文本」，压成一段给模型读。 */
function htmlToPlainText(html) {
  return String(html ?? "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/\s+/g, " ")
    .trim();
}

/** 从一段文本里取第一个数字（允许带小数），取不到返回 NaN。 */
function firstNumberIn(value) {
  const m = String(value ?? "").match(/([\d]+(?:\.[\d]+)?)/);
  return m ? Number(m[1]) : Number.NaN;
}

/** 第一层：正则解析官方定价页。
 *  返回 null 表示「这次读不懂」→ 交给模型兜底，绝不返回半套数据。
 *  @returns {{peakWindowsText:string, peakMultiplier:number, priceFlash:object, pricePro:object, note:string}|null} */
function parseOfficialPricing(html) {
  // ⚠️ 同步不调用这条路径了（2026-11-26：「都改成通过模型去同步吧 准确一点」）。
  // 留着它是因为「离线校对」还需要一份与模型无关的独立读法：
  // 内置价表跟官网对不上时，用它把页面解析一遍，能判断到底是页面改了还是模型读错了。
  // selftest 的 fixture 也靠它守着 —— 别删。
  if (typeof html !== "string" || html.trim() === "") return null;
  const text = htmlToPlainText(html);

  // ① 高峰时段：官网写法是「9:00 - 12:00、14:00 - 18:00」，插件内部格式是「9-12, 14-18」
  const win = text.match(/(\d{1,2}):00\s*[-–—~]\s*(\d{1,2}):00[、,，;；]\s*(\d{1,2}):00\s*[-–—~]\s*(\d{1,2}):00/);
  if (!win) return null;
  const peakWindowsText = win[1] + "-" + win[2] + ", " + win[3] + "-" + win[4];

  // ② 倍率：官网口径是「空闲时段价格为高峰时段价格的一半」⇒ 高峰 = 空闲 × 2。
  //    页面从不直接写「2 倍」，所以由这句话反推；读不到这句就退回 2（当前官方值）。
  const halfOfPeak = /空闲时段价格为高峰时段价格的?一半/.test(text);
  const peakMultiplier = halfOfPeak ? 2 : 2;

  // ③ 价格表：三行（缓存命中 / 缓存未命中 / 输出）× 两组（空闲 / 高峰）× 两个模型
  const tbl = html.match(/<table[\s\S]{0,9000}?<\/table>/);
  if (!tbl) return null;
  const cells = [...tbl[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)]
    .map((m) => htmlToPlainText(m[1]).replace(/\s+/g, " ").trim());

  // 模型列顺序：表头里有 deepseek-flash 和 deepseek-v4-pro 的单元格，按出现顺序定列
  const flashCol = cells.findIndex((c) => /deepseek-?flash/i.test(c) && !/v4-pro/i.test(c));
  const proCol = cells.findIndex((c) => /deepseek-?v4-?pro/i.test(c));
  if (flashCol < 0 || proCol < 0 || proCol === flashCol) return null;
  // 两个模型名在同一行相邻，列内偏移就是两者索引差
  const colGap = proCol - flashCol;
  const flashIsFirst = colGap > 0;

  // 找到每个价格分组的「空闲时段」行，取它后面的两个数（空闲价，即目录价）。
  // ⚠️ 必须去空白再比：官方的单元格里有换行（「百万tokens输入」/「（缓存命中）」分两行），
  //    htmlToPlainText 把标签换成空格后会变成「百万tokens输入 （缓存命中）」，直接
  //    startsWith 匹配不上 —— 2026-11-26 首次实测就是这里返回 null。
  const squash = (v) => String(v ?? "").replace(/\s+/g, "");
  const findRow = (label) => {
    const want = squash(label);
    const i = cells.findIndex((c) => squash(c).startsWith(want));
    if (i < 0) return null;
    const off = cells.findIndex((c, n) => n > i && squash(c) === "空闲时段");
    if (off < 0) return null;
    const a = firstNumberIn(cells[off + 1]);
    const b = firstNumberIn(cells[off + 2]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    // 列序可能是 [flash, pro] 也可能是 [pro, flash]
    return flashIsFirst ? { flash: a, pro: b } : { flash: b, pro: a };
  };

  const cacheRead = findRow("百万tokens输入（缓存命中）") ?? findRow("百万tokens输入(缓存命中)");
  const cacheMiss = findRow("百万tokens输入（缓存未命中）") ?? findRow("百万tokens输入(缓存未命中)");
  const output = findRow("百万tokens输出");
  if (!cacheRead || !cacheMiss || !output) return null;

  // 官网表里没有「缓存写入」这一档，插件字段留 0（与 MODEL_PRICING 现值一致）
  const priceFlash = {
    inputCnyPerMillion: cacheMiss.flash,
    cacheReadCnyPerMillion: cacheRead.flash,
    cacheWriteCnyPerMillion: 0,
    outputCnyPerMillion: output.flash,
  };
  const pricePro = {
    inputCnyPerMillion: cacheMiss.pro,
    cacheReadCnyPerMillion: cacheRead.pro,
    cacheWriteCnyPerMillion: 0,
    outputCnyPerMillion: output.pro,
  };

  // 合理性阀：解析出来的数必须像个价格，否则宁可不采信
  const all = [priceFlash, pricePro].flatMap((p) => [
    p.inputCnyPerMillion, p.cacheReadCnyPerMillion, p.outputCnyPerMillion,
  ]);
  if (all.some((n) => !Number.isFinite(n) || n < 0 || n > 1000)) return null;

  return { peakWindowsText, peakMultiplier, priceFlash, pricePro, note: halfOfPeak ? "正则（含倍率原文）" : "正则（倍率按默认 2）" };
}

/** 模型解析用的提示词。要求它只吐 JSON，且明确「只取空闲时段价」——
 *  官网表里空闲 / 高峰各列一遍，如果两列都取就会把倍率乘两次（历史上翻倍 bug 的老坑）。 */
const PRICING_MODEL_PROMPT = [
  "你是一个数据抽取器。下面是一份官方 API 定价文档的正文，可能已经改版、结构不固定。",
  "请从中抽出高峰时段与各模型单价，只输出一个 JSON 对象，不要解释、不要 markdown 代码块。",
  "",
  "输出格式：",
  '{"peakWindowsText":"9-12, 14-18","peakMultiplier":2,',
  '"priceFlash":{"inputCnyPerMillion":1,"cacheReadCnyPerMillion":0.02,"outputCnyPerMillion":4},',
  '"pricePro":{"inputCnyPerMillion":4.5,"cacheReadCnyPerMillion":0.15,"outputCnyPerMillion":13.5}}',
  "",
  "规则：",
  "1. peakWindowsText 用「起-止, 起-止」格式，按 24 小时制取整点，例如 9:00-12:00、14:00-18:00 写成 9-12, 14-18。",
  "2. 北京时间的周一到周五为工作日高峰，周末与法定节假日全天为空闲。",
  "3. 如果文档说「空闲时段价格是高峰时段价格的一半」，则 peakMultiplier 为 2。",
  "4. priceFlash 对应 deepseek-flash（或 deepseek-v4-flash）那一列，pricePro 对应 deepseek-v4-pro 那一列。",
  "5. 价格一律取「空闲时段」那一档，单位 元/百万 tokens；高峰价由倍率推出，不要自己乘。",
  "6. 数值只填数字，不要带「元」或单位。",
  "7. 任何一项找不到就填 null，不要猜。",
  "",
  "文档正文：",
].join("\n");

/** 从 llm 服务的流式返回里抠出纯文本。
 *  DSH 的 chunk 结构随版本变，这里对常见的几种字段都认，认不出就跳过 ——
 *  绝不让「读不懂某个 chunk」把整次同步弄崩。 */
function textOfLlmChunk(chunk) {
  if (chunk == null) return "";
  if (typeof chunk === "string") return chunk;
  if (typeof chunk !== "object") return "";
  // ⚠️ DSH 的流块类型（见 dsh-llm 的 StreamChunk）是这样的：
  //   { type: "text-delta",      index, text }            ← 正文
  //   { type: "reasoning-delta", index, text }            ← 思考，**也带 text**
  //   { type: "block-start" | "block-end" | "tool-call-delta" | "usage" | "finish" }
  // 思考块和正文块是同构的（都有 text），所以这里必须用**白名单**：只认 text-delta。
  // 早先试过黑名单（过滤 "reasoning" / "reasoning_delta"），没挡住 —— 真实值是连字符的
  // "reasoning-delta"，于是思考溜进正文，模型明明在正常输出也会被判「没给可用内容」
  // （2026-11-26 两次实测：中文「我们需要回答用户…」、英文「We need answer only JSON…」）。
  const kind = chunk.type;
  if (typeof kind === "string" && kind !== "") {
    if (kind === "text-delta") return typeof chunk.text === "string" ? chunk.text : "";
    // 其余类型一律不是正文：思考、块边界、工具调用增量、用量、结束帧
    return "";
  }
  // 没有 type 字段的老结构，继续走下面的宽容路径。
  for (const key of ["text", "delta", "content", "textDelta", "output_text"]) {
    const v = chunk[key];
    if (typeof v === "string") return v;
    if (v != null && typeof v === "object") {
      if (typeof v.text === "string") return v.text;
      if (typeof v.content === "string") return v.content;
    }
  }
  if (chunk.delta != null && typeof chunk.delta === "object" && typeof chunk.delta.text === "string") {
    return chunk.delta.text;
  }
  // OpenAI 兼容形状：{ choices: [{ delta: { content } }] } —— DSH 的 llm.stream 可能就是这个，
  // 原来不认它，于是整条回复被读成空串，界面显示「模型没解析出来」。
  const choice = Array.isArray(chunk.choices) ? chunk.choices[0] : null;
  if (choice != null && typeof choice === "object") {
    const d = choice.delta ?? choice.message;
    if (d != null && typeof d === "object") {
      if (typeof d.content === "string") return d.content;
      if (Array.isArray(d.content)) {
        let out = "";
        for (const part of d.content) {
          if (typeof part === "string") out += part;
          else if (part != null && typeof part.text === "string") out += part.text;
        }
        return out;
      }
    }
    if (typeof choice.text === "string") return choice.text;
  }
  // Anthropic 兼容形状：{ delta: { type: "text_delta", text } } 已由上面的 delta.text 覆盖
  // 有些实现把内容放在 message.content 数组里
  const msg = chunk.message;
  if (msg != null && typeof msg === "object" && Array.isArray(msg.content)) {
    let out = "";
    for (const part of msg.content) {
      if (typeof part === "string") out += part;
      else if (part != null && typeof part.text === "string") out += part.text;
    }
    return out;
  }
  return "";
}

/** 从可能夹着 markdown 围栏或前后废话的回复里抠出第一个 JSON 对象。 */
function extractJsonObject(raw) {
  const src = String(raw ?? "").trim();
  if (src === "") return null;
  const fenced = src.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : src;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(body.slice(start, end + 1)); } catch { return null; }
}

/** 把模型吐出来的对象校验成和 parseOfficialPricing 同构的结果；不合格返回 null。 */
function normalizeModelPricing(obj) {
  if (obj == null || typeof obj !== "object") return null;
  const winText = typeof obj.peakWindowsText === "string" ? obj.peakWindowsText.trim() : "";
  if (winText === "") return null;
  // 时段必须能解析成「起-止, 起-止」两段，否则宁可不采信
  const ws = parsePeakWindowsText(winText);
  if (!Array.isArray(ws) || ws.length === 0) return null;
  const mult = Number(obj.peakMultiplier);
  if (!Number.isFinite(mult) || mult < 1 || mult > 10) return null;
  const pick = (raw) => {
    if (raw == null || typeof raw !== "object") return null;
    const out = {};
    for (const field of PRICE_FIELDS) {
      const n = Number(raw[field]);
      if (raw[field] == null) { out[field] = 0; continue; }
      if (!Number.isFinite(n) || n < 0 || n > 1000) return null;
      out[field] = n;
    }
    return out;
  };
  const priceFlash = pick(obj.priceFlash);
  const pricePro = pick(obj.pricePro);
  if (!priceFlash || !pricePro) return null;
  if (priceFlash.inputCnyPerMillion === 0 && priceFlash.outputCnyPerMillion === 0) return null;
  return { peakWindowsText: winText, peakMultiplier: mult, priceFlash, pricePro, note: "模型解析" };
}

/** 第二层：让模型读页面正文来抽取。
 *  正则失配时才走这条 —— 它会消耗用户余额，所以只在真的需要时调用。
 *  @returns {Promise<{parsed?:object, error?:string, skipped?:string}>} */
/** 最近一次价格模型调用的原始回复片段。诊断用，不落盘。 */
let pricingModelLastRaw = "";

/** 最近一次 llm.stream 首个 chunk 的形状（键名 + 前 200 字），用来确认流格式。
 *  DSH 换版本时这里最先变 —— 空回复多半就是这个函数不认新的块结构。 */
let llmChunkShape = "";

/** listModels() 的原始返回（截断）与最终候选列表。空流排查用：先确认模型列表到底列出了什么。 */
let llmListRaw = "";
let llmCandidates = "";
/** 最近一次流式调用一共收到几个 chunk。0 说明流是空的，不是解析问题。 */
let llmChunkCount = 0;
/** 流里 finish 事件带的 failure（如 NO_ADAPTER / provider 名错）。空串表示流正常结束。 */
let llmStreamError = "";

function describeChunk(chunk) {
  if (chunk == null) return "null";
  if (typeof chunk !== "object") return typeof chunk + ":" + String(chunk).slice(0, 60);
  const keys = Object.keys(chunk);
  let json = "";
  try { json = JSON.stringify(chunk); } catch { json = "[不能序列化]"; }
  return "keys=[" + keys.join(",") + "] " + json.slice(0, 200);
}

/** 解析「能真正调通的 provider + model」组合。
 *
 *  ⚠️ 关键：provider 名必须是**适配器注册的 id**（llm.listProviders() 给的），不是 listModels()
 *  里那个 provider 字段。用错会拿到一个只有 finish 事件的流，里面写着
 *  「no adapter registered for provider 'deepseek'」—— 看起来像模型没回内容，
 *  实际是 provider 名字不对（2026-11-26 实测）。
 *
 *  @returns {Promise<Array<{provider:string, model:string}>>} 候选，按「flash 优先」排序
 */
async function resolveModelCandidates(llm) {
  let providerIds = [];
  try {
    if (typeof llm.listProviders === "function") {
      const list = await llm.listProviders();
      const arr = Array.isArray(list) ? list : [];
      providerIds = arr
        .map((p) => (p != null && typeof p === "object" ? p.id ?? p.provider ?? p.name : p))
        .filter((x) => typeof x === "string" && x !== "");
    }
  } catch { /* 列不出来就走下面的兜底 */ }

  const models = [];
  try {
    const list = typeof llm.listModels === "function" ? await llm.listModels() : null;
    const arr = Array.isArray(list) ? list : Array.isArray(list?.models) ? list.models : [];
    for (const m of arr) {
      const id = m?.model ?? m?.id ?? m?.name ?? "";
      if (typeof id === "string" && id !== "") models.push(id);
    }
  } catch { /* 同上 */ }

  if (providerIds.length === 0) providerIds = ["deepseek-official", "deepseek"];
  const modelIds = models.length > 0 ? models : ["deepseek-v4-flash", "deepseek-flash"];

  const out = [];
  for (const provider of providerIds.slice(0, 4)) {
    for (const model of modelIds.slice(0, 6)) out.push({ provider, model });
  }
  // flash 优先（便宜），其余保持原序
  out.sort((a, b) => (/flash/i.test(b.model) ? 1 : 0) - (/flash/i.test(a.model) ? 1 : 0));
  return out;
}

/** 这个运行环境到底能不能调模型。拿不到 llm 服务时，界面上「模型」那个选项是假按钮 ——
 *  与其让用户点一次、等一轮、看着「没走模型」发懵，不如提前说清。 */
function modelSyncAvailability(ctx) {
  try {
    const llm = ctx?.get?.("llm") ?? null;
    if (llm != null && typeof llm.stream === "function") return { ok: true, reason: "" };
    return {
      ok: false,
      reason: "这个 DSH 环境没有挂载 llm 服务（插件宿主未装配 dsh-llm），模型同步用不了，只能用免费模式",
    };
  } catch (error) {
    return { ok: false, reason: "拿 llm 服务时出错：" + (error instanceof Error ? error.message : String(error)) };
  }
}

async function parsePricingByModel(ctx, html, signal) {
  let llm = null;
  try { llm = ctx.get("llm"); } catch { llm = null; }
  if (llm == null || typeof llm.stream !== "function") {
    return {
      skipped: "这个 DSH 环境没有挂载 llm 服务（插件宿主未装配 dsh-llm），模型同步用不了，只能靠内置规则解析",
    };
  }
  const plain = htmlToPlainText(html).slice(0, PRICING_MODEL_TEXT_MAX);
  if (plain.length < 200) return { skipped: "页面正文太短，交给模型也读不出内容" };
  // ⚠️ DSH 的 GenerateOptions 结构（dsh-llm/src/types.ts）：
  //   · system 是**顶层字段**，不许塞进 messages 当 system 角色消息
  //   · messages 只放 user，content 必须是 ContentBlock[]（{type:'text',text}），
  //     传纯字符串会在适配器里炸 "content.some is not a function"（2026-11-26 实测）
  const systemPrompt = PRICING_MODEL_PROMPT;
  const messages = [
    { role: "user", content: [{ type: "text", text: plain }] },
  ];
  // provider 必须来自 listProviders()（真实注册的适配器 id）；
  // 用 listModels() 的 provider 字段会得到 NO_ADAPTER（2026-11-26 实测）。
  const candidates = await resolveModelCandidates(llm);

  let lastError = "";
  for (const cand of candidates.slice(0, 3)) {
    try {
      const stream = llm.stream({
        provider: cand.provider,
        model: cand.model,
        // system 走顶层字段（GenerateOptions.system），适配器会映射到 provider 的 system 槽
        system: systemPrompt,
        messages,
        // 1800 而不是 900：候选模型可能是会先思考的那种，900 会被思考过程吃光，
        // 正文里连个 JSON 都剩不下 —— 表现就是「模型没解析出来」。
        maxTokens: 1800,
        temperature: 0,
        signal,
      });
      let raw = "";
      let first = true;
      llmChunkCount = 0;
      llmStreamError = "";
      for await (const chunk of stream) {
        llmChunkCount += 1;
        if (first) { llmChunkShape = describeChunk(chunk); first = false; }
        raw += textOfLlmChunk(chunk);
        // 终端 finish 事件带 failure 时，把 message / code 抠出来 —— 它们才是真原因
        const fail = chunk?.reason?.failure ?? chunk?.failure ?? null;
        if (fail != null && typeof fail === "object" && llmStreamError === "") {
          llmStreamError = String(fail.code ?? "") + (fail.code ? "：" : "") + String(fail.message ?? "").slice(0, 160);
        }
      }
      pricingModelLastRaw = raw.trim().slice(0, 400);
      const parsed = normalizeModelPricing(extractJsonObject(raw));
      // 记在 parsed 上带出去：这是唯一能拿到「喂进去多少、吐出来多少」的地方
      if (parsed) {
        parsed.usage = makeUsage(PRICING_MODEL_PROMPT + plain, raw, cand.model);
        return { parsed, model: cand.provider + "/" + cand.model };
      }
      // 说清是「根本没回 JSON」还是「回了但字段不合格」—— 这两种的修法完全不同
      lastError =
        "模型没回出合法 JSON（" + cand.provider + "/" + cand.model + "，" + llmChunkCount + " 个 chunk，回复 " + raw.trim().length + " 字" +
        (llmStreamError !== "" ? "；流报错：" + llmStreamError : "") +
        (raw.trim() === "" ? "，内容为空" : "，开头：" + raw.trim().slice(0, 90)) +
        "；抽到的 JSON：" + (extractJsonObject(raw) === null ? "无" : JSON.stringify(extractJsonObject(raw)).slice(0, 200)) + "）";
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  return lastError === "" ? { skipped: "没有可用的模型" } : { error: "模型解析失败：" + lastError };
}

/** 抓官方定价页。跟随重定向、带超时。
 *  ⚠️ 15 秒超时是硬性的：同步按钮在设置页里，卡住会让整张卡片没反应。 */
async function fetchPricingPage(url, signal) {
  if (typeof fetch !== "function") throw new Error("当前 Node 没有全局 fetch");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("超时")), PRICING_SYNC_TIMEOUT_MS);
  const onAbort = () => controller.abort(signal?.reason);
  if (signal != null) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "balance-dsh", "Accept-Language": "zh-CN,zh;q=0.9" },
      redirect: "follow",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.("abort", onAbort);
  }
}

/** 完整同步流程：抓页 → 正则 → （失配时）模型 → 返回结果，**不写盘**。
 *  写盘由调用方负责，这样「解析失败不动现有配置」这条能在一个地方守住。
 *  @returns {Promise<{ok:boolean, parsed?:object, how?:string, error?:string, hint?:string}>} */
/** 正在跑的那次价格同步，理由同 cnCalendarInFlight。 */
let pricingSyncInFlight = null;

async function runPricingSync(ctx, signal, mode) {
  if (pricingSyncInFlight !== null) return pricingSyncInFlight;
  pricingSyncInFlight = runPricingSyncInner(ctx, signal, mode)
    .then((result) => {
      // 同节假日：价格同步的 token 也不在会话里，单独记进今日。
      if (result != null && result.usage != null) {
        notePluginSpend(ctx, result.usage, "价格同步");
      }
      return result;
    })
    .finally(() => {
      pricingSyncInFlight = null;
    });
  return pricingSyncInFlight;
}

async function runPricingSyncInner(ctx, signal, mode) {
  let html = "";
  try {
    html = await fetchPricingPage(PRICING_SYNC_URL, signal);
  } catch (error) {
    return { ok: false, error: "抓取官网失败：" + (error instanceof Error ? error.message : String(error)) };
  }
  if (typeof html !== "string" || html.trim() === "") {
    return { ok: false, error: "抓取官网失败：返回内容为空" };
  }
  // 主路径：模型（2026-11-26 用户：「同步直接用模型搜索吧」）。
  // 之前是「正则优先、模型兜底」，省 token；现在反过来 —— 用户要的是
  // 「官网怎么改版都不用管」，正则永远只能覆盖它见过的那种结构，模型才看得懂新结构。
  // 代价是每次同步都花一次 token（约 8k 输入，折合不到 ¥0.01），点按钮才会跑，可以接受。
  // mode: "model" 走模型（准，花 token）；"free" 只走正则（免费，改版会哑）。
  // 用户 2026-11-26：「或者由用户自行选择 是免费还是模型同步」。
  if (mode === "model") {
    const viaModel = await parsePricingByModel(ctx, html, signal);
    if (viaModel.parsed) {
      const usage = viaModel.parsed.usage ?? null;
      delete viaModel.parsed.usage;
      return { ok: true, parsed: viaModel.parsed, how: "model", model: viaModel.model, usage };
    }
    // ⚠️ **模型没读出来就直接失败，绝不退回正则**（2026-11-28 用户：「价格同步的时候 如果模型失败
    // 就不要退回免费的 提醒用户就行了 不要自动退回」）。
    // 选了「模型」就是明确要模型的结果。偷偷换成正则，能拿到一份**看着成功、其实是拿旧结构猜出来的**
    // 价格 —— 那比失败更糟：用户不会去核对，直接带着错价算账，而且界面上还写着「已同步」。
    // 想用正则就自己去切「免费」，那是显式选择，不是被背地里降级。
    return {
      ok: false,
      how: "model",
      error: "模型没读出来" + (viaModel.error ? "：" + viaModel.error : ""),
      hint:
        (viaModel.skipped ? viaModel.skipped + " " : "") +
        "把「价格与时段」这一行的同步方式切成「免费」，可以改用本地正则再试一次（不花 token）。",
    };
  }

  // 免费模式：只走本地正则。它不花钱，但只认自己见过的那种表格结构，官网改版就会哑火 ——
  // 所以默认用模型，免费模式留给「不想花 token」的人自己选。
  let parsed = null;
  try { parsed = parseOfficialPricing(html); } catch { parsed = null; }
  if (parsed) return { ok: true, parsed, how: "regex" };

  return {
    ok: false,
    how: "regex",
    error: "正则没读出来：官网结构可能改版了",
    hint: "把同步方式切成「模型」可以再试一次（会消耗少量 token）。",
  };
}

// 定价历史：官方自北京时间 2026-09-10 12:00 起下调 flash 系列价格。
// 调价前产生的 token 仍按当时旧价计算（历史消耗金额不因后续调价而改变），
// 之后的消耗用 MODEL_PRICING（新价）。按每条 usage 的事件时间戳自动选择。
const FLASH_REPRICED_AT = Date.parse("2026-09-10T12:00:00+08:00");
const LEGACY_MODEL_PRICING = {
  "deepseek-v4-flash": { inputCnyPerMillion: 1.5, cacheReadCnyPerMillion: 0.05, cacheWriteCnyPerMillion: 0, outputCnyPerMillion: 4.5 },
};
/** 事件时间在调价前返回 "legacy"（旧价），之后返回 "current"（新价）。 */
function pricingEraAt(time, config) {
  if (Number(time) < FLASH_REPRICED_AT) return "legacy";
  // 官方价是手动同步来的：同步那一刻之前产生的消耗必须继续按**同步前那份价**算，
  // 否则一次同步会把过去 90 天的账单整体带偏（2026-11-26：「之前的价格不要也被新的价格标带偏了」）。
  const at = Number(config?.priceBaseline?.at ?? 0);
  if (at > 0 && Number(time) < at) return "baseline";
  return "current";
}

// 高峰/空闲时段（V4 峰谷定价，2026-08-17 生效）：高峰价 = 空闲价 × 2。
// 官方高峰窗口（北京时间）为 工作日 09:00-12:00、14:00-18:00；
// 周末与法定节假日全天空闲。**调休上班的周末也算空闲** —— 官方原文「其余时段，
// 包括周末及中国法定节假日全天均为空闲」，没给调休开例外（2026-12-02 复核，
// 与 client.js 的 currentPeriod 同口径；下面的 workday 只留作数据，不参与计费）。
// 可用 config.peakWindows 覆盖小时窗口（如 [{start:9,end:12},{start:14,end:18}]），
// 可用 config.peakWeekdays 覆盖周几（1=周一 … 5=周五，默认 [1,2,3,4,5]，0/6=周末）。
const DEFAULT_PEAK_WINDOWS = [
  { start: 9, end: 12 },
  { start: 14, end: 18 },
];
const DEFAULT_PEAK_WEEKDAYS = [1, 2, 3, 4, 5];

// 中国大陆法定节假日与调休（日期为北京时区）。holiday = 法定节假日（全天按空闲计费）；
// workday = 调休上班的周末。2026 来自国办发明电〔2025〕7号，2027 来自国务院 2026-11 的次年安排。
// ⚠️ 内置表是**离线兜底**：数据源全挂、或本地缓存也没有时靠它。
//    它不可能永远覆盖到「今年」—— 每年 11 月前后要补录下一年，否则跨年后
//    所有法定节假日都会按工作日高峰价计费（金额虚高）。
//    lib/client.js 有一份同样的表（用于时段标签），两处必须同步。
const CN_CALENDAR = {
  // 元旦：1/1-1/3 放假，1/4(周日) 上班
  "2026-01-01": "holiday", "2026-01-02": "holiday", "2026-01-03": "holiday", "2026-01-04": "workday",
  // 春节：2/15-2/23 放假，2/14(周六)、2/28(周六) 上班
  "2026-02-14": "workday",
  "2026-02-15": "holiday", "2026-02-16": "holiday", "2026-02-17": "holiday", "2026-02-18": "holiday",
  "2026-02-19": "holiday", "2026-02-20": "holiday", "2026-02-21": "holiday", "2026-02-22": "holiday",
  "2026-02-23": "holiday", "2026-02-28": "workday",
  // 清明节：4/4-4/6 放假（无调休）
  "2026-04-04": "holiday", "2026-04-05": "holiday", "2026-04-06": "holiday",
  // 劳动节：5/1-5/5 放假，5/9(周六) 上班
  "2026-05-01": "holiday", "2026-05-02": "holiday", "2026-05-03": "holiday", "2026-05-04": "holiday",
  "2026-05-05": "holiday", "2026-05-09": "workday",
  // 端午节：6/19-6/21 放假（无调休）
  "2026-06-19": "holiday", "2026-06-20": "holiday", "2026-06-21": "holiday",
  // 国庆节调休：9/20(周日) 上班
  "2026-09-20": "workday",
  // 中秋节：9/25-9/27 放假（无调休）
  "2026-09-25": "holiday", "2026-09-26": "holiday", "2026-09-27": "holiday",
  // 国庆节：10/1-10/7 放假，10/10(周六) 上班
  "2026-10-01": "holiday", "2026-10-02": "holiday", "2026-10-03": "holiday", "2026-10-04": "holiday",
  "2026-10-05": "holiday", "2026-10-06": "holiday", "2026-10-07": "holiday", "2026-10-10": "workday",
  // ── 2027 年（国办发明电〔2026〕10 号，2026-11-05 发布，已正式公布才收录）──
  // 元旦：1/1(五)-1/3(日) 放假，共 3 天（与周末自然相连，无调休）
  "2027-01-01": "holiday", "2027-01-02": "holiday", "2027-01-03": "holiday",
  // 春节：2/5(除夕、五)-2/13(正月初八、六) 放假调休，共 9 天；1/31(日)、2/14(日) 上班
  "2027-01-31": "workday",
  "2027-02-05": "holiday", "2027-02-06": "holiday", "2027-02-07": "holiday", "2027-02-08": "holiday",
  "2027-02-09": "holiday", "2027-02-10": "holiday", "2027-02-11": "holiday", "2027-02-12": "holiday",
  "2027-02-13": "holiday", "2027-02-14": "workday",
  // 清明节：4/3(六)-4/5(一) 放假，共 3 天（无调休）
  "2027-04-03": "holiday", "2027-04-04": "holiday", "2027-04-05": "holiday",
  // 劳动节：5/1(六)-5/5(三) 放假调休，共 5 天；5/8(六) 上班
  "2027-05-01": "holiday", "2027-05-02": "holiday", "2027-05-03": "holiday", "2027-05-04": "holiday",
  "2027-05-05": "holiday", "2027-05-08": "workday",
  // 端午节：6/9(三) 放假，共 1 天（无调休）
  "2027-06-09": "holiday",
  // 中秋节：9/15(三) 放假，共 1 天（无调休）
  "2027-09-15": "holiday",
  // 国庆节：10/1(五)-10/7(四) 放假调休，共 7 天；9/26(日)、10/9(六) 上班
  "2027-09-26": "workday",
  "2027-10-01": "holiday", "2027-10-02": "holiday", "2027-10-03": "holiday", "2027-10-04": "holiday",
  "2027-10-05": "holiday", "2027-10-06": "holiday", "2027-10-07": "holiday", "2027-10-09": "workday",};

// 节假日自动补录：内置表仅作**离线兜底**，运行时从社区维护的源拉取（其 papers 字段直接引用国务院公告）。
// 源不可用/无网络/被 CSP 拦截时静默失败，继续用内置表；拉取结果按日期覆盖同键条目。
// 节假日数据源（同一份数据、多个 CDN）。实测 cdn.jsdelivr.net 在国内经常连不上，
// fastly / gcore 那两个镜像反而稳定，所以按「先快后慢、逐个回退」排序，
// 任何一个能通就够 —— 这也让插件在某个 CDN 挂掉之后仍然能自己更新。
const CN_CALENDAR_SOURCES = [
  "https://fastly.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
  "https://gcore.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
  "https://raw.githubusercontent.com/NateScarlet/holiday-cn/master",
  "https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
];
const CN_CALENDAR_SOURCE = CN_CALENDAR_SOURCES[0]; // 兼容旧引用
const HOLIDAYS_FILENAME = "balance-holidays.json";
/** 缓存有效期：超过这个天数就在启动时后台重拉一次（用户什么都不用做）。 */
const CALENDAR_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** 11~12 月是「次年放假安排」的发布窗口（2027 年的安排 2026-11-05 就发了），
 *  这时候把 TTL 缩到 7 天 —— 新公告落地最多晚一周，而不是拖满一个月。
 *  2026-11-26 用户实测：2027 的安排 11-05 就公布了，插件到 11-26 才同步到，
 *  晚的那三周就是 30 天 TTL 造成的。 */
const CALENDAR_TTL_PUBLISH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** 当月的日历缓存该按多长 TTL 算（按北京时间判月份）。 */
function calendarTtlMs(nowMs) {
  const month = new Date(Number(nowMs) + 8 * 60 * 60 * 1000).getUTCMonth() + 1;
  return month >= 11 ? CALENDAR_TTL_PUBLISH_WINDOW_MS : CALENDAR_TTL_MS;
}
const cnCalendarYears = new Set();
// 已同步的节假日数据。days = 「YYYY-MM-DD」→ holiday / workday，
// 落盘到 <dshHome>/balance-holidays.json —— 重启后直接用缓存，断网也不退化成内置表。
// missing = 连上了但还没有数据的年份（典型：国务院还没发次年的放假安排）。
// 这些年份**不受 30 天 TTL 约束**：缓存再新鲜也每次启动补试一次，
// 否则在「11 月发了次年公告、但上次同步刚好锁住 30 天」这个窗口里会白等一个月。
const cnCalendarState = { days: {}, fetchedAt: 0, years: [], missing: [], file: "", source: "" };

/** 本次同步的模型账本。只在 refreshCnCalendar 的一次调用内有意义，所以不落盘、返回后即弃。 */
let cnCalendarUsage = [];

/** 模型那条路为什么没成。同步失败时界面要能说人话，而不是只看到「未消耗 token」。
 *  只在 refreshCnCalendar 一次调用内有意义，和 cnCalendarUsage 同生命周期。 */
let cnCalendarSkipReason = "";

/** 本次同步**实际**跑成功的模型（"provider/model"）。价格同步那边有 `how` / `model` 两个字段，
 *  节假日的弹窗却只写了个「数据来源：模型搜索国务院公告」—— 用户问「怎么假期同步没有显示
 *  解析方式」（2026-11-27）。节假日的年份是**逐年**循环调模型的，候选列表一样时两趟通常同一个，
 *  但真换了就是两个名字，所以用 Set 去重、多个用 " / " 连起来，别只记最后一个。
 *  同样只在一次 refreshCnCalendar 内有意义。 */
let cnCalendarModelsUsed = new Set();

/** 节假日缓存文件路径（空串 = 定位不到 home，缓存功能静默降级为纯内存）。
 *  2026-11-27：原来自己拼 `<dshHome>/` 根，现在统一走 `siblingFilePath`，
 *  跟着设置文件一起进 `<dshHome>/balance-dsh/`。 */
function holidaysFilePath(ctx) {
  return siblingFilePath(ctx, HOLIDAYS_FILENAME);
}

// ── 节假日：模型搜索（2026-11-26 用户「也改成消耗token去搜索」）─────────────
// 原来只有「拉第三方 JSON」一条路，仓库挂了 / 某年没数据就没辙，只能靠内置表。
// 现在主路径改成：DSH 的 web 搜索找到国务院公告 → 模型抽成结构化日期表。
// 代价是每次同步花一次搜索 + 一次模型调用；收益是不再依赖某个具体仓库。
// 顺序：搜索 → JSON → 内置表，任一层失败就往下一层掉，绝不把「算不出」变成「算错」。
const CALENDAR_SEARCH_TEXT_MAX = 12000;

const CALENDAR_MODEL_PROMPT = [
  "你是一个数据抽取器。下面是网页搜索的结果片段，主题是中国大陆某一年的法定节假日与调休安排。",
  "请从中抽出该年的放假日期与调休上班日期，只输出一个 JSON 对象，不要解释、不要 markdown 代码块。",
  "",
  "输出格式：",
  '{"days":[{"date":"2027-01-01","isOffDay":true},{"date":"2027-01-31","isOffDay":false}]}',
  "",
  "规则：",
  "1. 只收目标年份的日期，格式必须是 YYYY-MM-DD。",
  "2. isOffDay=true 表示法定节假日放假；false 表示调休上班的周末。",
  "3. 只收搜索结果里明确写到的日子，不要推测、不要补全、不要按往年规律外推。",
  '4. 如果结果里信息不足（比如只说了「放假 8 天」没给具体日期），输出 {"days":[]}。',
  "5. 相邻的连续放假日期要逐个列出，不要写区间。",
].join("\n");

/** 把模型给的 days 收成 Map，并做严格校验。任何一项不合格都返回 null——
 *  节假日算错等于金额算错（春节整月按高峰价），宁可退回 JSON 也不能写半套进去。 */
function normalizeCalendarDays(obj, year) {
  const list = Array.isArray(obj?.days) ? obj.days : null;
  if (list === null) return null;
  const out = new Map();
  for (const item of list.slice(0, 400)) {
    if (item == null || typeof item !== "object") continue;
    const date = String(item.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (date.slice(0, 4) !== String(year)) continue;
    if (typeof item.isOffDay !== "boolean") continue;
    out.set(date, item.isOffDay ? "holiday" : "workday");
  }
  // 合理范围：一年法定节假日 11 天前后、含调休连休能到 30+ 天。
  // 少于 8 条基本可以断定模型没读到真东西；超过 60 条是胡说。
  if (out.size < 8 || out.size > 60) return null;
  return out;
}

/** 用 web 搜索 + 模型抽出某年的节假日。拿不到服务 / 搜索失败 / 模型胡说都返回 null。 */
async function fetchCalendarBySearch(ctx, year, signal) {
  let web = null;
  let llm = null;
  try { web = ctx.get("web"); } catch { web = null; }
  try { llm = ctx.get("llm"); } catch { llm = null; }
  if (web == null || typeof web.search !== "function") {
    cnCalendarSkipReason = "这个 DSH 拿不到 web 搜索服务（版本太旧或不支持）";
    return null;
  }
  if (llm == null || typeof llm.stream !== "function") {
    cnCalendarSkipReason = "这个 DSH 拿不到 llm 服务（版本太旧或不支持）";
    return null;
  }

  noteCalendarProgress("search", "搜索 " + year + " 年的放假安排…");
  let sources = [];
  try {
    const res = await web.search({
      query: year + "年 国务院办公厅 关于" + year + "年部分节假日安排的通知 放假 调休 具体日期",
      maxResults: 6,
    }, signal);
    sources = Array.isArray(res?.sources) ? res.sources : [];
  } catch (error) {
    cnCalendarSkipReason = "搜索请求出错：" + (error instanceof Error ? error.message : String(error));
    return null;
  }
  if (sources.length === 0) {
    cnCalendarSkipReason = "搜索没有返回任何结果";
    return null;
  }

  // 搜索只回摘要片段，而「哪天放假」恰恰在正文的日期表里。所以再抓全文：
  // web.fetch 拿到的是原始 HTML，要过一遍 htmlToPlainText 才喂给模型。
  // 抓不动就退回片段，片段也够呛时后面还有 JSON 和内置表兜底。
  const chunks = [];
  if (typeof web.fetch === "function") {
    noteCalendarProgress("fetch", "抓取国务院公告全文…");
    for (const src2 of sources.slice(0, 3)) {
      const url = String(src2?.url ?? "");
      if (!/^https?:/i.test(url)) continue;
      try {
        const page = await web.fetch({ url }, signal);
        const body = String(page?.body ?? "");
        if (body.length > 200) {
          chunks.push("【" + String(src2?.title ?? url) + "】\n" + htmlToPlainText(body));
        }
      } catch { /* 这个页面抓不动，换下一个 */ }
      if (chunks.join("").length > CALENDAR_SEARCH_TEXT_MAX) break;
    }
  }
  if (chunks.length === 0) {
    for (let i = 0; i < sources.length; i += 1) {
      const src2 = sources[i];
      chunks.push("[" + (i + 1) + "] " + String(src2?.title ?? "") + "\n" + String(src2?.snippet ?? ""));
    }
  }

  const text = chunks.join("\n\n").slice(0, CALENDAR_SEARCH_TEXT_MAX);
  if (text.trim().length < 120) {
    cnCalendarSkipReason = "搜到的正文太短（" + text.trim().length + " 字），凑不出日期";
    return null;
  }

  // 候选模型：flash 优先（便宜），拿不到列表就用默认
  // 同上：provider 用 listProviders() 的真实 id
  const candidates = await resolveModelCandidates(llm);
  llmCandidates = candidates.map((c) => c.provider + "/" + c.model).slice(0, 6).join(", ");

  // 同价格那处：system 用顶层字段，content 用 ContentBlock[]
  const systemPrompt = CALENDAR_MODEL_PROMPT;
  const messages = [
    { role: "user", content: [{ type: "text", text: "目标年份 " + year + "。以下是搜索结果：\n\n" + text }] },
  ];
  noteCalendarProgress("parse", "解析 " + year + " 年的日期…");
  for (const cand of candidates.slice(0, 3)) {
    try {
      const stream = llm.stream({
        provider: cand.provider,
        model: cand.model,
        // system 走顶层字段（GenerateOptions.system），适配器会映射到 provider 的 system 槽
        system: systemPrompt,
        messages,
        // 1400 不够：模型带思考时，思考本身就能吃掉 1400+ token，JSON 还没开始写就被
        // finishReason=max-tokens 截断（2026-11-26 实测 3210 字被砍，解析失败）。
        maxTokens: 4000,
        temperature: 0,
        signal,
      });
      let raw = "";
      let first = true;
      llmChunkCount = 0;
      for await (const chunk of stream) {
        llmChunkCount += 1;
        if (first) { llmChunkShape = describeChunk(chunk); first = false; }
        raw += textOfLlmChunk(chunk);
      }
      const days = normalizeCalendarDays(extractJsonObject(raw), year);
      if (days !== null) {
        // ⚠️ 必须清空：这里是多候选重试循环，前面几个模型失败时已经写过 skipReason，
        // 成功后不清就会把上一轮的失败原因留在结果里 —— 界面显示「已同步 73 天」
        // 同时显示「模型没跑成（…）」，两句互相打脸（2026-11-26 第二次实测）。
        cnCalendarSkipReason = "";
        cnCalendarModelsUsed.add(cand.provider + "/" + cand.model);
        return { days, usage: makeUsage(CALENDAR_MODEL_PROMPT + text, raw, cand.model) };
      }
      cnCalendarSkipReason =
        "模型（" + cand.provider + "/" + cand.model + "）没给可用内容（收到 " + llmChunkCount + " 个 chunk，拼出 " +
        raw.trim().length + " 字" + (llmChunkCount === 0 ? "，流是空的" : "") + "）" +
        (llmStreamError !== "" ? "；流报错：" + llmStreamError : "") +
        (raw.trim() === "" ? "" : "，开头：" + raw.trim().slice(0, 60));
    } catch (error) {
      cnCalendarSkipReason = "模型（" + cand.model + "）调用失败：" + (error instanceof Error ? error.message : String(error));
    }
  }
  return null;
}

/** 拉取单年节假日并合并进 CN_CALENDAR / cnCalendarState；返回条数，失败返回 -1。
 *  先试模型搜索（用户要求），再逐个试 CN_CALENDAR_SOURCES：某个 CDN 挂掉就换下一个。 */
async function fetchCalendarYear(year, ctx, signal, mode) {
  // ① 模型搜索（会花 token + 一次搜索配额）
  if (mode === "model" && ctx != null) {
    try {
      const viaSearch = await fetchCalendarBySearch(ctx, year, signal);
      if (viaSearch !== null && viaSearch.days.size > 0) {
        let n = 0;
        for (const [date, kind] of viaSearch.days) {
          CN_CALENDAR[date] = kind;
          cnCalendarState.days[date] = kind;
          n += 1;
        }
        cnCalendarState.source = "web-search";
        if (viaSearch.usage) cnCalendarUsage.push(viaSearch.usage);
        return n;
      }
    } catch { /* 搜索这条路挂了，继续往下走 */ }
  }
  if (mode === "model") return -1;

  // 免费模式：拉第三方 JSON。这份仓库是结构化的，不需要模型理解，一分钱不花。
  // （内置表那边仍然只收已正式公布的年份 —— 「不要提前内置」那条规矩不变。）
  for (const base of CN_CALENDAR_SOURCES) {
    try {
      const res = await fetch(base + "/" + year + ".json", { signal: AbortSignal.timeout(6000) });
      if (!res.ok) continue;
      const data = await res.json();
      if (!Array.isArray(data?.days)) continue;
      let count = 0;
      for (const item of data.days) {
        if (count >= 400) break;
        if (
          item &&
          typeof item.date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
          typeof item.isOffDay === "boolean"
        ) {
          const kind = item.isOffDay ? "holiday" : "workday";
          CN_CALENDAR[item.date] = kind;
          cnCalendarState.days[item.date] = kind;
          count += 1;
        }
      }
      cnCalendarState.source = base;
      return count;
    } catch {
      // 这个源连不上：换下一个
    }
  }
  return -1;
}

/** 读本地缓存（启动时调一次）。文件不存在 / 损坏一律当「没有缓存」。 */
async function loadCalendarCache(ctx) {
  cnCalendarState.file = holidaysFilePath(ctx);
  if (cnCalendarState.file === "") return false;
  try {
    const { readFile } = await import("node:fs/promises");
    const parsed = JSON.parse(await readFile(cnCalendarState.file, "utf8"));
    const days = parsed && typeof parsed === "object" && parsed.days && typeof parsed.days === "object" ? parsed.days : null;
    if (days === null) return false;
    let count = 0;
    for (const [date, kind] of Object.entries(days)) {
      // 同上：本地缓存也可能是旧版/被手改的，键格式必须校验，否则垃圾键会活到下一轮计费。
      if (count >= 400) break;
      if (
        typeof date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        (kind === "holiday" || kind === "workday")
      ) {
        CN_CALENDAR[date] = kind;
        cnCalendarState.days[date] = kind;
        count += 1;
      }
    }
    cnCalendarState.fetchedAt = Number(parsed.fetchedAt) || 0;
    if (typeof parsed.source === "string") cnCalendarState.source = parsed.source;
    cnCalendarState.years = Array.isArray(parsed.years)
      ? parsed.years.map((y) => Number(y)).filter((y) => Number.isFinite(y)).sort()
      : [];
    cnCalendarState.missing = Array.isArray(parsed.missing)
      ? parsed.missing.map((y) => Number(y)).filter((y) => Number.isFinite(y)).sort()
      : [];
    return count > 0;
  } catch {
    return false;
  }
}

/** 写本地缓存：先写 .tmp 再 rename，避免写一半把文件写坏。 */
async function saveCalendarCache() {
  const file = cnCalendarState.file;
  if (file === "") return false;
  try {
    const { mkdir, writeFile, rename } = await import("node:fs/promises");
    const { dirname } = await import("node:path");
    await mkdir(dirname(file), { recursive: true });
    // 临时名必须唯一（2026-10-31 审计 L3）：固定 .tmp 在并发保存时会互相覆盖，
    // 后完成的那次 rename 拿到的是前一次的半份内容，甚至先 rename 完的那个把 tmp 删掉后
    // 另一个 rename 直接 ENOENT。
    const tmp = file + "." + process.pid + "." + Math.random().toString(36).slice(2) + ".tmp";
    const payload = {
      fetchedAt: cnCalendarState.fetchedAt,
      years: cnCalendarState.years,
      missing: cnCalendarState.missing,
      source: cnCalendarState.source || CN_CALENDAR_SOURCE,
      days: cnCalendarState.days,
    };
    await writeFile(tmp, JSON.stringify(payload, null, 2) + "\n", "utf8");
    await rename(tmp, file);
    return true;
  } catch {
    return false;
  }
}

/** 当前节假日数据状态（GET /balance-api?calendar=1 直接返回它）。 */
function calendarStatus() {
  // 只报「现在还用得上」的年份：统计窗口起点之前整年都已过去，报出来只会让人疑惑
  // （2026-11-26：「为什么还会有 2025 年的日历」）。判据与 refreshCnCalendar 的 needPrevYear 同源。
  const nowYear = new Date(Date.now() + 8 * 60 * 60 * 1000).getUTCFullYear();
  const keepFrom = Date.now() - STATS_DAYS * 24 * 60 * 60 * 1000 < Date.UTC(nowYear, 0, 1) - 8 * 60 * 60 * 1000
    ? nowYear - 1
    : nowYear;
  // days 与 count 同样只报窗口内的年份：否则「日历总量」把已经过去的年份算进去，
  // 用户看到的数字永远比实际用得上的多（2026-11-26：「为什么还会有 2025 年的日历」）。
  const visibleDays = {};
  for (const [date, kind] of Object.entries(cnCalendarState.days)) {
    if (Number(date.slice(0, 4)) >= keepFrom) visibleDays[date] = kind;
  }
  return {
    fetchedAt: cnCalendarState.fetchedAt,
    years: cnCalendarState.years.filter((year) => year >= keepFrom),
    missing: cnCalendarState.missing.slice(),
    count: Object.keys(visibleDays).length,
    source: cnCalendarState.source || CN_CALENDAR_SOURCE,
    days: visibleDays,
    // 本次同步实际用过的模型，给弹窗的「解析方式」用（和价格同步的 `model` 同名同义）。
    // 走免费模式时是空串 —— 客户端据此显示「没走模型」。
    model: [...cnCalendarModelsUsed].join(" / "),
    // 11~12 月实际按 7 天判，这里得跟着说，不然接口自报 30 天、行为和文档对不上。
    ttlDays: Math.round(calendarTtlMs(Date.now()) / 86400000),
  };
}

/** 同步「今年 + 明年」；只有当 90 天统计窗口真的伸进去年时（年初头三个月）才连去年一起。
 *  force=false 且缓存新鲜、且没有缺数据的年份时，完全跳过网络；
 *  缓存新鲜但有 missing（如次年安排还没发布），只补拉那几个年份。 */
/** 正在跑的那次节假日同步。切界面会让设置卡片卸载、状态归零，用户回来再点一次就会
 *  变成两路并发各调一遍模型（各花一份 token）。锁住，后来者等同一个 Promise。 */
let cnCalendarInFlight = null;

/** 节假日同步的实时进度。走模型要 10 秒左右，界面上纯静止的「同步中…」看着像卡死。
 *  阶段由真正执行的地方上报，**不靠时间猜**：搜索 / 抓公告 / 解析各有插点。
 *  phase 决定进度条落点（year 内部按 0.15 / 0.45 / 0.85 递进），done/total 按年份计。 */
let cnCalendarProgress = {
  running: false,
  phase: "",
  label: "",
  done: 0,
  total: 0,
  startedAt: 0,
  at: 0,
};

/** 阶段在一年之内的相对权重。搜索最快、抓公告最慢、解析居中。
 *  ⚠️ 这里只是「口径声明」，实际算百分比的是客户端 `calendarProgressPct`（服务端只上报
 *  `phase` / `done` / `total`）。**`done` 必须是 0** —— 那一年已经计进 `done` 计数，再叠一次
 *  权重就会让「第 1 年刚跑完」算成 100%，下一开年又掉回个位数（进度条往左跑）。 */
const CALENDAR_PHASE_WEIGHT = { search: 0.12, fetch: 0.45, parse: 0.85, done: 0 };

function noteCalendarProgress(phase, label) {
  cnCalendarProgress = { ...cnCalendarProgress, phase, label, at: Date.now() };
}

async function refreshCnCalendar(ctx, force, signal, mode) {
  if (cnCalendarInFlight !== null) return cnCalendarInFlight;
  cnCalendarInFlight = refreshCnCalendarInner(ctx, force, signal, mode)
    .then((result) => {
      // 同步花掉的 token 不在任何会话事件流里，不单独记账的话「今日消耗」会少这一截。
      // 失败也照记（模型已经真烧过 token 了）；`skipped` / 走免费源时 usage 是 null，自然跳过。
      if (result != null && result.usage != null) {
        notePluginSpend(ctx, result.usage, "节假日同步");
      }
      // 真拿到了新日期（added > 0）→ 某几天的峰谷归属可能变了，
      // 已算好的今日金额与统计面板必须作废重算，否则数字沿用旧口径。
      if (result != null && Number(result.added) > 0 && typeof calendarChangedListener === "function") {
        try { calendarChangedListener(); } catch { /* 回调出错不影响同步本身 */ }
      }
      return result;
    })
    .finally(() => {
      cnCalendarInFlight = null;
      // 无论成功、失败还是抛错，进度都要收尾 —— 否则界面会永远停在最后一格上转圈
      cnCalendarProgress = { ...cnCalendarProgress, running: false, phase: "", label: "", at: Date.now() };
    });
  return cnCalendarInFlight;
}

async function refreshCnCalendarInner(ctx, force, signal, mode) {
  cnCalendarUsage = [];
  cnCalendarSkipReason = "";
  cnCalendarModelsUsed = new Set();
  const syncMode = mode === "free" ? "free" : "model";
  // 兜底：正常路径是 apply 里先 loadCalendarCache 把 file 填好；
  // 但只要有人直接点「立即同步」而这个状态还没初始化，这里也得能落盘。
  if (cnCalendarState.file === "") cnCalendarState.file = holidaysFilePath(ctx);
  const fresh = cnCalendarState.fetchedAt > 0 && Date.now() - cnCalendarState.fetchedAt < calendarTtlMs(Date.now());
  const stale = force || !fresh;
  if (!stale && cnCalendarState.missing.length === 0) {
    return { ok: true, skipped: true, usage: null, modelSkipReason: "", chunkShape: "", ...calendarStatus() };
  }
  const beijingNow = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const y = beijingNow.getUTCFullYear();
  const month = beijingNow.getUTCMonth() + 1; // 1~12（北京时间）
  // 90 天统计窗口往前会伸到去年 10 月，所以去年只在「窗口真的跨进去年」时才需要。
  // 否则一年里绝大部分时候拉到的都是已经过去、永远不会再被查的日历 —— 白花一次同步
  // （模型模式下就是白花一次 token）。2026-11-26：「为什么还会有 2025 年的日历」。
  const yearStartMs = Date.UTC(y, 0, 1) - 8 * 60 * 60 * 1000; // 今年 1 月 1 日 00:00（北京）
  const needPrevYear = Date.now() - STATS_DAYS * 24 * 60 * 60 * 1000 < yearStartMs;
  // 次年安排官方惯例是 11 月初发布（2027 年的：2026-11-05；2026 年的：2025-11）。
  // 所以 10 月以前去搜 y+1 几乎必然落空，白烧一次搜索配额 + 一次模型解析。
  // 2026-11-26 用户问「到 28 年会去找 29 年的数据吗」时定的：照找，但只在该找的时候找。
  const tryNextYear = month >= 10;
  const staleTargets = [
    ...(needPrevYear ? [y - 1] : []),
    y,
    ...(tryNextYear ? [y + 1] : []),
  ];
  // 只缺某几年 → 只补拉那几年，不要把已有数据的年份再拉一遍。
  // ⚠️ 只挡「明年」，**不挡今年及以前**：今年以前的年份早就该公布了，还留在 missing 里
  // 就说明真没拿到（网络断了 / 上次解析失败），必须继续补拉。
  // 只有 y+1 是「可能还没公布」，10 月以前试它等于白烧一次搜索 + 一次模型解析。
  const targets = (stale ? staleTargets : cnCalendarState.missing.slice())
    .filter((year) => year < y + 1 || tryNextYear);
  const done = [];
  const failed = [];
  const stillMissing = [];
  let added = 0;
  // 进度口径：以「年份」为总单位，年内按阶段权重递进。
  cnCalendarProgress = {
    running: true,
    phase: "start",
    label: "准备中…",
    done: 0,
    total: targets.length,
    startedAt: Date.now(),
    at: Date.now(),
  };
  for (const year of targets) {
    const n = await fetchCalendarYear(year, ctx, signal, syncMode);
    if (n > 0) {
      added += n;
      done.push(year);
      cnCalendarYears.add(year);
    } else if (n === 0) {
      // 连上了、但这一年还没数据（次年放假安排尚未公布）——不是失败，但要继续补试
      stillMissing.push(year);
    } else {
      failed.push(year);
    }
    // 这一年处理完了（成功或失败都算走完），进度条往前走一格
    cnCalendarProgress = {
      ...cnCalendarProgress,
      phase: "done",
      done: cnCalendarProgress.done + 1,
      label: year + " 年处理完毕",
      at: Date.now(),
    };
  }
  // 已拿到数据的年份从 missing 里摘掉；「连上了但没数据」的补进去（保持升序去重）。
  // 注意「连不上」（n < 0）不算 missing —— 那是网络问题，交给 30 天 TTL 兜，
  // 否则断网用户每次启动都会去拉三年、白白等超时。
  //
  // 下限 y-1：放假安排必然在当年之前公布，比 y-1 还早却还「缺」的年份不可能是
  // 「待公布」，只可能是历史残留（例如插件停用两年后重新打开，那几年再也不会
  // 被 targets 命中，会一直留着）。这类年份直接丢弃，否则设置页会永久显示
  // 「2025 待公布」这种荒谬文本。上限不需要管：y+1 就是 target 的上界。
  const floorYear = needPrevYear ? y - 1 : y;
  const kept = cnCalendarState.missing.filter((year) => year >= floorYear && !done.includes(year));
  cnCalendarState.missing = [...new Set([...kept, ...stillMissing])].sort((x, z) => x - z);
  if (done.length === 0 && failed.length > 0 && !stale) {
    // 只补拉 missing 且全部连不上：保持原样，不动 fetchedAt（避免把数据「洗新」）
    await saveCalendarCache();
    return { ok: false, error: "连不上节假日数据源，继续使用本地数据。", failedYears: failed, usage: sumUsage(cnCalendarUsage), modelSkipReason: cnCalendarSkipReason, chunkShape: llmChunkShape, chunkCount: llmChunkCount, streamError: llmStreamError, candidates: llmCandidates, modelListRaw: llmListRaw, ...calendarStatus() };
  }
  if (done.length === 0 && stillMissing.length > 0) {
    // 连上了但确实还没公布（例如次年安排还没发）——不算错误，静默保持
    await saveCalendarCache();
    return { ok: true, pending: stillMissing, added: 0, usage: sumUsage(cnCalendarUsage), modelSkipReason: cnCalendarSkipReason, chunkShape: llmChunkShape, chunkCount: llmChunkCount, streamError: llmStreamError, candidates: llmCandidates, modelListRaw: llmListRaw, ...calendarStatus() };
  }
  if (done.length === 0) {
    return {
      ok: false,
      error: "连不上节假日数据源，继续使用本地数据。",
      failedYears: failed,
      usage: sumUsage(cnCalendarUsage),
      modelSkipReason: cnCalendarSkipReason,
      chunkShape: llmChunkShape, chunkCount: llmChunkCount, streamError: llmStreamError, candidates: llmCandidates, modelListRaw: llmListRaw,
      ...calendarStatus(),
    };
  }
  cnCalendarState.fetchedAt = Date.now();
  cnCalendarState.years = [...new Set([...cnCalendarState.years, ...done])].sort((x, z) => x - z);
  await saveCalendarCache();
  return { ok: true, added, years: done, failedYears: failed, pending: cnCalendarState.missing.slice(), usage: sumUsage(cnCalendarUsage), modelSkipReason: cnCalendarSkipReason, chunkShape: llmChunkShape, chunkCount: llmChunkCount, streamError: llmStreamError, candidates: llmCandidates, modelListRaw: llmListRaw, ...calendarStatus() };
}

/** 北京时区日期键 YYYY-MM-DD（传入已 +8h 偏移的 Date）。 */
function cnDateKey(d) {
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
}

/** 判断某时间戳（毫秒）是否处于高峰时段（北京时间；含周末、法定节假日与调休上班判断）。 */
// 窗口/星期只跟 config 有关，不该每帧重建（2026-10-31 审计 M8）：
// 两万帧的会话 ≈ 4000 次调用，原来每次都要 map 两个数组、分配两份对象。
// withSettings 每次会产出**新对象**，所以用 WeakMap 按 config 身份缓存，自动随 GC 释放。
// 日历查询必须留在函数体里（CN_CALENDAR 会随同步被填充，缓存住会读到旧表）。
const peakRuleCache = new WeakMap();
function peakRuleOf(config) {
  const cacheable = config != null && typeof config === "object";
  if (cacheable) {
    const hit = peakRuleCache.get(config);
    if (hit !== void 0) return hit;
  }
  const windows = (Array.isArray(config?.peakWindows) && config.peakWindows.length > 0
    ? config.peakWindows
    : DEFAULT_PEAK_WINDOWS
  ).map((w) => ({ start: Number(w.start), end: Number(w.end) }));
  const weekdays = Array.isArray(config?.peakWeekdays) && config.peakWeekdays.length > 0
    ? config.peakWeekdays.map(Number)
    : DEFAULT_PEAK_WEEKDAYS;
  const rule = { windows, weekdays };
  if (cacheable) peakRuleCache.set(config, rule);
  return rule;
}
function isPeakAt(timeMs, config) {
  const { windows, weekdays } = peakRuleOf(config);
  const d = new Date(Number(timeMs) + 8 * 60 * 60 * 1000); // 北京时间
  const kind = CN_CALENDAR[cnDateKey(d)];
  if (kind === "holiday") return false; // 法定节假日：全天按空闲计费
  const hour = d.getUTCHours();
  const weekday = d.getUTCDay(); // 0=周日 … 6=周六
  // 官方定价页口径（2026-10 核对）：周一至周五为工作日高峰区，其余时段
  // 「包括周末及中国法定节假日全天」均为空闲。所以**调休上班的周末也按周末处理**，
  // 不参与峰谷判定（CN_CALENDAR 里的 workday 条目只保留作数据，不再影响计费）。
  return weekdays.includes(weekday) && windows.some((w) => hour >= w.start && hour < w.end);
}

/** 把模型字符串规整到定价表键；未识别返回 ""（用 Flash 价兜底）。
 *  注意：官方已把 Flash 主名改为 `deepseek-flash`，旧名 `deepseek-v4-flash` /
 *  `deepseek-v4-flash-vision-exp` 虽已退役但仍按 Flash 价计费，因此统一按 "flash" 匹配。 */
function modelKey(model) {
  const m = String(model || "").toLowerCase();
  if (m.includes("v4-pro") || m.includes("v4pro") || m.includes("-pro")) return "deepseek-v4-pro";
  if (m.includes("flash")) return "deepseek-v4-flash";
  if (m.includes("reasoner")) return "deepseek-reasoner";
  if (m.includes("chat")) return "deepseek-chat";
  return "";
}

/** 目录价（**不含峰谷倍率**）：模型基价 + 覆盖价（`config.priceByModel[模型]` 优先，其次 `config.price`）。
 *  era = "legacy" 时取调价前的历史价（目前仅 flash 系列与现价不同）。
 *  注意：用户在配置界面填了覆盖价时，该价对所有计费时代生效（他是主动要改价，不是历史重算）。
 *  ⚠️ 精确计费（estimateCost）必须用这个**原价**，否则会与高峰倍率重复相乘（见 estimateCost 注释）。 */
function catalogPricing(config, model = "", era = "current") {
  const key = modelKey(model);
  // baseline：同步前那份价，从 priceBaseline.prices 里直接取，**不再被当前 priceByModel 覆盖**
  if (era === "baseline") {
    const snap = config?.priceBaseline?.prices?.[key];
    if (snap) {
      return {
        inputCnyPerMillion: Number(snap.inputCnyPerMillion ?? 0),
        cacheReadCnyPerMillion: Number(snap.cacheReadCnyPerMillion ?? 0),
        cacheWriteCnyPerMillion: Number(snap.cacheWriteCnyPerMillion ?? 0),
        outputCnyPerMillion: Number(snap.outputCnyPerMillion ?? 0),
      };
    }
    // 没有快照（旧版本同步过、但没记 baseline）→ 退回内置价，总比用新价算历史强
  }
  const base = (era === "legacy" && LEGACY_MODEL_PRICING[key]) || MODEL_PRICING[key] || FALLBACK_PRICING;
  const price = config?.priceByModel?.[key] ?? config?.price ?? {};
  const pick = (name, fallback) => Number(price[name] ?? fallback);
  return {
    inputCnyPerMillion: pick("inputCnyPerMillion", base.inputCnyPerMillion),
    cacheReadCnyPerMillion: pick("cacheReadCnyPerMillion", base.cacheReadCnyPerMillion),
    cacheWriteCnyPerMillion: pick("cacheWriteCnyPerMillion", base.cacheWriteCnyPerMillion),
    outputCnyPerMillion: pick("outputCnyPerMillion", base.outputCnyPerMillion),
  };
}

/** 高峰时段价格倍率：`config.peakMultiplier`（旧的 `config.peak: true` 等价于 ×2）。 */
function peakMultiplierOf(config, era = "current") {
  // baseline 时代用同步前那个倍率（官方理论上也可能改倍率）
  if (era === "baseline") {
    const b = Number(config?.priceBaseline?.peakMultiplier);
    if (Number.isFinite(b) && b > 0) return b;
  }
  const custom = Number(config?.peakMultiplier);
  if (Number.isFinite(custom) && custom > 0) return custom;
  return config?.peak === true ? 2 : 1;
}

/** 当前时段价 = 目录价 × 高峰倍率。**仅用于展示**（客户端按它估算"此刻"的单价）；
 *  精确计费请用 `catalogPricing` + `peakMultiplierOf` 组合，不要用这个函数的结果再乘倍率。 */
function resolvePricing(config, model = "", era = "current") {
  const base = catalogPricing(config, model, era);
  const multiplier = peakMultiplierOf(config, era);
  return {
    inputCnyPerMillion: base.inputCnyPerMillion * multiplier,
    cacheReadCnyPerMillion: base.cacheReadCnyPerMillion * multiplier,
    cacheWriteCnyPerMillion: base.cacheWriteCnyPerMillion * multiplier,
    outputCnyPerMillion: base.outputCnyPerMillion * multiplier,
  };
}

/** 取会话事件数组。DSH 2.0.4 起 live session **不再有 `.events` 属性**，改用 `snapshotEvents()` 方法
 *  （签名 `snapshotEvents(fromSeq = 0, toSeqExclusive = seq)`，可无参调用取全部事件）；
 *  旧版仍读 `.events` 属性。两者都拿不到时返回空数组（由调用方降级）。 */
function sessionEvents(session) {
  if (!session) return [];
  if (typeof session.snapshotEvents === "function") {
    try {
      const events = session.snapshotEvents();
      if (Array.isArray(events)) return events;
    } catch {
      // 落到旧属性兜底
    }
  }
  return Array.isArray(session.events) ? session.events : [];
}

/** 从会话中识别实际使用的模型。
 *  优先用 DSH 会话的 requestHeader()/requestContext() 折叠结果（即官方 session.models 取 current 的同一来源），
 *  取不到再回退遍历会话事件找 request/header / request/context 事件。 */
function detectModel(session) {
  if (!session) return "";
  // 1) DSH 官方折叠 API：requestHeader().config.model 或 requestContext().model
  // ⚠️ 两个调用都必须包住（2026-10-31 全量审查）：它们是 DSH 内部方法，
  // 会话处于半装载 / 已释放状态时抛错很正常。detectModel 在 ?session= 主路径上，
  // 这里一抛就是整条接口 500，而模型只是「用来选价格」的次要信息，拿不到还有兜底。
  if (typeof session.requestHeader === "function") {
    try {
      const header = session.requestHeader();
      const m = header?.config?.model;
      if (typeof m === "string" && m !== "") return m;
    } catch {
      // 折叠头拿不到就继续往下走
    }
  }
  if (typeof session.requestContext === "function") {
    try {
      const ctx = session.requestContext();
      const m = ctx?.model;
      if (typeof m === "string" && m !== "") return m;
    } catch {
      // 同上
    }
  }
  // 2) 兜底：遍历事件
  let model = "";
  for (const event of sessionEvents(session)) {
    if (event.type === "request/header") {
      const m = event.data?.header?.config?.model;
      if (typeof m === "string" && m !== "") model = m;
    } else if (event.type === "request/context") {
      const m = event.data?.model;
      if (typeof m === "string" && m !== "") model = m;
    }
  }
  return model;
}

async function resolveApiKey(ctx, config) {
  if (typeof config?.apiKey === "string" && config.apiKey.trim() !== "") {
    return config.apiKey.trim();
  }
  // credentials 是可选服务，ctx.get 本身可能抛；resolve() 也会抛（凭据存储损坏 / 未解锁）。
  // resolved.value 更不能裸取长度（2026-10-31 审计 L4）—— 这里的异常会一路冒到 HTTP handler，
  // 变成零字节响应 + 客户端挂到超时。拿不到就当没有，交给后面的环境变量。
  try {
    const credentials = ctx.get("credentials");
    if (credentials !== void 0 && credentials !== null && typeof credentials.resolve === "function") {
      const resolved = await credentials.resolve("DEEPSEEK_API_KEY");
      if (resolved != null && typeof resolved.value === "string" && resolved.value.length > 0) {
        return resolved.value;
      }
    }
  } catch {
    // 凭据服务不可用：继续往下找环境变量
  }
  if (process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_API_KEY.trim() !== "") {
    return process.env.DEEPSEEK_API_KEY.trim();
  }
  return "";
}

async function fetchBalance(apiKey, signal) {
  const response = await fetch(DEEPSEEK_BALANCE_URL, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    signal,
  });
  if (response.status === 401) {
    throw new Error("DeepSeek API Key 无效或未授权");
  }
  if (response.status === 402) {
    throw new Error("DeepSeek 账户余额不足或 API 未开通");
  }
  if (!response.ok) {
    throw new Error(`余额查询失败：HTTP ${response.status}`);
  }
  return response.json();
}

function normalizeBalance(data) {
  if (data?.is_available === false) {
    return {
      is_available: false,
      currency: "",
      total_balance: "0.00",
      granted_balance: "0.00",
      topped_up_balance: "0.00",
    };
  }
  const infos = Array.isArray(data?.balance_infos) ? data.balance_infos : [];
  if (infos.length === 0) {
    return {
      is_available: data?.is_available !== false,
      currency: "",
      total_balance: "0.00",
      granted_balance: "0.00",
      topped_up_balance: "0.00",
    };
  }
  // ⚠️ 不能直接 infos[0]（2026-10-31 全量审查）：
  // 官方账号路径（normalizeAccountBalance）已经改成「只认计 CNY 钱包」，
  // 而这条 API Key 路径还是取数组第一个 —— 两条路径对同一个账号
  // 可能给出不同币种、不同数字。取币种名确定一的那个，
  // 没有 CNY 才退回首位。
  const info = infos.find((w) => String(w && w.currency).toUpperCase() === "CNY") ?? infos[0];
  return {
    is_available: data?.is_available !== false,
    currency: info.currency || "",
    total_balance: info.total_balance ?? "0.00",
    granted_balance: info.granted_balance ?? "0.00",
    topped_up_balance: info.topped_up_balance ?? "0.00",
  };
}

/** Системные языковые предпочтения для режима language="auto" в командах. */
function hostSystemLocales() {
  const out = [];
  const push = (value) => {
    if (typeof value !== "string") return;
    const normalized = value.trim().replace(/\..*$/, "").replace(/_/g, "-");
    if (normalized !== "" && !out.includes(normalized)) out.push(normalized);
  };
  try {
    push(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    // Intl may be unavailable in a stripped runtime; env fallbacks follow.
  }
  for (const name of ["LC_ALL", "LC_MESSAGES", "LANG"]) push(process.env[name]);
  return out;
}

/**
 * Транслятор для серверных ответов (команды). Использует те же языковые пакеты,
 * что и интерфейс, включая пользовательские из <DSH_HOME>/balance-dsh/locales/.
 */
function hostTranslator(ctx, language) {
  let packs = [];
  try {
    packs = discoverLocalePacks({ dataDir: pluginDataDir(ctx) });
  } catch {
    packs = [];
  }
  return createTranslator({ packs, language, systemLocale: hostSystemLocales() });
}

function formatBalance(balance, translator) {
  const tx = translator && typeof translator.t === "function" ? translator.t : (key) => key;
  if (!balance.is_available) {
    return tx("余额不可用：账户当前没有可用余额。");
  }
  // 主数字是充值余额；充值花光但还有赠送时不能报「暂无余额」。
  if ((!balance.total_balance || balance.total_balance === "0.00") && (!balance.granted_balance || balance.granted_balance === "0.00")) {
    return tx("余额查询成功，但暂无余额明细。");
  }
  return tx("余额（{currency}）：{total}\n  充值余额：{topped}\n  赠送余额：{granted}", {
    currency: balance.currency || "CNY",
    total: balance.total_balance,
    topped: balance.topped_up_balance,
    granted: balance.granted_balance,
  });
}

// ── 官方 DeepSeek Harness 账号服务（ctx.deepseekAccount）──────────────────────
// 官方桌面版内置账号登录（系统浏览器 PKCE），登录后可直接读到官方余额，无需 API Key。
// 服务由 @deepseek-ai/dsh-deepseek-account-platform 提供，已被 dsh-base 默认依赖，故官方版开箱即有。
// 接口：getBalance(client) → { status:"ready", value: 充值钱包[], bonusWallets: 赠送钱包[] }
//                          | null                 （未登录 / 凭据已变更）
//                          | { status:"failed" }  （网络失败；官方明确“失败绝不变成 0 余额”）
// client 是 AccountClientMetadata（version / locale / timezoneOffsetSeconds），
// 缺字段会在平台侧组装请求头时抛错，所以三个字段都要给。
const PLUGIN_VERSION = "2.5.0";

/** 斜杠命令名（2026-10-31 定案：用带作者后缀的全名，避免和别的余额插件撞车，也不设备用名）。
 *  ⚠️ DSH 的 COMMAND_NAME = /^[a-z][a-z0-9_-]*$/u —— **只允许小写**。
 *  写成 balance-dsh-Rannist 会在 normalizeDefinition 里抛 TypeError，整条命令直接消失，
 *  所以这里落成小写；界面里输入 `/balance-dsh-rannist` 即可。 */
const COMMAND_NAME = "balance-dsh-rannist";
/** 会话内诊断命令（2026-11-09 用户：「怎么在会话调出诊断信息」）。同样只允许小写。 */
const DIAG_COMMAND_NAME = "balance-dsh-diag";

/** 磁盘上**实际安装**的版本号。
 *
 *  `PLUGIN_VERSION` 是编译进代码里的常量 —— 插件升级后新文件已经落盘，但插件进程
 *  仍是旧实例，于是设置页一直显示旧版本号，非要重启 DeepSeek Harness 才变
 *  （用户 2026-10-31 反馈）。
 *
 *  这里改成读 package.json，按 mtime 缓存：文件没换过只多一次 statSync，
 *  换过立刻读到新值。读不到（打包方式异常 / 权限）就退回常量，绝不抛错。
 */
let installedVersionCache = { mtimeMs: -1, value: PLUGIN_VERSION };
function installedVersion() {
  try {
    const file = new URL("../package.json", import.meta.url);
    const stat = statSync(file);
    if (stat.mtimeMs === installedVersionCache.mtimeMs) return installedVersionCache.value;
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    const v = typeof parsed?.version === "string" && parsed.version !== "" ? parsed.version : PLUGIN_VERSION;
    installedVersionCache = { mtimeMs: stat.mtimeMs, value: v };
    return v;
  } catch {
    return PLUGIN_VERSION;
  }
}

// ─── 检查更新 ───────────────────────────────────────────────────────────────
// 只查 npm registry 的 latest 标签（一个很小的 JSON），不下载任何东西。
// 结果缓存 10 分钟：设置页的按钮连着点也不会把 registry 打爆。
const UPDATE_CACHE_MS = 10 * 60 * 1000;
const UPDATE_REGISTRY_URL = "https://registry.npmjs.org/balance-dsh/latest";
let updateCache = { at: 0, value: null };

/** 语义化版本比较：a > b 返回正、相等返回 0、a < b 返回负。
 *  只比三段数字（忽略预发布后缀），够用来判断「npm 上的是不是比本地新」。 */
function compareVersion(a, b) {
  const parse = (v) =>
    String(v ?? "")
      .trim()
      .replace(/^v/i, "")
      .split("-")[0]
      .split(".")
      .map((x) => parseInt(x, 10) || 0);
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

// ── 升级残留清理 ──────────────────────────────────────────────────────
// npm 的解包只覆盖同名文件，**从不删除**「旧版本有、新版本没有」的文件。
// 所以每次删文件（比如 2.1.9 去掉 dock-overlay），从旧版升上来的用户磁盘里会永久留一份。
// 单份不到 20 KB、也不会被 exports 加载，但它是纯粹的死重量 —— 这里顺手清掉。
// 只在「本插件目录下、文件名精确匹配」时删，绝不递归、绝不碰上一级或任何数据目录。
const OBSOLETE_PLUGIN_FILES = [
  "lib/dock-overlay.js", // 2.1.9 删掉的外窗助手（改成纯窗口内方案）
  "lib/dock-overlay.ps1",
  "lib/dock-overlay.cjs",
];

/** 清单里**现在还留在插件目录**的那些文件。启动时 cleanObsoletePluginFiles 已经清过一轮，
 *  所以这里非空基本只说明「插件进程还没重启」。给诊断用（命令 / 设置页都读它），
 *  不做任何删除动作 —— 删只发生在 apply 开头。读不到目录就当没有，绝不抛错。 */
function staleObsoleteFiles() {
  let root = "";
  try {
    root = pluginRoot();
  } catch {
    return [];
  }
  const out = [];
  for (const rel of OBSOLETE_PLUGIN_FILES) {
    try {
      if (root !== "" && existsSync(root + "/" + rel)) out.push(rel);
    } catch {
      // 单个文件读不到：当它不存在，继续看下一个
    }
  }
  return out;
}

/** 判断某个目录到底是不是**本插件自己**的安装根。
 *  这是删除前的最后一道闸：路径万一算错（符号链接、打包方式变化、被塞进别的宿主），
 *  宁可不清理，也绝不在别人的目录里删东西。判据是 package.json 的 name 精确等于本插件名。 */
function isOwnPluginRoot(dir) {
  if (typeof dir !== "string" || dir === "") return false;
  try {
    const raw = readFileSync(dir + "/package.json", "utf8");
    const pkg = JSON.parse(raw);
    return pkg !== null && typeof pkg === "object" && pkg.name === name;
  } catch {
    // 读不到 / 不是 JSON：一律当作「不是我的目录」
    return false;
  }
}

/** 清掉历史版本留在插件目录里的废弃文件。返回 { removed, failed, skipped } 供诊断使用。
 *
 *  ⚠️ 用户红线（2026-11-26）：「千万不要误删用户文件」。所以这里只做减法，四道闸：
 *  1. 根目录必须通过 isOwnPluginRoot（package.json 的 name 匹配）；
 *  2. 清单里每一项必须以 "lib/" 开头、不含 ".."、不含分隔符跳转 —— 否则整个函数直接放弃；
 *  3. 目标必须是**普通文件**（statSync().isFile()），目录 / 符号链接一律不碰；
 *  4. 只按清单精确匹配文件名，绝不 readdir、绝不递归、绝不用通配。
 *  任何异常静默吞掉：清理是锦上添花，绝不能因为它拖垮插件加载。 */
function cleanObsoletePluginFiles() {
  const out = { removed: [], failed: [], skipped: "" };
  // 闸 2 先跑：清单本身不干净就整个不动，连 stat 都不做
  for (const rel of OBSOLETE_PLUGIN_FILES) {
    if (typeof rel !== "string" || !rel.startsWith("lib/") || rel.includes("..") || rel.includes("\\")) {
      out.skipped = "清单不合法：" + String(rel);
      return out;
    }
  }
  let root = "";
  try {
    root = pluginRoot();
  } catch {
    return out;
  }
  // 闸 1
  if (!isOwnPluginRoot(root)) {
    out.skipped = "插件根目录校验未通过，未清理";
    return out;
  }
  for (const rel of OBSOLETE_PLUGIN_FILES) {
    const path = root + "/" + rel;
    try {
      if (!existsSync(path)) continue;
      // 闸 3
      if (!statSync(path).isFile()) {
        out.skipped = "不是普通文件，跳过：" + rel;
        continue;
      }
      rmSync(path, { force: true });
      out.removed.push(rel);
    } catch {
      out.failed.push(rel);
    }
  }
  return out;
}

/** 本插件的安装根目录（.../node_modules/balance-dsh），由 import.meta.url 反推。
 *  定位不到返回空串（调用方报错，不动任何文件）。 */
async function installedPluginDir() {
  try {
    const { fileURLToPath } = await import("node:url");
    const { dirname } = await import("node:path");
    // .../node_modules/balance-dsh/lib/index.js → 上两级就是包根
    return dirname(dirname(fileURLToPath(import.meta.url)));
  } catch {
    return "";
  }
}

/** 极简 tar.gz 解包：只取普通文件、去掉 npm 固定的 package/ 前缀，返回 [{ rel, data }]。
 *  不处理符号链接（npm 包是禁掉 symlink 的）与 ustar 长文件名（本包路径都很短）。 */
async function extractPackageFiles(gz) {
  const { gunzipSync } = await import("node:zlib");
  const tar = gunzipSync(gz);
  const files = [];
  let off = 0;
  while (off + 512 <= tar.length) {
    const header = tar.subarray(off, off + 512);
    // 尾部是全零块，遇到就结束
    let allZero = true;
    for (let i = 0; i < 512; i += 1) {
      if (header[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;
    const name = header.toString("utf8", 0, 100).replace(/\0.*$/, "");
    const size = parseInt(header.toString("utf8", 124, 136).replace(/\0.*$/, "").trim(), 8) || 0;
    const typeFlag = header.toString("utf8", 156, 157);
    // "0" / "" / NUL = 普通文件；"5" = 目录，"2" = 符号链接，都跳过
    const isFile = typeFlag === "0" || typeFlag === "" || typeFlag === "\0";
    if (isFile && size > 0 && name !== "") {
      const rel = name.startsWith("package/") ? name.slice("package/".length) : name;
      if (rel !== "" && !rel.endsWith("/") && !rel.includes("..")) {
        files.push({ rel, data: tar.subarray(off + 512, off + 512 + size) });
      }
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

/** tarball 地址（npm 的固定布局）。 */
function updateTarballUrl(version) {
  return "https://registry.npmjs.org/balance-dsh/-/balance-dsh-" + version + ".tgz";
}

/** 插件目录所在的 profile 根（.../profiles/<名字>/node_modules/balance-dsh → .../profiles/<名字>）。
 *
 *  用户反馈（2026-10-31）：「在插件设置里更新之后重启会导致版本回归，更新完是 2.1.0，
 *  重启了之后又变成 2.0.8」。根因就是这里 —— 就地覆盖文件只改了 node_modules 里的内容，
 *  profile 的 package.json / pnpm-lock.yaml 里锁的还是旧版本；DSH 重启时按声明版本重新
 *  落地那一份，于是又退回 2.0.8。所以必须同时把「声明的版本」也更新掉，见下面
 *  installViaPackageManager。 */
async function profileDirOf(pluginDir) {
  if (typeof pluginDir !== "string" || pluginDir === "") return "";
  const { dirname, basename, join } = await import("node:path");
  const fs = await import("node:fs/promises");
  /** 这一层是不是「声明了 balance-dsh 的 profile 根」。 */
  const declares = async (dir) => {
    try {
      const raw = JSON.parse(await fs.readFile(join(dir, "package.json"), "utf8"));
      return raw != null && typeof raw === "object" && raw.dependencies != null && Object.hasOwn(raw.dependencies, "balance-dsh");
    } catch {
      return false;
    }
  };
  // 常规布局：<profile>/node_modules/<包>
  const nodeModules = dirname(pluginDir);
  if (basename(nodeModules) === "node_modules") {
    const profile = dirname(nodeModules);
    if (await declares(profile)) return profile;
  }
  // 兜底：pnpm 的虚拟仓是 <profile>/node_modules/.pnpm/<包>@<版本>/node_modules/<包>，
  // 上一级不是 profile —— 往上找「package.json 里声明了 balance-dsh」的那一层，最多 6 级。
  // 认不出来返回 ""（开发目录），调用方按「本地装法」处理，就地覆盖就是最终状态。
  let dir = dirname(pluginDir);
  for (let i = 0; i < 6 && dir !== ""; i += 1) {
    if (await declares(dir)) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return "";
}

/** profile 里 balance-dsh 的依赖声明。只有**registry 版本号**才需要走包管理器：
 *  `file:` / `link:` / `git` 这类指向本地目录的装法，就地覆盖文件就是最终状态，不会被回退。 */
async function profileSpecOf(profileDir) {
  if (profileDir === "") return "";
  try {
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const raw = JSON.parse(await readFile(join(profileDir, "package.json"), "utf8"));
    const spec = raw?.dependencies?.["balance-dsh"];
    if (typeof spec !== "string") return "";
    const trimmed = spec.trim();
    if (trimmed === "") return "";
    // file:/link:/portal:/workspace:/git+https: 这些都不指向 registry 版本号。
    // ⚠️ git 要写成 `git(?:\+[a-z]+)?`：实参是 `git+https://…`，光写 `git\+` 后面
    // 跟的是 `https:` 而不是冒号，会漏过去被当成 registry 号（探针 2026-10-31 抓到）。
    if (/^(file|link|portal|workspace|git(?:\+[a-z]+)?|https?):/i.test(trimmed)) return "";
    if (trimmed.startsWith(".") || trimmed.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(trimmed)) return "";
    return trimmed;
  } catch {
    return "";
  }
}

/** 用 DSH 自带的 pnpm 真正装一遍：它会把 profile 的 package.json + pnpm-lock.yaml + node_modules
 *  一起改成新版本，重启不会再退回旧号。失败时把两个文件按原样恢复（对齐 DSH 插件管理器自己的做法）。 */
async function installViaPackageManager(profileDir, version) {
  const result = { ok: false, error: "", output: "" };
  if (profileDir === "" || version === "") {
    result.error = "没有 profile 目录";
    return result;
  }
  const path = await import("node:path");
  const fs = await import("node:fs/promises");
  const roots = [];
  const res = typeof process !== "undefined" && typeof process.resourcesPath === "string" ? process.resourcesPath : "";
  if (res !== "") {
    roots.push(path.join(res, "runtime", "primary-runtime", "dependencies"));
    roots.push(path.join(res, "app", "runtime", "primary-runtime", "dependencies"));
  }
  const exe = typeof process !== "undefined" && typeof process.execPath === "string" ? process.execPath : "";
  if (exe !== "") {
    const base = path.dirname(exe);
    roots.push(path.join(base, "runtime", "primary-runtime", "dependencies"));
    roots.push(path.join(base, "resources", "runtime", "primary-runtime", "dependencies"));
    roots.push(path.join(base, "..", "resources", "runtime", "primary-runtime", "dependencies"));
  }
  let nodeExe = "";
  let pnpmMjs = "";
  for (const root of roots) {
    const nodeTry = process.platform === "win32"
      ? path.join(root, "node", "bin", "node.exe")
      : path.join(root, "node", "bin", "node");
    const pnpmTry = path.join(root, "pnpm", "bin", "pnpm.mjs");
    try {
      await fs.access(nodeTry);
      await fs.access(pnpmTry);
      nodeExe = nodeTry;
      pnpmMjs = pnpmTry;
      break;
    } catch {
      // 继续试下一个候选根
    }
  }
  if (nodeExe === "" || pnpmMjs === "") {
    result.error = "找不到 DSH 自带的 pnpm";
    return result;
  }

  // 备份两个会被 pnpm 改写的文件：失败要原样恢复，绝不能让 profile 停在半改状态
  const saved = [];
  for (const name of ["package.json", "pnpm-lock.yaml"]) {
    const file = path.join(profileDir, name);
    try {
      saved.push({ file, text: await fs.readFile(file, "utf8") });
    } catch {
      saved.push({ file, text: null });
    }
  }
  const restore = async () => {
    for (const item of saved) {
      try {
        if (item.text === null) await fs.rm(item.file, { force: true });
        else await fs.writeFile(item.file, item.text, "utf8");
      } catch {
        // 恢复失败也只能作罢，至少已经报错给用户
      }
    }
  };

  const { spawn } = await import("node:child_process");
  const args = [
    pnpmMjs,
    "add",
    "balance-dsh@" + version,
    "--config.minimum-release-age=0",
    "--config.confirmModulesPurge=false",
    "--reporter=append-only",
    "--registry",
    "https://registry.npmjs.org/",
  ];
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.ELECTRON_NO_ATTACH_CONSOLE;
  const child = spawn(nodeExe, args, { cwd: profileDir, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout?.on("data", (chunk) => {
    out += String(chunk);
    if (out.length > 20000) out = out.slice(-20000);
  });
  child.stderr?.on("data", (chunk) => {
    out += String(chunk);
    if (out.length > 20000) out = out.slice(-20000);
  });
  const done = await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // 进程可能已经退出
      }
      resolve({ code: -1, timedOut: true });
    }, 240000);
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ code: -1, error: error instanceof Error ? error.message : String(error) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: typeof code === "number" ? code : -1, timedOut: false });
    });
  });
  result.output = out.trim().split(/\r?\n/).slice(-6).join("\n");
  if (done.code === 0) {
    result.ok = true;
    return result;
  }
  await restore();
  result.error = done.timedOut
    ? "pnpm 超过 4 分钟没有结束（已中止，profile 已恢复原状）"
    : (done.error || ("pnpm 退出码 " + String(done.code)));
  return result;
}

/** 就地更新本插件：下载 npm 上的最新 tarball → 解包 → 逐文件覆盖自己的安装目录。
 *
 *  几个刻意的取舍：
 *  - 只覆盖 tarball 里有的文件，不删任何东西。上游删掉的文件会残留，但残留无害，
 *    比误删用户目录里的东西安全得多。
 *  - 覆盖前把旧文件备份到 <dshHome>/balance-update-backup/<from>-<时间戳>/，可手工回滚。
 *  - 逐个文件写、单个失败只记进 failed 不中断 —— 最典型的是 Windows 上 package.json
 *    被 DSH 占着（之前同步时就踩过），但 lib/*.js 能写进去，功能不受影响。
 *  - 覆盖后 lib/index.js 的改动**必须重启 DSH** 才生效：Node 不会热替换已加载的模块。
 *    返回值里带 restart:true，让界面明确提示。
 */
async function installLatestVersion(ctx) {
  const found = await fetchLatestVersion();
  if (found.error) return { ok: false, error: found.error };
  const latest = found.latest;
  // 比的是「磁盘上装的版本」而不是编译时常量：否则插件升级后、进程还没重启时，
  // 明明已经是最新也会被判成有更新可装。
  const currentVer = installedVersion();
  if (compareVersion(latest, currentVer) <= 0) {
    return { ok: true, installed: false, from: currentVer, to: latest, note: "已是最新版本" };
  }

  const root = await installedPluginDir();
  if (root === "") return { ok: false, error: "定位不到插件安装目录" };

  // ★ 先看这一份装法是不是「按 registry 版本装进 profile 的」。
  // 是的话，光覆盖 node_modules 里的文件没用 —— profile 的 package.json / pnpm-lock.yaml
  // 还锁着旧版本，DSH 重启时按声明版本重新落地，版本就退回旧号（用户 2026-10-31 报的现象）。
  // 所以这种情况先让 DSH 自带的 pnpm 真正装一遍，声明与文件一起变，重启才不丢。
  const profileDir = await profileDirOf(root);
  const registrySpec = await profileSpecOf(profileDir);
  const manualCommand = "dsh plugin install balance-dsh@" + latest;
  let pnpmFailure = "";
  let pnpmOutput = "";
  if (registrySpec !== "") {
    const viaPnpm = await installViaPackageManager(profileDir, latest);
    if (viaPnpm.ok) {
      updateCache = { at: 0, value: null };
      return {
        ok: true,
        installed: true,
        from: currentVer,
        to: latest,
        via: "pnpm",
        persisted: true,
        files: 0,
        failed: [],
        restart: true,
      };
    }
    // pnpm 跑不起来（没有自带 runtime / 断网 / 被策略拦）：继续走就地覆盖，
    // 但必须如实告诉用户「这次不持久」，并给出能真正生效的命令。
    pnpmFailure = viaPnpm.error;
    pnpmOutput = viaPnpm.output;
  }

  let gz;
  try {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(20000)
        : undefined;
    const res = await fetch(updateTarballUrl(latest), { signal });
    if (!res || !res.ok) throw new Error("HTTP " + (res ? res.status : "?"));
    gz = Buffer.from(await res.arrayBuffer());
  } catch (error) {
    return { ok: false, error: "下载 " + latest + " 失败：" + (error instanceof Error ? error.message : String(error)) };
  }

  let files;
  try {
    files = await extractPackageFiles(gz);
  } catch (error) {
    return { ok: false, error: "解包失败：" + (error instanceof Error ? error.message : String(error)) };
  }
  if (files.length === 0) return { ok: false, error: "下载到的包里没有文件" };

  const { mkdir, writeFile, readFile, rename, unlink, readdir } = await import("node:fs/promises");
  const { dirname, join, resolve, sep, relative } = await import("node:path");

  // 备份目录：拿不到 dshHome 就跳过备份（仍继续更新，失败项会体现在 failed 里）
  const home = dshHomeDir(ctx);
  const backupRoot =
    home === "" ? "" : join(home, "balance-update-backup", installedVersion() + "-" + Date.now());

  const written = [];
  const failed = [];
  const rootAbs = resolve(root);
  const rootPrefix = rootAbs.endsWith(sep) ? rootAbs : rootAbs + sep;

  for (const file of files) {
    const dst = resolve(rootAbs, file.rel);
    // 防路径穿越：解析后必须仍在包目录里
    if (!dst.startsWith(rootPrefix)) {
      failed.push(file.rel + "（路径越界，已跳过）");
      continue;
    }
    try {
      if (backupRoot !== "") {
        try {
          const old = await readFile(dst);
          const bak = join(backupRoot, file.rel);
          await mkdir(dirname(bak), { recursive: true });
          await writeFile(bak, old);
        } catch {
          // 旧文件不存在（新版本新增的文件）或不可读：没有可备份的，继续
        }
      }
      await mkdir(dirname(dst), { recursive: true });
      // 先写同目录临时文件再 rename：原子替换 + 断开硬链接（profile 里有些文件是
      // pnpm 硬链接，直接 writeFile 会写进同一个 inode，可能污染 store / 其它 profile）。
      const staging = dst + ".new-" + Date.now() + "-" + written.length;
      try {
        await writeFile(staging, file.data);
        await rename(staging, dst);
      } catch (error) {
        try {
          await unlink(staging);
        } catch {
          // 临时文件没建起来或已清理，忽略
        }
        throw error;
      }
      written.push(file.rel);
    } catch (error) {
      failed.push(file.rel + "：" + (error instanceof Error ? error.message : String(error)));
    }
  }

  if (written.length === 0) {
    return { ok: false, error: "没有文件写入成功：" + failed.join("；") };
  }

  // ── 清理旧版本残留的 lib/*.js ───────────────────────────────
  // 2026-11-27 用户：「如果插件更新删除旧文件时 需要设置给在插件市场或
  // 插件设置页更新的用户添加自动删除旧文件的功能」。
  // 之前这条路径只覆盖、不删东西，上游删掉的模块（如 lib/dock-overlay.js）
  // 会一直留在安装目录里。它虽然不被加载，但会让「目录里到底是哪个版本」
  // 变得分不清，且命令行审计、源码对照、回滚都会被带偏。
  //
  // 范围刻意压到最小：
  //  - 只看 lib/（运行时目录）；scripts/ 残留无害，不碰。
  //  - 只删 *.js / *.mjs / *.cjs；别的类型一律不动，万一用户往里面放了东西也不会误伤。
  //  - 只删「新包里没有」的；同名文件已经被上面那一轮覆盖写入。
  //  - 删之前先抄进本次的 backupRoot，与覆盖备份同一份目录，可手工回滚。
  //  - 单个失败只记账不中断：清理是保洁，不能把「已更新成功」变成「更新失败」。
  // ⚠️ 只有整包都写成功才清理。部分失败时包处于「半新半旧」，
  // 这时候再删任何文件都会让回滚更难（旧文件是唯一的可用副本）。
  // removed / removeFailed 必须在 if 外声明 —— 下面的 return 要用它们。
  const keepRel = new Set(files.map((f) => String(f.rel).replace(/\\/g, "/")));
  const removed = [];
  const removeFailed = [];
  if (failed.length === 0) {
    const libDir = join(rootAbs, "lib");
    const collectLibFiles = async (dir, out) => {
      let list;
      try {
        list = await readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const ent of list) {
        const full = join(dir, ent.name);
        if (ent.isDirectory()) {
          await collectLibFiles(full, out);
        } else if (ent.isFile() && /\.(js|mjs|cjs)$/.test(ent.name)) {
          out.push(full);
        }
      }
    };
    const staleFiles = [];
    await collectLibFiles(libDir, staleFiles);
    for (const full of staleFiles) {
      const rel = relative(rootAbs, full).replace(/\\/g, "/");
      if (rel.startsWith("../") || keepRel.has(rel)) continue;
      try {
        if (backupRoot !== "") {
          try {
            const old = await readFile(full);
            const bak = join(backupRoot, rel);
            await mkdir(dirname(bak), { recursive: true });
            await writeFile(bak, old);
          } catch {
            // 旧文件不可读：没有可备份的，直接删
          }
        }
        await unlink(full);
        removed.push(rel);
      } catch (error) {
        removeFailed.push(rel + "：" + (error instanceof Error ? error.message : String(error)));
      }
    }
  }

  // 备份目录修剪：**只在这次更新一个字都没失败时**做。更新失败时旧备份是救命的东西，
  // 哪怕只失败一个文件也不动（fail-safe 优先于整洁）。
  // 整段再包一层 try：修剪是保洁，任何意外都不许把「已经更新成功」变成「更新失败」。
  let pruned = 0;
  if (failed.length === 0 && home !== "") {
    try {
      const pruneResult = await pruneUpdateBackups(home);
      pruned = pruneResult.removed;
    } catch {
      pruned = 0;
    }
  }

  // 缓存里的 latest 可能已经过时，更新完作废，下次检查重新问 registry
  updateCache = { at: 0, value: null };

  return {
    ok: true,
    installed: true,
    from: currentVer,
    to: latest,
    via: "files",
    // registry 装法只覆盖文件 = 重启会被 profile 里锁的旧版本覆盖回去，必须如实标出来
    persisted: registrySpec === "",
    warning: registrySpec === ""
      ? ""
      : "文件已覆盖到 " + latest + "，但本机是按 npm 版本装进 profile 的，profile 里锁定的还是旧版本；"
        + "重启后可能退回旧号（" + (pnpmFailure || "自带 pnpm 不可用") + "）。"
        + "请执行 " + manualCommand + " 后再重启，或用 设置 → 插件 里的更新。",
    command: manualCommand,
    pnpmError: pnpmFailure,
    pnpmOutput,
    files: written.length,
    failed,
    removed,
    removeFailed,
    backup: backupRoot,
    pruned,
    restart: true,
  };
}

/** 查 npm 上 balance-dsh 的最新版本。成功返回 { latest }，失败返回 { error }（失败不缓存，下次可重试）。 */
async function fetchLatestVersion(force) {
  const now = Date.now();
  if (!force && updateCache.value && now - updateCache.at < UPDATE_CACHE_MS) return updateCache.value;
  if (typeof fetch !== "function") return { error: "当前运行环境没有 fetch" };
  try {
    let signal;
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      signal = AbortSignal.timeout(8000);
    }
    const res = await fetch(UPDATE_REGISTRY_URL, { headers: { accept: "application/json" }, signal });
    if (!res || !res.ok) throw new Error("registry 返回 HTTP " + (res ? res.status : "?"));
    const data = await res.json();
    const latest = data && typeof data.version === "string" ? data.version.trim() : "";
    if (latest === "") throw new Error("registry 返回里没有 version 字段");
    updateCache = { at: now, value: { latest } };
    return updateCache.value;
  } catch (error) {
    // 超时 / 断网 / 被墙都走这里，只影响这个按钮，不影响余额与设置
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * 读取官方账号余额并归一化成与 normalizeBalance 相同的形状。
 * 服务不存在、未登录、接口报错一律返回 null，由调用方回退 API Key，绝不因此抛错。
 */
//
// ⚠️ 服务端单飞（2026-10-31 全量审查）：官方余额接口实测 419ms，
// 而 /balance-api 的每一个分支（?session= / ?today=1 / ?stats=1）都会顺手叫一次。
// 多窗口 / 多 slot / 启动时短信几个请求并发就会重复查同一份余额。
// 这里只合并**同时进行中**的请求（single-flight），**不做 TTL 缓存** ——
// 余额不能因为服务端缓存而变旧（用户右键刷新就是要看最新值），
// 只把「同一瞬间的重复开销」去掉，单个请求的新鲜度与原来完全一致。
let accountBalanceInFlight = null;

async function fetchAccountBalance(ctx) {
  const account = typeof ctx.get === "function" ? ctx.get("deepseekAccount") : void 0;
  if (account === void 0 || account === null || typeof account.getBalance !== "function") return null;
  if (accountBalanceInFlight !== null) return accountBalanceInFlight;
  accountBalanceInFlight = (async () => {
    let result;
    try {
      result = await account.getBalance({
        version: PLUGIN_VERSION,
        locale: "zh-CN",
        // 平台要求“东为正”的整秒偏移；JS 的 getTimezoneOffset() 是西为正，故取反。
        timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      });
    } catch {
      return null;
    }
    if (result === null || result === void 0 || result.status !== "ready") return null;
    return normalizeAccountBalance(result);
  })();
  try {
    return await accountBalanceInFlight;
  } finally {
    accountBalanceInFlight = null;
  }
}

/** 官方钱包结构 → 统一余额形状。value 是充值钱包，bonusWallets 是赠送钱包（官方不计入充值余额）。 */
function normalizeAccountBalance(result) {
  // ⚠️ 必须把同币种的**所有**钱包求和，不能只取第一个（原来用 find 取首笔）。
  // 充值可能拆成多个钱包（分批到账、或充值款与其它款分开管），只取首笔会让总额
  // 跟着数组返回顺序变化 —— 用户 2026-10-31 报「刚充值，手动刷新几次数字反复跳动」
  // 就是这种表现。求和对顺序天然免疫，也才等于「账户余额」的语义。
  const sumByCurrency = (list, currency) => {
    const arr = Array.isArray(list) ? list : [];
    let sum = 0;
    let found = false;
    for (const w of arr) {
      if (!w || typeof w.balance !== "string") continue;
      // 币种比较不区分大小写：官方目前一律大写，但 "cny" 这种写法不该让整笔钱消失。
      if (String(w.currency).toUpperCase() !== String(currency).toUpperCase()) continue;
      const n = Number(w.balance);
      if (!Number.isFinite(n)) continue;
      sum += n;
      found = true;
    }
    return found ? sum : null;
  };
  // ⚠️⚠️ 选币种**绝不能按「数组首项」**（2026-11-13 issue #2）。
  // 官方 getBalance() 返回的是**多币种钱包列表**，账号的 value 首项可能是一个余额为 0 的 USD 钱包
  // （bonusWallets 里通常还有一个同样为 0 的 USD，进一步坐实首项是空钱包）：
  //   value:        [{ currency: "USD", balance: "0E-16" }, { currency: "CNY", balance: "16.1873..." }]
  //   bonusWallets: [{ currency: "USD", balance: "0" }]
  // 按首项取到 USD → sumByCurrency(value, "USD") = 0 → topped_up = 0、granted = 0
  // → is_available = false → 客户端进 depleted 分支，整个余额行只剩一颗「去充值」，
  // 用户以为没钱，实际 CNY 有 16.18。同一份数据、只是数组顺序不同就换一个结果，纯属选错了。
  // 优先级：**有余额的 CNY → 有余额的任意币种 → 任意 CNY（哪怕 0）→ 第一个有效钱包 → CNY**。
  // CNY 排在最前是因为插件的计价与符号都是人民币口径；只有在完全没有 CNY 钱包时
  // （纯 USD 账号）才退到别的币种，那样至少能把金额显示出来。
  const walletsOf = (list) => {
    const arr = Array.isArray(list) ? list : [];
    const out = [];
    for (const w of arr) {
      if (!w || typeof w.currency !== "string" || w.currency === "") continue;
      const n = Number(w.balance);
      out.push({ currency: w.currency, funded: Number.isFinite(n) && n > 0 });
    }
    return out;
  };
  const allWallets = [...walletsOf(result.value), ...walletsOf(result.bonusWallets)];
  const isCnyWallet = (w) => w.currency.toUpperCase() === "CNY";
  const pickedWallet =
    allWallets.find((w) => w.funded && isCnyWallet(w)) ??
    allWallets.find((w) => w.funded) ??
    allWallets.find(isCnyWallet) ??
    allWallets[0] ??
    null;
  const currency = pickedWallet ? pickedWallet.currency : "CNY";
  const toppedSum = sumByCurrency(result.value, currency);
  const grantedSum = sumByCurrency(result.bonusWallets, currency);
  // 官方金额字符串遵循 big.js 文法（允许 0E-16 这类写法），Number() 能正确解析。
  const toppedUp = toppedSum !== null ? toppedSum : 0;
  const grantedAmount = grantedSum !== null ? grantedSum : 0;
  return {
    // 有赠送余额也算可用（充值款花完了、赠送还在，仍然能继续用）。
    is_available: toppedUp + grantedAmount > 0,
    currency,
    // ⚠️ 主数字 = **充值余额**，必须和官网「充值余额」那个数字一模一样。
    // 2026-10-31 用户贴官网截图「充值余额 ¥7.80」，插件显示 ¥8.10 —— 差的正是
    // 赠送钱包的 ¥0.30。官方页面上「充值余额」只统计 value，bonusWallets 是**另一栏**，
    // 把两者相加就永远对不上官网。赠送余额单独放在 granted_balance 里，不并入主数字。
    // （注意：value 内部仍然要**求和所有同币种钱包**，那是修「反复跳动」的另一件事，别退回 find。）
    total_balance: toppedUp.toFixed(2),
    granted_balance: grantedAmount.toFixed(2),
    topped_up_balance: toppedUp.toFixed(2),
    // 官方返回的**原始字符串**，只用于核对「插件显示的数 vs 官网显示的数」到底差在哪
    // （2026-10-31：官网「充值余额 ¥7.36」、插件 ¥7.37，差 0.01，光看两位小数分不出是
    //  舍入口径不同还是两次读取的时刻不同）。不进 UI，只在 /balance-api 里带出来。
    raw: {
      value: (Array.isArray(result.value) ? result.value : []).map((w) => (w ? { currency: w.currency, balance: w.balance } : null)),
      bonusWallets: (Array.isArray(result.bonusWallets) ? result.bonusWallets : []).map((w) => (w ? { currency: w.currency, balance: w.balance } : null)),
    },
    source: "account",
  };
}

/** 取余额：官方账号优先，回退 DeepSeek API Key。返回 { balance, error }，二者必有其一。 */
/** 上一次看到的充值余额（CNY，分位精度）。只用于检测「余额掉了」。 */
let lastBalanceForToday = null;
/** 上次因为余额变化而记录的序号时刻，用来防抖。 */
let lastBalanceTriggerAt = 0;
/** 余额变化序号。**只做计数** —— 真正的「作废今日缓存」在 apply 里消费它，
 *  因为 `todayState` 是 apply 的局部变量，顶层拿不到。 */
let balanceChangeSeq = 0;
const BALANCE_TRIGGER_MIN_MS = 3000;

/** 余额变了 → 今日计数大概率还没跟上。这里只记序号，由 apply 内的
 *  `consumeBalanceChange()` 取走并作废缓存。
 *
 *  为什么需要这条：`?today=1` 有 45 秒内存缓存，而余额每次请求都实时查。
 *  官方余额是**按批结算**的（实测能连续 90 秒不动、然后跳一下），于是「余额已跳、
 *  今日还是旧值」的窗口最长能挂 45 秒 —— 这期间用户看到「今日 + 余额」的和值偏小，
 *  就是 2026-11-26 反馈的「越算越小」。余额是权威信号，它一动就重算，窗口基本归零。
 *
 *  3 秒最小间隔防抖：余额可能连续几拍都在变，不能每次都触发全量重扫。
 *  只比充值余额（`total_balance` 的 CNY 部分），赠送钱包不参与日常消耗判断。 */
function noteBalanceForToday(balanceValue) {
  const v = Number(balanceValue);
  if (!Number.isFinite(v)) return;
  const prev = lastBalanceForToday;
  lastBalanceForToday = v;
  if (prev === null) return; // 第一次只是建立基线
  if (Math.abs(prev - v) < 1e-9) return; // 没变
  const now = Date.now();
  if (now - lastBalanceTriggerAt < BALANCE_TRIGGER_MIN_MS) return; // 防抖
  lastBalanceTriggerAt = now;
  balanceChangeSeq += 1;
}

/**
 * 官方账号卡片用的外链（用量页 / 充值页），由 DSH Host 按平台配置派生。
 * 拿不到（老版本 DSH、未挂账号服务、读凭据出错）一律返回 null，由客户端回退内置常量。
 * 只在非 lite 的余额请求里调用：lite 每 15 秒一次，不值得为外链多读一次凭据。
 */
async function resolveAccountLinks(ctx) {
  try {
    const account = typeof ctx?.get === "function" ? ctx.get("deepseekAccount") : null;
    if (account == null || typeof account.getState !== "function") return null;
    const state = await account.getState();
    const usageUrl = typeof state?.links?.usageUrl === "string" ? state.links.usageUrl.trim() : "";
    const topUpUrl = typeof state?.links?.topUpUrl === "string" ? state.links.topUpUrl.trim() : "";
    if (!/^https?:\/\//i.test(usageUrl) || !/^https?:\/\//i.test(topUpUrl)) return null;
    return { usageUrl, topUpUrl };
  } catch {
    return null;
  }
}

async function resolveBalance(ctx, config, signal) {  const fromAccount = await fetchAccountBalance(ctx);
  if (fromAccount !== null) {
    noteBalanceForToday(fromAccount?.total_balance);
    return { balance: fromAccount, error: null };
  }
  const apiKey = await resolveApiKey(ctx, config);
  if (apiKey === "") {
    return { balance: null, error: "未登录 DeepSeek 账号，也未设置 DEEPSEEK_API_KEY" };
  }
  try {
    const data = await fetchBalance(apiKey, signal);
    const normalized = { ...normalizeBalance(data), source: "apikey" };
    noteBalanceForToday(normalized?.total_balance);
    return { balance: normalized, error: null };
  } catch (error) {
    return { balance: null, error: error instanceof Error ? error.message : String(error) };
  }
}

/** 构建模型切换点列表（按时间升序）。request/header、request/context 都在模型或请求设置变化时写入，
 *  故可用它们把会话切成若干"模型段"，每条 assistant/message 归属到"它之前最近一个切换点"的模型。
 *  这样换不同价模型时（如 flash→pro）金额能按各段模型分别计价，而不是整会话用最后一个模型。 */
function collectModelSwitches(events) {
  const switches = [];
  for (const event of events ?? []) {
    if (event.type === "request/header") {
      const m = event.data?.header?.config?.model;
      if (typeof m === "string" && m !== "") switches.push({ time: event.time ?? 0, model: m });
    } else if (event.type === "request/context") {
      const m = event.data?.model;
      if (typeof m === "string" && m !== "") switches.push({ time: event.time ?? 0, model: m });
    }
  }
  switches.sort((a, b) => a.time - b.time);
  return switches;
}

/** 建立 `turn/step` → **请求发起时刻** 的映射（取自 step/start 事件）。
 *  峰谷判定、模型归属、价格时代都应该看"发起时刻"，而不是 assistant/message 的完成时刻：
 *  请求跨越时段边界时（如 11:59 发起、12:01 完成），按发起时刻归属才符合"按请求到达时刻计费"。
 *  实测平均请求耗时 5.6 秒、最长 127 秒，撞上边界的概率极低，但这样更严谨。
 *  拿不到 step/start（旧数据、部分子代理会话）时由调用方回退到完成时刻。 */
function stepStartTimes(events) {
  const starts = new Map();
  for (const event of events ?? []) {
    if (event.type !== "step/start") continue;
    const turn = event.data?.turn;
    const step = event.data?.step;
    if (turn === void 0 || step === void 0) continue;
    const time = Number(event.time);
    if (!Number.isFinite(time)) continue;
    starts.set(`${turn}/${step}`, time);
  }
  return starts;
}

/** 手动配置的搜索 provider id（`ctx.web.config.searchProvider`）。
 *  null = 没配置 → 按模型路由判断（DSH 默认行为）。
 *  它优先于模型路由：官方解析规则第一条就是
 *  「A configured id that is registered and available() → that provider.」。
 *  只缓存 id 字符串，读失败就当没配置。 */
let webSearchProviderOverride = null;

/** 从 ctx.web 读一次搜索 provider 配置。设置可以在运行时改，所以每个请求都刷。 */
function refreshWebSearchProvider(ctx) {
  try {
    const web = ctx == null ? null : ctx.get("web");
    const v = web?.config?.searchProvider;
    // config 上的值可能是字符串，也可能是 volatile 包装 / reactive proxy 对象，
    // 所以按「字符串 → 内部字段」的顺序挖；挖不到就当没配置。
    webSearchProviderOverride = (function pick(x) {
      if (typeof x === "string") return x.trim() === "" ? null : x.trim();
      if (x == null || typeof x !== "object") return null;
      for (const k of ["value", "id", "current", "name"]) {
        try {
          const inner = x[k];
          if (typeof inner === "string" && inner.trim() !== "") return inner.trim();
        } catch { }
      }
      return null;
    })(v);
  } catch {
    webSearchProviderOverride = null;
  }
}

/** 这次搜索是否走独立 Search API（= 按 ¥5/千次 计费）。
 *  优先级：手动配置的 provider > 模型路由。 */
function isSearchApiRoute(model) {
  if (webSearchProviderOverride === "deepseek-search-api") return true;
  if (webSearchProviderOverride !== null) return false; // 配了别的（如 deepseek-official）
  return !isDeepSeekRoute(model);
}

/** 取 time 时刻的模型；早于第一个模型切换点时退回**会话里出现过的第一个模型**。
 *  `modelAtTime` 在这时会返回空串，而 `isDeepSeekRoute("")` 按 DeepSeek 处理 ——
 *  对非 DeepSeek 的会话就是「首批搜索一律漏收」。（情景测试抓到的真实缺陷。） */
function modelRouteAt(switches, time) {
  const m = modelAtTime(switches, time);
  if (m !== "") return m;
  return switches.length > 0 ? switches[0].model : "";
}

/** 这次请求是否走 DeepSeek 模型路由。
 *  用途只有一个：判断 `web_search` 该不该按次收费。
 *  `dsh-web-deepseek-api/README` 的规则：
 *    「an unconfigured search runs its Search API, **except for a model request on a
 *      DeepSeek model route, which runs legacy Messages search**」——
 *  也就是「自动」是按**模型路由**选的：DeepSeek 路由走服务端搜索（算 token、不计次），
 *  其他 provider 走独立 Search API（¥5/千次）。
 *  会话里 request/header 只记 `config.model`、没有 provider 字段，所以按模型名前缀判断；
 *  取不到模型时按 DeepSeek 处理（宁可漏收也不虚高 —— 用户 2026-11-26 反馈「今日+余额」
 *  被多算干扰过，方向要可预期）。 */
function isDeepSeekRoute(model) {
  const m = String(model ?? "").trim().toLowerCase();
  if (m === "") return true;
  return m.includes("deepseek");
}

/** 找到 time 之前最近一次模型切换点的模型；无切换点（或早于第一个）返回 ""（调用方回退到后备模型）。 */
function modelAtTime(switches, time) {
  let model = "";
  for (const sp of switches) {
    if (sp.time <= time) model = sp.model;
    else break;
  }
  return model;
}

/** 网页工具的会话事件结构（不是计费依据，计费见下面 webToolUsage 的头注释）：
 *  会话事件里 tool/call 带 { callId, name, arguments }（name = web_search / web_fetch），
 *  tool/result 带 { toolCallId, message: { isError, content } }。按 callId 配对 + 过滤
 *  isError 就能统计出「成功调用了几次」。
 *
 *  历史沿革（别再按它计费）：2026-10-17 官方上线独立 Search/Fetch API，
 *  当时按 ¥5/千次 收；2026-11-01 起插件开始统计；2026-11-18 12:00 官方取消
 *  「模型调用时触发的服务端搜索与网页抓取」的工具费，改为只算 token。
 *  保留这一个时间点是因为历史日期仍要用当时的规则重算。 */
const WEB_TOOL_BILLING_START = Date.parse("2026-11-01T00:00:00+08:00");
const WEB_TOOL_PRICE_PER_CALL = 5 / 1000;

/** 网页**抓取**的单价。
 *  ⚠️ 0 不是笔误。DSH 的 `web_fetch` 由 `dsh-web-fetch-http` 提供：
 *  「anonymous HTTP(S) fetch backend … without sending credentials」—— 是插件宿主
 *  自己发匿名 HTTP 请求，**根本不经过 DeepSeek API**，因此从来就不产生任何费用
 *  （2026-11-26 核实 DSH 包 README 后确认）。
 *  官方定价页也写明「自北京时间 2026 年 11 月 18 日 12:00 起，调用模型时触发的
 *  服务端搜索、**网页抓取**，其工具调用本身不再计费」。
 *  只有挂 `dsh-web-deepseek-api`（独立 Fetch API）的部署才按 ¥5/千次 —— 当前部署没有挂。
 *  历史上这里按 ¥5/千次 收了，属于多算；已结算的日不回改，重算时按 0。 */
const WEB_FETCH_PRICE_PER_CALL = 0;

/** 统计网页工具调用：次数、可计费次数与金额。
 *  只认 tool/call 与 tool/result 配对成功、且 isError !== true 的调用（官方口径：失败不计费）。
 *
 *  ── 计费口径（2026-11-26 核实官方定价页 + DSH 各 provider README）──
 *
 *  官方 2026-11-18 12:00 起：
 *    「模型通过服务端工具执行的搜索不计费（文字搜索、图片搜索与网页抓取），
 *      只有模型 Token 用量计费。」
 *    「客户端直接调用 Search 与 Fetch API 的搜索按次计费（¥5 / 千次成功请求）。」
 *
 *  DSH 里对应两个 provider：
 *    · web_search → dsh-web-search-deepseek（Messages 搜索）
 *        「one search costs a full model turn in latency and tokens」→ 算 token，不计次。
 *        dsh-web-deepseek-api/README 也说明默认部署「an unconfigured search runs its
 *        Search API, except for a model request on a DeepSeek model route, which runs
 *        legacy Messages search」；本机模型走 DeepSeek 路由 ⇒ 一律 Messages 搜索。
 *    · web_fetch → dsh-web-fetch-http（本地匿名 HTTP）
 *        「anonymous HTTP(S) fetch backend … without sending credentials」→ 零成本。
 *
 *  所以两者都不按次收费：WEB_FETCH_PRICE_PER_CALL = 0，搜索也不累加 billable。
 *  llmSearchCount 仅作诊断保留，不再参与抵扣。
 *
 *  ⚠️ 那次辅助 Messages 请求是 log-only 事件（只带 endpoint / apiVersion / body，不含 usage），
 *  插件拿不到它吃掉的 token —— 那部分成本估不出来，只能保证不重复收次费。 */
function webToolUsage(events) {
  // 搜索是否计次取决于「那次请求用的是哪个模型路由」，所以先把切换点算好
  const switches = collectModelSwitches(events);
  // 直接证据：每出现一条 `web/deepseek-search-llm-request`，就说明有一次搜索走了
  // 服务端的 Messages 搜索（官方升级指南原话）。它比模型名更硬，所以先当「免费额度」用掉；
  // 额度用完之后才退回模型路由判断。
  let llmSearchCount = 0;
  for (const event of events ?? []) {
    if (event.type !== "web/deepseek-search-llm-request") continue;
    const time = Number(event.time ?? 0);
    if (!Number.isFinite(time) || time < WEB_TOOL_BILLING_START) continue;
    llmSearchCount += 1;
  }
  let llmBudget = llmSearchCount;
  const calls = new Map(); // callId -> { name, time }
  for (const event of events ?? []) {
    if (event.type !== "tool/call") continue;
    const name = event.data?.name;
    if (name !== "web_search" && name !== "web_fetch") continue;
    const time = Number(event.time ?? 0);
    if (!Number.isFinite(time)) continue;
    const id = event.data?.callId;
    if (id === void 0 || id === null) continue;
    calls.set(String(id), { name, time });
  }
  let webSearchCalls = 0;
  let webFetchCalls = 0;
  let webSearchBillable = 0;
  let webFetchBillable = 0;
  let webSearchCost = 0;
  let webFetchCost = 0;
  const done = new Set();
  for (const event of events ?? []) {
    if (event.type !== "tool/result") continue;
    const id = event.data?.toolCallId ?? event.data?.message?.toolCallId;
    const key = id === void 0 || id === null ? "" : String(id);
    const call = calls.get(key);
    if (call === void 0 || done.has(key)) continue;
    done.add(key);
    if (event.data?.message?.isError === true) continue; // 失败不计费
    if (call.name === "web_search") webSearchCalls += 1;
    else webFetchCalls += 1;
    if (call.time >= WEB_TOOL_BILLING_START) {
      if (call.name === "web_search") {
        // 判断链条，从硬到软：
        //   1. 还有 llm-request 额度 → 确定走服务端搜索 → 不计次
        //   2. 额度用完但模型是 DeepSeek 路由 → DSH 默认走服务端搜索 → 不计次（兜底）
        //   3. 额度用完且模型非 DeepSeek → 确定走独立 Search API → 按 ¥5/千次
        if (llmBudget > 0) {
          llmBudget -= 1;
        } else if (isSearchApiRoute(modelRouteAt(switches, call.time))) {
          webSearchBillable += 1;
        }
      } else {
        webFetchBillable += 1;
        webFetchCost += WEB_FETCH_PRICE_PER_CALL;
      }
    }
  }

  // 统一按次数重算，避免逐次累加的浮点漂移
  webSearchCost = webSearchBillable * WEB_TOOL_PRICE_PER_CALL;
  return {
    webSearchCalls,
    webFetchCalls,
    webSearchBillable,
    webFetchBillable,
    webSearchCost,
    webFetchCost,
    webToolCost: webSearchCost + webFetchCost,
    llmSearchCount,
  };
}

/** 图片 token 换算 —— **原样移植 DeepSeek 官方文档站「图片 Token 计算器」的实现**
 *  （文档站 chunk 6620 里的 class h，配置取 h.v41()）。
 *
 *  官方文字只给了三条口头规则（总像素 < 544² 等比放大、更大的缩到总像素约 1300²、每张上限 1024），
 *  真正的换算在这段前端代码里，而且它对宽高方向的用法并不直观 —— 所以**逐字符保真搬过来，
 *  不要「读懂后重写」**：第一版做了语义化重命名，把 safeResize 的实参顺序搞反，
 *  结果横图与竖图直接互换（3840×2160 给出 986，官方是 968；1080×1920 恰好反之）。
 *
 *  算法要点（v41 配置）：patchSize=14、downsampleRatio=3、maxNToken=1024、minPixels=544²。
 *  像素先按 patchSize 向上取整对齐，再按 downsampleRatio 折成视觉网格，
 *  token = 网格B × (网格A + 1) + 2；超预算时用解析解求比例并迭代收敛（最多 10 轮）。
 *
 *  校验方式：把 chunk 原文求值当 oracle，与移植版逐尺寸比对 —— 定向 23 组 + 随机 3000 组全等。
 *  ⚠️ 只用于**展示**：DeepSeek 已把图片折成 token 计入 usage.inputTokens，
 *  这里再乘价格就是重复计费（金额会翻倍）。 */
const ImageTokenCalculator = (() => {
  const l = (e, t) => Math.floor(e / t),
    c = (e, t) => Math.floor((e + t - 1) / t),
    r = (e) => Math.trunc(e);
  class ImageTokenCalculator {
    constructor(e, t, s, n, i, a, o) { this.patchSize = e; this.downsampleRatio = t; this.maxNToken = s; this.isNLayout = n; this.compressPadTo = null == i ? null : i; this.maxWhRatio = null == a ? null : a; this.minPixels = o; }
    static v4() { return new ImageTokenCalculator(14, 3, 384, !0, 4, 8, 147456); }
    static v41() { return new ImageTokenCalculator(14, 3, 1024, !1, null, null, 295936); }
    worstPad() { return this.isNLayout && null != this.compressPadTo ? this.compressPadTo - 1 : 0; }
    actualPad(e) { return this.isNLayout && null != this.compressPadTo ? null == e ? this.compressPadTo - 1 : (this.compressPadTo - (e + 1) % this.compressPadTo) % this.compressPadTo : 0; }
    calcNumTokens(e, t) { let s = e * (t + 1) + 2; return this.isNLayout && (e % 2 == 1 && (s += t + 1), s += c(e, 2) * (t + 1) % 2 * 2), s; }
    solveResizeRatio(e, t, s) {
      const n = e / t, i = Math.sqrt((s - 2) / n + .25) - .5, a = i * n;
      let o, h;
      if (i < 1) {
        const e2 = 1;
        let t2 = l(s - 2, e2 + 1);
        this.isNLayout && t2 % 2 == 1 && (t2 -= 1), h = e2 * this.patchSize * this.downsampleRatio, o = t2 * this.patchSize * this.downsampleRatio;
      } else if (a < (this.isNLayout ? 2 : 1)) {
        const e2 = this.isNLayout ? 2 : 1, t2 = l(s - 2, e2) - 1;
        if (!(t2 > 1)) throw new Error("assertion failed: max_w > 1");
        h = t2 * this.patchSize * this.downsampleRatio, o = e2 * this.patchSize * this.downsampleRatio;
      } else {
        const s2 = r(i);
        let n2 = r(a);
        this.isNLayout && n2 % 2 == 1 && (n2 -= 1);
        const l2 = s2 * this.patchSize * this.downsampleRatio / t, c2 = n2 * this.patchSize * this.downsampleRatio / e, u = Math.min(l2, c2);
        h = r(t * u / this.patchSize) * this.patchSize, o = r(e * u / this.patchSize) * this.patchSize;
      }
      const u2 = c(l(o, this.patchSize), this.downsampleRatio), d = c(l(h, this.patchSize), this.downsampleRatio);
      return { nLlmH: u2, nLlmW: d, bestHeight: o, bestWidth: h, numTokens: this.calcNumTokens(u2, d) };
    }
    safeResize(e, t, s, n) {
      const i = c(l(s, this.patchSize), this.downsampleRatio), a = c(l(n, this.patchSize), this.downsampleRatio), o = this.calcNumTokens(i, a), r2 = this.worstPad(), h = this.maxNToken - r2;
      let u = { nLlmH: i, nLlmW: a, bestHeight: s, bestWidth: n, numTokens: o };
      if (u.numTokens > h) {
        if (u = this.solveResizeRatio(e, t, h), this.isNLayout) {
          let s2 = h;
          for (; u.numTokens > h;) s2 -= 1, u = this.solveResizeRatio(e, t, s2);
        }
        if (!(u.numTokens <= h)) throw new Error("assertion failed: result.num_tokens <= max_n_token");
      }
      return u.numTokens += r2, u;
    }
    calcResizeInner(e, t, s) {
      null != this.maxWhRatio && e > t * this.maxWhRatio && (e = t * this.maxWhRatio);
      const n = e * t;
      if (n < this.minPixels && n > 0) {
        const s2 = Math.sqrt(this.minPixels / n);
        e = r(e * s2), t = r(t * s2);
      }
      const i = c(e, this.patchSize) * this.patchSize, a = c(t, this.patchSize) * this.patchSize, o = this.worstPad(), l2 = this.actualPad(s), h = this.safeResize(t, e, a, i);
      return h.numTokens -= o - l2, h;
    }
    calcResize(e, t, s) {
      void 0 === s && (s = null);
      let n = this.calcResizeInner(e, t, s);
      for (let o = 1; o < 10; o++) {
        const e2 = this.calcResizeInner(n.bestWidth, n.bestHeight, s);
        if (e2.nLlmH === n.nLlmH && e2.nLlmW === n.nLlmW && e2.bestHeight === n.bestHeight && e2.bestWidth === n.bestWidth && e2.numTokens === n.numTokens) return n;
        n = e2;
      }
      throw new Error("calc_resize did not converge after 10 iterations, last result: " + JSON.stringify(n));
    }
    calcTokenLen(e, t, s) { return void 0 === s && (s = null), this.calcResize(e, t, s).numTokens; }
  }
  return ImageTokenCalculator;
})();

const IMAGE_TOKEN_CALC = ImageTokenCalculator.v41();

/** 单张图片的估算 token 数；尺寸非法时返回 0（官方计算器此时会报「无法计算」）。 */
function estimateImageTokens(width, height) {
  const w = Number(width);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return 0;
  try {
    return IMAGE_TOKEN_CALC.calcTokenLen(w, h, null);
  } catch {
    return 0;
  }
}

/** 统计会话里的图片：张数 + 估算 token。
 *  ⚠️ 两条铁律：
 *  ① **只用于展示，绝不再计入金额** —— DeepSeek 已把图片折成 token 塞进 usage.inputTokens，
 *     这里只是把它从 input 里「标出来」。再算一次钱就是重复计费（金额会翻倍）。
 *  ② **必须按 attachmentId 去重** —— 同一张图会在 `agent/inbox/spliced` 与 `user/message`
 *     里各记一次（实测 443 次出现只有 273 张唯一图），不去重就会多算近一倍。
 *  只遍历可能携带图片的事件类型，避免把整棵事件树递归一遍（stats 要扫 200 个会话）。 */
const IMAGE_HOST_EVENTS = new Set(["user/message", "agent/inbox/spliced", "tool/result", "developer/message"]);

function imageUsage(events) {
  const seen = new Set();
  let imageCount = 0;
  let imageTokens = 0;
  const visit = (node) => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (node.type === "image") {
      const attachment = node.attachment ?? {};
      // 兜底键要多带几样：同一张图在两类事件里各记一次（必须去重），但两张**不同**的图
      // 完全可能撞上「同尺寸 + 同字节数」（同一批截图裁剪一致时尤甚），只靠这两项会少算一张。
      // attachmentId 缺席时按「尺寸:字节数:文件名:内容哈希」拼，命中率比裸尺寸高得多。
      const id = attachment.attachmentId ?? node.attachmentId
        ?? [attachment.width, attachment.height, attachment.bytes ?? 0, attachment.name ?? attachment.path ?? "", attachment.sha256 ?? ""].join(":");
      if (!seen.has(id)) {
        seen.add(id);
        imageCount += 1;
        imageTokens += estimateImageTokens(attachment.width, attachment.height);
      }
      return;
    }
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (value !== null && typeof value === "object") visit(value);
    }
  };
  for (const event of events ?? []) {
    if (!IMAGE_HOST_EVENTS.has(event?.type)) continue;
    visit(event.data);
  }
  return { imageCount, imageTokens };
}

/** 从事件数组汇总 usage（按模型分段 + 跨时段分桶）。
 *  供 live 会话与持久化（子代理）会话复用。返回按模型拆分的 byModel，及跨模型聚合字段。 */
function sumEventsUsage(events, config, fallbackModel = "") {
  const switches = collectModelSwitches(events);
  const starts = stepStartTimes(events);
  const fallback = fallbackModel !== "" ? fallbackModel : "deepseek-v4-flash";
  // 网页搜索 / 抓取：次数 + 按次计费金额（2026-11-01 起才收费）
  const webTools = webToolUsage(events);
  // 图片：张数 + 估算 token（**仅展示**，token 已含在 inputTokens 里，不再计费）
  const images = imageUsage(events);
  const latestByStep = new Map();
  for (const event of events ?? []) {
    if (event.type !== "assistant/message") continue;
    const usage = event.data?.usage;
    if (usage === void 0 || usage === null) continue;
    const turn = event.data?.turn;
    const step = event.data?.step;
    if (turn === void 0 || step === void 0) continue;
    // 时刻取"请求发起时刻"（step/start），拿不到时回退 assistant/message 的完成时刻
    const time = starts.get(`${turn}/${step}`) ?? event.time ?? Date.now();
    latestByStep.set(`${turn}/${step}`, { usage, time });
  }
  // ⚠️ 上下文压缩（compaction）也是一次真实的模型调用，它的 usage 挂在
  // `compaction/summary` 上、**没有 step 字段**，上面那个循环会整条跳过。
  // 2026-11-28 用户报「消耗好像有点误差」实测：当天 4 次压缩合计 in 425676 /
  // cacheRead 65024 / out 18562 ≈ ¥0.50，而插件一分没算（面板 ¥1.69 / 真实 ¥2.30）。
  // 它有 `turn` 但没有 `step`，所以键用 compactionId 另起一段，绝不与 `${turn}/${step}` 撞。
  for (const event of events ?? []) {
    if (event.type !== "compaction/summary") continue;
    const usage = event.data?.usage;
    if (usage === void 0 || usage === null) continue;
    const time = Number(event.time ?? Date.now());
    const id = event.data?.compactionId;
    // 压缩用的模型由事件自己带着（`data.model`），比 modelAtTime 从切换点反推更准
    latestByStep.set(`compaction/${id ?? time}`, { usage, time, model: event.data?.model });
  }
  const add = (bucket, usage) => {
    bucket.inputTokens += usage.inputTokens ?? 0;
    bucket.outputTokens += usage.outputTokens ?? 0;
    bucket.cacheReadTokens += usage.cacheReadTokens ?? 0;
    bucket.cacheWriteTokens += usage.cacheWriteTokens ?? 0;
  };
  const empty = () => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 });
  const byModel = new Map(); // `${model}\0${era}` -> { model, era, peak, offpeak }
  for (const { usage, time, model: explicitModel } of latestByStep.values()) {
    // 压缩事件自带 model；assistant/message 那条链路没有，才按模型切换点反推
    const model = explicitModel || modelAtTime(switches, time) || fallback;
    // 同一模型在调价前后的 token 分开分桶，各自用当时的价格计算（历史金额不变）。
    const era = pricingEraAt(time);
    const key = `${model}\u0000${era}`;
    let e = byModel.get(key);
    if (!e) { e = { model, era, peak: empty(), offpeak: empty() }; byModel.set(key, e); }
    add(isPeakAt(time, config) ? e.peak : e.offpeak, usage);
  }
  // 聚合 + 转换 byModel（按金额未在前面算，这里只分桶 + 汇总字段）
  const peak = empty();
  const offpeak = empty();
  const modelList = [];
  for (const e of byModel.values()) {
    modelList.push({ model: e.model, era: e.era, peak: e.peak, offpeak: e.offpeak, cost: estimateCost(e, catalogPricing(config, e.model, e.era), peakMultiplierOf(config, e.era)) });
    peak.inputTokens += e.peak.inputTokens;
    peak.outputTokens += e.peak.outputTokens;
    peak.cacheReadTokens += e.peak.cacheReadTokens;
    peak.cacheWriteTokens += e.peak.cacheWriteTokens;
    offpeak.inputTokens += e.offpeak.inputTokens;
    offpeak.outputTokens += e.offpeak.outputTokens;
    offpeak.cacheReadTokens += e.offpeak.cacheReadTokens;
    offpeak.cacheWriteTokens += e.offpeak.cacheWriteTokens;
  }
  const inputTokens = peak.inputTokens + offpeak.inputTokens;
  const outputTokens = peak.outputTokens + offpeak.outputTokens;
  const cacheReadTokens = peak.cacheReadTokens + offpeak.cacheReadTokens;
  const cacheWriteTokens = peak.cacheWriteTokens + offpeak.cacheWriteTokens;
  const billedInputTokens = inputTokens + cacheReadTokens + cacheWriteTokens;
  return {
    inputTokens,
    outputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    billedInputTokens,
    totalTokens: billedInputTokens + outputTokens,
    peak,
    offpeak,
    byModel: modelList,
    ...webTools,
    ...images,
  };
}

function sumSessionUsage(session, config) {
  if (session == null) return null;
  // fallbackModel = detectModel(session)：当 message 早于所有模型切换点时兜底，避免落到默认 flash 价。
  // ⚠️ 必须切掉 seeded 前缀（ownEventsOf）：fork 出来的会话（智能体团队里 context:"fork" 的队友）
  // 自己的日志里整段带着父会话的事件，直接求和就把历史算了两遍。
  return sumEventsUsage(
    ownEventsOf(session?.header ?? null, sessionEvents(session)),
    config,
    detectModel(session),
  );
}

/** 精确计费：高峰桶按**目录价 × 倍率**、空闲桶按目录价。
 *  ⚠️ `pricing` 必须是 `catalogPricing()` 的**原价**（不含倍率）。历史上这里收的是
 *  `resolvePricing()` 的结果（已含倍率），再乘一次 2 导致高峰 ×4、空闲 ×2 —— 金额虚高约 3 倍。 */
function estimateCost(usage, pricing, multiplier = 2) {
  const costOf = (u, factor) =>
    ((u.inputTokens * pricing.inputCnyPerMillion +
      u.cacheReadTokens * pricing.cacheReadCnyPerMillion +
      u.cacheWriteTokens * pricing.cacheWriteCnyPerMillion) /
      1_000_000 +
      (u.outputTokens * pricing.outputCnyPerMillion) / 1_000_000) *
    factor;
  return costOf(usage.peak, multiplier) + costOf(usage.offpeak, 1);
}

const STATS_DAYS = 90;
// 单会话解压实测 700 ms（35 MB 会话 19331 帧），扫 200 个就是 140 秒 —— 首次打开
// 统计面板会像死机。默认降到 80，配合 inspectPersistedCached 的指纹缓存，
// 第二次之后基本是 0 成本。要更久的历史可在设置里调 statsSessionLimit。
const STATS_MAX_SESSIONS = 80;
// 今日消耗单独一个上限，不再跟统计面板共用（用户 2026-10-31：「启动时如果过多可以
// 计算久一点，并且在设置里添加今日消耗扫描上限」）。今日是常驻数字，漏算比慢更难接受；
// 配合落盘快照 + 指纹缓存，稳态下几乎不重扫，冷启动那一次慢一点可以接受。
const TODAY_MAX_SESSIONS = 200;
// 子代理后代会话的扫描上限。子代理会话通常比主会话小得多，但 `?session=` 每轮都要跑
// 这段枚举，一个开很多子代理的长对话不能让它变成几百次串行解压（同步 CPU，会掉帧）。
const SUBAGENT_MAX_SESSIONS = 60;
const STATS_CACHE_MS = 5 * 60 * 1000;

// ───────────────────────────────────────────────────────────────────────────
// 插件设置：由 DSH「插件」页 → balance-dsh 详情页的配置卡片读写（slot
// `plugins.bundle.config`，见 lib/client.js），落在 <dshHome>/balance-dsh.json。
// 刻意不接 DSH 的 settings / storageDomain 服务——那些内部 API 无兼容承诺，
// 而这个插件已经被 DSH 升级打断过多次；普通 JSON 文件不会因升级失效。
// ───────────────────────────────────────────────────────────────────────────

const SETTINGS_FILENAME = "balance-dsh.json";
// 插件自己的所有 JSON 都收进 `<dshHome>/balance-dsh/`，不散在 home 根
// （2026-11-27 用户：「这些配置文件怎么都在外面 能不能创建一个单独的插件配置文件夹 然后存进去」）。
// ⚠️ 别去改 `dshHomeDir()` 让它返回子目录 —— 它还被 `sessions/` 扫描和
// `balance-update-backup/` 用着，那两处要的必须是 home 根。只有「插件自己的数据」
// 走下面的 `pluginDataDir()`。
const PLUGIN_DATA_DIRNAME = "balance-dsh";

// ── 今日消耗快照 ──────────────────────────────────────────────────────────
// 冷启动时「今日消耗」要列出今天动过的会话，再逐个读 zstd 持久化文件解压，
// 会话一多就是几百 MB 的解压量，而它和余额共用同一条 /balance-api 请求 ——
// 余额行得等它算完才出来，加载动效就卡在那一段上（2026-10-31 反馈「每次打开
// 加载动画都会卡」）。
// 解法：算完就把结果落盘，下次启动直接读这个小 JSON 立刻显示，重算放到后台。
const TODAY_SNAPSHOT_FILENAME = "balance-today.json";
// 最近一次今日重算的分段耗时（2026-11-29 用户：「你查一下」那 2.8 秒花在哪）。
// 只存最近一次，通过 `?diag=1` 的 `todayTiming` 暴露 —— 分段计时不该靠临时探针，
// 以后每次怀疑「重算慢」都能直接看，也不用为了加日志再改一次代码。
let todayTimingState = null;
let todayPerSessionState = null;
// 跨天时旧快照不能直接丢：强制退出时最后一段 usage 可能还没落到会话文件里，
// 那部分是快照独有的。先把它结算进这里，统计弹窗再按日期合并。
const DAILY_SETTLED_FILENAME = "balance-daily-settled.json";
// 快照超过这个年龄就认为「可能过期了」，触发一次后台重算（不阻塞响应）。
// ⚠️ 2026-11-28 用户：「我不点回运行完的对话 消耗就不增加」。原来 45 秒：
// 切到别的对话之后，只要快照还没过期，`?today=1` 一律直接返回缓存 ——
// 客户端把轮询提到 10 秒也没用，拿到的还是同一份旧值，看着就是「数字不动」。
// 现在 8 秒：客户端的 10 秒一拍必然越过这道线，每拍都会真扫一次，
// 运行完的对话切走之后最多 10 秒就反映出来。代价是重算频率高了一档，
// 但只有客户端真来问才会重算，不是常驻扫盘。
// ⚠️ 2026-11-29 实测：后台重算一次约 2.6 秒（同步 CPU，Node 单线程），
// 而 8 秒的过期阈值意味着几乎每一轮后台重算都会被排上 —— 采样 12 次里有 2 次
// 请求要 2.6~2.9 秒才回（都是 partial=true 那种，正好撞上后台重算）。
// 所以调到 20 秒：客户端 6 秒一拍照样每拍都问，命中内存缓存时是全量里最便宜的一条，
// 而重算频率降到三分之一。数据新鲜度靠 live 事件路径（buildTodayCost 现在对在跑的
// 会话直接读内存）和 ?session= 主路径保证，不再需要这么激进的过期阈值。
const TODAY_SNAPSHOT_STALE_MS = 20 * 1000;
// 「此刻在动」的时间窗：会话文件在这个窗口内被写过就算活跃。
// 一轮模型调用 + 落盘通常几秒到几十秒，90 秒足够覆盖「正在跑」，又不会把
// 刚跑完的也当成活跃（那类交给全量扫描，10 秒一次）。
const LIVE_WINDOW_MS = 90 * 1000;
// 今日快照的口径版本。2026-11-01 起 seeded（fork）会话会切掉继承前缀再求和 ——
// 旧版本写下的快照可能把父会话历史算了两遍（偏大），必须让它失效重算一次，
// 否则那个脏数会一直显示到当天结束，还会随跨天结算漏进 balance-daily-settled.json。
// 只在口径真的变了时 +1。
const TODAY_SNAPSHOT_VERSION = 3;

/** 出厂默认值；同时是字段白名单（不在这里的键一律丢弃）。 */
const DEFAULT_SETTINGS = {
  // 界面语言："auto" = 跟随系统，其余为强制（zh / en / ru / код
  // установленного языкового пакета). Сервер не ограничивает список
  // встроенными языками: новые пакеты подключаются без правки этого файла.
  // 客户端所有文案都走 t()，服务端返回给客户端的 error / note / hint 也按它出。
  language: "auto",
  // 余额
  refreshIntervalSec: 60, // 余额轮询间隔（秒）
  lowBalanceThreshold: 10, // 低于该金额用警示色
  apiKey: "", // 官方账号未登录时的回退凭据
  // 显示
  showBalanceRow: true, // 展开态侧栏底部的余额行
  showUsagePill: true, // 对话界面右下角的小浮窗（本会话消耗 + 今日消耗）
  showPeriodLabel: true, // 高峰/空闲标签
  showFab: true, // 收起态悬浮圆钮
  // 2.0.0：余额行外观。classic = 早期那版「钱包图标 + 余额 + 金额」纯文字行；
  // timeline = 现在的「meta 行 + 扁刻度条 + 金额」。
  footerStyle: "timeline",
  // 2.0.0：左侧导航栏里的插件设置入口（点一下直接打开插件配置页）
  showSidebarEntry: true,
  // 2.0.0：右键刷新时，余额行从左往右扫过一道泛光亮带
  refreshWave: true,
  // 2.0.7：「本会话消耗」在等分时段用量时用哪种加载动效。
  //   "wipe"（默认）= 白光擦出：数据到手那一刻一道白光从左扫过，数字跟着光显现。
  //   "text"        = 显示带呼吸动画的「计算中…」文字，数据到手后直接显示数字。
  // 两种都只在等待期间出现，不会先亮一个错误值再换成正确值。
  usageLoadingStyle: "wipe",
  // 侧栏「余额与用量」入口是否已被点开过。false = 显示红点。
  // 与版本号无关：只有用户真正点开过这个面板才会被写成 true，之后永不回退。
  entrySeen: false,
  // NEW 徽标的计时起点：记录「当前版本首次启动」的时间戳与版本号。
  // 版本一变（用户升级了）就重置计时；设置项旁那颗 NEW 亮 24 小时。
  newTagVersion: "",
  newTagSince: 0,
  // 升级前的版本（用户上一次跑的是哪个版本）。
  // 客户端用它和「某项功能的引入版本」比较：只有比它新的功能才标 NEW。
  // 这样跨几个版本一次升上来的用户能看到中间所有新功能，
  // 已经跑过某个版本的用户不会被重复提示。
  newTagFrom: "",
  // 逐项计时：{ [配置项 key]: { v: 引入版本, t: 首次看到的时间戳, e?: 点进过设置页 } }。
  // 每个新功能各自走自己的 24 小时，互不影响：
  // 旧功能没亮完时又升级，也不会被这次升级重新计时——
  // 因为它记录的版本已经是用户见过的版本了。
  // e:true 只影响侧栏入口那颗 NEW（点进去过就不再提示），不影响设置项旁那颗。
  newTagSeen: {},
  // 收起态圆钮外观
  fabSize: 60, // 直径（px）
  fabLeft: 44, // 距窗口左缘（px）
  // 统计
  statsSessionLimit: STATS_MAX_SESSIONS, // 统计扫描的最近会话数
  // 今日消耗扫描的最近会话数。和 statsSessionLimit 分开：今日是常驻数字，
  // 默认放得比统计宽（用户 2026-10-31 要求「过多可以计算久一点」）。
  todaySessionLimit: TODAY_MAX_SESSIONS,
  statsCacheSec: 300, // 统计结果缓存秒数
  // 聚合缓存（balance-session-usage.json）最多存多少条。会话多 / 扫描上限调得大时调高，
  // 代价只是那个 JSON 变大（每条约 2.3 KB）。见 aggCacheLimit。
  aggCacheMax: AGG_CACHE_MAX,
  // 官方定价同步（手动触发，见 runPricingSync）。
  // syncedPricingAt 同时是「缓存签名」的一部分 —— 同步来的价格变了而版本号没变，
  // 不把它拼进签名，旧缓存里的金额会一直显示到过期。
  syncedPricingAt: 0,
  syncModePricing: "model",
  syncModeCalendar: "model",
  syncedPricingFrom: "", // 同步来源说明（regex / model）
  syncedPricingNote: "",
  // 上一次同步之前的价快照（{ at, prices:{flash,pro}, peakMultiplier }）。
  // 同步时刻之前产生的消耗按它算，之后的按同步来的新价算 —— 一次同步不许重新定价历史。
  priceBaseline: null, // 给用户看的一句话结论
  // 计费
  // 高峰时段窗口。官方当前是「工作日北京 9-12、14-18」，但这条也是会变的
  // （改了时段就等于改了哪几个小时翻倍）。写成文本而不是数组：输入框直接对应，
  // 没有「数组 → 界面 → 数组」的转换损耗，用户手改也不会因为半截输入被弹回。
  peakWindowsText: "9-12, 14-18",
  peakMultiplier: 2, // 高峰时段倍率
  priceFlash: null, // flash 覆盖价（元/百万 token），四项全填才生效
  pricePro: null, // v4-pro 覆盖价
};

const PRICE_FIELDS = [
  "inputCnyPerMillion",
  "cacheReadCnyPerMillion",
  "cacheWriteCnyPerMillion",
  "outputCnyPerMillion",
];

/** 夹到合法区间；非有限数回退默认值。 */
function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** NEW 逐项计时表：只收 { v: 非空版本串, t: 非负时间戳 } 的条目，
 *  其余一律丢弃（宁可丢一条记录重新计时，也不要带着脏数据跑）。 */
function normalizeNewTagSeen(raw) {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return {};
  const entries = [];
  for (const key of Object.keys(raw)) {
    if (typeof key !== "string" || key === "" || key.length > 64) continue;
    const rec = raw[key];
    if (rec == null || typeof rec !== "object" || Array.isArray(rec)) continue;
    const v = typeof rec.v === "string" ? rec.v.trim() : "";
    const t = Number(rec.t);
    if (v === "" || !Number.isFinite(t) || t <= 0) continue;
    const item = { v, t: Math.floor(t) };
    // 额外的布尔标记（e = 用户点进过设置页）原样保留。
    // ⚠️ 这里**不要**逐字段白名单（只认 e、扔掉别的）：每加一个标记就得改服务端，
    // 漏改一次就是「客户端写了、服务端一存一取给丢了」，表现为标签点了又亮回来
    // （2026-10-31 用户报「点进去消失 出来继续显示」，就是这个）。
    // 只收布尔值 + 短键名，杜绝被塞进大对象把设置文件撑爆。
    for (const mark of Object.keys(rec)) {
      if (mark === "v" || mark === "t") continue;
      if (mark.length > 8) continue;
      if (rec[mark] === true) item[mark] = true;
    }
    entries.push([key, item]);
  }
  // 硬上限 24 条，按时间取最近的。NEW_TAGS 现在只有 4 项，正常永远碰不到这条；
  // 它是给「版本不断加新功能、老 key 却没人删」兜底的，防止设置文件越写越大。
  entries.sort((a, b) => b[1].t - a[1].t);
  const out = {};
  for (const [key, item] of entries.slice(0, 24)) out[key] = item;
  return out;
}

/** 高峰窗口文本 → 数组。接受 "9-12, 14-18"、"9-12，14-18"、"9~12" 这几种写法。
 *  逐段校验（0 ≤ start < end ≤ 24，整点），**任何一段不合法就整串作废返回 null** ——
 *  宁可回退官方默认窗口，也不要拿半对半错的窗口去算钱。
 *  end = 24 表示到当天结束（hour 最大 23，`hour < end` 覆盖 23:00-23:59）。 */
function parsePeakWindowsText(text) {
  if (typeof text !== "string") return null;
  const out = [];
  for (const chunk of text.split(/[,，;；]/)) {
    const part = chunk.trim();
    if (part === "") continue;
    const m = part.match(/^(\d{1,2})\s*[-~到至]\s*(\d{1,2})$/);
    if (!m) return null;
    const start = Number(m[1]);
    const end = Number(m[2]);
    if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
    if (start < 0 || end > 24 || start >= end) return null;
    out.push({ start, end });
  }
  return out.length > 0 ? out : null;
}

/** 高峰窗口文本的**类型清洗**（不校验语法）。
 *  用户打到一半（"9-"）也要能存下来继续编辑，所以这里不判合法；
 *  真正解析发生在 withSettings（服务端算钱）与客户端 currentPeriod（显示标签），
 *  解析失败一律回退官方默认窗口 —— 计费永远不会因为一段烂文本而错。 */
function normalizePeakWindowsText(raw, fallback) {
  if (typeof raw !== "string") return fallback;
  const text = raw.trim();
  if (text === "") return fallback;
  return text.slice(0, 80);
}

/** 一组覆盖价：逐个字段校验（有限非负数才收），不填的字段留空表示「用默认价」。
 *  四个字段都没填则整组丢弃（等价于不覆盖）。 */
function normalizePriceOverride(raw) {
  if (raw == null || typeof raw !== "object") return null;
  const out = {};
  for (const field of PRICE_FIELDS) {
    const input = raw[field];
    if (input == null || input === "") continue;
    const n = Number(input);
    if (!Number.isFinite(n) || n < 0) continue;
    out[field] = n;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** 校验并补全一份设置：未知键丢弃、越界值夹紧、类型不符回退默认。 */
function normalizeSettings(raw) {
  const src = raw != null && typeof raw === "object" ? raw : {};
  const d = DEFAULT_SETTINGS;
  const bool = (value, fallback) => (typeof value === "boolean" ? value : fallback);
  return {
    language: normalizeLanguageSetting(src.language, d.language),
    refreshIntervalSec: clampNumber(src.refreshIntervalSec, 5, 3600, d.refreshIntervalSec),
    lowBalanceThreshold: clampNumber(src.lowBalanceThreshold, 0, 100000, d.lowBalanceThreshold),
    apiKey: typeof src.apiKey === "string" ? src.apiKey.trim() : d.apiKey,
    showBalanceRow: bool(src.showBalanceRow, d.showBalanceRow),
    showUsagePill: bool(src.showUsagePill, d.showUsagePill),
    showPeriodLabel: bool(src.showPeriodLabel, d.showPeriodLabel),
    showFab: bool(src.showFab, d.showFab),
    footerStyle: src.footerStyle === "classic" ? "classic" : d.footerStyle,
    showSidebarEntry: bool(src.showSidebarEntry, d.showSidebarEntry),
    refreshWave: bool(src.refreshWave, d.refreshWave),
    // 枚举值只认已知项，其余（含旧版的布尔写入）一律回落默认
    usageLoadingStyle: src.usageLoadingStyle === "text" || src.usageLoadingStyle === "wipe"
      ? src.usageLoadingStyle
      : d.usageLoadingStyle,
    entrySeen: bool(src.entrySeen, d.entrySeen),
    newTagVersion: typeof src.newTagVersion === "string" ? src.newTagVersion : d.newTagVersion,
    newTagFrom: typeof src.newTagFrom === "string" ? src.newTagFrom : d.newTagFrom,
    newTagSeen: normalizeNewTagSeen(src.newTagSeen),
    newTagSince: clampNumber(src.newTagSince, 0, Number.MAX_SAFE_INTEGER, d.newTagSince),
    fabSize: clampNumber(src.fabSize, 32, 120, d.fabSize),
    fabLeft: clampNumber(src.fabLeft, 0, 600, d.fabLeft),
    statsSessionLimit: clampNumber(src.statsSessionLimit, 10, 2000, d.statsSessionLimit),
  todaySessionLimit: clampNumber(src.todaySessionLimit, 10, 2000, d.todaySessionLimit),
    statsCacheSec: clampNumber(src.statsCacheSec, 0, 3600, d.statsCacheSec),
    aggCacheMax: clampNumber(src.aggCacheMax, 100, AGG_CACHE_HARD_MAX, d.aggCacheMax),
    syncedPricingAt: clampNumber(src.syncedPricingAt, 0, Number.MAX_SAFE_INTEGER, d.syncedPricingAt),
    syncModePricing: src.syncModePricing === "free" ? "free" : "model",
    syncModeCalendar: src.syncModeCalendar === "free" ? "free" : "model",
    syncedPricingFrom: typeof src.syncedPricingFrom === "string" ? src.syncedPricingFrom : d.syncedPricingFrom,
    syncedPricingNote: typeof src.syncedPricingNote === "string" ? src.syncedPricingNote : d.syncedPricingNote,
    peakWindowsText: normalizePeakWindowsText(src.peakWindowsText, d.peakWindowsText),
    peakMultiplier: clampNumber(src.peakMultiplier, 1, 10, d.peakMultiplier),
    priceFlash: normalizePriceOverride(src.priceFlash),
    pricePro: normalizePriceOverride(src.pricePro),
    priceBaseline: normalizePriceBaseline(src.priceBaseline),
  };
}

/** 同步前的价快照。结构 { at, prices:{flash,pro}, peakMultiplier }；
 *  任何一项不合法就整条丢弃 —— 宁可退回内置价算历史，也不要拿半套快照去乘。 */
function normalizePriceBaseline(raw) {
  if (raw == null || typeof raw !== "object") return null;
  const at = Number(raw.at);
  if (!Number.isFinite(at) || at <= 0) return null;
  const prices = raw.prices;
  if (prices == null || typeof prices !== "object") return null;
  // 键是完整模型名（与 config.priceByModel 同键）
  const flash = normalizePriceOverride(prices["deepseek-v4-flash"]);
  const pro = normalizePriceOverride(prices["deepseek-v4-pro"]);
  if (!flash && !pro) return null;
  const out = { at };
  const clean = {};
  if (flash) clean["deepseek-v4-flash"] = flash;
  if (pro) clean["deepseek-v4-pro"] = pro;
  out.prices = clean;
  const mult = Number(raw.peakMultiplier);
  if (Number.isFinite(mult) && mult > 0) out.peakMultiplier = mult;
  return out;
}

/** 把设置折进 Cordis config，让既有的 resolvePricing / resolveApiKey / 统计逻辑无感读到。 */
function withSettings(config, settings) {
  const s = settings ?? DEFAULT_SETTINGS;
  const priceByModel = {};
  if (s.priceFlash) priceByModel["deepseek-v4-flash"] = s.priceFlash;
  if (s.pricePro) priceByModel["deepseek-v4-pro"] = s.pricePro;
  return {
    ...config,
    apiKey: s.apiKey !== "" ? s.apiKey : config?.apiKey,
    // 设置里改的高峰窗口优先；文本解析不出来就回退官方默认窗口，
    // 绝不能把 undefined 透给 isPeakAt（那会让 isPeakAt 自己再 fallback，语义重复）
    peakWindows: parsePeakWindowsText(s.peakWindowsText) ?? DEFAULT_PEAK_WINDOWS,
    peakMultiplier: s.peakMultiplier,
    priceByModel,
    statsSessionLimit: s.statsSessionLimit,
    todaySessionLimit: s.todaySessionLimit,
    statsCacheMs: s.statsCacheSec * 1000,
    aggCacheMax: s.aggCacheMax,
    syncedPricingAt: s.syncedPricingAt,
    priceBaseline: s.priceBaseline ?? null,
    syncModePricing: s.syncModePricing,
    syncModeCalendar: s.syncModeCalendar,
    // ⚠️ 这四个原来只存在于 settingsState 里，没进 effectiveConfig —— 于是
    // `effectiveConfig.refreshIntervalSec` 之类全是 undefined，诊断报告的「设置」段
    // 印成「轮询 undefined　统计缓存 undefined　低余额阈值 undefined　高峰 undefined × 2」
    // （2026-11-11 用户截图）。业务函数拿到的必须是完整口径，一律在这里补齐。
    refreshIntervalSec: s.refreshIntervalSec,
    lowBalanceThreshold: s.lowBalanceThreshold,
    statsCacheSec: s.statsCacheSec,
    peakWindowsText: s.peakWindowsText,
  };
}

/** 同步走「模型」还是「免费」：**请求里带的优先**，其次才是服务端已保存的设置。
 *
 *  2026-11-27 用户截图：「我选的免费怎么还消耗我都token」——
 *  设置页那颗小开关是 350ms 防抖保存（`queueSave`），用户点完「免费」立刻点「立即同步」时，
 *  同步请求会比保存请求**先到**服务端：那一刻 `settingsState.value` 还是 `model`，
 *  一次同步就照模型路径烧掉两年份 token（实测 +4 次调用 / +¥0.0087）。
 *  客户端现在把用户眼前的选中值直接带在 query 里（`?sync=1&mode=free`），绕开这个竞态。
 *  query 没带（旧客户端 / 直接 curl）才回退到已保存的设置，行为与以前一致。
 *  @param {URLSearchParams|null} params 本次请求的 query
 *  @param {string} key settings 里的键名（syncModePricing / syncModeCalendar）
 *  @param {object|null} cfg effectiveConfig
 *  @returns {"free"|"model"} */
function resolveSyncMode(params, key, cfg) {
  const q = params != null && typeof params.get === "function" ? params.get("mode") : null;
  if (q === "free" || q === "model") return q;
  return cfg != null && cfg[key] === "free" ? "free" : "model";
}

/** DSH 的 home 目录：优先 dshHomePath 服务，再环境变量，最后 ~/.dsh。
 *  返回空串表示定位不到，此时设置读写与更新备份一律静默降级。
 *  ⚠️ 2026-12-14（DSH 0.3.0-rc.1）：`dshHomePath` 在 0.3.0 里不是服务，而是
 *  `@deepseek-ai/dsh-home-paths` 的导出函数，所以那段探测在 0.3.0 恒空、静默走 env 兜底。
 *  探测**故意留着**：旧版 DSH 曾经可能是服务，删掉对老版本是纯风险，留着零成本。 */
function dshHomeDir(ctx) {
  let home = "";
  try {
    const svc = typeof ctx?.get === "function" ? ctx.get("dshHomePath") : null;
    if (typeof svc === "string") home = svc;
    else if (svc && typeof svc.path === "string") home = svc.path;
    else if (svc && typeof svc.value === "string") home = svc.value;
  } catch {
    // 服务不存在或形状变了：走下面的兜底
  }
  if (home === "") home = String(process.env.DSH_HOME ?? "");
  if (home === "") {
    const base = process.env.USERPROFILE || process.env.HOME || "";
    if (base !== "") home = `${base}${process.platform === "win32" ? "\\" : "/"}.dsh`;
  }
  return home;
}

/** 插件自己的数据目录 `<dshHome>/balance-dsh/`（空串 = 定位不到 home，读写静默降级）。
 *
 *  2026-11-27 用户截图问「这些配置文件怎么都在外面 能不能创建一个单独的插件配置文件夹 然后存进去」——
 *  原来 8 个 `balance-*.json` 跟 `AGENTS.md`、`prompt-inject.md`、`sessions/` 挤在 `.dsh` 根。
 *
 *  ⚠️ **只给插件自己的 JSON 用**。`dshHomeDir()` 仍是 home 根本身：
 *  `sessions/` 扫描（`sessionRootCandidates`）和 `balance-update-backup/` 用的是它，
 *  换成子目录会让会话分组直接失效、自更新备份也找不到地方。
 *  @returns {string} 目录绝对路径；定位不到返回空串
 */
function pluginDataDir(ctx) {
  const home = dshHomeDir(ctx);
  if (home === "") return "";
  const sep = home.includes("\\") && !home.includes("/") ? "\\" : "/";
  return home.replace(/[\\/]+$/, "") + sep + PLUGIN_DATA_DIRNAME;
}

/** 设置文件路径。返回空串表示定位不到，此时读写一律静默降级为「用默认值、不落盘」。
 *  ⚠️ 这里是**唯一**的路径源头：`siblingFilePath` / `siblingDirPath` 都从它派生，
 *  所以插件那一堆兄弟文件跟着一起进 `balance-dsh/`，不需要逐个改。 */
function settingsFilePath(ctx) {
  const dir = pluginDataDir(ctx);
  if (dir === "") return "";
  const dirSep = dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
  const next = `${dir}${dirSep}${SETTINGS_FILENAME}`;
  try {
    if (existsSync(next)) return next;
  } catch {
    // stat 不成按「没有」处理，继续往下找老位置
  }
  // ⚠️ 新位置没有 → **回退到老位置（home 根）**。这条回退是给「迁移没成功」和
  // 「还没跑到」两种现场兜底的，缺不得：
  // 迁移会因为权限 / 文件被占用而整轮放弃（见 `migratePluginFiles`），这时老文件还在
  // `.dsh` 根。若这里只看新路径，`readSettingsFile` 会拿到 `missing` → 走「全新安装」
  // 分支 → 出厂默认值写一份上去，用户的轮询间隔 / 阈值 / `apiKey` 全被静默重置。
  // 那正是项目里明令禁止的「设置被默认值覆盖」。
  // 而且回退是**整条链路一起回退**（`siblingFilePath` 也从这个函数派生）：
  // 要么全套读老位置、要么全套读新位置，不会出现「设置读老的、快照写新的」这种劈叉。
  // 迁移成功后老文件已被删，这里自然不再命中。
  const home = dshHomeDir(ctx);
  if (home !== "") {
    const homeSep = home.includes("\\") && !home.includes("/") ? "\\" : "/";
    const legacy = `${home.replace(/[\\/]+$/, "")}${homeSep}${SETTINGS_FILENAME}`;
    try {
      if (existsSync(legacy)) return legacy;
    } catch {
      // 老位置也 stat 不了就按全新安装处理
    }
  }
  return next;
}

/** 与设置文件同目录的兄弟文件路径；定位不到 dshHome 时返回空串（调用方静默降级）。 */
function siblingFilePath(ctx, filename) {
  const settings = settingsFilePath(ctx);
  if (settings === "") return "";
  const sep = settings.includes("\\") && !settings.includes("/") ? "\\" : "/";
  const dir = settings.slice(0, settings.lastIndexOf(sep));
  return `${dir}${sep}${filename}`;
}

/** 插件自己那一堆 JSON 所在的目录（2026-11-27 起是 `<dshHome>/balance-dsh`）。定位不到返回空串。 */
function siblingDirPath(ctx) {
  const probe = siblingFilePath(ctx, "");
  if (probe === "") return "";
  const sep = probe.includes("\\") && !probe.includes("/") ? "\\" : "/";
  return probe.endsWith(sep) ? probe.slice(0, -1) : probe;
}

/** 把散在 `<dshHome>` 根里的 `balance-*.json` 一次性搬进 `balance-dsh/`（2026-11-27）。
 *
 *  背景：用户截图看到 `.dsh` 根目录里挤着一堆插件文件（「这些配置文件怎么都在外面
 *  能不能创建一个单独的插件配置文件夹 然后存进去」），并明确选择**删掉老的**。
 *  删文件不可逆，所以四条硬约束，缺一条就别动这段：
 *
 *  1. **新位置已有同名文件 → 跳过，绝不覆盖**。只有新目录还没有它时才搬，
 *     所以重复启动天然幂等，也绝不会拿旧副本盖掉正在用的新数据。
 *  2. **搬之前先把原件复制进 `legacy-<时间戳>/`**（只有真搬了东西才建这个目录）。
 *     `rename` 本来原子，但「留一份底」是当初答应用户的，不省。
 *  3. **全部分成功才删老文件**。任何一个复制失败就整轮放弃、把已复制的副本删掉，
 *     宁可这次不搬也不能留下「一半在新一半在旧」的两份真相。
 *  4. **legacy 没写成就不删**：留底都没成功还把原件删了，等于没留底。
 *     这时放宽成「副本已在新位置、原件继续留着」，下次启动它们会被判成 skipped。
 *
 *  只认 `balance-` 前缀的**普通文件**：
 *  `balance-dsh/`（新目录自己）和 `balance-update-backup/`（自更新备份）是目录，
 *  `statSync().isFile()` 会挡掉；`AGENTS.md` / `prompt-inject.md` / `sessions/`
 *  不属插件、名字也不带这个前缀，碰不到。
 *
 *  @returns {{moved:string[], skipped:string[], failed:string[], legacyDir:string}}
 *    `moved` 这次搬走并删掉原件的；`skipped` 新位置已有而没动的；
 *    `failed` 复制或删除失败的；`legacyDir` 留底目录（没建成为空串）
 */
function migratePluginFiles(ctx) {
  const empty = { moved: [], skipped: [], failed: [], legacyDir: "" };
  const home = dshHomeDir(ctx);
  const dir = pluginDataDir(ctx);
  if (home === "" || dir === "") return empty;
  // ⚠️ 这里**不做**「新目录已有设置文件就直接返回」的短路。曾经加过，被台架 [3] 打回来了：
  // 新位置里有 `balance-dsh.json` 只说明「有过一次迁移」，不代表老位置已经清空
  // （用户手工塞过、或早期版本只搬了一部分）。短路会让剩下那几个文件永远留在根目录。
  // 代价也就是一次 readdir + N 次 stat（`.dsh` 根三十来项，约 1ms），不值得换语义风险。
  const homeSep = home.includes("\\") && !home.includes("/") ? "\\" : "/";
  const dirSep = dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
  const homeBase = home.replace(/[\\/]+$/, "");
  let names;
  try {
    names = readdirSync(home);
  } catch {
    return empty;
  }
  const candidates = [];
  for (const name of names) {
    if (!name.startsWith("balance-")) continue;
    // 稳态下根目录里**只剩这两个 `balance-` 开头的名字**，而且都是目录：
    //   ① `balance-dsh/` 新数据目录自己
    //   ② `balance-update-backup/` 自更新备份（故意留在根，见上面注释）
    // 在这里就排除，免得每次启动都为它们各做一次 statSync。
    // 第二个名字与 `installLatestVersion` 里拼的目录名必须一致（那边是字面量）。
    if (name === PLUGIN_DATA_DIRNAME) continue;
    if (name === "balance-update-backup") continue;
    try {
      if (!statSync(`${homeBase}${homeSep}${name}`).isFile()) continue;
    } catch {
      continue;
    }
    candidates.push(name);
  }
  if (candidates.length === 0) return empty;
  try {
    mkdirSync(dir, { recursive: true });
  } catch {
    return { ...empty, failed: candidates.slice() };
  }
  const out = { moved: [], skipped: [], failed: [], legacyDir: "" };
  const copied = [];
  for (const name of candidates) {
    const dst = `${dir}${dirSep}${name}`;
    if (existsSync(dst)) { out.skipped.push(name); continue; }
    try {
      copyFileSync(`${homeBase}${homeSep}${name}`, dst);
      copied.push(name);
    } catch {
      out.failed.push(name);
    }
  }
  // 有失败 / 一个都没搬成：把已复制的副本撤掉，原件一个不动
  if (out.failed.length > 0 || copied.length === 0) {
    for (const name of copied) {
      try { unlinkSync(`${dir}${dirSep}${name}`); } catch { /* 撤不掉也只是多一份副本 */ }
    }
    out.moved = [];
    out.failed = candidates.slice();
    return out;
  }
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  const legacy = `${dir}${dirSep}legacy-${stamp}`;
  let legacyOk = true;
  try {
    mkdirSync(legacy, { recursive: true });
    for (const name of copied) copyFileSync(`${homeBase}${homeSep}${name}`, `${legacy}${dirSep}${name}`);
  } catch {
    legacyOk = false;
  }
  if (!legacyOk) return out; // 留底失败：原地保留原件，下次启动会走 skipped
  out.legacyDir = legacy;
  for (const name of copied) {
    try {
      unlinkSync(`${homeBase}${homeSep}${name}`);
      out.moved.push(name);
    } catch {
      out.failed.push(name);
    }
  }
  return out;
}

/** 清扫写盘中断留下的孤儿临时文件（2026-11-02 第二十二轮）。
 *
 *  `writeJsonAtomic` 的临时名是唯一的（`<目标>.<pid>.<rand>.tmp`），正常路径被 rename 走掉；
 *  只有「写到一半进程被打断」（DSH 重启 / 崩溃 / 断电）才会留下 —— 实测目录里就躺着一个
 *  `balance-holidays.json.4188.k6q7ttac7vl.tmp`。它不会被读，但也没人删，于是永久占着目录。
 *
 *  两条安全线：
 *  1. **只删 `balance-` 前缀 + `.tmp` 结尾**，插件目录里其余东西一个字都不碰；
 *  2. **只删 mtime 超过 `TEMP_SWEEP_MIN_AGE_MS` 的** —— 正在写的那一个是毫秒级，
 *     阈值给 10 分钟，就算扫到自己头上也绝不可能误删。
 *  失败一律静默：这是保洁，不是功能，任何异常都不能影响余额显示。
 *  @returns {Promise<number>} 删掉几个（给测试/日志用）
 */
async function sweepStaleTempFiles(dir, now = Date.now()) {
  if (typeof dir !== "string" || dir === "") return 0;
  try {
    const { readdir, stat, unlink } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const names = await readdir(dir);
    let removed = 0;
    for (const name of names) {
      if (!name.startsWith("balance-")) continue;
      if (!name.endsWith(".tmp")) continue;
      const full = join(dir, name);
      try {
        const info = await stat(full);
        if (!info.isFile()) continue;
        if (now - info.mtimeMs < TEMP_SWEEP_MIN_AGE_MS) continue;
        await unlink(full);
        removed += 1;
      } catch {
        // 单个文件删不掉（被占用 / 权限）不影响其余文件
      }
    }
    return removed;
  } catch {
    return 0;
  }
}

/** 备份目录名必须是 `installLatestVersion` 造出来的那种：`<旧版本>-<毫秒时间戳>`。
 *  末段那个 13 位时间戳同时是「哪份更新」的唯一标识，排序、判龄都靠它。
 *  ⚠️ 字符类里必须带上 `+`：版本号可以带 build metadata（`2.1.8-rc+2`），漏了它
 *  这条正则就认不出自己的备份、于是一份都不裁（第一次跑验证就是这条红的）。 */
const UPDATE_BACKUP_NAME_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?-(\d{10,})$/;

/** 修剪自更新备份目录（2026-11-02 第二十三轮）。
 *
 *  背景：就地覆盖那条路每更新一次留一份 `<dshHome>/balance-update-backup/<旧版本>-<时间戳>/`
 *  （约 843 KB），原来**一份都不删**。开发装法（`file:` 声明）和「registry 装法但 pnpm 跑不起来」
 *  这两类用户会一直堆下去。
 *
 *  策略：**只留最近 `UPDATE_BACKUP_KEEP`（3）份，另外超过 `UPDATE_BACKUP_MAX_AGE_MS`（30 天）
 *  的一份不留**。3 份足够回滚，封顶约 2.5 MB。
 *
 *  五条安全线，缺一条都可能删错东西：
 *  1. **只认 `balance-update-backup/` 这个目录**，别处一律不碰（调用方只传 dshHome）；
 *  2. **只认自己造的名字**：`UPDATE_BACKUP_NAME_RE` 不匹配的一律跳过 —— 用户自己塞进去的东西、
 *     文件名、外来的 `other-<ts>` 都不动；
 *  3. **只删真目录**：`readdir` 报出来的必须 `isDirectory()`，`lstat` 还要再确认不是软链/联接；
 *  4. **刚写完的那份不许动**：mtime 在 `TEMP_SWEEP_MIN_AGE_MS`（10 分钟）以内的直接留 ——
 *     防并发与时钟偏差，正常路径下最新那份本来就排在第一位被保留；
 *  5. **失败一律静默**：删不掉（被占用 / 权限）只计数，不抛、不影响更新结果。
 *
 *  ⚠️ **只在更新全成功之后调用**（`installLatestVersion` 里 `failed.length === 0` 那个分支）：
 *  更新失败时这些旧备份才是救命的东西，一根汗毛都不许动。
 *  @param {string} homeDir dshHome（不是备份目录本身）
 *  @returns {Promise<{removed:number,kept:number,failed:number}>}
 */
async function pruneUpdateBackups(homeDir, now = Date.now()) {
  const result = { removed: 0, kept: 0, failed: 0 };
  if (typeof homeDir !== "string" || homeDir === "") return result;
  try {
    const { readdir, lstat, rm } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const backupDir = join(homeDir, "balance-update-backup");
    const entries = await readdir(backupDir, { withFileTypes: true });
    const backups = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue; // 文件、软链、联接一律跳过
      const matched = UPDATE_BACKUP_NAME_RE.exec(entry.name);
      if (!matched) continue;
      const at = Number(matched[1]);
      if (!Number.isFinite(at) || at <= 0) continue;
      backups.push({ name: entry.name, full: join(backupDir, entry.name), at });
    }
    // 新的在前：名字里的时间戳就是「哪一次更新」，与 mtime 无关（写文件会更新 mtime）
    backups.sort((a, b) => b.at - a.at);
    for (let index = 0; index < backups.length; index += 1) {
      const item = backups[index];
      const withinKeep = index < UPDATE_BACKUP_KEEP;
      const tooOld = now - item.at > UPDATE_BACKUP_MAX_AGE_MS;
      if (withinKeep && !tooOld) {
        result.kept += 1;
        continue;
      }
      try {
        const info = await lstat(item.full);
        if (!info.isDirectory() || info.isSymbolicLink()) {
          result.kept += 1;
          continue;
        }
        if (now - info.mtimeMs < TEMP_SWEEP_MIN_AGE_MS) {
          result.kept += 1;
          continue;
        }
        await rm(item.full, { recursive: true, force: true });
        result.removed += 1;
      } catch {
        result.failed += 1;
      }
    }
    return result;
  } catch {
    // 目录不存在（绝大多数用户：从没走过就地覆盖）或读不了 —— 什么都没做
    return result;
  }
}

/** 北京当日 0 点对应的真实时间戳（用 UTC 分量读北京日期，再减回去）。
 *  「今天」的分界线按北京时间算：用户看的是北京时间，跨天清理也必须跟着它走。 */
function beijingDayStart(now = Date.now()) {
  const bj = new Date(now + 8 * 60 * 60 * 1000);
  return Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate()) - 8 * 60 * 60 * 1000;
}

/** 读今日消耗快照；不存在 / 损坏 / 不是今天的都返回 null（调用方回退到现算）。 */
async function readTodaySnapshot(file) {
  if (file === "") return null;
  try {
    const { readFile } = await import("node:fs/promises");
    const parsed = JSON.parse(await readFile(file, "utf8"));
    if (parsed == null || typeof parsed !== "object") return null;
    // 口径版本不符就当作没有快照 → 走一次现算。见 TODAY_SNAPSHOT_VERSION。
    if (Number(parsed.v ?? 1) !== TODAY_SNAPSHOT_VERSION) return null;
    const date = typeof parsed.date === "string" ? parsed.date : "";
    if (date === "" || date !== beijingDayKey()) return null; // 昨天的快照一律不认
    const cost = Number(parsed.cost);
    const totalTokens = Number(parsed.totalTokens);
    // ⚠️ `bySession` 必须一起还原（2026-10-31 全量审查）。
    // 增量路径 updateTodayCostWithSession 的口径是「其余会话原样搬运上一次的 bySession，
    // 只把当前会话那一桶换掉」，它读的就是 base.bySession。快照里丢掉这个字段，
    // 冷启动第一次 ?session= 拿到的 base 就只有 {cost, totalTokens, sessions}，
    // bySession 变成空表 —— 重算出的今日总额 = 当前会话一个桶（实测 ¥16 直接塌成 ¥3.2），
    // 而且这个虚低的数还带着「非 partial」身份被 ?today=1 当定型值发给客户端，
    // 要等 45 秒后一次全量重算才纠正回来。症状就是「打开时数字先小后大」。
    const bySession = {};
    if (parsed.bySession != null && typeof parsed.bySession === "object") {
      for (const [key, rec] of Object.entries(parsed.bySession)) {
        if (typeof key !== "string" || key === "") continue;
        if (rec == null || typeof rec !== "object") continue;
        // 键归一化（2026-11-01 审计 P0-3）：旧快照里可能同时存在 `session-<uuid>`
        // 和裸 `<uuid>` 两种写法，直接搬进内存就会让同一个会话算两遍。
        // 归一到裸 UUID 后若撞键，按「当天只增不减」取较大值合并。
        const nkey = sessionIdKey(key);
        if (nkey === "") continue;
        const c = Number(rec.cost);
        const t = Number(rec.totalTokens);
        const cost = Number.isFinite(c) && c >= 0 ? c : 0;
        const totalTokens = Number.isFinite(t) && t >= 0 ? t : 0;
        const prev = bySession[nkey];
        bySession[nkey] =
          prev == null
            ? { cost, totalTokens }
            : { cost: Math.max(prev.cost, cost), totalTokens: Math.max(prev.totalTokens, totalTokens) };
      }
    }
    // ⚠️ 「cost 0 + 一个会话桶都没有」的快照**没有任何信息量**，一律当不存在（2026-11-02 第十八轮：
    // 「今日消耗怎么出现问题了」—— 界面长期显示「今日 ¥0.0000」）。成因：冷启动那一刻 DSH 自己的
    // 会话索引还没建好，`sessionController.list()` 返回空数组 → 全量扫描算出 0 → 因为
    // 「list 是空的不算可疑」就带着新鲜 `at` 落盘 → 此后每次启动都直接读这份 0。
    // 当不存在只会多跑一次 `list()`（没有候选就没有解压），不会拖慢冷启动。
    const sessionBuckets = Object.keys(bySession).length;
    const snapshotCost = Number.isFinite(cost) && cost >= 0 ? cost : 0;
    if (snapshotCost === 0 && sessionBuckets === 0) return null;
    // 快照里的 steps 是按**当时**的粒度切的。粒度改了以后直接按新粒度读会整体错位
    // （step=100 从第 100 分钟跑到第 300 分钟），比没有更糟。三条路：
    //   1. 粒度一致 → 原样用；
    //   2. 旧粒度更细且能整除（1 分钟 → 3 分钟）→ **合并**，无损，冷启动那一帧就是精确的；
    //      历史只有 1 分钟这一种粒度，所以缺 `stepMin` 的旧快照按 1 分钟算
    //      —— 不这么折的话升级后头 45 秒（直到全量重算写下新快照）曲线会退回整小时摊平；
    //   3. 其余（粒度更粗 / 除不尽）→ 整份丢掉，客户端退回整小时平摊（形状粗，位置不会错）。
    const snapshotSteps = (() => {
      if (!Array.isArray(parsed.steps)) return [];
      const srcMin = Number(parsed.stepMin) > 0 ? Number(parsed.stepMin) : 1;
      const rows = parsed.steps.filter((x) => x != null && typeof x === "object");
      if (srcMin === STEP_MINUTES) {
        return rows
          .map((x) => ({ step: Number(x.step) || 0, cost: Number(x.cost) || 0 }))
          .filter((x) => x.step >= 0 && x.step < STEPS_PER_DAY);
      }
      if (srcMin > 0 && STEP_MINUTES % srcMin === 0) {
        const factor = STEP_MINUTES / srcMin;
        const merged = new Map();
        for (const x of rows) {
          const at = Math.floor((Number(x.step) || 0) / factor);
          if (!(at >= 0 && at < STEPS_PER_DAY)) continue;
          merged.set(at, (merged.get(at) || 0) + (Number(x.cost) || 0));
        }
        return [...merged]
          .map(([step, cost]) => ({ step, cost }))
          .filter((x) => Math.abs(x.cost) >= 1e-9)
          .sort((a, b) => a.step - b.step);
      }
      return [];
    })();
    return {
      date,
      cost: snapshotCost,
      totalTokens: Number.isFinite(totalTokens) && totalTokens >= 0 ? totalTokens : 0,
      sessions: Number.isFinite(Number(parsed.sessions)) ? Number(parsed.sessions) : 0,
      at: Number.isFinite(Number(parsed.at)) ? Number(parsed.at) : 0,
      bySession,
      // ⚠️ `hourly` / `sessionTitles` 也必须还原：冷启动直接读快照出数，不重算，
      // 不还原的话「时段条」和「今日消耗」两个小窗在冷启动那一刻是空的，要等 45 秒重算才出现。
      // 两者都算「快照里没有旧值就补空」，旧快照（升级瞬间）读出来是空数组 / 空表，不报错。
      hourly: Array.isArray(parsed.hourly)
        ? parsed.hourly
            .filter((x) => x != null && typeof x === "object")
            .map((x) => ({
              hour: Number(x.hour) || 0,
              cost: Number(x.cost) || 0,
              tokens: Number(x.tokens) || 0,
            }))
        : [],
      // steps 同样要还原：冷启动直接读快照出数、不重算，
      // 不还原的话曲线在冷启动那一刻退回整小时平摊。
      // 旧快照（升级瞬间）里没这个字段，读出来是空数组，客户端退回平摊，不报错。
      // 粒度迁移（1 分钟 → 3 分钟）在 return 之前那段 snapshotSteps 里做完了。
      steps: snapshotSteps,
      // ⚠️ **必须跟着 steps 一起发**：上面已经把它换算成 STEP_MINUTES 粒度了，
      // 不发这个字段客户端就不知道单位 —— 3 分钟粒度的 step 0~116 会被当成「第 0~116 分钟」，
      // 一整天的消耗全挤进前两小时（2026-11-27：「好像在加载 导致全集在前面了」）。
      stepMin: STEP_MINUTES,
      sessionTitles:
        parsed.sessionTitles != null && typeof parsed.sessionTitles === "object" ? { ...parsed.sessionTitles } : {},
      // 父级映射（会话 → 项目目录）：「今日各对话花了多少」按它分组。
      // 丢了这个字段的后果比丢标题重一档 —— 面板会**先**平铺、等下一次全量重算
      // 再收进组里，看起来像「分组时有时无」。
      sessionParents:
        parsed.sessionParents != null && typeof parsed.sessionParents === "object" ? { ...parsed.sessionParents } : {},
      // ⚠️ 这四个标记必须一起还原（2026-11-11 用户：「怎么今日不一样」）。
      // 原来只还原前六项，于是读出来的快照永远带着 suspiciousEmpty=false / emptyListing=false /
      // skipped=0 —— 诊断里印「v=—　skipped=0」看着一切正常，实际可能被让路跳过过；
      // mergeTodayMax 合并出来的对象也不带这些标记，客户端那三处判定全部失效。
      v: TODAY_SNAPSHOT_VERSION,
      suspiciousEmpty: parsed.suspiciousEmpty === true,
      emptyListing: parsed.emptyListing === true,
      skipped: Number.isFinite(Number(parsed.skipped)) && Number(parsed.skipped) >= 0 ? Number(parsed.skipped) : 0,
      // ⚠️⚠️ **插件自耗与网页工具费也必须还原**（2026-11-27 复查实测，和 `stepMin` 同一种病）。
      // 快照文件里明明写着 pluginCost / pluginTokens / pluginCalls / webToolCost /
      // webSearchCalls / webFetchCalls（见 buildTodayCost 的落盘对象），但这里没还原 ——
      // 于是**缓存命中 / 冷启动那几次 ?today=1 返回的 today 里根本没有这些字段**：
      //   · 客户端 `Number(today.pluginCost) || 0` → 0 → 用量面板「插件同步」整行不渲染；
      //   · 副标题少了「+ 同步 ¥x」，累计和下面明细永远差一截，看着像「数据没跟上」；
      //   · 而 `cost` 里**已经含了这笔钱**（全量算的），差额没有任何一处能解释它。
      // 实测现场：连拉 4 次 ?today=1，#1~#3 缺字段、#4（45 秒过期后走全量）才有 ——
      // 典型「同一个接口两次返回结构不一样」。所以这里一个都不能漏。
      pluginCost: Number.isFinite(Number(parsed.pluginCost)) && Number(parsed.pluginCost) >= 0 ? Number(parsed.pluginCost) : 0,
      pluginTokens: Number.isFinite(Number(parsed.pluginTokens)) && Number(parsed.pluginTokens) >= 0 ? Number(parsed.pluginTokens) : 0,
      pluginCalls: Number.isFinite(Number(parsed.pluginCalls)) && Number(parsed.pluginCalls) >= 0 ? Number(parsed.pluginCalls) : 0,
      webToolCost: Number.isFinite(Number(parsed.webToolCost)) && Number(parsed.webToolCost) >= 0 ? Number(parsed.webToolCost) : 0,
      webSearchCalls: Number.isFinite(Number(parsed.webSearchCalls)) && Number(parsed.webSearchCalls) >= 0 ? Number(parsed.webSearchCalls) : 0,
      webFetchCalls: Number.isFinite(Number(parsed.webFetchCalls)) && Number(parsed.webFetchCalls) >= 0 ? Number(parsed.webFetchCalls) : 0,
    };
  } catch {
    return null;
  }
}

async function writeJsonAtomic(file, value) {
  if (file === "") return;
  const { mkdir, writeFile, rename } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  await mkdir(dirname(file), { recursive: true });
  // ⚠️ 临时名必须唯一（2026-10-31 第二十二轮审计）：固定 `.tmp` 时两次并发写会互相截断，
  // rename 也可能报 ENOENT。saveCalendarCache 早就改成唯一名了，这里跟上。
  const tmp = file + "." + process.pid + "." + Math.random().toString(36).slice(2) + ".tmp";
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tmp, file);
}

async function writeTodaySnapshot(file, snapshot) {
  // ⚠️ **增量结果绝不落盘**（`provisional` 由 updateTodayCostWithSession 打上）。
  // 增量是「旧基线 + 当前对话那一桶」的临时视图，比全量扫描多出一点（实测 +0.211），
  // 一旦写进快照，下次冷启动就会先显示这个虚高的数、随后被补拉的精算值「缩水」
  // （2026-10-31：「打开加载完显示17.几 下一秒变成16.几，而且每次打开还不一样」）。
  // 快照必须只由全量扫描（buildTodayCost）写入 —— 它是唯一权威口径。
  if (snapshot != null && typeof snapshot === "object" && snapshot.provisional === true) return;
  await writeJsonAtomic(file, snapshot);
}

/** 已结算的历史日消耗：{ "YYYY-MM-DD": { cost, totalTokens } }。
 *  只保留最近 STATS_DAYS 天，超出直接丢——统计弹窗最多就看 90 天。 */
async function readDailySettled(file) {
  if (file === "") return {};
  try {
    const { readFile } = await import("node:fs/promises");
    const parsed = JSON.parse(await readFile(file, "utf8"));
    if (parsed == null || typeof parsed !== "object") return {};
    const out = {};
    for (const [date, rec] of Object.entries(parsed)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      if (rec == null || typeof rec !== "object") continue;
      const cost = Number(rec.cost);
      const totalTokens = Number(rec.totalTokens);
      out[date] = {
        cost: Number.isFinite(cost) && cost >= 0 ? cost : 0,
        totalTokens: Number.isFinite(totalTokens) && totalTokens >= 0 ? totalTokens : 0,
      };
    }
    return out;
  } catch {
    return {};
  }
}

async function writeDailySettled(file, map) {
  const keep = new Set(recentDayKeys(STATS_DAYS));
  const pruned = {};
  for (const [date, rec] of Object.entries(map)) {
    if (keep.has(date)) pruned[date] = rec;
  }
  await writeJsonAtomic(file, pruned);
  return pruned;
}

/** 跨天清理：把昨天（及更早）的快照结算进 dailySettled，然后让今天的快照归零。
 *  按日期取**较大值**合并——统计本身会重扫会话算历史，若把快照值全额加进去
 *  就重复计数了；取 max 既保住「强制退出时还没落盘的那段增量」，又不会翻倍。
 *  @returns {Promise<{settled:boolean, date:string}>} */
async function settleStaleTodaySnapshot(ctx) {
  const snapshotFile = siblingFilePath(ctx, TODAY_SNAPSHOT_FILENAME);
  const settledFile = siblingFilePath(ctx, DAILY_SETTLED_FILENAME);
  if (snapshotFile === "") return { settled: false, date: "" };
  let raw = null;
  try {
    const { readFile } = await import("node:fs/promises");
    raw = JSON.parse(await readFile(snapshotFile, "utf8"));
  } catch {
    return { settled: false, date: "" }; // 没有快照 = 没什么可结算
  }
  const date = raw != null && typeof raw === "object" && typeof raw.date === "string" ? raw.date : "";
  if (date === "" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { settled: false, date: "" };
  // 口径版本不符的快照不许结算进历史（见 TODAY_SNAPSHOT_VERSION）：它可能是重复计费的脏数，
  // 一旦并进 balance-daily-settled.json 就永久污染那一天的统计。
  if (Number(raw.v ?? 1) !== TODAY_SNAPSHOT_VERSION) return { settled: false, date };
  const today = beijingDayKey();
  if (date === today) return { settled: false, date }; // 还是今天，不用结算
  const cost = Number(raw.cost);
  const totalTokens = Number(raw.totalTokens);
  const map = await readDailySettled(settledFile);
  const prev = map[date] ?? { cost: 0, totalTokens: 0 };
  map[date] = {
    cost: Math.max(prev.cost, Number.isFinite(cost) && cost > 0 ? cost : 0),
    totalTokens: Math.max(prev.totalTokens, Number.isFinite(totalTokens) && totalTokens > 0 ? totalTokens : 0),
  };
  // ⚠️ 写失败就不许删快照（2026-10-31 审计 L2）：原来 catch 完照删，
  // 那一份昨天（含强制退出前还没落盘的部分）就那么没了 —— 统计面板永远补不回来。
  // 留着它下次启动会再结算一次，重复结算由 writeDailySettled 的取较大值保证不会翻倍。
  try {
    await writeDailySettled(settledFile, map);
  } catch {
    // 结算写失败也不能挡住今天的显示，下次启动会再试；快照保留
    return { settled: false, date };
  }
  // 删掉旧快照，今天的从 0 重新累积（用户要求：第二天打开直接就是 0）
  try {
    const { unlink } = await import("node:fs/promises");
    await unlink(snapshotFile);
  } catch {
    // ignore
  }
  return { settled: true, date };
}

/** 读设置文件；不存在 / JSON 损坏 / 无权限一律返回 null（调用方保持默认值）。
 *  额外做一件事：老版本写下的文件里没有 showSidebarEntry 这个键，
 *  读到这种「升级前」的文件时把侧边栏入口强制打开一次，让用户第一次升级后
 *  能在左侧导航看到新入口（用户要求：第一次更新的用户强制显示在侧边栏）。
 *  之后再关掉就按用户的选择来，不会反复弹回来。 */
async function readSettingsFile(file) {
  if (file === "") return null;
  try {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(file, "utf8");
    const parsed = JSON.parse(text);
    const settings = normalizeSettings(parsed);
    if (parsed == null || typeof parsed !== "object" || !("showSidebarEntry" in parsed)) {
      settings.showSidebarEntry = true;
    }
    // entrySeen 不按版本强制：文件里没写 true 的旧用户（升级上来的）
    // 读出来就是未读，红点 + NEW 会提示他「这版加了新东西」。
    return settings;
  } catch (error) {
    // 文件不存在 = 全新安装，这里不能当「未读」处理（否则新用户一装就看到一堆 NEW，
    // 对他来说每一项都是新的，标 NEW 毫无信息量）。用字符串标记区分于「读失败」。
    if (error && error.code === "ENOENT") return "missing";
    // **JSON 坏了 / 读不动：绝不能静默降级成默认值然后把它写回去**（用户 2026-10-31：
    // 「这些设置保存到用户配置文件里，不要每次更新都改回去」）。原文件先另存一份
    // `.corrupt-<时间戳>`，调用方拿到 "corrupt" 后禁止自动写盘 —— 用户的配置留在磁盘上，
    // 任何时候都能找回，而不是被一份出厂默认值覆盖掉。
    try {
      const { rename } = await import("node:fs/promises");
      await rename(file, `${file}.corrupt-${Date.now()}`);
    } catch {
      // 连改名都失败（权限/占用）：至少不让调用方写盘
    }
    return "corrupt";
  }
}

/** 写设置文件：先写临时文件再改名，避免写一半把配置写坏。
 *  写之前把上一份留成 `.bak` —— 任何一次写盘出问题，用户的配置都还在。 */
async function writeSettingsFile(file, settings) {
  if (file === "") throw new Error("无法定位 DeepSeek Harness 配置目录");
  const { mkdir, writeFile, rename, copyFile } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  await mkdir(dirname(file), { recursive: true });
  try {
    await copyFile(file, `${file}.bak`);
  } catch {
    // 首次写盘（还没有原文件）：没有可备份的东西，继续
  }
  // 唯一临时名：并发写（设置卡片连点保存）时固定 `.tmp` 会互相截断。
  const tmp = file + "." + process.pid + "." + Math.random().toString(36).slice(2) + ".tmp";
  await writeFile(tmp, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  await rename(tmp, file);
}

/** 读 HTTP 请求体（限制大小，避免被超大 body 拖垮）。 */
function readRequestBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("请求体过大"));
        if (typeof req.destroy === "function") req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
    // 客户端中途断开时既没有 end 也没有 error（2026-10-31 审计 L9）：
    // Promise 永不 settle，await 它的 handler 就一直挂着、连接和内存都不释放。
    req.on("close", () => reject(new Error("连接已关闭")));
  });
}

function beijingDayKey(timeMs = Date.now()) {
  return new Date(Number(timeMs) + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// ───────────────────────── 插件自耗账本 ─────────────────────────
// 价格同步 / 节假日同步走的是插件**自己**发的模型调用，那些 token 不在任何会话的事件流里，
// 所以「今日消耗」原来完全看不见它们（用户 2026-11-26：「同步的消耗同步到当日的消费里」）。
// 这里单独记一份当日累计，buildTodayCost 把它并进今日总额。
//
// 口径：
//  - **只留当天**。跨天直接覆盖，不保留历史 —— 历史结算由 balance-daily-settled.json 负责，
//    这里只是「今天还欠着多少没算进今日」。
//  - 金额口径 = makeUsage() 的 costCny（基础价，不含峰谷倍率）。同步发生在当下，
//    真要按峰谷算就得记每次调用的时刻，得不偿失；而且差额是分位数级，宁可少算不多算。
//  - 落盘失败只影响「重启后还看得见」，不影响本次进程内的显示。
const PLUGIN_SPEND_FILE = "balance-plugin-spend.json";
let pluginSpendState = {
  date: "",
  costCny: 0,
  inputTokens: 0,
  outputTokens: 0,
  calls: 0,
  at: 0,
  loaded: false,
};
let pluginSpendWritePending = null;
/** 记完一笔账后要求「今日缓存立刻作废」的回调，由 apply 注册。
 *  为什么要有这个桥：笔记账的 notePluginSpend 是顶层函数，碰不到 apply 作用域里的
 *  todayState；而「同步刚花掉的 token」如果等今日缓存自然过期（45 秒）才出现，
 *  用户看到的就是「插件同步的更新速度有延迟」（2026-11-27 反馈，两次）。
 *  解绑在 dispose 里做 —— 热重载后旧闭包里的 todayState 已经是废对象。 */
let pluginSpendListener = null;
/** 日历表被同步改过时回调 apply 里那段（module 级函数碰不到 apply 的 todayState / statsCache）。
 *  为什么需要它：同步会改变某天算高峰还是空闲，而「今日消耗」与统计面板是按缓存 + 落盘快照给的。
 *  免费模式（拉 CDN）不花 token，走不到 pluginSpendListener 那条路，于是改完之后数字还是旧口径；
 *  模型模式虽然会因「插件自耗」顺带作废一次，但那是副作用，不该靠它。 */
let calendarChangedListener = null;

function pluginSpendFilePath(ctx) {
  // 2026-11-27：跟着设置文件进 `<dshHome>/balance-dsh/`（原来拼在 home 根）。
  return siblingFilePath(ctx, PLUGIN_SPEND_FILE);
}

/** 冷启动读一次。读坏 / 跨天 / 文件不存在都当空账，绝不 throw。 */
async function loadPluginSpend(ctx) {
  if (pluginSpendState.loaded) return pluginSpendState;
  pluginSpendState.loaded = true;
  const file = pluginSpendFilePath(ctx);
  if (file === "") return pluginSpendState;
  try {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(file, "utf8");
    const parsed = JSON.parse(text);
    // 只认当天的账：跨天（或时钟被调）一律丢弃，不然昨天的同步费会算进今天。
    if (parsed != null && typeof parsed === "object" && parsed.date === beijingDayKey()) {
      pluginSpendState = {
        date: parsed.date,
        costCny: Number(parsed.costCny) || 0,
        inputTokens: Number(parsed.inputTokens) || 0,
        outputTokens: Number(parsed.outputTokens) || 0,
        calls: Number(parsed.calls) || 0,
        at: Number(parsed.at) || 0,
        loaded: true,
      };
    }
  } catch {
    // 不存在 / 坏了 / 没权限：当空账
  }
  return pluginSpendState;
}

/** 记一笔插件自耗（同步成功后调用）。同步累加，落盘不阻塞调用方。 */
function notePluginSpend(ctx, usage, label) {
  if (usage == null) return;
  const cost = Number(usage.costCny ?? 0);
  const inTok = Number(usage.inputTokens ?? 0);
  const outTok = Number(usage.outputTokens ?? 0);
  const calls = Number(usage.calls ?? 1) || 1;
  if (!Number.isFinite(cost) && !Number.isFinite(inTok) && !Number.isFinite(outTok)) return;
  const key = beijingDayKey();
  if (pluginSpendState.date !== key) {
    // 跨天：整本换新，昨天的数不进今天
    pluginSpendState = { date: key, costCny: 0, inputTokens: 0, outputTokens: 0, calls: 0, at: 0, loaded: true };
  }
  pluginSpendState.costCny = Math.round((pluginSpendState.costCny + (Number.isFinite(cost) ? cost : 0)) * 1e6) / 1e6;
  pluginSpendState.inputTokens += Number.isFinite(inTok) ? inTok : 0;
  pluginSpendState.outputTokens += Number.isFinite(outTok) ? outTok : 0;
  pluginSpendState.calls += calls;
  pluginSpendState.at = Date.now();
  if (label) pluginSpendState.lastLabel = String(label).slice(0, 40);
  // 内存账已经变了 → 今日缓存立刻作废，下一次 ?today=1 就把这笔算进去。
  // ⚠️ 必须放在下面「拿不到 dshHome 就 return」之前：那种情况内存里也有账，
  // 只是不落盘，界面照样该马上看到。
  if (typeof pluginSpendListener === "function") {
    try {
      pluginSpendListener();
    } catch {
      // 作废失败不影响记账，最多回到「等缓存过期」的老行为
    }
  }
  // 落盘串行化：写盘期间又来一笔就排队，避免两路 writeJsonAtomic 交替 rename
  const file = pluginSpendFilePath(ctx);
  if (file === "") return;
  const snapshot = {
    date: pluginSpendState.date,
    costCny: pluginSpendState.costCny,
    inputTokens: pluginSpendState.inputTokens,
    outputTokens: pluginSpendState.outputTokens,
    calls: pluginSpendState.calls,
    at: pluginSpendState.at,
    lastLabel: pluginSpendState.lastLabel ?? "",
  };
  pluginSpendWritePending = (pluginSpendWritePending ?? Promise.resolve())
    .then(() => writeJsonAtomic(file, snapshot))
    .catch(() => {
      // 落盘失败只影响重启后还看得见，不影响内存里的账
    });
}

/** 今天这一笔插件自耗（没有就是全 0）。 */
function pluginSpendToday() {
  if (pluginSpendState.date !== beijingDayKey()) {
    return { costCny: 0, inputTokens: 0, outputTokens: 0, calls: 0, lastLabel: "" };
  }
  return {
    costCny: pluginSpendState.costCny,
    inputTokens: pluginSpendState.inputTokens,
    outputTokens: pluginSpendState.outputTokens,
    calls: pluginSpendState.calls,
    lastLabel: pluginSpendState.lastLabel ?? "",
  };
}

function emptyTokenBucket() {
  return { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
}

function addTokenUsage(target, usage) {
  target.inputTokens += usage.inputTokens ?? 0;
  target.outputTokens += usage.outputTokens ?? 0;
  target.cacheReadTokens += usage.cacheReadTokens ?? 0;
  target.cacheWriteTokens += usage.cacheWriteTokens ?? 0;
}

function tokenTotal(usage) {
  return usage.inputTokens + usage.outputTokens + usage.cacheReadTokens + usage.cacheWriteTokens;
}

/** 取（或建）某天的统计桶。 */
function ensureDay(days, key) {
  let day = days.get(key);
  if (day == null) {
    day = {
      date: key,
      ...emptyTokenBucket(),
      totalTokens: 0,
      cost: 0,
      sessionIds: new Set(),
      // 按会话拆分（sessionId -> { cost, totalTokens }）：供「今日消耗」复用
      // ?session= 请求里已经解压好的事件、做实时刷新，避免为了某个会话再解一次。
      bySession: new Map(),
      // 按小时拆分（0~23 -> { cost, totalTokens }）：供「时段条」那条余额时间线用。
      // 只在 buildTodayCost 里读（统计面板不需要），所以不落进统计响应。
      byHour: new Map(),
      // 按 5 分钟段拆分（0~287 -> { cost, totalTokens }）：曲线上的点按**钱真正发生的时刻**落位，
      // 不再把整小时的量平均摊到 12 段（2026-11-27 用户：「有的时候不用平摊 比如 我很长时间没用
      // 但是在 10:11 分产生消耗 就要指定在这个时间段」）。
      // 和 byHour 一样只在 buildTodayCost 里读，统计面板不需要。
      byStep: new Map(),
      // —— 以下为细分维度，供统计面板展示；不改动上方总额口径 ——
      byModel: new Map(), // modelKey -> { model, tokens..., totalTokens, cost }
      peak: emptyTokenBucket(),
      offpeak: emptyTokenBucket(),
      peakCost: 0,
      offpeakCost: 0,
      // 网页搜索 / 抓取的工具调用次数与按次费用（官方 ¥5/千次，2026-11-01 起计费）
      webSearchCalls: 0,
      webFetchCalls: 0,
      // 走「旧版 Messages 搜索」的搜索次数（2026-11-19 起）：这部分**不按次收费**，
      // 只用于展示与核对，不计入 webSearchBillable / webSearchCost。
      webSearchLlm: 0,
      webSearchBillable: 0,
      webFetchBillable: 0,
      webSearchCost: 0,
      webFetchCost: 0,
    };
    days.set(key, day);
  }
  return day;
}

/** 把一笔费用记到「属于哪个会话」的桶，供「今日消耗」按会话拆分做实时刷新。
 *  没有 sessionId（老调用方）就跳过，不影响总额。
 *  ⚠️ 键一律走 `sessionIdKey()` 归一化成裸 UUID（2026-11-01 审计 P0-3）：
 *  全量扫描那条路径的 id 来自会话列表（新版是裸 UUID，旧版是 `session-<uuid>`），
 *  增量路径原来写的是 `session-<uuid>` —— 两种形态并存时同一个会话在表里占两个键，
 *  求和直接把它算两遍（实测 10.04 → 20.08）。 */
function addDaySessionCost(day, sessionId, cost, tokens) {
  const key = sessionIdKey(sessionId);
  if (key === "") return;
  let rec = day.bySession.get(key);
  if (rec == null) {
    rec = { cost: 0, totalTokens: 0 };
    day.bySession.set(key, rec);
  }
  rec.cost += cost;
  rec.totalTokens += tokens;
}

/** 把一笔费用记到「发生在哪个小时」的桶，供时段条那条余额时间线用。
 *  小时按**北京时间**算（与 `beijingDayKey` 同一套偏移），0~23。
 *  和 bySession 一样，键是「这一天的第几小时」—— day 对象本身已经按天分开了，不用带日期。 */
function addDayHourCost(day, timeMs, cost, tokens) {
  const t = Number(timeMs);
  if (!Number.isFinite(t) || t <= 0) return;
  const hour = new Date(t + 8 * 60 * 60 * 1000).getUTCHours();
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return;
  let rec = day.byHour.get(hour);
  if (rec == null) {
    rec = { cost: 0, totalTokens: 0 };
    day.byHour.set(hour, rec);
  }
  rec.cost += Number(cost) || 0;
  rec.totalTokens += Number(tokens) || 0;
}

/** 把一笔费用记到「发生在当天第几格」，供曲线按真实时刻落位。
 *  和 byHour 的区别：byHour 只有 24 个桶，画曲线时只能把整小时量摊成 STEPS_PER_HOUR 段；
 *  这里保留分钟级粒度，10:11 花的钱就落在 10:11 那一格，其余时段是平的。
 *  ⚠️ 段号按**北京时间**算，与 beijingDayKey / addDayHourCost 同一套偏移。
 *
 *  ⚠️ 2026-11-27 粒度 1 → 3 分钟（用户：「改成3分钟粒度吧 减轻性能开销」）。
 *  真正的开销在客户端折线点数（1441 → 481，SVG path 短 2/3），不是服务端这几个 Map 项。
 *  代价是落位精度从 1 分钟降到 3 分钟：10:11 的钱落在 10:09~10:12 那一格。
 *  **改这个值等于改快照格式** —— 必须同时改 readTodaySnapshot 里的 `stepMin` 校验，
 *  否则旧快照会被按新粒度读成三倍错位（step=100 从 100 分钟变成 300 分钟）。 */
const STEP_MINUTES = 3;
const STEPS_PER_HOUR = 60 / STEP_MINUTES;
const STEPS_PER_DAY = 24 * STEPS_PER_HOUR;

function addDayStepCost(day, timeMs, cost, tokens) {
  const t = Number(timeMs);
  if (!Number.isFinite(t) || t <= 0) return;
  const d = new Date(t + 8 * 60 * 60 * 1000);
  const step = d.getUTCHours() * STEPS_PER_HOUR + Math.floor(d.getUTCMinutes() / STEP_MINUTES);
  if (!Number.isFinite(step) || step < 0 || step > STEPS_PER_DAY - 1) return;
  let rec = day.byStep.get(step);
  if (rec == null) {
    rec = { cost: 0, totalTokens: 0 };
    day.byStep.set(step, rec);
  }
  rec.cost += Number(cost) || 0;
  rec.totalTokens += Number(tokens) || 0;
}

/** 增量结果的短期缓存：同一会话在 600 ms 内重复问，直接返回上次算好的结果。
 *
 *  `?session=` 每轮对话会被问**两次** —— 一次给 `resolveSessionModel` 解析模型、一次给
 * `fetchSessionUsage` 拉 usage，打的是同一个 URL。服务端没必要把整份
 * `collectDailyUsage`（对 40 MB 会话是好几遍全量事件遍历）跑两遍。600 ms 足够覆盖这两次
 * 请求的间隔，又短到用户感知不到「今日金额没跟上」。
 *
 *  Map 上限 64：今天动过的会话不可能比这多到离谱，超了直接整体丢弃（重建成本极低）。 */
const todayIncrementCache = new Map();
// 1500ms 是**实测标定值**（2026-10-31 审计 L8 核实）：模型解析和 usage 拉取打的是同一个 URL，
// 两趟之间通常差几百毫秒；早期注释里写的 600ms 会让第二趟必然落空、白跑一遍整会话遍历。
// 改这个值等于改「重复请求复用窗口」，属行为参数，别随手调。
const TODAY_INCREMENT_TTL_MS = 1500;

/** 用「单个会话的实时事件」增量更新今日消耗，**完全不扫描其他会话**。
 *
 *  用户 2026-10-31 明确要求：「本对话消耗只扫对应对话的，其他对话别扫描」。
 *  原来 `?session=` 会把 today 整份重算 —— 列一遍今天动过的所有会话、逐个遍历它们的
 *  事件数组。主会话 40 MB / 两万帧时，这一趟就是几百毫秒的同步 CPU；插件和 DSH 同进程，
 *  于是对话一推进界面就掉帧、聊天里的图片解码也跟着排队。
 *
 *  这里改成：其余会话的贡献**原样搬运**上一次算好的结果，只把当前会话那一桶换成刚算
 *  出来的值。复杂度从 O(今天所有会话的事件总数) 降到 O(当前会话的事件数)。
 *
 *  返回 null 表示「没法增量」（今天还没算过 / 快照是昨天的），调用方回退到完整路径 ——
 *  那种情况一天只发生一次（冷启动、刚跨天），代价可以接受。
 *
 *  @returns {Promise<object|null>} 与 buildTodayCost 同形状 */
async function updateTodayCostWithSession(ctx, config, state, sessionId, events, precomputed = null) {
  // `events` 为 null 但给了 `precomputed`（聚合缓存里的按日桶）时，不必解压整份会话
  // 也能算出「今天这一桶」—— 指纹一致就说明那份桶与重新遍历的结果逐位相等。
  // 两者都没有就没有增量可言，交给上层回退。
  if (typeof sessionId !== "string" || sessionId === "") return null;
  if (!Array.isArray(events) && (precomputed == null || typeof precomputed !== "object")) return null;
  const now = Date.now();
  const todayKey = beijingDayKey(now);
  // ⚠️ **键必须和全量扫描那条路径同一个口径**（2026-11-01 审计 P0-3）。
  // 原来这里写 `session-<uuid>`、全量扫描写列表原样 id（新版 DSH 是裸 UUID），
  // 两种形态并存 → 同一会话在 bySession 里占两个键 → 求和算两遍（实测 10.04 → 20.08）。
  // 现在两条路径都走 sessionIdKey()（裸 UUID），旧快照在 readTodaySnapshot 里也一并归一化。
  const sessionKey = sessionIdKey(sessionId);
  if (sessionKey === "") return null;
  const base = state.cache.value ?? (await readTodaySnapshot(state.snapshotFile));
  if (base == null || base.date !== todayKey) return null;
  // 基线里没有 bySession 就**根本没有增量可言**：下面那套「其余会话原样搬运」全靠它，
  // 空表算出来的总额只剩当前会话一个桶，是个远低于真实值的假数。
  // 旧版本写下的快照就长这样（readTodaySnapshot 以前不还原这个字段），所以这里必须挡一道，
  // 让它返回 null 回退到完整重算 —— 一天只多算一次，比显示一个错数字便宜得多。
  // ⚠️ 空表也必须挡（2026-10-31 审计 NEW-1）：上面 readTodaySnapshot 现在
  // **无条件**构造 bySession = {}，而 {} 是 object，只判类型的闸门永远不会触发 ——
  // 旧版快照（没有这个字段）就会被当成合法基线，增量把空表当基线去搬运，
  // 今日总额塌成只剩当前会话一个桶（就是注释里那个 16 元塌成 3.2）。
  // 还会被当成非 partial 发给客户端，于是「打开时先小后大」换个入口又复发。
  if (base.bySession == null || typeof base.bySession !== "object") return null;
  // ⚠️ 空表不再一刀拒绝（2026-11-19 实测，用户：「跨天清零之后 继续工作就不计费了 啥意思」）。
  //
  // 上面那条「旧版快照空表会塌成 16→3.2」的前提**已经不存在了**：
  // `readTodaySnapshot` 现在先挡 `Number(parsed.v ?? 1) !== TODAY_SNAPSHOT_VERSION` 和
  // `date !== beijingDayKey()`，两条都过了才会返回对象，而返回值里 `v` 恒为当前版本 ——
  // 所以能走到这里的 base **一定是可信的今天的快照**，空表只可能是「今天真的还没有别的会话」。
  //
  // 而跨天后的头几十分钟正是这种情况：今天的会话都还没落盘，全量扫描走持久化
  // 也算出 `{cost:0, sessions:0, bySession:{}}`。此时当前会话就是今天唯一的消耗，
  // 「总额只剩当前会话一个桶」**恰恰是正确答案**。
  // 原来这一行 `return null` 让 `?session=` 整天不带 today，客户端手上再没有任何东西能把
  // 新值送进来（`?today=1` 走持久化、读不到未落盘的当前会话），界面就一直 ¥0.00 ——
  // 钱在花、数字不动，正是用户看到的现象。
  //
  // 保留上面那条判类型（字段缺失是真问题）；空表放行。
  // 若今天稍后真的出现了别的会话，下一次全量重算会把它们补进 bySession，
  // 且客户端与 mergeTodayMax 都是「只增不减」，不会因此往回退。
  // 同一会话 600 ms 内重复问（模型解析 + usage 拉取打的是同一个 URL）直接复用上次结果，
  // 省掉一遍整会话事件遍历。必须在 collectDailyUsage 之前短路，否则等于没省。
  const cachedIncrement = todayIncrementCache.get(sessionKey);
  // 缓存必须绑定基线对象本身（2026-10-31 审计 M1）：
  // 快照回填 / 全量重算会把 state.cache.value 换成另一个对象，
  // 标准只看 TTL 的话，这 1.5 秒内仍会返回按旧基线算的整份总额，今日数字往回跳一下。
  // 用引用相等做版本戳最廉价。
  if (cachedIncrement != null && cachedIncrement.base === base && now - cachedIncrement.at < TODAY_INCREMENT_TTL_MS) {
    return cachedIncrement.value;
  }
  const local = new Map();
  let localCost = 0;
  let localTokens = 0;
  if (Array.isArray(events)) {
    collectDailyUsage(
      events,
      config,
      detectModel({ requestHeader: () => void 0, requestContext: () => void 0, events }),
      beijingDayStart(now),
      local,
      sessionId,
    );
    // 取本地这一桶也必须用归一化键（addDaySessionCost 内部也是归一化后写的）
    const localRec = local.get(todayKey)?.bySession?.get(sessionKey);
    localCost = Number(localRec?.cost ?? 0);
    localTokens = Number(localRec?.totalTokens ?? 0);
  } else {
    // 聚合缓存路径：桶是那次解压时按同一个 collectDailyUsage 算出来的。
    // 缓存窗口覆盖最近 STATS_DAYS 天，所以「今天没有这一项」= 今天确实没消耗（记 0），
    // 不是「没算过」——下面的 max(prev, next) 保证不会把已有数字冲小。
    const rec = precomputed[todayKey];
    localCost = Number(rec?.cost ?? 0);
    localTokens = Number(rec?.totalTokens ?? 0);
    if (!Number.isFinite(localCost)) localCost = 0;
    if (!Number.isFinite(localTokens)) localTokens = 0;
  }
  // 会话标题：当前会话从**它自己的事件流**里挖（2026-11-28 用户：「对话名称加载速度也有点慢」）。
  // 原来这张表整份从基线继承，于是新对话第一次花钱那一拍：bySession 已经有它了，
  // sessionTitles 里却什么都没有 → 客户端只能显示「（未命名会话）」，
  // 一直到下一次全量重算（最长 45 秒）读盘才补上名字。而 `events` 里就带着 session/title，
  // 一条正则都不用多花。⚠️ 必须用原始 events（未切 seed 前缀），切过就把 title 切没了。
  const nextTitles = { ...(base.sessionTitles ?? {}) };
  if (Array.isArray(events) && (nextTitles[sessionKey] == null || nextTitles[sessionKey] === "")) {
    const quickTitle = pickSessionTitle(null, events);
    if (quickTitle !== "") nextTitles[sessionKey] = quickTitle;
  }
  const bySession = { ...(base.bySession ?? {}) };
  // ⚠️ 桶只能往大走（2026-10-31 第二十二轮审计）：`events` 可能是被
  // SESSION_REREAD_MIN_MS 节流后的**旧数组**（`?session=` 4 秒内复用上一份），
  // 直接覆盖会让今日金额往回跳（实测 0.168 → 0.112），而且这个较小的 provisional
  // 值还会写进 state.cache.value。当天消耗只增不减，取较大者即可。
  const prevRec = bySession[sessionKey];
  bySession[sessionKey] = {
    cost: Math.max(Number(prevRec?.cost ?? 0), localCost),
    totalTokens: Math.max(Number(prevRec?.totalTokens ?? 0), localTokens),
  };
  // 子代理会话不单独占一栏：并进父会话再汇总（见 foldSubagentSessionsIntoParents）
  await foldSubagentSessionsIntoParents(ctx, bySession);
  let cost = 0;
  let totalTokens = 0;
  let sessions = 0;
  for (const rec of Object.values(bySession)) {
    cost += Number(rec?.cost ?? 0);
    totalTokens += Number(rec?.totalTokens ?? 0);
    sessions += 1;
  }
  // ⚠️ 增量路径同样要并进插件自耗：`?session=` 每 600ms 回来的今日值会盖掉缓存，
  // 不带的话「今日」会在同步前后跳一下（先少一截、下次全量又补回来）。
  const plugin = pluginSpendToday();
  const pluginCost = Math.round((Number(plugin.costCny) || 0) * 1e6) / 1e6;
  const pluginTokens = (Number(plugin.inputTokens) || 0) + (Number(plugin.outputTokens) || 0);
  const value = {
    date: todayKey,
    cost: Math.round((cost + pluginCost) * 1e6) / 1e6,
    totalTokens: totalTokens + pluginTokens,
    sessions,
    bySession,
    pluginCost,
    pluginTokens,
    pluginCalls: Number(plugin.calls) || 0,
    // ⚠️ 小时桶 / 标题表**从基线原样继承**，增量这条路径不重算它们：
    // 增量手里只有「当前会话今天这一桶」，拿不到分小时的时刻分布；硬造会让曲线在
    // 每次 ?session= （流式时 600ms 一次）都跳一下。下一次全量重算（最长 45 秒）会把
    // 当前会话的新增按小时补进去 —— 曲线晚几十秒，但绝不会抖。
    hourly: Array.isArray(base.hourly) ? base.hourly : [],
    // ⚠️ steps 也必须继承（2026-11-27 用户：「还是每5分钟的采样」）。
    // 增量这条路径每 600ms 就回一次（?session= 流式时），它构造的对象会直接写进
    // state.cache.value；原来只搬了 hourly、没搬 steps，于是缓存里的今日值永远缺 steps，
    // 客户端 hasStepData 恒为 false → 退回按小时的 12 段平摊 → 看起来还是 5 分钟粒度。
    steps: Array.isArray(base.steps) ? base.steps : [],
    // ⚠️ 粒度**必须跟 steps 一起继承**。这条路径每 600ms（?session= 流式时）就回一次、
    // 并且直接写进 state.cache.value —— 漏发 `stepMin` 的话客户端只能按 1 分钟读，
    // 3 分钟粒度的 step 0~116 就成了「第 0~116 分钟」，一整天的钱全挤进前两小时，
    // 曲线陡升后拉成一条平线（2026-11-27 用户：「好像在加载 导致全集在前面了」）。
    // 基线没有（旧快照 / 老对象）就按当前服务端的粒度兜底 —— 上面那两行 steps 也来自基线，
    // 基线没有 steps 时这里是空数组，粒度填什么都不影响结果。
    stepMin: Number(base.stepMin) > 0 ? Number(base.stepMin) : STEP_MINUTES,
    sessionTitles: nextTitles,
    // 父级映射同样从基线继承：增量这条路径每 600ms 就回一次，现场扫目录等于
    // 每 600ms 跑 50 次 readdir —— 分组信息不会在几秒内变，跟着基线走就行。
    sessionParents:
      base.sessionParents != null && typeof base.sessionParents === "object" ? base.sessionParents : {},
    // ⚠️ **网页工具三项也必须继承**（2026-11-27 复查实测）。上面已经继承了 pluginCost 那三项，
    // 唯独漏了 webToolCost / webSearchCalls / webFetchCalls —— 而这条路径每 600ms 就把结果写进
    // `state.cache.value`，于是紧接着的 `?today=1` 命中缓存、返回的 today 里没有这三个字段：
    //   · 用量面板的「网页工具」行整行不渲染（`Number(undefined) || 0` → 0）；
    //   · 副标题少「+ 工具 ¥x」，累计和明细差一截。
    // 钱本身没漏（web 费已经算在各会话的桶里），丢的是**单独展示那一行**。
    // 和 `stepMin` 那次同一种病：每个字段都必须由三条构造 today 的路径各自发一遍。
    webToolCost: Number(base.webToolCost) >= 0 && Number.isFinite(Number(base.webToolCost)) ? Number(base.webToolCost) : 0,
    webSearchCalls: Number(base.webSearchCalls) >= 0 && Number.isFinite(Number(base.webSearchCalls)) ? Number(base.webSearchCalls) : 0,
    webFetchCalls: Number(base.webFetchCalls) >= 0 && Number.isFinite(Number(base.webFetchCalls)) ? Number(base.webFetchCalls) : 0,
    provisional: true,
  };
  // 只更新值、不动过期时间：增量的可信度取决于基线，基线多旧它就多旧。
  // 让原来的 staleMs 正常触发一次完整重算，把其他会话的过时数字纠正回来。
  // ⚠️ `spendAt` 也**不在这里动**：增量的 pluginCost 是从基线继承的，
  // 账本版本号必须跟着基线走。写成「当前账本」会让 spendDirty 误判为干净，
  // 同步后照样命中缓存、拿旧 pluginCost 出去（2026-11-27 那轮就是栽在这类继承上）。
  state.cache.value = value;
  if (todayIncrementCache.size >= 64) todayIncrementCache.clear();
  todayIncrementCache.set(sessionKey, { at: now, base, value });
  return value;
}

/** 按北京时间把一个会话的最终 assistant/message usage 聚合到每日统计。 */
function collectDailyUsage(events, config, fallbackModel, cutoffMs, days, sessionId) {
  const switches = collectModelSwitches(events);
  const starts = stepStartTimes(events);
  const fallback = fallbackModel || "deepseek-v4-flash";
  const latestByStep = new Map();
  for (const event of events ?? []) {
    if (event.type !== "assistant/message") continue;
    const usage = event.data?.usage;
    const turn = event.data?.turn;
    const step = event.data?.step;
    if (usage == null || turn == null || step == null) continue;
    // 与 sumEventsUsage 同口径：按"请求发起时刻"归属日期与峰谷，拿不到才回退完成时刻
    // ⚠️ 完成时刻缺失时也必须回退到「现在」，不能回退 0（2026-11-01 审计 P1-3）：
    // `?? Number(event.time ?? 0)` 会得到 1970 年，被下面的 cutoffMs 一刀滤掉 ——
    // 同一份事件在 sumEventsUsage 里（那里回退 Date.now()）算得出钱、今日却算 0。
    latestByStep.set(`${turn}/${step}`, {
      usage,
      time: starts.get(`${turn}/${step}`) ?? Number(event.time ?? Date.now()),
    });
  }
  // ⚠️ 上下文压缩的用量同样要进今日账（与 sumEventsUsage 里那段是同一件事）：
  // `compaction/summary` 有 turn、**没有 step**，上面那个循环会整条跳过；
  // 2026-11-28 实测当天 4 次压缩约 ¥0.50，原来全部漏算。
  // 它确实会推高那个时刻的消耗，所以照常进 day.cost / hourly / steps。
  for (const event of events ?? []) {
    if (event.type !== "compaction/summary") continue;
    const usage = event.data?.usage;
    if (usage === void 0 || usage === null) continue;
    const time = Number(event.time ?? Date.now());
    const id = event.data?.compactionId;
    latestByStep.set(`compaction/${id ?? time}`, { usage, time, model: event.data?.model });
  }
  // 网页搜索 / 抓取：按调用发生的北京日期归日，金额按官方「每千次 ¥5」、且只在
  // 2026-11-01 00:00（北京）之后计费。tool/call 与 tool/result 配对 + isError 过滤同 webToolUsage。
  //
  // ⚠️ 2026-11-19（DSH 0.2.2-rc.4 起）：走「旧版 Messages 搜索」的 `web_search` **不按次收费**
  // （官方 README：「no per-search charge，成本是那一次模型调用的 token」）。
  // 判据是 `web/deepseek-search-llm-request` 事件 —— 每次走 Messages 搜索的搜索都追加一条。
  // 这里先按天统计该事件的条数作为「抵扣额度」，累加时优先用掉额度、额度用尽的才计次费。
  const llmBudget = new Map(); // 北京日期 -> 还能抵扣几次
  for (const event of events ?? []) {
    if (event.type !== "web/deepseek-search-llm-request") continue;
    const time = Number(event.time ?? 0);
    if (!Number.isFinite(time) || time < cutoffMs) continue;
    if (time < WEB_TOOL_BILLING_START) continue;
    const k = beijingDayKey(time);
    llmBudget.set(k, (llmBudget.get(k) ?? 0) + 1);
  }
  const webCalls = new Map(); // callId -> { name, time }
  for (const event of events ?? []) {
    if (event.type !== "tool/call") continue;
    const name = event.data?.name;
    if (name !== "web_search" && name !== "web_fetch") continue;
    const time = Number(event.time ?? 0);
    const id = event.data?.callId;
    if (!Number.isFinite(time) || time < cutoffMs) continue;
    if (id === void 0 || id === null) continue;
    webCalls.set(String(id), { name, time });
  }
  if (webCalls.size > 0) {
    const seen = new Set();
    for (const event of events ?? []) {
      if (event.type !== "tool/result") continue;
      const id = event.data?.toolCallId ?? event.data?.message?.toolCallId;
      const key = id === void 0 || id === null ? "" : String(id);
      const call = webCalls.get(key);
      if (call === void 0 || seen.has(key)) continue;
      seen.add(key);
      if (event.data?.message?.isError === true) continue;
      const dayKey = beijingDayKey(call.time);
      const day = ensureDay(days, dayKey);
      const billable = call.time >= WEB_TOOL_BILLING_START;
      if (call.name === "web_search") {
        day.webSearchCalls += 1;
        // webSearchLlm 记录的是「这一天的搜索里有几次拿到了 llm-request 证据」。
        const left = llmBudget.get(dayKey) ?? 0;
        const viaMessages = left > 0;
        if (viaMessages) llmBudget.set(dayKey, left - 1);
        day.webSearchLlm += viaMessages ? 1 : 0;
        // 判断链条，从硬到软（与 webToolUsage 同口径）：
        //   1. 还有 llm-request 额度 → 确定走服务端搜索 → 不计次
        //   2. 额度用完但模型是 DeepSeek 路由 → DSH 默认走服务端搜索 → 不计次（兜底）
        //   3. 额度用完且模型非 DeepSeek → 确定走独立 Search API → 按 ¥5/千次
        if (billable && !viaMessages && isSearchApiRoute(modelRouteAt(switches, call.time))) {
          day.webSearchBillable += 1;
          day.webSearchCost += WEB_TOOL_PRICE_PER_CALL;
          day.cost += WEB_TOOL_PRICE_PER_CALL;
          addDaySessionCost(day, sessionId, WEB_TOOL_PRICE_PER_CALL, 0);
          addDayHourCost(day, call.time, WEB_TOOL_PRICE_PER_CALL, 0);
          addDayStepCost(day, call.time, WEB_TOOL_PRICE_PER_CALL, 0);
        }
      } else {
        day.webFetchCalls += 1;
        if (billable) {
          day.webFetchBillable += 1;
          // fetch 单价是 0（见 WEB_FETCH_PRICE_PER_CALL 的注释），这里保留累加以便
          // 统计面板仍能看到「抓取了几次」，但金额不进 day.cost。
          day.webFetchCost += WEB_FETCH_PRICE_PER_CALL;
          day.cost += WEB_FETCH_PRICE_PER_CALL;
          if (WEB_FETCH_PRICE_PER_CALL > 0) {
            addDaySessionCost(day, sessionId, WEB_FETCH_PRICE_PER_CALL, 0);
            addDayHourCost(day, call.time, WEB_FETCH_PRICE_PER_CALL, 0);
          }
        }
      }
      day.sessionIds.add(sessionId);
    }
  }
  for (const { usage, time, model: explicitModel } of latestByStep.values()) {
    if (!Number.isFinite(time) || time < cutoffMs) continue;
    const day = ensureDay(days, beijingDayKey(time));
    // 压缩事件自带 model；assistant/message 那条链路没有，才按模型切换点反推
    const model = explicitModel || modelAtTime(switches, time) || fallback;
    const isPeak = isPeakAt(time, config);
    // 分时段精确计费：高峰桶按高峰价（= 目录价 ×2）、空闲桶按目录价
    const bucket = { peak: emptyTokenBucket(), offpeak: emptyTokenBucket() };
    addTokenUsage(isPeak ? bucket.peak : bucket.offpeak, usage);
    const era = pricingEraAt(time, config);
  const stepCost = estimateCost(bucket, catalogPricing(config, model, era), peakMultiplierOf(config, era));

    addTokenUsage(day, usage);
    const tokens = tokenTotal({
      inputTokens: usage.inputTokens ?? 0,
      outputTokens: usage.outputTokens ?? 0,
      cacheReadTokens: usage.cacheReadTokens ?? 0,
      cacheWriteTokens: usage.cacheWriteTokens ?? 0,
    });
    day.totalTokens += tokens;
    day.cost += stepCost;
    day.sessionIds.add(sessionId);
    addDaySessionCost(day, sessionId, stepCost, tokens);
    addDayHourCost(day, time, stepCost, tokens);
    addDayStepCost(day, time, stepCost, tokens);

    // 高峰 / 空闲拆分（token 与费用）
    addTokenUsage(isPeak ? day.peak : day.offpeak, usage);
    if (isPeak) day.peakCost += stepCost;
    else day.offpeakCost += stepCost;

    // 按模型拆分：复用同一步的 stepCost，保证各模型费用之和 = day.cost
    const mk = modelKey(model) || "deepseek-v4-flash";
    let entry = day.byModel.get(mk);
    if (entry == null) {
      entry = { model: mk, ...emptyTokenBucket(), totalTokens: 0, cost: 0 };
      day.byModel.set(mk, entry);
    }
    addTokenUsage(entry, usage);
    entry.totalTokens += tokens;
    entry.cost += stepCost;
  }
}

function recentDayKeys(days, now = Date.now()) {
  const result = [];
  const beijingNow = now + 8 * 60 * 60 * 1000;
  const current = new Date(beijingNow);
  current.setUTCHours(0, 0, 0, 0);
  for (let offset = days - 1; offset >= 0; offset--) {
    result.push(new Date(current.getTime() - offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  }
  return result;
}

/** 只算「今天」的消耗总额，供余额行上方的 meta 行用。
 *  与 buildUsageStats 的区别：只扫 updatedAt 落在今天的会话，通常只有几个。
 *  @param {{ sessionId?: string, events?: unknown[] }} [reuse] 调用方已持有的会话事件，
 *         命中时不再为它解压一遍（?session= 请求靠这个实现「零额外成本」的实时刷新）。
 *  @returns {Promise<{ cost:number, totalTokens:number, sessions:number, bySession:object }>} */
/** 把 `day.byHour` 摊平成 24 格数组，供时段条那条余额时间线用。
 *  `cost` 是这一小时**花掉的钱**（不是余额）；`tokens` 是这一小时的 token 总量。
 *  缺的小时补 0 —— 前端画曲线时不用再对齐下标。 */
/** 从 day.byStep 抽出**非零**的 5 分钟段，给曲线按真实时刻落位。
 *  只发非零段：一天 288 段里通常只有个位数有消耗，全发会让响应大一倍还没人看。 */
function buildStepSlots(day) {
  const out = [];
  const map = day?.byStep;
  if (map == null || typeof map.get !== "function") return out;
  for (const [step, rec] of map) {
    const cost = Math.round((Number(rec?.cost) || 0) * 1e6) / 1e6;
    if (Math.abs(cost) < 1e-9) continue;
    out.push({ step, cost });
  }
  out.sort((a, b) => a.step - b.step);
  return out;
}

function buildHourlySlots(day) {
  const out = [];
  for (let h = 0; h < 24; h += 1) {
    const rec = day?.byHour?.get?.(h) ?? null;
    out.push({
      hour: h,
      cost: Math.round((Number(rec?.cost) || 0) * 1e6) / 1e6,
      tokens: Number(rec?.totalTokens) || 0,
    });
  }
  return out;
}

/** 从会话元数据里挖标题。DSH 各版本放的位置不一样，按可能性从高到低试：
 *   · `meta.rows.title.val`  ← 项目缓存 json 里实测就是这个（`{version,record:{rows:{title:{ver,seq,val}}}}`）
 *   · `meta.title` / `meta.header.title` / `meta.displayTitle`
 *   · 事件流里的 `session/title`（有的版本 title 只以事件形式存在）
 *  取不到就返回空串 —— 它只影响显示名，绝不影响金额。 */
function pickSessionTitle(meta, events) {
  const pick = (v) => (typeof v === "string" && v.trim() !== "" ? v.trim().slice(0, 80) : "");
  if (meta != null && typeof meta === "object") {
    // 项目缓存那条最深：rows.title.val
    const deep = meta.rows != null && meta.rows.title != null ? pick(meta.rows.title.val) : "";
    if (deep !== "") return deep;
    // 也有的版本把 rows 包在 record 下
    const deep2 = meta.record != null && meta.record.rows != null && meta.record.rows.title != null
      ? pick(meta.record.rows.title.val)
      : "";
    if (deep2 !== "") return deep2;
    const flat = pick(meta.title) || pick(meta.displayTitle) || pick(meta.name);
    if (flat !== "") return flat;
    const hdr = meta.header != null && typeof meta.header === "object" ? (pick(meta.header.title) || pick(meta.header.displayTitle)) : "";
    if (hdr !== "") return hdr;
    const ident = meta.identity != null && typeof meta.identity === "object" ? pick(meta.identity.title) : "";
    if (ident !== "") return ident;
  }
  // 兜底：扫事件流里的 session/title（取最后一条，与 DSH 投影同 fold）
  if (Array.isArray(events)) {
    for (let i = events.length - 1; i >= 0; i -= 1) {
      const ev = events[i];
      if (ev == null || ev.type !== "session/title") continue;
      const t = pick(ev.data != null ? ev.data.title : "");
      if (t !== "") return t;
    }
  }
  return "";
}

/** 会话 → 父级（会话文件所在的项目目录），用于「今日各对话花了多少」那张小窗的分组。
 *
 *  磁盘布局是 `<dshHome>/sessions/<项目目录>/session-<uuid>/session.v*.jsonl.zstd`，
 *  「父级」就是中间那一层 —— 同一父级的会话在面板里收进一个可折叠的组
 *  （2026-11-27 用户：「如果父级是一样的 添加一个展开和收起的栏」）。
 *
 *  ⚠️ 只 `readdir` 两层，**不读任何文件**：25 个项目目录、每个再列一次，量级 <10ms，
 *     而且只在全量重算时跑（`?session=` 那条增量路径直接继承基线）。
 *  ⚠️ 取不到就返回空表 —— 分组是展示增强，缺了照常平铺，**绝不影响金额**。 */
/** 路径分隔符：Windows 的 home 里含 `\` 且不含 `/` 时用反斜杠，其余用正斜杠。 */
function pathSepOf(p) {
  return p.includes("\\") && !p.includes("/") ? "\\" : "/";
}

/** 几个可能的 `<dshHome>/sessions` 目录，按可信度排序。
 *
 *  为什么要多个：`dshHomeDir(ctx)` 先探 `dshHomePath`（0.3.0 里那不是服务、探测恒空，
 *  只是留着兼容旧版），拿不到才退回 env / USERPROFILE —— 定位可能偏，所以按候选逐个试。
 *  ⚠️ 2026-11-27 实测：重启后 `sessionParents` 依然是 `{}`，界面上「今日各对话」完全不分组。
 *  磁盘上 `<home>/sessions/<项目目录>/<会话>` 明明齐全，而 `dshHomeDir` 给的值拼出来的目录
 *  读不出东西。与其继续猜那个服务返回什么形状，不如**按候选逐个试**：哪个目录下真能列出
 *  `<项目>/<会话>` 就用哪个。全都不行才放弃 —— 分组是纯展示，缺了不影响金额。 */
function sessionRootCandidates(ctx) {
  const join = (base, ...rest) => {
    const sep = pathSepOf(base);
    return [base.replace(/[\\/]+$/, ""), ...rest].join(sep);
  };
  const out = [];
  const push = (v) => {
    if (typeof v !== "string" || v.trim() === "") return;
    const t = v.trim();
    if (!out.includes(t)) out.push(t);
  };
  const home = dshHomeDir(ctx);
  if (home !== "") push(join(home, "sessions"));
  // `os.homedir()` 比 `process.env.USERPROFILE` 可靠：Electron 主进程的 env 偶尔被裁剪，
  // 而 homedir() 走的是系统 API。两个都试，去重。
  try {
    const h = homedir();
    if (typeof h === "string" && h !== "") push(join(h, ".dsh", "sessions"));
  } catch {
    /* 拿不到 homedir 就只靠 env */
  }
  const profile = process.env.USERPROFILE || process.env.HOME || "";
  if (profile !== "") push(join(profile, ".dsh", "sessions"));
  const appData = process.env.APPDATA || "";
  if (appData !== "") push(join(appData, "dsh", "sessions"));
  return out;
}

// ── 磁盘兜底：插件自己解 session.v4.jsonl.zstd ────────────────────────────────
// 为什么需要（2026-11-28）：sessionController.inspect / sessionQuery.observeSession
// 这些服务路**只认「可见会话」**，子代理会话（subagent /
// workflow / 团队 teammate）一条都读不出来 —— 磁盘上实测 94 个带 usage 的
// assistant/message，服务全返回空，于是 subagentUsage.totalTokens 恒 0、
// 客户端 hasSubagent 判假、「子代理」三行整段不渲染。
//
// ⚠️ 文件是**多帧** zstd：Node 的 zstdDecompressSync 只解第一帧（解出来 1 行，
// 看着像「这个会话没有任何事件」），必须按魔数 28 B5 2F FD 扫帧起点逐个解。
// zstd 解压器用**动态 import + 懒探测**：旧 Node 没有 zstdDecompressSync 时
// 只降级磁盘兜底这一条，绝不能拖垮插件加载（DSH 兼容铁律 1）。
const ZSTD_FRAME_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
const SESSION_FILE_CACHE_MAX = 256;
/** 裸会话 id → 绝对路径；"" 表示确认找不到（同样缓存，免得每轮重扫目录）。 */
const sessionFileCache = new Map();
let zstdDecompressor = null;
let zstdProbed = false;

async function getZstdDecompressor() {
  if (zstdProbed) return zstdDecompressor;
  zstdProbed = true;
  const pick = (mod) =>
    mod != null && typeof mod.zstdDecompressSync === "function" ? mod.zstdDecompressSync : null;
  try {
    zstdDecompressor = pick(await import("node:zlib"));
  } catch {
    zstdDecompressor = null;
  }
  // ⚠️ 宿主把 ESM 动态 import 打包/stub 掉时上面会拿到 null（2026-11-28 排查子代理恒 0 时加的）。
  // 退回 CJS require 再试一次 —— 两路都拿不到才真正降级，绝不因此拖垮插件加载。
  if (zstdDecompressor == null) {
    try {
      const { createRequire } = await import("node:module");
      zstdDecompressor = pick(createRequire(import.meta.url)("node:zlib"));
    } catch {
      zstdDecompressor = null;
    }
  }
  return zstdDecompressor;
}

/** 子会话与根会话的目录名不同（裸 id / session-<id>），两种都试。 */
function locateSessionFile(ctx, sessionId) {
  const bare = sessionIdKey(sessionId);
  if (bare === "") return "";
  const cached = sessionFileCache.get(bare);
  if (cached !== undefined) return cached;
  let found = "";
  for (const root of sessionRootCandidates(ctx)) {
    const sep = pathSepOf(root);
    let groups = null;
    try {
      groups = readdirSync(root);
    } catch {
      groups = null;
    }
    if (groups == null) continue;
    for (const group of groups) {
      for (const dirName of [bare, "session-" + bare]) {
        const dir = root + sep + group + sep + dirName;
        for (const fileName of ["session.v4.jsonl.zstd", "session.v4.jsonl"]) {
          const full = dir + sep + fileName;
          try {
            if (statSync(full).isFile()) {
              found = full;
              break;
            }
          } catch {
            // 不存在，试下一个
          }
        }
        if (found !== "") break;
      }
      if (found !== "") break;
    }
    if (found !== "") break;
  }
  if (sessionFileCache.size >= SESSION_FILE_CACHE_MAX) sessionFileCache.clear();
  sessionFileCache.set(bare, found);
  return found;
}

/** 按**文件 mtime** 找出今天动过的会话 id。
 *
 *  ⚠️ 为什么不能只信 `sessionController.list()`（2026-11-28 用户：「刚刚这个对话的消耗哪去了」）：
 *  现场 `session-9c5c34d4-…/session.v4.jsonl.zstd` 的 mtime 是 22:20:41（刚刚还在写），
 *  今天确实花了 ¥0.2643，但 list() 给它的 `updatedAt` 是旧的 —— 于是被 buildTodayCost 里
 *  那句 `at >= dayStart` 过滤掉，全量扫描算出 7 条；那一拍总额还涨了（别的会话在花），
 *  `regressed` 判成"没退化"，7 条直接覆盖了 8 条快照，这条对话的消耗就永久消失了。
 *  磁盘 mtime 是**事实**，list() 的 updatedAt 是 DSH 的口径，两者取并集才不丢。
 *  成本：一次 readdir（每个项目目录）+ 每个会话一两次 stat，几十次系统调用，可忽略。 */
function sessionsTouchedSince(ctx, sinceMs) {
  const out = [];
  if (!Number.isFinite(sinceMs) || sinceMs <= 0) return out;
  for (const root of sessionRootCandidates(ctx)) {
    const sep = pathSepOf(root);
    let groups = null;
    try {
      groups = readdirSync(root);
    } catch {
      groups = null;
    }
    if (groups == null) continue;
    for (const group of groups) {
      let entries = null;
      try {
        entries = readdirSync(root + sep + group);
      } catch {
        entries = null;
      }
      if (entries == null) continue;
      for (const dirName of entries) {
        for (const fileName of ["session.v4.jsonl.zstd", "session.v4.jsonl"]) {
          let st = null;
          try {
            st = statSync(root + sep + group + sep + dirName + sep + fileName);
          } catch {
            st = null;
          }
          if (st == null || st.isFile() !== true) continue;
          if (Number(st.mtimeMs) >= sinceMs) {
            const id = sessionIdKey(dirName);
            if (id !== "") out.push(id);
          }
          break;
        }
      }
    }
  }
  return out;
}

/** 多帧 zstd / 明文 jsonl → 事件数组（逐行 parse，坏行跳过）。 */
function decodeSessionFile(buf, isZstd, decompress) {
  const parse = (text) => {
    const out = [];
    for (const line of text.split("\n")) {
      if (line.trim() === "") continue;
      try {
        out.push(JSON.parse(line));
      } catch {
        // 坏行跳过：一行解析失败不该让整个会话读不出来
      }
    }
    return out;
  };
  if (!isZstd || typeof decompress !== "function") return parse(buf.toString("utf8"));
  const parts = [];
  let at = 0;
  while (at + 4 <= buf.length) {
    const start = buf.indexOf(ZSTD_FRAME_MAGIC, at);
    if (start < 0) break;
    let stop = buf.indexOf(ZSTD_FRAME_MAGIC, start + 4);
    if (stop < 0) stop = buf.length;
    try {
      parts.push(decompress(buf.subarray(start, stop)).toString("utf8"));
    } catch {
      // 坏帧跳过，继续扫下一帧
    }
    at = stop;
  }
  return parse(parts.join(""));
}

/** 直接读磁盘上的会话；拿不到返回 null（调用方按「读不出来」处理，绝不造假 0）。 */
// 「这条路解盘读不出今天的消耗」的结论缓存（2026-11-29 定位到 2.9 秒元凶）。
// 现场：`session-be620d7b` 51.78 MB，DSH 会话服务对它返回空事件（服务只认已加载的
// 会话），于是 `needDisk` 每轮都成立 → 每轮 `readFileSync` 51.78 MB + 解压 2.9 秒，
// 而它今天其实一分钱没花。`backfillTouchedSessions` 那边早有类似跳过，worker 漏了。
// ⚠️ 判据必须是 **mtime**：文件没被写过 → 今天不可能有新事件 → 这轮可以直接跳过。
// 只要 mtime 变了（哪怕只是追加一行）就重读，所以不会漏掉「刚开始花钱」。
// ⚠️ 只存结论（mtime + 哪一天），**不存事件** —— 51 MB 解出来两百多 MB，存不了几个。
const diskNoTodayCache = new Map();
const DISK_NOTODAY_MAX = 64;

// 会话文件当前的 mtime（毫秒）；定位不到返回 0。
function sessionFileMtime(ctx, sessionId) {
  try {
    const file = locateSessionFile(ctx, sessionId);
    if (file === "") return 0;
    const st = statSync(file);
    return st != null && st.isFile() === true ? Number(st.mtimeMs) || 0 : 0;
  } catch {
    return 0;
  }
}

async function readSessionFromDisk(ctx, sessionId) {
  const file = locateSessionFile(ctx, sessionId);
  if (file === "") return null;
  const isZstd = /\.zstd$/i.test(file);
  const decompress = isZstd ? await getZstdDecompressor() : null;
  if (isZstd && decompress == null) return null;
  try {
    const buf = readFileSync(file);
    const events = decodeSessionFile(buf, isZstd, decompress);
    if (events.length === 0) return null;
    // 首行是会话头（{type:"session", createdAt, parentSession, isSeeded…}），
    // ownEventsOf 判 fork 前缀就靠它；它本身不是事件，不能混进 events。
    const first = events[0];
    const meta = first != null && first.type === "session" ? first : null;
    return { meta, events: meta == null ? events : events.slice(1) };
  } catch {
    return null;
  }
}

/** 上一次扫描的落点，只给诊断用（`?diag=1` 里能看出实际命中的是哪个候选目录）。 */
let sessionParentsState = { root: "", tried: [] };

/** 读 DSH 的工作区表，建「会话 → 工作区」映射。
 *
 *  `workspace.json` 里每条是 `{ path, title, sessionIds, ... }`，**title 才是 DSH 界面上
 *  显示的项目名**（用户改过名就体现在这里）；而 sessions 下的目录名只是路径压平后的产物，
 *  两边经常对不上。实测：title 是 `other` 的那个工作区，path 是 `...\DSHCode\Client`，
 *  浮窗里一直显示成 `Client` —— 用户看到的就是「这俩名字怎么不一样」。
 *
 *  读不到（文件不存在 / 版本变了 / JSON 坏了）就返回空表，调用方原样退回目录名尾段；
 *  分组是展示层的东西，不能因为这个文件读不了就整块消失。
 */
function readWorkspaceTitles(ctx) {
  const out = new Map();
  try {
    const home = dshHomeDir(ctx);
    if (typeof home !== "string" || home === "") return out;
    const sep = pathSepOf(home);
    const parsed = JSON.parse(readFileSync(home + sep + "storages" + sep + "workspace.json", "utf8"));
    const table = parsed != null && parsed.tables != null ? parsed.tables.workspaces : null;
    if (table == null || typeof table !== "object") return out;
    const list = Array.isArray(table) ? table : Object.values(table);
    for (const w of list) {
      if (w == null || typeof w !== "object") continue;
      const title = typeof w.title === "string" ? w.title.trim() : "";
      const dir = typeof w.path === "string" ? w.path.replace(/[\\/]+$/, "") : "";
      if (title === "" && dir === "") continue;
      const ids = Array.isArray(w.sessionIds) ? w.sessionIds : [];
      for (const rawId of ids) {
        const key = sessionIdKey(String(rawId));
        if (key === "") continue;
        out.set(key, { title, path: dir });
      }
    }
  } catch {
    // 静默降级：交给调用方用目录名
  }
  return out;
}

function collectSessionParents(ctx) {
  const tried = [];
  // 工作区标题表：一次读取，供下面所有候选根复用（10 KB，跟着全量重算走，可忽略）。
  const wsTitles = readWorkspaceTitles(ctx);
  for (const root of sessionRootCandidates(ctx)) {
    let projects;
    try {
      projects = readdirSync(root, { withFileTypes: true });
    } catch (err) {
      tried.push(`${root}: ${err && err.code ? err.code : "ERR"}`);
      continue;
    }
    const sep = pathSepOf(root);
    const found = {};
    for (const proj of projects) {
      if (proj == null || typeof proj.isDirectory !== "function" || !proj.isDirectory()) continue;
      let kids;
      try {
        kids = readdirSync(`${root}${sep}${proj.name}`, { withFileTypes: true });
      } catch {
        continue;   // 单个项目目录读不了不影响其他项目
      }
      for (const kid of kids) {
        if (kid == null || typeof kid.isDirectory !== "function" || !kid.isDirectory()) continue;
        // 会话目录名两种形态都见过：裸 UUID 和 `session-<uuid>`，`sessionIdKey` 统一成裸 UUID。
        const key = sessionIdKey(kid.name);
        if (key === "") continue;
        const ws = wsTitles.get(key);
        if (ws !== undefined) {
          // key 跟着工作区走，不再跟着目录名：改过名之后旧目录还留在 sessions 里，
          // 两批会话否则会被拆成两格同名（2026-11-28 用户：「这俩格对话怎么名称一样」）。
          found[key] = {
            key: ws.path !== "" ? "ws:" + ws.path : proj.name,
            label: ws.title !== "" ? ws.title : projectLabel(proj.name),
          };
        } else {
          found[key] = { key: proj.name, label: projectLabel(proj.name) };
        }
      }
    }
    const n = Object.keys(found).length;
    tried.push(`${root}: ${projects.length} 个项目 / ${n} 个会话`);
    if (n > 0) {
      sessionParentsState = { root, tried };
      return found;
    }
  }
  sessionParentsState = { root: "", tried };
  return {};
}

/** 把「空父级表」补成真的现扫结果 —— 对外返回前的最后一道。
 *
 *  ⚠️ 2026-11-27 真踩：`?diag=1` 里调 `collectSessionParents` 明明拿到「25 个项目 / 75 个会话」，
 *  可磁盘上 `balance-today.json` 的 `sessionParents` 现场就是 `{}`（字段在、0 条、`at` 是刚写的），
 *  于是每次 `?today=1` 读快照 → 空表 → 面板永远平铺，重算也救不回来
 *  （`mergeTodayMax` 走「较大 cost」那一支时直接用 next 的空表盖掉 prev 的好表）。
 *  同一个函数、同一个 ctx，在两个调用点结果不同，进程外没法再往下证实。
 *  所以不赌它：**所有对外返回的路由都过这一道**，空就现扫（两层 readdir，<10ms），有值原样放过。
 *  补上之后会就地写回对象，缓存里那份也跟着有，下一次命中缓存不必再扫。
 */
function ensureSessionParents(ctx, value) {
  if (value == null || typeof value !== "object") return value;
  const map = value.sessionParents;
  if (map != null && typeof map === "object" && Object.keys(map).length > 0) return value;
  let fresh = {};
  try {
    fresh = collectSessionParents(ctx);
  } catch {
    return value;   // 补不上就保持原样，这活儿绝不能拖垮请求
  }
  if (Object.keys(fresh).length > 0) value.sessionParents = fresh;
  return value;
}

/** 项目目录名 → 可读标签。
 *
 *  DSH 把绝对路径压平成一个目录名：`--C-Users-RANNIST-Desktop-DSHCode-Plugins-balance--`，
 *  非字母数字的字符编成 `~XXXX`（UTF-16 码点，实测 `~0020`=空格、`~526F~672C`=副本）。
 *  这里先把 `~XXXX` 解回字面量，再**只取最后一段**当显示名 ——
 *  整条 `C:\Users\…\Plugins\balance` 在 300px 宽的小窗里放不下。
 *  ⚠️ `-` 是 DSH 压平时用的分隔符，原路径里本来就有 `-` 时会分不清（`my-proj` → `my\proj`）：
 *     只取最后一段，最坏情况是显示成路径尾段，不会影响金额或分组。 */
function projectLabel(dirName) {
  if (typeof dirName !== "string" || dirName === "") return "";
  const core = dirName.replace(/^--/, "").replace(/--$/, "");
  const text = core.replace(/~([0-9A-Fa-f]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  const parts = text.split("-").filter((seg) => seg.trim() !== "");
  return parts.length > 0 ? parts[parts.length - 1].trim() : text.trim();
}

async function buildTodayCost(ctx, config, reuse = null, dayStartOverride = null, keepIds = null) {  const getService = typeof ctx.get === "function" ? ctx.get.bind(ctx) : null;
  const controller = getService?.("sessionController");
  const persistence = getService?.("sessionPersistence");
  const now = Date.now();
  // 分段计时（2026-11-29 用户：「你查一下」那 2.8 秒花在哪）。
  // 只在正式的今日重算里记（dayStartOverride === null），跨天补账那次不覆盖它。
  const timing = [];
  const mark = (name) => { if (dayStartOverride === null) timing.push([name, Date.now()]); };
  mark("start");
  // ⚠️ `dayStartOverride`（2026-11-19 起）：让同一个函数能算**指定某一天**的账。
  // 目前唯一用途是「跨天补账」—— 结算用的是最后一版快照，快照写入有间隔，
  // 跨天前最后几十秒的消耗两边都没记（实测 11-18 差 0.1607）。
  // 不传时行为与原来逐位相同（`?? beijingDayStart(now)`）。
  // ⚠️ 插件自耗账本必须在**任何**读到它的地方之前落地。
  // 原来只有 apply 里那条 runQuietly 会 await loadPluginSpend，而它是异步的 ——
  // 重启后 DSH 往往先被打开面板、先来一发 ?today=1，此时账本还停在初始的
  // {date:"", costCny:0}，pluginSpendToday() 判 date 不相符 → 返回 0 →
  // 「插件同步」那一行凭空消失，等下一次请求（45 秒缓存过期后）才冒回来。
  // 用户看到的就是「刚刚显示了，重启之后又没了」（2026-11-27）。
  // loadPluginSpend 内部用 loaded 去重，多次调用只会真读一次盘。
  await loadPluginSpend(ctx);
  const dayStart = dayStartOverride ?? beijingDayStart(now);
  // key 必须落在「dayStart 那一天的北京日期」上：取那天的正午最稳（不受 23:59:59 边界影响）
  const todayKey = dayStartOverride === null ? beijingDayKey(now) : beijingDayKey(dayStart + 12 * 3600000);
  // ⚠️ 会话时间戳单位不保证是毫秒（2026-10-31：「怎么变成0了」）。
  // `controller.list()` 的 updatedAt 有可能是**秒**，而 dayStart 是毫秒 ——
  // `x.at >= dayStart` 就永远为假，今天动过的会话被整批滤掉，daily 为空，
  // 于是算出 cost:0 并把 0 落进快照，界面显示 ¥0.0000。
  // stats 那条路径只拿 sessionId、不比较时间，所以它一直是好的
  // （实测同刻 stats 里 10-31 有 15.13），这就是当时唯一的差异点。
  // 归一化：小于 1e11 的一律当秒。1e11 ms ≈ 1973 年，1e11 s 远在未来，分界安全。
  const toMs = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n < 1e11 ? n * 1000 : n;
  };
  // 只挑今天动过的会话
  let candidates = [];
  let listedCount = 0;
  if (typeof controller?.list === "function") {
    const listed = await controller.list({});
    const items = Array.isArray(listed) ? listed : (listed?.items ?? []);
    listedCount = items.length;
    // ⚠️ `title` 是 list() 自带的（typert 里 `title: string | null`，取最新的 `session/title` 事件文本）。
    // 「今日消耗」那个小窗要按对话名列出各自花了多少，标题就从这里拿，不再单独调接口。
    candidates = items
      .map((item) => (item && typeof item === "object" ? { id: item.sessionId ?? item.id, at: toMs(item.updatedAt ?? item.createdAt ?? 0), title: typeof item.title === "string" ? item.title : "" } : null))
      .filter((x) => x && typeof x.id === "string" && x.id !== "");
    // list() 已按活动降序；万一没有 updatedAt 字段就保守全扫（上限 TODAY_MAX_SESSIONS）。
    // ⚠️ 没有时间戳（at === 0）的会话**不许被过滤掉**（2026-10-31 全量审查）：
    // 只要列表里有一部分带时间戳，t >= dayStart 就会把 at=0 的那批整批丢掉 ——
    // 而「今天真的用过它」完全可能，症状就是今日金额系统性偏低。
    // 保留它们不会造成多算：collectDailyUsage 内部按每条事件的时刻和 dayStart 比，
    // 老会话的旧事件自然贡献 0，代价只是多读一份文件。
    if (candidates.some((x) => x.at > 0)) {
      candidates = candidates.filter((x) => x.at >= dayStart || !(x.at > 0));
    }
  } else if (typeof persistence?.list === "function") {
    const headers = await persistence.list();
    const list = Array.isArray(headers) ? headers : [];
    listedCount = list.length;
    candidates = list
      .map((h) => (h && typeof h.id === "string" ? { id: h.id, at: toMs(h.updatedAt ?? h.createdAt ?? 0), title: typeof h.title === "string" ? h.title : "" } : null))
      .filter(Boolean);
    // 同上：at === 0（无时间戳）的会话保留，别被 at >= dayStart 整批滤掉。
    if (candidates.some((x) => x.at > 0)) {
      candidates = candidates.filter((x) => x.at >= dayStart || !(x.at > 0));
    }
  } else {
    throw new Error("会话持久化服务不可用");
  }
  // 有会话但今天一个都没筛出来时，**不许**把 0 写进快照：
  // 这既可能是真的今天还没用（合法 0），也可能是时间戳口径又变了（假 0）。
  // 假的 0 一旦落盘会被 readTodaySnapshot 认成"今天的值"，界面就一直显示 ¥0.0000，
  // 而且后台重算只要继续踩同一个坑就永远修不回来。所以这种情况宁可不落盘，
  // 让下次冷启动重新现算。
  // ⚠️ **候选为空也算可疑**（2026-11-02 第十八轮，`listedCount > 0` 这个前提取消）：
  // 冷启动那一刻 DSH 尚未建好会话索引，`list()` 返回空数组 —— 「一个会话都没列出来」和
  // 「今天真的没用过」在数据上完全一样，但前者会算出一个假 0 并落盘（用户当时看到的
  // 「今日 ¥0.0000」就是它）。不落盘的代价只是下次冷启动多跑一次 `list()`。
  // 2026-11-05 收窄（用户：「好像当今日消耗是0的时候 打开dsh会消失」）：
  // 只有「**列得出会话、但今天一个都没筛出来**」才算可疑。
  // 2026-11-02 第十八轮把前提整个取消，本意是兜住「冷启动时 DSH 索引还没建好、list() 返回空」
  // —— 那种情况 `listedCount === 0`，恢复前提后**照样**覆盖；而被它误伤的另一种情况是
  // 「今天真的还没花过钱」（列表正常、今天没活动），此时算出 0 是**正确结论**，不该当可疑：
  // 一可疑就要发 partial、客户端补拉三轮，零点后「今日」那一行得转 9 秒才出数。
  mark("list");
  const suspiciousEmpty = candidates.length === 0 && listedCount > 0;
  // 会话标题表（归一化键 → 标题）：客户端那个「今日消耗」小窗按它显示对话名。
  // 键走 sessionIdKey()，与 bySession 同一套口径，否则对不上号。
  // ⚠️ **必须在下面 filter 之前建**（filter 会把不活跃的会话剔掉，但它们的名字仍可能被 bySession 引用到）；
  // 而且它只是展示用的附加信息，取不到就空串 —— 绝不影响金额。
  // ⚠️ `sessionController.list()` 的返回项**没有** title 字段（实测：只有 sessionId + updatedAt）。
  // 标题在项目缓存 json 的 `record.rows.title.val` 里，只有读会话时才能拿到 ——
  // 所以真正的收集在下面的 worker 里（`pickSessionTitle`），这里只建表。
  // 保留 item.title 那条：万一将来 DSH 又给 list() 加上，它能直接用。
  const sessionTitlesCollected = {};
  // 今天在磁盘上动过的会话（mtime 口径）—— worker 里判「服务路数据是不是过期」时要用。
  const touchedToday = new Set();
  for (const item of candidates) {
    const key = sessionIdKey(item.id);
    if (key !== "" && typeof item.title === "string" && item.title !== "") sessionTitlesCollected[key] = item.title;
  }
  const selected = candidates
    // 今日用自己的上限（默认 200），不再跟统计面板的 80 绑在一起 —— 见 TODAY_MAX_SESSIONS。
    .slice(0, clampNumber(config?.todaySessionLimit, 10, 2000, TODAY_MAX_SESSIONS))
    .map((x) => x.id);
  // reuse：调用方（?session= 请求）手里已经持有某个会话的完整 events，
  // 别再为它解压一遍 —— 那正是「今日消耗实时刷新」的成本来源。
  // ⚠️⚠️ **除了 list() 说的"今天动过"，还有两路必须并进来**（2026-11-28 用户：
  // 「刚刚这个对话的消耗哪去了」）：
  //   ① `keepIds`：上一份今日快照里已经有账的会话 —— 它们在磁盘上还在、钱也确实花过，
  //      list() 的 updatedAt 不可信也不该影响它们；
  //   ② 磁盘 mtime 说今天改过的会话 —— 这条兜住「list() 口径变了 / 干脆没列这个会话」。
  // 两路都只是「多读几份文件」，不改变任何计价口径；漏掉一条就是整条对话的消耗消失，
  // 而多读一条最多多花几十毫秒。
  {
    const seen = new Set(selected.map((id) => sessionIdKey(id)));
    const appendId = (rawId) => {
      const id = typeof rawId === "string" ? rawId : "";
      if (id === "") return;
      const key = sessionIdKey(id);
      if (key === "" || seen.has(key)) return;
      seen.add(key);
      selected.push(id);
    };
    if (Array.isArray(keepIds)) for (const id of keepIds) appendId(id);
    for (const id of sessionsTouchedSince(ctx, dayStart)) {
      touchedToday.add(sessionIdKey(id));
      appendId(id);
    }
  }
  const reuseId = typeof reuse?.sessionId === "string" ? reuse.sessionId : "";
  const reuseEvents = Array.isArray(reuse?.events) ? reuse.events : null;
  // ⚠️ 必须按**归一化键**比较（2026-10-31 审计 M3）：list() 给的是带 session- 前缀的 id，
  // 而 reuseId 是客户端传来的裸 UUID —— 直接 includes 永远为 false，同一个会话被 unshift 第二份，
  // 一份读盘、一份 reuse，金额双算而且会被写进快照。
  const reuseKey = reuseId === "" ? "" : sessionIdKey(reuseId);
  if (
    reuseId !== "" &&
    reuseEvents !== null &&
    !selected.some((id) => sessionIdKey(id) === reuseKey)
  ) {
    selected.unshift(reuseId);
  }
  const daily = new Map();
  let cursor = 0;
  // ⚠️ 今日扫描也必须节流（2026-11-02 第三轮：「从消耗量很大的对话切到消耗量很小的对话还是会
  // 加载时长异常」）。原来这里传的是默认 0，也就是**每次重算今日都把今天动过的会话全解压一遍**；
  // 只要其中有一个 65 MB 的活跃会话（指纹一直在变），这一趟就是 700 ms+ 的同步 CPU，
  // 而且插件和 DSH 同进程 —— 用户点到小对话时，DSH 自己的「载入历史」和插件这条请求一起卡住，
  // 表现就是「小对话也要加载很久」。当前会话的今日贡献本来就由 `reuse` 精确提供（`?session=` 会带回来），
  // 其余会话 4 秒内的旧结果最多让今日少算 4 秒的量，下一次重算/`raiseTodayFromSession` 就会补上，
  // 而且 `mergeTodayMax` 保证数字只抬不降。
  let okCount = 0;
  // 成功读到事件的会话数（2026-10-31 第二十二轮审计）。⚠️ 原来只要「候选非空」就当正常，
  // 而候选是按 list() 的 updatedAt 筛出来的、跟"读不读得出来"无关 —— 所有会话的 inspect
  // 都抛错时 cost 会是 0，却带着新鲜 at 落盘，界面长期 ¥0.0000（被当成今天的定型值）。
  // 「这一拍有几个会话没读到」——⚠️ 必须单独记账（2026-11-02 第二十轮）。
  // 原来让路分支把 `inspected` 置成 null，随后 `rawEvents` 落到 `reuseEvents`（大多数请求里是
  // **null**）→ 那个会话按 0 计入、`okCount` 还 +1 → 结果是一个「非空候选、读完 0 个会话、
  // cost 0、suspiciousEmpty=false」的假 0，落盘后界面就是「今日 ¥0.0000」。
  // 真凶时间线：DSH 重启 → 客户端打开那个 14 MB 会话 → 6 秒让路窗口 → 后台重算正好落在窗口里 →
  // 今天唯一的会话被跳过 → 0 落盘（用户 2026-11-02 14:10 截图，而 3 分钟后同一套代码算出 ¥20.31）。
  let skipped = 0;
  // 每个会话花了多久、走的哪条路（2026-11-29：定位 worker 那 2.8 秒）。
  // source 取值：reuse / yield / live（内存命中）/ cache（服务路命中或给它的事件）/
  // disk（服务路空、自己解盘）/ skip（让路哨兵）。
  const perSession = [];
  const worker = async () => {
    while (cursor < selected.length) {
      const sessionId = selected[cursor++];
      const __t0 = Date.now();
      let __src = "?";
      try {
        let rawEvents = null;
        let metaHint = reuse?.meta ?? null;
        let liveHit = null;
        const isReuse = reuseId !== "" && sessionIdKey(sessionId) === reuseKey && reuseEvents !== null;
        if (isReuse) {
          __src = "reuse";
          rawEvents = reuseEvents;
        } else if (isSessionYielding(sessionId)) {
          // 让路优先：DSH 正在装载这个会话时，内存里那份可能是半截，宁可不读。
          // （原来这条 continue 之后就是磁盘路径，现在插了新分支，顺序必须还在它后面）
          // ⚠️ DSH 正在装载的那个会话，这一轮**不读盘**（2026-11-02 第四轮）：
          // 今日重算会扫今天动过的所有会话，其中就包括用户刚点开、DSH 正在解压的那一个 ——
          // 那就是「载入历史」被拖慢的另一半来源。但**跳过得记账**，不能让它的今日贡献
          // 变成「0 且看起来正常」（下面 suspiciousEmpty 会因此拒写快照）。
          __src = "yield";
          skipped += 1;
          continue;
        } else if ((liveHit = liveEventsFor(getService, sessionId, dayStart)) !== null) {
          __src = "live";
          // 内存优先：这个会话正在跑，事件在内存里就是最新的，磁盘那份落后几十秒。
          // 走这条就不解压了 —— 这正是「一次全量就拿到所有实时值」的来源，
          // 也是为什么轮转那一整套可以删掉。算出的残留（万一拿到残缺快照）只会偏小，
          // 客户端逐会话取大兜着；真要补，下面磁盘分支的 needDisk 判据照旧管得着
          // 「内存里今天没 usage」的会话（那时 liveHit 是 null，直接走磁盘）。
          rawEvents = liveHit.events;
          metaHint = liveHit.meta ?? metaHint;
        } else {
          // ⚠️ **今日全量重算绝不能传 `yieldWhenStale`**（2026-11-28 用户：「bug了 我对话呢」，
          // 同一份快照里 `skipped = 4` 重启也降不下来）。
          //
          // `yieldWhenStale` 是 2026-11-22 为 `?session=` 加的：用户从 A 切到 B 之后，
          // 别再替已经离开的 A 解压 65 MB。但它判据是 `isFocusSession()` ——
          // 「20 秒内客户端关心过的那一个会话之外，全算失焦」。这里一旦沿用它，
          // 全量扫描就只剩**当前这一个会话**能读：其余全被标成 PERSIST_STALE_SKIPPED。
          // 于是 `bySession` 只剩 1 条，界面上别的对话的消耗集体消失，而总额还在。
          // 跳过对单会话请求只是少算一次、下次再补；对全量重算是**永久丢数**。
          //
          // DSH 真在装载的那个会话由上面的 `isSessionYielding` 拦掉（那才是真让路，
          // 有 LOADING_COURTESY_MS 窗口、装载结束就清），这里不再重复判焦点。
          __src = "cache";
          const inspected = await inspectPersistedCached(ctx, sessionId, sessionRereadMinMs(sessionId), null);
          if (inspected === PERSIST_STALE_SKIPPED) {
            __src = "skip";
            skipped += 1;
            continue;
          }
          rawEvents = inspected?.events ?? [];
          metaHint = inspected?.meta ?? reuse?.meta ?? null;
          // ⚠️⚠️ 服务路读不出事件时**必须自己解盘**（2026-11-28 用户：「这个对话本来时还有一个
          // 同一个父级的子对话 但是很久都没加载出来」）。现场：重启后
          // session-279e7c4a 今天真实花过 ¥0.1753（mtime 22:40、usage 事件都在），
          // 但今日全量每 55 秒跑一轮、连跑几轮都算不出它，skipped 一直是 0 ——
          // 说明它不是被让路跳过，而是 inspect 返回了**空事件**：worker 拿到空数组就当成
          // 「这个会话今天没花钱」，静默记 0。而 ?session=279e7c4a 单会话请求却能算出 0.1753
          // （那条路走 preferDisk），所以数据一直都在，只是全量这条路的服务接口看不见它
          // —— DSH 的会话服务只认「已加载的会话」。
          // 判据有两条，命中任一条就解盘：
          //   ① 服务路一条事件都没给；
          //   ② 文件今天被写过（touchedToday），但这份事件里**没有今天的 usage** ——
          //      就是「服务路给的是旧/残缺快照」那种形态，全量据此算出来的今日是 0。
          // 只解这两类，不碰「今天真没花钱」的会话（那类是正常 0，解盘纯属浪费 CPU）。
          let needDisk = rawEvents.length === 0
            || (touchedToday.has(sessionIdKey(sessionId)) && !hasTodayBillable(rawEvents, dayStart));
          // 上一轮解盘已经确认「这个文件今天没有消耗」，而且之后一个字节都没写过 →
          // 这轮不必再解一次（51.78 MB / 2.9 秒的那种）。mtime 一变就照常重读。
          if (needDisk) {
            const cachedNo = diskNoTodayCache.get(sessionIdKey(sessionId));
            const mtimeNow = sessionFileMtime(ctx, sessionId);
            if (cachedNo !== undefined && mtimeNow > 0 && cachedNo.mtimeMs === mtimeNow && cachedNo.dayStart === dayStart) {
              needDisk = false;
              // 命中要挪到末尾（LRU）：淘汰取第一个键，不挪就成了 FIFO —— 那个 51.78 MB 的
              // 大文件如果最早进来，就会第一个被淘汰，然后下一轮重新解压一次 2.9 秒。
              diskNoTodayCache.delete(sessionIdKey(sessionId));
              diskNoTodayCache.set(sessionIdKey(sessionId), cachedNo);
            }
          }
          if (needDisk) {
            __src = "disk";
            const onDisk = await readSessionFromDisk(ctx, sessionId);
            if (onDisk != null && Array.isArray(onDisk.events) && onDisk.events.length > 0) {
              rawEvents = onDisk.events;
              if (metaHint == null) metaHint = onDisk.meta ?? null;
              // 确认「这份文件里确实没有今天的消耗」→ 记下 mtime，下一轮跳过解盘。
              // 反过来若今天有消耗就**删掉**这条结论（可能是上一轮记的、这轮文件变了）。
              const key = sessionIdKey(sessionId);
              // ⚠️ 必须是严格版：只认 assistant/message 会把「今天只做了压缩 / 只搜过网页」
              // 的会话误判成没花钱，然后跳过 5 分钟（见 couldSpendToday 的注释）。
              if (couldSpendToday(onDisk.events, dayStart)) {
                diskNoTodayCache.delete(key);
                __src = "disk+";
              } else {
                // ⚠️ 满了淘汰**最旧的一条**，不许 `clear()`（2026-11-29 用户：「满了怎么办」）。
                // 整体清空等于把 64 条确认全部作废，下一轮这些会话又要重新解盘一遍 ——
                // 其中只要有一个几十 MB 的大文件，2.9 秒那种卡顿就立刻回来。
                // Map 保持插入序，删第一个键就是最久没被更新过的那个（最近命中不会刷新顺序，
                // 但这里存的是「结论」而不是「缓存值」，陈旧的一条被淘汰反而是对的）。
                if (diskNoTodayCache.size >= DISK_NOTODAY_MAX) {
                  const oldest = diskNoTodayCache.keys().next();
                  if (oldest.done !== true) diskNoTodayCache.delete(oldest.value);
                }
                diskNoTodayCache.set(key, { mtimeMs: sessionFileMtime(ctx, sessionId), dayStart });
                __src = "disk-";
              }
            }
          }
        }
        // ⚠️ 今日是**按会话逐个累加**的：fork 子会话日志里那整段继承前缀（保留源时间戳）
        // 会被当成「今天发生的事」再算一遍，父会话的历史就从今天凭空多出一截。
        // 与 sumSubagentUsage 同一套切法（ownEventsOf）。
        const events = ownEventsOf(metaHint, rawEvents ?? []);
        // 会话标题：`list()` 不带它（实测只剩 sessionId / updatedAt），得从 meta 挖。
        // 这里顺手记一次，只影响显示名。
        //
        // ⚠️ **必须传 `rawEvents`，不能传切过的 `events`**（2026-11-28 实测）。
        // `ownEventsOf` 会把 `session/end-seed` 之前的事件整段丢掉 —— 那对**计费**是必要的
        // （fork 会把源会话的历史原样复制进子会话日志，不切就翻倍），但 `session/title`
        // 是**会话第一轮对话后**生成的，位置极靠前。实测六个会话：
        //   title @ 12~18，第一个 end-seed @ 21~3303
        // 也就是说**每一个**的标题都落在切点之前，切成 events 之后永远挖不到 →
        // 界面上除了「当前这个活跃会话」（它的 title 在 live meta 里）以外，
        // 其余全部显示「（未命名会话）」。标题是纯展示信息，不受 fork 影响，不该跟着切。
        if (typeof sessionId === "string" && sessionId !== "") {
          const t = pickSessionTitle(metaHint, rawEvents ?? events);
          if (t !== "") sessionTitlesCollected[sessionIdKey(sessionId)] = t;
        }
        collectDailyUsage(
          events,
          config,
          detectModel({ requestHeader: () => void 0, requestContext: () => void 0, events }),
          dayStart,
          daily,
          sessionId,
        );
        okCount += 1;
      } catch {
        __src = __src === "?" ? "err" : __src + "+err";
        // 单个会话读不出来不影响总额
      } finally {
        perSession.push([String(sessionId).slice(0, 8), Date.now() - __t0, __src]);
      }
      // 每读完一个就让出一次主线程：单会话解压实测 723 ms 且是同步 CPU，
      // 连着读几个会把 Node 主线程占死 —— 和 DSH 同进程，界面就掉帧。
      // 让出之后余额/指针/动效都还能跑，只是总额晚几百毫秒到。
      await new Promise((resolve) => setImmediate(resolve));
    }
  };
  // 并发度回到 3。**不要改成 1**：串行化会让「A 还没解压完就点 B」变成严格排队 ——
  // B 的请求要等 A 的同步解压整段跑完才能开始，用户体感就是「两个对话一起卡住」。
  // 单线程下并发不会更快，但能让不同会话的解压机会**交错**，切会话时不必等前一个走完。
  // 真正的阻塞控制靠下面每会话解压之后的 setImmediate 让出。
  // 并发数上限写死 3（见上面那段注释：单线程下并发不会更快，只为让解压机会交错）。
  await Promise.all(Array.from({ length: Math.min(3, selected.length) }, () => worker()));
  mark("worker");
  if (dayStartOverride === null) {
    // 只留最慢的前 8 条，够定位就行；全量四十条会把 diag 响应撑胖。
    perSession.sort((a, b) => b[1] - a[1]);
    todayPerSessionState = perSession.slice(0, 8);
  }
  const day = daily.get(todayKey);  // bySession 摊平成普通对象：快照要能 JSON 序列化，Map 存不了。
  const bySession = {};
  if (day?.bySession != null) {
    for (const [id, rec] of day.bySession) bySession[id] = { cost: rec.cost, totalTokens: rec.totalTokens };
  }
  // 子代理会话不单独占一栏（同增量路径，见 foldSubagentSessionsIntoParents）。
  // 这一步只动明细表，`day.cost` / `day.sessionIds` 不受影响 —— 总额一分不少。
  await foldSubagentSessionsIntoParents(ctx, bySession);
  // 插件自耗（价格/节假日同步自己发的模型调用）并进今日总额：
  // 那些 token 不在会话事件流里，不加的话今日会比官方账单少这一截。
  // ⚠️ 只并进 `cost` / `totalTokens`，**不并进 bySession** —— 它不是任何一个会话花的，
  // 塞进某个会话会让「本会话消耗」虚高。所以 `sum(bySession) <= cost` 是正常的，
  // 差额就是 pluginCost（客户端要能解释这个差）。
  mark("aggregate");
  const pluginSpend = pluginSpendToday();
  const pluginCost = Math.round((Number(pluginSpend.costCny) || 0) * 1e6) / 1e6;
  const pluginTokens = (Number(pluginSpend.inputTokens) || 0) + (Number(pluginSpend.outputTokens) || 0);
  if (dayStartOverride === null) {
    const base = timing.length > 0 ? timing[0][1] : Date.now();
    todayTimingState = {
      perSession: todayPerSessionState,
      at: Date.now(),
      candidates: selected.length,
      phases: timing.map(([name, t]) => [name, t - base]),
    };
  }
  return {
    date: todayKey,
    cost: Math.round(((day?.cost ?? 0) + pluginCost) * 1e6) / 1e6,
    totalTokens: (day?.totalTokens ?? 0) + pluginTokens,
    sessions: day?.sessionIds?.size ?? 0,
    bySession,
    // 今日里有哪一截是插件自己同步花掉的（客户端可用于提示「含同步 ¥0.0054」）
    pluginCost,
    pluginTokens,
    pluginCalls: Number(pluginSpend.calls) || 0,
    // 网页工具费（Search / Fetch 按次计费、不乘峰谷）。它已经含在 cost 里，
    // 但**不在任何会话的 bySession 上** —— 不单列的话，
    // 「合计 − 各会话之和 − 同步费」会剩下一截无法解释的差额
    // （2026-11-27 用户：「这个插件同步的怎么显示有延迟」—— 差额看着像数据没跟上）。
    webToolCost: Math.round((((Number(day?.webSearchCost) || 0) + (Number(day?.webFetchCost) || 0))) * 1e6) / 1e6,
    webSearchCalls: Number(day?.webSearchCalls) || 0,
    webFetchCalls: Number(day?.webFetchCalls) || 0,
    // 按小时的消耗（0~23，缺的小时给 0）：时段条那个小窗用它画余额曲线。
    // ⚠️ 24 个点**固定补齐**，前端不用再管缺项；但**不含插件自耗**（同步没有「小时归属」，
    // 硬塞进某一格会让曲线在那里凭空跳一格）。曲线画的是「会话花的钱」，插件自耗另作说明。
    hourly: buildHourlySlots(day),
    steps: buildStepSlots(day),
    // 快照里 step 号的切分粒度（分钟）。读快照时比对它，对不上就丢掉 steps ——
    // 见 readTodaySnapshot 那段注释，粒度不同读进来是三倍错位。
    stepMin: STEP_MINUTES,
    // 会话标题（归一化 sessionId → 标题）：今天各个对话分别花了多少的那张小窗用。
    sessionTitles: sessionTitlesCollected,
    // 会话 → 父级（项目目录）：「今日各对话花了多少」按父级分组、可展开收起。
    // 同一父级下只有一个会话时客户端不画组头，直接平铺。
    sessionParents: collectSessionParents(ctx),
    // 只给 computeAndStoreToday 用（决定要不要落盘），客户端不读这个字段。
    // ⚠️ 除了「候选被筛空」，还要判「一个会话都没读成功」（2026-10-31 第二十二轮审计）：
    // list() 正常、每个 inspect 都抛错时 candidates 非空、cost 却是 0 —— 那种 0 是假的，
    // 带着新鲜 at 落盘就会长期显示 ¥0.0000。
    // ⚠️ 第三类假 0（2026-11-02 第二十轮）：**跳过过会话**（DSH 正在装载，让路）且总额还是 0。
    // 今天只有一个会话、而它正好在让路窗口里时就是这个样子 —— 必须算可疑。
    suspiciousEmpty:
      suspiciousEmpty ||
      (listedCount > 0 && okCount === 0) ||
      ((day?.cost ?? 0) === 0 && skipped > 0),
    // ⚠️ **一个会话都没列出来**（2026-11-09：「今日一直 0，刷新页面才对」）。
    // 冷启动最初那几秒 DSH 的会话索引还没就绪，`list()` 返回空数组 —— 这时候
    // 算出来的 0 不是「今天没花钱」，而是「根本没法看」。它既不会被上面那条
    // `listedCount > 0` 的前提判成可疑，也不会被 `skipped > 0` 判成不可信，
    // 于是一个假 0 就可能被当成真值发出去、甚至落盘。单独标出来，
    // 让「不落盘 / 不缓存 / 让客户端继续重试」三处都能认出它。
    emptyListing: listedCount === 0,
    // 「有会话这一拍没读到」（让路 / 半途出错）：客户端要当 partial 继续补拉，
    // 服务端也不许把这个结果当定型值缓存满 45 秒。
    skipped,
  };
}

/** 这一拍的今日结果可不可信（决定落不落盘、能不能缓存、客户端要不要继续重试）。
 *  三类不可信：① 有会话但今天一个都没筛出来 ② 一个会话都没列出来 ③ 有会话被让路跳过且总额还是 0。 */
function todayValueUnreliable(value) {
  if (value == null || typeof value !== "object") return true;
  if (value.suspiciousEmpty === true) return true;
  if (value.emptyListing === true) return true;
  // ⚠️ 只看**会话**那部分（扣掉 pluginCost）：插件自耗是确定花掉的，它 > 0 并不代表
  // 「会话那一拍读到了」—— 会话被让路跳过时，今日依旧缺一截，不能因为插件费把
  // 整笔账当成可信值。
  const sessionCost = Number(value.cost ?? 0) - Number(value.pluginCost ?? 0);
  return sessionCost <= 0 && Number(value.skipped ?? 0) > 0;
}

/** 子代理会话的归一化 id 集合（判据跟 foldSubagentSessionsIntoParents 完全一致：
 *  `listSessionRows` 的 parentId）。并集兜底要跳过它们 —— 它们的钱已经并进父会话，
 *  再并回来就是双算。`listSessionRows` 自带 5 秒缓存，这一趟基本是纯读内存。 */
async function subagentSessionKeys(ctx) {
  const out = new Set();
  try {
    const rows = await listSessionRows(ctx);
    for (const row of rows) {
      const child = sessionIdKey(row.id);
      const parent = sessionIdKey(row.parentId);
      if (child === "" || parent === "" || child === parent) continue;
      out.add(child);
    }
  } catch {
    // 拿不到父子关系就当作"没有子代理"：宁可多留一行，不可丢钱
  }
  return out;
}

/** 把上一份同日快照里「这一拍没算到」的会话并回来（只增不减）。
 *
 *  触发条件（都真实发生过）：读盘失败、`list()` 漏列、DSH 装载时让路跳过。
 *  这些情况下 bySession 直接少一条，界面就是「某个对话的消耗没了」。
 *  ⚠️ **必须同步重算 totalTokens / cost / sessions**：只补明细不补总额，就变成
 *  「合计 ¥33.13 配一堆加起来 ¥33.39 的行」—— 用户对账对不上比少一行更难受。
 *  ⚠️ **子代理会话不并**：它们已经 fold 进父会话，再并回来就是双算。判据走
 *  `subagentSessionKeys`（= `listSessionRows` 的 parentId），**不是** `sessionParents`
 *  —— 后者是「会话属于哪个项目目录」的分组表，几乎所有会话都在里面，用它排除等于关掉兜底。
 *  hourly 补不了（没读文件就不知道它几点花的），所以这条只当兜底 —— 正常情况下
 *  keepIds + 磁盘 mtime 两路候选已经让它重新算进 bySession 和 hourly 了。 */
function unionDaySessions(prev, next, skipKeys = null) {
  if (prev == null || next == null) return next;
  const prevRows = prev.bySession;
  const nextRows = next.bySession;
  if (prevRows == null || typeof prevRows !== "object") return next;
  if (nextRows == null || typeof nextRows !== "object") return next;
  const bySession = { ...nextRows };
  let addedCost = 0;
  let addedTokens = 0;
  let added = 0;
  for (const id of Object.keys(prevRows)) {
    if (Object.prototype.hasOwnProperty.call(bySession, id)) continue;
    if (skipKeys != null && skipKeys.has(id)) continue;
    const row = prevRows[id];
    const cost = Number(row?.cost ?? 0);
    if (!(cost > 0)) continue;
    bySession[id] = row;
    addedCost += cost;
    addedTokens += Number(row?.totalTokens ?? 0);
    added++;
  }
  if (added === 0) return next;
  return {
    ...next,
    bySession,
    sessionTitles: { ...(prev.sessionTitles ?? {}), ...(next.sessionTitles ?? {}) },
    sessionParents: { ...(prev.sessionParents ?? {}), ...(next.sessionParents ?? {}) },
    cost: Math.round((Number(next.cost ?? 0) + addedCost) * 1e6) / 1e6,
    totalTokens: Number(next.totalTokens ?? 0) + addedTokens,
    sessions: Math.max(Number(next.sessions ?? 0) + added, Object.keys(bySession).length),
  };
}

/** 真算一次今日消耗，并把结果落盘成快照。
 *  快照是「下次启动秒开」的全部依据，所以每次算完都要写；
 *  写失败（目录只读等）只影响下次启动会不会卡，不影响这一次的结果。 */
/** 落盘前的最后一道补算：把「磁盘上今天动过、但这一拍 bySession 里没有」的会话补进来。
 *
 *  2026-11-28 用户：「我刚刚重启之后 这个对话本来时还有一个同一个父级的子对话 但是很久都没
 *  加载出来」。现场：`session-279e7c4a` 今天真实花了 ¥0.1753（usage 事件在、文件 mtime 也是
 *  今天 22:40），但今日全量每隔 55 秒跑一轮、连跑几轮都算不出它，`skipped` 一直是 0 ——
 *  它既不在上一份快照的 `keepIds` 里、也没被 mtime 兜底送进候选（原因当时追不下去，
 *  候选链上有三处「静默丢 id」的机会），而 `?session=279e7c4a` 单会话请求却能算出 0.1753。
 *
 *  与其继续在候选链上找，这里直接用**磁盘真相**补：`sessionsTouchedSince` 给出今天动过的
 *  会话全集，减掉 bySession 已有的、减掉子代理（它们的钱已经在父会话里，补回来就是重复），
 *  剩下的逐个解盘算一次。正常情况下这个差集为空，开销就是一次 readdir + stat。
 *
 *  ⚠️ 只补 `bySession` / `cost` / `totalTokens` / `sessions` / `sessionTitles`：
 *  `hourly` / `steps` 不补 —— 那两条是曲线，补起来要重算整条时间轴，而差这一格的影响
 *  只在「今天刚动过的新会话」上成立，金额本身不受影响。
 *  ⚠️ 必须走 `readSessionFromDisk`（磁盘），**不能**用 `inspectPersistedCached`：
 *  那层有 30 分钟指纹缓存，正是「算不出又一直不重算」的放大器。 */
//  `skipKeys`：调用方已经算好的子代理键集合。传进来就省一次 list() ——
//  `computeAndStoreToday` 里 unionDaySessions 刚算过同一个东西（2026-11-29 实测：
//  每 8 秒一次的后台重算要 2.6 秒，两次 list() 是其中很可疑的一块）。
// 补算里「读出来了但确认不该补」的会话（子代理 / 今天还没花钱）。
// ⚠️ 没有这个集合，差集里只要有一个这样的 id，**每一轮重算都会重新解压它一遍** ——
// 2026-11-29 实测：`backfill` 稳定 +1271~1327ms（每 20 秒一次），而 `missing` 的成员
// 结构上不会变（子代理永远是子代理），等于每轮白读一次几十 MB 的文件。
// ⚠️ 必须带 TTL：「今天还没花钱」的会话随时可能开始花钱，永久跳过会漏它。
const backfillSkipAt = new Map();
const BACKFILL_SKIP_MS = 5 * 60 * 1000;
async function backfillTouchedSessions(ctx, config, day, dayStart, skipKeys = null) {
  try {
    if (day == null || day.bySession == null || typeof day.bySession !== "object") return;
    if (!Number.isFinite(dayStart) || dayStart <= 0) return;
    const have = new Set();
    for (const key of Object.keys(day.bySession)) {
      const k = sessionIdKey(key);
      if (k !== "") have.add(k);
    }
    const skip = skipKeys instanceof Set ? skipKeys : await subagentSessionKeys(ctx);
    const missing = [];
    for (const raw of sessionsTouchedSince(ctx, dayStart)) {
      const key = sessionIdKey(raw);
      if (key === "" || have.has(key) || skip.has(key)) continue;
      have.add(key);
      missing.push(key);
    }
    if (missing.length === 0) return;
    const dayKey = beijingDayKey(dayStart + 12 * 3600000);
    const titles = day.sessionTitles != null && typeof day.sessionTitles === "object" ? day.sessionTitles : {};
    let added = 0;
    const nowSkip = Date.now();
    for (const id of missing) {
      // 上一轮已经确认「读了也补不进来」（子代理 / 今天 cost 仍是 0）→ 本轮不再解压。
      // 5 分钟内不重试；超过就重来一次，别让一个后半天才开始花钱的会话被永久漏掉。
      const skipAt = backfillSkipAt.get(id) ?? 0;
      if (nowSkip - skipAt < BACKFILL_SKIP_MS) continue;
      const onDisk = await readSessionFromDisk(ctx, id);
      if (onDisk == null || !Array.isArray(onDisk.events) || onDisk.events.length === 0) {
        backfillSkipAt.set(id, nowSkip);
        continue;
      }
      // ⚠️ 子代理会话**不许补**：它们的钱已经在父会话那一格（buildTodayCost 里的
      // foldSubagentSessionsIntoParents），补回来就是同一笔钱记两次。
      // 判据用 header 自带的权威字段（parentSession / delegationDepth），
      // **不用目录名形态** —— 那是 DSH 的实现细节（AGENTS 里那条同样的告诫）。
      // `subagentSessionKeys` 只能盖住 list() 看得见的子会话；解出来这一层是双保险。
      const header = onDisk.meta;
      const parentOfHeader = header != null && typeof header.parentSession === "string" ? header.parentSession : "";
      const depthOfHeader = Number(header?.delegationDepth) || 0;
      if (parentOfHeader !== "" || depthOfHeader > 0) {
        backfillSkipAt.set(id, nowSkip);
        continue;
      }
      const events = ownEventsOf(header, onDisk.events);
      const daily = new Map();
      collectDailyUsage(
        events,
        config,
        detectModel({ requestHeader: () => void 0, requestContext: () => void 0, events }),
        dayStart,
        daily,
        id,
      );
      const bucket = daily.get(dayKey);
      const cost = Number(bucket?.cost);
      const tokens = Number(bucket?.totalTokens);
      if (!Number.isFinite(cost) || cost <= 0) {
        backfillSkipAt.set(id, nowSkip);
        continue;
      }
      day.bySession[id] = {
        cost: Math.round(cost * 1e6) / 1e6,
        totalTokens: Number.isFinite(tokens) && tokens > 0 ? tokens : 0,
      };
      day.cost = Math.round((Number(day.cost || 0) + cost) * 1e6) / 1e6;
      day.totalTokens = Number(day.totalTokens || 0) + (Number.isFinite(tokens) && tokens > 0 ? tokens : 0);
      day.sessions = Number(day.sessions || 0) + 1;
      const title = pickSessionTitle(onDisk.meta, onDisk.events);
      if (title !== "") titles[id] = title;
      added += 1;
    }
    if (added > 0) day.sessionTitles = titles;
  } catch {
    // 补算是兜底，失败不能让整份快照写不出去
  }
}

async function computeAndStoreToday(ctx, config, state, reuse = null) {
  // ⚠️ **先读旧快照**（2026-11-28 用户：「刚刚这个对话的消耗哪去了」）：
  // 它有两件事要参与计算 —— ① 里面出现过的会话 id 必须每次重算（见 buildTodayCost 的 keepIds），
  // ② 落盘前的并集兜底（见 unionDaySessions）。原来这里是「算完再读」，读到的快照只能用来
  // 比大小，救不回被漏掉的会话。
  // 外层分段（相对进入本函数）：快照读 → 重算 → 并集 → 补算 → 落盘。
  // `buildTodayCost` 自己那三段（list / worker / aggregate）记在 todayTimingState.phases，
  // 这里补的是它外面几步 —— 2.8 秒到底在重算里还是在补算/落盘里，一眼能分开。
  const outerStart = Date.now();
  const outerMark = [];
  const omark = (name) => outerMark.push([name, Date.now() - outerStart]);
  const prevSnapshot = await readTodaySnapshot(state.snapshotFile).catch(() => null);
  omark("readSnapshot");
  const expectedDay = beijingDayKey(Date.now());
  // ⚠️ **基准不能只有磁盘快照**（2026-11-28 用户：「有时候新的对话消耗会消失」）。
  // `?session=` 现算出来的那一版只写进内存 cache、不一定已经落盘，它可能比快照**更完整** ——
  // 现场：cache 里 8 条 ¥34.5065，磁盘快照只有 7 条 ¥34.2422，差的正是刚冒出来的那条会话。
  // 原来只拿快照当基准比大小：这一拍算出 7 条时相对快照「没退化」→ 直接覆盖 cache →
  // 界面上那条当场消失；过一阵 `?session=` 又把它算回来 → 忽隐忽现。
  // 现在两份先合成基准（mergeTodayMax：金额取大、bySession 取条目多的那份），谁完整算谁的。
  const prevCache = state.cache != null && state.cache.value != null
    && state.cache.value.date === expectedDay ? state.cache.value : null;
  const prevDay = prevSnapshot != null && prevSnapshot.date === expectedDay ? prevSnapshot : null;
  const base = prevCache == null && prevDay == null ? null : mergeTodayMax(prevCache, prevDay);
  const keepIds = base != null && base.bySession != null ? Object.keys(base.bySession) : null;
  const value = await buildTodayCost(ctx, config, reuse, null, keepIds);
  omark("buildTodayCost");
  // ⚠️ **今日只增不减，磁盘上也不许往回写**（2026-11-02 第二十轮）。
  // 同一天已经落盘的值是「当时真算出来的下界」，而这一拍可能因为让路 / 读盘波动算得更小。
  // 直接把小的写下去，界面就会当场从 ¥20.31 掉到 ¥0.0000（用户那张「今日 ¥0.0000」截图），
  // 而次日结算还会把这份小值并进历史。所以先读旧快照：旧值更大就保留旧值，一个字都不写。
  // 后面的 regressed / unionDaySessions 都以这份合并基准为准（不是纯磁盘快照）
  const sameDay = base != null && base.date === value.date ? base : null;
  // ⚠️ **退化判定必须同时看「会话条数」，不能只比总额**（2026-11-28 用户：「我好多对话的
  // 消耗怎么没了」）。现场：快照里 `skipped = 4`（DSH 正在装载那 4 个会话，插件让路没读），
  // 这一拍只读到当前会话，`bySession` 从 5 条缩成 1 条；但因为当前会话一直在涨，
  // 总额没变小 → 只比 cost 的 `regressed` 认为「没退化」→ 把 1 条的 bySession 落盘。
  // 之后增量更新只搬运这 1 条，界面上四个对话的消耗就集体消失了，而总额还在。
  // 判据：这一拍**跳过过会话**且算出来的会话数比上一份少 → 一样算回退，保留旧快照。
  const countOf = (v) => (v != null && typeof v.bySession === "object" && v.bySession !== null
    ? Object.keys(v.bySession).length : 0);
  const narrowedSessions = sameDay != null && value.skipped > 0
    && countOf(value) < countOf(sameDay);
  const regressed = sameDay != null
    && (Number(sameDay.cost ?? 0) > Number(value.cost ?? 0) || narrowedSessions);
  // ⚠️ 回退到旧快照时，插件自耗三项要换成**当前**账本值：那三项是实时读内存账本算的，
  // 旧快照里存的是「当时那一刻」，跨过几次同步之后就对不上了。而且 `cost` 是含插件的，
  // 直接用旧的会把今天多出来的同步费又抹掉一次。
  const effective = regressed
    ? {
        ...sameDay,
        pluginCost: value.pluginCost,
        pluginTokens: value.pluginTokens,
        pluginCalls: value.pluginCalls,
        cost: Math.round((Number(sameDay.cost ?? 0) + (Number(value.pluginCost ?? 0) - Number(sameDay.pluginCost ?? 0))) * 1e6) / 1e6,
      }
    : value;
  // ⚠️ 落盘前并集兜底（2026-11-28）—— 上面 regressed 只防「总额变小」，防不住
  // 「总额变大但少了一条会话」，而这恰恰是最常见的丢数形态。
  const subagentKeys = await subagentSessionKeys(ctx);
  const merged = unionDaySessions(sameDay, effective, subagentKeys);
  // ⚠️ 并集只救「旧快照里有、这一拍没算到」的；**从没进过快照的新会话**它救不了。
  // 这里用磁盘 mtime 补那一路（见 backfillTouchedSessions 的注释）。
  // dayStart 一律从 merged.date 反推：跨天补账那条路径算的是「昨天」，
  // 用 Date.now() 的零点会把补算挂到今天去。
  const backfillStart = Date.parse(String(merged.date) + "T00:00:00+08:00");
  await backfillTouchedSessions(ctx, config, merged, Number.isFinite(backfillStart) ? backfillStart : beijingDayStart(Date.now()), subagentKeys);
  omark("backfill");
  if (todayTimingState != null) todayTimingState.backfillSkipCached = backfillSkipAt.size;
  // 落盘前再兜一次父级表：写空表进去，下一次冷启动读快照就又是平铺（2026-11-27 现场证据）
  ensureSessionParents(ctx, merged);
  // 可疑的空结果**不落盘**（见 buildTodayCost 里 suspiciousEmpty 的注释）。
  // 真的今天还没用过（0）明天也会被跨天结算清掉，代价只是下次冷启动多算一遍；
  // 而假的 0 一旦落盘会被当成"今天的值"长期显示 ¥0.0000，重算若继续踩同一个坑
  // 就永远修不回来 —— 两害相权，宁可不写。
  // ⚠️ 统一走 todayValueUnreliable（2026-11-09）：除了「候选被筛空」「让路跳过」，
  // 「一个会话都没列出来」（冷启动索引还没就绪）也算不可信 —— 那种 0 落盘后同样会
  // 长期显示 ¥0.00，而且当天再也不会有机会纠正。
  const distrust = todayValueUnreliable({ ...merged, skipped: value.skipped });
  const snapshot = distrust
    ? { ...merged, v: TODAY_SNAPSHOT_VERSION, at: regressed ? (merged.at ?? 0) : 0 }
    : { ...merged, v: TODAY_SNAPSHOT_VERSION, at: Date.now() };
  try {
    if (!distrust) {
      // ⚠️ 写今天这份之前，先把昨天那份结算进 balance-daily-settled.json
      // （2026-10-31 第二十二轮审计）：结算原来只在 apply 的启动块里跑一次，
      // 桌面端常驻不重启、跨过北京时间 0 点后，昨天快照的收尾部分会被今天这份直接覆盖，
      // 统计里昨天就少一截。这里是"即将覆盖"的唯一位置，放这里天然只多一次小 JSON 读。
      try {
        await settleStaleTodaySnapshot(ctx);
      } catch {
        // 结算失败不影响今天的数字
      }
      // ⚠️ 跨天补账（2026-11-19 实测发现，用户：「对话运行跨天 会不会计算错误」）。
      //
      // `settleStaleTodaySnapshot` 结算用的是**最后一版落盘快照**，而快照是有写入间隔的：
      // 实测 11-18 结算进历史的是 5.5451（快照 at 23:59:30），而 23:59:35 的实时值已经是
      // 5.7058 —— 差的 0.1607 既不在历史、也不在今天的账里（今天从 0 重新累计）。
      // 长任务跨天时这一段最大可达「一个快照间隔 + 一次全量耗时」，不能就这么丢掉。
      //
      // 做法：跨天后的**第一次**全量里把昨天重算一遍，取较大值补进历史。
      // 只在「prevSnapshot.date !== 今天」时触发一次，之后条件不再成立，平时零开销。
      if (
        prevSnapshot != null &&
        typeof prevSnapshot.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(prevSnapshot.date) &&
        prevSnapshot.date !== value.date
      ) {
        try {
          const yStart = new Date(prevSnapshot.date + "T00:00:00+08:00").getTime();
          if (Number.isFinite(yStart)) {
            const yDay = await buildTodayCost(ctx, config, null, yStart);
            const yCost = Number(yDay?.cost);
            const yTokens = Number(yDay?.totalTokens);
            // 可疑的空结果不许补进历史（那会把一个假的 0 之外的脏数写进永久统计）
            if (Number.isFinite(yCost) && yCost > 0 && yDay.suspiciousEmpty !== true && yDay.emptyListing !== true) {
              const settledFile = siblingFilePath(ctx, DAILY_SETTLED_FILENAME);
              if (settledFile !== "") {
                const map = await readDailySettled(settledFile);
                const prevEntry = map[prevSnapshot.date] ?? { cost: 0, totalTokens: 0 };
                const nextCost = Math.max(Number(prevEntry.cost) || 0, yCost);
                const nextTokens = Math.max(
                  Number(prevEntry.totalTokens) || 0,
                  Number.isFinite(yTokens) && yTokens > 0 ? yTokens : 0,
                );
                if (nextCost > (Number(prevEntry.cost) || 0) || nextTokens > (Number(prevEntry.totalTokens) || 0)) {
                  map[prevSnapshot.date] = { cost: nextCost, totalTokens: nextTokens };
                  await writeDailySettled(settledFile, map);
                }
              }
            }
          }
        } catch {
          // 补账失败不影响今天的数字：历史里保留 settle 那份（只会偏小一点点）
        }
      }
      await writeTodaySnapshot(state.snapshotFile, snapshot);
      omark("writeSnapshot");
    }
  } catch {
    // 落盘失败：当作只有内存缓存，下次启动再算一遍
  }
  // 内存里也把 at 归零，让上层把这次结果当"不新鲜"：不写盘 + 立即允许重算，
  // 而不是拿着假 0 缓存 45 秒。
  //
  // ⚠️ **`authoritative` 只加在返回值上，绝不进快照**（2026-11-29）。
  // 它表达的是「这一份是刚完整算完的：没有会话被让路跳过、结果也不可疑」——
  // 客户端看到它就可以**立刻采纳**（包括金额比手上小的情形），不用再等
  // 「连续 12 次变小才认账」那个盲猜闸。快照是几十秒甚至几小时前算的，
  // 带着这个标记被读出来会被当成"刚刚的权威值"，那是灾难，所以只给返回值。
  // 把外层几段并进同一份计时里：`phases` 是重算内部，`outer` 是它外面。
  if (todayTimingState != null && typeof todayTimingState === "object") {
    todayTimingState.outer = outerMark;
    todayTimingState.skipped = Number(value.skipped ?? 0);
  }
  return { ...snapshot, authoritative: !distrust && Number(value.skipped ?? 0) === 0 };
}

/** 同日今日值的合并规则：**只往大走**（2026-11-02）。
 *
 *  两个来源算的是同一个量（今天已经花掉多少钱），但**能看到的数据不一样**：
 *    · 全量扫描（`buildTodayCost`）：只读**持久化文件**。当前活跃会话在内存里、
 *      还没被 DSH 落盘的那一截它看不见 —— 实测同一时刻 9.9M tokens vs 11.6M tokens。
 *    · 增量（`updateTodayCostWithSession`）：当前会话用**实时事件**，其余会话搬运基线。
 *
 *  于是出现两种病：
 *    ① 冷启动那一刻磁盘上今天还是空的 → 全量算出 `cost: 0`，界面直接显示「今日 ¥0.0000」，
 *       而真实消耗已经在内存里了（用户 2026-11-02：「今日好像在今日第一次打开的时候消耗不计算」）。
 *    ② 后台重算把增量值 `state.cache.value` 直接覆盖成磁盘值 → 今日金额往回跳
 *       （实测 1.2377 → 1.0588，回复体里 `provisional` 也一起丢了）。
 *
 *  两个来源都是真实值的**下界**（当天消耗只增不减），所以取较大者永远更接近真值。
 *  跨天 / 拿到的是空值时不用这套比较（那属于另一种语义，直接以新的为准）。
 *  合并出来的值标 `provisional: true`：它含实时成分，不许当成定型值压住补拉。
 */
/** 合并两份「会话 → 父级」表时**优先要非空的那份**（2026-11-27）。
 *  `mergeTodayMax` 本身按 cost 大小挑一边，空表一侧会把另一侧的好表盖掉 ——
 *  用户看到的就是「有时分组、有时平铺」。两边都空就给空表，交给 ensureSessionParents 补。 */
function pickSessionParents(prev, next) {
  for (const src of [next, prev]) {
    const map = src == null ? null : src.sessionParents;
    if (map != null && typeof map === "object" && Object.keys(map).length > 0) return map;
  }
  return (next && next.sessionParents) ?? (prev && prev.sessionParents) ?? {};
}

/** 合并两份「会话 → 金额」表时优先要**条数多**的那份（2026-11-28 用户：「bug了 我对话呢」）。
 *
 *  `mergeTodayMax` 按 cost 大小挑一边，而增量值的 cost 通常更大（它含当前会话还没落盘的
 *  实时消耗）—— 一旦走到 `{...prev}` 分支，prev 的 `bySession` 就把快照里完整的那份盖掉。
 *  现场：快照里 5 条、内存缓存里只剩 1 条，合并后界面只剩 1 条，而总额还在涨，
 *  自相矛盾（¥7.44 配 1 个会话）。`sessionParents` 早就单独处理过，这两个表漏了。
 *  ⚠️ 条数相同就取 next —— next 是刚扫出来的，标题 / 金额都更新。
 */
function pickBySession(prev, next) {
  const p = prev != null && typeof prev.bySession === "object" && prev.bySession !== null ? prev.bySession : null;
  const n = next != null && typeof next.bySession === "object" && next.bySession !== null ? next.bySession : null;
  if (p == null) return n ?? {};
  if (n == null) return p;
  // ⚠️ **逐会话取大，不是整份按条目数挑**（2026-11-29 用户：「今日消耗刷新了 但是这里
  // 怎么不刷新」，截图里合计 ¥0.9922 而三行明细加起来 ¥0.9001，差 0.0921）。
  // 现场（改前实测三次）：
  //   partial=True 那一拍 cost=1.045138，bySession 各项之和却只有 1.03599，gap=0.009148；
  //   下一拍 partial=False 两边一起变成 1.045138。
  // 原因：mergeTodayMax 按 cost 大小决定以哪份为主（取大，防金额往回跳），而这里按
  // 「条目数」挑整份表 —— 两份都是 3 条时条目数判据什么也没保证，挑到的是磁盘快照那份，
  // 金额比内存缓存里那份旧。于是合计用新的、明细用旧的，明细那一格长时间不动。
  // 现在：两边都有的 key 取 cost 大的那份（cost 与 totalTokens 同源，不交叉拼装），
  // 只在一边有的保留 —— 既不丢条目（原来那条判据的初衷），也不丢金额。
  const out = { ...p };
  for (const key of Object.keys(n)) {
    const a = out[key];
    const b = n[key];
    const ca = a != null && typeof a === "object" ? Number(a.cost) : Number.NaN;
    const cb = b != null && typeof b === "object" ? Number(b.cost) : Number.NaN;
    if (a == null || !Number.isFinite(ca) || !Number.isFinite(cb) || cb > ca) out[key] = b;
  }
  return out;
}

/** 会话标题表同理：按条目数挑更完整的那份，别让窄的一份把标题全部抹成「（未命名会话）」。 */
function pickSessionTitles(prev, next) {
  const p = prev != null && typeof prev.sessionTitles === "object" ? prev.sessionTitles : null;
  const n = next != null && typeof next.sessionTitles === "object" ? next.sessionTitles : null;
  if (p == null) return n ?? {};
  if (n == null) return p;
  return Object.keys(n).length >= Object.keys(p).length ? n : p;
}

function mergeTodayMax(prev, next) {
  if (next == null) return prev ?? null;
  if (prev == null) return next;
  if (prev.date !== next.date) return next;
  // 插件自耗三项一律以**当前账本**为准（两份值里的那三项都只是各自算的时刻的快照），
  // 跟着 cost 的大小去挑会把较新的同步费挑丢。`cost` 是含它们的，所以要按差额回补。
  const plugin = pluginSpendToday();
  const pluginCost = Math.round((Number(plugin.costCny) || 0) * 1e6) / 1e6;
  const pluginTokens = (Number(plugin.inputTokens) || 0) + (Number(plugin.outputTokens) || 0);
  const fixed = {
    pluginCost,
    pluginTokens,
    pluginCalls: Number(plugin.calls) || 0,
  };
  const prevCost = Number(prev.cost ?? 0);
  const nextCost = Number(next.cost ?? 0);
  // 服务端这一拍是**完整重算**（没有会话被跳过、结果可信）→ 以它为准，不做取大。
  // 「取大」防的是跨拍竞态，但它同时挡住了**纠正**：一旦某个偏高的值进了缓存，
  // 之后所有正确的小值都会被挡住，客户端只能等那条 12 拍的自愈闸。
  // 有权威标记就不用猜了 —— 直接把真相换上去。
  if (next.authoritative === true && nextCost < prevCost) {
    return {
      ...next,
      ...fixed,
      cost: Math.round((nextCost + (pluginCost - Number(next.pluginCost ?? 0))) * 1e6) / 1e6,
    };
  }
  // steps 的粒度：两份都可能是「读盘时已经归一成 STEP_MINUTES 的」，但旧代码写下的快照
  // 里没有这个字段。漏了它客户端只能按 1 分钟读（3 分钟粒度的 step 会整体压缩到前 1/3），
  // 所以这里无条件兜成当前粒度 —— readTodaySnapshot / buildTodayCost 都保证 steps 已是这一档。
  const stepMin = Number(next.stepMin) > 0 ? Number(next.stepMin) : STEP_MINUTES;
  // ⚠️ `steps` / `hourly` **一律取更新的那份（next）**，不跟着上面 cost 的胜负走。
  // cost 比大小是为了「金额别往回跳」；曲线要的是「时刻分布别停在旧的一拍」—— 两件事。
  // 不分开的话：增量值（含当前会话还没落盘的一截、cost 更大）胜出 → 走 `{...prev}` →
  // 后台刚算出来的新 steps 被旧的盖回去，曲线要多滞后**一整轮**（45 秒）才跟上。
  // （2026-11-27 用户：「我当前消耗会进入折线图吗」—— 会，但原来这里会白拖一拍。）
  // next 是刚扫出来的（computeAndStoreToday / 刚读的快照），它只在「升级前写的旧快照、
  // 里面根本没有 steps」时才为空，那种情况回退 prev 的，免得把曲线整段清空。
  const shape = Array.isArray(next.steps) && next.steps.length > 0 ? next : prev;
  if (!Number.isFinite(prevCost) || prevCost <= nextCost) {
    const delta = pluginCost - Number(next.pluginCost ?? 0);
    return {
      ...next,
      ...fixed,
      stepMin,
      steps: Array.isArray(shape.steps) ? shape.steps : [],
      hourly: Array.isArray(shape.hourly) ? shape.hourly : [],
      sessionParents: pickSessionParents(prev, next),
      bySession: pickBySession(prev, next),
      sessionTitles: pickSessionTitles(prev, next),
      cost: Math.round((nextCost + delta) * 1e6) / 1e6,
      totalTokens: (Number(next.totalTokens ?? 0) || 0) + (pluginTokens - Number(next.pluginTokens ?? 0)),
    };
  }
  return {
    ...prev,
    ...fixed,
    stepMin,
    steps: Array.isArray(shape.steps) ? shape.steps : [],
    hourly: Array.isArray(shape.hourly) ? shape.hourly : [],
    sessionParents: pickSessionParents(prev, next),
    // ⚠️ 这一支是「增量的 cost 更大」时走的 —— 也就是**日常最常走的那一支**。
    // 少了这两行，prev 里那份可能只剩一条的 bySession 会把快照的完整表盖掉
    // （2026-11-28 用户：「bug了 我对话呢」：¥7.44 配 1 个会话）。
    bySession: pickBySession(prev, next),
    sessionTitles: pickSessionTitles(prev, next),
    cost: Math.round((prevCost + (pluginCost - Number(prev.pluginCost ?? 0))) * 1e6) / 1e6,
    totalTokens: (Number(prev.totalTokens ?? 0) || 0) + (pluginTokens - Number(prev.pluginTokens ?? 0)),
    // at 保持"算出来的时刻"语义（这里不重写它，写盘用的是 snapshot 自己那份）
    provisional: true,
  };
}

/** 后台重算（单飞）：同一时刻只跑一个，避免轮询把解压任务叠罗汉。 */
function scheduleTodayRecompute(ctx, config, state) {
  if (state.recompute !== null) return;
  state.recompute = (async () => {
    try {
      const snapshot = await computeAndStoreToday(ctx, config, state);
      // ⚠️ 必须过 mergeTodayMax（2026-11-02）：增量值里含当前会话**还没落盘**的实时消耗，
      // 直接用磁盘重算结果覆盖它，今日金额就会往回跳（1.2377 → 1.0588）。
      const merged = mergeTodayMax(state.cache.value, snapshot);
      // ⚠️ 但全量扫描**刚跑完**，这就是此刻能知道的最好结果，必须落成「已定型」
      //（2026-11-02 补）：mergeTodayMax 为了不丢实时成分会带 `provisional: true`，而
      // `resolveTodayCost` 的缓存命中条件正是 `provisional !== true` —— 带着它等于每一条
      // `?today=1` 都判成缓存未命中 → 又排一次全量扫描（客户端 partial 还会 3.2 秒补拉一轮），
      // 主进程被持续扫盘吃掉，表现就是「打开对话很慢」。
      state.cache.value = merged.provisional === true ? { ...merged, provisional: false } : merged;
      // 可疑空结果（有会话但今天一个都没筛出来）**不许被缓存满 staleMs**：
      // 落盘那边已经用 at:0 表达了不新鲜，内存里必须跟着立即允许重算，
      // 否则界面会拿着一个可疑的 0 硬撑 45 秒（2026-10-31 全量审查）。
      state.cache.expiresAt = todayValueUnreliable(snapshot) ? 0 : Date.now() + state.staleMs;
      // 重算里已经 await 过 loadPluginSpend，这里记的是最新账本版本号
      state.cache.spendAt = pluginSpendState.at;
      // 全量重算换了基线，增量缓存里的旧值全部作废 —— 否则同一会话在 TTL 内
      // 会拿「按旧基线算的增量」覆盖新结果（2026-10-31 全量审查）。
      todayIncrementCache.clear();
    } catch {
      // 后台失败不打扰任何人：界面上继续显示旧快照
    } finally {
      state.recompute = null;
    }
  })();
}

/** 「今日消耗」对外入口 —— 快照优先，现算兜底。
 *
 *  分层顺序（越靠前越快）：
 *    ① 内存缓存新鲜  → 直接给，partial=false
 *    ② 落盘快照      → 直接给，同时后台重算（这是消除冷启动卡顿的那一步）
 *    ③ 现算          → 只在「首次安装」「刚跨天」「快照文件损坏」时走到这里
 *
 *  `partial=true` 表示「这是旧值，后台正在算新的」，客户端会隔几秒再问一次。
 *  @returns {Promise<{value:object|null, partial:boolean}>} */
async function resolveTodayCost(ctx, config, state, reuse = null) {
  const now = Date.now();
  // ⚠️ 命中缓存前先比「插件自耗账本的版本号」（2026-11-27 用户：「这个计费的刷新太慢了」）。
  // `pluginSpendState.at` 是账本最后一次变动的时间戳，同步一记账它就变；缓存命中的三个条件
  // 原来只看 expiresAt / provisional，于是同步完的那 45 秒里**面板一直发旧数** ——
  // 客户端明明 force 拉了一次，服务端还是把缓存原样回去。
  // 现在账本一变就判未命中：要么现算，要么给快照但标 partial（3 秒后补拉）。
  // ⚠️ loadPluginSpend 内部 loaded 去重，进程内只会真读一次盘；冷启动的第一拍也因此拿得到真值
  //（否则 at 还是 0，判成「一直在变」→ 每拍都重算）。
  await loadPluginSpend(ctx);
  const spendAt = pluginSpendState.at;
  const spendDirty = state.cache.spendAt !== spendAt;
  // 带了 reuse（?session= 场景）就**强制重算**：当前会话的事件已经在手上，
  // 其余今天动过的会话指纹没变、直接命中持久化缓存 —— 于是这次重算是纯计算、
  // 零额外磁盘开销，正好用来做「今日消耗实时刷新」。走缓存反而会拿到旧值。
  if (reuse === null) {
    // ⚠️ provisional（增量算出来的不精确值）**不能当定型值命中缓存**（2026-10-31 审计 M2）：
    // ?session= 把它写进 state.cache.value 后，45 秒内的 ?today=1 会命中它、
    // 带着 partial=false 发回去，客户端于是 settled=true 压 20 秒不补拉，
    // 数字就锁在一个不精确值上。
    if (state.cache.value != null && state.cache.expiresAt > now && state.cache.value.provisional !== true && !spendDirty) {
      // 缓存里那份也可能是从空表快照继承来的（见 ensureSessionParents 的注释）
      ensureSessionParents(ctx, state.cache.value);
      // 旧代码写下的缓存里可能还留着子代理会话（见 foldSubagentSessionsIntoParents）
      if (state.cache.value != null && state.cache.value.bySession != null) {
        await foldSubagentSessionsIntoParents(ctx, state.cache.value.bySession);
      }
      return { value: state.cache.value, partial: state.recompute !== null };
    }
    const snapshot = await readTodaySnapshot(state.snapshotFile);
    if (snapshot != null) {
      // ⚠️ 增量值（provisional）可能**比快照大**（快照是几十秒前算的，而且看不见当前会话
      // 还没落盘的那一截），直接拿快照覆盖会让今日金额往回跳、而且带着 partial=false
      // 让客户端不再补拉，锁死在旧值上（2026-10-31 第二十二轮审计：实测 17.3 → 16.0）。
      // 2026-11-02 起统一走 mergeTodayMax（与后台重算同一条规则：只往大走）。
      const prev = state.cache.value;
      const chosen = mergeTodayMax(prev, snapshot);
      // 快照那份可能带着空父级表（旧代码写的 / 写盘那一刻扫空了）—— 这里补，别让平铺传出去
      ensureSessionParents(ctx, chosen);
      // 同理：旧快照的 bySession 里也留着子代理会话，读出来就地并进父会话
      if (chosen != null && chosen.bySession != null) {
        await foldSubagentSessionsIntoParents(ctx, chosen.bySession);
      }
      // 账本变过（同步刚记账）时，快照里的 pluginCost 已经是旧的 → 也按 partial 处理：
      // 客户端 3 秒后会补拉，补到的是后台重算后的新值，而不是傻等 45 秒。
      const forcedPartial = (chosen !== snapshot && chosen?.provisional === true) || spendDirty;
      // ⚠️ **写回缓存时必须清掉 provisional**（2026-11-29 实测发现，这才是「每 6 秒卡
      // 2.6 秒」的真正根因，跟快照过期阈值是 8 秒还是 20 秒毫无关系）。
      // 缓存命中的条件之一是 `provisional !== true`，而 `mergeTodayMax` 会带这个标记 ——
      // 不清掉就是死循环：这一拍未命中 → 读快照 → 又带上 → 下一拍再未命中……
      // 而且 `forcedPartial` 每拍为真 → 每拍都 `scheduleTodayRecompute`。
      // 实测症状：`?diag=1` 永远报 `cacheProvisional: true`，`?today=1` 采样 8 次里
      // 有一次 2940ms（撞上重算），其余 158~199ms 也全是「未命中快照」那条路。
      // `scheduleTodayRecompute` 那边早就这么清了（见它自己的注释），只有这一支漏了。
      // `forcedPartial` 上面已经算完，所以清标记不会吃掉「这一拍要补拉」的信号。
      state.cache.value = chosen != null && chosen.provisional === true ? { ...chosen, provisional: false } : chosen;
      state.cache.spendAt = spendAt;
      const age = chosen.at > 0 ? now - chosen.at : Number.POSITIVE_INFINITY;
      const fresh = age < state.staleMs;
      state.cache.expiresAt = now + (fresh && !forcedPartial ? state.staleMs - age : 3000);
      if (!fresh || forcedPartial) scheduleTodayRecompute(ctx, config, state);
      return { value: chosen, partial: !fresh || forcedPartial };
    }
  }
  // 快照不可用 / 带了 reuse：现算。reuse 路径算完同样落盘，下一次冷启动照样秒开。
  const value = await computeAndStoreToday(ctx, config, state, reuse);
  // buildTodayCost 里刚扫过父级，但那条路也被证明会空过一次 —— 统一兜一道，幂等、有值就放过
  ensureSessionParents(ctx, value);
  // 同 scheduleTodayRecompute：可疑空结果立即允许重算，别缓存满 staleMs。
  state.cache = {
    value,
    expiresAt: todayValueUnreliable(value) ? 0 : Date.now() + state.staleMs,
    // 这一份是在（buildTodayCost 里）刚读过账本之后算出来的，记下版本号
    spendAt: pluginSpendState.at,
  };
  todayIncrementCache.clear();
  // 可疑空结果必须如实标 partial（2026-10-31 审计 M4）：硬写 false 客户端就不补拉，
  // 一个可疑的 0 就真的长期显示下去了。
  // 「有会话被让路跳过」同理（2026-11-02 第二十轮）：这一拍少算了一个会话，必须让客户端补拉。
  return { value, partial: todayValueUnreliable(value) };
}

async function buildUsageStats(ctx, config) {
  const getService = typeof ctx.get === "function" ? ctx.get.bind(ctx) : null;
  const controller = getService?.("sessionController");
  const persistence = getService?.("sessionPersistence");
  const now = Date.now();
  // ⚠️ 要跟**自然日**对齐（2026-10-31 审计 L6）：
  // now - 89 天 = 今天的同一时刻，而统计是按北京自然日分行的，
  // 于是第 90 行只算到「当天此刻为止」，比其余 89 天少一截，看起来像那天特别省。
  // 改成「今天 0 点往前推 89 个整天」，窗口正好覆盖 90 个完整自然日。
  const cutoffMs = beijingDayStart(now) - (STATS_DAYS - 1) * 24 * 60 * 60 * 1000;
  // 列举会话要跨 DSH 版本：新版 sessionController.list() 返回 { items:[{ sessionId, updatedAt }] }
  // （已按活动降序，字段叫 sessionId）；旧版 sessionPersistence.list() 返回 [{ id, createdAt }]
  // （字段叫 id）。旧版 persistence 还提供 inspect()，新版改成 handle-based 的 open()，
  // 所以读取一律走已做三级兼容的 inspectPersistedSession，不再直接调 persistence.inspect。
  let sessionIds = [];
  let availableSessions = 0;
  if (typeof controller?.list === "function") {
    const listed = await controller.list({});
    const items = Array.isArray(listed) ? listed : (listed?.items ?? []);
    sessionIds = items.map((item) => (item && typeof item === "object" ? item.sessionId ?? item.id : void 0));
    availableSessions = sessionIds.length;
  } else if (typeof persistence?.list === "function") {
    const headers = await persistence.list();
    const list = Array.isArray(headers) ? headers : [];
    availableSessions = list.length;
    sessionIds = [...list]
      .filter((header) => header && typeof header.id === "string")
      .sort((a, b) => Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0))
      .map((header) => header.id);
  } else {
    throw new Error("会话持久化服务不可用");
  }
  const selected = sessionIds
    .filter((id) => typeof id === "string" && id !== "")
    .slice(0, clampNumber(config?.statsSessionLimit, 10, 2000, STATS_MAX_SESSIONS));
  const daily = new Map();
  let cursor = 0;
  let scannedSessions = 0;
  let failedSessions = 0;
  const worker = async () => {
    while (cursor < selected.length) {
      const sessionId = selected[cursor++];
      try {
        const inspected = await inspectPersistedCached(ctx, sessionId);
        collectDailyUsage(
          inspected?.events ?? [],
          config,
          detectModel({ requestHeader: () => void 0, requestContext: () => void 0, events: inspected?.events ?? [] }),
          cutoffMs,
          daily,
          sessionId,
        );
        scannedSessions++;
      } catch {
        failedSessions++;
      }
      // 同 buildTodayCost：统计要扫几十个会话，每个解压 700 ms，必须逐个让出，
      // 否则打开统计面板那一下整页都会卡住。
      await new Promise((resolve) => setImmediate(resolve));
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, selected.length) }, () => worker()));

  const rows = recentDayKeys(STATS_DAYS, now).map((date) => {
    const day = daily.get(date);
    if (day == null) {
      return {
        date,
        ...emptyTokenBucket(),
        totalTokens: 0,
        cost: 0,
        sessions: 0,
        byModel: [],
        peak: emptyTokenBucket(),
        offpeak: emptyTokenBucket(),
        peakCost: 0,
        offpeakCost: 0,
        // ⚠️ 这 7 个 web* 键一个都不能少（2026-10-31 审计 L1）：
        // 下面汇总时是 acc.webSearchCalls += day.webSearchCalls，0 + undefined = NaN，
        // JSON.stringify 把 NaN 写成 null，客户端 num() 又把它吃成 0 ——
        // 于是「网页工具」90 天汇总恒为 0，而实际天天在用。
        webSearchCalls: 0,
        webFetchCalls: 0,
        webSearchLlm: 0,
        webSearchBillable: 0,
        webFetchBillable: 0,
        webSearchCost: 0,
        webFetchCost: 0,
        webToolCost: 0,
      };
    }
    return {
      date,
      inputTokens: day.inputTokens,
      outputTokens: day.outputTokens,
      cacheReadTokens: day.cacheReadTokens,
      cacheWriteTokens: day.cacheWriteTokens,
      totalTokens: day.totalTokens,
      cost: day.cost,
      sessions: day.sessionIds.size,
      byModel: [...day.byModel.values()],
      peak: day.peak,
      offpeak: day.offpeak,
      peakCost: day.peakCost,
      offpeakCost: day.offpeakCost,
      webSearchCalls: day.webSearchCalls,
      webFetchCalls: day.webFetchCalls,
      // 这天有几次搜索拿到了「走服务端 Messages 搜索」的直接证据（web/deepseek-search-llm-request）。
      // collectDailyUsage 一直在累加它，但之前没带出来，统计面板看不到。
      webSearchLlm: day.webSearchLlm,
      webSearchBillable: day.webSearchBillable,
      webFetchBillable: day.webFetchBillable,
      webSearchCost: day.webSearchCost,
      webFetchCost: day.webFetchCost,
      webToolCost: day.webSearchCost + day.webFetchCost,
    };
  });
  // ── 已结算的历史日（跨天时从「今日快照」转存下来的，见 settleStaleTodaySnapshot）──
  // 统计本身会重扫会话算历史，所以这里按**较大值**合并、且只补差额：
  // 快照可能含「强制退出时还没落盘的那段 usage」，那是快照独有的；
  // 但若重扫已经算得更多（会话最终落盘了），就以重扫为准，绝不重复计数。
  // 差额记进「空闲」桶 —— 快照没留时段明细，按低峰价补是最保守的取整，
  // 并且能保住 peakCost + offpeakCost + webToolCost === cost 这个不变量。
  // token 分项不动：改了会让「各分项之和 === totalTokens」也对不上。
  const settledDaily = await readDailySettled(siblingFilePath(ctx, DAILY_SETTLED_FILENAME));
  if (Object.keys(settledDaily).length > 0) {
    for (const row of rows) {
      const rec = settledDaily[row.date];
      if (rec == null) continue;
      const extra = rec.cost - row.cost;
      if (!(extra > 1e-7)) continue;
      row.cost += extra;
      row.offpeakCost += extra;
    }
  }

  const total = rows.reduce((acc, day) => {
    acc.inputTokens += day.inputTokens;
    acc.outputTokens += day.outputTokens;
    acc.cacheReadTokens += day.cacheReadTokens;
    acc.cacheWriteTokens += day.cacheWriteTokens;
    acc.totalTokens += day.totalTokens;
    acc.cost += day.cost;
    // —— 细分维度：与上方总额同口径，只做拆分，不改变金额 ——
    addTokenUsage(acc.peak, day.peak);
    addTokenUsage(acc.offpeak, day.offpeak);
    acc.peakCost += day.peakCost;
    acc.offpeakCost += day.offpeakCost;
    acc.webSearchCalls += day.webSearchCalls;
    acc.webFetchCalls += day.webFetchCalls;
    acc.webSearchBillable += day.webSearchBillable;
    acc.webFetchBillable += day.webFetchBillable;
    acc.webSearchCost += day.webSearchCost;
    acc.webFetchCost += day.webFetchCost;
    acc.webToolCost += day.webToolCost;
    for (const item of day.byModel ?? []) {
      let entry = acc.byModel.get(item.model);
      if (entry == null) {
        entry = { model: item.model, ...emptyTokenBucket(), totalTokens: 0, cost: 0 };
        acc.byModel.set(item.model, entry);
      }
      addTokenUsage(entry, item);
      entry.totalTokens += item.totalTokens;
      entry.cost += item.cost;
    }
    return acc;
  }, {
    ...emptyTokenBucket(),
    totalTokens: 0,
    cost: 0,
    byModel: new Map(),
    peak: emptyTokenBucket(),
    offpeak: emptyTokenBucket(),
    peakCost: 0,
    offpeakCost: 0,
    webSearchCalls: 0,
    webFetchCalls: 0,
    webSearchBillable: 0,
    webFetchBillable: 0,
    webSearchCost: 0,
    webFetchCost: 0,
    webToolCost: 0,
  });
  return {
    days: rows,
    // byModel 内部用 Map 聚合，返回前转成可直接 JSON 序列化的数组
    total: { ...total, byModel: [...total.byModel.values()] },
    rangeDays: STATS_DAYS,
    scannedSessions,
    failedSessions,
    availableSessions,
    limited: availableSessions > selected.length,
    generatedAt: now,
  };
}

/** 会话 id 归一化：客户端传的是裸 UUID（DSH 的 sessionId prop），
 *  会话列表摘要和持久化目录用的是 `session-<uuid>`。比较父子关系前必须先抹平，
 *  否则同一棵树永远匹配不上（这正是「子代理一直是 0 个」的一半原因）。 */
function sessionIdKey(id) {
  if (typeof id !== "string" || id === "") return "";
  return id.startsWith("session-") ? id.slice("session-".length) : id;
}

/** 切出「这个会话自己的事件」，丢掉 seeded（fork / resume）日志里整段继承的前缀。
 *
 *  为什么必须切：`buildForkSeed` 把源会话的事件 **slice 整段复制**进子会话日志，
 *  时间戳原样保留。fork 队友（智能体团队 context:"fork"、`subagent_fork`）都是这种。
 *  不切就会把父会话的历史**再算一遍** —— 子会话自己那一份是「本会话消耗」翻倍，
 *  而今日 / 统计是**按会话逐个累加**的，父 + 子两条日志各算一次 = 今天凭空多出一截钱。
 *
 *  切点优先用权威标记：`session/end-seed` 事件（语义是「之前都是种子，之后才属于我」），
 *  它之后的第一个事件就是自己的。没有这个标记时退回时间比较：seeded 会话的 createdAt
 *  晚于全部继承事件，所以 `ev.time >= header.createdAt` 就是自己产生的事件。
 *  非 seeded 会话原样返回（绝大多数会话走这条，零开销）。 */
/** 事件时间归一化成毫秒（time/at/ts/createdAt，秒级自动乘 1000，拿不到给 0）。
 *  只用来判「这份事件里有没有今天的用量」，不参与计费 —— 计费走 collectDailyUsage
 *  的 stepStartTimes，口径必须保持唯一。 */
function eventTimeMs(event) {
  if (event == null || typeof event !== "object") return 0;
  const raw = event.time ?? event.at ?? event.ts ?? event.createdAt;
  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) return n < 1e11 ? n * 1000 : n;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

/** 这份事件里有没有「今天产生的、带 usage 的」助手消息。
 *  今日全量用它判「服务路给的是不是残缺/过期数据」，见 worker 里的解盘兜底。 */
/** 今日全量扫描用：优先从 live 会话拿事件（2026-11-29）。
 *
 *  正在跑的会话，它最新那几轮事件还在内存里（sessions.get 拿到的那个对象），磁盘上是旧的 ——
 *  这就是「全量算出来的总是比点进去看到的少一截」「切走的对话要靠轮转单独去问」的根因。
 *  这里直接把内存那份交给今日扫描，一次全量就能拿到实时值，不用再解压。
 *
 *  只在「确实含今天的 usage」时才认：刚装载完还没跑、或事件还没进内存时返回 null，
 *  调用方照旧走磁盘那条路（那是原来的行为，不能因为这条新路把会话漏掉）。
 *  ⚠️ 判据刻意宽松（有今天的 usage 就信）—— 宁可多算一次也不漏；万一拿到的是残缺快照，
 *  结果是偏小，而客户端有逐会话取大兜着，不会把数字往回拉。 */
function liveEventsFor(getService, sessionId, dayStart) {
  try {
    const sessions = getService?.("sessions");
    if (sessions == null || typeof sessions.get !== "function") return null;
    const session = pickLiveSession(sessions, sessionId);
    if (session === void 0 || session === null) return null;
    const events = sessionEvents(session);
    if (!Array.isArray(events) || events.length === 0) return null;
    if (!hasTodayBillable(events, dayStart)) return null;
    return { events, meta: session?.header ?? null };
  } catch {
    return null;
  }
}

function hasTodayBillable(events, dayStart) {
  for (const event of events ?? []) {
    if (event?.type !== "assistant/message" || event.data?.usage == null) continue;
    if (eventTimeMs(event) >= dayStart) return true;
  }
  return false;
}

/** 这个文件今天**可能**有花销吗 —— 与 `collectDailyUsage` 的三类计费入口同口径。
 *
 *  ⚠️ 和 `hasTodayBillable` 的区别（2026-11-29 用户问「不会又有 bug 吧」时查出来的）：
 *  那个只认 `assistant/message`，而真正计钱的 `collectDailyUsage` 还有两类：
 *    · `compaction/summary`（上下文压缩，有完整 usage、没有 step）
 *    · `tool/call` 的 web_search / web_fetch（按次 ¥0.005）
 *  拿只认一类的判据当**缓存闸**，会把「今天只做了压缩」或「今天只搜过网页」的会话
 *  误判成「今天没花钱」，然后跳过 5 分钟不解盘 —— 那期间它的钱就漏了。
 *  所以缓存闸必须用这个严格版；`hasTodayBillable` 保持原样，它守的是 `needDisk`
 *  「服务路给了旧快照」那条，宽松一点只是多读一次盘，不会漏数。
 *
 *  ⚠️ 判据刻意比计费**更宽**（时刻用 eventTimeMs、web 调用不看计费起点）：
 *  宽了最坏是多解一次盘，窄了才是漏数。
 *  @returns {boolean} true = 今天可能有消耗，不许跳过解盘 */
function couldSpendToday(events, dayStart) {
  for (const event of events ?? []) {
    if (event == null || typeof event !== "object") continue;
    if (!(eventTimeMs(event) >= dayStart)) continue;
    if (event.type === "assistant/message" && event.data?.usage != null) return true;
    if (event.type === "compaction/summary" && event.data?.usage != null) return true;
    if (event.type === "tool/call") {
      const name = event.data?.name;
      if (name === "web_search" || name === "web_fetch") return true;
    }
  }
  return false;
}

function ownEventsOf(header, events) {
  if (!Array.isArray(events) || events.length === 0) return [];
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    if (ev != null && ev.type === "session/end-seed") {
      const own = events.slice(i + 1);
      // ⚠️ **只有明确标记 `isSeeded: true` 的会话才是 fork，才该切前缀**（2026-11-28 定论）。
      // `session/end-seed` 并不是"fork 前缀结束"的专用标记 —— DSH 给**被恢复 / 续跑过的
      // 会话**也会在中途补一条。实测子代理会话：765 条事件、end-seed 落在第 751 条、
      // `isSeeded: false`、与父会话逐条比对 **0/751 相同** —— 前面 751 条就是它自己跑的
      // （12,733,712 token）。按"end-seed 之前一律切掉"处理只剩 13 条 / 140,224 token，
      // **差了 90 倍**，界面显示「子代理 140.2K」，而真实值是一千多万。
      // 原护栏（2026-11-01 为根会话加的）要求 `isRootSession(header)`，而子会话一律带
      // parentSession → 判假 → 护栏一次都没生效。现在直接以 `isSeeded` 为准，不留猜的空间。
      if (header?.isSeeded !== true) return events;
      // isSeeded 为真但切完一条 usage 都不剩 → 当护栏失效处理，退回全量（别造 0）
      if (!hasUsageEvents(own)) return events;
      return own;
    }
  }
  if (header?.isSeeded === true && typeof header.createdAt === "number") {
    return events.filter((ev) => ev != null && (typeof ev.time !== "number" || ev.time >= header.createdAt));
  }
  return events;
}

/** 这批事件里有没有「带 usage 的 assistant/message」——判断切完是不是什么都没剩。 */
function hasUsageEvents(events) {
  for (const ev of events ?? []) {
    if (ev != null && ev.type === "assistant/message" && ev.data?.usage != null) return true;
  }
  return false;
}

/** 根会话 = 没有父会话、也没有委派深度。字段名随 DSH 版本变，认不出就当根。 */
function isRootSession(header) {
  if (header == null || typeof header !== "object") return false;
  const parent = header.parentSessionId ?? header.parentSession ?? header.parentId ?? header.parent ?? "";
  if (typeof parent === "string" && parent !== "") return false;
  const depth = Number(header.delegationDepth ?? 0);
  return !Number.isFinite(depth) || depth === 0;
}

/** 列出全部会话并带上父子关系（跨 DSH 版本）。
 *  @returns {Promise<Array<{id:string,parentId:string,origin:string}>>}
 *
 *  这是枚举子代理的**主要**依据，不是备用方案。DSH 的 sessionController.list() 每个
 *  摘要都经过 listFields(header)，里面会带出 parentSessionId / origin；旧版
 *  sessionPersistence.list() 通常没有这两项，那就只能退回 subagents 服务那条路。 */
// 子代理枚举要「列一遍所有会话」。本机 240+ 个会话目录时这一趟实测 30 ms，
// 而它原来**每个请求都重新列**（`sessionStampMap` 有 5 秒缓存，这里没有）——
// 于是连 27 帧的小会话也要 30 ms 起步。列表只用来认亲子关系，5 秒新鲜度足够：
// 新建的子会话最多晚 5 秒被发现，而团队补拉本来就是 15 秒一轮。
const LIST_ROWS_TTL_MS = 5 * 1000;
let listRowsCache = { at: 0, rows: [] };

async function listSessionRows(ctx) {
  const nowAt = Date.now();
  if (nowAt - listRowsCache.at < LIST_ROWS_TTL_MS) return listRowsCache.rows;
  const getService = typeof ctx.get === "function" ? ctx.get.bind(ctx) : null;
  const rows = [];
  const push = (id, parentId, origin) => {
    if (typeof id !== "string" || id === "") return;
    rows.push({
      id,
      parentId: typeof parentId === "string" ? parentId : "",
      origin: typeof origin === "string" ? origin : "",
    });
  };
  const controller = getService?.("sessionController");
  if (typeof controller?.list === "function") {
    try {
      const listed = await controller.list({});
      const items = Array.isArray(listed) ? listed : (listed?.items ?? []);
      for (const item of items) {
        if (item == null || typeof item !== "object") continue;
        push(item.sessionId ?? item.id, item.parentSessionId ?? item.parentSession, item.origin);
      }
      if (rows.length > 0) {
        listRowsCache = { at: nowAt, rows };
        return rows;
      }
    } catch {
      /* 新版列不出来就试旧版 */
    }
  }
  // 0.3.0 起 sessionQuery 是后端无关的会话语料入口（当前 profile 由 session-query-sqlite 提供）。
  // sessionController.list 拿不到时（如持久化后端换成 SQLite、controller 未带出子代理行）用它补全；
  // 每个 SessionRecord 带 header，parentSession 仍在 header 上，不能假设行本身有该字段。
  const sessionQuery = getService?.("sessionQuery");
  if (typeof sessionQuery?.listSessions === "function") {
    try {
      const listed = await sessionQuery.listSessions();
      for (const rec of Array.isArray(listed) ? listed : []) {
        if (rec == null || typeof rec !== "object") continue;
        const header = rec.header != null && typeof rec.header === "object" ? rec.header : rec;
        push(header.id ?? header.sessionId ?? rec.id, header.parentSession ?? header.parentSessionId, header.origin ?? rec.origin);
      }
      if (rows.length > 0) {
        listRowsCache = { at: nowAt, rows };
        return rows;
      }
    } catch {
      /* 查询服务不可用就试旧版持久化列表 */
    }
  }
  const persistence = getService?.("sessionPersistence");
  if (typeof persistence?.list === "function") {
    try {
      const headers = await persistence.list();
      for (const h of Array.isArray(headers) ? headers : []) {
        if (h == null || typeof h !== "object") continue;
        push(h.id ?? h.sessionId, h.parentSession ?? h.parentSessionId, h.origin);
      }
    } catch {
      /* 两套都不可用就是没有 */
    }
  }
  return rows;
}

/**
 * 把子代理会话并进父会话，并从明细表里删掉它们。
 *
 * 2026-11-28 用户：「子代里不要显示单独一栏」—— 截图里「balance」分组下并排列着
 * 「balance-dsh ¥13.6513」和「你是代码审查员。目标：在 DSH… ¥1.0611」，后者是
 * 我这个会话派出去的 subagent，标题就是它的提示词首句。
 *
 * 为什么会出现：`sessionController.list()` 把 subagent / workflow 子会话**也当成独立
 * 会话**返回（它们确实是独立的 `session.v4.jsonl.zstd`，只是 header 里
 * `parentSession` 指向父会话、`delegationDepth` 为 1）。于是「今日各对话」一个对话
 * 拖出一串子代理行，而它们的花费在「子代理」三行里**已经单独算过一遍** ——
 * 同一笔钱在同一张表里出现两次。
 *
 * 处理：cost / totalTokens **并进父会话那一格**，再删掉子会话的键。
 * ⚠️ 必须「并进」而不是「删掉」：`sum(bySession)` 要能继续解释 `today.cost`。
 * 直接删会变成「合计 ¥15.19」配一堆加起来只有 ¥14.13 的明细 —— 正是
 * 「账对不上」那种观感（用户对这类矛盾很敏感，见 mergeTodayMax 那几轮）。
 * ⚠️ 拿不到父子关系时**原样返回**：宁可多一行，不可丢钱。
 * ⚠️ 判据用 `listSessionRows` 的 `parentId`，**不要用目录名**：目录名形态
 * （裸 UUID vs `session-<uuid>`）这次实测确实 14/14 对得上，但那是 DSH 的实现细节，
 * 而且老版本可能全裸。`parentId` 是列表接口自己的字段，稳得多。
 */
async function foldSubagentSessionsIntoParents(ctx, bySession) {
  try {
    const rows = await listSessionRows(ctx);
    const parentOf = new Map();
    for (const row of rows) {
      const child = sessionIdKey(row.id);
      const parent = sessionIdKey(row.parentId);
      if (child === "" || parent === "" || child === parent) continue;
      parentOf.set(child, parent);
    }
    if (parentOf.size === 0) return bySession;
    // 实测 `delegationDepth` 都是 1（一层），但子代理再派子代理就可能是两层 ——
    // 所以按「这一轮有没有搬动」收敛，最多 4 轮，绝不写死一层。
    for (let round = 0; round < 4; round += 1) {
      let moved = 0;
      for (const [child, parent] of parentOf) {
        const rec = bySession[child];
        if (rec == null) continue;
        const base = bySession[parent];
        bySession[parent] = {
          cost: Number(base?.cost ?? 0) + Number(rec.cost ?? 0),
          totalTokens: Number(base?.totalTokens ?? 0) + Number(rec.totalTokens ?? 0),
        };
        delete bySession[child];
        moved += 1;
      }
      if (moved === 0) break;
    }
    return bySession;
  } catch {
    return bySession;
  }
}

/** 汇总某会话的所有子代理后代会话的 usage（跨时段精确计费，与主会话分开）。
 *  @param ctx DSH 上下文（用于 subagents 服务 + 跨版本持久化会话读取）
 *  @param sessionId 父会话 id
 *  @param config 插件配置
 *
 *  两条枚举路径，缺一条就会在某种 DSH 版本上永远拿到 0：
 *   ① subagents.listDescendants —— 官方口径，但它内部要求 sessions + sessionQuery +
 *      subagentCatalog 投影三个同时在线，任何一个缺失就抛 SubagentError。原来的实现
 *      直接 `catch { descendants = [] }`，于是**这条唯一路径一失败就等于「没有子代理」**，
 *      面板上那两行永远不出现，而且没有任何日志（2026-10-31：「把子智能体的消费也算上」）。
 *   ② 会话列表摘要里的 parentSessionId —— 不依赖任何投影，只要有 sessionController.list()
 *      就能建出父子图。子代理还能再派子代理，所以按层展开而不是只看直接子级。
 *  两条取并集：服务可用时多一层保险，服务不可用（实测就是这种）时②独立成立。 */
async function sumSubagentUsage(ctx, sessionId, config) {
  if (ctx == null || sessionId === "") return { usage: null };
  const rootKey = sessionIdKey(sessionId);
  // 短期备忘：同一会话在 1.5 秒内被问多次（消耗行 + 团队补拉 + 今日增量走的是同一条出口）
  // 直接复用，不再重列子代理、也不再逐个子会话查缓存 —— 那一段实测 36~97 ms。
  const configSig = configSignature(config);
  const hit = subagentMemo.get(rootKey);
  if (hit !== void 0 && hit.configSig === configSig && Date.now() - hit.at < SUBAGENT_MEMO_MS) {
    // ⚠️ 必须给副本：调用方会往 byModel 桶上标 cost、往 children 里加字段，
    // 直接返回备忘里那份就等于把「已标价」的桶写回缓存，下次重复乘（AGENTS 有这条铁律）。
    try {
      return JSON.parse(hit.json);
    } catch {
      /* 序列化失败就当没命中 */
    }
  }
  const value = await sumSubagentUsageUncached(ctx, sessionId, config);
  try {
    subagentMemo.set(rootKey, { at: Date.now(), configSig, json: JSON.stringify(value) });
    if (subagentMemo.size > 64) {
      const oldest = subagentMemo.keys().next().value;
      if (oldest !== void 0) subagentMemo.delete(oldest);
    }
  } catch {
    /* 备忘写不进去不影响结果 */
  }
  return value;
}

async function sumSubagentUsageUncached(ctx, sessionId, config) {
  if (ctx == null || sessionId === "") return { usage: null };
  const rootKey = sessionIdKey(sessionId);
  const childIds = new Set();
  const seenKeys = new Set([rootKey]);
  let source = "none";
  // 路径①：官方服务（可空探测，缺失不影响下面）
  const subagentsSvc = typeof ctx.get === "function" ? ctx.get("subagents") : void 0;
  const listDescendants =
    subagentsSvc != null && typeof subagentsSvc.listDescendants === "function"
      ? subagentsSvc.listDescendants.bind(subagentsSvc)
      : void 0;
  if (listDescendants != null) {
    try {
      const descendants = await listDescendants(sessionId);
      for (const e of Array.isArray(descendants) ? descendants : []) {
        if (e == null || typeof e !== "object") continue;
        if (typeof e.id !== "string" || e.id === "") continue;
        const key = sessionIdKey(e.id);
        if (key === "" || seenKeys.has(key)) continue;
        seenKeys.add(key);
        childIds.add(e.id);
      }
      if (childIds.size > 0) source = "service";
    } catch {
      /* 投影不全时它必抛；不是错误，走路径② */
    }
  }

  // 路径②：从会话摘要的 parentSessionId 建父子图，逐层展开
  try {
    const rows = await listSessionRows(ctx);
    const byParent = new Map();
    for (const row of rows) {
      const parentKey = sessionIdKey(row.parentId);
      if (parentKey === "") continue;
      if (!byParent.has(parentKey)) byParent.set(parentKey, []);
      byParent.get(parentKey).push(row.id);
    }
    let frontier = [rootKey];
    while (frontier.length > 0) {
      const next = [];
      for (const parentKey of frontier) {
        for (const childId of byParent.get(parentKey) ?? []) {
          const key = sessionIdKey(childId);
          if (key === "" || seenKeys.has(key)) continue;
          seenKeys.add(key);
          childIds.add(childId);
          next.push(key);
        }
      }
      frontier = next;
    }
    if (childIds.size > 0 && source === "none") source = "catalog";
  } catch {
    /* 列不出来就当没有子代理 */
  }

  if (childIds.size === 0) return { usage: null, debug: { source } };

  // 2) 对每个子代理读取持久化事件并求和
  const empty = () => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 });
  const peak = empty();
  const offpeak = empty();
  const byModelMap = new Map(); // model -> { model, peak, offpeak }
  let count = 0;
  // ⚠️ 网页工具费与图片张数必须一起搬出去（2026-11-01 审计 P0-2）。
  // 原来出口只搬 token 和 byModel：子代理若只调了 search/fetch、没产生 token，
  // `totalTokens` 是 0，客户端 `hasSubagent` 判假、整行不显示，而今日却算了那 ¥0.005/次
  // —— 用户看到的就是「今日 ¥10.045 / 消耗行 ¥10.040」永远差一个网页工具费，
  // 且子代理越多差得越多。sumEventsUsage 早就返回这些字段（lib/index.js:1661 ...webTools），
  // 是这里把它们丢了。
  const web = { webSearchCalls: 0, webFetchCalls: 0, webSearchBillable: 0, webFetchBillable: 0, webToolCost: 0 };
  let imageCount = 0;
  // 每个子会话自己的费用（含智能体团队的 teammate）：出口一并返回，
  // 团队区按人头展示就靠它。普通 subagent / workflow 子代理也在这张表里，不额外开销。
  const children = [];
  // 诊断用：每个子会话到底读到了多少事件、算出多少 token（?diag=1 才回传）。
  // 子代理恒 0 的那类问题，没有这张表就只能靠猜（2026-11-28 连踩三轮）。
  const debugChildren = [];
  // 上限：子代理会话虽然通常比主会话小，但这里是每轮 ?session= 都会跑的路径，
  // 一个会开很多子代理的长对话要防止它变成几百次串行解压（主线程同步 CPU）。
  const scanIds = [...childIds].slice(0, SUBAGENT_MAX_SESSIONS);
  // 子会话也吃聚合缓存（键 = id + updatedAt 指纹 + 配置签名）：
  // 已经关掉的子代理 / 队员只解压一次，之后每次 `?session=` 都是 0 解压；
  // 还在写的子会话指纹一变就 miss，回到原来的路径（4 秒节流照旧）。
  await ensureAggCacheLoaded(ctx);
  for (const id of scanIds) {
    try {
      // ⚠️ 必须带 minIntervalMs（2026-11-01 审计 P1）：这条循环在**每轮 `?session=`**
      // 都会跑（流式输出时约 600ms 一次），而活着的队友每写一条 `updatedAt` 就变，
      // 只看指纹等于每 600ms 把每个活跃子会话的 zstd 完整解压一遍（fork 队友的日志
      // 就是父会话全量副本，几十 MB / 几百 ms 同步 CPU）。插件与 DSH 同进程 ——
      // 表现就是「开着团队干活时整页发卡」。节流到 SESSION_REREAD_MIN_MS 后
      // 最多每 4 秒重读一次，数字最多晚 4 秒（补拉本来就是 15 秒一轮）。
      // ⚠️ **子代理会话一律走磁盘，不走服务路、也不走聚合缓存**（2026-11-28 定稿）。
      // 两个坑叠在这里：
      //   ① 服务路对子代理返回的是**残缺事件**（实测 outputTokens 只有 2、
      //      cacheRead 12 万，而磁盘上是 1273 万）—— 它有 usage，所以
      //      `hasBillableEvents` 挡不住，只能靠 preferDisk 强制绕开；
      //   ② 聚合缓存按 `id + updatedAt` 做键，子会话结束后 `updatedAt` 不再变，
      //      一次读错就**永久命中**，后面怎么修读取路径都看不见效果。
      // 新鲜度交给 `inspectPersistedCached` 自己的 stamp + SESSION_REREAD_MIN_MS 节流，
      // 那一层已经按 stamp 失效，不会拿到冻结的旧事件。
      let u = null;
      {
        // 子会话（队友 / 子代理）同样按体量自适应：fork 出来的队友日志就是父会话全量副本，
        // 常常比父会话还大。用同一个 sessionRereadMinMs 走同一套上下限。
        const inspected = await inspectPersistedCached(ctx, id, sessionRereadMinMs(id), { preferDisk: true });
        const events = Array.isArray(inspected?.events) ? inspected.events : [];
        // ⚠️ fork 出来的子会话（智能体团队的 context:"fork" 队友、subagent_fork）**整段继承
        // 了父会话的事件前缀**（buildForkSeed 直接把源事件 slice 复制进新日志），
        // 原样求和等于把父会话的历史再算一遍 —— 一个 fork 队友就能让「本会话消耗」翻倍。
        // 切法见 ownEventsOf（优先 session/end-seed 下标，退化为 createdAt 时间比较）。
        const ownEvents = ownEventsOf(inspected?.meta, events);
        debugChildren.push({
          id,
          events: events.length,
          own: ownEvents.length,
          meta: inspected?.meta == null ? null : "ok",
        });
        // 子会话的聚合同样按内容签名备忘：11 个子会话一轮下来是 11 × 5 趟遍历，
        // 内容没变时完全可以 0 遍历（见 memoSessionUsage）。config 签名一并带上。
        u = memoSessionUsage(
          `S\u0000${id}\u0000${eventsSignature(ownEvents)}\u0000${configSignature(config)}`,
          () => sumEventsUsage(ownEvents, config),
        );
      }
      if (u === null || u === void 0) continue;
      count++;
      // ⚠️ **必须判空**（2026-11-28 自己踩的）：命中聚合缓存时不会进上面的读取分支，
      // `debugChildren` 是空的，`debugChildren[-1].tokens` 直接 TypeError ——
      // 而它在 `count++` 之后、所有 bucket 累加之前，异常被外层 catch 吞掉，
      // 表现就是「counted=1 但 totalTokens=0」，比不加诊断还糟。
      {
        const lastDebug = debugChildren[debugChildren.length - 1];
        if (lastDebug != null) lastDebug.tokens = Number(u.totalTokens ?? 0);
      }
      const uPeak = u.peak ?? empty();
      const uOffpeak = u.offpeak ?? empty();
      peak.inputTokens += uPeak.inputTokens;
      peak.outputTokens += uPeak.outputTokens;
      peak.cacheReadTokens += uPeak.cacheReadTokens;
      peak.cacheWriteTokens += uPeak.cacheWriteTokens;
      offpeak.inputTokens += uOffpeak.inputTokens;
      offpeak.outputTokens += uOffpeak.outputTokens;
      offpeak.cacheReadTokens += uOffpeak.cacheReadTokens;
      offpeak.cacheWriteTokens += uOffpeak.cacheWriteTokens;
      // 网页工具费按「次数 × 单价」逐段累加，绝不乘峰谷倍率（与服务端主链路同一口径）
      web.webSearchCalls += Number(u.webSearchCalls ?? 0);
      web.webFetchCalls += Number(u.webFetchCalls ?? 0);
      web.webSearchBillable += Number(u.webSearchBillable ?? 0);
      web.webFetchBillable += Number(u.webFetchBillable ?? 0);
      web.webToolCost += Number(u.webToolCost ?? 0);
      imageCount += Number(u.imageCount ?? 0);
      // 每个子会话单独的费用：口径与客户端 computeSplitCost 一致（各模型桶求和 + 网页工具费，
      // 后者按次计费、不乘峰谷）。智能体团队按人头展示就靠这张表。
      {
        const peakFactor = peakMultiplierOf(config);
        let childCost = Number(u.webToolCost ?? 0) || 0;
        for (const b of u.byModel ?? []) {
          childCost += estimateCost(b, catalogPricing(config, b.model, b.era), peakMultiplierOf(config, b.era));
        }
        children.push({
          sessionId: id,
          tokens: Number(u.totalTokens ?? 0) || 0,
          cost: childCost,
        });
      }
      // 子代理也可能换模型，按模型同样分桶聚合。
      // ⚠️ 键必须带 era（2026-10-31 审计 L5）：出口处是按
      // estimateCost(b, catalogPricing(config, b.model, b.era), ...) 算钱的，
      // 原来只按 model 分桶、桶里没有 era → b.era 恒 undefined → 一律用**当前**价。
      // 于是跨过调价点的老子代理用量被按新价重算（旧价贵 50%，方向是低估），
      // 而且同一个 model 在新旧两段被并成一桶，「各模型之和 = 总额」当场破。
      for (const b of u.byModel ?? []) {
        const bucketKey = b.model + "\u0000" + (b.era ?? "");
        let be = byModelMap.get(bucketKey);
        if (!be) {
          be = { model: b.model, era: b.era, peak: empty(), offpeak: empty() };
          byModelMap.set(bucketKey, be);
        }
        be.peak.inputTokens += b.peak.inputTokens;
        be.peak.outputTokens += b.peak.outputTokens;
        be.peak.cacheReadTokens += b.peak.cacheReadTokens;
        be.peak.cacheWriteTokens += b.peak.cacheWriteTokens;
        be.offpeak.inputTokens += b.offpeak.inputTokens;
        be.offpeak.outputTokens += b.offpeak.outputTokens;
        be.offpeak.cacheReadTokens += b.offpeak.cacheReadTokens;
        be.offpeak.cacheWriteTokens += b.offpeak.cacheWriteTokens;
      }
    } catch {
      // 该子代理读取失败则跳过
    }
    // 每个会话后让出主线程：插件和 DSH 同进程，连着解压十几个会把 UI 卡住
    await new Promise((resolve) => {
      if (typeof setImmediate === "function") setImmediate(resolve);
      else setTimeout(resolve, 0);
    });
  }
  if (count === 0) {
    return { usage: null, debug: { source, scanned: scanIds.length, counted: 0, scanIds, children: debugChildren } };
  }
  const inputTokens = peak.inputTokens + offpeak.inputTokens;
  const outputTokens = peak.outputTokens + offpeak.outputTokens;
  const cacheReadTokens = peak.cacheReadTokens + offpeak.cacheReadTokens;
  const cacheWriteTokens = peak.cacheWriteTokens + offpeak.cacheWriteTokens;
  const billedInputTokens = inputTokens + cacheReadTokens + cacheWriteTokens;
  const usage = {
    inputTokens,
    outputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    billedInputTokens,
    totalTokens: billedInputTokens + outputTokens,
    peak,
    offpeak,
    byModel: [...byModelMap.values()],
    // 出口补齐网页工具费 / 张数（客户端 computeSplitCost 会把它加进金额）
    ...web,
    imageCount,
    sessions: count,
  };
  return { usage, children, debug: { source, scanned: scanIds.length, counted: count, scanIds, children: debugChildren } };
}

/**
 * 从会话事件里解出智能体团队（Agent Teams）的 roster。
 *
 * 为什么读事件而不是读 ctx.agentTeams / agentTeam 投影：
 *   ① roster 的权威来源就是本会话自己落的 `team/member` 事件（持久化投影也是从它 fold 出来的），
 *      事件在任何环境下都拿得到，服务和投影则可能没启用；
 *   ② DSH 内部 API 无兼容承诺（AGENTS 铁律 1），少一个必须存在的服务就少一处崩溃面。
 *
 * 事件形状（@deepseek-ai/dsh-experimental-agent-team，会随版本变，所以字段全用可空读）：
 *   { type: "team/member", data: { version: 2, teamId, member: { id, name, description, provider, context, phase, error? } } }
 * 同一个 member 会因 phase 变化重复出现 —— 后写的覆盖先写的（与投影的 last-wins 一致）。
 *
 * @param events - 本会话（Lead）的事件数组。
 * @returns members[]，按首次出现的顺序；空数组表示这条会话没有团队。
 */
function collectTeamMembers(events) {
  if (!Array.isArray(events)) return [];
  const byId = new Map();
  for (const ev of events) {
    if (ev == null || ev.type !== "team/member") continue;
    const m = ev.data?.member;
    if (m == null || typeof m.id !== "string" || m.id === "") continue;
    byId.set(sessionIdKey(m.id), {
      id: m.id,
      name: typeof m.name === "string" ? m.name : "",
      description: typeof m.description === "string" ? m.description : "",
      context: typeof m.context === "string" ? m.context : "",
      phase: typeof m.phase === "string" ? m.phase : "",
    });
  }
  return [...byId.values()];
}

/**
 * 把 roster 和「每个子会话花了多少」拼成团队视图。
 *
 * @param members - collectTeamMembers 的结果。
 * @param children - sumSubagentUsage 返回的每个子会话费用。
 * @param leadSessionId - Lead 会话 id；它自己不算队友（roster 里可能也有它）。
 * @returns {{count:number,cost:number,tokens:number,members:Array}|null}
 */
function buildTeamView(members, children, leadSessionId) {
  if (!Array.isArray(members) || members.length === 0) return null;
  const leadKey = sessionIdKey(leadSessionId);
  const costByKey = new Map();
  for (const c of Array.isArray(children) ? children : []) {
    if (c == null || typeof c.sessionId !== "string") continue;
    costByKey.set(sessionIdKey(c.sessionId), c);
  }
  const rows = [];
  let cost = 0;
  let tokens = 0;
  for (const m of members) {
    const key = sessionIdKey(m.id);
    if (key === "" || key === leadKey) continue;
    const hit = costByKey.get(key);
    const memberCost = hit == null ? 0 : Number(hit.cost) || 0;
    const memberTokens = hit == null ? 0 : Number(hit.tokens) || 0;
    cost += memberCost;
    tokens += memberTokens;
    rows.push({ ...m, cost: memberCost, tokens: memberTokens });
  }
  if (rows.length === 0) return null;
  return { count: rows.length, cost, tokens, members: rows };
}

/** 一份 usage 的 token 金额（不含网页工具费 —— 那个是 usage.webToolCost，按次计费、不乘峰谷）。
 *  口径必须与客户端 computeSplitCost 完全一致，否则「消耗行」和命令会显示两个数
 *  （2026-10-31 用户截图：命令 ¥112.6567 vs 消耗行 ¥115.0942）。 */
function usageCostOf(usage, pricing, multiplier = 2) {
  if (usage == null || typeof usage !== "object") return 0;
  if (Array.isArray(usage.byModel) && usage.byModel.length > 0) {
    return usage.byModel.reduce(
      (sum, b) => sum + (typeof b.cost === "number" && Number.isFinite(b.cost) ? b.cost : estimateCost(b, pricing, multiplier)),
      0,
    );
  }
  return estimateCost(usage, pricing, multiplier);
}

function formatUsage(usage, pricing, multiplier = 2, model = "", extras = null, translator = null) {
  const tx = translator && typeof translator.t === "function" ? translator.t : (key) => key;
  // ⚠️ usage 为 null 时绝不许直接解引用（2026-10-31 全量审查）。
  // sumSessionUsage 在会话还在装载 / 事件为空时会返回 null，
  // 而命令处理把 usage 直接传进来 —— 下面一行 usage.byModel 就是 TypeError，
  // 整个命令面板报错。命令只是查看入口，拿不到数字就说一句话。
  if (usage == null || typeof usage !== "object") {
    return tx("当前会话消耗：暂时无数据（会话可能还在加载，稍后再试）");
  }
  // peak / offpeak 也可能缺失（旧版数据），先落到空桶再取字段。
  const peakBucket = usage.peak ?? {};
  const offpeakBucket = usage.offpeak ?? {};
  // 优先按 byModel 逐段累加（每段用各自模型 + 价格时代的价格，历史消耗不因调价而变）；
  // 无 byModel 时回退单一价格估算（兼容旧数据）。pricing 是**目录价**，倍率单独传。
  // ⚠️ 这里只算「本会话自身」的 token 钱：网页工具费在 usage.webToolCost，
  // 子代理在另一个 usage 里 —— 两者客户端都会加进消耗行，命令也必须加，否则两边对不上。
  const ownCost = usageCostOf(usage, pricing, multiplier);
  const webCost = Number(usage.webToolCost ?? 0) || 0;
  const webSearchCalls = Number(usage.webSearchCalls ?? 0) || 0;
  const webFetchCalls = Number(usage.webFetchCalls ?? 0) || 0;
  const subUsage = extras?.subagentUsage ?? null;
  const subCost = Number(extras?.subagentCost ?? 0) || 0;
  const subCount = Number(extras?.subagentCount ?? 0) || 0;
  const hasSub = subUsage != null && subCost > 0;
  // 合计 = 本会话自身 + 网页工具费 + 子代理，与消耗行同口径
  const total = ownCost + webCost + subCost;
  const newTokens = (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
  const peakTokens = (peakBucket.inputTokens ?? 0) + (peakBucket.cacheReadTokens ?? 0) + (peakBucket.cacheWriteTokens ?? 0) + (peakBucket.outputTokens ?? 0);
  const offpeakTokens = (offpeakBucket.inputTokens ?? 0) + (offpeakBucket.cacheReadTokens ?? 0) + (offpeakBucket.cacheWriteTokens ?? 0) + (offpeakBucket.outputTokens ?? 0);
  const actualModel = modelKey(model) || "deepseek-v4-flash";
  const lines = [
    model === ""
      ? tx("当前会话消耗：")
      : tx("当前会话消耗（模型 {model}）：", { model }),
    tx("  新增 tokens：{newTokens}（未缓存输入 {input} + 输出 {output}）", {
      newTokens,
      input: usage.inputTokens,
      output: usage.outputTokens,
    }),
    tx("  计费 tokens：{total}（含缓存重读 {cacheRead}、缓存写入 {cacheWrite}）", {
      total: usage.totalTokens,
      cacheRead: usage.cacheReadTokens,
      cacheWrite: usage.cacheWriteTokens,
    }),
    tx("    - 未缓存输入：{value}", { value: usage.inputTokens }),
    tx("    - 缓存读取：{value}", { value: usage.cacheReadTokens }),
    tx("    - 缓存写入：{value}", { value: usage.cacheWriteTokens }),
    tx("    - 输出 tokens：{value}", { value: usage.outputTokens }),
    tx("  本会话自身：¥{cost}（按 {model} 目录价估算，实际以账单为准）", {
      cost: ownCost.toFixed(4),
      model: actualModel,
    }),
    tx("  时段拆分：高峰 {peak} tokens、空闲 {offpeak} tokens（跨时段按各自时段价计费）", {
      peak: peakTokens,
      offpeak: offpeakTokens,
    }),
  ];
  if (webSearchCalls + webFetchCalls > 0) {
    lines.push(tx("  网页工具费：¥{cost}（搜索 {search} / 抓取 {fetch} 次，不乘峰谷）", {
      cost: webCost.toFixed(4),
      search: webSearchCalls,
      fetch: webFetchCalls,
    }));
  }
  if (hasSub) {
    lines.push(tx("  子代理消耗：≈ ¥{cost}（{count} 个，已计入合计）", {
      cost: subCost.toFixed(4),
      count: subCount,
    }));
  } else if (extras?.subagentSkipped === true) {
    lines.push(tx("  子代理消耗：本次未枚举（拿不到当前会话 id），合计可能略低于消耗行"));
  }
  if (webSearchCalls + webFetchCalls > 0 || hasSub) {
    lines.push(tx("  合计：¥{total}（含网页工具费与子代理，与消耗行同口径）", {
      total: total.toFixed(4),
    }));
  }
  return lines.join("\n");
}

function writeJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

/** 是否来自同源的 JSON 请求。
 *  本地 HTTP 接口默认对浏览器里**任意网页**开放：一个 text/plain 的「简单请求」
 *  不需要 CORS 预检就能打到 127.0.0.1，改设置、触发自更新都算副作用。
 *  所以写入口要求：Content-Type 是 application/json，且（若带 Origin）Origin 的
 *  host:port 等于请求自己的 Host。兼容不带 Origin 的非浏览器调用（curl / 测试）。 */
function isSameOriginJsonRequest(req) {
  const headers = req && req.headers ? req.headers : {};
  const contentType = String(headers["content-type"] || "").toLowerCase();
  if (!contentType.startsWith("application/json")) return false;
  const origin = headers.origin;
  if (origin === void 0 || origin === "") return true;
  try {
    const originHost = new URL(origin).host;
    const host = String(headers.host || "");
    return host !== "" && originHost === host;
  } catch {
    return false;
  }
}

/** 后台异步任务的兜底包装。
 *
 *  为什么必须有：本插件里所有「不 await 的后台任务」（读设置文件、同步节假日、拉更新）
 *  都是 fire-and-forget。只要其中任何一个抛出未被包住的异常，Node/Electron 会把它升级成
 *  unhandledRejection —— **Electron 主进程遇到它会直接报错退出**。用户看到的现象是
 *  「DSH 更新完启动就崩，把插件禁用了才起得来，之后再启用又正常」（2026-10-30 反馈）。
 *
 *  那个现象的本质：启动期插件是主进程的一部分，它抛错 = bootstrap 中止；
 *  而运行时启用时 app 已经活着，同样的错只影响插件自己。
 *  所以这里把所有后台任务统一吞掉：失败就降级（设置用默认值 / 日历用内置表 / 跳过这次刷新），
 *  只写一条 warn，绝不把异常漏成 unhandledRejection。
 *
 *  注意：只包**异步/后台**那段。同步的 register 类错误该暴露还是要暴露，
 *  否则出问题时会变成「插件静默不工作」，更难查。 */
function runQuietly(label, fn) {
  const report = (error) => {
    try {
      const detail = error && error.message ? error.message : String(error);
      console.warn("[balance-dsh] " + label + " 失败（已降级，不影响启动）: " + detail);
    } catch {
      // console 本身不可用时也不能再抛
    }
  };
  try {
    const result = fn();
    if (result && typeof result.then === "function") {
      result.then(undefined, report);
    }
  } catch (error) {
    report(error);
  }
}

/** 会话内诊断（`/balance-dsh-diag`）——
 *  和设置页那个「数据诊断」同源，区别是这里**带着当前会话**：`agent.session` 现成，
 *  所以本会话明细、子代理、团队都算得全；设置卡片拿不到 sessionId，那几项只能留空。
 *  2026-11-09 用户两句：「怎么在会话调出诊断信息」「诊断出来的信息是不是太少了」。
 *  Строки идут через tx()/t() из языковых пакетов, чтобы команда отвечала на выбранном языке. */
async function buildDiagReport({ ctx, config, todayState, session, sessionId, signal, floatGeom, translator = null }) {
  const tx = translator && typeof translator.t === "function" ? translator.t : (key) => key;
  const localeTag = translator && typeof translator.language === "string" ? translator.language : "zh";
  const lines = [];
  // 结论收集（2026-11-09「如果数据异常会提醒用户吗」）：命令和设置页那个按钮同口径，
  // 都把「查出来的问题」摆在最前面，而不是甩一堆字段让人自己判。
  const issues = [];
  const money = (v) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? "¥" + Number(v).toFixed(4) : "¥—");
  const when = (ms) => {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return "—";
    try {
      return new Date(n).toLocaleString(localeTag, { hour12: false });
    } catch {
      return "—";
    }
  };
  const rect = (r) => (r == null ? "—" : `${r.x}..${r.right} × ${r.y}..${r.bottom}`);
  lines.push(tx("**balance-dsh {version} 诊断** · {time}", { version: PLUGIN_VERSION, time: when(Date.now()) }));
  lines.push("");

  // 升级残留：只报「该在的不在」和「不该在的还在」，正常时一句话带过
  {
    const stale = staleObsoleteFiles();
    if (stale.length > 0) {
      issues.push(tx("插件目录里还留着历史版本的文件：") + stale.join(", ") + tx("（重启插件后自动清理）"));
      lines.push(tx("**升级残留**：{files} ← 重启后会自动删除", { files: stale.join(", ") }));
    } else {
      lines.push(tx("**升级残留**：无"));
    }
  }

  // 余额
  let balance = null;
  let balanceError = "";
  try {
    const got = await resolveBalance(ctx, config, signal);
    balance = got?.balance ?? null;
    balanceError = got?.error ?? "";
  } catch (error) {
    balanceError = error instanceof Error ? error.message : String(error);
  }
  if (balance === null) {
    issues.push({
      level: "error",
      text: balanceError ? tx("余额取不到：{error}", { error: balanceError }) : tx("余额取不到（未登录或网络失败）"),
    });
  } else if (balanceError) {
    issues.push({ level: "error", text: tx("余额读取报错：{error}", { error: balanceError }) });
  }
  lines.push(
    balance === null
      ? tx("**余额** ¥—（未登录或取不到）")
      : tx("**余额** {amount}", { amount: money(balance.total_balance) }) +
          (balance.granted_balance == null ? "" : tx("　赠送 {amount}", { amount: money(balance.granted_balance) })),
  );
  if (balanceError) lines.push(tx("　balanceError：{error}", { error: balanceError }));

  // 今日
  let today = null;
  let todayPartial = false;
  // ⚠️ 必须带 reuse 走「和界面同一条路」（2026-11-11 用户：「怎么今日不一样」——
  // 界面 ¥0.69 / 报告 ¥0.6145）。`?session=` 每次都把当前会话的事件当 reuse 传进去，
  // 能看见「已发生但还没落盘」的那一截；报告原来走 `?today=1` 那条（只认持久化文件），
  // 天然比界面少一截，而且不重算、直接命中旧内存缓存 → 两个数必然对不上。
  // 报告是用户主动触发的低频操作，多读一次磁盘换来口径一致，值。
  const reportReuse = (() => {
    if (sessionId === "" || session == null) return null;
    try {
      const own = ownEventsOf(session?.header ?? null, sessionEvents(session));
      return Array.isArray(own) && own.length > 0 ? { sessionId, events: own, meta: session?.header ?? null } : null;
    } catch {
      return null;
    }
  })();
  try {
    const got = await resolveTodayCost(ctx, config, todayState, reportReuse);
    today = got?.value ?? null;
    todayPartial = got?.partial === true;
  } catch (error) {
    lines.push(tx("**今日** 计算失败：{error}", { error: error instanceof Error ? error.message : String(error) }));
  }
  if (today != null) {
    lines.push(tx("**今日** {cost}　date={date}　sessions={sessions}　tokens={tokens}", {
      cost: money(today.cost),
      date: today.date ?? "—",
      sessions: today.sessions ?? 0,
      tokens: today.totalTokens ?? 0,
    }));
    // ⚠️ 2026-11-11（用户：「我今日本来就没消耗 为什么说数据异常」）：
    // 当天还没产生消耗时，候选会话天然为空 → suspiciousEmpty 必然为 true，那是**正常状态**。
    // 只有「确实漏读」或「列表根本没列出来」才值得说：
    const unreliable = todayValueUnreliable(today);
    const cost = Number(today.cost ?? 0);
    const skippedCount = Number(today.skipped ?? 0) || 0;
    if (cost === 0 && skippedCount > 0) {
      issues.push({
        level: "error",
        text: tx("今日 ¥0.0000 偏低：{count} 个会话读取被跳过，已排入退避重试", { count: skippedCount }),
      });
    } else if (cost === 0 && today.emptyListing === true) {
      issues.push({
        level: "warn",
        text: tx("今日会话列表为空（DSH 索引未就绪）；存在消耗时将于重算后更新"),
      });
    }
    void unreliable;
    lines.push(tx("　可信={value}　suspiciousEmpty={suspiciousEmpty}　emptyListing={emptyListing}　skipped={skipped}　partial={partial}", {
      value: unreliable ? tx("否（可疑零值，已排入退避重试）") : tx("是"),
      suspiciousEmpty: today.suspiciousEmpty === true,
      emptyListing: today.emptyListing === true,
      skipped: today.skipped ?? 0,
      partial: todayPartial,
    }));
    lines.push(tx("　缓存 TTL={ttl}s　cost={cost}　provisional={provisional}　recomputing={recomputing}", {
      ttl: Math.max(0, Math.round((todayState.cache.expiresAt - Date.now()) / 1000)),
      cost: todayState.cache.value?.cost == null ? "—" : Number(todayState.cache.value.cost).toFixed(4),
      provisional: todayState.cache.value?.provisional === true,
      recomputing: todayState.recompute != null,
    }));
  }
  let snap = null;
  try {
    snap = await readTodaySnapshot(todayState.snapshotFile);
  } catch {
    snap = null;
  }
  if (snap == null) {
    lines.push(tx("　落盘快照 —　不存在（可疑结果不落盘，或今日尚未计算）"));
  } else {
    lines.push(tx("　落盘快照 {cost}　v={v}　sessions={sessions}　at={at}", {
      cost: money(snap.cost),
      v: snap.v ?? "—",
      sessions: snap.sessions ?? 0,
      at: when(snap.at),
    }));
  }

  // 本会话
  let usage = null;
  try {
    usage = session == null ? null : sumSessionUsage(session, config);
  } catch {
    usage = null;
  }
  const model = session == null ? "" : detectModel(session);
  lines.push("");
  if (usage == null) {
    issues.push({
      level: "warn",
      text: tx("本会话 usage 缺失（会话未载入内存或事件为空），金额显示为 ¥—"),
    });
    lines.push(tx("**本会话** —　无 usage（会话未载入内存或事件为空，见下方会话读取）"));
  } else {
    // ⚠️ 缓存写在 DSH 的 `TokenUsage` 里叫 **cacheWriteTokens**（`dsh-cordis-host-runner` 的
    // 类型目录里就是这么写的，没有 cacheCreationTokens 这个字段）。原来这里读的是老名字，
    // 于是报告里的 tokens 合计一直漏掉缓存写、「缓存写」分项永远不显示。
    // 老快照/老事件里万一还是老名字，一起兜住。
    const cacheWriteTokens = Number(usage.cacheWriteTokens ?? usage.cacheCreationTokens ?? 0);
    const tokens = (Number(usage.inputTokens ?? 0) + Number(usage.outputTokens ?? 0) +
      cacheWriteTokens + Number(usage.cacheReadTokens ?? 0));
    // ⚠️ sumEventsUsage 的返回值**没有顶层 cost**（金额在 byModel[i].cost 和 peak/offpeak 里），
    // 原来直接取 usage.cost 永远是 undefined → 报告印「**本会话** ¥—」，而界面明明有金额
    // （2026-11-11 用户截图：报告 ¥—、浮窗 ¥38.64）。口径统一走 usageCostOf + 网页工具费，
    // 与 formatUsage / 客户端 computeSplitCost 完全一致。
    const ownCost = usageCostOf(usage, catalogPricing(config, model), peakMultiplierOf(config)) +
      Number(usage.webToolCost ?? 0);
    lines.push(tx("**本会话** {cost}　model={model}　tokens={tokens}", {
      cost: money(ownCost),
      model: model || "—",
      tokens,
    }));
    const parts = [];
    if (Number(usage.inputTokens ?? 0) !== 0) parts.push(tx("输入") + ": " + usage.inputTokens);
    if (Number(usage.outputTokens ?? 0) !== 0) parts.push(tx("输出") + ": " + usage.outputTokens);
    if (cacheWriteTokens !== 0) parts.push(tx("缓存写") + ": " + cacheWriteTokens);
    if (Number(usage.cacheReadTokens ?? 0) !== 0) parts.push(tx("缓存读") + ": " + usage.cacheReadTokens);
    if (parts.length !== 0) lines.push(tx("　分项 {parts}", { parts: parts.join("  ") }));
    const split = [];
    if (usage.peakCost != null) split.push(tx("高峰") + ": " + money(usage.peakCost));
    if (usage.offpeakCost != null) split.push(tx("空闲") + ": " + money(usage.offpeakCost));
    if (usage.webToolCost != null) split.push(tx("网页工具") + ": " + money(usage.webToolCost));
    if (split.length !== 0) lines.push(tx("　拆分 {parts}", { parts: split.join("  ") }));
  }
  // 子代理 / 团队
  if (sessionId !== "") {
    try {
      const sub = await sumSubagentUsage(ctx, sessionId, config);
      const subUsage = sub?.usage ?? null;
      if (subUsage != null) {
        lines.push(tx("　子代理 {cost}　sessions={sessions}", {
          cost: money(subUsage.cost),
          sessions: subUsage.sessions ?? 0,
        }));
      }
    } catch {
      lines.push(tx("　子代理 —　枚举失败"));
    }
  }

  // 设置（口径类）
  lines.push("");
  lines.push(tx("**设置** 轮询 {poll}s　今日扫描上限 {today}　统计上限 {stats}　统计缓存 {cache}s　低余额阈值 {threshold}", {
    poll: config.refreshIntervalSec,
    today: config.todaySessionLimit,
    stats: config.statsSessionLimit,
    cache: config.statsCacheSec,
    threshold: config.lowBalanceThreshold,
  }));
  lines.push(tx("　高峰 {windows} × {multiplier}　时区偏移 {offset}s", {
    windows: config.peakWindowsText,
    multiplier: config.peakMultiplier,
    offset: -new Date().getTimezoneOffset() * 60,
  }));

  // 浮窗
  lines.push("");
  if (floatGeom == null) {
    lines.push(tx("**浮窗** —　无测量数据（浮窗未渲染或页面刚加载）"));
  } else {
    const selfX = floatGeom.self != null && Number.isFinite(Number(floatGeom.self.x)) ? Number(floatGeom.self.x) : null;
    const left = Number.isFinite(Number(floatGeom.left)) ? Number(floatGeom.left) : null;
    const aligned = selfX !== null && left !== null && Math.abs(selfX - left) <= 2;
    if (!aligned && selfX !== null && left !== null) {
      issues.push({
        level: "error",
        text: tx("浮窗定位偏移 {delta}px（实际 x={actual}，期望 x={expected}）", {
          delta: Math.abs(selfX - left),
          actual: selfX,
          expected: left,
        }),
      });
    }
    lines.push(tx("**浮窗** {aligned}　left={left}　self.x={selfX}　styleLeft={styleLeft}　视口={vw}×{vh}", {
      aligned: aligned ? tx("✓ 对齐") : tx("✗ 偏移"),
      left,
      selfX,
      styleLeft: floatGeom.styleLeft,
      vw: floatGeom.vw,
      vh: floatGeom.vh,
    }));
    lines.push(tx("　card {card}　dock {dock}　cbOffsetX={x}　cbOffsetBottom={bottom}　测量于 {time}", {
      card: rect(floatGeom.card),
      dock: rect(floatGeom.dock),
      x: floatGeom.cbOffsetX,
      bottom: floatGeom.cbOffsetBottom,
      time: when(floatGeom.at),
    }));
  }

  // 会话读取
  const sessions = typeof ctx.get === "function" ? ctx.get("sessions") : null;
  if (!(sessions != null && typeof sessions.get === "function")) {
    issues.push({
      level: "warn",
      text: tx("DSH 会话服务不可用（sessionsUsable=false），本会话消耗回退磁盘读取，耗时增加"),
    });
  }
  lines.push("");
  lines.push(tx("**会话读取** sessionsUsable={usable}　sessionUndefined={undefined}　sessionId={id}", {
    usable: sessions != null && typeof sessions.get === "function",
    undefined: session === undefined || session === null,
    id: sessionId || "—",
  }));

  // 结论插到标题下面（lines[0] 是标题、lines[1] 是空行）
  const bad = issues.filter((x) => x.level === "error");
  const warn = issues.filter((x) => x.level === "warn");
  const verdict = [];
  if (bad.length === 0 && warn.length === 0) {
    verdict.push(tx("**诊断结论 PASS**　4 项检查通过：余额 / 今日 / 本会话 / 浮窗"));
  } else {
    const head = [];
    if (bad.length !== 0) head.push(tx("FAIL {count} 项", { count: bad.length }));
    if (warn.length !== 0) head.push(tx("WARN {count} 项", { count: warn.length }));
    verdict.push(tx("**诊断结论 {head}**", { head: head.join("  ·  ") }));
    for (const item of bad) verdict.push(`- ✗ ${item.text}`);
    for (const item of warn) verdict.push(`- ! ${item.text}`);
  }
  verdict.push("");
  lines.splice(2, 0, ...verdict);
  return lines.join("\n");
}
export function apply(ctx, config = {}) {
  // 升级残留清理：npm 不会删「旧版有、新版没有」的文件，这里补一刀。
  // 放在最前面、同步执行 —— 它只 stat 三个固定路径，读不到就直接过。
  const cleanedObsolete = cleanObsoletePluginFiles();
  // 配置文件归拢（2026-11-27）：把散在 `<dshHome>` 根里的 `balance-*.json` 搬进
  // `balance-dsh/`，根目录只剩 DSH 自己的东西。同步执行、且必须排在「读取设置」之前 ——
  // 那一步是异步任务，晚了就会先按老路径读不到文件、误判成全新安装把出厂默认值写一份。
  // 失败一律静默（`migratePluginFiles` 内部吞掉所有异常）：搬不了就还按老样子跑。
  const dataMigration = migratePluginFiles(ctx);
  // 今日消耗的运行时状态：内存缓存 + 落盘快照路径 + 后台重算的单飞句柄。
  // 快照路径在读到 dshHome 之后填（见下面 runQuietly「读取设置」），
  // 空串表示定位不到目录 —— 此时退化成纯内存缓存，功能照常、只是下次启动仍要现算。
  const todayState = {
    cache: { expiresAt: 0, value: null },
    // ⚠️ 不能先置空串、稍后再赋值（2026-10-31 全量审查）。
    // todayState 一旦在赋值之前被读（异步回调、快速手动刷新、dispose 落盘），
    // readTodaySnapshot("") 会直接返回 null —— 表现就是「冷启动一直算不出今日」。
    // siblingFilePath 是同步的，直接在构造时就算好。
    snapshotFile: siblingFilePath(ctx, TODAY_SNAPSHOT_FILENAME),
    staleMs: TODAY_SNAPSHOT_STALE_MS,
    recompute: null,
  };
  // 插件自耗记账（价格 / 节假日同步花的 token）→ 立刻作废今日缓存。
  // 否则那笔账要等 staleMs（45 秒）后才被算进去，面板上「插件同步 N 次」看着像没跟上
  // （2026-11-27 用户：「插件同步更新速度有延迟」）。同步是手点低频操作，
  // 多算一次今日的成本换来「点完就变」，值。
  pluginSpendListener = () => {
    todayState.cache = { value: null, expiresAt: 0 };
  };
  // 日历同步改了峰谷归属 → 今日金额与统计面板一起作废（口径变了，数字就得重算）。
  calendarChangedListener = () => {
    todayState.cache = { value: null, expiresAt: 0 };
    todayIncrementCache.clear();
    statsCache = { expiresAt: 0, value: null };
  };

  // 余额变化 → 作废今日缓存。序号由顶层的 noteBalanceForToday 递增，
  // 这里每拍检查一次；消费后归位，避免同一笔变化反复作废。
  let consumedBalanceSeq = 0;
  function consumeBalanceChange() {
    if (balanceChangeSeq === consumedBalanceSeq) return false;
    consumedBalanceSeq = balanceChangeSeq;
    return true;
  }
  
let statsCache = { expiresAt: 0, value: null };
  // 浮窗最近一次定位的原始测量值（客户端 POST /balance-api?geom=1 写进来）。
  // ⚠️ 必须在 apply 作用域：`?diag=1` 要用它，/balance-dsh-diag 命令也要用它 ——
  // 原来放在 webServer 的 inject 回调里，命令那边根本看不见。
  let lastFloatGeom = null;
  // 本次加载时清掉了哪些历史残留（诊断页读它；正常应当一直为空）。
  const obsoleteCleaned = cleanedObsolete;
// 统计单飞（2026-10-31 审计 M7a）：并发请求共用同一次全量扫描。
let statsInFlight = null;
  // 用户设置（「插件」页配置卡片读写）：先按出厂默认值跑，异步读到文件后热替换。
  // 读不到文件不是错误——全新安装就是没有文件，保持默认值即可。
  // `ready` 是「文件已经读过一轮」的闸门：在它变 true 之前，POST 一律拒绝写盘，
  // 否则出厂默认值会把用户配置整份覆盖（见下面 handler 里的说明）。
  const settingsState = { value: { ...DEFAULT_SETTINGS }, file: "", readOnly: false, ready: false };
  let effectiveConfig = withSettings(config, settingsState.value);
  // 读设置是后台任务：settingsFilePath 走 env 定位、readSettingsFile 走 fs，
  // 两者都可能在 DSH 换版本后抛错（内部服务改名 / 目录权限变化）。
  // 用 runQuietly 包住 —— 读不到就保持出厂默认值继续跑，绝不能漏成 unhandledRejection。
  runQuietly("读取设置", async () => {
    settingsState.file = settingsFilePath(ctx);
    const loaded = await readSettingsFile(settingsState.file);
    let dirty = false;
    if (loaded === "missing") {
      // 全新安装：没有任何历史可回顾，红点不亮，
      // 并立即落盘固化，保证后续每次启动都走「已读」分支。
      settingsState.value = { ...DEFAULT_SETTINGS, entrySeen: true };
      dirty = true;
    } else if (loaded === "corrupt") {
      // 配置文件坏了（已被另存为 .corrupt-<ts>）：这一轮用出厂默认值跑，
      // 但**禁止启动时自动写盘** —— 否则一份默认值会把用户的 60 秒轮询、
      // 阈值、扫描上限全盖掉，正是「每次更新都改回去」的来源。
      // 用户之后在设置页改任何一项时会正常写盘（那时是用户自己的意图）。
      settingsState.value = { ...DEFAULT_SETTINGS, entrySeen: true };
      settingsState.readOnly = true;
    } else if (loaded) {
      settingsState.value = loaded;
    }
    // NEW 徽标的计时：记下「这个版本首次启动」的时间。
    // 版本号变了（用户升级了）就重置，否则沿用上次记录的起点——
    // 否则每次启动都会把计时推到“现在”，永远过不了 24 小时。
    const tagVersion = settingsState.value.newTagVersion || "";
    const tagSince = Number(settingsState.value.newTagSince) || 0;
    if (tagVersion !== PLUGIN_VERSION || !(tagSince > 0)) {
      // 升级：把「刚刚跑过的那个版本」存下来。首次安装时 tagVersion 为空串，
      // 客户端见空串就把所有 NEW_TAGS 都当新功能（新用户确实都没见过）。
      settingsState.value.newTagFrom = tagVersion || "";
      settingsState.value.newTagVersion = PLUGIN_VERSION;
      settingsState.value.newTagSince = Date.now();
      dirty = true;
    }
    effectiveConfig = withSettings(config, settingsState.value);
    // 闸门放开：从这里往后 settingsState.value 才是「用户磁盘上那一份」，
    // 之前的任何写入都是拿默认值覆盖用户配置。
    settingsState.ready = true;
    // Настройки могли загрузиться уже после регистрации команд — обновляем
    // их описания под сохранённый язык.
    if (typeof refreshCommands === "function") refreshCommands();
    if (dirty && !settingsState.readOnly) {
      try {
        await writeSettingsFile(settingsState.file, settingsState.value);
      } catch {
        // 写盘失败（目录只读等）不影响这一次运行：内存里已经是最新值
      }
    }
    // 今日消耗快照：先填路径，再结算「昨天留下的那份」。
    // 结算必须在读快照之前做 —— settleStaleTodaySnapshot 会把过期的快照
    // 并进 dailySettled 然后删掉它，之后的 readTodaySnapshot 才不会读到旧值。
    // snapshotFile 已在 todayState 构造时就位（见上），这里不再重复赋值。
    try {
      await settleStaleTodaySnapshot(ctx);
    } catch {
      // 结算失败不影响今天的显示，下次启动会再试
    }
    // 保洁：清掉上次「写到一半被打断」留下的孤儿 `.tmp`（2026-11-02 第二十二轮）。
    // 只删 balance-* × .tmp × mtime > 10 分钟，碰不到正在写的那个；失败静默。
    // 2026-11-27：临时文件现在写在 `balance-dsh/` 里，所以扫的是插件数据目录。
    const sweepHome = siblingDirPath(ctx);
    void sweepStaleTempFiles(sweepHome);
    // 保洁 2：自更新备份只留最近 3 份 + 超 30 天的一份不留（2026-11-02 第二十三轮）。
    // 绝大多数用户从没走过就地覆盖、这个目录根本不存在，函数自己会当成「什么都没做」返回；
    // 更新成功那一刻也会立刻裁一次，这里兜住「装完就不再更新」的用户。
    // ⚠️ 这里必须传 **home 根**，不是 `sweepHome` —— 备份目录是
    // `<dshHome>/balance-update-backup/`，跟着配置文件一起搬进 `balance-dsh/` 是不可能的
    // （它和 sweepHome 是两个目录）。传错只会静默不修剪，不报错，很难发现。
    void pruneUpdateBackups(dshHomeDir(ctx));
  });
  // DSH 热重载(reload)时会重新 apply 本插件；若旧实例注册的 /balance-api 路由
  // 未被清理，新实例再次 register 就会抛出 duplicate route，导致整个 apply 失败、
  // 余额不显示。这里收集每次 register 返回的 disposer，并在插件卸载(ctx.on("dispose"))
  // 时统一清理，保证重复 apply 不冲突。
  const disposers = [];

  // 节假日数据：先读本地缓存（这样断网、改过系统时间也照样按上次同步的结果算钱），
  // 再看缓存是不是过期（默认 30 天），过期才去拉。故意不 await —— 网络慢不能拖住启动，
  // isPeakAt 保持同步函数，缓存没到位时继续用内置表。
  runQuietly("同步节假日数据", async () => {
    // 插件自耗账本先落地：今日消耗要在第一次 ?today=1 之前读到昨天的账（跨天的会被自动丢弃）。
    await loadPluginSpend(ctx);
    await loadCalendarCache(ctx);
    await refreshCnCalendar(ctx, false);
  });

  // 启动预热今日消耗（2026-11-28 用户：「又少对话了」→「过了一会自己弹出来了」）。
  // 磁盘快照可能是上一次运行、甚至是**旧版本**算出来的。重启后第一拍 `?lite=1&today=1`
  // 直接把这份旧快照喂给界面，于是刚打开时少几条对话，等后台那一轮全量重算（≤ staleMs 45 秒）
  // 才自己冒出来。启动 1.2 秒后主动重算一次，把这个窗口从「一整轮 staleMs」压到「一次扫盘」。
  // ⚠️ 不要 await 它、也不要等 loadPluginSpend 之后才排 —— 启动路径不能被扫盘拖住。
  runQuietly("预热今日消耗", async () => {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 1200);
      if (typeof timer.unref === "function") timer.unref();
    });
    scheduleTodayRecompute(ctx, effectiveConfig, todayState);
  });

  // 1) 命令行查询入口。命令名**必须是插件专属的**（2026-10-31 用户反馈：
  //    「这个指令跟好多插件冲突了」）—— DSH 的命令名是全局唯一的，注册重名会抛
  //    `command "x" is already registered`，先注册的那个赢、后来的整条命令消失。
  //    所以直接用带作者后缀的全名，不设备用名（用户 2026-10-31 定案）。
  //    ⚠️ DSH 的命令名规则是 COMMAND_NAME = /^[a-z][a-z0-9_-]*$/u，**只允许小写**，
  //    写成大写 Rannist 会在 normalizeDefinition 里抛 TypeError、整条命令消失，
  //    所以这里落成小写的 balance-dsh-rannist。
  //    Описания команд зависят от языка настроек, поэтому команды перерегистрируются
  //    после загрузки настроек и при смене языка (DSH принимает только строку).
  let refreshCommands = null;
  let commandDisposers = [];
  const disposeRegisteredCommands = () => {
    for (const dispose of commandDisposers.splice(0)) {
      try {
        if (typeof dispose === "function") dispose();
      } catch {
        // Повторная регистрация ниже сообщит о конфликте, если он действительно есть.
      }
    }
  };
  ctx.inject(["commands"], (commandCtx) => {
    refreshCommands = () => {
      disposeRegisteredCommands();
      try {
      // 会话内诊断（2026-11-09）：「怎么在会话调出诊断信息」。
      // 单独一个命令，不去改 COMMAND_NAME 的行为（那条是日常查余额用的，输出要短）。
      try {
        const disposeDiag = commandCtx.commands.register({
          name: DIAG_COMMAND_NAME,
          description: hostTranslator(ctx, settingsState.value.language).t(
            "balance-dsh 数据诊断（余额 / 今日 / 本会话 / 浮窗 / 设置全字段）",
          ),
          handler: async ({ agent, signal }) => {
            const session = agent?.session ?? null;
            const liveId = String(agent?.session?.id ?? agent?.sessionId ?? "");
            const translator = hostTranslator(ctx, settingsState.value.language);
            try {
              const text = await buildDiagReport({
                ctx,
                config: effectiveConfig,
                todayState,
                session,
                sessionId: liveId,
                signal,
                floatGeom: lastFloatGeom,
                translator,
              });
              return { kind: "success", text };
            } catch (error) {
              return {
                kind: "error",
                text: translator.t("诊断失败：") + (error instanceof Error ? error.message : String(error)),
              };
            }
          },
        });
        if (typeof disposeDiag === "function") commandDisposers.push(disposeDiag);
      } catch (error) {
        runQuietly("注册 /" + DIAG_COMMAND_NAME + " 命令", () => {
          throw error;
        });
      }
      const disposeMain = commandCtx.commands.register({
        name: COMMAND_NAME,
        description: hostTranslator(ctx, settingsState.value.language).t("查询 DeepSeek 余额与当前会话消耗"),
        handler: async ({ agent, signal }) => {
          const translator = hostTranslator(ctx, settingsState.value.language);
          const usage = sumSessionUsage(agent.session, effectiveConfig);
          const model = detectModel(agent.session);
          const pricing = catalogPricing(effectiveConfig, model);
          const multiplier = peakMultiplierOf(effectiveConfig);
          // 余额来源：官方账号优先（官方版内置登录，无需 API Key），回退 API Key。
          // ⚠️ usage 可能是 null（session 未就绪 / sumSessionUsage 判定拿不到），
          // 而 formatUsage 第一行就取 usage.byModel（2026-10-31 审计 M10）。
          // 一旦炸掉，连余额文本都拿不到 —— 命令面板只剩一条异常。所以这里先算成文本，
          // 两条返回分支共用。
          // ⚠️ 子代理必须一起算（2026-10-31 用户截图：命令 ¥112.6567 vs 消耗行 ¥115.0942）。
          // 消耗行那边是 computeSplitCost(split) + subagentCost，命令原来只算本会话自身、
          // 也没加网页工具费，于是永远比消耗行少一截。这里补齐，口径就一致了。
          const liveId = String(agent?.session?.id ?? agent?.sessionId ?? "");
          let subagentUsage = null;
          if (liveId !== "") {
            try {
              const sub = await sumSubagentUsage(ctx, liveId, effectiveConfig);
              subagentUsage = sub?.usage ?? null;
            } catch {
              // 子代理枚举失败只影响那几行，本会话数字照常给
              subagentUsage = null;
            }
          }
          const usageText = formatUsage(usage, pricing, multiplier, model, {
            subagentUsage,
            subagentCost: subagentUsage == null ? 0 : usageCostOf(subagentUsage, pricing, multiplier),
            subagentCount: Number(subagentUsage?.sessions ?? 0) || 0,
            subagentSkipped: liveId === "",
          }, translator);
          const { balance, error } = await resolveBalance(ctx, effectiveConfig, signal);
          if (balance === null) {
            return {
              kind: "error",
              text: `${translator.t(error)}\n\n${usageText}`,
            };
          }
          return {
            kind: "success",
            text: `${formatBalance(balance, translator)}\n\n${usageText}`,
          };
        },
      });
      if (typeof disposeMain === "function") commandDisposers.push(disposeMain);
      } catch (error) {
        runQuietly("注册 /" + COMMAND_NAME + " 命令", () => {
          throw error;
        });
      }
    };
    refreshCommands();
    return () => {
      refreshCommands = null;
      disposeRegisteredCommands();
    };
  });

  // 2) /balance-api HTTP 接口：供客户端插件直接渲染余额（不经过命令，不污染会话日志）
  // 注意：不要在这里声 inject ["subagents"] —— 它依赖 dsh-subagent 服务；
  //      若 balance-dsh 加载时该服务未就绪，Cordis 会跳过整个 callback，导致
  //      /balance-api 不注册（404）。改为只声 inject ["webServer"]，子代理在
  //      sumSubagentUsage 内部用可空 ctx.get("subagents") 获取。
  ctx.inject(["webServer"], (httpCtx) => {
    // register 是最可能在启动期炸的一步：DSH 更新/热重载后旧实例路由没清干净，
    // 新实例再注册就会抛 duplicate exact route。以前这个异常会一路冒到 loader，
    // 整个插件加载失败（连带余额行、消耗行、设置卡片全不显示）。
    // 现在单独兜住：注册失败只意味着余额接口这次不可用，启动照常。
    // 浮窗几何上报（2026-11-06，DSH 0.2.2 桌面版「会话消耗浮窗位置异常」留下的排障通道）。
    // 浮窗靠 [data-composer-card] / [data-composer-dock] 现量定位，锚点一旦因 DSH 升级变样，
    // 界面上只表现为「位置不对」，看不出到底是查不到锚点、还是量到 0×0。
    // 客户端把最后一次 measure 的原始量 POST 到 ?geom=1，这里存住，?diag=1 里回显。
    let balanceRouteDisposer = null;
    try {
      balanceRouteDisposer = httpCtx.webServer.register({
      kind: "exact",
      path: "/balance-api",
      handler: async (req, res) => {
        // 配置读写：GET /balance-api?config=1 读设置，POST 同路径写设置。
        // DSH「插件」页 → balance-dsh → 配置卡片（lib/client.js 注册的
        // plugins.bundle.config）就走这两个入口。
        let configParams = null;
        try {
          configParams = new URL(req.url, "http://localhost").searchParams;
        } catch {
          configParams = null;
        }
        // Каталог доступных языков: встроенные пакеты из плагина и
        // пользовательские из <DSH_HOME>/balance-dsh/locales/.
        // Только чтение; файлы не исполняются и не изменяются.
        if (configParams?.get("locales") === "1") {
          if (req.method !== "GET") {
            writeJson(res, 405, { ok: false, error: "method not allowed" });
            return;
          }
          try {
            writeJson(res, 200, { ok: true, locales: discoverLocalePacks({ dataDir: pluginDataDir(ctx) }) });
          } catch {
            // Даже неожиданная ошибка чтения не должна ломать загрузку настроек:
            // клиент продолжит работать со встроенными языками.
            writeJson(res, 200, { ok: true, locales: [] });
          }
          return;
        }
        if (configParams?.get("config") === "1") {
          try {
            if (req.method === "GET") {
              writeJson(res, 200, {
                ok: true,
                settings: settingsState.value,
                version: installedVersion(),
                // 界面据此把「模型」那个选项标成不可用 —— 这个环境没挂载 dsh-llm 时，
                // 点它只会白跑一轮再退回免费模式，不如直接说清楚。
                modelSync: modelSyncAvailability(httpCtx),
              });
              return;
            }
            if (req.method !== "POST") {
              writeJson(res, 405, { ok: false, error: "method not allowed" });
              return;
            }
            const body = await readRequestBody(req);
            const parsed = body.trim() === "" ? {} : JSON.parse(body);
            const patch = parsed != null && typeof parsed === "object" && parsed.settings != null ? parsed.settings : parsed;
            // ⚠️ 设置文件还没读完时**绝不许写盘**（2026-10-31 全量审查）。
            // settingsState.value 的初值是 DEFAULT_SETTINGS，真正的值要等上面那个
            // runQuietly 异步读完文件。这中间任何一次 POST 都会拿出厂默认值当底
            // 做 normalizeSettings({...默认值, ...patch}) 然后整份落盘 ——
            // 用户改一个开关，轮询间隔 / 低余额阈值 / 扫描上限 / apiKey 全被盖回出厂。
            // 客户端也有同样的闸门，但那是浏览器侧，冷启动抢跑时挡不住。
            if (settingsState.ready !== true) {
              writeJson(res, 503, { ok: false, error: "设置还没加载完成，请稍后再试" });
              return;
            }
            // ⚠️ 写入口必须校验来源与 Content-Type（2026-10-31 审计 L10）。
            // 本接口监听在 127.0.0.1，浏览器里任意一个网页都能对它发 text/plain
            // 的「简单请求」—— 不需要预检就能改设置或触发自更新。
            // 只放行同源（本机 webServer）与 application/json。
            if (req.method === "POST" && !isSameOriginJsonRequest(req)) {
              writeJson(res, 403, { ok: false, error: "forbidden" });
              return;
            }
            const previousLanguage = settingsState.value.language;
            const next = normalizeSettings({ ...settingsState.value, ...(patch ?? {}) });
            await writeSettingsFile(settingsState.file || settingsFilePath(ctx), next);
            settingsState.value = next;
            effectiveConfig = withSettings(config, next);
            if (next.language !== previousLanguage && typeof refreshCommands === "function") refreshCommands();
            // 价格与扫描范围可能变了，作废统计缓存
            statsCache = { expiresAt: 0, value: null };
            // ⚠️ today 也必须一起作废（2026-10-31 审计 L7）：
            // 改的是价格 / 倍率 / 峰谷窗口时，统计面板立刻刷新了，
            // 而今日金额还拿着旧价算出来的值最多 45 秒 —— 同一个界面两个口径。
            todayState.cache = { value: null, expiresAt: 0 };
            todayIncrementCache.clear();
            writeJson(res, 200, { ok: true, settings: next, version: installedVersion() });
          } catch (error) {
            writeJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
          }
          return;
        }
        // 官方定价同步（手动）：POST /balance-api?sync=1
        // 用户点设置页那颗「立即同步」才跑 —— 不做后台轮询，因为它可能消耗模型 token。
        // 流程：抓中文定价页 → 正则解析 → （失配时）模型兜底 → 成功才写配置。
        // ⚠️ 任何一步失败都**不动现有配置**：宁可维持旧价，也不能把半套数据落盘。
        // 临时诊断：GET /balance-api?probe=1 —— 直接问 llm / web 服务在不在、模型列表长什么样
        if (configParams?.get("probe") === "1") {
          const out = { services: {}, remote: {}, apiKey: "", error: "" };
          const names = ["llm", "web", "model", "models", "agent", "deepseekAccount", "credentials"];
          for (const n of names) {
            try {
              const v = httpCtx.get(n);
              out.services[n] =
                v == null
                  ? "null"
                  : typeof v +
                    (typeof v.stream === "function" ? " +stream" : "") +
                    (typeof v.search === "function" ? " +search" : "") +
                    (typeof v.listModels === "function" ? " +listModels" : "");
            } catch (e) { out.services[n] = "抛错:" + e.message; }
          }
          // ctx.remote 是 TypertRemoteService 的访问面，dsh-llm / dsh-web 都是 remote service
          try {
            const remote = httpCtx.remote ?? null;
            out.remote.kind = remote == null ? "null" : typeof remote;
            if (remote != null) {
              out.remote.keys = Object.keys(remote).slice(0, 40).join(",");
              for (const n of ["llm", "web"]) {
                try {
                  const sub = remote[n];
                  out.remote[n] = sub == null ? "null" : typeof sub + " keys=" + Object.keys(sub).slice(0, 12).join(",");
                } catch (e) { out.remote[n] = "抛错:" + e.message; }
              }
            }
          } catch (e) { out.remote.error = e.message; }
          // 网页 provider 配置：决定搜索走「服务端 Messages 搜索」还是「独立 Search API」，
          // 也就决定要不要按 ¥5/千次 计费。DSH 的解析规则（dsh-web 的 WebRuntime 注释）：
          //   「A configured id that is registered and available() → that provider.」
          //   「No search id configured … deepseek-official (Messages search) on the
          //    deepseek-official and deepseek-account routes, deepseek-search-api on
          //    every other route and outside a model request.」
          // 注意：手动配置 id 时，模型路由就不再是判据了。
          try {
            const webSvc = httpCtx.get("web");
            if (webSvc == null) { out.webConfig = "web 服务为 null"; }
            else {
              const cfg = webSvc.config ?? null;
              const describe = (v) => {
                if (v === void 0) return { t: "undefined" };
                if (v === null) return { t: "null" };
                if (typeof v !== "object") return { t: typeof v, v: String(v).slice(0, 60) };
                const o = { t: "object", keys: Object.keys(v).slice(0, 12) };
                for (const k of ["value", "id", "current", "name"]) {
                  try { if (k in v && v[k] !== void 0) o[k] = String(v[k]).slice(0, 60); } catch { }
                }
                try { o.json = JSON.stringify(v).slice(0, 120); } catch { o.json = "<不可序列化>"; }
                return o;
              };
              out.webConfig = JSON.stringify({
                hasConfig: cfg != null,
                configKeys: cfg == null ? null : Object.keys(cfg).slice(0, 20),
                searchProvider: cfg == null ? null : describe(cfg.searchProvider),
                fetchProvider: cfg == null ? null : describe(cfg.fetchProvider),
                envSearch: process.env.DSH_WEB_SEARCH_PROVIDER ?? null,
                envFetch: process.env.DSH_WEB_FETCH_PROVIDER ?? null,
              }).slice(0, 800);
              if (typeof webSvc.listProviders === "function") {
                try { out.webProviders = JSON.stringify(await webSvc.listProviders()).slice(0, 600); }
                catch (e) { out.webProviders = "抛错:" + e.message; }
              }
            }
          } catch (e) { out.webConfig = "抛错:" + e.message; }
          // provider 与模型列表：调不通模型时先看这两个对不对
          try {
            const llm = httpCtx.get("llm");
            if (llm && typeof llm.listProviders === "function") {
              try { out.providers = JSON.stringify(await llm.listProviders()).slice(0, 600); } catch (e) { out.providers = "抛错:" + e.message; }
            }
            if (llm && typeof llm.listModels === "function") {
              // listModels 需要 provider，不给会抛 NO_ADAPTER(undefined)
              try {
                const first = (await resolveModelCandidates(llm))[0];
                out.models = JSON.stringify(await llm.listModels({ provider: first.provider })).slice(0, 600);
              } catch (e) { out.models = "抛错:" + e.message; }
            }
            if (llm) {
              try { out.candidates = (await resolveModelCandidates(llm)).map((c) => c.provider + "/" + c.model).slice(0, 8).join(", "); } catch (e) { out.candidates = "抛错:" + e.message; }
            }
          } catch { }
          // 有没有可用的 API Key（能否直接 HTTP 调模型）
          try {
            const k = resolveApiKey(effectiveConfig);
            out.apiKey = typeof k === "string" && k.length > 0 ? "有（" + k.length + " 字符）" : "无";
          } catch (e) { out.apiKey = "抛错:" + e.message; }
          writeJson(res, 200, out);
          return;
        }
        if (configParams?.get("sync") === "1") {
          if (req.method !== "POST") {
            writeJson(res, 405, { ok: false, error: "method not allowed" });
            return;
          }
          if (!isSameOriginJsonRequest(req)) {
            writeJson(res, 403, { ok: false, error: "forbidden" });
            return;
          }
          if (settingsState.ready !== true) {
            writeJson(res, 503, { ok: false, error: "设置还没加载完成，请稍后再试" });
            return;
          }
          let result;
          try {
            result = await runPricingSync(httpCtx, undefined, resolveSyncMode(configParams, "syncModePricing", effectiveConfig));
          } catch (error) {
            result = { ok: false, error: error instanceof Error ? error.message : String(error) };
          }
          if (!result.ok) {
            writeJson(res, 200, {
              ok: false,
              error: result.error ?? "同步失败",
              hint: result.hint ?? "",
              modelSkipReason: result.error ?? "",
              chunkShape: llmChunkShape, chunkCount: llmChunkCount, streamError: llmStreamError, candidates: llmCandidates, modelListRaw: llmListRaw,
              settings: settingsState.value,
            });
            return;
          }
          const p = result.parsed;
          const nowAt = Date.now();
          const prev = settingsState.value;
          // 冻结同步前那份价：同步时刻之前产生的消耗要按它算，
          // 不能让一次同步把过去 90 天的账单整体重新定价（2026-11-26 用户要求）。
          // 用「上一次的分界时刻」作分界起点，这样链路是：内置 → 第一次同步价 → 第二次同步价 …
          // 只保留最近一跳（更早的已经算进 dailySettled 落盘金额，不随新价浮动）。
          // 键必须和 priceByModel 同一套完整模型名（modelKey() 的返回值），
          // 用 "flash"/"pro" 简称的话 catalogPricing 里查不到，会静默退回新价。
          const baselinePrices = {};
          const prevFlash = normalizePriceOverride(prev.priceFlash);
          const prevPro = normalizePriceOverride(prev.pricePro);
          if (prevFlash) baselinePrices["deepseek-v4-flash"] = prevFlash;
          if (prevPro) baselinePrices["deepseek-v4-pro"] = prevPro;
          const priceBaseline =
            Object.keys(baselinePrices).length > 0
              ? { at: Number(prev.syncedPricingAt) > 0 ? Number(prev.syncedPricingAt) : nowAt, prices: baselinePrices, peakMultiplier: prev.peakMultiplier }
              : null;
          const next = normalizeSettings({
            ...settingsState.value,
            peakWindowsText: p.peakWindowsText,
            peakMultiplier: p.peakMultiplier,
            priceFlash: p.priceFlash,
            pricePro: p.pricePro,
            priceBaseline,
            syncedPricingAt: nowAt,
            syncedPricingFrom: result.how === "model" ? "model" : "regex",
            syncedPricingNote: p.note ?? "",
          });
          try {
            await writeSettingsFile(settingsState.file || settingsFilePath(ctx), next);
            settingsState.value = next;
            effectiveConfig = withSettings(config, next);
            // 价格变了 → 两份缓存都必须作废，否则面板上还是旧价算出来的数字
            statsCache = { expiresAt: 0, value: null };
            todayState.cache = { value: null, expiresAt: 0 };
            todayIncrementCache.clear();
          } catch (error) {
            writeJson(res, 200, {
              ok: false,
              error: "解析成功但写配置失败：" + (error instanceof Error ? error.message : String(error)),
              parsed: p,
              settings: settingsState.value,
            });
            return;
          }
          writeJson(res, 200, {
            ok: true,
            how: result.how,
            model: result.model ?? "",
            parsed: p,
            // 模型跑过才有；正则/免费模式是 null，界面据此显示「未消耗 token」。
            // runPricingSync 已经把 parsed.usage 剥出来了，不带上界面就永远显示未消耗。
            usage: result.usage ?? null,
            settings: next,
            version: installedVersion(),
          });
          return;
        }
        // 浮窗几何上报：GET 读回最后一次，POST 写入（见 lastFloatGeom 的注释）。
        if (configParams?.get("geom") === "1") {
          if (req.method !== "POST") {
            writeJson(res, 200, { ok: true, geom: lastFloatGeom });
            return;
          }
          if (!isSameOriginJsonRequest(req)) {
            writeJson(res, 403, { ok: false, error: "forbidden" });
            return;
          }
          try {
            const body = await readRequestBody(req);
            const parsed = body.trim() === "" ? null : JSON.parse(body);
            if (parsed != null && typeof parsed === "object") {
              lastFloatGeom = { ...parsed, at: Date.now() };
            }
          } catch {
            /* 坏包丢掉即可，排障通道不许影响界面 */
          }
          writeJson(res, 200, { ok: true });
          return;
        }
        // 检查更新 / 就地更新：同一个参数，GET 查询、POST 安装。
        // 它排在下面那道 405 之前 —— 这是除了设置写入之外唯一放开 POST 的入口，
        // 且只认 ?update=1（其余非 GET 仍然 405）。
        let wantUpdate = false;
        try {
          wantUpdate = new URL(req.url, "http://localhost").searchParams.get("update") === "1";
        } catch {
          wantUpdate = false;
        }
        if (wantUpdate) {
          if (req.method === "POST") {            // ⚠️ 必须和设置写入同一道同源校验（2026-10-31 第二十二轮审计）：
            // 这条分支会真的下载 npm 包并覆盖插件安装目录。少了校验，本机任意网页
            // 用一个 text/plain 的简单请求就能触发写盘（CSRF）。
            if (!isSameOriginJsonRequest(req)) {
              writeJson(res, 403, { ok: false, error: "forbidden" });
              return;
            }
            // POST → 下载 npm 上最新 tarball 覆盖本机安装（见 installLatestVersion）。
            // 下载 + 逐文件写盘期间 await 会让出事件循环，不会卡住余额请求。
            try {
              const result = await installLatestVersion(httpCtx);
              writeJson(res, 200, { current: installedVersion(), ...result });
            } catch (error) {
              writeJson(res, 200, {
                ok: false,
                current: installedVersion(),
                error: error instanceof Error ? error.message : String(error),
              });
            }
            return;
          }
          if (req.method !== "GET") {
            writeJson(res, 405, { ok: false, error: "method not allowed" });
            return;
          }
          // force：用户手动点「检查更新」时不走 10 分钟缓存，否则刚更新过会显示旧结果
          const found = await fetchLatestVersion(true);
          if (found && found.error) {
            writeJson(res, 200, { ok: false, current: installedVersion(), error: found.error });
          } else {
            writeJson(res, 200, { ok: true, current: installedVersion(), latest: found.latest });
          }
          return;
        }
        // 节假日数据：GET 读状态（含 days 明细，客户端据此与服务端同口径判断峰谷），
        // POST 强制重新同步。和 update 一样排在下面那道 405 之前。
        // 节假日同步的实时进度。走模型要 10 秒，界面靠轮这个画进度条。
        let wantCalendarProgress = false;
        try {
          wantCalendarProgress = new URL(req.url, "http://localhost").searchParams.get("calendarProgress") === "1";
        } catch {
          wantCalendarProgress = false;
        }
        if (wantCalendarProgress) {
          writeJson(res, 200, {
            ok: true,
            running: cnCalendarProgress.running === true,
            phase: cnCalendarProgress.phase ?? "",
            label: cnCalendarProgress.label ?? "",
            done: Number(cnCalendarProgress.done) || 0,
            total: Number(cnCalendarProgress.total) || 0,
            elapsedMs: cnCalendarProgress.startedAt > 0 ? Date.now() - cnCalendarProgress.startedAt : 0,
          });
          return;
        }
        let wantCalendar = false;
        try {
          wantCalendar = new URL(req.url, "http://localhost").searchParams.get("calendar") === "1";
        } catch {
          wantCalendar = false;
        }
        if (wantCalendar) {
          if (req.method === "POST") {
            try {
              writeJson(res, 200, await refreshCnCalendar(httpCtx, true, undefined, resolveSyncMode(configParams, "syncModeCalendar", effectiveConfig)));
            } catch (error) {
              writeJson(res, 200, {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
                ...calendarStatus(),
              });
            }
            return;
          }
          if (req.method !== "GET") {
            writeJson(res, 405, { ok: false, error: "method not allowed" });
            return;
          }
          writeJson(res, 200, { ok: true, ...calendarStatus() });
          return;
        }
        if (req.method !== "GET") {
          writeJson(res, 405, { ok: false, error: "method not allowed" });
          return;
        }
        // 客户端把当前会话使用的模型通过 ?model= 传入，服务端按模型取价；
        // 可选 ?session= 传入会话 id，服务端返回该会话的分时段 usage（跨时段精确计费用）
        let model = "";
        let sessionParam = "";
        // 搜索走「服务端 Messages 搜索」还是「独立 Search API」决定要不要按次计费，
        // 而手动配置的 provider 优先于模型路由 —— 每个请求刷一次，设置改了立刻生效。
        refreshWebSearchProvider(httpCtx);
        // 余额刚变过 → 今日计数大概率落后，作废缓存让它这一拍就重算。
        if (consumeBalanceChange()) todayState.cache = { value: null, expiresAt: 0 };
        let wantStats = false;
        let wantToday = false;
        let wantDiag = false;
        // `?fix=1`（配 diag 用）：把「能自己修的那部分」修掉再算。
        // 2026-11-09 用户：「如果异常能不能添加一个修复按钮」。
        // 目前只对今日有意义 —— 假 0 是内存缓存/进行中的重算把值钉住了，清掉即可重新算；
        // 余额本来就是每次实时请求，usage 由客户端自己重取，都不需要服务端额外动作。
        let wantFix = false;
        // `?lite=1`：只算「本会话 usage + 子代理 + 团队」，**不查余额、不碰今日**。
        // 智能体团队的 15 秒补拉走这条 —— 补拉只为了更新团队那点数字，
        // 却原来连带一次官方余额网络请求（实测 419ms）和一次今日增量，
        // 团队挂两小时就是 480 次白跑的余额请求。余额自己还有 60 秒轮询在管，不缺这一趟。
        let wantLite = false;
        // `?live=1`：只回「最近 90 秒写过会话文件的会话 id」，既不查余额、也不算今日。
        // 2026-11-29 用户连问两次：「没有会话运行为什么也要监听」「为什么需要扫盘」。
        // 客户端空闲时靠它探测「有没有对话开始跑」——一次 readdir + N 次 stat，
        // 没有解压、没有聚合。探到非空才去拉真正的今日数据，空闲期零扫盘。
        let wantLive = false;
        // `?bg=1`：背景探测请求（模型探测 / 团队补拉）。既不更新会话焦点，也不受焦点约束。
        let wantBackground = false;
        try {
          const search = new URL(req.url, "http://localhost").searchParams;
          model = search.get("model") ?? "";
          sessionParam = search.get("session") ?? "";
          wantStats = search.get("stats") === "1";
          wantToday = search.get("today") === "1";
          wantDiag = search.get("diag") === "1";
          wantFix = wantDiag && search.get("fix") === "1";
          wantLite = search.get("lite") === "1";
          wantLive = search.get("live") === "1";
          wantBackground = search.get("bg") === "1";
        } catch {
          model = "";
          sessionParam = "";
          wantStats = false;
          wantToday = false;
          wantDiag = false;
          wantFix = false;
          wantLite = false;
          wantLive = false;
        }
        // 最轻的一条：只为回答「此刻有没有人在跑」。放在了余额 / 今日之前，
        // 所以它连官方余额那个网络请求都不会触发。
        if (wantLive) {
          let liveIds = [];
          try {
            liveIds = sessionsTouchedSince(httpCtx, Date.now() - LIVE_WINDOW_MS);
          } catch {
            liveIds = [];
          }
          writeJson(res, 200, { ok: true, liveIds });
          return;
        }
        // 修复（`?fix=1`，配诊断用）：清掉今日的内存缓存与「进行中的重算」句柄，
        // 让后面这次真的重新算一遍。2026-11-09 用户：「如果异常能不能添加一个修复按钮」。
        // ⚠️ **不动落盘快照**：可疑的 0 本来就落不了盘（todayValueUnreliable 会拦），
        // 而「只增不减」的规则保护着已经可信的那份 —— 删文件只会让下次冷启动更慢。
        const fixResult = { clearedTodayCache: false, cancelledRecompute: false };
        if (wantFix) {
          if (todayState.cache.value !== null || todayState.cache.expiresAt !== 0) {
            fixResult.clearedTodayCache = true;
          }
          if (todayState.recompute != null) fixResult.cancelledRecompute = true;
          todayState.cache = { value: null, expiresAt: 0 };
          todayState.recompute = null;
        }
        let stats = null;
        let statsError = "";
        if (wantStats) {
          try {
            if (statsCache.value == null || statsCache.expiresAt <= Date.now()) {
              // ⚠️ 统计要全量扫最多 80 个会话（每个可能 700ms 同步解压），
              // 并发而来的第二个请求原来会**再扫一遍**（2026-10-31 审计 M7a）。
              // 单飞：同一时刻只允许一个 buildUsageStats 在跑，其余共用同一个 Promise。
              if (statsInFlight === null) {
                statsInFlight = (async () => {
                  try {
                    const value = await buildUsageStats(httpCtx, effectiveConfig);
                    statsCache = {
                      value,
                      expiresAt: Date.now() + (effectiveConfig.statsCacheMs ?? STATS_CACHE_MS),
                    };
                    return value;
                  } finally {
                    statsInFlight = null;
                  }
                })();
              }
              await statsInFlight;
            }
            stats = statsCache.value;
          } catch (error) {
            statsError = error instanceof Error ? error.message : String(error);
          }
        }
        // 今日消耗放在会话处理之后算：?session= 请求手里已经有该会话的完整 events，
        // 传给 buildTodayCost 就不用再解压一遍 —— 这就是「实时刷新」的零成本来源。
        // 按 session id 取会话并分时段汇总 usage（拿不到则返回 null，客户端回退用本地投影）
        let usage = null;
        // 子代理后代会话的 usage 汇总（与主会话分开）
        let subagentUsage = null;
        // 每个子会话（含智能体团队的 teammate）的独立费用：sumSubagentUsage 顺手带出来，
        // 用来把「团队 N 人」拆到人头。普通 subagent / workflow 子代理也在这张表里，
        // 但只有 roster 里点得到的那几个才会进团队的展示区。
        let subagentChildren = [];
        // 从会话事件识别实际使用模型（客户端未传 ?model= 时兜底）
        let detectedModel = "";
        // 今日消耗复用句柄：谁解压过当前会话的 events，就记在这里
        let todayReuse = null;
        // 聚合缓存命中时的「按日桶」：没有 events 也能算今日那一桶，省掉一次整份解压
        let todayAgg = null;
        // 智能体团队（Agent Teams）的 roster + 按人头费用。
        // 数据来源都在本会话自己的事件里：`team/member` 事件带 member {id,name,phase,context}，
        // 而 cost 从 subagentChildren 里按 sessionId 对上号 —— 不依赖 ctx 的 agentTeams 服务，
        // 也就不受「服务缺失 / 投影未就绪」影响（DSH 内部 API 无兼容承诺，见 AGENTS 铁律）。
        let team = null;
        // 会话是否已经装进 DSH 内存。false = DSH 正在读它的持久化文件，
        // 这一轮插件**完全不碰磁盘**（不读会话、不算 today、不扫子代理）。
        let sessionLoaded = false;
        // 是否**真的**在装载中（sessions 服务存在但该会话没值）。
        // 注意它与 `!sessionLoaded` 不等价：服务端根本没有 sessions 服务时，
        // sessionLoaded 恒为 false 但并非"正在加载"，此时必须照常读持久化。
        let sessionLoading = false;
        // 本次请求是否为了「不跟 DSH 抢解压」而主动跳过了持久化读取（→ 响应带 loading:true，
        // 客户端据此只做慢速补拉，别用 400ms 的快重试继续砸它）。
        let sessionYielded = false;
        // 临时诊断：`?diag=1` 时随响应带回，用来查「为什么 usage 恒为 null」。
        // 只带类型和布尔，不带 token 内容，开销为零。
        // 2026-11-11：先记下「这次带没带 session」。设置页点「数据诊断」不带 session，
        // usage 必然为 null —— 客户端要能区分「根本没带会话」和「带了但读不出来」，
        // 前者不是故障，不该报。所以没带时也给一个最小对象（下面那个分支只在带了时进入）。
        let sessionDiag = null;
        if (wantDiag && sessionParam === "") {
          // 诊断里要说出「父级分组实际读了哪个目录」，所以**先扫一次**（两层 readdir，<10ms），
          // 别读上一拍的残留值 —— 否则「刚重启、还没算过 today」时会报一个空 root，看不出问题。
          try {
            collectSessionParents(ctx);
          } catch {
            /* 诊断是附加信息，绝不能拖垮这个请求 */
          }
          sessionDiag = {
            sessionRequested: false,
            // 父级分组到底读了哪个目录 —— 分组空表的自查入口。
            // tried 里每个候选一条：命中的那条后面是「N 个项目 / M 个会话」，
            // 没命中的是 errno（ENOENT 就是路径不对）。
            sessionParentsRoot: sessionParentsState.root,
            sessionParentsTried: sessionParentsState.tried,
          };
          // 配置文件到底落在哪、这次搬了什么（2026-11-27 归拢到 balance-dsh/）。
          // 排查顺序：先看 dataDir 是不是 `<dshHome>/balance-dsh`，再看 moved 里有没有东西。
          // 搬不动的现场长这样：moved 空、failed 有名字 → 去查那个文件的权限 / 占用；
          // legacyDir 非空说明留底成功、原件已经删了，想回退就把那个目录里的文件拷回 .dsh 根。
          Object.assign(sessionDiag, {
            dataDir: siblingDirPath(ctx),
            settingsFile: settingsState.file,
            migrateMoved: dataMigration.moved.slice(),
            migrateSkipped: dataMigration.skipped.slice(),
            migrateFailed: dataMigration.failed.slice(),
            migrateLegacyDir: dataMigration.legacyDir,
          });
        }
        // 诊断计时（只有 `?diag=1` 才算，正常路径零开销）：
        // 用来回答「会话消耗加载慢到底慢在哪一段」—— live 取数 / 持久化 / 子代理 / 团队。
        const diagMs = wantDiag ? {} : null;
        const markDiag = (name, t0) => {
          if (diagMs !== null) diagMs[name] = Math.round((performance.now() - t0) * 10) / 10;
        };
        if (sessionParam !== "") {
          // ⚠️ 背景探測請求**絕不許改焦點**（2026-11-22 bug）：
          // 客户端有两条请求会自己跑，跟「用户在看哪个对话」无关 ——
          //   · `probeServerModel`（每 15 秒探当前会话模型）
          //   · 团队补拉（`TEAM_REFRESH_MS` 15~60 秒一次，带的是 Lead 会话）
          // 原来它们也调 `noteFocusSession`，于是用户切到 B 之后，团队补拉把焦点又改回 Lead
          // → B 的下一条 `?session=` 被判「已失焦」→ 返回 `loading` → 客户端白等 1200ms 重试。
          // 表现就是「团队在跑的时候切对话，B 的消耗加载特别慢」，和这次要修的是同一个病。
          // 传 `bg=1` 的请求：既不更新焦点，也不受焦点约束。
          // `wantBackground` 在参数解析时就取好了（`search` 是那个 try 块里的 const，这里拿不到）。
          if (!wantBackground) noteFocusSession(sessionParam);
          // 这个请求从进来到发完用了多久。`finish` 在 DSH 的 webServer 包装层上不一定触发
          // （实测只拿到空记录），所以 `finish` / `close` 双挂 + 一次性标记，哪个先到用哪个。
          (() => {
            const tReq = performance.now();
            const idShort = sessionParam.length > 8 ? sessionParam.slice(0, 8) : sessionParam;
            let done = false;
            const record = () => {
              if (done) return;
              done = true;
              try {
                noteSessionTiming({
                  id: idShort,
                  ms: Math.round(performance.now() - tReq),
                  at: Date.now(),
                });
              } catch {
                // 埋点永远不许影响业务
              }
            };
            try {
              res.on("finish", record);
              res.on("close", record);
            } catch {
              // 拿不到事件就从业务末端兜（见下方 writeJson 前的 record）
            }
            // 兜底：响应发出后 50ms 一定要有一条记录，不依赖任何事件
            setTimeout(record, 50);
          })();
          try {
            const sessions = ctx.get("sessions");
            const tLookup = performance.now();
            // ⚠️ `sessions.get(id)` 拿不到**不等于**会话正在装载 —— DSH 启动后不会预加载会话，
            // 只有用户点进某个对话时它才进内存。所以「没值」最常见的原因其实是「这个对话
            // 还没被点开过」，此时磁盘上的 zstd 完好、根本没人跟插件抢。
            //
            // 2026-10-31 实测：重启后 `?session=9877db7c` 恒 null（界面 ¥73.6），
            // 用户点进该对话后同一请求立刻正常（¥90.9）——差别就是 `get()` 有没有值。
            // 所以「没值」时**必须**先去磁盘拿真数，不能直接给 null 让客户端估算，
            // 估算那条路不分 era，跨调价点的会话会被压低近 20%。
            //
            // 抢线程的风险靠 `SESSION_REREAD_MIN_MS` 节流兜住：真在装载时最多也只解压一次。
            const sessionsUsable = sessions !== void 0 && sessions !== null && typeof sessions.get === "function";
            // ⚠️ **两种 id 形态都要试**（2026-10-31「会话消耗加载怎么这么慢」的根因之一）：
            // 客户端传的是裸 UUID，而 `sessions.get()` 的键是 `session-<uuid>`。
            // 只试裸 UUID 时永远拿不到 live 会话 → 每条 `?session=` 都退回磁盘解压整份
            // 会话文件（65 MB / 78544 帧实测 ~300 ms 同步 CPU，流式输出时每 600 ms 一次）。
            const session = sessionsUsable ? pickLiveSession(sessions, sessionParam) : void 0;
            // 仅用于诊断：区分「服务不存在」和「服务在但会话没进内存」。
            sessionLoading = sessionsUsable && session === void 0;
            if (wantDiag) {
              sessionDiag = {
                sessionRequested: true,
                sessionsType: typeof sessions,
                sessionsIsNull: sessions === null,
                hasGet: typeof sessions?.get === "function",
                sessionsUsable,
                sessionUndefined: session === void 0,
                sessionType: typeof session,
                sessionLoading,
                persisted: null,
                persistedError: null,
              };
            }
            // **会话确实正在装载时，绝不去读它的持久化文件**（2026-10-31：「点击 A 对话
            // 之后加载没完成，我再点击 B 对话会导致对话都加载很慢」，「让行那几十毫秒不行」）。
            // `sessions.get()` 有服务但没值 = DSH 正在把那个 zstd 读进内存。此时插件再去解压
            // 同一个 40 MB 文件，就是两个同步解压抢同一条线程，A 和 B 一起卡 —— 让行 60 ms
            // 只是把拥堵推后 60 ms，堵本身一点没少，所以那个方案无效。
            // 正确做法是**根本不参与**：返回 null，客户端用本地投影估算先显示；等 DSH 把这个
            // 会话装进内存（下一轮 usageKey 变化再来问时 session 就有值了），插件才读它，
            // 那时 DSH 已经读完，不存在竞争。
            // 「会话正在装载」只可能是**服务存在但没值**这一种。sessions 服务不存在时
            // 永远不是加载中 —— 否则在这个环境里 usage 会恒为 null（2026-10-31 实测）。
            sessionLoaded = session !== void 0;
            let liveMounting = false;
            if (session !== void 0) {
              // 「有值」也可能还在往数组里灌事件（DSH 先放会话对象、再分批填事件）。
              // 这时候整段遍历等于把一个还在长的 7 万条数组算一遍，且签名每轮都变、
              // 备忘永远 miss —— 让路三拍，别跟 `载入历史...` 抢同一段时间。
              liveMounting = noteLiveEventCount(sessionParam, Array.isArray(sessionEvents(session)) ? sessionEvents(session).length : 0);
            }
            if (session !== void 0 && !liveMounting) {
              // 整份聚合按「内容签名 + 配置签名」备忘（见 memoSessionUsage）：
              // 内容没变就 0 遍历，不再每 600 ms 重算 78544 条事件。
              const liveEvents = sessionEvents(session);
              const liveAgg = memoSessionUsage(
                `L\u0000${sessionParam}\u0000${eventsSignature(liveEvents)}\u0000${configSignature(effectiveConfig)}`,
                () => ({ usage: sumSessionUsage(session, effectiveConfig), model: detectModel(session) }),
              );
              usage = liveAgg.usage;
              detectedModel = liveAgg.model;
              // live 事件本身就是全量，直接给「今日消耗」复用，省掉一次解压。
              // ⚠️ 同样只复用切过前缀的那批（ownEventsOf），与持久化路径同口径。
              const ownLive = ownEventsOf(session?.header ?? null, liveEvents);
              if (Array.isArray(ownLive) && ownLive.length > 0) {
                todayReuse = { sessionId: sessionParam, events: ownLive, meta: session?.header ?? null };
              }
            }
            // DSH 2.0.4 起 live session（sessions.get）可能拿不到 events，导致 usage 全 0；
            // 会话还没被点开时更是根本拿不到 live。两种情况都回退持久化读事件，
            // 避免客户端拿到"空但非 null"的 usage 而把金额显示成 ¥0.0000。
            //
            // ⚠️ **但「正在装载」这一种必须完全不参与**（2026-11-02 第四轮，用户：
            // 「我说的是加载对话历史 是聊天记录」）：
            // 以前这里只靠 `SESSION_REREAD_MIN_MS` 节流兜，而**节流只挡住同一个会话的第二次**——
            // 用户点开那个 65 MB 会话的**第一次**请求正好撞在 DSH 解压同一个文件的窗口里，
            // 两个同步解压抢一条线程，DSH 的「载入历史…」被硬生生拖长。用户看到的慢是 DSH 的
            // 载入，但让它变慢的是插件这一刀。
            // 现在：`sessionLoading` 且仍在「让路窗口」内（LOADING_COURTESY_MS）→ 一个字节都不读，
            // 返回 `usage: null` + `loading: true`；客户端看到 loading 只做**慢速**补拉
            // （[1200,2500,4000]ms），等 DSH 装好后再来拿 live 数据（那时 0 磁盘）。
            // 超过让路窗口仍拿不到 live（会话被 DSH 卸载之类）→ 退回读盘，行为和以前一致，
            // 所以不会出现「这个对话永远 ¥—」。
            const loadingSince = sessionLoading ? noteSessionLoading(sessionParam) : clearSessionLoading(sessionParam);
            const yieldToDsh = (sessionLoading && Date.now() - loadingSince < LOADING_COURTESY_MS) || liveMounting;
            sessionYielded = yieldToDsh && (usage == null || usage.totalTokens === 0);
            if ((usage == null || usage.totalTokens === 0) && !yieldToDsh) {
              try {
                // 4 秒内不重复解压同一个会话：对话进行中 `updatedAt` 每轮都变，
                // 只看指纹会把 46 MB 的 zstd 每轮重解一遍（800 ms 同步 CPU）。
                //
                // ⚠️ **两套 id**：客户端传的是裸 UUID（DSH 的 sessionId prop），
                // 而 `sessions.get()` 认裸 UUID、持久化目录却叫 `session-<uuid>`。
                // 直接拿裸 UUID 去 inspect 会报 `session "…" not found`
                // （2026-10-31 实测，`?session=` 因此恒为 null → 界面走不分 era 的估算）。
                // 先按带前缀的试，失败再退回原值，两边都能覆盖。
                const persistedId = sessionParam.startsWith("session-") ? sessionParam : `session-${sessionParam}`;
                // ① 先看聚合缓存：指纹（updatedAt）没变 ⇒ 文件没被写过 ⇒ 早先算出的聚合
                //    与重新解压的结果逐位相等，**整段跳过解压**。这是「切回几万帧的老对话
                //    要转很久」的正解：老对话不会再写盘，指纹永远是同一个，命中一次就永久秒开。
                await ensureAggCacheLoaded(ctx);
                const stamps = await sessionStampMap(ctx);
                const stamp = String(stamps.get(persistedId) ?? stamps.get(sessionParam) ?? "");
                const aggHit = getAggCache(persistedId, stamp, effectiveConfig) ?? getAggCache(sessionParam, stamp, effectiveConfig);
                if (sessionDiag !== null) {
                  sessionDiag.aggCache = aggHit !== null ? "hit" : "miss";
                  sessionDiag.aggEntries = aggCache.size;
      sessionDiag.aggLimit = aggCacheLimit(effectiveConfig);
                  sessionDiag.stamp = stamp;
                }
                if (aggHit !== null) {
                  if (aggHit.usage != null && aggHit.usage.totalTokens > 0) {
                    usage = aggHit.usage;
                    if (aggHit.model !== "") detectedModel = aggHit.model;
                    // 今日那一桶也一起存着：不必为了「今天」再解压一遍整份会话。
                    todayAgg = aggHit.byDay;
                  }
                } else {
                  // ⚠️ **解压前最后一道闸：客户端是不是已经切走了**（2026-11-22）。
                  // 用户：「从 a 切到 b，a 没算完就要直接取消 a 的计算」。客户端 abort 之后
                  // handler 不会自己停，这里在真正解压之前自查一次 —— 已经被新会话取代就
                  // 立刻放弃，一个字节都不读，返回 `loading: true` 让客户端慢速补拉。
                  // ⚠️ 必须放在 aggCache miss 之后：命中缓存是 0 成本，没必要为它放弃。
                  if (!wantBackground && !isFocusSession(sessionParam)) {
                    if (sessionDiag !== null) sessionDiag.focusDropped = true;
                    sessionYielded = true;
                    throw SESSION_FOCUS_DROPPED;
                  }
                  if (sessionDiag !== null) sessionDiag.focusDropped = false;
                  let persisted = await inspectPersistedCached(ctx, persistedId, sessionRereadMinMs(persistedId));
                  if ((persisted == null || !Array.isArray(persisted.events) || persisted.events.length === 0) && persistedId !== sessionParam) {
                    persisted = await inspectPersistedCached(ctx, sessionParam, sessionRereadMinMs(sessionParam));
                  }
                  if (sessionDiag !== null) {
                    sessionDiag.persisted = {
                      isNull: persisted == null,
                      hasEvents: Array.isArray(persisted?.events),
                      eventCount: Array.isArray(persisted?.events) ? persisted.events.length : 0,
                      meta: persisted?.meta == null ? null : typeof persisted.meta,
                    };
                  }
                  if (Array.isArray(persisted?.events) && persisted.events.length > 0) {
                    // 同样切掉 seeded 前缀 —— 否则 fork 会话的「本会话消耗」和今日都会翻倍。
                    const ownPersisted = ownEventsOf(persisted?.meta, persisted.events);
                    // 聚合结果按内容签名备忘：即使事件缓存命中，重算一遍 78544 事件也要
                    // ~240 ms（5 趟遍历 + 模型探测），流式输出时这就是白烧的 CPU。
                    const persistedAgg = memoSessionUsage(
                      `P\u0000${persistedId}\u0000${eventsSignature(ownPersisted)}\u0000${detectedModel}\u0000${configSignature(effectiveConfig)}`,
                      () => {
                        const computed = sumEventsUsage(ownPersisted, effectiveConfig, detectedModel);
                        let model = detectedModel;
                        if (model === "" && computed.totalTokens > 0) {
                          const switches = collectModelSwitches(ownPersisted);
                          if (switches.length > 0) model = switches[switches.length - 1].model;
                        }
                        return { usage: computed, model };
                      },
                    );
                    if (persistedAgg.usage.totalTokens > 0) {
                      usage = persistedAgg.usage;
                      detectedModel = persistedAgg.model;
                    }
                    // 刚解压出来的事件也给今日消耗复用（缓存之外的第二份，避免重复读）。
                    // ⚠️ 复用出去的必须是**切过的**那批：今日是按会话累加的，带着前缀进去就重复计费。
                    todayReuse = { sessionId: sessionParam, events: ownPersisted, meta: persisted?.meta ?? null };
                    // 算完立刻写回聚合缓存（含按日桶）：下一次请求、下一次重启都不用再解压。
                    putAggCache(ctx, persistedId, stamp, effectiveConfig, {
                      usage: persistedAgg.usage,
                      model: persistedAgg.model,
                      byDay: sessionDailyBuckets(ownPersisted, effectiveConfig, persistedAgg.model),
                    });
                  }
                }
              } catch (err) {
                // 「客户端已切走」是主动放弃，不是故障：sessionYielded 已在上面置好，
                // 这里一个字都不记，否则诊断里会冒出一个莫名其妙的 persistedError。
                if (err === SESSION_FOCUS_DROPPED) {
                  // 什么都不做
                } else if (sessionDiag !== null) {
                  // 持久化读取不可用：忽略，走下方统一降级
                  sessionDiag.persistedError = String(err && err.message ? err.message : err).slice(0, 300);
                }
              }
            }
            // 仍无任何 token 就返回 null，让客户端回退本地投影估算（而不是当成 0 消耗显示 ¥0.0000）
            markDiag("usage", tLookup);
            if (usage != null && usage.totalTokens === 0) usage = null;
            // ⚠️ **客户端已经切走了 → 后面的活全都不用干了**（2026-11-22）。
            // 子代理 / 团队 / 今日这三段最贵的部分（`sumSubagentUsage` 和今日增量）原来照跑，
            // 而客户端早就 abort 了这条请求、结果根本没人接。用户看到的是「从大对话切到 B，
            // B 的消耗加载变慢」—— 就是这些白跑的活在和 B 抢同一条线程。
            // 这里直接提前返回：usage 已经拿到就带上（万一客户端没 abort，界面照样能出数）。
            if (!wantBackground && !isFocusSession(sessionParam)) {
              if (sessionDiag !== null) sessionDiag.focusCutAfterUsage = true;
              writeJson(res, 200, {
                ok: true,
                usage,
                // ⚠️ `model` 必须带上（2026-11-28）：客户端 `nextEntry` 用
                // `typeof u.model === "string" ? u.model : ""` 存值，这里少一个字段
                // 就等于把上一次正确检测到的模型**覆盖成空串** → 面板回到
                // 「未知（按 flash 价估算）」。而这条提前返回恰恰是切会话时最常走的一条。
                model: detectedModel,
                subagentUsage: null,
                team: null,
                today: null,
                loading: true,
                ...(wantDiag ? { diag: sessionDiag, floatGeom: lastFloatGeom, sessionTimings: [...sessionTimings] } : {}),
              });
              return;
            }
            if (sessionDiag !== null) sessionDiag.focusCutAfterUsage = false;
            // 子代理枚举走持久化目录（不依赖 live 会话），即使父会话不在内存也能拿到。
            const tSub = performance.now();
            try {
              const subRes = await sumSubagentUsage(httpCtx, sessionParam, effectiveConfig);
              subagentUsage = subRes.usage;
              subagentChildren = Array.isArray(subRes.children) ? subRes.children : [];
              if (sessionDiag !== null) sessionDiag.subagent = subRes.debug ?? null;
            } catch {
              subagentUsage = null;
              subagentChildren = [];
            }
            markDiag("subagents", tSub);
            // 智能体团队：roster 就长在本会话自己的事件里（team/member），
            // 每人的费用从 subagentChildren 按 sessionId 对上号。
            // 没有团队事件 → team 为 null，客户端整块不渲染。
            const tTeam = performance.now();
            try {
              const leadEvents = todayReuse !== null && todayReuse.sessionId === sessionParam
                ? todayReuse.events
                : null;
              // roster 也是整份遍历（筛 team/member 事件），同样按内容签名备忘。
              const members = Array.isArray(leadEvents)
                ? memoSessionUsage(
                  `M\u0000${sessionParam}\u0000${eventsSignature(leadEvents)}`,
                  () => collectTeamMembers(leadEvents),
                )
                : collectTeamMembers(leadEvents);
              team = buildTeamView(members, subagentChildren, sessionParam);
            } catch {
              team = null;
            }
            markDiag("team", tTeam);
            if (sessionDiag !== null) sessionDiag.ms = diagMs;
          } catch (err) {
            usage = null;
            subagentUsage = null;
            team = null;
            if (sessionDiag !== null) {
              sessionDiag.outerError = String(err && err.stack ? err.stack : err).slice(0, 600);
            }
          }
        }
        // 客户端优先用自己解析的 model；为空则回退到服务端 detectModel
        const effectiveModel = model || detectedModel;
        // 逐模型标注 cost（高峰期×2、空闲期×1），客户端直接按各模型 cost 累加，无需自己定价。
        // ⚠️ **不能就地改**：usage / subagentUsage 可能是 memoSessionUsage 里那份被复用的
        // 对象，就地改等于把「已标价」的桶写回缓存（下次再乘一遍）。这里一律换新对象。
        if (usage && Array.isArray(usage.byModel)) {
          usage = {
            ...usage,
            byModel: usage.byModel.map((b) => ({ ...b, cost: estimateCost(b, catalogPricing(effectiveConfig, b.model, b.era), peakMultiplierOf(effectiveConfig, b.era) || 2, peakMultiplierOf(effectiveConfig)) })),
          };
        }
        if (subagentUsage && Array.isArray(subagentUsage.byModel)) {
          subagentUsage = {
            ...subagentUsage,
            byModel: subagentUsage.byModel.map((b) => ({ ...b, cost: estimateCost(b, catalogPricing(effectiveConfig, b.model, b.era), peakMultiplierOf(effectiveConfig, b.era) || 2, peakMultiplierOf(effectiveConfig)) })),
          };
        }
        // 今日消耗：三条路径。
        //  ① 带 ?session= 且手里有该会话的实时事件 → **只增量算这一个会话**，
        //     其余会话的贡献从上一次结果里原样搬运，一笔都不重扫（用户 2026-10-31：
        //     「本对话消耗只扫对应对话的，其他对话别扫描」）。
        //  ② 增量无从谈起（今天还没算过 / 快照是昨天的）→ 回退完整路径，一天只碰一次。
        //  ③ 只带 ?today=1 → 走快照三层（冷启动秒开）。
        // partial 表示给的是旧值、后台正在算。
        let today = null;
        let todayPartial = false;
        // lite 模式（团队补拉）**默认**不碰今日：今日的增量靠「有其他会话写盘」驱动，
        // 团队补拉每 15 秒来一次，跟着刷今日只是白花 CPU。
        // 2026-11-02 起允许 `?lite=1&today=1`（消耗行的实时请求走这一条）：它要的是
        // 「本对话+今日」这一对**最便宜**的数，不该为余额那条网络往返（实测 150~420ms）买单，
        // 但今日的实时值仍然要靠它带回客户端（`raiseTodayFromSession`）。
        if ((!wantLite || wantToday) && (wantToday || sessionParam !== "")) {
          try {
            // today 也照常算：会话没进内存不代表 DSH 在解锁它（可能只是没被点开），
            // 此时扫盘不冲突，而漏算今日比慢更难接受。
            if (
              sessionParam !== "" &&
              (
                (todayReuse !== null && todayReuse.sessionId === sessionParam) ||
                // 聚合缓存命中：没有 events，但有那次解压时算出的按日桶，今日照样能增量
                (todayAgg != null && typeof todayAgg === "object")
              )
            ) {
              today = await updateTodayCostWithSession(
                httpCtx, effectiveConfig, todayState, sessionParam,
                todayReuse !== null && todayReuse.sessionId === sessionParam ? todayReuse.events : null,
                todayAgg,
              );
            }
            // ⚠️ lite 里**绝不许**回退全量扫描（2026-11-02）：那条路径要列会话 + 逐个解压，
            // 而消耗行流式时每 600ms 就来一次。增量拿不到就先忍着（客户端手上还有上一次的值），
            // 让 `?today=1` 那条正常节奏去兜。
            //
            // ⚠️ 但「忍着」不等于「什么都不给」（2026-11-18，用户：「我在别的对话已经运行并
            // 消耗过了 为什么还是0」）：上面那个 if 只在本会话有活跃聚合（`todayReuse` 命中 /
            // `todayAgg` 存在）时才调 `updateTodayCostWithSession`，切到别的会话就 `today = null`。
            // 客户端 `raiseTodayFromSession` 从不执行 → 今日一路停在切过去那一刻的旧值。
            // 这里补一条**零重算**的取数：内存缓存 → 落盘快照，绝不列会话、绝不扫盘。
            if (today === null && wantToday) {
              if (!wantLite) {
                const resolved = await resolveTodayCost(httpCtx, effectiveConfig, todayState, todayReuse);
                today = resolved.value;
                todayPartial = resolved.partial;
              } else {
                const todayKey = beijingDayKey();
                const cachedToday = todayState.cache.value;
                if (cachedToday != null && cachedToday.date === todayKey) {
                  today = cachedToday;
                } else {
                  const snap = await readTodaySnapshot(todayState.snapshotFile).catch(() => null);
                  if (snap != null && snap.date === todayKey && Number(snap.v ?? 1) === TODAY_SNAPSHOT_VERSION) {
                    today = snap;
                    // 这份是直接发给客户端的旧快照 —— 不 fold 的话子代理又会单独占一栏
                    if (today.bySession != null && typeof today.bySession === "object") {
                      await foldSubagentSessionsIntoParents(httpCtx, today.bySession);
                    }
                    // 快照是上一次算出来的，让客户端照常补拉一次全量
                    todayPartial = true;
                  }
                }
              }
            }
          } catch {
            today = null; // 拿不到就不显示，不阻塞余额
          }
        }
        // ⚠️ 主干尾部必须自己兜住（2026-10-31 审计 M12）：
        // 前面每个分支都有局部 try，唯独这段没有。resolveBalance / catalogPricing /
        // writeJson 任一抛出（resolveApiKey、网络、res 已销毁）都会让 handler 直接 reject，
        // 客户端收到零字节响应挂到超时，还可能升级成 unhandledRejection。
        try {
          // 余额来源：官方账号优先（官方桌面版内置登录，无需 API Key），回退 DeepSeek API Key。
          // lite 模式完全不查（团队补拉每 15 秒一次，查余额是纯浪费；余额有自己 60 秒的轮询）。
          const { balance, error: balanceError } = wantLite
            ? { balance: null, error: "" }
            : await resolveBalance(ctx, effectiveConfig);
          if (!wantLite && balance === null && !wantStats) {
            writeJson(res, 200, { ok: false, error: balanceError });
            return;
          }
          // ⚠️ **不可信的 0 一律当「没有」，绝不发给客户端**（2026-11-02 第二十轮）。
          // 这一拍有会话被让路跳过、总额还是 0 → 说明「今天唯一那个会话没读到」，
          // 不是「今天没花钱」。发给客户端就是截图里那个假的「今日 ¥0.0000」；
          // 给 null 它走等待态（迷雾）并继续补拉，几秒后拿到真值。
          // 2026-11-05 修正：**只有「真的跳过了会话」才算不可信的 0**。
          // 原来把 `suspiciousEmpty` 也算进来，而它的判据是「今天一个候选会话都没有」——
          // 每天零点之后、当天第一次产生消耗之前必然为此 → 响应恒为 `today: null` →
          // 客户端 tried 之后把「今日」整项不渲染，用户原话：
          // 「好像当今日消耗是0的时候 打开dsh会消失」。
          // 现在的分工：`suspiciousEmpty` 只负责**不落盘**（防假 0 固化，见 buildTodayCost），
          // 不改变发给客户端的值 —— 0 就是 0；只有会话被让路跳过（`skipped > 0`，数字必然偏低）
          // 才发 null 让客户端走等待态并补拉。
          // 同 todayValueUnreliable：扣掉 pluginCost 再看，插件自耗不该掩盖会话没读到。
          const todayUntrustedZero =
            today != null &&
            Number(today.cost ?? 0) - Number(today.pluginCost ?? 0) <= 0 &&
            Number(today.skipped ?? 0) > 0;
          if (todayUntrustedZero) todayPartial = true;
          // 今日诊断（2026-11-09，配套设置页那个「数据诊断」按钮）：
          // `today` 本身经常是**增量/合并**出来的值（`provisional: true`），那种对象**不带**
          // `suspiciousEmpty` / `emptyListing` / `skipped` —— 光看它会以为「一切正常」。
          // 所以这里把判断依据一次摆全：内存缓存什么状态、落盘快照里到底存了什么。
          // 只在 `?diag=1` 时读一次快照（几 KB 的同步读），正常路径零开销。
          let todayDiag = null;
          if (wantDiag) {
            let snap = null;
            try {
              snap = await readTodaySnapshot(todayState.snapshotFile);
            } catch {
              snap = null;
            }
            todayDiag = {
              cacheCost: todayState.cache.value?.cost ?? null,
              cacheAt: todayState.cache.value?.at ?? 0,
              cacheProvisional: todayState.cache.value?.provisional === true,
              // 最近一次重算的分段耗时（毫秒，相对各自起点）：
              //   outer  = 快照读 / buildTodayCost / backfill / writeSnapshot
              //   phases = 重算内部 list / worker / aggregate
              // 2026-11-29 加，用来定位「每 20 秒一次 2.8 秒卡顿」花在哪一段。
              timing: todayTimingState,
              cacheExpiresInMs: Math.max(0, Number(todayState.cache.expiresAt ?? 0) - Date.now()),
              recomputing: todayState.recompute != null,
              snapshot:
                snap == null
                  ? null
                  : {
                      date: snap.date ?? null,
                      cost: snap.cost ?? null,
                      at: snap.at ?? 0,
                      v: snap.v ?? null,
                      sessions: snap.sessions ?? 0,
                      suspiciousEmpty: snap.suspiciousEmpty === true,
                      emptyListing: snap.emptyListing === true,
                      skipped: snap.skipped ?? 0,
                    },
            };
          }
          const accountLinks = wantLite ? null : await resolveAccountLinks(ctx);
          writeJson(res, 200, {
            ok: true,
            balance,
            balanceError: balance === null ? balanceError : null,
            // Host 按平台配置派生的外链（不含 token）；只在非 lite 的余额请求里带。
            ...(accountLinks != null ? { accountLinks } : {}),
            // 传给客户端的是**目录价**（不含峰谷倍率）：客户端自己按高峰时段乘倍率，
            // 若这里给 resolvePricing（已乘倍率）客户端会再乘一次，金额虚高约 3 倍。
            pricing: catalogPricing(effectiveConfig, effectiveModel),
            model: effectiveModel,
            usage,
            subagentUsage,
            // 智能体团队（Agent Teams）：{ count, cost, tokens, members:[{id,name,phase,context,cost,tokens}] }
            // 没有团队时是 null。金额口径与 subagentUsage 一致（都是同一批子会话的估算），
            // 这里只是把它们按 roster 拆到人头，**不是**额外再加一笔。
            team,
            stats,
            statsError,
            today: todayUntrustedZero ? null : today,
            todayPartial,
            // 最近 90 秒内「会话文件被写过」的那些会话（裸 uuid）。
            // 2026-11-28 用户：「对话在运行中切换到别的对话就不会加载吗」——
            // 运行中的对话每轮都在写 session.v4.jsonl，mtime 就是最可靠的「此刻在动」信号。
            // 客户端拿它优先轮转，就不用再按金额猜谁在跑了。
            ...(wantToday ? { liveIds: sessionsTouchedSince(httpCtx, Date.now() - LIVE_WINDOW_MS) } : {}),
            // DSH 正在装载本会话、插件主动让路（没读盘）→ 客户端保持迷雾、只做慢速补拉。
            // 不返回它的话，客户端会按「空结果」走 400ms 的快重试，又把解压撞回去。
            ...(sessionYielded ? { loading: true } : {}),
            ...(wantDiag ? { diag: sessionDiag, floatGeom: lastFloatGeom, todayDiag, sessionTimings: [...sessionTimings], obsolete: staleObsoleteFiles() } : {}),
            ...(wantFix ? { fix: fixResult } : {}),
          });
        } catch (error) {
          // headersSent 之后不能再写头，只能放弃这一次响应
          if (!res.headersSent) {
            writeJson(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) });
          }
        }
      },
    });
    } catch (error) {
      // duplicate exact route / API 变更：余额接口这次不可用，但插件照常加载
      runQuietly("注册 /balance-api 路由", () => {
        throw error;
      });
      return;
    }
    if (typeof balanceRouteDisposer === "function") disposers.push(balanceRouteDisposer);
  });

  // 插件卸载/dispose 时清理本实例注册的路由，避免 DSH 热重载时旧实例残留
  // 的路由导致新实例 register /balance-api 抛 duplicate route、插件启动失败。
  const release = () => {
    for (const d of disposers) {
      try { d(); } catch { /* ignore */ }
    }
    // 退出/热重载时把今天最后一次算出的值落盘（用户要求：退出时保留缓存，下次直接读）。
    // 不重算、不刷新 at —— at 记录的是「算出来的时刻」，改成写盘时刻会让下次启动
    // 误判成「刚算过」而不去重算，快照就永远停在这里。
    // writeJsonAtomic 是先写 .tmp 再 rename，中途被打断也不会留下半个文件。
    const last = todayState.cache.value;
    if (last != null && typeof last === "object" && todayState.snapshotFile !== "") {
      runQuietly("保存今日消耗快照", () => writeTodaySnapshot(todayState.snapshotFile, last));
    }
    // 聚合缓存也落一次盘：下次启动点开老对话就不用再解压整份会话了。
    runQuietly("保存会话聚合缓存", () => flushAggCache(ctx));
    // 解绑记账桥：热重载后旧闭包里的 todayState 已经是废对象，留着会把缓存
    // 作废到一个没人读的地方（无害但会让人误以为生效了）。
    pluginSpendListener = null;
    calendarChangedListener = null;
  };
  if (typeof ctx.on === "function") ctx.on("dispose", release);
}
