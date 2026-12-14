window.__ModuleLoader__.load({
  id: "balance-dsh",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    let react = require("react");
    let jsx = require("react/jsx-runtime");
    // ══════════════════════════════════════════════════════════════════════════
    // 界面语言（i18n）。2026-12-02 用户：「添加英文语言 全插件」。
    //
    // ⚠️ 用「中文原文本身」当 key，不用 todayUsage 这种自造 key 名。三个理由：
    //   ① 漏翻的自动回落中文，界面永远不会显示 raw key；
    //   ② 改文案时词典跟着同一处改，不存在「改了界面忘了改词典」；
    //   ③ 213 条不需要起名字，替换处就是 t("原文")，一眼能看懂。
    // ⚠️ 变量拼接的句子一律**逐段包 t()**，别整句模板化 —— 英文语序和中文不同，
    //   逐段包之后每段都能单独调词序，也不会引入占位符解析。
    //   例：n + t(" 个会话") → "3 sessions"。
    // ⚠️ 语言来源 = 设置项 language："auto" 跟随系统，其余强制。
    // ⚠️ 语言不缓存成常量，每次 t() 现读设置 —— 这样不需要在 settingsCache 的
    // 五个赋值点各挂一个 setUiLang 调用（漏一个就会出现「改了设置界面不变」）。
    // settingsCache 声明在下面，调用时早已初始化；只有 t() 首次被调用的时机更晚才安全，
    // 而最小的一处调用在字典之后、渲染期，满足。
    let uiLang = "zh";
    let langSeen = null;
    function syncLang() {
      // ⚠️ 必须 try/catch，不能写 `typeof settingsCache === "object"` ——
      // settingsCache 是 let，在它声明位置之前访问会抛 TDZ，而 typeof 挡不住 TDZ，
      // 只挡未声明的变量。模块级还有几处在 settingsCache 之前就会调 t()，
      // 少了这个 catch 会整棵树崩掉（实测 runtime-smoke 从 51/0 掉到 31/20）。
      let raw = "auto";
      try {
        if (settingsCache && settingsCache.value) raw = settingsCache.value.language;
      } catch {
        raw = "auto";
      }
      if (raw !== langSeen) {
        langSeen = raw;
        uiLang = resolveLang(raw);
      }
      return uiLang;
    }
    const t = (s) => (syncLang() === "en" ? (EN_TEXT[s] ?? s) : s);
    const isEn = () => syncLang() === "en";
    // auto 时看系统语言。系统语言拿不到时按英文处理（英文用户占比更高，
    // 中文用户的 navigator.language 基本都是 zh-CN）。
    function resolveLang(settingValue) {
      if (settingValue === "zh" || settingValue === "en") return settingValue;
      let nav = "";
      try {
        nav = typeof navigator !== "undefined" && navigator && typeof navigator.language === "string"
          ? navigator.language
          : "";
      } catch {
        nav = "";
      }
      return /^zh/i.test(nav) ? "zh" : "en";
    }
    function setUiLang(settingValue) {
      uiLang = resolveLang(settingValue);
      return uiLang;
    }
    const EN_TEXT = {
      "\u00A0待公布": " pending",
      "已是最新版本": "Already up to date",
      "同步失败": "Sync failed",
      "解析成功但写配置失败：": "Parsed successfully but failed to write config: ",
      "准备中…": "Preparing…",
      "年处理完毕": "processed",
      "模型解析失败：": "Model parsing failed: ",
      "抓取官网失败：": "Failed to fetch the official site: ",
      "拿 llm 服务时出错：": "Error getting the llm service: ",
      "没有可用的模型": "No model available",
      "搜索请求出错：": "Search request failed: ",
      "模型（": "Model (",
      "）调用失败：": ") call failed: ",
      "正则（含倍率原文）": "Regex (multiplier text included)",
      "正则（倍率按默认 2）": "Regex (multiplier defaults to 2)",
      "下载 ": "Download ",
      " 失败：": " failed: ",
      "解包失败：": "Extraction failed: ",
      "pnpm 超过 4 分钟没有结束（已中止，profile 已恢复原状）": "pnpm did not finish within 4 minutes (aborted, profile restored)",
      "pnpm 退出码 ": "pnpm exit code ",
      "自带 pnpm 不可用": "bundled pnpm unavailable",
      "重启后可能退回旧号（": "may revert to the old version after restart (",
      "）。": ").",
      "  · 调试上限 ¥": "  · debug cap ¥",
      " Token，费用 ": " Token, cost ",
      " Token · 费用 ": " Token · cost ",
      " tok · 已计入输入": " tok · already in input",
      " / 计费 ": " / billed ",
      " …（已截断，共 ": " … (truncated, total ",
      " 待公布": " pending",
      " 输入 + ": " in + ",
      " 输出 token ≈ ¥": " out tokens ≈ ¥",
      "秒": "s",
      "元": "CNY",
      "个": "",
      " · 调试上限 ¥": " · debug cap ¥",
      "/ 计费 ": "/ billed ",
      "Token · 费用 ": "Token · cost ",
      "Token，费用 ": "Token, cost ",
      "tok · 已计入输入": " tok · already in input",
      " · 会话 ": " · session ",
      " · 消耗 ": " · usage ",
      " · 计费 ": " · billed ",
      "…（已截断，共 ": "… (truncated, total ",
      " 个 · 已计入上方合计": " items · already in the total above",
      " 个会话": " sessions",
      " 个文件没覆盖成功（": " files failed to overwrite (",
      " 个时段有消耗": " active hours",
      " 人 · ≈ ¥": " agents · ≈ ¥",
      " 天 · ": " days · ",
      " 字）": " chars)",
      " 张 · 约 ": " images · ≈ ",
      " 待公布）": " pending)",
      " 次调用": " calls",
      " 次调用）": " calls)",
      "输入 + ": "in + ",
      "输出 token ≈ ¥": "out tokens ≈ ¥",
      "0 天（已是最新）": "0 days (already latest)",
      "[balance] 本会话消耗等待超时": "[balance] timed out waiting for this session's usage",
      "[序列化失败]": "[serialization failed]",
      "loading=true   会话装载中，插件让路": "loading=true   session loading, plugin yielding",
      "¥0.0000 · 均在免费期内产生": "¥0.0000 · all generated in the free period",
      "¥0.0000 · 计费 ": "¥0.0000 · billed ",
      "—   无测量数据（浮窗未渲染或页面刚加载）": "—   no measurement (popover not rendered, or page just loaded)",
      "—   请求未带 session，不参与本次统计（本会话明细用 /balance-dsh-diag）": "—   request had no session, excluded from these stats (use /balance-dsh-diag for this session)",
      "—   请求未带 session，服务端未计算": "—   request had no session, server did not compute",
      "── 今日 ──": "── Today ──",
      "── 会话读取 ──": "── Session reads ──",
      "── 余额 ──": "── Balance ──",
      "── 原始响应（最多 6000 字）──": "── Raw response (max 6000 chars) ──",
      "── 本会话 ──": "── This session ──",
      "── 浮窗 ──": "── Popover ──",
      "── 设置 ──": "── Settings ──",
      "⚠️ 同步期间请不要离开这个弹窗 —— 离开这次同步就失效了": "⚠️ Don't leave this dialog during sync — leaving cancels it",
      "✓ 对齐": "✓ aligned",
      "✕ 同步失败：": "✕ Sync failed: ",
      "✗ 偏移": "✗ off",
      "。现有配置未改动。": ". Existing config unchanged.",
      "「N 次」是模型调用次数：节假日按年份逐年调模型，11 月前后要补今年 + 明年，点一次会记 2 次": "\"N calls\" counts model invocations: holidays call the model once per year; around November it fills both this year and next, so one click records 2 calls",
      "不可用": "Unavailable",
      "不调用模型，不花钱，官网改版可能读不出来": "No model call, no cost; may fail to read after the official site changes",
      " 个": " ",
      "今日消耗扫描上限": "Today's scan limit",
      "今日缓存已清": "Today cache cleared",
      "价格同步没成功": "Pricing sync failed",
      "会话消耗行": "Session usage pill",
      "低余额警示阈值": "Low balance warning threshold",
      "余额不足，单击前往充值": "Balance low, click to top up",
      "余额低于该值时金额转为琥珀色。": "Below this value the amount turns amber.",
      "余额刷新间隔": "Balance refresh interval",
      "余额行样式": "Balance row style",
      "余额重拉": "Balance refetch",
      "侧边栏": "Sidebar",
      "侧边栏余额行": "Sidebar balance row",
      " 元": " CNY",
      "免费期内 · 11-01 起按 ¥5 / 千次计费": "Free period · ¥5 / 1k calls from 11-01",
      "免费期内（11-01 起收费）": "Free period (billed from 11-01)",
      "关": "Off",
      "内置规则（未走模型，未消耗 token）": "Built-in rules (no model, no tokens)",
      "准备中": "Preparing",
      "剩 ": "left ",
      "单击查看余额与使用统计，双击打开 DeepSeek API 用量页，右键刷新": "Click for balance & usage stats, double-click to open the DeepSeek API usage page, right-click to refresh",
      "原文": "raw text",
      "同步接口还没加载": "Sync endpoint not loaded yet",
      "同步方式": "Sync mode",
      "否（可疑零值，已排入退避重试）": "No (suspicious zero, queued for backoff retry)",
      "启动时最多统计今天动过的多少个会话（多开对话、多跑子代理时调大，越大越全也可能越慢）。": "How many sessions touched today to scan at startup (raise it if you run many conversations or subagents; larger is more complete but may be slower).",
      "团队 ": "Team ",
      "圆钮 ": "FAB ",
      "圆钮大小；圆内字号按比例缩放。": "FAB size; the font inside scales proportionally.",
      "圆钮直径": "FAB diameter",
      "圆钮距左缘": "FAB distance from left edge",
      "失败": "Failed",
      "子代理": "Subagents",
      "子代理 tokens": "Subagent tokens",
      "子代理金额": "Subagent cost",
      "完成后需重启 DeepSeek Harness 生效。": "Requires restarting DeepSeek Harness to take effect.",
      "官方同步": "Official sync",
      "对话界面": "Conversation UI",
      "对话界面右下角的小浮窗：一行两列（「本会话消耗估算」+ 金额），点开是明细浮层。": "The small popover at the bottom right of the conversation UI: one row, two columns (\"this session's usage\" + amount); click to open the details overlay.",
      "尚未同步，正在用插件内置表。": "Not synced yet; using the plugin's built-in table.",
      "展开侧边栏时底部紧挨设置齿轮的那一行。": "The row at the bottom of the expanded sidebar, right next to the settings gear.",
      "已中止进行中的重算": "Aborted the in-progress recalculation",
      "已同步 ": "Synced ",
      "已就地更新到 ": "Updated in place to ",
      "已是最新版本。": "Already up to date.",
      "已更新到 ": "Updated to ",
      "开": "On",
      "当前走模型：会产生少量 token 消耗（单次折合不到 ¥0.01）。": "Currently using the model: costs a few tokens per run (under ¥0.01 each).",
      "待定（provisional 或重算中）": "Pending (provisional or recalculating)",
      "快照   —   不存在（可疑结果不落盘，或今日尚未计算）": "Snapshot   —   absent (suspicious results are not persisted, or today hasn't been computed)",
      "性能与缓存": "Performance & cache",
      "扫描会话数上限": "Session scan limit",
      "把「侧边栏显示本插件」重新打开。刷新页面后生效。": "Turn \"Show this plugin in the sidebar\" back on. Takes effect after a page refresh.",
      "按当前时段估算（服务端未返回分桶）": "Estimated by current period (server returned no breakdown)",
      "收起侧边栏时左下角的悬浮圆形余额。": "The floating circular balance at the bottom left when the sidebar is collapsed.",
      "数值越大越靠右；收起态卡片左下角等距，所以它同时也是距底边的距离。": "Larger values move it right; it is equidistant from the bottom, so it is also the distance from the bottom edge.",
      "新增 tokens": "new tokens",
      "新版：上方一行文字信息 + 扁刻度条；旧版：钱包图标 + 「余额」 + 金额的纯文字行。": "New: one line of text above + a flat gauge; Classic: wallet icon + \"Balance\" + amount as plain text.",
      "日均（按活跃天）": "Daily average (per active day)",
      "是": "Yes",
      "显示圆钮": "Show FAB",
      "更多账号信息": "More account info",
      "更新会覆盖本机插件文件（旧文件先备份到 ~/.dsh/balance-update-backup/），": "Updating overwrites the local plugin files (old files are backed up to ~/.dsh/balance-update-backup/),",
      "服务端缓存已清": "Server cache cleared",
      "未缓存输入": "cache-miss input",
      "本会话 Token 用量": "This session's token usage",
      "本会话消耗明细": "This session's usage details",
      "本地正则解析（免费模式，未消耗 token）": "Parsed locally with regex (free mode, no tokens)",
      "检查失败：": "Check failed: ",
      "检查更新": "Check for updates",
      "检测到新版本 ": "New version found: ",
      "正在下载并替换本机安装文件，请稍候…": "Downloading and replacing the local install files, please wait…",
      "正在取服务端分时段用量": "Fetching server-side per-period usage",
      "没有变化": "No change",
      "没走模型（取的是第三方 JSON，未消耗 token）": "No model call (reads third-party JSON, no tokens)",
      "法定节假日已同步": "Public holidays synced",
      "浮窗已重新定位": "Popover repositioned",
      "消耗行加载动效": "Usage pill loading style",
      "状态   partial=true   后台重算中，当前为增量结果": "Status   partial=true   recalculating in background, current is an incremental result",
      "状态   partial=true   尚无结果，当前 0 为占位值，重算完成后替换": "Status   partial=true   no result yet, current 0 is a placeholder, replaced when recalculation finishes",
      "界面已经是新版，但插件服务端要重启 DSH 才会加载新代码。重启后再点一次即可。": "The UI is already the new version, but the plugin server needs a DSH restart to load the new code. Click again after restarting.",
      " 秒": " s",
      "空闲 tokens": "off-peak tokens",
      "等对话用量时显示什么。": "What to show while waiting for conversation usage.",
      "统计结果缓存多久；0 = 每次重新扫描。": "How long to cache stats; 0 = rescan every time.",
      "统计缓存时长": "Stats cache duration",
      "统计面板最多回看多少个历史会话（越大越慢）。": "How many past sessions the stats panel looks back over (larger is slower).",
      "缓存写": "cache write",
      "缓存写入": "Cache write",
      "缓存命中": "cache hit",
      "缓存读": "cache read",
      "缓存读取": "Cache read",
      "网页搜索 / 抓取": "Web search / fetch",
      "网页搜索 / 网页抓取按次计费，¥0.005 / 次，不乘峰谷倍率": "Web search / fetch are billed per call at ¥0.005, with no peak/off-peak multiplier",
      "计费 tokens": "billed tokens",
      "设置还没加载完成，请稍后再试": "Settings haven't finished loading, please try again shortly",
      "诊断结论": "Conclusion",
      "诊断结论  PASS   6 项检查通过：余额 / 今日 / 本会话 / 浮窗 / 设置 / 升级残留": "Conclusion  PASS   6 checks passed: balance / today / this session / popover / settings / upgrade leftovers",
      "请执行 ": "Please run ",
      "轮询间隔；对话产生新消耗时也会顺带刷新。": "Polling interval; also refreshes when a conversation produces new usage.",
      "输入": "input",
      "输出": "output",
      "近 30 天": "Last 30 days",
      "近 7 天": "Last 7 days",
      "进行中": "In progress",
      "重新诊断": "Re-run diagnostics",
      "金额": "amount",
      "高峰 tokens": "peak tokens",
      "高峰（×2）": "Peak (×2)",
      "（可稍后重试）": " (retry later)",
      "（或 设置 → 插件 里的更新）后再重启。": " (or Settings → Plugins → Update) and then restart.",
      "）。重启后如仍异常，请先从插件市场重装。": "). If it's still wrong after restarting, reinstall from the plugin marketplace.",
      "，会话 ": ", session ",
      "，但有 ": ", but there are ",
      "，但本机是按 npm 版本装进 profile 的 —— 重启后可能退回旧号。": ", but this machine installed from the npm version into the profile — restarting may revert to the old one.",
      "，消耗 ": ", usage ",
      "，重启 DeepSeek Harness 后生效。": ", takes effect after restarting DeepSeek Harness.",
      "插件目录里还留着历史版本的文件：": "Old version files remain in the plugin directory: ",
  "、": ", ",
  "（重启插件后自动清理）": " (cleaned up automatically after the plugin restarts)",
  "无": "none",
  "   （重启插件后自动清理）": " (cleaned up automatically after the plugin restarts)",
  "   （未登录或取不到）": " (not signed in or unavailable)",
  "通用": "General",
  "界面语言": "Language",
  "跟随系统语言；也可以强制中文或英文。改完立即生效，不需要重启。":
    "Follows the system language; you can also force Chinese or English. Takes effect immediately, no restart needed.",
  "跟随系统": "Follow system",
  "简体中文": "简体中文",
  "英文": "English",
  "知道了": "Got it",
      "取消": "Cancel",
      "关闭": "Close",
      "未知": "Unknown",
      "未知原因": "Unknown reason",
      "未命名会话": "Untitled session",
      "（未命名会话）": "(untitled session)",
      "其他会话": "Other sessions",
      "正在同步": "Syncing",
      "正在同步…": "Syncing…",
      "同步失败：": "Sync failed: ",
      "已保存": "Saved",
      "保存中…": "Saving…",
      "修改中…": "Editing…",
      "读取中…": "Loading…",
      "已复制": "Copied",
      "复制": "Copy",
      "修复": "Fix",
      "修复中…": "Fixing…",
      "恢复默认": "Restore defaults",
  "确认恢复": "Confirm restore",
  "这项操作会把全部设置恢复成出厂值，包括轮询间隔、各项阈值、显示开关和界面语言，且无法撤销。":
    "This restores every setting to its factory value — poll interval, thresholds, display toggles, and UI language — and cannot be undone.",
  "确认": "Confirm",
  "展开本版新增": "Show what's new",
  "收起本版新增": "Hide what's new",
  "恢复默认会覆盖全部设置，确定吗？": "Restoring defaults overwrites every setting. Continue?",
      "全 0": "all zeros",
      "待公布": "pending",
      "（待公布）": "(pending)",
      "余额查询失败": "Balance request failed",
      "余额读取失败": "Failed to read balance",
      "余额读取失败：": "Failed to read balance: ",
      "余额不可用：": "Balance unavailable: ",
      "余额不可用：未登录或网络失败": "Balance unavailable: not signed in or network failure",
      "保存失败": "Save failed",
      "统计加载失败": "Failed to load statistics",
      "暂无可用的会话统计": "No session statistics available",
      "更新失败": "Update failed",
      "余额": "Balance",
      "余额：": "Balance: ",
      "今日": "Today",
      "充值": "Top up",
      "去充值": "Top up",
      "高峰": "Peak",
      "空闲": "Off-peak",
      "当前": "Now",
      "优惠时段": "Off-peak discount",
      "距高峰": "until peak",
      "距优惠时段": "until off-peak",
      "收起余额卡片": "Collapse balance card",
      "展开余额卡片": "Expand balance card",
      "余额卡片：点击金额看统计，点 × 收起，右键刷新": "Balance card: click the amount for stats, × to collapse, right-click to refresh",
      "点击展开余额卡片": "click to expand the balance card",
      "点击隐藏本会话消耗估算": "Click to hide this session's usage estimate",
      "剩": "left ",
      "计算中": "Calculating",
      "刷新中…": "Refreshing…",
      "余额与用量": "Balance & usage",
      "本会话消耗估算": "Session usage",
      "网页工具费用": "Web tool fees",
      "Token 用量": "Token usage",
      "本会话金额": "This session's cost",
      "智能体团队": "Agent team",
      "团队": "Team ",
      "图片": "Images",
      "模型": "Model",
      "未知（按 flash 价估算）": "Unknown (estimated at Flash price)",
      "未命名队友": "Unnamed teammate",
      "历史过长，稍候": "History too long, please wait",
      "未消耗 token": "No tokens used",
      "只算 token": "tokens only",
      "免费期内": "Free period",
      "¥5 / 千次": "¥5 / 1k calls",
      "¥0 · 服务端搜索 / 本地抓取，只算 token": "¥0 · server-side search / local fetch, tokens only",
      "今日消耗明细": "Today's usage details",
      "今日消耗时间线": "Today's usage timeline",
      "0:00 → 现在": "0:00 → now",
      "常显": "Always",
      "常显：鼠标离开后胶囊仍在「此刻」": "Always on: the tooltip stays at \"now\" after the pointer leaves",
      "不常显：鼠标离开就隐藏胶囊": "Not always on: the tooltip hides when the pointer leaves",
      "累计": "Total",
      "累计 ": "Total ",
      "暂未产生消耗": "No usage yet",
      "今天还没有消耗": "No usage today",
      " · 今天还没有消耗": " · no usage today",
      " · 个时段有消耗": " · active hours",
      "个时段有消耗": " active hours",
      "个会话": " sessions",
      " 个会话 · 合计 ": " sessions · total ",
      "网页工具": "Web tools",
      "插件同步": "Plugin sync",
      "次": " calls",
      "次调用": " calls",
      "正在加载今日数据…": "Loading today's data…",
      "这一版服务端还没返回按小时的用量，重启 DSH 后可用": "This server version doesn't return hourly usage yet; available after restarting DSH",
      "余额与使用统计": "Balance & usage stats",
      "余额快捷菜单 · 双击打开 DeepSeek API 用量页": "Balance shortcut · double-click to open the DeepSeek API usage page",
      "账户余额": "Account balance",
      "90 天估算费用": "90-day estimated cost",
      "90 天计费 Token": "90-day billed tokens",
      "活跃天数": "Active days",
      " 天": " days",
      "近 90 天使用热力图": "Last 90 days usage heatmap",
      "少": "Less",
      "多": "More",
      "Token 构成": "Token breakdown",
      "缓存命中率 ": "Cache hit rate ",
      "按模型": "By model",
      "时段拆分": "Period split",
      "高峰占 ": "Peak share ",
      "近期消耗": "Recent usage",
      "日均与峰值": "Daily average & peak",
      "峰值日": "Peak day",
      "峰值日 ": "Peak day ",
      "已扫描 ": "Scanned ",
      "（为保证性能仅取最近 ": " (only the most recent ",
      " 个）": " were taken for performance)",
      "；按北京时间和实际模型峰谷价格估算，结果缓存 5 分钟。": "; estimated by Beijing time and actual model peak/off-peak prices, cached for 5 minutes.",
      "正在汇总会话记录…": "Aggregating session records…",
      "已用 ": "Elapsed ",
      "计费 ": "billed ",
      " 次": " calls",
      "DeepSeek 账户余额与本机会话消耗统计的设置。改动即时保存；标了「需重启」的项在重启 DeepSeek Harness 后生效。": "Settings for DeepSeek account balance and local session usage stats. Changes save instantly; items marked \"restart required\" take effect after restarting DeepSeek Harness.",
      "余额刷新、界面显示与计费口径。改动即时保存；服务端相关项需重启 DeepSeek Harness。": "Balance refresh, UI display, and billing semantics. Changes save instantly; server-side items require restarting DeepSeek Harness.",
      "计费仅支持 DeepSeek Harness 内的 DeepSeek 官方模型与账号；其他大模型不计入金额。": "Billing only covers DeepSeek official models and accounts within DeepSeek Harness; other models are not counted.",
      "本版新增：": "New in this version: ",
      "去看看": "Take a look",
      "版本 ": "Version ",
      "新版 ": "New ",
      "更新": "Update",
      "检查中…": "Checking…",
      "更新中…": "Updating…",
      "正在查询 npm registry…": "Checking npm registry…",
      "（已清理 ": " (cleaned ",
      " 个旧文件）": " old files)",
      "（当前 ": " (current ",
      "），是否更新？": "), update?",
      "价格与时段": "Pricing & periods",
      "抓一次官网，把最新价与时段覆盖到本地配置。": "Fetch the official site once and overwrite local config with the latest prices and periods.",
      "同步中…": "Syncing…",
      "立即同步": "Sync now",
      "正在抓官网并解析…": "Fetching the official site and parsing…",
      "正在抓官网并解析，约 5 秒…": "Fetching the official site and parsing, about 5s…",
      "正在同步模型价格": "Syncing model pricing",
      "价格与时段已同步": "Pricing & periods synced",
      "高峰时段": "Peak hours",
      "（工作日北京时间）": " (weekdays, Beijing time)",
      "高峰倍率": "Peak multiplier",
      "（高峰价 = 空闲价 × 倍率）": " (peak = off-peak × multiplier)",
      "flash 输入": "Flash input",
      "flash 输出": "Flash output",
      "pro 输入": "Pro input",
      "pro 输出": "Pro output",
      "未命中 ¥": "miss ¥",
      " · 命中 ¥": " · hit ¥",
      " / 百万 tokens": " / M tokens",
      "解析方式": "Parse method",
      "模型解析": "Model parse",
      "未知模型": "unknown model",
      "模型没跑成": "Model did not run",
      "流结构": "Stream shape",
      "本次消耗": "Cost this run",
      "已写入本地配置，升级插件不会覆盖。这些是目录价，展示时按上面倍率区分高峰 / 空闲。": "Written to local config; plugin upgrades won't overwrite it. These are catalog prices; display applies the multiplier above for peak / off-peak.",
      "法定节假日": "Public holidays",
      "同步当年放假与调休日期，全天按空闲价计费。": "Sync this year's holidays and make-up workdays; holidays bill at off-peak all day.",
      "⚠️ 还没同步过，先用内置日历": "⚠️ Not synced yet, using the built-in calendar",
      "正在同步法定节假日": "Syncing public holidays",
      "正在搜索国务院公告并解析，约 10 秒…": "Searching State Council announcements and parsing, about 10s…",
      "节假日同步没成功": "Holiday sync failed",
      "法定节假日部分同步": "Public holidays partially synced",
      "同步失败，继续使用本地数据。": "Sync failed; continuing with local data.",
      "结果": "Result",
      "收到 chunk": "Chunks received",
      "候选模型": "Candidate models",
      "模型列表": "Model list",
      "失败年份": "Failed years",
      "同步年份": "Sync years",
      "新增天数": "Days added",
      "日历总量": "Calendar total",
      "（沿用本地数据）": " (using local data)",
      "数据来源": "Data source",
      "模型搜索国务院公告": "Model searched State Council announcements",
      "法定节假日全天按空闲价计费，调休上班的周末同样按空闲。已写入本地配置，升级插件不会覆盖。": "Public holidays bill at off-peak all day, and so do make-up workday weekends. Written to local config; plugin upgrades won't overwrite it.",
      "新版": "New",
      "旧版": "Classic",
      "样式1": "Style 1",
      "样式2": "Style 2",
      "侧边栏显示本插件": "Show this plugin in the sidebar",
      "在左侧导航栏底部（插件 / 自动化任务 那一组）加一个「余额与用量」入口，点开是本页。关掉之后要再打开，走侧边栏「插件」→ balance-dsh。改这一项需刷新页面。": "Adds a \"Balance & usage\" entry at the bottom of the left nav (the Plugins / Automations group); clicking it opens this page. To reopen after turning it off, use sidebar Plugins → balance-dsh. Changing this requires a page refresh.",
      "右键刷新浪潮": "Right-click refresh wave",
      "右键余额时，金额会被一道白光从左往右擦出来（和输入区「本会话消耗」同一个动效）。": "On right-click, the amount is wiped in by a white sweep from left to right (same animation as \"this session's usage\" in the composer).",
      "高峰 / 空闲标签": "Peak / off-peak label",
      "旧版余额行里「金额 • 时段」的时段部分；关掉后只留金额。": "The period part of \"amount • period\" in the classic balance row; turning it off leaves only the amount.",
      "余额行": "Balance row",
      "消耗行": "Usage pill",
      "圆钮": "FAB",
      "每 ": "Every ",
      "s 刷新余额 · ": "s to refresh balance · ",
      "界面全部隐藏": "everything hidden",
      "聚合缓存条数上限": "Aggregation cache limit",
      "最多记住多少个会话算过的结果。超过就从最旧的开始丢 —— 丢掉的不会丢数据，只是下次打开那个会话要重算一遍。会话多、把上面两个上限调大的人可以调高。": "How many computed session results to remember. Beyond this the oldest are dropped — no data is lost, just recomputed the next time that session is opened. Raise it if you have many sessions or raised the two limits above.",
      "条": "entries",
      "生成诊断报告": "Generate diagnostic report",
      "把余额、今日消耗的可信度、会话读取状态、浮窗定位原样列成一张表；数字不对劲时点一下，复制出来就能直接发给别人看。只读取，不改任何设置。会话里也可以直接发 /balance-dsh-diag，那条会带上本会话明细。": "Lists balance, today's usage confidence, session read status, and popover geometry as a table; when numbers look off, click once and paste the result to anyone. Read-only, changes no settings. You can also send /balance-dsh-diag in a conversation to include this session's details.",
      "数据诊断": "Diagnostics",
      "诊断请求失败：": "Diagnostic request failed: ",
      "修复请求失败：": "Fix request failed: ",
      "；还剩问题，见下方结论": "; some issues remain, see the conclusion below",
      "；已恢复": "; recovered",
      "今日会话列表为空（DSH 索引未就绪）；存在消耗时将于重算后更新": "Today's session list is empty (DSH index not ready); it will update after recalculation if there was usage",
      "今日重算中，当前 0 为占位值": "Recalculating today; the current 0 is a placeholder",
      "DSH 会话服务不可用（sessionsUsable=false），本会话消耗回退磁盘读取，耗时增加": "DSH session service unavailable (sessionsUsable=false); this session's usage falls back to reading from disk, which is slower",
      "本会话 usage 缺失（会话未载入内存或事件为空），金额显示为 ¥—": "This session's usage is missing (session not loaded or events empty); the amount shows as ¥—",
      "DSH 正在装载本会话，插件让路（正常状态，数秒后恢复）": "DSH is loading this session and the plugin is stepping aside (normal, recovers in seconds)",
      "设置项「今日扫描上限」= 0，今日金额将恒为 0": "Setting \"today scan limit\" = 0; today's amount will always be 0",
      "设置项「统计扫描上限」= 0，统计面板将恒为 0": "Setting \"stats scan limit\" = 0; the stats panel will always be 0",
      "设置项「高峰倍率」= 0，高峰时段金额将被计为 0": "Setting \"peak multiplier\" = 0; peak-hour amounts will be counted as 0",
      "已关闭侧边栏入口": "Sidebar entry disabled",
      "之后想再打开，去侧边栏「插件」→ balance-dsh，就能回到这个设置页，": "To reopen later, go to sidebar Plugins → balance-dsh to get back to this settings page.",
      "免费": "Free",
      "调用模型，读得准，会消耗 token": "Calls the model, reads accurately, consumes tokens",
      "这个环境用不了模型同步": "Model sync isn't available in this environment",
      "当前免费：不调用模型、不产生消耗；官网改版后可能读不出来。": "Currently free: no model calls, no cost; may fail to read after the official site changes.",
      "，还会白白浪费 token。": ", and will waste tokens for nothing.",
      "新版本！": "New version!",
    };
    // ⚠️ 顶层 require 一旦抛错，整个 factory 崩掉 —— 5 个 slot 全部不注册、界面静默消失，
    // 而且没有任何日志可查。这是「DSH 兼容铁律 1」的延伸：react-dom 与官方 primitives
    // 都不是绘制这些 UI 的必需品（primitives 只提供 Tooltip / Modal / 三个图标 /
    // 两个定位 hook，全部有降级路径），所以一律包住，缺了只降级对应子功能。
    // 报告里唯一真正会崩的是后面那些 `typeof primitives.X` —— primitives 为 undefined 时
    // 读属性就 TypeError。所以失败时退成空对象，让所有探测退化为「没有这个能力」。
    let reactDom;
    try {
      reactDom = require("react-dom");
    } catch {
      reactDom = null;
    }
    let primitives;
    try {
      // `|| {}` 不能省：模块存在但导出为空（或 require 返回 undefined）时同样要能探测。
      primitives = require("@deepseek-ai/dsh-client-ui-primitives") || {};
    } catch {
      primitives = {};
    }
    // createPortal 缺失时直接返回节点本身：它只用来把圆钮/浮层挂到 document.body
    // （因为收起侧栏会把挂载点整个 display:none），没了顶多定位不对，不该让整块 UI 崩。
    const createPortal =
      reactDom && typeof reactDom.createPortal === "function" ? reactDom.createPortal.bind(reactDom) : (node) => node;
    // Tooltip 缺失时退成透传容器：两个调用点都是「包一层提示」，内容本身必须照常渲染。
    const TooltipPassthrough = (props) => (props && props.children != null ? props.children : null);
    const Tooltip = typeof primitives.Tooltip === "function" ? primitives.Tooltip : TooltipPassthrough;
    // ─── 可选 hook 的恒定点 ────────────────────────────────────────────────
    // 把「provider 可能没提供这个 hook」的探测提到**模块级**，这样组件里就能**无条件调用**。
    // 原来写成 `typeof primitives.useAnchoredPosition === "function" ? primitives.useAnchoredPosition(...) : null`
    // 是条件调用 hook —— 判定结果确实恒定（primitives 是模块级常量），运行期不会出错，
    // 但它违反 hooks 规则：一旦将来改成动态加载 / 异步注入，调用次数变化就是
    // `Rendered more hooks than during the previous render`，整块 UI 白掉。
    // 用 no-op 占位后 hook 数量恒定，缺失时的返回值与原来的 `null` / `undefined` 完全一致，
    // 所以**行为与视觉零变化**，只是把合规风险消掉了。
    //
    // ⚠️ 2026-11-19（DSH 0.2.2-rc.5）：`primitives.useAnchoredPosition` **已被移除**
    // —— 官方升级指南 `v0.2.2-alpha.2/css-anchored-menus`：
    //   「`@deepseek-ai/dsh-client-ui-primitives` 移除 `useAnchoredPosition` 值导出和
    //    `AnchoredPositionOptions` 类型导出。`Menu` 将 `getAnchorRect` 替换为 `anchorRef`…」
    // 它原来负责给「本会话消耗明细」浮层算 top/left。缺了之后原来退回 `() => null`，
    // 而 `.balance-usage-panel` 的 CSS 只有 `position:fixed`、**没有 top/left** ——
    // portal 到 body 后它落在文档流原位（页面底部附近），用户点开明细看到浮层乱跑。
    // 所以这里补一个等价的自实现（不依赖 CSS Anchor Positioning 的浏览器支持度）：
    // 量锚点矩形 → 优先放上面、放不下翻到下面 → 水平居中并夹进视口 → 跟随 resize / 滚动 /
    // 两侧尺寸变化重算。⚠️ 不用 requestAnimationFrame（DSH 渲染进程里窗口不可见时它会被挂起）。
    function useAnchoredPositionFallback(options) {
      const open = options?.open === true;
      const anchorRef = options?.anchorRef;
      const panelRef = options?.panelRef;
      const side = options?.side === "bottom" ? "bottom" : "top";
      const gap = Number(options?.gap ?? 6) || 0;
      const margin = Number(options?.margin ?? 8) || 0;
      const [style, setStyle] = react.useState(null);
      react.useEffect(() => {
        if (!open) {
          setStyle(null);
          return;
        }
        let timer = null;
        let disposed = false;
        const compute = () => {
          if (disposed) return;
          const anchor = anchorRef?.current;
          const panel = panelRef?.current;
          if (anchor == null || typeof anchor.getBoundingClientRect !== "function") return;
          const ar = anchor.getBoundingClientRect();
          if (ar.width === 0 && ar.height === 0) return;
          const pw = panel != null ? panel.offsetWidth : 0;
          const ph = panel != null ? panel.offsetHeight : 0;
          const vw = window.innerWidth || 0;
          const vh = window.innerHeight || 0;
          let left = Math.round(ar.left + ar.width / 2 - pw / 2);
          if (vw > 0) left = Math.max(margin, Math.min(left, vw - pw - margin));
          let top = side === "top" ? Math.round(ar.top - ph - gap) : Math.round(ar.bottom + gap);
          if (top < margin) top = Math.round(ar.bottom + gap);
          if (vh > 0 && top + ph > vh - margin) top = Math.max(margin, vh - ph - margin);
          // 同值不换对象：避免每次 resize 都触发一次无意义的重渲染
          setStyle((prev) =>
            prev !== null && prev.left === left && prev.top === top
              ? prev
              : { position: "fixed", left, top, right: "auto", bottom: "auto" },
          );
        };
        const schedule = () => {
          if (disposed || timer !== null) return;
          timer = setTimeout(() => {
            timer = null;
            compute();
          }, 16);
        };
        // 首帧同步算一次：panel 已经在 DOM 里（detailsOpen 变 true 之后才渲染）
        compute();
        window.addEventListener("resize", schedule);
        window.addEventListener("scroll", schedule, true);
        const ro = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
        if (ro !== null) {
          if (anchorRef?.current != null) ro.observe(anchorRef.current);
          if (panelRef?.current != null) ro.observe(panelRef.current);
        }
        return () => {
          disposed = true;
          if (timer !== null) clearTimeout(timer);
          window.removeEventListener("resize", schedule);
          window.removeEventListener("scroll", schedule, true);
          if (ro !== null) ro.disconnect();
        };
      }, [open, side, gap, margin, anchorRef, panelRef]);
      return style;
    }
    const useAnchoredPositionHook =
      typeof primitives.useAnchoredPosition === "function"
        ? primitives.useAnchoredPosition.bind(primitives)
        : useAnchoredPositionFallback;
    const useDismissOnOutsidePointerHook =
      typeof primitives.useDismissOnOutsidePointer === "function"
        ? primitives.useDismissOnOutsidePointer.bind(primitives)
        : () => {};
    const useProjectionFallback = () => undefined;
    // 稳定的空数组常量：凡是「兜底空数组又当 useMemo / effect 依赖」的地方都用它，
    // 否则每次渲染都是新引用，依赖判定永远为真，memo 等于没有（2026-10-31 全量审查）。
    const EMPTY_ARRAY = Object.freeze([]);
    // 白雾光团的下标。原来每处都现写一个数组字面量 [0,1,2,3,4]，每次渲染都是新引用，
    // 而且拿 index 当 React key（2026-10-31 全量审查）。抽成常量 + 显式 key。
    const ORB_INDICES = Object.freeze([0, 1, 2, 3, 4]);
    // 有智能体团队时的补拉间隔：队友在跑、Lead 自己的 token 不变，只能靠定时补。
    // 15 秒是折中 —— 服务端有指纹缓存，没变就是纯读；变了才付一次解压（大会话约 700ms）。
    const TEAM_REFRESH_MS = 15000;
    // 团队补拉的退避上限：连续没变化就 15→30→45→60 秒，一有变化立刻回 15 秒。
    const TEAM_REFRESH_MAX_FACTOR = 4;
    // 补拉请求的超时：到时 abort 掉，让递归链一定能排下一拍（否则挂死的请求会把链断掉）。
    const TEAM_FETCH_TIMEOUT_MS = 10000;
    // 智能体团队（Agent Teams）成员的 phase → 中文。
    // 取值来自 @deepseek-ai/dsh-experimental-agent-team 的 member 快照（provisioning/active/failed）；
    // 认不出来就只显示名字，不猜。DSH 改词表时这里顶多退化成不显示状态，不影响金额。
    const TEAM_PHASE_LABEL = Object.freeze({
      provisioning: t("准备中"),
      active: t("进行中"),
      failed: t("失败"),
    });
    // 查表必须走 own property：`Object.freeze` 不剪原型链，phase 若是 "constructor" / "toString"
    // 这类名字，直查会命中 Object.prototype 上的函数并渲染成 "· function ..."（审计 P2）。
    // 认不出就返回空串，调用方只显示名字。
    function teamPhaseLabel(phase) {
      return typeof phase === "string" && Object.prototype.hasOwnProperty.call(TEAM_PHASE_LABEL, phase)
        ? TEAM_PHASE_LABEL[phase]
        : "";
    }

    // 余额滚轮要"这一帧就挂上滚动结构"，不能等 useEffect（它在 paint 之后跑），
    // 否则余额一变会先渲染出一帧纯文本新值、下一帧才换成滚动格 —— 看起来就是
    // "数字比动画先出来"（2026-10-30 用户反馈）。优先用 useLayoutEffect（paint 前同步），
    // 老 React 没有就退回 useEffect（纯静态 stub 环境也不至于炸）。
    const usePrePaintEffect =
      react && typeof react.useLayoutEffect === "function" ? react.useLayoutEffect : (react && react.useEffect);

    // ─── 样式 ────────────────────────────────────────────────────────────────
    const css = `
/* 兜底定义主题过渡变量：上游 deepsuite theme/global.css 未加载时，
   恢复侧边栏/面板的滑动动画（AppFrame 宽度过渡依赖 --ds-transition-duration-slow） */
:root{--ds-transition-duration-slow:.3s;--ds-transition-duration:.2s;--ds-transition-duration-fast:.1s;--ds-ease-in-out:cubic-bezier(.4,0,.2,1)}
/* ── 基础元素（自定义类，稳定；纯文字样式，不用胶囊） ── */
/* 完全复刻设置按钮（.VOzbGW_trigger）：width calc(100%+4px)、height 42px、margin 4px -2px、
   padding 0 10px 0 8px、gap 8px、font 14px/22px、color label-primary；
   左缘与设置按钮严格对齐，高度/颜色一致（金额 600 加粗）。
   布局：[meta + 刻度条（竖排，居中）] [金额（最右）] */
.balance-footer{position:relative;isolation:isolate;box-sizing:border-box;display:flex;align-items:center;justify-content:flex-start;gap:6px;flex:1 1 auto;min-width:0;margin:0;height:42px;margin-top:0;margin-bottom:0;margin-right:0;padding:0 0 0 8px;color:var(--dsw-alias-label-primary,#e6e6e8);font-size:14px;line-height:22px;text-decoration:none;cursor:pointer;white-space:nowrap;overflow:visible;-webkit-user-select:none;user-select:none}
/* ⚠️ 这里没有 width:100%（2026-11-24，issue #3），用 flex:1 1 auto：吃满可用宽度，但 basis 是
   内容宽，不会像 flex:1 1 100% 那样在 flex-wrap 容器里独占一行（那会把「移动访问」挤到第二行，
   两行各自居中之后看着就是「胶囊偏上」）。
   ⚠️ grow 必须保留：classic 的胶囊靠 .balance-footer__value 的 margin-left:auto 推到右缘，
   行本身不占满整宽时 auto 外边距没有空间可推，胶囊就紧贴在「余额」二字后面（用户 2026-11-24：
   「太靠左了」）。 */
/* 带 meta 行时整块变高：42px 装不下「一行 11px 文字 + 13px 轨道」，改成自适应。 */
.balance-footer--stacked{height:auto;min-height:42px;padding-top:5px;padding-bottom:5px}
/* 整行都是热区（单击统计面板 / 双击用量页 / 右键刷新；交互挂在 .balance-stats-anchor、捕获阶段）。
   不给整行画 hover / active 底色——那圈圆角高亮框在侧边栏里太显眼，
   且余白区也被涂上颜色很怪（2026-10-30 反馈「我不要高亮显示」）。
   可点指示只靠右端胶囊自己的 hover 缩放。 */
/* ── 精简态（同排还有别的入口时自动收缩，2026-11-24）────────────────────────
   侧栏底部那一排由宿主 footerActions 提供，是 display:flex / 不换行 —— 我们改不动它
   （改了就是改宿主容器）。所以放不下时只能**自己变窄**：
   收起图标、「余额」二字、时段标签，只留金额胶囊。
   实测 ¥ 4.63 约 60px，加另一个插件入口（移动访问 ~90px）在 256px 里绰绰有余。
   判定见 useFooterCompact()：同排可见入口 > 1 就收缩，恢复成 1 个就展开。 */
/* ⚠️ 选择器不能带直接子级符号：sep / period-inline 是 value 胶囊的**子节点**，不是行的直接子级。
   只写直接子级会一个都收不起来，金额胶囊仍然那么宽、照样挤。 */
.balance-footer--compact{flex:0 1 auto;gap:0;padding:0 2px}
.balance-footer--compact .balance-footer__icon,
.balance-footer--compact .balance-footer__label,
.balance-footer--compact .balance-footer__sep,
.balance-footer--compact .balance-footer__period-inline,
.balance-footer--compact .balance-footer__spacer{display:none}

.balance-footer__spacer{flex:1 1 0;min-width:0}
/* 右键刷新的「抹除」效果：白条从左划到右，白条**左边**的数字已经"显影"（新值），
   右边仍被一层暗罩压着（旧值）。所以视觉上就是「只有被白条经过的地方才更新」。
   ::before = 前沿白条（3px 实心 + 双层光晕）
   ::after  = 暗罩（全遮 → clip-path 左边界推进到 100% → 从左往右退去）
   两者同一条时间曲线，边界始终对齐。用 key 重挂来重播。 */
/* 自动刷新的数字滚轮：逐位滚动。
   整串按字符切成格子，只有值真正变了的格子才画三层（影子撑尺寸 / 旧字上滑出 / 新字下滑入），
   没变的字符就是普通文本 —— 所以花掉 0.01 只有末位在翻，小数点和高位数字纹丝不动。
   外层 overflow:hidden 把滑动部分裁在字高内，读起来像机械计数器过位。 */
.balance-footer__roll{display:inline-flex;align-items:baseline;white-space:pre;flex:none}
.balance-footer__dcell{display:inline-block;vertical-align:bottom;white-space:pre}
/* ⚠️ 裁切必须用 overflow:hidden，**不要用 clip-path:inset(0)**（2026-10-31 反转了早先的决定）。
   clip-path 无论值多"无操作"都会把元素推进离屏合成，小字号文字在 GPU 纹理里渲染就发虚
   ——「今日消耗的滚动糊了」而会话消耗不糊，差别只在这一条上（两者 left/width 实测完全相同，
   亚像素定位不是原因）。overflow:hidden 走布局层裁剪，不层化、不发虚。
   早期担心它建立 BFC、挡住子元素外发光，实测数字没有外发光，不成立。 */
.balance-footer__dcell--roll{position:relative;overflow:hidden}
/* 位数变化时（9.812 → 9.8123、9.99 → 10.01、11.04 → 8.04），新值是空位的那几格
   **滚动期间保持原宽度**，滚完（--roll-done）再收成 0 宽。
   ⚠️ 2026-11-02 改：原来是「滚动期间就用 max-width 动画收窄」，邻格被横向挤着走，
   两串数字会叠住，于是当时的解法是**位数一变干脆不滚** —— 用户立刻发现
   「调整显示位数的时候数字滚动动画会丢失」。现在拆成两段：滚的时候宽度不动（这条），
   滚完再收（--roll-done 那条带 160ms 过渡）。宽度变化只发生在没有任何滚动的那一帧之后，
   既不会横向互挤，也不会丢动画。
   影子格保持 from 字符：这一格在滚动期间要维持原来的宽度。 */
/* ⚠️ 这条**不能带 animation:none**（2026-11-24 用户：「余额胶囊内如果出现小数的消失或显现时
   动画不要消失」）。--gone 的语义是"这一格新值是空位"——余额 ≥1000 取整后小数位没了、
   或者 999 → 1000 小数点滚走，都属于这种。它该做的事是：滚动期间保持旧字符的宽度、
   照常走 balance-roll-out 把旧字符滚上去，滚完之后由 --roll-done 那条再把宽度收到 0。
   原来这里写了 animation:none，等于把该格的滚动整个跳过 —— 同一个胶囊里其他格子还在滚，
   它却"啪"一下没了，看着就是动画断了一半。
   max-width:2ch 的职责只是**滚完之前不把邻格挤走**（宽度变化必须推迟到滚完之后，
   否则邻格被横向推着走、新旧两串数字会叠住，这是 2026-10-31 的老坑）。
   注意：下面 .balance-footer__timeline-meta-item--today 那条带 --today 前缀的 max-width:0
   是「今日」金额专用的（为了让「今日」二字不要在 600ms 后二次滑动），跟余额胶囊无关，别混。 */
.balance-footer__dcell--gone{max-width:2ch}
/* ─── 滚动播完后的「定格态」（2026-10-31 方案 3 补充）─────────────────────────
   为什么需要它：滚动动画不是 JS 触发的，而是 .balance-footer__dout / __din 上
   常驻的 animation 声明。只要这两个节点还在、类名还在、animation 声明还在，
   那么元素一旦经历 display:none → 有盒子，浏览器会**取消并重新创建**这个动画
   —— 从 0 秒重播。这就是「展开侧边栏数字重播」的物理机制，改多少 JS 状态都没用，
   因为状态只决定类名，类名在、声明就在。
   所以滚动播完之后给格子加 --roll-done：**摘掉 animation 声明、只留终态几何**。
   这样节点仍常驻（不会像清回 null 那样结构切换、跳一下），但已经没有任何
   动画可以被重播了。
   几何必须与动画终点严丝合缝：dout 直接隐藏，din 去掉 animation 后回到自身样式
   （没有 transform = top:0），正好就是关键帧 100% 的位置。 */
.balance-footer__dcell--roll-done .balance-footer__dout{animation:none;display:none}
.balance-footer__dcell--roll-done .balance-footer__din{animation:none;transform:none}

/* 滚完之后才收宽度（滚动期间由上面的 --gone 保持原宽度）。
   160ms 过渡：此时全串都已经静止，收窄只会让右边的格子整体平移，不存在两串数字互挤。 */
.balance-footer__dcell--roll-done.balance-footer__dcell--gone{animation:none;max-width:0;transition:max-width .16s linear}
/* ⚠️ 今日胶囊里「变空的格子」必须**立刻**收宽，不许留上面那条 160ms 尾巴
   （2026-11-02 第十一轮第三版：用户报「有动画bug 导致今日二字会滑动 我不知道怎么触发的」）。
   根因就在这条过渡上：它动的是**布局宽度**，而今日这一行是 justify-content:center ——
   宽度一收，整块重新居中，「今日」二字被推着走。更要命的是它发生在数字滚完约 600ms 之后，
   跟「值变了」不在同一拍，而且只有字符数变化（9.99→11.04、11.8042→11.80）时才出现，
   所以从界面上看就是「不知道什么时候就自己滑一下」。
   这里让宽度在「值变化的那一帧」就到位：JS 那边量位置时拿到的已经是终局宽度，
   于是「今日」只滑它该滑的那一次，之后绝不再动。
   代价：消失的那一格没有滑出动画，直接就没了 —— 反正它本来也是被收窄掉的，看不出来。 */
.balance-footer__timeline-meta-item--today .balance-footer__dcell--gone{max-width:0}
.balance-footer__dghost{display:block;visibility:hidden;white-space:pre}
/* ⚠️ 不要给 dout/din 加 will-change:transform,opacity。
   它们是**常驻**节点（滚动结束后不再卸掉，见「滚动结束后保持滚动态」），
   而 will-change 会让每一格独立成一个合成层；小字号文字走 GPU 纹理后
   在非整数位置渲染，整体发虚（用户 2026-10-31：「数字变糊了」）。
   transform 动画本身浏览器会自动提升层，撤掉 will-change 不影响这 420ms 的流畅度。 */
.balance-footer__dout,.balance-footer__din{position:absolute;left:0;top:0;white-space:pre}
/* ⚠️ 缓动必须是 linear，**不要用 cubic-bezier(.33,.66,.24,1) 这类强 ease-out**。
   ease-out 尾部速度趋近 0，最后 100ms 只走百分之一的距离，translateY 会长时间停在
   0.6px / 0.3px / 0.1px 这些亚像素值上，文字不在整像素就只能插值抗锯齿 ——
   观感就是「快到位时数字糊了」（用户 2026-10-31 直接猜中）。linear 下速度恒定，
   最后一帧跨 2.4%，一两帧就越过亚像素区间。机械计数器本来就该匀速，语义也更对。

   ⚠️ 但**光靠 linear 会显得生硬**（2026-10-31：「所有的数字滚动太生硬了」）：
   所有位同时起步、同时落位，整串像一块板在平移。所以加**错位起步**（stagger）——
   从右往左依次延后，个位先动、进位往左传递，读起来是机械计数器逐位落位，
   而不是整块平移。每位仍是 linear、落点分毫不差，所以不会退回发虚的老问题。
   stagger 的毫秒数由 renderRollCells 按「从右数第几位」写进 animation-delay。 */
/* ⚠️ fill-mode 必须是 both（不是 forwards）：
   错位起步意味着前面若干位会先等一会儿，等的时候要靠 backwards 保持在 0% 帧
   （dout 停在 translateY(0)、din 停在 translateY(100%) 即下方不可见）。
   只写 forwards 的话，延迟期间应用的是**元素自身样式**（没有 transform），
   din 会直接叠在 dout 上，数字糊成一团。 */
.balance-footer__dout{animation:balance-roll-out .42s linear both}
.balance-footer__din{animation:balance-roll-in .42s linear both}
/* 会话消耗行的纠正滚动走快档（2026-11-02：「最多因为计算纠正之后数值跳动了一下 也很快啊」）。
   口径：数字先按本地投影立刻显示，服务端的逐时段分桶到了才滚一下纠正 —— 那一下是"订正"，
   不是"出场秀"，所以只给 .24s，错位也从 38ms×4 收到 24ms×3（总 312ms，比原来短一半）。
   余额胶囊与今日金额不走快档：它们的刷新有语义（手动白光 / 轮询滚动），慢一点才对得上。 */
.balance-footer__roll--quick .balance-footer__dout,
.balance-footer__roll--quick .balance-footer__din{animation-duration:.24s}
/* ⚠️ 全程 opacity:1，只靠位移互补 —— 不要再用「先淡出再淡入」那套。
   旧写法是 out 到 60% 淡成 0、in 前 40% 保持 0，中间有约 160ms 两格都看不见，
   逐帧看就是「数字缺失/位置异常一下」。会话消耗因为变化频率低不显眼，
   今日每几秒补拉一次，就会反复闪（用户 2026-10-31：「还是会有这样一帧」）。
   现在两格同时在动、位置严格互补（out 向上退、in 从下方进），overflow:hidden 裁掉边外部分，
   观感是机械计数器过位，任何一帧都有完整可读的数字。 */
/* ⚠️ 用**多段关键帧**做「先快后慢」，不要用 ease-out timing-function。
   （2026-10-31：「滚动速度太统一了 可以就是先快再慢」）
   直接的 cubic-bezier ease-out 是禁区：末端斜率趋 0，最后 100ms 只走 1% 的距离，
   translateY 会长时间停在 0.6 / 0.3 / 0.1px 这些亚像素值上，文字只能插值抗锯齿 → 发虚
   （这一条是用户自己猜中的，别再试）。所以 timing-function 保持 linear，
   把减速做进**关键帧的位移分布**里：linear 对每个关键帧区间各自生效，
   于是每段速度 = 该段位移 / 该段时间，改位移就改了速度。

   实测三段速度比（总长 420ms、每格 20px）：
     0–40%   走 55%   1.37 倍速   ← 起步冲出去
     40–75%  走 35%   1.00 倍速   ← 匀速过渡
     75–100% 走 10%   0.40 倍速   ← 收尾放缓
   尾部 0.4 倍速下每 100ms 仍走 3.2px，亚像素区只占最后约 30ms —— 读起来是「落位」，
   不是「糊住」。ease-out 在那一段只走 0.2px，慢 16 倍，那才是发虚的来源。

   ⚠️ out 和 in 必须用**同一套归一化进度**，否则中间会露缝或重叠：
   任一时刻 out 在 -a、in 在 100-a，两者间距恒为一整格。对应关系是
   out 的 -55% ↔ in 的 45%、out 的 -90% ↔ in 的 10%（差值都是 100%）。改一边必须改另一边。 */
@keyframes balance-roll-out{
  0%{transform:translateY(0)}
  40%{transform:translateY(-55%)}
  75%{transform:translateY(-90%)}
  100%{transform:translateY(-100%)}
}
@keyframes balance-roll-in{
  0%{transform:translateY(100%)}
  40%{transform:translateY(45%)}
  75%{transform:translateY(10%)}
  100%{transform:translateY(0)}
}
/* 逐位滚动不受 prefers-reduced-motion 影响：它是"这轮花掉多少"的即时反馈，是插件特色 */
/* ── 今日金额的「首次出场」──
   冷启动 / 打开 DSH 时：加载动效结束 → 真实金额升上来。
   刻意不复用上面的 dout/din 滚格子：balance-roll-in 的前 40% 是 opacity:0
   （给"旧值滚出、新值滚入"留重叠时间），从空白往上升时那段就是纯空白，
   逐帧截图 0/70/140ms 全空、210ms 已经到位 —— 看起来就是硬切（2026-10-31 反馈）。
   这里数字全程可见，只用位移 + 淡入把它托上来，420ms 走完，缓动末端重量感。
   只作用于金额这一层，「今日」二字恒定不动；¥ 在外层，也不参与。 */
/* ⚠️ 必须是 inline-flex，不能是 inline-block（用户 2026-10-31：「今日消耗的滚动糊了」）。
   内部结构是 dghost(block 撑宽) + dout/din(absolute)，inline-block 容器在这种混排下
   会把行盒算到半像素位置，小字号文字于是发虚；会话消耗用的 .balance-footer__roll 一直是
   inline-flex 所以从不糊。两边保持同一套排版模型。 */
.balance-footer__today-num{display:inline-flex;align-items:baseline;white-space:pre;font-variant-numeric:tabular-nums}
/* 首次显形：**从左到右扫过**（用户 2026-10-31：「我要的从左到右的扫过了 没扫过的地方不要显示数字」）。
   早先是一段 translateY(6px) 上浮 + 淡入，看着像"滚上来"。

   结构和会话消耗的到位动画**完全同一套**（用户 2026-10-31：「你参考一下会话消耗的动画
   不就是出现方式不一样吗」），只有遮罩方向和缓动不同：
     容器 overflow:hidden  →  mist（遮罩挖洞，底下是加载动画）  →  body（数字，clip 揭幕）
   mist 和 body 是**同一个容器的兄弟节点**，宽度天然相等，所以挖洞的边界和揭幕的边界
   永远严丝合缝 —— 被扫过的地方只剩数字，没扫到的地方只剩加载动画，任何一帧都不叠。

   ⚠️ 早先试过"两个独立元素各自 clip-path"（overlay 反向裁 + 数字正向裁）：两者盒子宽度
   不同（¥ 曾在裁剪区外），百分比算出来的边界差半条 ¥ 的宽度，交界处同时出现胶囊和数字，
   白底把浅灰字冲淡 —— 看着就是"数字显示在动画里"，而不是"扫过去"。

   ⚠️ 缓动不能用会话消耗那档 cubic-bezier(.2,.86,.24,1)：那是"开窗"，前段极猛，
   今日金额要的是**看得出边界在往右推**，所以取接近匀速的 ease-in-out、时长也放长。 */
.balance-footer__today-reveal{position:relative;display:inline-flex;align-items:baseline;overflow:hidden;white-space:pre}
/* 等待态（还没有数值）：容器里只有 mist，没有任何要裁的东西。
   这条规则是**兜底** —— 万一将来给 reveal 自己挂了裁切/过渡，等待态也会被一起裁掉，
   加载动画一帧都看不见。现在它等价于"显式声明等待态不参与揭幕"。 */
.balance-footer__today-value--waiting .balance-footer__today-reveal{animation:none;clip-path:none}
/* 挖洞方向：linear 从左往右。0% 全被遮罩盖住（只剩加载动画），100% 左侧全露（只剩数字）。
   --today-hole 必须用 @property 注册成 percentage 才能被 keyframes 插值，
   否则变量是离散的，遮罩会一步跳到底（与会话消耗的 --balance-hole 同理）。 */
@property --today-hole{syntax:"<percentage>";inherits:false;initial-value:0%}
/* 余额行启动入场：从下往上擦出（用户 2026-10-31 原话：「添加一个从下到上的动画
   跟浪潮一样 滑动上去 没滑到的地方不显示 一样的擦除机制」）。
   —— DSH 启动时余额第一次出现，就用这条遮罩从底部往上揭开，没扫到的区域不显示。
   ⚠️ 只能播一次。折叠/展开侧栏会让 BalanceFooter 重新挂载，
   而挂在元素上的 CSS 动画只要节点重建就从 0 秒起播 —— 所以「是否播过」记在
   <html data-balance-footer-entered="1"> 上（跨挂载有效），重挂时读到就不挂这个类。 */
@property --balance-enter-y{syntax:"<percentage>";inherits:false;initial-value:0%}
.balance-footer--enter-up{
  clip-path:inset(calc(100% - var(--balance-enter-y)) 0 0 0);
  animation:balance-enter-up .34s cubic-bezier(.33,0,.67,1) both}
@keyframes balance-enter-up{from{--balance-enter-y:0%}to{--balance-enter-y:100%}}
/* ⚠️ z-index:1 是必须的，不是保险。
   mist 和 body 都是**定位元素**（absolute / relative），同层级下按 DOM 顺序绘制 ——
   mist 写在前面就会被 body 盖在下面，雾盖不住数字，"扫过"完全看不出来。
   会话消耗那边能工作是因为它要的恰好相反：雾在数字**背后**（数字压在最上，
   挖洞只是把数字区域的雾去掉提亮），所以那边不需要 z-index。今日要的是
   "雾盖住还没扫到的部分"，必须把 mist 抬到 body 上面。 */
.balance-footer__today-reveal__mist{
  position:absolute;inset:0;z-index:1;display:block;pointer-events:none;
  -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,0) 0,rgba(0,0,0,0) var(--today-hole),#000 var(--today-hole),#000 100%);
  mask-image:linear-gradient(90deg,rgba(0,0,0,0) 0,rgba(0,0,0,0) var(--today-hole),#000 var(--today-hole),#000 100%);
}
/* ⚠️ 挖洞动画**必须挂在修饰类上**（2026-10-31 第十六轮：「是bug吗在展开侧边栏的时候
   这个动画也会触发」）。原来 animation:balance-today-hole … 是直接写在 __mist 上的，于是只要
   节点重建（折叠/展开侧栏让 BalanceFooter 重挂、DOM 重造），CSS 就从 0 秒重播一次 ——
   表现为「已经出好的 ¥35.0 又被雾盖住、又扫一遍」。今日那边 body 早就用 --enter 闸门治过，
   漏的就是 mist 这一层。
   现在按状态拆成两个修饰类，节点怎么重挂都不会凭空起播：
     · --wipe  ：擦出窗口内（todayWipeSeq > 0 && !todayWipeDone）才挂，动画 0%→100%；
     · --clear ：已经擦完（有值 + done），直接钉在 --today-hole:100%，也就是"整层透明"，
                 与动画终点逐像素一致，而且**没有任何 animation 声明可以重播**。
   等待态两个类都不挂，--today-hole 停在注册初值 0% → 雾整块可见，就是加载动画。 */
.balance-footer__today-reveal__mist--wipe{animation:balance-today-hole .26s cubic-bezier(.33,0,.67,1) both}
.balance-footer__today-reveal__mist--clear{--today-hole:100%}
.balance-footer__today-reveal__mist .balance-usage-mist{width:100%;min-width:0;height:100%}
/* ⚠️ 展开态的雾层**不许被拉伸**（2026-10-31 第五轮：「不要因为加载出来导致动画重头开始放」）。
   上面那条 100% 是给**收起态浮窗**的（它没有 balance-footer__today-wait，
   只能靠这条把雾铺满金额格）。但展开态同时挂着 today-wait，一旦也被拉成 100%×100%，
   等待态的 5.5ch×11px 小胶囊会在"值到手"那一帧突然变成「数字框那么大」——
   两层 radial 光团全是百分比尺寸与百分比位移，框一变，每团光的位置/大小整体重算，
   看起来就是动画从头初始化了一遍（这正是用户反复反馈的那一条）。
   所以这里把几何**钉回等待态的数值**，让它自始至终是同一颗胶囊：
     · 尺寸 5.5ch × 11px 不变 → 伪元素的 % 全部不变 → 光团相位不动；
     · 外层 __mist 是 inset:0 的居中 flex，整行又是 justify-content:center，
       胶囊中心恒等于数字框中心 —— 数字变宽时它在**屏幕坐标里其实没动**。
   收起态（.balance-fab__today-wipe-mist，不带 today-wait）不受这条影响。 */
.balance-footer__today-reveal__mist.balance-footer__today-wait .balance-usage-mist{
  width:5.5ch;min-width:5.5ch;height:11px;flex:none;
  /* ⚠️ 揭幕态必须补一层**实底**，否则亮度/模糊度会和加载态不一样（2026-10-31 第十一轮：
     「擦出动画开始之后 雾的亮度或者说是模糊度跟在加载的时候不一样」）。
     原因不在 alpha，而在 backdrop root：给这层加上 mask-image 之后，它自己就成了新的
     backdrop root，里层 .balance-footer__today-fog 的 backdrop-filter **再也采不到胶囊
     背后的侧栏底色**，只剩下面那两团光 —— 玻璃少掉一层深色，整体白一档、也更"糊"。
     实测（同一胶囊、同一光团相位，取胶囊内部）：加载态 mean 68.1 / peak 127；
     揭幕态 mean 81.5 / peak 175（+20% / +38%）。放到深红底上更明显：加载态能透出
     rgb(93,51,51)，揭幕态变成 rgb(100,67,67) —— 底色被采样这件事直接消失。
     所以揭幕态给胶囊铺「侧栏底色 + 3% 白」的实底，把那层丢失的背景补回来：
     实测 mean 69.3 / peak 137，和加载态只差 1.2 / 10（0.5% / 4%，肉眼无感）。
     底色必须用 --dsw-specific-sidebar-fill（深色主题 = neutral-bluish-900 = #1b1b1c），
     **不是 --dsw-alias-bg-layer-1（#232324）**：用户 65×15 那个今日胶囊截图四角恒为
     rgb(27,27,28)，说明侧栏底就是 #1b1b1c，用 layer-1 会偏高 8 级、擦出瞬间亮一下。
     换成变量后未来换主题/换宿主容器只改 --today-mist-bed 一处；
     收起态浮窗那颗（.balance-fab__today-wipe-mist，没有 fog 层、也不带 today-wait）不受影响。 */
  background:linear-gradient(rgba(255,255,255,.03),rgba(255,255,255,.03)),
    var(--today-mist-bed,var(--dsw-specific-sidebar-fill,#1b1b1c));
}
@keyframes balance-today-hole{0%{--today-hole:0%}100%{--today-hole:100%}}
.balance-footer__today-reveal__body{position:relative;display:inline-flex;align-items:baseline;white-space:pre}
/* 揭幕动画：挂在 --enter 修饰类上，只有「今日数值变了」才挂（2026-10-31 第十轮）。
   这恢复了最初的手感 —— 值一变就擦一次；而折叠/展开侧栏不算值变化，
   序号不动、类不挂，不会重播。 */
.balance-footer__today-reveal__body--enter{animation:balance-today-num-wipe .26s cubic-bezier(.33,0,.67,1) both}
@keyframes balance-today-num-wipe{
  0%{clip-path:inset(0 100% 0 0)}
  100%{clip-path:inset(0 0 0 0)}
}
/* ── 时段词 空闲 ⇄ 高峰 ──
   换词时元素靠 key 重挂（useChangeTick），这里只负责那一次淡入。
   纯淡入、无位移、300ms：比金额入场快一点，因为它只是一个小标签换字。 */
/* 时段词（空闲 / 高峰）切换时只做**纯淡入**，不做任何位移 ——
   早期版本是 translateY(4px) 的上浮，看着像在"滚动/跳一下"，
   用户 2026-10-31 明确「不是滚动动画」。
   另外这个类只在真正切换时才挂（periodTick > 0），启动首帧的「空闲」是静态出现的。 */
.balance-footer__period-swap{display:inline-block;animation:balance-period-fade .3s cubic-bezier(.22,.72,.28,1) both}
@keyframes balance-period-fade{
  0%{opacity:0}
  100%{opacity:1}
}
/* 剩余时间整串换掉时用的上浮淡入（段数变了才会走到那条分支）。
   和时段词的纯淡入刻意分开：剩余时间本来就允许有位移感，时段词不要。 */
@keyframes balance-period-swap{
  0%{opacity:0;transform:translateY(4px)}
  100%{opacity:1;transform:translateY(0)}
}
/* ── 剩余时间「剩 3h57m」的逐段滚动 ──
   数字段各自是一个 .balance-footer__roll（内含 dout/din 滚格），
   字母段（h / m / d）保持静止。
   ⚠️ 2026-11-02：段数变化（1h01m → 1h）不再整体硬换，见 __remain-seg--gone：
   消失的那一段在滚动期间淡出，滚完再把宽度收掉（用户要求「01m 消失也要有动画」）。 */
.balance-footer__remain{display:inline-flex;align-items:baseline;white-space:pre}
.balance-footer__remain-unit{display:inline-block}
/* 整段消失：滚动期间只淡出、**宽度不动**；滚完（--gone-done）再收宽度。
   分成两段是为了不和邻段横向互挤 —— 老版本就是在这里叠字的（2026-10-31）。 */
.balance-footer__remain-seg{display:inline-block;overflow:hidden;white-space:pre;vertical-align:bottom}
.balance-footer__remain-seg--gone{animation:balance-remain-gone .34s linear both}
.balance-footer__remain-seg--gone-done{animation:none;opacity:0;max-width:0;transition:max-width .16s linear}
@keyframes balance-remain-gone{from{opacity:1}to{opacity:0}}
/* 剩余时间里的滚格子必须 inline-block，否则在 inline-flex 里会被压成零宽 */
.balance-footer__remain .balance-footer__roll{display:inline-flex;align-items:baseline}
.balance-footer__remain .balance-footer__dcell{display:inline-block}
.balance-footer__wave{position:absolute;left:0;right:0;top:0;bottom:0;overflow:hidden;border-radius:var(--dsw-radius-lg,14px);corner-shape:round;pointer-events:none;z-index:2}
/* 前沿白条：纯白，不带品牌色辉光（2026-10-30 反馈「只保留白色光效 不要颜色」）。
   只扫一层白光，**不覆盖扫过区域**——曾经有一个 ::after 暗罩把白条右侧整体压暗，
   视觉上等于给扫过的部分蒙了层色，已删除（2026-10-30 反馈「不要为扫过区域的颜色覆盖了」）。
   现在动效 = 一条白光从左走到右，走完即止，行内颜色全程不变。 */
.balance-footer__wave::before{content:"";position:absolute;top:1px;bottom:1px;left:0;width:6px;margin-left:-3px;border-radius:999px;corner-shape:round;background:#fff;box-shadow:0 0 3px 1px rgba(255,255,255,.95),0 0 8px 3px rgba(255,255,255,.42),0 0 14px 5px rgba(255,255,255,.16);animation:balance-wipe-head .58s cubic-bezier(.34,.7,.26,1) forwards}
@keyframes balance-wipe-head{0%{left:0;opacity:0}5%{opacity:1}82%{opacity:1}100%{left:100%;opacity:0}}
/* ── 收起态右键水波（2026-10-31 重新设计）─────────────────────────────────────
   需求原话：「设计成水面波浪样式的 鼠标点击的对应区域为波浪中心 向外扩张」，
   第二轮补充：「波浪要覆盖整个矩形 而且玻璃不是很明显 并且速度是从快到慢的」。
   做法：三圈同心环，圆心 = 右键点，从 scale(.04) 推到 scale(1)，边推边淡出。
   - 环径 420px（半径 210）：卡片 112×160 的**对角线**约 195px，点击在最角落时
     最远端点离圆心也有 195px，所以半径必须 ≥195 才能覆盖整卡。210 留了余量，
     推到终点时环已经完全跑出卡片边界、被圆角裁掉，不会看到"环停在半路"。
   - 只放一圈（2026-10-31：「只显示一条就够了」）：三圈错开会读成重复的同心环。
   - 亮度要够（2026-10-31：「波浪还是太暗了」）：第一版边框 .5、辉光 .22，
     在深底上几乎看不出是玻璃。现在边 2.5px/.95、外辉光 .6、内辉光 .45，
     并把关键帧的峰值 opacity 拉到 1 —— 深色卡片上要"亮得起来"才看得见波纹。 */
.balance-fab__ripple-layer{
  position:absolute;inset:0;overflow:hidden;border-radius:inherit;
  pointer-events:none;z-index:2;
}
.balance-fab__ripple{
  position:absolute;width:420px;height:420px;margin:-210px 0 0 -210px;
  border-radius:50%;border:2.5px solid rgba(255,255,255,.95);
  box-shadow:
    0 0 26px 7px rgba(255,255,255,.6),
    0 0 64px 18px rgba(255,255,255,.3),
    inset 0 0 30px 9px rgba(255,255,255,.45);
  transform:scale(.04);opacity:0;
  animation:balance-ripple .7s linear forwards;
}
/* ⚠️ 「先快后慢」靠**关键帧的位移分布**表达，不是靠 ease-out（2026-10-31）：
   强 ease-out 的末段斜率趋 0，环会在边缘长时间爬行、最后"卡住再消失"，
   读起来是顿住而不是减速。这里 linear 对每个关键帧区间各自生效，
   所以每段速度 = 该段位移 / 该段时间，改位移就改了速度：
     0–12%   scale .04→.22   .18/12% = 1.50 倍速   起步冲出去
     12–40%  scale .22→.58   .36/28% = 1.29 倍速   惯性推进
     40–72%  scale .58→.82   .24/32% = 0.75 倍速   开始减速
     72–100% scale .82→1.00  .18/28% = 0.64 倍速   收尾放缓
   亮度同步衰减，推到边缘时正好消失。 */
@keyframes balance-ripple{
  0%{transform:scale(.04);opacity:0}
  10%{transform:scale(.20);opacity:1}
  40%{transform:scale(.58);opacity:.92}
  72%{transform:scale(.82);opacity:.6}
  100%{transform:scale(1);opacity:0}
}
/* 尊重系统的「减少动态效果」：不荡水波，只留静态弱化（与展开态同一条规矩）。 */
@media (prefers-reduced-motion:reduce){
  .balance-fab__ripple{animation:none;opacity:0}
}
/* 尊重系统的「减少动态效果」：不播，只留 --stale 的静态弱化 */
/* 浪潮白条不受 prefers-reduced-motion 影响：它是右键刷新的签名动效，故意保留 */
/* 旧版余额行用到的图标与「余额」二字（footerStyle === "classic" 时才渲染） */
.balance-footer__icon{display:inline-flex;flex:none;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-footer__label{flex:none;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-footer__value{box-sizing:border-box;position:relative;z-index:0;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;font-weight:500;font-synthesis:none;font-size:16px;line-height:1;white-space:nowrap;padding:7px 14px;border-radius:999px;corner-shape:round;margin-left:auto;margin-right:4px;text-decoration:none;cursor:pointer;transition:transform .15s var(--ds-ease-in-out,.2s),box-shadow .18s var(--ds-ease-in-out,.2s),color .42s var(--ds-ease-in-out,.2s),background .42s var(--ds-ease-in-out,.2s);flex:none;/* 宽度恒定 121px：靠「固定 px + 位数多就缩字号」两条一起实现。
   ⚠️ 开头的 box-sizing:border-box 是前提，不能省：min-width 默认算的是「内容盒」，


   少了它 121px 会变成 121 + 左右 padding 28px = 149px 总宽，胶囊凭空胖一圈
   （用户反馈「我的余额胶囊为什么这么长」，真实客户端实测正是 149px）。DSH 页面上
   没有全局 border-box，刻度条 / 去充值 / FAB 都各自显式写了，只有这一处漏过。
   胶囊内容是 total_balance + " " + currency（见 totalText），16px 粗体实测天然宽度：
     0.00 CNY 105.6 · 10.32 CNY 111.5 · 100.00 CNY 121.4 · 1234.56 CNY 131.3 · 12345.67 CNY 141.1
   余额 10.32 -> 9.87 少一个整数位就窄 6px，胶囊会跳（用户反馈「从10块掉到9块时
   余额胶囊宽度变了」）；而四位数以上又会反过来撑宽、把右边挤出容器。
   所以：0~999.99 用 16px + min-width 撑到 121px；超过四位数自动降字号
   （--dense 13px / --dense2 11.5px），缩回 121px 以内。两端都恒定。
   ⚠️ min-width 必须用 px 不能用 em：em 相对自身 font-size，一缩字号锁定宽度也跟着缩，
   宽度照样跳。也别按「¥14.34 • 空闲」这种臆想格式去量 —— timeline 胶囊里只有
   金额+货币码，先前按假格式算出 6.6em 恰好等于 0.00 CNY 的天然宽度，对任何值都不生效（踩过）。
   justify-content:flex-end 让内容靠右，位数少时留白落在左边。 */min-width:112px}
/* ── 精简态 + timeline 形态：改成竖排，时段条挪到金额下方（2026-11-24 用户要求）──────
   不收缩宽度的话 timeline 那块（今日 / 空闲 / 刻度条 竖排成一列）会把金额挤出去被裁
   （用户截图：左边「今日 ¥0.7 / 空闲 剩」被裁掉一半）。
   收缩宽度又会把「今日」「空闲」裁字，所以改成上下排：金额一行，那段时段信息整体落到下面。
   不用拆 periodNode —— 它(.balance-footer__timeline)本来就是 meta + 刻度条 的竖排容器，
   整块 order 到金额后面即可。行高由 --stacked 的 height:auto 自适应。
   ⚠️ 选择器末尾留一个空格（.balance-footer__timeline {）：selftest 的 cssRule() 用
   indexOf(sel + "{") 做子串匹配，紧贴会把它顶成第一条、抢掉基础规则，一串断言跟着红。 */
/* ── 精简竖排 = 原版的等比缩小（2026-11-24 用户：「就跟原版一样 等比例缩小」）──────
   比例 0.8，每一项都按同一个系数走，形状和各元素之间的比例关系与原版一致：
     胶囊     字号 16→13   内边距 7/14 → 6/11   最小宽 112→90   圆角 999px 不变
     meta 行  字号 11→9    间距 6→5
     时段条   高 15→12     宽 = 可用宽 × 0.8（跟着侧栏缩放，宽屏下不会拉成一根横线）
     块间距   4→3
   要整体再大/再小，只改这五组数、保持同一系数即可，别单独调某一项（那就不等比了）。 */
/* 两列：**左边**今日消耗 + 时段剩余（含刻度条），**右边**余额胶囊（用户 2026-11-24：
   「左边显示今日消耗和时段剩余 右边显示余额胶囊」）。
   所以回到 row，左侧 .balance-footer__timeline 吃满剩余宽（flex:1 1 auto + min-width:0），
   胶囊固定按内容宽（flex:0 0 auto）贴在右端。
   ⚠️ .balance-footer__timeline 的 align-items 必须显式写 flex-start —— 基础规则是 center，
   只在外层写 align-self 管不到它内部，meta 和刻度条会各自居中、跟左侧边缘错开。 */
.balance-footer--compact.balance-footer--stacked{flex:1 1 100%;flex-direction:row;align-items:center;justify-content:space-between;gap:6px;padding:2px 0}
/* 胶囊再收一档，把宽度让给左边（用户 2026-11-24：「胶囊再小一点点就行 现在就是时段表的 m
   显示不全」——左侧 .balance-footer__timeline 是 flex:1 1 auto，右边胶囊越宽它就压得越窄，
   「空闲 剩 11h40m」的尾巴就被裁掉了）。
   90→76 / 6-11→5-9 / 13→12 大约省 18px，正好够那个 m。
   ⚠️ 别再往下压字号：12px 是这套 0.8 比例里的可见下限，再小数字会糊。 */
.balance-footer--compact.balance-footer--stacked .balance-footer__value {order:2;flex:0 0 auto;min-width:76px;margin-left:0;margin-right:0;padding:5px 9px;font-size:12px;align-self:center}
/* ⚠️ 位数降档必须跟着进来（2026-11-24「现在这个胶囊能显示到万单位的吗」）。
   基础规则按整数位数给胶囊挂 --dense / --dense2 来收宽度，但那两条只有 1 个类，
   压不过上面那条 5 个类的 compact 规则 —— 不补的话「位数多就缩字号」在这层整个失效，
   金额一大就把胶囊撑宽、反过来挤压左侧时段文字。补上后每一档都比基础版小 0.5px。 */
.balance-footer--compact.balance-footer--stacked .balance-footer__value--dense {font-size:11.5px}
.balance-footer--compact.balance-footer--stacked .balance-footer__value--dense2 {font-size:10.5px}/* ⚠️ 这里必须是**居中**（2026-11-24 用户第二轮定案：「今日的移动确实需要滑动效果，
   因为今日消耗的宽度 但刚刚是bug 有异常的滑动」）。
   滑动本身的语义没错：今日金额从 ¥2.07 变 ¥123.45 时整块居中重排，「今日」二字要被平滑推开，
   靠的是下面 usePrePaintEffect 那 460ms 的 translateX。所以对齐必须是 center ——
   改成 flex-start 之后金额再怎么变「今日」都钉死在缩进点，滑动就没了。
   上一版之所以出现"异常滑动"，根因是 --today 被改成了 flex:0 1 auto（和「空闲 剩」同一行）：
   那样 meta 宽度会跟着「空闲 剩 11h33m」的字数一起变，居中重排时「今日」的 left 也跟着漂，
   而 effect 只在 todayText 变化时才跑、prev 记的位置早已过期 → 下次一跑 shift 巨大 → 猛滑一下。
   现在恢复 --today 独占一整行（flex:0 0 100%），它的 left 只由「自己这一行居中 + 金额宽度」
   决定，「空闲 剩」的字数变化只影响下一行、推不动它 —— 真滑动保留，假滑动消失。 */
.balance-footer--compact.balance-footer--stacked .balance-footer__timeline {order:1;flex:1 1 auto;min-width:0;align-self:center;align-items:center;gap:3px}
/* 「今日」独占一整行、内部居中 —— 这是滑动效果的前提（left 只由自己的金额宽度决定）。
   曾经收成 flex:0 1 auto 让它和「空闲 剩」同行，结果 meta 宽度跟着「空闲」的字数变，
   居中重排把「今日」也带着漂，才出现"不该滑的时候滑"。别再收。 */
.balance-footer--compact.balance-footer--stacked .balance-footer__timeline-meta-item--today {flex:0 0 100%;justify-content:center;text-align:center}
.balance-footer--compact.balance-footer--stacked .balance-footer__timeline-meta {
    justify-content:center;
    /* 两行之间用 row-gap，别再用一条 gap 同时管两个方向：
       写 gap:5px 时 row-gap 也被抬到 5px，比下面「空闲 → 色带」那 3px 还松，
       9px 字号下等于半个行高，看着就是一块空档（2026-11-24 用户对着截图问
       「是不是空隙有点大了」）。实测「今日↔空闲」5.00px、「空闲↔色带」3.00px。
       现在行距对齐成 3px，和色带那一档一致。 */
    column-gap:5px;
    row-gap:3px;
    font-size:9px;
    text-align:center}
.balance-footer--compact.balance-footer--stacked .balance-footer__timeline-track {height:12px;width:100%;max-width:110px;margin-left:auto;margin-right:auto}
/* 余额位数多时降档，配合上面的固定宽度，让长金额也收在 121px 内 */
.balance-footer__value--dense{font-size:13px}
.balance-footer__value--dense2{font-size:11.5px}
/* 悬停反馈**不许用 filter:brightness**（2026-10-31：「播放手动刷新的动画时余额颜色怎么变了」）。
   filter 作用在整个元素上，连文字带背景一起乘 0.85 —— 而右键刷新时鼠标必然停在胶囊上，
   于是 :hover 和刷新动画同时生效，橙色（低余额）被压暗一档，看起来就是"动画把颜色改了"。
   实测就是这个：同一张橙底，悬停前后肉眼可辨。
   现在只做位移动画 + 底色加深，**文字颜色全程恒定**。 */
/* hover 反馈按**布局**分两套（2026-10-31：「我需要旧版是胶囊放大 新版是泛光」）。
   这里的「旧版 / 新版」指的是两种布局，不是插件版本：
     · 旧版 = classic 布局（.balance-footer--classic，胶囊靠右）      → 整个胶囊放大
     · 新版 = stacked 布局（.balance-footer--stacked，时段词在下方） → 泛光，几何不动
   两套都保留底色加深（下面 --healthy:hover / --low:hover），文字颜色全程恒定。
   ⚠️ 不要统一成一种：用户在两种布局里要的是不同手感。
   ⚠️ 放大那套已知副作用：16px→16.96px 落在非整像素 + 提升合成层，次像素抗锯齿失效，
   笔画比静止时略粗、边缘略软。这是换「胶囊变大」的既定代价，别再改成 font-size。 */
/* 旧版布局：胶囊放大 */
.balance-footer--classic .balance-footer__value:hover{transform:scale(1.06)}
/* 新版布局：泛光（膨胀 + 柔光都交给 box-shadow，不重绘文字、不建合成层） */
.balance-footer--stacked .balance-footer__value:hover{
  box-shadow:0 0 5px 1.5px rgba(34,197,94,.26),0 0 20px 3px rgba(34,197,94,.34)}
.balance-footer--stacked .balance-footer__value--low:hover{
  box-shadow:0 0 5px 1.5px rgba(217,119,6,.26),0 0 20px 3px rgba(217,119,6,.34)}
/* 上面两条把泛光色**写死**成绿 / 橙，所以默认那条（绿）会落到所有没显式覆盖的状态上：
   余额耗尽那颗「充值」胶囊是红的（--topup），悬停时却冒出绿光
   （2026-11-27 用户截图：「这个泛光颜色不对」）。红胶囊必须配红光。
   ⚠️ 以后再加状态色（--empty 这类）也一定要在这里补一条，别指望默认那条会跟着变。 */
.balance-footer--stacked .balance-footer__value--topup:hover,
.balance-footer--stacked .balance-footer__value--empty:hover,
.balance-footer--stacked .balance-footer__value--error:hover{
  box-shadow:0 0 5px 1.5px rgba(229,72,77,.26),0 0 20px 3px rgba(229,72,77,.34)}
.balance-footer__value--healthy:hover{background:rgba(34,197,94,.22)}
.balance-footer__value--low:hover{background:rgba(217,119,6,.22)}
/* 旧版布局：胶囊靠右 —— 这是备份 v1.3.1 里的原始写法（margin-left:auto）。
   不能放到基础规则上，新版 timeline 用 margin:0 auto 居中，会和它打架。 */
/* 旧版样式的胶囊比旁边「移动访问」的文字基线高 1~2px（用户 2026-11-24 两次反馈「有点偏上」
   →「还是有一点」→「怎么感觉还是偏上」）。那个按钮是 dsh-mobile 的，尺寸与内边距不归我们管，只能在自己的行上补。
   ⚠️ 这是按截图目测的补偿值，不是布局修正：真正的垂直基准由 footerActions 的 align-items:center
   决定，两边都居中了，差的是「胶囊有背景块、按钮只有文字」带来的视觉基线错觉。 */
.balance-footer--classic{top:4px}
/* 胶囊不要贴死右端，往左挪一点（用户 2026-11-24：「能不能往左边的中间一点」）。
   margin-left:auto 负责把它从「余额」二字后面推到右边，margin-right 再从右端让出一段，
   落点就在右侧偏左的位置。这个数值就是让出的距离，想再靠左就加大、想贴回去就写 0。 */
.balance-footer--classic .balance-footer__value{margin-left:auto;margin-right:14px}
.balance-footer__value--healthy{color:var(--dsw-alias-state-success-primary);background:rgba(34,197,94,.15)}
/* 余额耗尽时只把金额胶囊换成充值按钮（2026-11-13 用户：「余额用完 只替换余额处为充值按钮」）。
   盒子完全沿用 .balance-footer__value（min-width / padding / 圆角 / 居中），只换配色与文字，
   所以今日消耗、时段词、色带的位置一格都不动。配色取「低余额」那档红色，语义一致。 */
.balance-footer__value--topup{color:var(--dsw-alias-state-error-primary,#e5484d);background:rgba(229,72,77,.15)}
.balance-footer__value--topup:hover{background:rgba(229,72,77,.24)}
/* 正在刷新：金额栏压成半透明旧值，和左侧的时段占位呼应，避免旧数字看起来像刚更新的 */
/* 刷新中不再整体降透明度（2026-10-31：「播放手动刷新的动画时余额颜色怎么变了」）。
   原来这里 opacity:.9，和上面的 hover 变暗叠在一起，刷新那一下颜色明显发灰。
   刷新反馈已经有白光扫过 + 数字擦除两件事，不需要再压一层透明度 ——
   金额胶囊的颜色在所有状态下必须恒定。 */
/* 手动刷新（右键）：金额被白光从左擦出来 —— 与输入区「本会话消耗」同一套手法。
   **必须是双层**（2026-10-30 用户反馈「没被光条扫到的区域接着显示 不要直接消失了」）：
   底层 __reveal-base 常显（上一帧的值），上层 __reveal-sweep 才是被 clip-path 裁切的那层。
   裁切挂在 sweep 自己身上而不是外层容器，所以光条没扫到的地方照旧显示旧值，不会先变空白。 */
.balance-footer__reveal{display:inline-grid;position:relative;height:20px;height:1lh}
.balance-footer__reveal>*{grid-area:1/1;white-space:nowrap}
/* 底层同样要走裁剪，不能靠 sweep 盖上来：文字是笔画不是色块，两层的字形会叠成一团糊字
   （2026-10-30 用户截图「5.96 CNY」中间叠着别的数字，就是这么来的）。
   所以 base 从左边被裁掉、sweep 从左边展开 —— 交界处永远只有一层内容。
   收尾时 base 已被裁光，右侧不会留旧值的尾巴，也不需要额外淡出。 */
/* 底层**必须绝对定位**：clip-path 只作用于绘制，不影响布局 —— 留在 grid 流里时，
   旧值的宽度照样会算进容器（实测 8.04 稳态 73.66px，带上旧值 11.04 的底层就变 83.53px）。
   后果是自动刷新时胶囊先宽 10px 再缩回，看着像数字在左右跳。
   拉出流之后宽度只由 sweep 决定，稳态与滚动过程中完全一致。 */
.balance-footer__reveal-base{position:absolute;inset:0 auto 0 0;display:flex;align-items:center;white-space:nowrap}
@keyframes balance-base-in{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 0 0 100%)}}
.balance-footer__reveal-sweep{position:relative;overflow:hidden}
/* ⚠️ 擦除动画**只在真正手动刷新时**才挂（2026-10-31 第三轮：「重播白光没事 关键是
   扣费动画也会重播」）。原来这两条 animation 无条件写在元素上，而它们是挂在元素上的
   CSS 动画 —— 折叠/展开侧栏会让 BalanceFooter 卸载重挂、DOM 节点重建，动画就从 0 秒
   重新播一遍，看起来就是「凭空扣了一次费」。而 revealSeq 是组件 state，重挂后归 0，
   所以用 --animate 修饰类做闸门，与 revealSeq 严格同步：只有它 +1 过才有这个类。 */
.balance-footer__reveal--animate .balance-footer__reveal-base{animation:balance-base-in .34s cubic-bezier(.34,.7,.26,1) both}
.balance-footer__reveal--animate .balance-footer__reveal-sweep{animation:balance-calc-reveal .34s cubic-bezier(.34,.7,.26,1) both}
/* 胶囊内部**不放光条**（2026-10-30 用户要求「余额内的光条撤了」）：
   外面那层 .balance-footer__wave 已经在整块扫白光了，胶囊里再来一道就是两道白光打架。
   这里只保留 clip 揭示 —— 数字从左被「擦」出来，边界交给外面那道光。 */
/* 设置里关掉「右键刷新浪潮」：不载入动画，金额直接显示。
   ⚠️ 底层必须一起 display:none —— 去掉裁剪后 sweep 会全显，两层文字重叠成一团糊字
   （2026-10-30 用户截图报的正是这个：5.96 CNY 中间叠了个别的数字）。 */
.balance-footer__reveal--off .balance-footer__reveal-sweep{animation:none;clip-path:none}
.balance-footer__reveal--off .balance-footer__reveal-base{display:none}
/* 同上：reduce 时没有动画，只留新值那一层，否则同样是两层重叠 */
@media (prefers-reduced-motion:reduce){
  .balance-footer__reveal-sweep{animation:none;clip-path:none}
  .balance-footer__reveal-base{display:none}
}
.balance-footer__value--low{color:#d97706;background:rgba(217,119,6,.15)}
.balance-footer__value--empty{color:var(--dsw-alias-state-error-primary,#e5484d);background:rgba(229,72,77,.15)}
.balance-footer__topup{margin-left:auto;flex:none;box-sizing:border-box;padding:2px 10px;border-radius:999px;font-weight:500;white-space:nowrap;color:var(--dsw-alias-state-error-primary,#e5484d);text-decoration:none;background:rgba(229,72,77,.15);transition:transform .15s var(--ds-ease-in-out,.2s)}
.balance-footer__topup:hover{filter:brightness(.85);transform:scale(1.06)}
/* 旧版金额胶囊里的分隔点：两侧各 5px，柔化到 50% 不透明，不抢金额 */
.balance-footer__sep{flex:none;margin:0 5px;opacity:.5;font-weight:400}
.balance-footer__period-inline{font-weight:500;white-space:nowrap}
.balance-footer__period-inline--refreshing{color:var(--dsw-alias-label-secondary,#b9b9bd)}
.balance-footer__period-inline--peak{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-footer__period-inline--offpeak{color:var(--dsw-alias-state-success-primary)}
/* 时段刻度条：色带固定 = 一整天，指针随时刻从左走到右。
   结构：[meta 行(今日/时段/剩余)] + [轨道(边框) → 裁剪层(1px 内缩 → 泛光 + 色带) + 指针]。
   轨道刻意做扁（20px 压到 13px），上方留一行给文字，整块像个"仪表盘"而不是"进度胶囊"。 */
/* 容器必须 overflow:visible：hover 的 scale + box-shadow 泛光要能溢出这块，
   原来 hidden 会把放大出来的边缘和整圈光晕裁掉（2026-11-26 用户：
   「鼠标放上去的整体放大一点 然后泛光」）。
   裁剪下沉到文字行（.balance-footer__timeline-meta）—— 真正会横向溢出的是它（可折行、
   「剩 1d20h」字数会变），这才是那条「不压到金额上」要防的东西；
   刻度条受 flex 限制本来就不会超出。色带圆角仍由内部的 .balance-footer__timeline-clip 自己裁。 */
.balance-footer__timeline{position:relative;z-index:0;display:inline-flex;flex-direction:column;align-items:center;gap:4px;flex:1 1 auto;min-width:0;white-space:nowrap;margin:0;overflow:visible}
/* meta 行：等宽数字，三项之间用中点分隔感靠 gap 制造。
   三项都 flex:none、都 nowrap，所以这一行只会随内容变宽、永不主动收缩 ——
   「今日 ¥1234.56」比「今日 ¥14.34」宽两三个数字位，余额胶囊又同时要宽度，
   两者硬碰硬时右侧胶囊会被挤出容器裁掉（余额四位数 + 消费四位数就能复现）。
   所以给它 max-width + flex-wrap：空间不够时三项自己折行，块变高（--stacked 是
   height:auto，撑得住），而不是把胶囊顶出去。 */
.balance-footer__timeline-meta{display:inline-flex;align-items:center;gap:6px;row-gap:3px;flex-wrap:wrap;justify-content:center;max-width:100%;overflow:hidden;font-size:12px;line-height:1;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary,#8a8a8a);margin:0}
.balance-footer__timeline-meta-item{flex:none;white-space:nowrap}
/* 「今日 ¥x」独占第一行（flex-basis:100%）并居中，与下面「空闲 剩 3h57m」那一行左对齐成组。
   inline-flex 是为了把「今日」/「¥」/ 滚动数字排成一行（基线对齐，小数点不会上下错）。
   ⚠️ 不要改回条件渲染或 display:none —— 那会让 meta 行从 1 行变 2 行，
   侧栏底部整体被顶下 14px，冷启动时就是「今日余额弹出来那下卡了」（2026-10-30 反馈）。
   等待态以前是整串 visibility:hidden，用户嫌「闪」；2026-10-31 改成
   「今日」二字常显、只有金额部位在等（--today-waiting），且动画只落在金额上。 */
.balance-footer__timeline-meta-item--today{flex:0 0 100%;display:inline-flex;align-items:baseline;justify-content:center;gap:3px;text-align:center}
.balance-footer__timeline-meta-item--today-waiting{align-items:center}
/* 等待态跟消耗行同一套语言（设置里选哪种，这里就哪种），但不能照搬几何尺寸：
   ⚠️ 消耗行的白雾是 5 团 52×26、blur 4.2px 的光球，塞进 9px 高的 meta 行会被裁成一团
   灰板、且看不出在动（2026-10-31 实测截图）。所以小尺寸单独标定。 */
/* 宽度自适应，**不要加 min-width** —— 加了整块就不居中了（见 --today-value 的注释）。
   高度 11px：数字行高实测 13.67px，原来 6px 只能做一道扫光、看着是「很细的长条」；
   抬到 11px 才有空间做「光团 + 毛玻璃」两层。11px 仍小于行高，不会把 meta 行撑高。 */
.balance-footer__today-wait{display:inline-flex;align-items:center;justify-content:center}
/* 2026-10-31 第五轮定案：**不是斜向扫光条**。用户原话「底层白色不规则来回流动 然后顶上
   盖了层毛玻璃 雾透的感觉」。所以：
     底层 = 两个各自独立飘移的白色光团（radial-gradient，不是 linear 的条），
            半径、相位、时长、方向全都错开 —— 叠起来才有"不规则"的流动感，
            单条 linear 扫光永远是一条直线在平移。
     顶层 = .balance-footer__today-fog 用真的 backdrop-filter 做毛玻璃，
            **模糊的是底下的光团本身**，光因此变成雾里的光，而不是锐利白条上蒙一层半透明色。
   伪元素 ::before / ::after 全部分给两层光团，毛玻璃层是第三个真实元素（伪元素没有第三层可用）。
   isolation:isolate 让 backdrop-filter 只吃这个胶囊内部的内容，不会把外面的侧栏背景也糊进来。 */
.balance-footer__today-wait .balance-usage-mist{position:relative;overflow:hidden;isolation:isolate;width:5.5ch;min-width:5.5ch;height:11px;border-radius:999px;corner-shape:round;background:rgba(255,255,255,.03);box-shadow:0 0 6px rgba(255,255,255,.055);-webkit-mask-image:none;mask-image:none;animation:none}
/* 光团 A：两团不同大小的柔光，整体左右来回（alternate）+ 缩放 + **形状形变**。
   inset 负值让光团能飘出胶囊边界，再被 overflow:hidden 裁掉 —— 进出都是渐隐的，不会硬切。
   ⚠️ 半径必须小（30%/26% 一档），大了两团就糊满整条、退化成一块均匀白板，
   实测「不规则流动」立刻消失 —— 2026-10-31 第一版用 42%/30% 就是这样。
   ⚠️ 液体感的来源不是位移，是**border-radius 百分比形变 + blur 融合**
   （2026-10-31：「让里面看起来更像是流动的液体」）。只做 translate + scale 时，
   形状是固定的一块光在滑过，读起来是"光斑移动"；让四角半径各自呼吸、
   再叠一层 blur 把两团光的边缘揉在一起，才像有粘性的流体在挤。
   border-radius 的斜杠语法两半都是长度对，可插值，能进 keyframes。
   ⚠️ delay 走 var(--today-flow-a)，由渲染层每次挂载随机给一个负值 —— 原来写死 -.5s，
   每次重挂的第一帧都落在同一点，见下面 B 那条和 makeTodayFlowStyle 的注释。 */
.balance-footer__today-wait .balance-usage-mist::before{content:"";position:absolute;inset:-45% -35%;pointer-events:none;border-radius:46% 54% 62% 38% / 55% 42% 58% 45%;filter:blur(2.4px);background:radial-gradient(30% 58% at 28% 34%,rgba(255,255,255,.62),rgba(255,255,255,0) 70%),radial-gradient(22% 46% at 70% 70%,rgba(255,255,255,.34),rgba(255,255,255,0) 72%);animation:balance-today-flow-a 1.4s ease-in-out var(--today-flow-a,-.5s) infinite alternate}
/* 光团 B：更小更亮的芯，方向与 A 相反、节奏更慢（2.2s vs 1.4s）。
   两个非整倍数的时长叠在一起，交叉点永远不会落在同一相位，视觉上就"没有周期"。
   ⚠️ 这两层的 animation-delay 都是**负值**，不是随便填的：ease-in-out 从 0 速度起步，
   等待态出现的头 300~400ms 里光团几乎不动 —— 用户 2026-10-31：「里面的滚动太慢了
   导致刚加载出来看起来没在动」。负 delay 让动画直接从「速度已经起来」的相位开始，
   一出现就在流。时长 2026-10-31 再收一轮（1.9→1.4 / 3.1→2.2），非整数倍关系保持不变。
   ⚠️ 但**负 delay 写死 = 每次挂载都从同一相位起步**（2026-10-31 第八轮：「每次开始动画
   的时候 都是右下角发白」）。B 的 0% 帧是 translate3d(20%,16%)，那团 .72 alpha 的亮芯
   被推到右下角；写死 -1.1s 时首帧相位固定，于是每次重挂（展开侧栏 / 切会话 / 重开）
   第一眼都是同一张「右下角发白」，两段录像逐帧一对比几乎一模一样。
   而且从挂载到出值再到擦出，整条时序是确定的（+560ms 发请求 → 约 400ms 回），
   所以连「擦出那一刻的光团相位」每次也几乎一样。
   现在延迟由 makeTodayFlowStyle 每次挂载随机取，整条时序被去同步，各次不再复读。 */
.balance-footer__today-wait .balance-usage-mist::after{content:"";position:absolute;inset:-45% -35%;pointer-events:none;border-radius:58% 42% 40% 60% / 44% 56% 40% 60%;filter:blur(3px);background:radial-gradient(19% 40% at 62% 40%,rgba(255,255,255,.72),rgba(255,255,255,0) 74%),radial-gradient(25% 36% at 24% 72%,rgba(255,255,255,.26),rgba(255,255,255,0) 78%);animation:balance-today-flow-b 2.2s ease-in-out var(--today-flow-b,-1.1s) infinite alternate}
.balance-footer__today-wait .balance-usage-mist__orb{display:none}
/* 毛玻璃层：盖在两层光团之上的第三层。
   ⚠️ 关键是 backdrop-filter 而不是「半透明白色贴片」—— 前者真的把底下的光团糊掉，
   再叠一层极淡的白，才有"雾透"；后者只是在光上盖一块灰，看着是脏而不是雾。
   不透明度务必压低（累计约 .05~.08），高了就把两层光全吃掉、变成一块实心板。
   blur 加到 3.4px：2.6px 时光团的硬芯还能透出来，看着是"亮带"而不是"雾里的光"。 */
.balance-footer__today-fog{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015));-webkit-backdrop-filter:blur(3.4px) saturate(1.2);backdrop-filter:blur(3.4px) saturate(1.2);animation:balance-today-fog-breathe 2.8s ease-in-out -.7s infinite}
/* 雾的呼吸：只动不透明度，**不动 transform** —— 位移交给底下两层光团，
   雾要是也平移，整块会跟着走，就不像"盖着的一层"了。 */
@keyframes balance-today-fog-breathe{0%{opacity:.82}50%{opacity:1}100%{opacity:.82}}
/* 光团 A 的轨迹是折线不是横线：X 来回 + **Y 大幅上下** + 正负倾斜交替。
   ⚠️ 容器只有 11px 高，Y 方向的百分比是相对**元素自身高度**（inset:-45% 后约 21px）算的，
   所以 ±4% 只等于 0.84px —— 肉眼完全看不出垂直位移，读起来就是"只有左右在动"
   （2026-10-31：「当前的流动感觉就是只有左右」）。Y 必须放大到 ±17% 一档（约 3.6px），
   配合 ±8deg 的倾斜，扁平区域里才读得出"斜着涌过去"。
   倾斜也参与形变：rotate 让光团的上下边缘一端抬高、一端压低，等效于不规则拉伸。 */
@keyframes balance-today-flow-a{
  0%{transform:translate3d(-14%,-17%,0) scale(1.02) rotate(-8deg);border-radius:44% 56% 64% 36% / 56% 40% 60% 44%}
  50%{transform:translate3d(2%,18%,0) scale(1.16) rotate(7deg);border-radius:62% 38% 42% 58% / 38% 62% 40% 60%}
  100%{transform:translate3d(16%,-13%,0) scale(1.06) rotate(-6deg);border-radius:36% 64% 58% 42% / 62% 44% 56% 38%}
}
/* 光团 B 的 Y 相位与 A **严格错开**（A 在上时 B 在下），两层才会互相穿过去，
   而不是一起上下晃 —— 同步就退化成整块平移。
   Y 幅度同样是 ±17% 一档，方向与 A 相反，倾斜方向也相反。 */
@keyframes balance-today-flow-b{
  0%{transform:translate3d(20%,16%,0) scale(1.22) rotate(8deg);border-radius:60% 40% 38% 62% / 42% 58% 42% 58%}
  50%{transform:translate3d(2%,-18%,0) scale(.98) rotate(-7deg);border-radius:38% 62% 60% 40% / 60% 40% 62% 38%}
  100%{transform:translate3d(-16%,12%,0) scale(1.1) rotate(6deg);border-radius:56% 44% 42% 58% / 40% 60% 44% 56%}
}
@media (prefers-reduced-motion:reduce){
  /* 停流但保持"有光在雾后面"的样子：光团定在中位、雾照常盖着。
     不能让它们退回透明，否则等待态就只剩一个空胶囊。 */
  .balance-footer__today-wait .balance-usage-mist::before{animation:none;transform:translate3d(0,0,0);opacity:.9}
  .balance-footer__today-wait .balance-usage-mist::after{animation:none;transform:translate3d(0,0,0);opacity:.8}
  .balance-footer__today-fog{animation:none;opacity:.92}
}
/* 「计算中」在这里去掉胶囊底：meta 行只有 11px 字号，套上 pill 会更宽并挤出容器，
   直接内联文字反而干净（消耗行那边仍保留 pill）。 */
.balance-footer__today-wait .balance-usage-calc{background:0 0;height:auto;padding:0;font-size:9px;line-height:1;white-space:nowrap;gap:0}
/* 等待态换成真实值时不再整块淡入 —— 用户 2026-10-31 反馈「今日消耗刷新出来时
   「今日」二字也会闪一下」。现在动画只落在金额上（逐位滚动 buildRollCells），
   「今日」二字恒定不动，所以这条整块淡入规则连同它的 keyframes 一起删掉了。 */
/* 「今日」二字：恒定不动。⚠️ 绝不给它加任何 animation/transition，
   否则每次金额刷新它都会跟着闪一次（就是用户报的那个现象）。 */
/* 金额长度变化时，「今日」会被整块重新居中推到新位置。
   ⚠️ 这里不再用 keyframes：5px 的假位移看着仍是"跳一下再归位"，
   用户 2026-10-31 明确要「滑动过去」。真正的滑动由 JS 量出实际位移再补 ——
   见 usePrePaintEffect 里给 label 写 style 的那段（transition 由它临时加上）。 */
.balance-footer__today-label{display:inline-block;font-weight:500}
/* ¥ 与数字之间的呼吸：¥ 是宽字符，紧贴数字会显得糊在一起
   （2026-10-31 用户指出「数字是不是太靠近¥了」）。2px 在 11px 字号下刚刚好，
   再多就会被读成两个独立的词。 */
.balance-footer__today-cur{margin-right:2px}
/* 金额区：与会话消耗同一个滚动实现（buildRollCells + .balance-footer__roll）。
   ¥ 放在滚动区外层 —— buildRollCells 按「数字开头」拆分，¥ 在里面会被当成整串 tail，
   变成一格整体平移，就没有逐位过位的效果了。 */
/* 宽度自适应 —— **不要加 min-width**。
   试过 min-width:48px 让「今日」彻底不动，结果是金额窄时右侧留白、
   整块不再居中，标签被推到左边，看着很不协调（2026-10-31 用户截图反馈）。
   所以宽度跟着数字走，位置变化由 usePrePaintEffect 里的位移过渡吃掉。 */
.balance-footer__today-value{position:relative;isolation:isolate;display:inline-flex;align-items:baseline;justify-content:center;white-space:pre;font-variant-numeric:tabular-nums}
/* 揭幕期间的加载动画层现在由 .balance-footer__today-reveal__mist 承担（见上方定义），
   它和数字层是同容器的兄弟节点、宽度天然相等，靠 linear 遮罩挖洞露出一部分数字。
   旧的「absolute 垫在数字下面 + 数字自己 clip」方案已废弃：两者盒子宽度不同，
   挖洞边界和揭幕边界对不齐，交界处会同时出现胶囊和数字（2026-10-31：「数字怎么显示在动画里了」）。 */
/* meta 的第二段（时段词 + 剩余时间）作为一个整体不拆开：折行时它整段落到
   「今日 ¥x」下面那行，于是「空闲」永远和「剩 3h57m」同行。 */
.balance-footer__timeline-meta-group{display:inline-flex;align-items:center;gap:6px;flex:0 1 auto;min-width:0;white-space:nowrap;max-width:100%}
/* 时段词单独上色：高峰红、空闲绿（其余两项保持中性灰，避免整行花掉） */
.balance-footer__timeline-meta-item--peak{font-weight:600;color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-footer__timeline-meta-item--offpeak{font-weight:600;color:var(--dsw-alias-state-success-primary,#22c55e)}
/* ⚠️ 需要「实心彩底 + 白字」的地方一律用硬编码 #4d6bfe，不要用 var(--dsw-alias-brand-primary)。
   实测（2026-10-30 用户截图）：DSH 暗色主题里这个变量的值是**接近纯白**的 ——
   官方拿它画 toggle 开关和分组竖条，所以那些地方保持白色才对；
   但套在「白底 + 白字」的徽标上就彻底看不见（用户反馈「NEW 标签还有 bug」）。 */
/* 轨道外框 1px（原 2px）：2px 在 15px 高的条上显得笨重，压住里面彩色时段。
   边框只负责描边，色带与描边之间的空隙由下面 clip 的 1px 内缩提供。 */
.balance-footer__timeline-track{position:relative;display:block;box-sizing:border-box;width:100%;max-width:100%;height:15px;margin:0;border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary,#8a8a8a) 70%,transparent);border-radius:999px;corner-shape:round;flex:none}
/* 描边统一中性灰：时段已经由 meta 行的「高峰 / 空闲」文字给出，
   轨道再上色就是同一信息说三遍，还会和色带里的红绿抢注意力。
   类名保留（--peak / --offpeak 仍在 JSX 上），将来想恢复彩色描边直接补规则即可。 */
/* 内嵌裁剪层：四边各让 1px，色带裁在这里，颜色与边框之间留一线空隙。
   注意这 1px 是**独立的视觉空隙**，不是给边框让位 —— 边框改窄（2px→1px）时
   它必须留着，否则色带会直接贴到描边上，看起来糊成一整块。 */
.balance-footer__timeline-clip{position:absolute;left:1px;right:1px;top:1px;bottom:1px;overflow:hidden;border-radius:999px;corner-shape:round;isolation:isolate}
/* 泛光层：同一渐变模糊后叠在色带**上面**，靠模糊边缘往外散光。
   刻意不用 screen 混合、也不把 brightness 拉太高——那会把 #e5484d 推成粉白，
   红色看起来"发怪"。这里只轻微提亮 + 降透明度，色相保持在原色上。 */
.balance-footer__timeline-glow{position:absolute;left:-3px;right:-3px;top:-3px;bottom:-3px;pointer-events:none;filter:blur(3px) saturate(1.5) brightness(1.15);opacity:.45;z-index:2}
/* 色带本身：不透明 + 轻微提饱和，颜色是主角 */
.balance-footer__timeline-band{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;filter:saturate(1.25) brightness(1.12);z-index:1}
/* 换日时色带的交叉淡入：两条 linear-gradient 之间不可插值，只能新旧两层叠着换 opacity。
   TimelineBand 把旧分布垫在下面，新分布挂这个类淡入盖上去，播完摘掉旧层。
   终点 opacity 读 --balance-band-to：色带本体 1、泛光层 .45 —— 写死 1 会把泛光拉成实心。 */
.balance-footer__timeline-fade{animation:balance-band-fade 620ms cubic-bezier(.4,0,.25,1) both}
@keyframes balance-band-fade{from{opacity:0}to{opacity:var(--balance-band-to,1)}}
/* 指针位置由 TimelinePointer 写 inline style 的 left（3px 端内缩，见组件里的 calc）。
   入场走 **CSS animation**（--intro 类 + balance-ptr-in），不是 transition：
   - transition 的起点取「上一次样式计算的值」，而重启 DSH 时首屏繁忙、浏览器可能还没为
     这个元素算过样式，那次变更就被当成首次赋值 → 直接跳到终点、一帧都不播
     （2026-10-30 反馈「有时候重启时指针动画会吞掉」）。
   - animation 的 keyframes 有**显式的 from/to**，元素一插入就带着动画，浏览器时间线怎么
     排都不会漏播；首屏忙只会晚一点开始，但一定播完整。补间在浏览器动画管线里跑，
     React 全程只渲染 2 次（挂载、摘类），不抢主线程（逐帧 setState 就是「掉帧」的元凶）。
   - 稳态（每分钟一次落位）**不带**动画：0.069% 的变化直接跳过去，肉眼无感；顺带也
     避开了「后台标签页暂停动画、切回来瞬移」的老问题。
   时长与曲线与刷新白条 balance-wipe-head 完全一致（.58s cubic-bezier(.34,.7,.26,1)）。 */
.balance-footer__timeline-pointer{position:absolute;left:0;top:-1px;bottom:-1px;width:2px;margin-left:-1px;background:var(--dsw-alias-label-primary,#fff);box-shadow:0 0 3px rgba(255,255,255,.7),0 0 2px rgba(0,0,0,.55);pointer-events:none;z-index:2}
.balance-footer__timeline-pointer--intro{animation:balance-ptr-in 580ms cubic-bezier(.34,.7,.26,1) both;will-change:left}
/* 闸门没开时的样子：**停在 0 点（00:00 的位置）但保持可见**（2026-11-02 第二十六轮）。
   用户原话：「加载插件之后 指针在0点处滑到当前时段 所以说指针全程不要消失在时段条上」。
   原来这里是 opacity:0（等闸门的这几百毫秒里指针看不见，闸门一开才从左边滑出来），
   看起来就是「指针先没了、再冒出来」。现在位置由 state 的 pct:0 决定，这里不再改透明度。
   ⚠️ 别再往这条规则里塞 opacity:0 / visibility:hidden / display:none。 */
.balance-footer__timeline-pointer--pending{opacity:1}
/* from 固定 = pct 0 的位置（0% + 2px 内缩，= 组件的 inset，两处必须同值）；to 读元素上的自定义属性，即最终落点。
   both 让动画结束后停在 to，摘掉 --intro 时 inline left 恰好同值，不会跳。 */
@keyframes balance-ptr-in{from{left:2px}to{left:var(--balance-ptr-to,2px)}}
/* 跨零点：从最右端扫回最左端（2026-11-02 用户：「从 23:59 到第二天 00:00 是从最右边向左滑到最左边」）。
   三个刻意的取舍：
   1) **不写 fill-mode**：动画一结束就回落到 inline left，而 to 与 inline left 同值，收尾看不出跳。
      写 both 反而会把 left 永久钉在动画终点，把此后每分钟的落位全盖住（入场那条必须 both，
      是因为它要靠 both 顶到 JS 摘类那一刻；这条不需要，所以也就不用定时器摘类）。
   2) 时长与色带换日的交叉淡入 BAND_FADE_MS（620ms）同值 —— 零点那一瞬是「指针扫回来 + 颜色淡过去」
      同一个动作，不该一快一慢。
   3) from 用 calc(100% - 2px) 而不是 100%：指针 2px 宽、以 left 为中心线，100% 会有一半被裁掉
      （2px 与组件里的 inset 是同一个数，改一处必须两处一起改）。 */
.balance-footer__timeline-pointer--midnight{animation:balance-ptr-midnight 620ms linear}
@keyframes balance-ptr-midnight{from{left:calc(100% - 2px)}to{left:var(--balance-ptr-to,2px)}}
/* ── 侧栏入口的红点 + 未读高亮 ─────────────────────────────────────────── */
.balance-panel-icon{position:relative;display:inline-flex;align-items:center;justify-content:center}
/* 未读时图标本身染成品牌色，比周围灰图标更跳 */
.balance-panel-icon--unread{color:#4d6bfe}
/* 红点：贴在图标右上角，深色描边保证在任意底色上都看得清 */
.balance-panel-icon__dot{position:absolute;top:-2px;right:-3px;box-sizing:border-box;width:7px;height:7px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary,#e5484d);box-shadow:0 0 0 1.5px var(--dsw-alias-bg-module-platform,var(--dsw-alias-base,#1b1b1c)),0 0 5px 1px color-mix(in srgb,var(--dsw-alias-state-error-primary,#e5484d) 65%,transparent);animation:balance-dot-pulse 2.2s ease-in-out infinite}
/* 有新版本时的文字提示：品牌色实心小胶囊，绝对定位压在图标右上，
   视觉上落在「余额与用量」几个字的上方。不做脉冲 —— 那是红点的语言，且静止更醒目。 */
.balance-panel-icon__new{position:absolute;left:10px;top:-10px;box-sizing:border-box;padding:1px 4px;border-radius:999px;corner-shape:round;background:#4d6bfe;color:var(--dsw-alias-label-primary-foreground,#fff);font-size:8.5px;line-height:11px;font-weight:600;letter-spacing:.1px;white-space:nowrap;pointer-events:none;box-shadow:0 1px 4px color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
/* 有新功能时的入口标签（文案就是 NEW，比「新版本！」短，宽度收紧一点、
   字号抬到 9px 让三个字母站得住）。品牌色实心 + 轻投影，跟「新版本！」同一套语言。 */
.balance-panel-icon__new--feature{padding:1px 3.5px;font-size:9px;line-height:11px;letter-spacing:.4px}
@keyframes balance-dot-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.82);opacity:.72}}
@media (prefers-reduced-motion:reduce){.balance-panel-icon__dot{animation:none}}
/* ── 侧栏面板页（点左侧「余额与用量」后渲染在主区域） ──────────────────── */
/* 页面根：DSH 的主区 mP3x-q_centerCol 是 display:flex;overflow:hidden（不滚），
   slot 出口容器又是 display:contents，所以本元素直接就是那个 flex 的 item。
   要让它自己滚，必须 flex:1 + min-height:0（否则 flex item 的 min-height:auto
   会撑到内容高度，overflow 永远不触发），再配 overflow-y:auto。 */
.balance-panel-page{box-sizing:border-box;display:flex;flex:1 1 auto;flex-direction:column;gap:14px;min-height:0;max-height:100%;width:100%;max-width:820px;margin:0 auto;padding:28px 24px 40px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.balance-panel-page__head{display:flex;flex-direction:column;gap:6px}
.balance-panel-page__title{margin:0;font-size:18px;line-height:26px;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-panel-page__desc{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
/* 余额读取失败：原来是一行红字，在侧栏底部显得很单薄，也不占位、
   余额胶囊该在的位置空着。现在复用 .balance-footer__value 的盒子（min-width / 圆角 / 居中 /
   盒模型全部继承），只换配色；尺寸单独钉死，保证与正常余额胶囊同高、不会把整块顶一下。
   正常胶囊：font-size:16px + line-height:1 + padding:7px 上下 = 30px 高。
   错误文案 6 个字按 16px 排会到 124px 宽，所以字号降到 13px、用 height 把高度锁回 30px。 */
.balance-footer__value--error{color:var(--dsw-alias-state-error-primary,#e5484d);background:rgba(229,72,77,.15);font-size:13px;height:30px;padding:0 12px;min-width:0;cursor:default}
.balance-footer__value--error:hover{transform:none;background:rgba(229,72,77,.15)}
/* 精简竖排态：基座被覆盖成 90px / 6-11 padding / 13px 字，这里等比跟上并保持同一高度 */
.balance-footer--compact.balance-footer--stacked .balance-footer__value--error{min-width:0;height:26px;padding:0 9px;font-size:11px}
.balance-footer__error{color:var(--dsw-alias-state-error-primary)}
.balance-topup{box-sizing:border-box;display:flex;align-items:center;justify-content:flex-start;gap:8px;width:calc(100% + 4px);min-width:0;height:42px;margin:0 -2px;padding:0 10px 0 8px;color:var(--dsw-alias-state-error-primary,#e5484d);font-size:14px;font-weight:600;line-height:22px;text-decoration:none;cursor:pointer;white-space:nowrap;overflow:hidden}
.balance-topup:hover{text-decoration:underline}
/* ── 收起态：圆形悬浮 FAB（组件里 portal 到 body，绕开收起态 footArea 的 display:none） ──
   liquid glass：半透明底 + backdrop-filter 模糊下层界面 + 顶部高光内阴影 + 柔和外投影。
   backdrop-filter 要求自身背景半透明才出效果，所以底色用 color-mix 掺透明，
   并保留主题变量（深/浅色主题都能跟着走）。
   ⚠️ 必须显式写 corner-shape:round：DSH 主题包（dsh-client-ui-theme）里有一条
   *,:before,:after{corner-shape:var(--dsw-corner-shape)}，而 --dsw-corner-shape
   默认是 superellipse(1.5)——不覆盖的话 border-radius:50% 会被渲染成"圆角方形"
   （squircle），根本不是圆（2026-09-28 用户反馈「很奇怪啊」，截图是 squircle）。
   DSH 自己的 .pill 也是这么显式写 corner-shape:round 抵消的。 */
.balance-fab{box-sizing:border-box;position:fixed;left:44px;bottom:44px;z-index:9998;width:60px;height:60px;padding:0;border-radius:50%;corner-shape:round;display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-primary,#e6e6e8);font-size:13px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.01em;text-decoration:none;white-space:nowrap;overflow:hidden;cursor:pointer;pointer-events:auto;background:color-mix(in srgb,var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-base,#1b1b1c)) 58%,transparent);-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);border:1px solid color-mix(in srgb,var(--dsw-alias-label-primary,#e6e6e8) 14%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 26%,transparent),inset 0 -1px 1px color-mix(in srgb,#fff 8%,transparent),0 6px 20px rgba(0,0,0,.28);transition:transform .18s var(--ds-ease-in-out,ease-out),color .42s var(--ds-ease-in-out,ease-out),background .42s var(--ds-ease-in-out,ease-out),box-shadow .18s var(--ds-ease-in-out,ease-out),opacity .18s var(--ds-ease-in-out,ease-out)}
.balance-fab:hover{transform:scale(1.06);background:color-mix(in srgb,var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-base,#1b1b1c)) 76%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 34%,transparent),inset 0 -1px 1px color-mix(in srgb,#fff 10%,transparent),0 10px 26px rgba(0,0,0,.34)}
.balance-fab:active{transform:scale(.95)}
/* 金额偏长时（如 ¥1234.56）自动收一号字，免得 60px 圆里挤爆 */
.balance-fab--dense{font-size:11px;letter-spacing:-.03em}
/* ── 新版（timeline）收起态：竖排矩形小卡（2026-10-31） ─────────────────────
   用户要求「显示一个矩形 里面显示跟新版里一样的东西 动画也要在」。
   盖掉圆钮那套：圆形/居中单行 → 圆角矩形/竖排四段（余额、时段词、刻度条、今日）。
   宽度由内联 style 给（= fabSize），高度由内容撑开，所以不写死 height。
   border-radius 从 50% 收到 14px：60px 宽的圆形卡片放四行内容会显得像个药丸，
   而且四角要能容纳 15px 高的刻度条。 */
.balance-fab--rect{
  height:auto;padding:12px 9px 11px;border-radius:18px;
  flex-direction:column;align-items:stretch;justify-content:flex-start;gap:5px;
  font-size:17px;line-height:1;
  /* 中文在 9px 下字号落在亚像素里，笔画会发糊；11px 起字形才对齐（2026-10-31：
     「可以再大一点 让字体显示清楚」）。所以时段/今日两行全部提到 11px，
     容器宽度同步 112px，留够「空闲 剩 1d20h」「今日 ¥21.65」的整行宽度。 */
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
  /* ⚠️ 盖掉圆钮那套边缘光（2026-10-31：「外面那圈边框不要跟之前一样」）。
     圆钮的 inset 0 1px 0 #fff 26% 与 inset 0 -1px 1px #fff 8% 在 60px 圆里
     刚好读成玻璃高光，但拉成 81×148 的矩形后，两条 inset 会在内侧连成一整圈亮边，
     再叠上 border，看起来就是"内外两层描边"。矩形只要一条淡边 + 外投影。 */
  border:1px solid color-mix(in srgb,var(--dsw-alias-label-primary,#e6e6e8) 9%,transparent);
  box-shadow:0 4px 16px rgba(0,0,0,.24);
}
/* ⚠️ hover 也必须重写 box-shadow 和 border-color：.balance-fab:hover 里还有一整套
   inset 高光，选择器优先级相同（都是 0-2-0）而它写在文件更前，所以这里必须自己声明，
   否则鼠标一移上去那圈内亮边又回来了。 */
.balance-fab--rect:hover{
  transform:scale(1.03);
  border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#e6e6e8) 14%,transparent);
  box-shadow:0 6px 20px rgba(0,0,0,.3);
}
.balance-fab--rect:active{transform:scale(.97)}
/* 余额：17px 粗体，居中；宽度锁满以便逐位滚动格对齐 */
.balance-fab__value{
  display:flex;align-items:center;justify-content:center;
  font-size:17px;font-weight:600;line-height:20px;letter-spacing:-.02em;
  font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;
}
.balance-fab__value--low{color:var(--dsw-alias-state-error-primary,#d97706)}
/* 收起态矩形卡：余额那一行换成「充值」时同样只换配色，卡片结构与尺寸不变 */
.balance-fab__value--topup{color:var(--dsw-alias-state-error-primary,#e5484d);background:rgba(229,72,77,.15);border-radius:999px}
/* 时段词 + 剩余时长：一行两段，剩余时长用弱化色；11px 是中文清晰度的下限 */
.balance-fab__period{display:flex;align-items:baseline;justify-content:center;gap:4px;font-size:11px;line-height:13px;font-weight:600;letter-spacing:0;white-space:nowrap;opacity:.92}
/* ⚠️ 剩余时长必须显式给 color（2026-10-31：「这个剩余怎么带颜色 展开是啥颜色就是啥颜色」）。
   它嵌在 .balance-fab__period--offpeak/--peak 里，不写 color 就继承峰谷色 → "剩 1d20h" 跟着
   变绿/变红。展开态那边它走 .balance-footer__timeline-meta-item，是普通标签色，
   只有"空闲/高峰"两个字才带峰谷色。这里对齐同一个口径。 */
.balance-fab__remain{color:var(--dsw-alias-label-primary,#e8e8ea);font-weight:500;opacity:.68;font-variant-numeric:tabular-nums}
.balance-fab__period--peak{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-fab__period--offpeak{color:var(--dsw-alias-state-success-primary,#22c55e)}
/* 刻度条：复用展开态的 track，高度提到 16px（收起态指针要看得清） */
.balance-fab__track{display:block;width:100%;min-width:0}
.balance-fab__track .balance-footer__timeline-track{height:16px;border-radius:999px}
/* 今日行：「今日」二字常显 + 右边跟着金额/雾。
   gap 用 2px 把标签和金额贴住，读起来是一个整体。 */
.balance-fab__today{display:flex;align-items:center;justify-content:center;gap:2px;min-height:16px;font-size:11px;line-height:16px;opacity:.82}
.balance-fab__today--waiting{opacity:.85}
/* 「今日」二字：弱化一档，让金额仍是主体 */
.balance-fab__label{font-weight:600;opacity:.62;margin-right:2px}
/* ── 收起态的今日等待雾（2026-10-31 定稿）────────────────────────────────────
   结构 = 消耗行那套 5 颗亮芯光球，只把尺寸收到 56px。
   曾经换成展开态今日专用的「两层 radial 光团 + backdrop-filter 毛玻璃」，效果反而更差：
   那套是为浅色侧栏背景标的，光团靠背景透出来才是雾透；卡片底是纯深色，
   同样的结构只会得到一块灰白补丁（无亮芯、边界清楚、看不出在动）。
   深底上要的是「亮的东西在流动」，所以保留 orb 的白色内核。 */
/* 雾只占金额那一格（标签「今日」在它左边常显）—— 所以宽度收到 40px，
   和 ¥21.65 差不多宽，等待态与出值态的行宽不会跳。 */
.balance-fab__today-mist{display:block;width:40px;min-width:40px;flex:none}
.balance-fab__today--waiting .balance-usage-mist{
  width:40px;min-width:40px;max-width:40px;height:13px;min-height:13px;margin:0;
}
/* 光团在 13px 高度下重标：24×13、blur 2.2px、亮度提到 1.15（深底需要更亮的芯，
   展开态那套 brightness(.8) 是给浅色侧栏压对比用的）。 */
.balance-fab__today--waiting .balance-usage-mist__orb{
  width:24px;height:13px;margin-top:-6.5px;
  filter:blur(2.2px) brightness(1.15);opacity:.8;
}
.balance-fab__today-inner{display:inline-flex;align-items:baseline;justify-content:center;gap:1px;white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums}
.balance-fab__cur{flex:none}
/* 收起态今日的擦出（2026-10-31：「浮窗的今日加载动画也要有 从左到右显示出来」→
   「跟展开不一样啊 展开是没擦到的地方还是加载动效」）。
   结构与展开态同构：数字在 __body 里被 clip-path 揭开，未扫到的区域由上层的
   .balance-footer__today-reveal__mist 盖着（那层自带 --today-hole 遮罩挖洞动画）。
   ⚠️ position:relative 必须加在 __today-inner 上：mist 是 absolute inset:0，
   没有定位祖先它会铺到整张卡片上去。 */
.balance-fab__today-inner{position:relative}
.balance-fab__today-body{display:inline-flex;align-items:baseline;justify-content:center;gap:1px;white-space:nowrap;font-variant-numeric:tabular-nums}
.balance-fab__today-inner--enter .balance-fab__today-body{animation:balance-fab-today-wipe .26s cubic-bezier(.33,0,.67,1) both}
@keyframes balance-fab-today-wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
/* 雾层容器（2026-10-31：「这个动画容器位置有问题」）。
   ⚠️ 不要写死 height —— 它继承了 .balance-footer__today-reveal__mist 的 inset:0，
   一旦再给一个固定 height，CSS 会忽略 bottom、改成「贴 top 往下量 13px」，
   而 __today-inner 是 baseline 对齐的 inline-flex，数字的实际盒子并不从 top:0 开始，
   于是这层雾整体偏上、和数字错开。现在让它完全由 inset:0 撑满 inner，
   高度天然等于数字盒，位置就不用猜了。圆角保留，抄数字那一格的样子。 */
.balance-fab__today-wipe-mist{border-radius:3px;overflow:hidden;min-height:13px}
.balance-fab-dark{color:#fff;background:color-mix(in srgb,#e5484d 62%,transparent);border-color:color-mix(in srgb,#fff 22%,transparent)}
.balance-fab-dark:hover{background:color-mix(in srgb,#e5484d 78%,transparent)}
/* ── 消耗行 pill：规格逐条照抄 DSH 原生 StatsPills 的 .pill（iq1doa_pill）──
   圆角是 --dsw-radius-sm（小圆角矩形），不是 999px 胶囊；也不要加
   corner-shape:round —— 原生 hover/展开态就是这个小圆角背景，写成胶囊对不上。 */
.balance-usage-wrap{min-width:0;display:inline-flex;align-items:center}
.balance-usage-line{box-sizing:border-box;max-width:100%;color:var(--dsw-alias-label-tertiary,#9a9a9e);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);font-variant-numeric:tabular-nums;line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));white-space:nowrap;background:0 0;border:none;border-radius:var(--dsw-radius-sm);align-items:center;gap:6px;padding:1px 8px;display:inline-flex;cursor:pointer;height:calc(1lh + 2px)}
.balance-usage-line svg{flex:none;width:14px;height:14px}
.balance-usage-line:hover,.balance-usage-line[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-secondary,#b9b9bd)}
.balance-usage-label{text-overflow:ellipsis;min-width:0;overflow:hidden}
/* 金额那一段单独成类。**宽度必须恒定**：这段一变宽变窄，composer dock 那一行就重排，
   输入框会被顶得上下跳（2026-10-30 用户实测反馈）。
   真正的元凶不是「计算中」三个字，而是位数本身：toFixed(4) 下 0.4218 是 6 个数字位（57.58px）、
   69.2184 是 7 位（64.63px）、123.4567 是 8 位（71.66px），金额一涨就变宽。
   所以用 min-width 按最宽的 8 位兜住（1ch = 一个数字宽，随字号自动缩放），
   短金额右侧留白也不补前导零；pending 那侧另用不可见锚占同样的位。 */
/* 高度也必须锁死：inline-block 一旦带上 overflow:hidden，行盒会被撑高，
   数字就比「本会话消耗」高出两三个像素（2026-10-30 用户反馈「这个数字还变高了」）。
   所以宽高一起固定 —— inline-flex + align-items:center + height:1lh（= 继承的行高，
   跟随 DSH 字号设置走），待算与算完两态的高度完全一致。 */
.balance-usage-cost{white-space:nowrap;font-variant-numeric:tabular-nums;display:inline-flex;align-items:center;min-width:10.6ch;height:20px;height:1lh}
/* 拿不到分桶时的占位（4 秒兜底之后）：一条短横线，**不进逐位滚动结构**。
   滚格子按「小数点对齐」拆字符，遇到非数字会把它中间那个小数点单独留成一格，
   加上两侧空位就拼出 下划线-点-下划线 那种碎片（用户 2026-11-02 抓到过一瞬间）。
   这里给一点透明度，读起来是「算不出来」而不是「钱是 0」。 */
.balance-usage-dash{opacity:.62}
.balance-usage-cost--pending{opacity:1}
/* 智能体团队（Agent Teams）小圆片：只在 roster 里有人时才挂。
   高度 16px（行高 22px，纵向放得下、不会把整行撑高），字号 11px 跟随 DSH 的次要信息档；
   背景用很低的白（.06）—— 比胶囊的雾淡一档，读起来是"附注"而不是第二个数字。 */
.balance-usage-team{display:inline-flex;align-items:center;flex:none;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;background:rgba(255,255,255,.06);color:var(--dsw-alias-label-tertiary,#9a9a9e);font-size:11px;line-height:16px;white-space:nowrap}
/* ═══ 右下角小浮窗（2026-11-02 第十轮起，第十一轮按用户三轮反馈定形）═════
   用户第一轮原话：「把这段改成小浮窗显示在对话界面右下角 然后分列显示 上面显示本会话消耗文本
   下一列为今日消耗 并保留所有动画 因为当前因为需要预留加载胶囊 导致数字离得太远了」。
   第二轮原话：「只显示本会话的消耗 不要今日消耗 然后调小一点 太大了 我要的是第一列显示
   本会话消耗估算的字样 第二列显示消耗数字 保留动画」。
   第三轮（看到一行两列的截图后）：「说错了 是两行 不是两列 上面显示文本 下面显示数字 是我说错了 不好意思」。
   所以最终形态是**两行**：上行「本会话消耗估算」（说明文字，11px），下行金额（14px），
   两行都居中；没有图标、没有今日那一行；动效一个都不删（迷雾、开窗、逐位滚动）。
   ⚠️ 上一版的一行两列要「数字紧贴标签」，所以数字改成左对齐、开窗与雾也各配了一套
   「从左往右」的变体（balance-float-window-open / balance-float-mist-wipe）。竖排之后数字回到
   **居中**，这两套变体已删除 —— 基础规则的居中径向挖洞 + 中缝开窗在居中的数字上才是对的。
   ⚠️ 定位由 JS 量 composer dock 的矩形写进 style（见 UsageCostLine 的 floatBox），
   这里的 right/bottom 只是量不到时的兜底。收在 slot 里、**不 portal**：
   切到别的视图时 DSH 会给祖先挂 display:none，fixed 后代同样不生成盒子；
   portal 到 body 反而会浮在设置页上面。 */
/* 包裹层在 composer dock 里不该占位：卡片是 fixed、已经脱离文档流，但包裹层自己还是
   一个 inline-flex 盒子，会跟 dock 的 gap 一起在输入框下方挤出一格空隙。压成 0×0 并
   把指针事件关掉（卡片自己再开回来），视觉与排版都与「没有这个 slot」等价。 */
.balance-usage-wrap--float{display:block;width:0;height:0;overflow:visible;pointer-events:none}
/* **两行**（2026-11-02 第十一轮第四版：用户「说错了 是两行 不是两列 上面显示文本 下面显示数字」）：
   第一行文字「本会话消耗估算」（11px，次要色），第二行金额（14px）居中。
   卡片 42px 高 / 圆角 10px / 行间距 2px —— 两行比原来那版一行两列高一倍，字号才有地方放。
   ⚠️ 竖排时**卡片宽度不再由标签定死**（原来 width:calc(7em+2px) 是为了一行两列的列起点恒定），
   改回 width:auto：哪一行更宽由内容决定，两行都居中（align-items:center）。
   ⚠️ 数字那一行（团队圆片 + 金额）在 JSX 里已经被包成 .balance-float__value-row ——
   flex-direction:column 会把**直接子节点**各拆一行，不包的话圆片和金额会竖成两行。 */
.balance-float{
  box-sizing:border-box;position:fixed;right:16px;bottom:16px;z-index:70;pointer-events:auto;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
  height:auto;min-height:42px;padding:4px 12px;border-radius:10px;
  font-size:14px;line-height:calc(18px + var(--dsh-content-font-delta-secondary,0px));
  max-width:none;
  background:var(--dsw-specific-sidebar-fill,rgba(27,27,28,.92));
  box-shadow:0 6px 18px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.05);
  color:var(--dsw-alias-label-tertiary,#9a9a9e);
  -webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);
  /* ⚠️ 内联写 transition 会把整条覆盖掉（transition 不支持合并），所以淡出用的
     opacity 过渡只能加在这条 CSS 里（2026-11-03 用户：「隐藏的时候淡出」）。 */
  transition:box-shadow .16s linear,opacity .18s ease}
/* 位置滑动：收起/展开侧边栏时输入卡片变宽，卡片要跟着平移 —— 直接落位就是「闪过去」，
   换成 150ms 的 left/bottom 过渡（2026-11-03 用户：「能不能添加滑动动画」）。
   ⚠️ 只在「视口宽没变、位置却变了」（= DSH 内部布局变化）时挂这个类。窗口 resize 过程里
   必须摘掉 —— 挂着的话卡片滞后于窗口边缘，拖动时像被橡皮筋拽着。判定在 measure 里。
   ⚠️ 这里必须把 box-shadow / opacity 两条原样抄回来：transition 不支持合并，只写 left/bottom
   会把基础规则那两条覆盖掉（hover 阴影与窄窗淡出都会变成硬切）。 */
.balance-float--slide{
  transition:left .15s cubic-bezier(.2,.85,.3,1),bottom .15s cubic-bezier(.2,.85,.3,1),
    box-shadow .16s linear,opacity .18s ease}
/* ⚠️ hover 必须**自己重写 background**：基础规则 .balance-usage-line:hover 的
   rgba(127,127,127,.12) 是半透明底（那是给内联 pill 用的），压在卡片上会让实底变透明、
   露出后面的聊天内容。反馈交给 box-shadow 与文字色，底始终保持不透明。 */
.balance-float:hover,.balance-float[aria-expanded="true"]{
  background:var(--dsw-specific-sidebar-fill,rgba(27,27,28,.92));
  box-shadow:0 8px 22px rgba(0,0,0,.48),inset 0 0 0 1px rgba(255,255,255,.09)}
/* 入场：**从对话框（输入卡片）里升出来**（2026-11-02 用户：「出现方式 从对话框里出来」）。
   底边钉住（transform-origin:50% 100%），先压扁再长回原高 + 淡入 —— 读起来就是从输入框边沿钻出来，
   而不是凭空淡入。只演一次（模块级 floatEnterPlayed），演完由 JS 摘掉这个类：
   常驻节点绝不带 clip-path / will-change（会让小字号发虚）。 */
@keyframes balance-float-emerge{
  0%{opacity:0;transform:translateY(14px) scaleY(.62)}
  55%{opacity:1}
  100%{opacity:1;transform:none}
}
.balance-float--enter{animation:balance-float-emerge .28s cubic-bezier(.2,.85,.3,1) both;transform-origin:50% 100%}
/* 第一行：说明文字。两行竖排后**不许再定宽**（定宽就会在窄金额时把卡片撑成两边留白），
   只保留不换行 + 超长省略 —— 卡片的宽度由两行里更宽的那一行决定。 */
.balance-float__label{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:14px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
/* 第二行：团队圆片 + 金额。圆片与金额之间 6px，整行在卡片里居中。
   ⚠️ **高度必须钉死成 1lh**（2026-11-02 第二十一轮：「切到正在运行的对话，加载完之后小浮窗轻微上移几格」）。
   卡片是 bottom 钉在输入卡片底边上的，**任何一行变高都会把整张卡片往上顶**：
   两种状态的内容不是同一套 DOM（等待态是 height:1lh 的胶囊，出数态是
   dghost + dout + din 三件套的滚格子），只要它们量出来差 1px，卡片就长高 1px、上移 1px。
   钉死这一行之后，里面换成什么都不会影响卡片总高（多出来的部分被行高裁掉/居中吸收）。 */
.balance-float__value-row{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:1lh;transition:opacity .2s linear}
/* 慢加载提示 —— **独立的一颗小气泡**，贴在主卡片正上方（2026-11-24 用户：
   「可以单独显示一个小浮窗」）。
   为什么不塞进卡片：卡片是 bottom 钉在输入卡片底边上的，内部多一行会让它整体长高、
   上面两行跟着上跳；而且那是"内容变多"，不是"另给一个提示"。
   放在正上方而不是下方 —— 下方就是输入框，压上去比往上飘更难受。
   定位靠 .balance-float 自己（position:fixed 即包含块）的 bottom:100% + 6px，
   完全跟随主卡片的移动，不需要再算一遍坐标。
   ⚠️ 外层铺满卡片宽度只为了居中，真正的胶囊在内层 <b> 上（宽度按文字自适应，
   提示才 73.5px，比卡片窄，看着才像"另一个小浮窗"）。
   ⚠️ 绝不用 transform 做居中/位移：小字号走 GPU 纹理会发虚（2026-10-31 的教训）。 */
/* 进出场：淡入 + 从下往上浮 5px（消失时反向沉下去）。
   2026-11-24 用户：「提示消失没有动画了 并且添加消失和显现来明示用户」。
   ⚠️ 消失本来是有过渡的，坏在文字被一起清空了 —— opacity 刚开始降、字已经没了，
   看着就是硬切。所以文字必须**常驻**，只靠这个类开关透明度。
   ⚠️ 静止态刻意写 transform:none 而不是 translateY(0)：translateY(0) 也算 transform，
   会让这块独立成合成层，10.5px 中文在 GPU 纹理里会发虚（2026-10-31 的老坑）。
   none ↔ translateY 之间浏览器按 identity 插值，过渡照样成立。
   ⚠️ 水平居中靠 flex（justify-content:center），不许用 translateX 硬拽。 */
.balance-float__slow-tip{position:absolute;bottom:100%;left:0;right:0;margin-bottom:6px;display:flex;justify-content:center;opacity:0;transform:translateY(5px);pointer-events:none;transition:opacity .2s ease,transform .24s cubic-bezier(.22,.72,.28,1)}
.balance-float--slow .balance-float__slow-tip{opacity:1;transform:none}
.balance-float__slow-tip>b{display:block;padding:3px 9px;border-radius:999px;font-size:10.5px;line-height:13px;font-weight:400;color:var(--dsw-alias-label-tertiary,#9a9a9e);white-space:nowrap;background:var(--dsw-specific-sidebar-fill,rgba(27,27,28,.92));box-shadow:0 4px 12px rgba(0,0,0,.34),inset 0 0 0 1px rgba(255,255,255,.05)}
/* 金额那一格：预留 **9ch** 兜住等待态那颗加载胶囊（2026-11-02 用户：「是不是可以让加载胶囊长一点了」）。
   实测 14px 字下 1ch ≈ 8.21px → 6.4ch 只有 52.5px，在 101px 宽的卡片里显得又短又胖；
   9ch ≈ 73.9px，正好和上面那行「本会话消耗估算」（77px）等宽对齐 ——
   再长就会超过标签、把卡片撑宽，数字到达那一刻卡片会**变窄**（跳一下），所以 9ch 是上限附近。
   ⚠️ 三处必须同值：cost / reveal / body，只改一处的话等待态与出数态宽度不一致。 */
.balance-float .balance-usage-cost{min-width:9ch;height:1lh}
/* ⚠️ 三层都要压一遍：cost / reveal / mist 基础规则各自带 min-width:10.6ch，
   只压最外层的话里面那层照样把卡片撑到 10.6ch（约 87px），"调小"等于没做。
   两行竖排后**保持居中**（上一版一行两列时才改成 flex-start），开窗与雾的挖洞都回到基础规则，
   不再需要 balance-float-window-open / balance-float-mist-wipe 那两套「从左往右」的变体。 */
.balance-float .balance-usage-reveal{justify-content:center;min-width:9ch}
.balance-float .balance-usage-reveal__body{min-width:9ch;justify-content:center}
.balance-float .balance-usage-mist{min-width:0}
/* 14px 字 / 18px 行高仍然比原来的 22px 内联 pill 矮，光球要按新尺寸重标定：5 团 52×26、
   blur 4.2px 塞进 18px 行会被裁成灰板。团队圆片放到 16px/11px，跟这一行对齐。
   ⚠️ **margin-top 必须跟着写死**（2026-11-02：「里面的光圈好像整体靠上」）。光球的垂直居中是
   top:50% 加 margin-top:calc(var(--oh)/-2)，而 --oh 由 :nth-child() 那几条各自给 26/30/22/28/24px ——
   只改 height 不改 margin-top，每条光球就按**旧的**半高往上顶 3~5px，整体看着偏上半格。
   收起态那颗 13px 胶囊的重标定（.balance-fab__today--waiting）当年也是这么写的（margin-top:-6.5px），
   这里同理：20px 高 → -10px。 */
.balance-float .balance-usage-mist__orb{width:44px;height:20px;margin-top:-10px;filter:blur(3.6px)}
.balance-float .balance-usage-team{height:16px;padding:0 5px;font-size:11px;line-height:16px}
@media (prefers-reduced-motion:reduce){
  .balance-float .balance-usage-reveal--enter .balance-usage-reveal__body{animation:none;clip-path:none}
  .balance-float .balance-usage-reveal--enter .balance-usage-reveal__mist{animation:none}
}
/* 待算时**什么都不画**：既没有「计算中」，也没有循环白条。
   用户 2026-10-30 的原话是「为什么会扫两遍，如果没扫到就让他空着就行了」——
   循环那道和擦出那道叠在一起就是两遍。现在只留擦出这一遍。 */
/* 数字出场＝被光条擦出来（2026-10-30 用户要「光条滑过的地方开始显示数字 就跟窗户一样」）：
   外层 clip-path 从左往右展开，边界正好压住光条，所以看上去是光条把数字一格一格擦亮；
   ::after 那颗光条与 boundary 用同一条 balance-wipe-head 曲线，二者永远同步，
   拉到右端时外层已全开、光条也淡出，收尾干净。只播一次（both），数字变了也不重播。 */
/* 时长从 .58s 收到 .34s：用户 2026-10-30 反馈「速度太慢了，点进会话会停顿 0.5 秒左右」。
   0.34s 刚好够看清"光条擦过去"，又不至于让人等。白条那份 balance-wipe-head 不动 ——
   它和指针入场同源，selftest 会核对二者时长一致。 */
/* 「计算中…」模式下数据到手用淡入，不放光条（两种加载语言不混用）。 */
.balance-usage-fade{position:relative;display:inline-flex;align-items:center;height:20px;height:1lh;animation:balance-usage-fade-in .2s ease-out both}
@keyframes balance-usage-fade-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){
  .balance-usage-fade{animation:none}
}
/* 「计算中…」的三个点逐颗跳动（设置里 usageLoadingStyle 选 "text" 时才用）。
   文字本身不动，只有省略号在闪，这是最不打扰的一种「还在算」的信号。
   ⚠️ 点必须拆成三个独立 span，单个 "…"（U+2026）是一个字，没法分段做动画。 */
/* 高度必须和其它状态统一成 1lh（20px 档），**不能是 18px**：
   user 2026-10-31「1017 上下微动跳动」—— composer dock 那一行的高度取决于本插件行的
   最高子元素，等待态 calc 只有 18px、数字态 reveal/mist 是 1lh≈20px，于是每次在
   「计算中」和数字之间切换，整行就矮一下高一下，上面那排（模型名 / context 1017 / High）
   跟着上下跳 2px。加载态和结果态的高度必须完全一致，高度差一律不许出现在这一行里。
   圆角胶囊在 20px 下反而更接近官方 pill 的比例。 */
.balance-usage-calc{display:inline-flex;align-items:center;height:20px;height:1lh;padding:0 8px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.06))}
.balance-usage-calc__dots{display:inline-flex;margin-left:1px}
.balance-usage-calc__dot{animation:balance-dot-blink 1.2s ease-in-out infinite}
.balance-usage-calc__dot:nth-child(2){animation-delay:.15s}
.balance-usage-calc__dot:nth-child(3){animation-delay:.3s}
@keyframes balance-dot-blink{0%,70%,100%{opacity:.22}35%{opacity:1}}
@media (prefers-reduced-motion:reduce){
  .balance-usage-calc__dot{animation:none;opacity:.75}
}
/* 消耗行两段式动效（2026-10-31 用户定稿）。
   ① 等待＝「Siri 那种一团光在容器里游动」（用户：「就跟siri一样的动画 然后填充满余额栏」）。
      做法：把容器当画框（overflow:hidden + 胶囊圆角），里面放 4 团超大的模糊径向光，
      各自用不同的周期 / 延迟 / 路径在框内横向游走 + 上下起伏 + 缩放呼吸。
      光团交叠处更亮、被圆角裁掉边缘 —— 这就是 Siri 那种「液体能量」观感的来源。
      关键三点，少一个就不像：**铺满整条栏**（光团宽度 40–64px，容器本身 100%）、
      **边缘糊开**（radial-gradient 收尾 + blur 3.5px，不能是实心圆）、
      **四团不同步**（同期同相会变成整齐的呼吸灯）。
      之前的「9 颗小粒子」方案作废：1–2px 的点在深色底上根本看不出在动。
   ② 到手＝白光从左往右扫过把数字擦出来，见下方 .balance-usage-reveal。
   只播一次（key 绑 sessionId），之后数值变动仍走内层逐位滚动，两套动效分开。 */
/* ⚠️ 这里**不许再挂矩形 linear-gradient 遮罩**（2026-10-31：「我怎么感觉左侧的半圆颜色有问题」）。
   原来同时有 border-radius:999px（胶囊圆弧）和
   mask-image:linear-gradient(90deg,transparent 0,#000 13%,#000 87%,transparent 100%)
   —— 遮罩是**矩形**的，不跟随圆角：它在左端 13% 处划出一道竖直的透明度跃变，
   和圆弧边缘完全对不上，于是左半圆被从中切一刀，一半比右边暗、还能看见那条竖线。
   实测截图对比：带遮罩的左侧暗一块、无遮罩是均匀的胶囊弧。
   胶囊形状交给 border-radius + overflow:hidden；两端柔和度由 ::before 的椭圆底光
   （边缘收到 .04 透明度）和光团自身的 radial-gradient 收尾负责，不需要矩形渐隐。 */
/* 玻璃底（2026-10-31 三轮：「本会话消耗的加载动画的毛玻璃颜色有点深」
   →「灰色部分太黑了 导致动效看起来不是很明显」
   →「这有点太显眼了 发白了都」）。
   第一版这条胶囊**完全没有底色**，只有一层最外圈 .04 的白光，灰色部分压到 #232324
   —— 和 composer 底**同一个色**，光团飞过两端时整条像融进背景、看不出是个容器。
   第二版把底色拉到 .20 补"体"，结果过头了：整条胶囊变成一块亮白砖，压在灰字旁边太抢眼。
   现在取中：底色 .07（有"体"但明显是灰玻璃），底光 .13/.08/.04（负责渐变），
   同时把**光团自己的白**收一档 —— 渐变核心 .99→.74、泛光 box-shadow .22/.10→.15/.065，
   雾膜再薄一档，底下的"光在玻璃里"才透得出来（第四轮「最顶上那一层蒙版可以稍微透一点」）。
   ⚠️ 收光团而不是只收底色，是这轮的关键：胶囊只有 65px 宽、5 团 40~64px 的光团几乎铺满，
   screen 混合后**整条都被光斑盖住**，此时底色再暗也压不住白。实测（同位置测胶囊区）：
     无底色 .24/.12/.04         p10 85  p50 115  p90 148
     .20   .12/.07/.03         p10 109 p50 131 p90 160   ← 第二版，整条发白
     .08   .14/.08/.04 球.84    p10 70  p50 117  p90 154   ← 第三版
     .07   .13/.08/.04 球.74    p10 66  p50 106  p90 140   ← 采用，雾膜再薄一档
   抬亮度靠**底色**、不能靠**底光**（底光是径向的，越强越把整条抹平）；
   但**降低白感必须同时收光团**，只降底色会让亮芯反而更扎眼。
   只动静态颜色，**光团几何 / 周期 / 缓动 / 相位一个字节都没碰**。
   ⚠️ 今日等待胶囊走 .balance-footer__today-wait .balance-usage-mist（.03 底色 + 自己那套光团），
   选择器权重更高，写在前面也照样生效，所以今日那格不受这条影响。 */
.balance-usage-mist{position:relative;display:block;width:100%;min-width:10.6ch;height:20px;height:1lh;overflow:hidden;border-radius:999px;corner-shape:round;background:rgba(255,255,255,.07);animation:balance-siri-pulse 1.9s ease-in-out infinite}
/* 底光：保证任何时刻整条栏都有光，不留黑缝（只有游动的光团时，间隙处会断开成一截一截）。
   强度必须比底色低一档 —— 它的作用是让玻璃有渐变，不是给玻璃上色。 */
.balance-usage-mist::before{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(ellipse at 50% 50%,rgba(255,255,255,.13) 0%,rgba(255,255,255,.08) 58%,rgba(255,255,255,.04) 100%);animation:balance-siri-base 2.7s ease-in-out infinite}
@keyframes balance-siri-base{0%,100%{opacity:.6}50%{opacity:1}}
/* 泛光来自三层叠加：radial-gradient 从纯白起手（0% 处 .99）、blur 把边缘彻底化开、
   再挂一圈 box-shadow 做大范围外发光。brightness 1.3 把整体顶亮一档，
   否则 mix-blend-mode:screen 在深底上会显得发灰（2026-10-31 用户：「白色部分能不能亮一点 泛光的感觉」）。 */
.balance-usage-mist__orb{position:absolute;top:50%;left:-14%;width:var(--ow,52px);height:var(--oh,26px);margin-top:calc(var(--oh,26px) / -2);background:radial-gradient(closest-side,rgba(255,255,255,.74) 0%,rgba(255,255,255,.56) 26%,rgba(255,255,255,.30) 48%,rgba(255,255,255,.12) 68%,rgba(255,255,255,.02) 82%,rgba(255,255,255,0) 92%);box-shadow:0 0 14px 5px rgba(255,255,255,.15),0 0 30px 10px rgba(255,255,255,.065);filter:blur(4.2px) brightness(1.3);mix-blend-mode:screen;border-radius:52% 48% 55% 45%}
.balance-usage-mist__orb:nth-child(1){animation:balance-siri-a 2.6s cubic-bezier(.45,.05,.55,.95) infinite alternate}
.balance-usage-mist__orb:nth-child(2){animation:balance-siri-b 3.4s cubic-bezier(.4,.1,.6,.9) infinite alternate;animation-delay:-.7s;--ow:58px;--oh:30px;opacity:.85}
.balance-usage-mist__orb:nth-child(3){animation:balance-siri-c 2.1s cubic-bezier(.5,0,.5,1) infinite alternate;animation-delay:-1.5s;--ow:40px;--oh:22px}
.balance-usage-mist__orb:nth-child(4){animation:balance-siri-a 3.9s cubic-bezier(.4,.1,.6,.9) infinite alternate-reverse;animation-delay:-2.2s;--ow:64px;--oh:28px;opacity:.7}
.balance-usage-mist__orb:nth-child(5){animation:balance-siri-b 2.9s cubic-bezier(.42,.05,.58,.95) infinite alternate;animation-delay:-1.9s;--ow:44px;--oh:24px;opacity:.8}
/* 本会话消耗胶囊的透明度对齐「今日」那颗（2026-10-31 第九轮：「这个透明的就刚刚好 改到本会话的动画透明度」）。
   用户拿今日等待胶囊当标尺 —— 同样在 #232324 上，本会话那条明显更白更实。
   实测（动画冻结、4× 像素、取胶囊盒内）：今日 peakΔ 92.1 / meanΔ 43.9；本会话 peakΔ 123.0 / meanΔ 75.4。
   把三处白色 alpha 统一乘 0.55 后：peakΔ 77.1 / meanΔ 43.9 —— 平均亮度与今日那颗完全对齐，
   亮芯只低一档（今日那颗的亮芯本来也是自己那一套 blur 光团，不必逐像素相同）。
   ⚠️ 用 .balance-usage-cost 限定范围，**不能改 base 的 .balance-usage-mist / __orb**：
   那条 base 还被收起态浮窗那颗今日胶囊（13px 高、深卡片底）用着，那边是特意调亮的
   （brightness 1.15 + 24×13 的芯），跟着一起压暗就丢了「深底上亮的东西在流动」。
   设置卡片里的样式预览同属「本会话消耗」，一起压，预览才不会骗人。
   ⚠️ 光团那几条 alpha 在 0.55 之上**再乘了 0.8**（2026-10-31 第十三轮）：X 左移之后有更多光团面积
   留在胶囊里，实测平均亮度 46.3 → 54.8（+18%）、峰值 109.4 → 124.1。乘 0.8 后回到 47.1 / 110.7，
   和原来的 46.3 / 109.4 持平 —— 这一轮只许修位置，亮度必须保持用户已经确认过的那一档。
   光团几何 / 周期 / 缓动 / 相位 / mix-blend-mode 全未动。
   ⚠️ 2026-11-02 第十一轮第四版（用户：「感觉本会话的消耗的雾是不是有点太雾了 透明度改成跟今日消耗差不多试试看」）：
   上一版只对齐了**平均亮度**，可「雾」的观感取决于**最暗那一片有多亮** —— 本会话那颗的底色(.038)+底光(.072)
   把整个胶囊灌成一块均匀的灰，p10（最暗那一片）24.5、p98（亮芯）72.7，动态范围只有 3 倍；
   今日那颗是「暗胶囊 + 一团亮芯」，p10 15.5 / p98 179.7，动态范围 11 倍。同样是「平均差不多」，
   前者读起来就是一层雾，后者读起来是一道光。
   所以这一版按**分位数**重标定（.audit/probe-fog-luminance.mjs，4 相位 × 4× 像素，量胶囊盒内相对底色的亮度增量）：
   底色 .038→.028、底光 .072/.044/.022→.026/.013/.003、光团 .328/.248/.136/.053/.01→.48/.33/.16/.048/.009
   （**亮芯提亮、外圈收窄**：雾感来自外圈那层半透明灰，不是来自中心那点光）、外发光 .066/.029→.04/.016。
   实测 p10 24.5→15.7（今日 15.5）、p50 42.5→39.5（今日 38.7）、p98 72.7→80.5。
   即：最暗处与中间调已经和今日那颗对齐，中心仍是一团**会流动**的光（mix-blend-mode:screen 保留）。 */
.balance-usage-cost .balance-usage-mist,.balance-settings__preview-stage .balance-usage-mist{background:rgba(255,255,255,.028)}
.balance-usage-cost .balance-usage-mist::before,.balance-settings__preview-stage .balance-usage-mist::before{background:radial-gradient(ellipse at 50% 50%,rgba(255,255,255,.026) 0%,rgba(255,255,255,.013) 58%,rgba(255,255,255,.003) 100%)}
.balance-usage-cost .balance-usage-mist__orb,.balance-settings__preview-stage .balance-usage-mist__orb{background:radial-gradient(closest-side,rgba(255,255,255,.48) 0%,rgba(255,255,255,.33) 26%,rgba(255,255,255,.16) 48%,rgba(255,255,255,.048) 68%,rgba(255,255,255,.009) 82%,rgba(255,255,255,0) 92%);box-shadow:0 0 14px 5px rgba(255,255,255,.04),0 0 30px 10px rgba(255,255,255,.016)}
@keyframes balance-siri-pulse{0%,100%{opacity:.84}50%{opacity:1}}
/* 光团的走位：**左右之外必须有上下与形变**（2026-10-31 第十二轮：「这个加载框够大了吧 能不能让光圈不只是左右晃」）。
   原来三条 keyframes 的 X 位移是 Y 的 15~25 倍（a 的 X 到 235%、Y 只有 ±11%），而 Y 的百分比
   是按**元素自身高度**算的 —— 26px 的光团 ±11% 只有 ±2.9px，被 20px 高的胶囊裁掉上下缘之后
   根本看不出来，于是整条读起来就是一条横线在平移。
   所以 Y 放到 ±18~20%（约 ±5px），scale 拆成双值（sy .76~1.34，做出"涨起来/缩回去"的呼吸），
   再加 rotate ±14deg（椭圆光团一斜，轮廓就变）—— 横向照旧流动，纵向有了涌起来的体积感。
   ⚠️ 光团还要**两端对称**（2026-10-31 第十三轮：「我怎么感觉光圈全都靠左一点」）：原来右侧那条
   关键帧停在 235%，光团早飞出胶囊外，只有左边的停留看得见，于是亮芯大量时间贴在某一端边缘。
   实测 65.8px 胶囊、26 帧取样：亮芯横向中位在 67% 宽处，两端亮度 3.4% / 9.1% —— 一头明显更空。
   现在三个关键帧的 X **各自 -60**（每条跨度不变，只是整体左移），亮芯中位回到 55%、两端 7.2% / 6.2%。
   周期（2.6/3.4/2.1/3.9/2.9s）、缓动、方向和相位延迟全部没动。 */
@keyframes balance-siri-a{0%{transform:translate(-60%,14%) scale(.92,.8) rotate(-9deg);border-radius:52% 48% 55% 45%}50%{transform:translate(55%,-18%) scale(1.14,1.34) rotate(9deg);border-radius:45% 55% 42% 58%}100%{transform:translate(175%,13%) scale(.94,.76) rotate(-13deg);border-radius:58% 42% 50% 50%}}
@keyframes balance-siri-b{0%{transform:translate(115%,-13%) scale(1.02,.92) rotate(10deg);border-radius:47% 53% 58% 42%}50%{transform:translate(30%,7%) scale(.94,1.18) rotate(-8deg);border-radius:56% 44% 46% 54%}100%{transform:translate(-60%,18%) scale(.88,.8) rotate(13deg);border-radius:50% 50% 43% 57%}}
@keyframes balance-siri-c{0%{transform:translate(-5%,-16%) scale(.8,.86) rotate(-14deg);border-radius:60% 40% 52% 48%}50%{transform:translate(135%,20%) scale(1.26,1.1) rotate(13deg);border-radius:44% 56% 40% 60%}100%{transform:translate(25%,9%) scale(.96,.8) rotate(-7deg);border-radius:53% 47% 57% 43%}}
@media (prefers-reduced-motion:reduce){
  .balance-usage-mist{animation:none}
  .balance-usage-mist__orb{animation:none;transform:translate(40%,0) scale(1);opacity:.55}
  .balance-usage-mist__orb:nth-child(n+2){display:none}
}
/* 数字出场＝开窗（2026-10-31 用户第三次定稿：「是从中间往两边打开 跟开窗一样 你现在这样太丑了」）。
   前两版都被否，原因记在这里别再走回头路：
     ✗ 第一版「白光从左往右扫过」—— 一根白色竖条横穿，用户：「不要那个白色的竖条了」；
     ✗ 第二版「中心光团绽开 + 数字过曝回落」—— 模糊圆光叠在胶囊里发糊，用户：「太丑了」。
   所以这一版**只留几何动作，不留任何发光物**：两扇窗从正中同时向两侧滑开，数字跟着露出来。
   - clip-path 左右对称，从中缝 inset(0 50% 0 50%) 起步、满宽收尾（-4px 让最右侧字符不被切边）；
   - 曲线 **cubic-bezier(.33,0,.67,1)**（2026-10-31 第十四轮换的近匀速）。原文是 (.2,.86,.24,1)
     「起步快、尾巴稳」，那时窗只开过数字那么宽，快起步还能读成「被推开」；现在窗钉成整颗胶囊、
     数字只占中段 79%，那条曲线 140ms 就走到 72%，数字在头 90ms 里就全露完了，剩下的行程
     只剩两侧空光在动 —— 用户反馈「展开时的动画被吞了」就是这个。换成近匀速后，数字要走到
     79% 的行程 ≈ 时序的 79%（220ms）才露全，最后 60ms 收掉两侧的光，整段都看得见在动。
     和今日那条擦出用的是同一条曲线，两处手感统一；
   - 时长 .28s，比第一版的 .22s 慢一档 —— 开窗这个动作需要看得清，扫过才需要快。
   ⚠️ 只在**数据到手那一刻**挂载（key 绑 sessionId），所以只开一次；
   之后的数值变动走内层逐位滚动，两套动效分开。
   ⚠️ keyframes 独立命名，**不复用 balance-calc-reveal**（那个是横扫、且被
   余额行的 .balance-footer__reveal-sweep 共用），两者互不干扰。 */
/* ⚠️ 容器自己要有 min-width（2026-10-31 第十八轮）：等待态它里面只有 __mist 一团光、
   没有 __body，宽度会塌成 padding（8px）→ 加载胶囊消失。钉成 10.6ch（content-box，
   加两侧 padding、抵掉负 margin 后外观宽 = 10.6ch + 8px，和数字态一致）。
   10.6ch 是量出来的（2026-11-01 用户：「最少要显示到 0.01，小数点左右最多 5 位」
   「但是可以比如说 1011.11」先定了 formatCostText 的位数，随后「最起码可以容纳 6-7 个
   数字位置」再定宽度）。headless Edge 实测内宽：5 字符 54.53px、6 字符（1011.11）69.78px、
   7 位数字（12345.67）77.41px、8 位数字（123456.78）85.03px。10.6ch = 80.8px 兜到 7 位
   数字，等待态与出数态宽度完全一致（80.8 = 80.8）；8 位数字才溢出一档（85.03），而
   formatCostText 的输出最多 7 位数字（≥10000 时 5 位整数 + 2 位小数），实际到不了。
   ⚠️ 别再用 toFixed(4) 那种 10 字符串：内宽 92.66px，比这里宽 12px，数字会被挤到胶囊
   右半边（用户原话「数字怎么靠右了」）。 */
.balance-usage-reveal{position:relative;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;height:20px;height:1lh;padding:0 4px;margin:0 -4px;min-width:10.6ch}
/* 底层：加载态那团光，用 mask 在**正中间挖一个椭圆洞**并随开窗扩大。
   数字在洞里显出来，光留在两侧 —— 这就是用户要的「没展开到的地方还是加载动画」，
   而数字背后是干净的（洞与数字同步扩大，光不会透到字缝里）。
   洞的边缘走 58%→100% 的渐变，所以边界是柔的，不会像 clip 那样切出一条直线。
   ⚠️ inset 是 0 4px 不是 0：容器上下左右各有 4px padding（给 clip 出血用），
   而加载态那颗胶囊的宽度不含这 8px。写成 inset:0 会让揭幕这颗胶囊比加载态宽 8px，
   出数那一瞬间整颗胶囊"胖一圈"—— 和「展开量不许随数字变」是同一个诉求。
   ⚠️ 为什么用 mask 而不是两片元素拼接：两片必须 overflow:hidden 才不互相盖住，
   而一旦裁切，胶囊的圆角就被切成直角，接缝处还会出现一条硬边（三版都试过，全丑）。
   ⚠️ --balance-hole 必须用 @property 注册成 <percentage> 才能被动画插值，否则 keyframes 里
   的百分比是离散跳变（0% 到 86% 一帧完成，等于没有动画）。
   ⚠️ 上面那句注释**必须留在这一个注释块里**：2026-10-31 第十四轮我在 0 4px 那句后面多写了一个
   注释结束符，把后面两段甩到注释外面，于是这条 @property 被 CSS 解析器当成非法规则整条丢掉 ——
   --balance-hole 退回未注册状态，洞改成离散跳变，动画看起来就是"被吞了"。 */
@property --balance-hole{syntax:"<percentage>";inherits:false;initial-value:0%}
.balance-usage-reveal__mist{position:absolute;inset:0 4px;display:block;pointer-events:none;--balance-hole:86%;-webkit-mask-image:radial-gradient(ellipse var(--balance-hole) 260% at 50% 50%,transparent 58%,#000 100%);mask-image:radial-gradient(ellipse var(--balance-hole) 260% at 50% 50%,transparent 58%,#000 100%)}
.balance-usage-reveal__mist .balance-usage-mist{width:100%;min-width:0;height:100%}
/* ⚠️ 等待态：洞钉在 0%，也就是遮罩整块不透明＝雾全可见。
   它和揭幕态是**同一个节点**（2026-10-31 第十八轮，用户：「不重播的意思是开始展开的时候
   没有被触及到的区域继续播放动画 而不是重头开始播放」）—— 出数那一帧只是把这个类摘掉、
   加挂 --enter 的开窗动画，里面 5 团光球的 keyframes 一次都没有重跑过，
   所以没被洞扫到的地方，光是接着原来那口气继续流的。 */
.balance-usage-reveal__mist--wait{--balance-hole:0%}
@keyframes balance-mist-hole{0%{--balance-hole:0%}100%{--balance-hole:86%}}
/* 上层：数字本体，clip-path 从中缝向两侧打开 —— 「开窗」这个动作只发生在这一层。
   ⚠️ 这一层必须**宽度恒定**（2026-10-31 第十四轮：「展开动画要应用到整个胶囊，
   不是数字多长展开量就多长」）。原来它是 inline-flex 跟着数字走，于是胶囊和窗都只有数字那么宽：
   数字短（¥0.1234）窗就窄、数字长窗就宽，同一段 .28s 里走过的距离每次都不一样，读起来
   像是"胶囊被数字撑大"。现在钉 min-width:10.6ch（就是加载态那颗 .balance-usage-mist 的
   min-width），窗永远开过整颗胶囊，数字居中待在里头 —— 顺带消掉了「加载态 66px、出数后变窄」
   那次宽度跳变。（≈ 在第十六轮被挪回 __body 里、跟着开窗一起显形，所以宽度预算要把它算进去：
   ≈ + ¥ + 最多 7 位数字（formatCostText 在 ≥10 时收成 2 位小数、≥10000 收成 1 位）
   实测 69px 内容宽 < 10.6ch（≈74.6px），窗仍覆盖整颗胶囊。改宽度口径前先重量这一条。）
   box-sizing 必须显式写（DSH 页面没有全局 border-box）。 */
.balance-usage-reveal__body{position:relative;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:10.6ch;height:20px;height:1lh}
@keyframes balance-window-open{0%{clip-path:inset(0 50% 0 50%)}100%{clip-path:inset(0 -4px 0 -4px)}}
/* ⚠️ 两条 animation **只在 --enter 这一档上声明**（2026-10-31 第十五轮：
   「这个动画的逻辑也跟今日消耗的逻辑一样 不要在触发展开的动画时 动画重头播放」）。
   原来它们写在元素自身规则里，于是只要节点是新建的（折叠/展开侧栏让组件重挂、mist 分支
   来回切、DSH 重渲染 composer），CSS 动画就从 0 秒重放一次 —— 用户看到的就是"开窗又重头演"。
   今日那条擦出就是这么治的：闸门类 + 模块级台账（animOnce/animRead/animWrite），
   台账在模块级，页面刷新才清空，折叠展开不重新求值、台账还在 → 不再播。
   这里同样：只有台账允许的那一次渲染才挂 --enter；播完就摘（声明整个消失，节点不动，
   落在与动画终点完全一致的静止态 —— mist 洞开到底 86%、body 不裁切）。 */
.balance-usage-reveal--enter .balance-usage-reveal__mist{animation:balance-mist-hole .28s cubic-bezier(.33,0,.67,1) both}
.balance-usage-reveal--enter .balance-usage-reveal__body{animation:balance-window-open .28s cubic-bezier(.33,0,.67,1) both}
@media (prefers-reduced-motion:reduce){
  .balance-usage-reveal--enter .balance-usage-reveal__body,
  .balance-usage-reveal__body{animation:none;clip-path:none}
  /* ⚠️ 只隐藏揭幕态的那层光（它存在的意义就是"扫过时还留着的加载动画"）。
     等待态（--wait）那层光就是加载动画本身，2026-10-31 第十八轮合并成同一棵树之后
     这里如果不加 :not()，系统开了"减少动态效果"的用户会连加载胶囊都看不到，只剩空白。 */
  .balance-usage-reveal__mist:not(.balance-usage-reveal__mist--wait),
  .balance-usage-reveal--enter .balance-usage-reveal__mist{display:none}
}
/* 出数之后这一整层雾仍然**常驻 DOM**（上面那套「绝不卸载、绝不重播」的代价），但它此刻
   已经整层透明（cost 这边洞开到 86%、今日那边 --clear 拿到 100%），里面的无限动画纯属白跑。
   2026-11-01 审计实测：页面静置时仍有 6 个 infinite 动画在跑 —— 5 团光球带 blur(4.2px) 与
   mix-blend-mode:screen，而 balance-siri-a/b/c 逐帧改 border-radius（形状动画**无法合成器化**），
   于是 60fps 常驻重绘；today-fog 那层 backdrop-filter 更是一直在重采样背景。
   用 animation-play-state:paused 冻住：**不摘节点、不改几何、不改任何一帧的可见像素**，
   等待态（--wait / 非 --clear）照常播，随时可以恢复。
   ⚠️ 只能用 paused 不能用 animation:none —— none 会让元素退回自身样式（没有 transform），
   光球会瞬间归位到 left:-14% 那一格；虽然此刻被 mask 裁没了，但下次回到等待态时就带着
   一个错误的起始姿态起播（和「不要重头初始化」那条是同一个坑）。 */
.balance-usage-reveal__mist:not(.balance-usage-reveal__mist--wait) .balance-usage-mist,
.balance-usage-reveal__mist:not(.balance-usage-reveal__mist--wait) .balance-usage-mist::before,
.balance-usage-reveal__mist:not(.balance-usage-reveal__mist--wait) .balance-usage-mist__orb,
.balance-footer__today-reveal__mist--clear .balance-usage-mist,
.balance-footer__today-reveal__mist--clear .balance-usage-mist::before,
.balance-footer__today-reveal__mist--clear .balance-usage-mist::after,
.balance-footer__today-reveal__mist--clear .balance-usage-mist__orb,
.balance-footer__today-reveal__mist--clear .balance-footer__today-fog{animation-play-state:paused}
/* 透明层上的 backdrop-filter 没有任何可见输出，却仍会参与合成与背景重采样（滚动时最费）。
   只在「已经擦完」这一档摘掉；--wipe 期间它必须在，否则擦出过程后半段雾会忽然变清。 */
.balance-footer__today-reveal__mist--clear .balance-footer__today-fog{-webkit-backdrop-filter:none;backdrop-filter:none}
.balance-usage-cost-inner{display:inline-flex;align-items:center;white-space:nowrap;height:20px;height:1lh}
/* ≈ 的视觉修正：字形本身偏低，用 em 单位上提（跟随字号缩放），右侧留一点呼吸缝。
   不要改成 vertical-align —— inline-flex 子项走的是 align-items:center，两者会打架。
   右侧间距 .28em → .12em（2026-11-01 用户圈着 ≈ 说「约等于往中间靠一点」）：.28em 下
   实测 ≈ 与 ¥ 之间空 3.36px，读起来像两个不相干的符号；.12em 实测 1.43px，≈ 靠向 ¥
   但仍不粘连。≈ 字形本身有 3.5px 左右侧空（advance 宽 8.92px、墨迹只有 5px 出头），
   所以 margin 归零也不会真的贴住 —— 别再加回去。
   2026-11-01 晚⑯：这个类曾随「不要约等于了」整条删除，同一天用户又要求加回来并且
   「算到动画里去」（理由是没它时胶囊中间空一块），于是规则与节点一起复原。
   ⚠️ 同日还试过「≈ 与 ¥ 隔 2ch + 胶囊放宽到 12ch」，用户看完直接说「算了 改回刚刚那样吧」，
   已回滚成 .12em + 10.6ch。**不要再自作主张去拉开这段间距**：≈ 紧贴 ¥ 才是定稿。 */
.balance-usage-approx{position:relative;top:-.12em;margin-right:.12em}
@keyframes balance-calc-reveal{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 -4px 0 0)}}
/* ── 消耗明细浮层：规格照抄 DSH 原生「会话统计」面板（.HS2XBG_panel/.title/.titleRule/.details）── */
.balance-usage-panel{box-sizing:border-box;position:fixed;z-index:1100;border:0;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-module-platform,#242526));width:max-content;min-width:min(300px,100vw - 24px);max-width:min(440px,100vw - 24px);backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,0 8px 24px rgba(0,0,0,.32));color:var(--dsw-alias-label-secondary,#b9b9bd);cursor:default;padding:16px;font-size:12px;line-height:18px;animation:balance-stats-panel-in .12s var(--ds-ease-in-out,ease-out) both}
.balance-usage-panel__title{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px;color:var(--dsw-alias-label-primary,#e6e6e8);font-weight:500}
.balance-usage-panel__title--second{margin-top:16px}
.balance-usage-panel__rule{border-top:.5px solid var(--dsw-alias-border-l2);margin-bottom:10px}
.balance-usage-panel__value{font-variant-numeric:tabular-nums}
.balance-usage-panel__label{display:inline-flex;align-items:center;gap:6px;min-width:0}
.balance-usage-panel__label svg{flex:none;width:14px;height:14px}
.balance-usage-panel__details{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:6px 16px;margin:0;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-usage-panel__details dt,.balance-usage-panel__details dd{min-width:0;margin:0}
.balance-usage-panel__details dd{color:var(--dsw-alias-label-secondary,#b9b9bd);font-variant-numeric:tabular-nums;text-align:right}
/* ── 跨会话统计浮层（余额元素的子级，向右/向上展开） ── */
.balance-stats-anchor{position:relative;display:flex;min-width:0;overflow:visible}
.balance-stats-anchor--wide{width:100%}
/* ── 收起态余额行（2026-10-31）───────────────────────────────────────────────
   位置在 composer 输入框内部（conversation.composer.bar），排版对齐 DSH 原生模型名：
   12px、次要色、单行、行高紧凑，不额外撑高输入卡片。
   不要写 position:absolute / fixed —— 它现在是 composer 里的正常流内元素，
   由 DSH 的 flex 布局排布；一旦脱离流就会和输入区重叠，正是要避免的事。

   收起态的 .balance-fab / 统计面板锚点**永远**浮在 body 上：那一刻 DSH 已经把整个
   侧栏 footArea 设成 display:none，所以它没有被侧栏收纳的可能，和 composer 恒处同一
   垂直区间。因此避让不能按视口宽度开媒体查询 —— 宽屏只要侧栏收起，一样会压住输入框。
   composer 一坨从窗口底部量：状态栏约 30 + 工具行约 32 + 输入框约 60 + 间距 ≈ 130px。
   取 140px（上面基础规则里的 bottom），卡片整块坐进消息区，右缘不再压到附件按钮和发送区。
   ⚠️ 历史的「与输入框平齐(bottom:30px)」已被这条取代：平齐的前提是不遮挡。
   统计面板锚点必须同值，否则面板从旧位置弹出、和卡片错位。 */
/* 收起态定位（2026-10-31 重构：「收起状态下之前没有这个东西」＋「现在界面变成这样了」）。
   ⚠️ 这里两个角色的分工必须记清楚，之前搞反过：
     · **FAB 自己 position:fixed**，bottom/left 直接相对视口，位置可预测；
     · **anchor 只做 Tooltip 的挂载点**，position:static、不参与定位。
   上一版是反过来的（anchor:fixed + 一个大 bottom，FAB 在它内部 static），于是 FAB 的
   实际纵向位置 = anchor 底边 + anchor 的高度，而 anchor 高度由 Tooltip 包裹层和
   矩形卡的 height:auto 共同决定 —— 那个 bottom 根本不是「距视口底 Npx」，
   卡片会飘到贴着窗口底部、正好压在 composer 上。JS 里按常量算的遮挡判断
   也就跟着全错（算的是一处、画的是另一处）。
   现在几何只有一份来源：FAB 的 bottom（见上面 .balance-fab 主规则，2026-11-02 起
   = 距左缘，也就是左下角等距），JS 那边也直接量 FAB 的真实矩形，不再用常量推算。 */
.balance-stats-anchor--compact{position:static;left:auto;bottom:auto;z-index:9998}
.balance-stats-anchor--compact .balance-fab{position:fixed}
.balance-stats-layer{box-sizing:border-box;position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.24));backdrop-filter:var(--dsw-mask-blur,blur(2px));-webkit-backdrop-filter:var(--dsw-mask-blur,blur(2px));animation:balance-stats-backdrop-in .16s var(--ds-ease-in-out,ease-out) both}
.balance-stats-layer--closing{pointer-events:none;animation:balance-stats-backdrop-out .14s var(--ds-ease-in-out,ease-in) both}
.balance-stats-panel{box-sizing:border-box;position:relative;z-index:10000;width:min(800px,100%);max-height:100%;overflow-x:hidden;overflow-y:auto;scrollbar-gutter:stable;padding:0 0 24px;color:var(--dsw-alias-label-primary,#e6e6e8);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base,#fff));border:0;border-radius:24px;box-shadow:var(--dsw-elevation-prominent,0 14px 36px rgba(0,0,0,.24));transform-origin:center center;will-change:transform,opacity;contain:layout style;animation:balance-stats-panel-in .26s var(--ds-ease-in-out,ease-out) .04s both;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2,rgba(127,127,127,.35));--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2,rgba(127,127,127,.55))}
/* 滚动条对齐 DSH 设置窗口：宽度 12px，滑块靠 transparent 边框内缩到 4px（永远不贴 24px 圆角），
   轨道上下各留 10px，颜色沿用 DSH 自己的 --dsh-scrollbar-thumb 变量。 */
.balance-stats-panel::-webkit-scrollbar{width:12px;height:12px}
.balance-stats-panel::-webkit-scrollbar-track{background:transparent;margin:10px}
.balance-stats-panel::-webkit-scrollbar-thumb{border:4px solid transparent;background-clip:padding-box;border-radius:6px;background-color:var(--dsh-scrollbar-thumb)}
.balance-stats-panel::-webkit-scrollbar-thumb:hover{background-color:var(--dsh-scrollbar-thumb-hover)}
.balance-stats-panel::-webkit-scrollbar-corner{background:transparent}
@keyframes balance-stats-backdrop-in{from{opacity:0}to{opacity:1}}
@keyframes balance-stats-backdrop-out{from{opacity:1}to{opacity:0}}
.balance-stats-panel--closing{pointer-events:none;animation:balance-stats-panel-out .14s var(--ds-ease-in-out,ease-in) both}
@keyframes balance-stats-panel-in{from{opacity:0;transform:translateY(18px) scale(.955)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes balance-stats-panel-out{from{opacity:1;transform:translateY(0) scale(1)}to{opacity:0;transform:translateY(6px) scale(.985)}}
.balance-stats-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:22px 14px 12px 24px}
.balance-stats-body{display:flex;flex-direction:column;min-width:0;padding:0 24px}
.balance-stats-title{margin:0;font-size:16px;line-height:24px;font-weight:500}
.balance-stats-subtitle{margin:4px 0 0;color:var(--dsw-alias-label-secondary,#b9b9bd);font-size:12px}
.balance-stats-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:8px;color:var(--dsw-alias-label-secondary,#b9b9bd);background:transparent;font-size:22px;line-height:1;cursor:pointer}
.balance-stats-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.balance-stats-error{padding:12px;border-radius:10px;color:var(--dsw-alias-state-error-primary,#e5484d);background:rgba(229,72,77,.10)}
/* 加载态：一条**实时推进**的进度条 + 已用时（2026-11-24 用户：「加载时添加一个实时的加载条」）。
   统计面板打开时要扫上百个会话的 zstd，几秒内只有一行「正在汇总会话记录…」，没有任何
   "还在动"的证据 —— 用户分不清是卡住还是真在算。这里两层反馈：
   ① 轨道上一条**不确定态**的跑马灯（服务端一次请求返回、拿不到百分比，所以不能用真实进度）；
      用两段亮块交错推进，比单块更有"在持续干活"的观感。
   ② 下方按秒累加的耗时数字，只要它还在涨，就说明这一拍没死。
   动画跟其它动效一样**不受 prefers-reduced-motion 影响**（它是可读状态而不是装饰），
   但幅度压得很小（横向平移 + 透明度），不会有明显闪烁。 */
/* 圆形转圈（2026-11-24 用户：「说错了 是进度条 可以用圆形的」）。
   底环是暗的完整圆，上面一段亮弧自己转，同时弧长从 20 → 62 → 20 呼吸，
   看起来是"一圈在跑"而不是"一个缺口在转"。
   r = 13 ⇒ 周长 2πr ≈ 81.68，stroke-dasharray 用 20 62 正好把整圈铺满。 */
.balance-stats-progress{display:flex;flex-direction:column;align-items:center;gap:12px;padding:40px 12px 44px;color:var(--dsw-alias-label-secondary,#b9b9bd)}
.balance-stats-spinner{display:block;width:30px;height:30px;animation:balance-stats-spin .95s linear infinite}
.balance-stats-spinner__track{fill:none;stroke:var(--dsw-alias-border-l2,rgba(127,127,127,.22));stroke-width:2.5}
.balance-stats-spinner__arc{fill:none;stroke:#4d6bfe;stroke-width:2.5;stroke-linecap:round;animation:balance-stats-arc 1.9s ease-in-out infinite}
@keyframes balance-stats-spin{to{transform:rotate(360deg)}}
@keyframes balance-stats-arc{0%{stroke-dasharray:20 62}50%{stroke-dasharray:62 20}100%{stroke-dasharray:20 62}}
.balance-stats-progress__text{font-size:12px;line-height:1;font-variant-numeric:tabular-nums}
.balance-stats-progress__elapsed{color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary,#b9b9bd));font-size:11px;line-height:1}
/* 左：概览卡 2×2；右：热力图（auto，宽度由格子数决定）。热力图一直在右上角，
   2026-11-26 用户：「之前热力图不是在右上角的吗 要这么大干什么」。 */
.balance-stats-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-bottom:8px}
.balance-stats-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:8px}
/* 分组数为奇数时（「按模型」「时段拆分」条件渲染可能缺席），最后一个横跨整行，避免半空行 */
.balance-stats-grid>:last-child:nth-child(odd){grid-column:1/-1}
.balance-stats-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;min-width:0}
.balance-stats-card{display:flex;flex-direction:column;justify-content:center;min-width:0;padding:11px;border:1px solid var(--dsw-alias-border-l2,#d9d9df);border-radius:10px;background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.04));animation:balance-stats-card-in .2s var(--ds-ease-in-out,ease-out) both}
.balance-stats-card:nth-child(2){animation-delay:.025s}.balance-stats-card:nth-child(3){animation-delay:.05s}.balance-stats-card:nth-child(4){animation-delay:.075s}
@keyframes balance-stats-card-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
.balance-stats-card__label{display:block;margin-bottom:6px;color:var(--dsw-alias-label-secondary,#b9b9bd);font-size:12px}
.balance-stats-card__value{display:block;overflow:hidden;color:var(--dsw-alias-label-primary,#e6e6e8);font-size:16px;font-weight:700;font-variant-numeric:tabular-nums;text-overflow:ellipsis;white-space:nowrap}
.balance-stats-heatmap-card{box-sizing:border-box;min-width:0;padding:11px;border:1px solid var(--dsw-alias-border-l2,#d9d9df);border-radius:10px;background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.04));animation:balance-stats-card-in .22s var(--ds-ease-in-out,ease-out) .08s both}
.balance-stats-section-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px;font-size:12px;font-weight:600}
.balance-stats-legend{display:flex;align-items:center;gap:4px;color:var(--dsw-alias-label-secondary,#b9b9bd);font-size:11px;font-weight:400}
.balance-heatmap-wrap{display:flex;justify-content:center;min-width:0;overflow:hidden;padding:4px 2px 8px}
.balance-heatmap{display:grid;grid-template-rows:repeat(7,14px);grid-auto-flow:column;grid-auto-columns:14px;gap:4px;width:max-content;min-width:0}
.balance-heatmap-cell{display:block;box-sizing:border-box;width:14px;height:14px;padding:0;border:0;border-radius:3px;background:rgba(127,127,127,.10);appearance:none;transition:transform .12s var(--ds-ease-in-out,ease-out),filter .12s var(--ds-ease-in-out,ease-out)}
.balance-heatmap-cell[aria-label]{cursor:default}
.balance-heatmap-cell[aria-label]:hover{transform:scale(1.18);filter:brightness(1.14)}
.balance-heatmap-tooltip{box-sizing:border-box;position:fixed;z-index:10020;max-width:min(300px,calc(100vw - 24px));padding:6px 9px;border:1px solid var(--dsw-alias-border-l2,#45454d);border-radius:6px;background:var(--dsw-alias-bg-module-platform,#27272b);box-shadow:0 6px 18px rgba(0,0,0,.22);color:var(--dsw-alias-label-primary,#f4f4f5);font-size:11px;font-weight:400;line-height:1.45;white-space:nowrap;pointer-events:none;animation:balance-heatmap-tooltip-in .12s var(--ds-ease-in-out,ease-out) both}
.balance-heatmap-tooltip--left{transform:translateY(-100%)}
.balance-heatmap-tooltip--center{transform:translate(-50%,-100%)}
.balance-heatmap-tooltip--right{transform:translateY(-100%)}
@keyframes balance-heatmap-tooltip-in{from{opacity:0}to{opacity:1}}
.balance-heatmap-cell--1{background:rgba(34,197,94,.25)}
.balance-heatmap-cell--2{background:rgba(34,197,94,.45)}
.balance-heatmap-cell--3{background:rgba(34,197,94,.68)}
.balance-heatmap-cell--4{background:rgba(22,163,74,.95)}
.balance-heatmap-cell--blank{visibility:hidden}
.balance-stats-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;color:var(--dsw-alias-label-secondary,#b9b9bd);font-size:11px}
/* 底部操作区：官方用量 / 去充值走原生平台视口（带平台凭据、无需网页登录）；
   更多账号信息对齐 DSH 原生账号卡片，开平台首页（外部窗口，原生视口只认 usage / top-up） */
.balance-stats-actions{display:flex;flex:none;align-items:center;gap:8px}
.balance-stats-link{padding:7px 12px;border:1px solid var(--dsw-alias-border-l2,#d9d9df);border-radius:8px;color:var(--dsw-alias-label-primary,#e6e6e8);text-decoration:none;white-space:nowrap;background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.04))}
.balance-stats-link:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.balance-stats-link--primary{border-color:transparent;color:#fff;background:#4d6bfe;font-weight:600}
/* ⚠️ hover 不要跟随 --dsw-alias-state-business-primary-hover（2026-10-31：
   「按钮颜色是不是搞反了 怎么鼠标放上去这么显眼」）。DSH 深色主题里那个变量是**提亮**的，
   hover 反而比静止更抢眼，读起来像"反了"。这里固定往黑里兑 12% 做加深，
   不依赖主题的 hover 语义；base 本身仍走主题变量，换主题整体色相跟着变。 */
.balance-stats-link--primary:hover{background:#3f5bef;color:#fff}
.balance-stats-group{box-sizing:border-box;margin-bottom:0;padding:11px;border:1px solid var(--dsw-alias-border-l2,#d9d9df);border-radius:10px;background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.04));animation:balance-stats-card-in .22s var(--ds-ease-in-out,ease-out) both}
.balance-stats-group__title{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 6px;color:var(--dsw-alias-label-secondary,#b9b9bd);font-size:12px;font-weight:600}
.balance-stats-group__hint{color:var(--dsw-alias-label-secondary,#b9b9bd);font-weight:400;font-variant-numeric:tabular-nums}
.balance-stats-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;min-width:0;padding:6px 0;font-size:12px}
.balance-stats-row+.balance-stats-row{border-top:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.16))}
.balance-stats-row__name{min-width:0;overflow:hidden;color:var(--dsw-alias-label-primary,#e6e6e8);text-overflow:ellipsis;white-space:nowrap}
.balance-stats-row__value{flex:none;text-align:right;color:var(--dsw-alias-label-primary,#e6e6e8);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
@media(max-width:900px){.balance-stats-top{grid-template-columns:minmax(0,1fr)}.balance-stats-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:760px){.balance-stats-layer{padding:10px}}
/* ── 时段条 / 今日消耗 的「上滑小窗」（2026-11-26）─────────────────────────
   两个独立 popover，各自锚在点它的那一块上方：
     · .balance-footer__today        → 今日各对话花了多少
     · .balance-footer__timeline*    → 今日余额时间线
   原来是整行一个热区（单击=统计面板），现在按 closest() 分流，见 rowInteractions。 */
/* 可交互区域：hover 时轻微放大 + 泛光（2026-11-26 用户：「高亮有问题呢 不要高亮了
   鼠标放上去的整体放大一点 然后泛光」）。原来那套蓝色描边胶囊（::after 圈 + :has 双向
   联动 + 打开时常亮）整段撤掉，那圈蓝框就是这次说的「高亮」。
     · 今日 ¥x            → .balance-footer__timeline-meta-item--today  → 开「今日消耗明细」
     · 空闲 剩 3h57m      → .balance-footer__timeline-meta-group        → 开「余额时间线」
     · 刻度条              → .balance-footer__timeline-track            → 开「余额时间线」 */
/* 文字行和刻度条是两种东西，hover 反馈也要分开给（2026-11-26 用户：
   「文字的话 就文字高亮 不要显示胶囊圈起来 很奇怪」）。
   ⚠️ 文字上绝不能加 border-radius + box-shadow —— 那会沿文字外框画出一圈胶囊光晕，
   看着像给「空闲 剩 3h57m」套了个框。 */
.balance-footer__timeline-meta-item--today,
.balance-footer__timeline-meta-group{transition:color .16s ease}
/* ⚠️ hover 时 meta 行要临时放开裁剪：刻度条 scale(1.04) 会顶出 meta 的 overflow:hidden
   （meta-group 在 meta 里面）。非 hover 时仍然 hidden —— 那才是「不压到金额上」要防的。 */
.balance-footer__timeline:hover .balance-footer__timeline-meta,
.balance-footer__timeline:has(.balance-footer__today--active) .balance-footer__timeline-meta,
.balance-footer__timeline:has(.balance-footer__timeline--active) .balance-footer__timeline-meta{overflow:visible}
/* 不放大，改成**整块一个胶囊底**（2026-11-27 用户：「算了 不要放大了 鼠标放上去显示一个整体的胶囊吧」）。
   「今日 ¥x」「空闲 剩 8h23m」「时段条」三行现在开的是同一个面板，所以它们是一个入口，
   鼠标落在任意一块、或面板开着时，同一层圆角底把三行一起罩住。
   ⚠️ 用 ::before 绝对定位画底，不加 padding —— 加内边距会改变这块的实际尺寸，
   而它是 flex 里按剩余宽度伸缩的，一改就把上面的金额行挤动。
   ⚠️ z-index:-1 + isolation:isolate：底色落在内容之下、卡片之上，
   不会盖住文字，也不会穿透到侧栏背景后面。
   ⚠️ 只有底色，没有 box-shadow 光晕 —— 沿文字外框画光会自动成一圈胶囊圈，
   那条 2026-11-26 已经否定过一次。 */
.balance-footer__timeline{isolation:isolate}
.balance-footer__timeline::before{
  content:"";position:absolute;inset:-3px -4px;z-index:-1;
  border-radius:11px;background:transparent;pointer-events:none;
  transition:background-color .16s ease}
.balance-footer__timeline:hover::before,
.balance-footer__timeline:has(.balance-footer__today--active)::before,
.balance-footer__timeline:has(.balance-footer__timeline--active)::before{
  background:rgba(127,127,127,.13)}
/* 可点的光标提示 */
.balance-footer__timeline-meta-item--today,
.balance-footer__timeline-meta-group{cursor:pointer;outline:none}
.balance-footer__timeline-meta-item--today:focus,
.balance-footer__timeline-meta-item--today:focus-visible{cursor:pointer;outline:none}
@media(prefers-reduced-motion:reduce){
  .balance-footer__timeline-meta-item--today,
  .balance-footer__timeline-meta-group{transition:none}
  .balance-footer__timeline-track{transition:none}
  .balance-footer__timeline::before{transition:none}}
.balance-pop{box-sizing:border-box;position:fixed;z-index:10050;display:flex;flex-direction:column;
  width:min(330px,calc(100vw - 20px));
  /* 高度上限（2026-11-27 用户：「可以长很多 太短显示不全」：原来是 60vh/420px，
     时段表带图 + 明细两层，会话一多就被裁在卡里、只剩滚动条；放到 80vh/640px。
     2026-11-28 又上调一档到 88vh/760px —— 明细区从 4 行改成 8 行（404px）之后，
     640px 会在小窗口上先卡住明细，8 行显示不全。真超出还是走 body 内滚动。 */
  max-height:min(88vh,760px);overflow:hidden;padding:0;
  border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));border-radius:12px;
  background:var(--dsw-alias-bg-layer-1,#232324);box-shadow:0 14px 36px rgba(0,0,0,.45);
  animation:balance-pop-in .17s cubic-bezier(.22,.72,.28,1) both}
@keyframes balance-pop-in{from{opacity:0;transform:translateY(9px) scale(.975)}to{opacity:1;transform:none}}
@keyframes balance-pop-out{from{opacity:1;transform:none}to{opacity:0;transform:translateY(6px) scale(.985)}}
.balance-pop--closing{pointer-events:none;animation:balance-pop-out .13s ease-in both}
/* 小三角指回被点的那一块；左右位置由 JS 写进 --balance-pop-arrow */
.balance-pop::after{content:"";position:absolute;left:var(--balance-pop-arrow,50%);bottom:-6px;width:11px;height:11px;
  margin-left:-5.5px;background:inherit;border-right:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));
  border-bottom:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));transform:rotate(45deg)}
/* 翻到 anchor 下方时三角翻个面（改上下两条边，比旋转 180° 干净） */
.balance-pop--below::after{bottom:auto;top:-6px;border-right:0;border-bottom:0;
  border-left:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));
  border-top:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22))}
.balance-pop__head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;
  padding:11px 12px 8px 14px}
.balance-pop__title{margin:0;font-size:12.5px;font-weight:600;line-height:16px;color:var(--dsw-alias-label-primary,#e6e6e8)}
/* 副标题提亮一档：最新一行金额是这个浮窗最常看的数字，
   原来和「3 个时段有消耗」同一个灰度，看不出主次。 */
.balance-pop__sub{margin:2px 0 0;font-size:11.5px;line-height:15px;color:var(--dsw-alias-label-secondary,#b9b9bd);
  font-variant-numeric:tabular-nums}
.balance-pop__sub-amount{font-size:12.5px;font-weight:600;letter-spacing:.1px;color:var(--dsw-alias-label-primary,#e6e6e8);font-variant-numeric:tabular-nums}
/* 右上角控件容器：和关闭按钮平齐、靠右聚在一起 */
.balance-pop__head-extra{flex:none;margin-left:auto;display:inline-flex;align-items:center}
/* 尺寸放大一档（2026-11-27 用户：「太小了 改大一点」）。
   22px 高 + 16×9 滑块在这张卡里看着像一个标点，
   现在 26px 高 + 24×13 滑块，和右侧关闭按钮同高。 */
.balance-pop__switch{flex:none;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 9px;
  border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,#b9b9bd);
  font-size:11.5px;line-height:1;cursor:pointer}
/* 悬停底色也跟着走胶囊：方框配胶囊滑块看着就是两个形状拼在一起 */
.balance-pop__switch:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
/* 26×14 滑块 + 12px 圆点：上下各留 1px。之前 13px 高、圆点 10px、
   上下各 1.5px，在小尺寸下抗锯齿会把下边抹得更重，看着就像圆点偏下
   （2026-11-27 用户：「白点怎么靠下」）。现在用整数像素对齐。 */
.balance-pop__switch-dot{position:relative;flex:none;width:26px;height:14px;border-radius:999px;
  background:rgba(127,127,127,.4);transition:background .16s ease}
.balance-pop__switch-dot::after{content:"";position:absolute;top:1px;left:1px;width:12px;height:12px;border-radius:50%;
  background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.35);
  transition:transform .16s cubic-bezier(.4,0,.2,1)}
.balance-pop__switch--on{color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-pop__switch--on .balance-pop__switch-dot{background:var(--dsw-alias-state-success-primary,#22c55e)}
.balance-pop__switch--on .balance-pop__switch-dot::after{transform:translateX(12px)}
@media (prefers-reduced-motion:reduce){
  .balance-pop__switch-dot,.balance-pop__switch-dot::after{transition:none}
}
.balance-pop__close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;
  padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#b9b9bd);
  font-size:15px;line-height:1;cursor:pointer}
.balance-pop__close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
/* 时间线浮窗单独加宽（2026-11-26 用户：「左右拉长一点」）。330 是明细列表的宽度，别一起改。 */
.balance-pop--wide{width:min(498px,calc(100vw - 20px))}
/* 图 + 明细合并后内容明显变高，会话一多会把卡片顶出视口 —— 限高并让 body 自己滚 */
.balance-pop__body{flex:1 1 auto;min-height:0;max-height:min(84vh,720px);overflow-y:auto;padding:0 8px 8px}
.balance-pop__body::-webkit-scrollbar{width:9px}
.balance-pop__body::-webkit-scrollbar-thumb{border:3px solid transparent;background-clip:padding-box;
  border-radius:5px;background-color:rgba(127,127,127,.35)}
/* 时间线面板专用：**图钉住、只有明细滚**（2026-11-28 用户：「上方时间线不参与滚动」）。
   body 自己不再吃滚动，改成 flex 列，把收缩压力交给里面的 .balance-pop__scroll。
   ⚠️ 两者必须成对存在 —— 只加 --fixed 不给滚动区，内容超高就被 overflow:hidden 直接裁掉；
   只加滚动区不给 --fixed，外层 body 还是会跟着滚，图照样被卷走。 */
.balance-pop__body--fixed{display:flex;flex-direction:column;overflow:hidden}
.balance-pop__chart-wrap{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}
.balance-pop__chart-wrap > .balance-pop__chart{flex:none}
.balance-pop__breakdown{display:flex;flex-direction:column;min-height:0;flex:0 1 auto}
/* 明细区的滚动容器：**最多露出 8 行**，超出的部分上下滚（2026-11-28 用户：「下方高度限制
   如果太多就用滚动掉进行上下滚动」→「这样 最多显示6个 如果展开 就添加滚动」→
   「我说的6个是 6项 不是高度可以容纳6行」→「窗口高度限制往上调一点 可以显示最多8行」）。
   ⚠️ 明细是两列网格，所以 **8 行 = 16 项**。8*47 + 7*4（行高 + row-gap）= 404px。
   中途按「条目数」算过一版 200px（8 项 = 4 行），那一版已被 8 行的要求取代。
   加一项 = 加一行 = 51px（47 + 4）。
   展开一个分组后网格必然多出几行，超过 404px 才出滚动条 —— 这才是「展开就添加滚动」。
   ⚠️ 用 max-height 而不是固定 basis：内容不足 8 行时按内容高，别留白。
   ⚠️ 不要写 vh、不要用 min()：上限跟窗口尺寸无关（面板自己的 max-height 才跟视口走）。 */
.balance-pop__scroll{flex:1 1 auto;min-height:0;max-height:302px;
  /* 边界配平（2026-11-28 用户三次追问「左右边距怎么不一样」「左右两边的间距一样吗」）。
     原生滚动条已**整个隐藏**（下面 width:0），它不再从内容里扣宽，所以只剩外扩对 padding：
       左：-8 外扩 + 8 padding → 净 0，内容左边界跟标题对齐；
       右：0 外扩 + 0 padding  → 净 0，内容右边界跟父容器重合。
     行宽 100% 就等于父宽，左右完全对称。
     ⚠️ 别再让原生条占位（scroll / gutter）—— 它一占位就得从内容里扣 2px，
     右边永远比左边紧一格，这是之前连着两版都算错的地方。 */
  overflow-y:auto;
  /* ⚠️ overflow-x:hidden 不能省 —— overflow-y 不是 visible 时浏览器会把 overflow-x 的
     visible 提升成 auto，任何一点外扩都会撑出一条横向滚动条。 */
  overflow-x:hidden;
  overscroll-behavior:contain;
  margin:0 0 0 -8px;
  padding:0 0 0 8px;
  /* 原生条彻底不显示：Firefox 走 scrollbar-width，Chromium 走下面那条伪元素 */
  scrollbar-width:none}
.balance-pop__scroll::-webkit-scrollbar{width:0;height:0}
.balance-pop__scrollwrap{position:relative;display:flex;flex-direction:column;flex:0 1 auto;min-height:0}
/* 行宽就按内容宽（100%）来 —— 上面那对 margin/padding 已经让内容边界跟父对齐，
   不需要再补偿；多补会把右边界顶出去（左右边距不等就是这么补出来的）。 */
.balance-pop__scroll > .balance-pop__grid{width:100%}
.balance-pop__scroll > *{box-sizing:border-box}
/* 自绘滚动条（2026-11-28 用户：「滚动条往右移两格 并且滚动条显示出来的时候 需要淡出」）。
   为什么不用原生条：① 位置被 padding 框死，想再往右只能继续扣内容；
   ② Chromium 的滚动条伪元素**不吃 transition / opacity 动画**，"出现 / 淡出"根本做不出来。
   所以改成自己画：绝对定位在明细区右侧的一条 2px 圆角条，浮在内容之外，不参与布局。
   right:-6px —— 贴到面板右侧内边距（8px）的最外沿，还留 2px，不会被 body 的
   overflow:hidden 裁掉（它裁的是 padding box，8px 内边距算在里面）。
   位置来回调过三轮：起始 -4 → 用户「往左2格」收到 -2 → 随即更正「往右 说错了」，
   最终定在 -6。要再动就改这一个数字，内容边界不受影响。
   显隐只看「需不需要滚动」：溢出就一直显示，不溢出就摘 --on 淡出。
   颜色不能太淡（10% 在真实面板上肉眼分不出来），也不能太白（32% 用户说"太白了"），
   现在常态 18%、hover 45%。高度和位置按 scrollHeight 算。 */
.balance-pop__sbar{position:absolute;top:0;bottom:0;right:-6px;width:2px;
  pointer-events:none;opacity:0;transition:opacity .28s ease}
.balance-pop__sbar--on{opacity:1}
.balance-pop__sbar-thumb{position:absolute;left:0;width:2px;border-radius:999px;
  background:rgba(255,255,255,.18);transition:background-color .18s ease}
/* 高度托管（见 syncScrollBar）：内容变高 / 变矮时让滚动区平滑过去，不然展开分组那一刻
   高度阶跃，整个浮窗跟着跳一下。另起一条规则是为了不动上面那条被断言守着的 flex / max-height。 */
.balance-pop__scroll{transition:height .24s cubic-bezier(.4,0,.2,1)}
/* 鼠标在明细区上时 thumb 提亮（轨道本身 pointer-events:none，所以挂在父级 hover 上） */
.balance-pop__scrollwrap:hover .balance-pop__sbar-thumb{background-color:rgba(255,255,255,.45)}
/* 会话明细一行：名字（可省略）+ 金额 */
.balance-pop__row{display:flex;align-items:baseline;gap:8px;min-width:0;padding:6px 6px;border-radius:7px;font-size:12px}
.balance-pop__row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
/* 新会话 / 新计费项加入时的入场：淡入 + 4px 上浮（2026-11-28 用户：「当有新对话消耗加进来时
   也需要加入动画」）。配合 PopRoll 从「全零形状」滚上来，读起来是"这一条刚记上账"。
   ⚠️ **刻意不写 animation-fill-mode**：100% 帧与元素基态完全一致（opacity:1、无位移），
   播完浏览器自动回落到基态，行上不残留 transform —— 常驻 transform 会让行内文字进合成层发虚
   （数字糊过一次，别再踩）。
   ⚠️ 只挂在「首次渲染出非空明细之后才挂载」的行上：第一次打开面板就整屏淡入，看起来像加载失败。
   判定在 TodayBreakdown 的 seededRef 里，不在这里。 */
@keyframes balance-pop-row-in{
  0%{opacity:0;transform:translateY(4px)}
  100%{opacity:1;transform:translateY(0)}
}
.balance-pop__row--enter{animation:balance-pop-row-in .26s cubic-bezier(.4,0,.2,1)}
/* 排名变化时的位移（FLIP）。2026-11-28 用户：「如果对话比在他上一个对话消耗量大的时候
   添加移动动画」—— 消耗量涨上去、行换了位置，原来是一帧内直接跳过去。
   起点由 JS 现算出 dx / dy 写进两个变量，动画从「旧位置」滑到「没有位移」。
   ⚠️ 用 keyframes 而不是 transition：过渡那版台架实测会**停在起点那个平移值上**，
   而 transitionend 清理会被下一轮轮询打断。keyframes 不写 fill-mode，100% 帧与基态
   完全一致，播完浏览器自己回落 transform:none，不残留位移。 */
@keyframes balance-pop-row-move{
  0%{transform:translate(var(--flip-dx,0px),var(--flip-dy,0px))}
  100%{transform:none}
}
/* 同一组帧的第二个名字：连续两轮都要动时必须换名字才会重播（同名改参数不重放）。 */
@keyframes balance-pop-row-move2{
  0%{transform:translate(var(--flip-dx,0px),var(--flip-dy,0px))}
  100%{transform:none}
}
/* 两列网格（2026-11-27 用户：「每行显示两个」）：会话一格，组头 / 两条计费项整行。
   ⚠️ 一律用子选择器（大于号）限定**直接子元素**。
   ⚠️ 2026-11-28 起「组内缩进行不该进格子布局」那条已作废 —— 用户要求
   「如果有父级也一样也改成一行显示两列」，所以组内套的是同一个 .balance-pop__grid。
   缩进因此收窄（19px → 10px），否则半格左边先被吃掉 19px，标题只剩几个字。 */
.balance-pop__grid{display:grid;grid-template-columns:1fr 1fr;column-gap:10px;row-gap:4px;min-width:0}
.balance-pop__grid--cell > .balance-pop__row.balance-pop__row--nested{padding-left:6px}
.balance-pop__grid > .balance-pop__row--full{grid-column:1 / -1}
/* ⚠️ 目前**没有元素用 --full 了**（2026-11-28 用户：「现在这个不需要显示在最下面了」——
   网页工具 / 插件同步也各占一格，跟着会话行一起排）。这条留着是给"将来真要横跨整行"的场景，
   但注意：下面那条共享行规则带 :not(--full)，谁再挂上 --full 就要自己补齐
   底色 / 24px 圆角 / 左右 12px 留白，否则又会变回一条裸行（这条坑刚踩过）。 */
/* 有父级的分组块**只占一格**（2026-11-28 用户：「展开时也不要占一整列 直接在列展开
   默认收起状态 跟单会话一样显示」）。
   组头就是一条普通会话行（挂 --row --full，所以保持一行四段：箭头 / 名称 / 会话数 / 合计），
   默认收起 → 视觉上跟旁边那些单会话一模一样；点开之后子会话在**同一个格子里**往下排，
   不再横跨两列，也不再自成一节。
   ⚠️ 容器仍然必须带 balance-pop__grid（子会话的两行式靠 .grid > .row:not(--full) > 那套子选择器），
   只是把列数改成 1 —— 用 --cell 这一档，别再让组块参与外面的两列网格。
   ⚠️ 底色起点写在这里（最早出现的那条 --cell 规则）而不是后面那条只放 transition 的：
   三条 --cell* 规则的特异性都是 0,1,0，同权重时**后写的赢**，写晚了会把
   --cell--open 的 .06 底色盖成透明（2026-11-28 用户：「你给我整体的框改没了」）。 */
.balance-pop__grid--cell{grid-template-columns:1fr;align-self:start;background-color:rgba(255,255,255,.075);
  /* 圆角**两态同值**（2026-11-28 用户：「点击展开一瞬间 怎么变成长方形了」）。
     只写在 --cell--open 上时，收起态是 0，展开那一刻 0 -> 18 要用 .24s 长出来，
     前几帧就是一张小圆角/直角的长方形 —— 正是那一瞬间看到的形状。
     收起态没有底色，这个圆角本来就看不见；写在这里是为了让两态完全一致。 */
  border-radius:18px}
/* 两列**各自往下堆**，不共享行高（2026-11-28 用户：「展开的时候 不要留空白」）。
   原来外层是两列自动流：同一行的两个格子共享行高 —— 右边那组展开成三行、左边只有两行时，
   左格下方就被顶出一大块空白，下面的会话被推到很下面（截图里「电脑」就是这么被挤开、
   ¥0.0249 那格下面空到面板底）。
   现在外层纵向 flex，中间一层 .balance-pop__cols 横放两个**单列网格**：
   第 0/2/4… 项进左列、第 1/3/5… 项进右列，视觉顺序仍是「左一 右一 左二 右二」，
   两列高度却互不影响 —— 谁展开都只影响自己那一列。
   ⚠️ 列容器必须同时带 .balance-pop__grid —— 行内部的 swatch / name / meta / amount
   子网格靠 .balance-pop__grid > .row:not(--full) > 那套**直接子选择器**画，丢了这个类
   会退回 flex 挤成一坨，**而且不报错**（跟 --cell 那条同一个坑）。
   ⚠️ 别改回 grid 自动流：两列一旦共享行高，只要有一格展开就必然出空白。 */
.balance-pop__grid--cols{display:flex;flex-direction:column;gap:4px}
.balance-pop__cols{display:flex;align-items:flex-start;gap:10px;min-width:0}
.balance-pop__cols > .balance-pop__grid--col{
  flex:1 1 0;min-width:0;grid-template-columns:1fr;align-content:start}
/* ⚠️ align-self:start 不能省：grid item 默认 stretch，同一行里另一格要是展开成三行，
   这个只收起（一行）的格会被拉成同样高，组头跟着被撑成一大块空白 ——
   用户要的是「跟单会话一样显示」，那它就必须按自己的内容高。 */
/* 组头在格子里也走**两行式**（跟会话行同一套子网格）：第 1 列是展开三角、
   名称占右上、会话数左下、合计右下。
   2026-11-28 用户：「是前面这个改成三角形」—— 组头前面**只要三角形**，不要色块
   （上一轮照「每一项用圆角矩形」给组头也上了色块，结果变成「色块 + 三角」两块并排，
   用户圈住色块说换成三角）。会话行仍然是圆角矩形色块，只有组头这一格用三角。
   ⚠️ 三角必须写 width:6px + justify-self:start：第 1 列只有 3px 宽，
   沿用 flex 时代的 10px 会让它在列里居中溢出到两侧，三角正好落在左边界外、几乎看不见。 */
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__group-caret{
  /* 宽度必须跟 .balance-pop__group-caret 的 width 一致。原来锁在 6px —— 那是给
     border 三角（5.5×9）写的；换成 SVG mask 之后盒子仍被锁在 6px，子元素只能往外溢。
     14px 是这里的上限：横向可用空间 = 第 1 列 3px + column-gap 6px = 9px，
     而 path 只占盒子宽度的 ~56%，14×0.56 ≈ 8px，刚好不压到第 2 列的名字。 */
  grid-column:1;grid-row:1 / span 2;align-self:center;justify-self:start;width:14px;
  margin-left:-4px;
  /* 三角盒子**中心对齐色块中心**（2026-11-28 用户：「我感觉三角形中心点不在一条线上
     很奇怪」）。色块 6px 宽、从 col1 起点开始，中心 = 起点 + 3；三角盒子 14px 宽，
     中心要落在同一处就得从起点左移 (14 - 6) / 2 = 4px。
     上一版是**左边缘**对齐（三角 18..32、色块 18..24），两个中心差 4px，截图里一眼能看出来。
     ⚠️ 只挪盒子，不动列：col1 起点和 column-gap 都不变，名字仍在 35；
     三角右边缘退到 28，跟名字的间隙反而从 3px 变成 7px。
     ⚠️ path 在盒子里左右对称（墨迹 x 1.8~12.8，中心 7.3 约等于盒子的 7），
     所以盒子中心对齐就是视觉中心对齐，不用再补那 0.3px。 */}
/* 组头不再压紧：2026-11-28 用户对着截图问「我是手框的 大小不一致 你也大小不一致吗」——
   实测单会话行 47px、组头和子会话只有 39px（差在 padding 6/3 与字号 12/11.5）。
   现在三档全部回到基础档（6px / 12px），框的高度只由内容行数决定，不再由档位决定。 */
.balance-pop__grid.balance-pop__grid--cell > .balance-pop__row.balance-pop__group{
  /* 2026-11-28 第四轮：column-gap 回到**基础档的 6px**（用户：「里面的开头文字位置不一样了」）。
     上一版为了让三角不压名字把它加到 14，代价是组头的名字比上下行整体右移 8px ——
     三角和名字只能对齐一个，用户要的是名字。现在 6 与
     基础行的 .balance-pop__row:not(--full) 那条同值 → 名字落在与普通行同一条竖线；
     三角盒子只有 14px 且被 margin-left:-4px 拉出 col1，墨迹右缘离名字仍有 ~5px，不贴字。
     ⚠️ 别用 padding-left 来推名字：padding 会同时挪 col1 起点和 col2，三角跟着跑。
     ⚠️ 必须写满四个类（0,4,0）：两行式网格那条
     .balance-pop__grid > .balance-pop__row:not(--full) 是 0,3,0，
     只写三个类的版本（0,2,0 / 0,3,0）都会被它压掉，padding 静默失效。 */
  /* **两态共有**的过渡声明（必须写在这里，不能只挂在 --cell--open 上：
     收起时那个类被摘掉，只挂在它上面的 transition 会跟着消失，padding 一帧从 6 跳回 12）。
     组头的 padding 与容器 padding 反向同值同曲线 → 内容 left / 宽度全程恒定。 */
  line-height:normal;padding-left:12px;column-gap:10px;background:transparent;
  transition:margin-left .24s cubic-bezier(.4,0,.2,1), margin-right .24s cubic-bezier(.4,0,.2,1),
    padding-left .24s cubic-bezier(.4,0,.2,1), padding-right .24s cubic-bezier(.4,0,.2,1),
    /* **组头自己不再着色**（连过渡也不要）：颜色全部由容器那层 .075 提供，
       组头两态都是 transparent。收起时容器矩形正好等于组头矩形、颜色不变，
       所以收缩全程亮度恒定（2026-11-28 用户：「收起的一瞬间好像父级框颜色会有
       一丢丢变化」—— 那是容器 .075 淡出 + 组头 .075 淡入两条 .24s 曲线叠加的结果）。
       ⚠️ 别把 background 写回 .075：它压在容器上，两层同色叠成 ≈.14 会闪白。 */
    background-color 0s}
/* 展开后组头**收进容器 padding 里**，靠自己的 padding 减少 6px 抵消
   （2026-11-28 用户：「展开和未展开 的文本发生偏移了」→ 后来又「圆角不一致」）。
   成因：收起时组头就是格子本身，文字 left = 格左 + 12（它自己的 padding）；
   展开后被 --cell--open 的 padding:6px 又包了一层 → 文字 left = 格左 + 18，
   点开前后名字和金额整体右移 6px，旁边的独立行却不动，看着像错位。
   容器那 6px padding 不能去（外框要比里面各行宽 6px，是用户点名要的形状）。
   两版补法都试过：
   · 负 margin -6（旧）：内容位置对了，但组头盒被撑到跟容器同宽 —— 左右两端的圆角
     直接压在外框上，外框只剩上下两条边，观感是「一个怪矩形」，而且内外弧线对不上。
   · **padding 12 -> 6（现在）**：盒左 = 容器左 + 6、padding 6 → 内容仍是容器左 + 12 ✔；
     组头盒与子行盒等宽同左，外框四周均匀，内外圆角同心 ✔。
   ⚠️ 别把 padding 归零：那样内容会往左跑 6px，三角跟着一起动（0 那一版踩过）。
   ⚠️ 覆盖规则必须写满 .balance-pop__grid.balance-pop__grid--cell--open（0,4,0），
   只写三个类（0,3,0）会被上面这条 0,4,0 的共有规则压掉。 */
.balance-pop__grid.balance-pop__grid--cell--open > .balance-pop__row.balance-pop__group{
  /* 盒**外扩回容器外沿**（2026-11-28 用户：「展开动画是从原样拉高成图二样式」）：
     收起时组头盒 = 列宽、18px 圆角；展开后若还留在容器 padding 里，盒就左右各缩 6px、
     上边也缩 6px —— 动画看着像「这块先变小、再长高」，不是"原样拉高"。
     现在用负 margin 顶回容器外沿：盒 = 列宽、18px 圆角，与容器（也是 18px）**完全重合**，
     动画只剩高度在变。padding 仍是 12 → 内容恒在「容器左 + 12」，两态一个像素都不动。
     ⚠️ 负 margin 会盖住外框 —— 只在组头**背景透明**时成立，见下一条。
     ⚠️ 特异性 0,4,0，别写成三个类（会被共有规则压掉）。 */
  margin-left:-6px;margin-right:-6px;padding-left:12px;padding-right:12px;
  /* 展开态组头**必须透明**：容器那层整块 .06 已经兜住这一格，组头再留 .075 就叠成 ≈.13
     （= 用户说的「点击的时候会变白」「点击展开一瞬间 为什么会有高亮」）。
     两态切换靠「容器 .06 / 组头 .075」在同一帧互换，所以组头那条 transition 里
     **不许有 background-color** —— 一旦淡出，中间帧就会和容器的 .06 叠出高亮。
     ⚠️ 也别把 .075 写回来（同样是叠），这里是唯一的正确值。 */
  background:transparent;
  /* 为什么是 .016（2026-11-28 用户：「展开时 父级框颜色比较白」）：
     容器是 .06、组头再叠一层就变亮。要"组头区与收起态一模一样、外框仍比它暗一档"，
     只能让组头补到 .075 的等效亮度：.06 + x*(1-.06) = .075 → x ≈ .016。
     于是展开态三档：外框 .06（48）、组头区 .075 等效（51 = 收起态那一格）、子行 .06+.075（63）。
     ⚠️ 别写回透明的 .016 之外的值：transparent 会让组头区掉到 .06（比收起态暗），
     .075 会叠成 ≈.13（比子行还白）。 */
  /* 展开方向：background-color 必须**瞬切**（不能带 .24s，否则淡出时和容器 .06 叠成 ≈.13）。
     这里必须重写整套 transition —— 只写 background-color 会把继承了共有规则的
     margin / padding 过渡一起抹掉，展开那一刻内容会瞬跳 6px。
     ⚠️ 选择器必须带满 .balance-pop__grid.balance-pop__grid--cell--open（0,4,0）：
     共有规则是 .balance-pop__grid.balance-pop__grid--cell > …group（0,4,0），
     写成 .balance-pop__grid--cell--open > …（0,3,0）会被它压掉，padding 静默失效。 */
  transition:margin-left .24s cubic-bezier(.4,0,.2,1), margin-right .24s cubic-bezier(.4,0,.2,1),
    padding-left .24s cubic-bezier(.4,0,.2,1), padding-right .24s cubic-bezier(.4,0,.2,1),
    background-color 0s}
/* 今天只有一条会话时独占整行，别留半格空白（--one 由 JSX 按 rows.length 挂） */
.balance-pop__grid--one > .balance-pop__row{grid-column:1 / -1}
/* 一格里的会话行：标题占满整格一行，token 与金额在第二行左右分列。
   ⚠️ 别退回「swatch + 标题 + token + 金额」四段横排：半宽只有 ~145px，
   token(46px) + 金额(52px) + 三段 gap 一占，标题只剩 ~25px，等于只剩一个省略号。
   两行式下标题能拿到整格宽度，token 和金额各占第 2 行一头。 */
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full){
  display:grid;grid-template-columns:3px minmax(0,1fr) auto;grid-template-rows:auto auto;
  column-gap:10px;row-gap:1px;align-items:center;
  /* 每一行是一个**淡色块**，不是描边框（2026-11-28 用户「框改为色块吧 框怪怪的」——
     一圈 20% 白的描边在深色面板上像"套了个塑料壳"，看着廉价；改成半透明底料，
     跟项目里 notice / newcue 那套「用底料分层」的做法一致）。
     ⚠️ 底色别超过 10%：这是行背景，不是卡片，太实会盖住下面的网格线。
     ⚠️ DSH 没有全局 border-box —— 这条规则现在没有 border 了，但 padding 还在，
     声明留着不碍事，以后谁再加 border 也不至于溢出。
     ⚠️ align-self:start 不能省：同一行里左边要是展开成三行，这个只有一行的
     格子会被拉伸成同样高 —— 用户截图里右边那个「电脑」就是这么被拉成一大块的。 */
  box-sizing:border-box;align-self:start;
  /* 2026-11-28 用户：「不要胶囊了 改成矩形吧」—— 会话行 / 组头 / 单会话统一 10px 圆角。
     上一版是 999px 全胶囊（当时为了跟并排的单会话对上形状），现在整套改方：
     行 10px、展开容器 24px，内外差两档，一眼能分出"外层容器 / 内层条目"。
     ⚠️ 只改这一处：组头和子会话都靠这条共享规则，别在别处再写行圆角。 */
  /* 2026-11-28 用户：「让每一个项的圆角 跟父级展开时的圆角一样」—— 行圆角对齐容器的 24px。
     ⚠️ 行高 47px，24px 半径已经超过一半（23.5），所以左右两端会被 clamp 成半圆，
     看起来接近胶囊。这是用户点名要的效果，别再按「矩形」那条旧结论改回 10px。 */
  background:rgba(255,255,255,.075);border-radius:18px;
  padding-left:12px;padding-right:12px;
}
/* 展开时**整组外面再套一个大色块**，组头降级成里面的标签（2026-11-28 用户：
   「展开是一个大的框 框起来 然后里面用小框给对话框住」→「你改为用胶囊吧」→
   「展开的时候就不要胶囊了 用圆角一样的矩形代替」→「框改为色块吧 框怪怪的」）。
   最终形态：**容器是 12px 圆角的大色块，里面每一行是胶囊色块**。
   大胶囊包三行时两端弧得太厉害、整块像个橄榄球，所以容器退成矩形；
   每一行本身还是单行，胶囊才是它的正常形状，也才能跟并排的单会话对上。
   ⚠️ 容器底色要比行更淡（.10 vs .16），否则两层同样浓度看不出层级。
   ⚠️ **容器绝不能低于 .10**：踩过两级 —— .03 完全看不见，.06 用户还是圈出来问「外框呢」。
   真实面板比台架更暗、截图还有压缩，6% 的差在肉眼和压缩里都会被吃掉。
   **暗底上的半透明层，先按 10% 起算，别拿 3% / 6% 当默认。**
   ⚠️ **圆角 24px 是跟行的胶囊"R 角一致"算出来的**（2026-11-28 用户：「R角一致就行了」）：
   行高 47px、胶囊半径 47/2 = 23.5px，所以容器取 24px，内外圆弧看起来是同一档。
   别写 999px —— 容器高 ~150px 时半径会被 clamp 到 75px，整块变成橄榄球（试过，被打回）。
   别写 999px —— 容器高 ~150px 时半径会被 clamp 到 75px，整块变成橄榄球（试过，被打回）。
   也别写 12px —— 那比方块只圆一点点，跟胶囊不是一套。
   ⚠️ 大色块必须同时写 --cell--open 两个类：容器只有 --cell 时是收起态，
   那时外层不能有底色，否则收起组会出现「大块里套一行」的双层块。
   ⚠️⚠️ **上面这段注释曾经被一个多余的 星号+斜杠 提前收尾**（2026-11-28 用户：
   「就是展开的时候 没有给全包起来」）。症状极其隐蔽：后面那两行中文变成裸文本，
   CSS 解析器从这里开始丢弃，一路吞掉下面 .balance-pop__grid--cell--open **整条规则** ——
   容器没有底色、没有圆角、没有 padding，展开组和收起组在视觉上完全一样。
   语法检查通过、反引号计数正常、selftest 也全绿，因为它只查字符串不查 CSS 语法。
   改这块注释时：**一个块注释只许一处收尾**，多写一处就吞规则。 */
.balance-pop__grid--cell--open{
  /* 2026-11-28 用户：「展开的时候 不要变颜色」—— 容器**不填色**，只负责缩进和圆角。
     之前这里挂了 .075~.16 的底色，展开组会比旁边的独立行明显亮一块，看着像"选中态"。
     现在展开前后只有两处差别：三角转向、多出几行；每一行自己那层 .075 就是全部底色。 */
  /* 2026-11-28 用户连说两次：「展开的时候 不要变颜色」「我的意思是展开的时候 颜色不要变」
     —— 指的是**组头自己**点开后不能换底色。所以这里不填色，组头两态都保留 .075，
     层级改用**几何缩进**表达（子行左缩 16px），不再靠叠色。 */
  /* 2026-11-28 用户：「我的意思是 只动颜色 因为太白了」—— 圈的是组头那一格。
     组头展开时透明，露出来的就是这层容器底色，它原来 .16 跟子行叠完几乎一样亮。
     现在容器压到 .06：组头区变淡，子行是 .06 + .075 叠出来的一档，层级仍在。
     ⚠️ 只改这个数值，别动 padding / 圆角，形状是定死的。 */
  box-sizing:border-box;background:rgba(255,255,255,.075);
  /* 2026-11-28 用户：「展开动画是从原样拉高成图二样式」—— 这块底色就是"原样那块"本身：
     圆角与收起态的行**同为 18px**（原来是 24，展开时外轮廓突然变圆，就是"圆角不一致"），
     组头用负 margin 顶回它的外沿、同宽同圆角，动画里只有高度在变。
     颜色：容器 .06 与组头 .075 在**同一帧**互换（组头那条 transition 不许带 background-color），
     所以不会出现中间帧叠成 ≈.13 的高亮。
     ⚠️ 24px 那版已废弃：外轮廓 24 + 内行 18 会同时存在两个圆角。
     ⚠️ 容器 padding 仍是 6px（子行要比外框窄 6px/边），组头靠负 margin 抵消回去。 */
  /* 顶部不留 padding（0 6px 6px）：组头必须与外框顶边齐平，否则展开瞬间它整体下移 6px
     —— 就是当年那句「展开和未展开的文本发生偏移了」。左右 6px 给子行留出外框，底部 6px 收口。 */
  border-radius:18px;padding:0 6px 0;
}
  /* ⚠️ 这里**不再自己写 transition**：padding / 圆角 / 底色的过渡统一由
     .balance-pop__grid--cell 那条（两态共有）提供。写在这里只是重复声明，
     而且一旦和那边不同值就会让展开方向和收起方向不一致。 */
/* 展开 / 收起的**几何**：动画期间只让高度、亮度、内边距做功，横向一个像素都不许动。
   2026-11-28 用户：「缩小的一瞬间有点怪怪的 还有 缩小的时候 父级不要变白」→
   第一版把 padding 延迟到动画结束再瞬切，结果用户又发现「缩小的时候为什么会大小」：
   padding 还在的那 .24 秒里容器高度 = 组头 + 12px 内边距，动画结束时那 12px 瞬间消失，
   **高度会突缩一下**。所以改回**全程平滑**，横向位移靠三层补偿抵消：
    · 组头的负 margin（0 ↔ -6px）抵消容器 padding（6 ↔ 0）；
    · 子行容器的正 margin（6 ↔ 0）抵消容器 padding（0 ↔ 6）—— 见下面 .balance-pop__grows-inner；
   三者同值同曲线，组头和子行的 left / 宽度在整个动画里恒定（left 恒为容器左 + 6）。
   2026-11-28 用户：「缩小的时候 父级不要变白」：组头自己那层 .075 原来在收起瞬间
   从 transparent 直接跳回 .075，而容器的 .06 还在慢慢淡出 —— 中间帧接近 .135，
   比任何稳态都亮。现在**组头的 background-color 也走 .24s**，组头区域全程
   在 .06 ~ .075 之间平滑。
   ⚠️ 底色起点写成 rgba(255,255,255,0) 而不是留空（= transparent）：transparent 按
   rgba(0,0,0,0) 参与插值，中途会经过偏暗的灰，观感是"先变暗再亮"。 */
/* ⚠️ 这条规则**只放过渡**，不许再写 background-color —— 它排在
   .balance-pop__grid--cell--open 之后，两者特异性同为 0,1,0，后写的会赢，
   写在这里的起点色会把展开态的 .06 底色整个盖掉（2026-11-28 用户：「你给我整体的框改没了」）。
   起点色写在最早那条 .balance-pop__grid--cell 里（见上面 --cell 的 grid-template-columns 那条）。
   ⚠️ 2026-11-28 第五轮：**background-color 不再参与过渡**（用户：「缩放的时候我感觉还是
   怪怪的 然后我截图发现 怎么有个很淡的框」）。框就是这层 .06 的容器底色 —— 它跟着
   padding 一起用 .24s 淡出，动画中间那几帧会在组头周围留一圈比面板底略亮的圆角矩形，
   极淡但截图一眼就看得见。几何（padding / border-radius）必须继续平滑，否则高度会
   突缩 12px（上一轮踩过）；底色则不需要平滑 —— 它只是"有没有外层"的标识，
   瞬切既不会跳动，也不会在动画里留下那道框。展开方向同理：底色紧接着 padding
   一起长大，观感反而更干净。 */
.balance-pop__grid--cell.balance-pop__grid--cell--open{
  /* 展开方向：底色**立刻**出现（框当场满尺寸，之后只是拉长）。
     ⚠️⚠️ 这里**必须写双类**（0,2,0）：单类 --open 的特异性也是 0,1,0，而下面那条
     「收起方向延迟撤色」的 .balance-pop__grid--cell 正好排在它**后面** —— 同权重、后写赢，
     展开方向会连带吃到 .24s 延迟（2026-11-28 用户：「父级框怎么消失了」：展开后
     容器底色一直不出现，组头区直接露出面板底）。双类才与书写顺序无关。 */
  transition:padding .24s cubic-bezier(.4,0,.2,1)}
.balance-pop__grid--cell{
  /* 收起方向：底色**保持到高度收完**再瞬切（2026-11-28 用户：「收起动画时 父级框怎么直接
     消失了 收起跟展开是一样的原理 一个是拉长 一个是变短」）。
     只写 background-color 0s 的话，收起那一帧框就没了、而高度还要缩 240ms —— 看到的是
     "框突然消失"，不是"框变短"。这里用 0s + .24s 延迟：整个收缩过程框都在（左右 padding
     同步从 6 收到 0），结束时容器矩形已经等于组头，颜色再撤掉，几何上一点不跳。
     ⚠️ 展开方向不能延迟（框要立刻出现），覆盖在 --cell--open 那条上。 */
  transition:padding .24s cubic-bezier(.4,0,.2,1)}
/* 格子内部**不许再有 row-gap**（2026-11-28 用户贴图：「这间距怎么不一样了」）。
   加了展开容器之后格子有两个 item（组头 + .balance-pop__grows），而 grid 的 gap
   是两个 track 之间的固定间隔 —— 展开容器高度算 0，那 4px gap 照样实打实占着，
   收起态的组块就比旁边的单会话行高 4px，列内间距看着忽大忽小。
   给 item 上负 margin 也救不了：track 尺寸由 gap 决定，不随 item 的 margin 变。
   现在组头与第一子行之间的 4px 改由 .balance-pop__grows 的 margin-top 提供，
   只在展开时出现（收起 0、展开 4px，跟高度同一条曲线）。 */
.balance-pop__grid--cell{row-gap:0}
/* 子会话的展开动画（2026-11-28 用户：「展开导致小浮窗变高时 能不能添加动画
   当前窗口变高太生硬了」）。
   用 grid-template-rows 0fr → 1fr：这是唯一能对「内容高度 auto」做纯 CSS 过渡的办法，
   不必在 JS 里量高度再写死 px（写死还要另外处理收起、滚动条出现、窗口缩放三种情况）。
   ⚠️ 四条属性缺一不可：外层要 display:grid + 0fr，内层要 min-height:0 + overflow:hidden。
   只写 0fr 不裁内容的话，子行照样溢出显示，而轨道高度是 0 —— 等于什么都没变。
   ⚠️ 内层还要覆盖成单列（它带着 balance-pop__grid）。行内四段子网格靠
   .grid > .row:not(--full) > … 的直接子选择器画，类不能丢。
   ⚠️ margin-top 是组头与第一子行之间的那 4px（格子的 row-gap 已被清成 0，见上面那条）：
   收起 0、展开 4px，跟高度同一条曲线 —— 不能写成定值，否则收起态又凭空空出 4px。
   ⚠️ 子行缩进（--nested 的 padding-left:8px）原规则挂的是 .balance-pop__grid--cell > .row
   直接子选择器，包进这层之后不再命中，所以下面单独补一条。 */
.balance-pop__grows{display:flex;flex-direction:column;justify-content:flex-end;height:0;min-width:0;
  /* margin-top 恒为 0：组头与子行之间那 4px 间距改由 padding-top 提供，
     这样间距里填的是本层背景（与组头同色），而不是露出来的容器（暗一档）。
     2026-11-28 用户指着组头下沿那条缝：「怎么还是隐隐约约有白框」——
     缝一露容器色，组头就被这条暗线框出来了。 */
  margin-top:0;padding-top:0;overflow:hidden;
  transition:height .24s cubic-bezier(.4,0,.2,1),
    padding-top .24s cubic-bezier(.4,0,.2,1)}
.balance-pop__grows--open{padding-top:0px}
/* 子行容器的左右 margin 是**容器 padding 的补偿**（2026-11-28 用户：
   「缩小的时候为什么会大小」）。容器 padding 6 ↔ 0 在动画里平滑变化，
   子行的 left 本来是「容器左 + padding」，会跟着横移 6px、宽度变 12px。
   给它同样的反方向 margin（收起 6 ↔ 展开 0）之后：
     left  = padding + margin = 恒为 6
     宽度  = 容器宽 - 2*padding - margin*2 = 恒定
   所以横向全程不动，只有容器的内边距在收 —— 高度因此也是连续的，不会在收尾时突缩。
   ⚠️ 必须和 padding 同值同曲线，否则动画中途会看到一行横向慢移。 */
.balance-pop__grows-inner{flex:0 0 auto;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;
  align-items:stretch;
  margin-left:6px;margin-right:6px;
  /* 2026-11-28 用户：「像抽屉一样拉出来和推进去的感觉」，随后又两次校准：
     「怎么收起的时候不是（父级框在缩短）」—— 抽屉的**出口**就是外框底边，
     所以内容永远贴住底边：外框往下长 = 内容被拉出，外框往上收 = 内容被推回。
     内层不写高度、不写 transform、不写 opacity：高度归 0fr 行（min-height:0 才能收干净），
     位移由 flex-end 的"底边对齐"自然产生 —— 露在框外的部分被 .balance-pop__grows 裁掉。
     ⚠️ 改成 flex-start 会在收起时把一行切剩上半截（用户截图里那条"测试测试"残影）。 */
  transition:margin-left .24s cubic-bezier(.4,0,.2,1),margin-right .24s cubic-bezier(.4,0,.2,1)}
.balance-pop__grows--open > .balance-pop__grows-inner{margin-left:0;margin-right:0;
  /* 展开：横向 margin 收放到 0（抵消容器 padding）。 */
  transition:margin-left .24s cubic-bezier(.4,0,.2,1),margin-right .24s cubic-bezier(.4,0,.2,1)}
.balance-pop__grows-inner > .balance-pop__row.balance-pop__row--nested{padding-left:6px;border-radius:18px;flex:0 0 auto;align-self:stretch;width:100%;
  /* 子行与普通行同亮度（2026-11-28 用户：「你看看里面的颜色分层」）：原来直接吃共享行的 .075，
     叠在容器 .06 上就比面板上的普通行（51）亮一档（66），整组看着像"选中态"。
     改成 .016 与组头同档 —— .06 + .016*0.94 ≈ .075 = 51，与所有普通行一致；
     行、行间缝、外框只剩「51 / 48」两级差。 */
  background:rgba(255,255,255,.06)}
.balance-pop__grows-inner > .balance-pop__row.balance-pop__row--nested:last-child{margin-bottom:6px}
/* 组头**收起和展开同一个样子**（2026-11-28 用户：「展开的时候 不要变颜色」）：
   收起时它是网格里的一格，展开时它是组里的标题行 —— 两态都保留那层 .075 底色，
   视觉上唯一的差别是三角转向、下面多出几行。**不要再写 --group--open{background:transparent}**：
   那一版会让组头展开时突然变透明，用户看到的就是"点一下颜色就没了"。
   ⚠️ 注释里一个反引号都别写 —— 这是第五次踩，模板串会当场被截断，
   症状是「后半截 CSS 全消失、语法检查却通过」。 */
/* 组头收起有底色、展开时裸（2026-11-28 用户贴两图对比确认的样式）：
   收起时它就是网格里的那一格，自己带 .075；展开时由外层容器 .16 兜住整组，
   组头降级成里面的标签。判据是组头自己身上的 --open。
   ⚠️ 必须同时写 row 和 group 两个类名 —— 上面那条 :not() 特异性 0,3,0，单个类压不住。 */
.balance-pop__grid--cell > .balance-pop__row.balance-pop__group--open{background:transparent}
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__swatch{grid-column:1;grid-row:1 / span 2;align-self:center}
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__name{grid-column:2 / span 2;grid-row:1}
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__meta{grid-column:2;grid-row:2;justify-self:start}
.balance-pop__grid > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__amount{grid-column:3;grid-row:2;justify-self:end;min-width:0}
/* 独占整行时回到原来的一行四段（半宽才需要两行），并且按单列压一档（见 --nested 那条） */
.balance-pop__grid--one > .balance-pop__row:not(.balance-pop__row--full){
  display:flex;align-items:baseline;gap:8px;padding:3px 6px;font-size:11.5px}
.balance-pop__name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-pop__meta{flex:none;color:var(--dsw-alias-label-tertiary,#9a9a9e);font-size:10.5px;font-variant-numeric:tabular-nums}
.balance-pop__amount{flex:none;min-width:62px;text-align:right;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e8);
  font-variant-numeric:tabular-nums}
/* 会话行前的小色块：按金额排序后给个视觉锚点。
   2026-11-28 用户：「添加一个矩形的颜色框 带圆角的」。原来 3×11 / 圆角 2px 只是根竖线，
   远看几乎不存在（对照图里改前那根要贴到屏幕上才看得见）。现在是 6×14 / 圆角 4px：
   宽高比 1:2.3、圆角约占短边的 2/3，一眼能认成"圆角矩形"而不只是"线"；
   宽度 3 → 6 只多 3px，两列格子 ~229px 里标题仍放得下。 */
.balance-pop__swatch{flex:none;width:6px;height:14px;border-radius:4px;background:rgba(77,107,254,.85)}
/* 单列行的色块收一档（2026-11-27 用户：「左边的色块也要调整大小」）：
   单列行高从 26px 压到 20px（见下面那条 padding），色块按同一比例收一档：
   宽仍是 6px，高 14 → 10（占行高 50%），圆角跟着收到 3px。
   两列格子里的色块保持 6×14：那格里行本来就是两行高，跟单列不是一个尺度。 */
.balance-pop__row--nested > .balance-pop__swatch,
.balance-pop__grid--one > .balance-pop__row:not(.balance-pop__row--full) > .balance-pop__swatch{
  width:6px;height:10px;border-radius:3px}
/* 插件同步那条的色块是**橙色**（2026-11-28 用户：「插件调用前面的胶囊颜色改为橙色」）。
   ⚠️ 别跟「网页工具」那条撞色：那条走 warning 琥珀（#d97706，偏棕），这里用亮橙 #ff8a3d ——
   6x14 的小色块上一亮一暗才分得开，同一个橙会看成同一类。 */
.balance-pop__swatch--plugin{background:rgba(255,138,61,.9)}
/* 父级分组栏（2026-11-27：「如果父级是一样的 添加一个展开和收起的栏」）：
   同一项目目录下有多个会话时，上面多一行组头，点它展开 / 收起组内的会话行。
   ⚠️ 组头用 div、不用 button：面板在 flex 列里，button 自带 UA 的
   font/padding/边框会把它顶成 30px 以上，还会把箭头挤歪。
   role/tabIndex 只是为了键盘可达，点击走 onClick。 */
.balance-pop__group{display:flex;align-items:baseline;gap:6px;min-width:0;padding:6px;border-radius:7px;
  font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary,#b9b9bd);cursor:pointer;user-select:none}
.balance-pop__group:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
/* 箭头用 CSS 三角画，不用 ▸ 字符：那个字符在很多字体里被渲染成一个点，
   在高 DPI 下几乎看不见（预览图里就是个小方块）。 */
.balance-pop__group-caret{flex:none;align-self:center;display:inline-flex;align-items:center;justify-content:center;
  width:14px;height:14px;color:rgba(77,107,254,.95);
  transition:transform .12s ease;transform-origin:50% 50%}
/* 三角用色块的蓝（2026-11-28 用户：「把前面的箭头改成 跟别的一样风格的三角形 蓝色的
   稍微明显一点」）。原来跟说明文字一个灰，缩到 5×8 之后基本看不见。 */
.balance-pop__group-caret::before{
  /* 2026-11-28 用户：「这个三角形和别的风格感觉不太一样 可以改大一点 然后尖角可以带弧度的」。
     原来的 border 三角是**纯尖角**，跟面板里 24px 圆角的一切都对不上，而且只有 5.5×9 太小。
     border 三角做不出圆角（三个角都是浏览器画的斜接），所以换成 SVG mask：
     一个实心三角加 stroke-linejoin:round，描边把三个尖角都磨圆，再用 mask 抠出来上色。
     ⚠️ mask 用 encodeURIComponent 编码后塞进 url()，**必须双引号包裹** ——
     模板串里出现反引号会把后面半截 CSS 全截断（踩过五次）。 */
  content:"";display:block;width:14px;height:14px;
  background:currentColor;
  -webkit-mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%2014%2014'%3E%3Cpath%20d%3D'M4%202.4%20L10.6%207%20L4%2011.6%20Z'%20fill%3D'black'%20stroke%3D'black'%20stroke-width%3D'4.4'%20stroke-linejoin%3D'round'%20stroke-linecap%3D'round'%2F%3E%3C%2Fsvg%3E") center / contain no-repeat;
  mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%2014%2014'%3E%3Cpath%20d%3D'M4%202.4%20L10.6%207%20L4%2011.6%20Z'%20fill%3D'black'%20stroke%3D'black'%20stroke-width%3D'4.4'%20stroke-linejoin%3D'round'%20stroke-linecap%3D'round'%2F%3E%3C%2Fsvg%3E") center / contain no-repeat}
/* 组头三角的入场：**从竖着的胶囊摊开成三角**（2026-11-28 用户：「对话前面不是有一个
   竖着蓝色胶囊吗 从胶囊变到三角形 然后就行了」）。
   起点用 clip-path 只露出 mask 的左侧那一条 —— 三角左边本来就是一条竖边（M4 2.4 L4 11.6），
   带 stroke-linejoin:round 的两个圆角，裁到 6px 宽就是一个竖胶囊，终点是完整三角。
   ⚠️ 不要用 mask-size 做这个动画：mask 现在写的是 contain，改 size 是**缩放整个三角**
   （压扁成一条），不是裁切。
   ⚠️ 只在「刚升级」那一帧挂 --morph，见 grewIntoGroup()。 */
@keyframes balance-pop-caret-morph{
  0%{clip-path:inset(0 8px 0 0);opacity:.85}
  48%{clip-path:inset(0 7px 0 0);opacity:.95}
  100%{clip-path:inset(0 0 0 0);opacity:1}
}
/* 2026-11-28 用户：「前面文字前面的胶囊变到三角形要过度动画 捏成三角形的一样」——
   上面 keyframes 的 48% 帧就是那个「捏」：前一半只放开 1px，观感是那根竖胶囊**被捏住**
   停在原地，后一半才「啪」地弹开成三角。曲线带一点过冲（1.32）给这一下加力，
   inset 的负值浏览器自己夹到 0，不会把三角裁掉。
   ⚠️ 别改成线性：线性放开就是「一条竖线匀速长成三角」，没有捏的手感。 */
.balance-pop__group-caret--morph::before{animation:balance-pop-caret-morph .36s cubic-bezier(.34,1.32,.64,1)}
.balance-pop__group--open .balance-pop__group-caret{transform:rotate(90deg)}
/* 组头文字也跟着交代「这一格从单个会话变成了一个项目」（2026-11-28 用户：
   「还有文字标题变动的动画」）。三角那边是形状变化，文字这边是「换了一张脸」——
   旧标题（会话名）在升级那一帧已经被卸载，节点不在了，做不出交叉淡化，
   所以走**淡入 + 3px 上浮**：读起来是标题被捏出来，不是硬切。
   ⚠️ 三个 span 都不加 animation-delay —— 带 delay 又不带 fill-mode backwards 时，
   delay 那几十毫秒里元素按基态（opacity 1）显示，动画一开始反而先闪一下再回 0。
   ⚠️ 也不写 animation-fill-mode：100% 帧与基态完全一致（opacity 1 / transform none），
   播完自然回落，行上不残留 transform（常驻 transform 会让文字进合成层发虚，数字糊过）。 */
@keyframes balance-pop-group-text-in{
  0%{opacity:0;transform:translateY(3px)}
  100%{opacity:1;transform:none}
}
.balance-pop__group--grew .balance-pop__name{animation:balance-pop-group-text-in .32s cubic-bezier(.4,0,.2,1)}
.balance-pop__group--grew .balance-pop__meta{animation:balance-pop-group-text-in .32s cubic-bezier(.4,0,.2,1)}
.balance-pop__group--grew .balance-pop__amount{animation:balance-pop-group-text-in .32s cubic-bezier(.4,0,.2,1)}
/* 组头的名称 / 会话数 / 合计改用会话行那三个类（--name / --meta / --amount），
   原因见上面「组头在格子里也走两行式」那段 —— 独立一套类名会在 grid 里丢掉定位。 */
/* 组内会话行缩进一档，视觉上挂到组头下面。
   单列压一档（2026-11-27 用户：「如果是单列的话 每块小一点 左边的色块也要调整大小」）：
   两列格子是被半宽逼出来的紧凑排法，单列沿用同样的 padding 就变成一行一个、又高又稀 ——
   行高 26px 降到 20px（padding 上下 6 → 3、字号 12 → 11.5），缩进仍是 19px。
   ⚠️ 别再往下压：padding 2px 时行高只剩 18.5px，两行会对成一坨（实测过）。 */
.balance-pop__row--nested{font-size:12px}
/* 网页工具费那一行的色块：与同步费的蓝区分开 */
.balance-pop__swatch--web{background:var(--dsw-alias-state-warning-primary,#d97706)}
.balance-pop__empty{padding:18px 12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
/* 时间线曲线 */
/* 图与明细之间的分隔线（两个浮窗合并后的接缝） */
.balance-pop__hr{height:.5px;margin:8px 0 6px;background:var(--dsw-alias-border-l1,rgba(127,127,127,.16))}
/* 合并面板里那句「N 个会话 · 合计 …」，别让它贴着上一行图 */
.balance-pop__sub--inline{margin:0 0 5px;padding:0 2px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary,#9a9a9e);font-variant-numeric:tabular-nums}
.balance-pop__chart{position:relative;padding:2px 2px 0}
.balance-pop__svg{display:block;width:100%;height:auto;overflow:visible}
/* 图表要能接键盘（方向键逐分钟），所以挂了 tabIndex —— 于是浏览器给 SVG 画了一圈
   焦点框，在深色卡片上是整整一道白边（2026-11-27 用户截图「怎么回事」）。
   键盘用户另有可见反馈：胶囊本身会跟着动，不需要这圈 outline。 */
.balance-pop__svg:focus,.balance-pop__svg:focus-visible{outline:none}
/* 曲线语言（2026-11-26 用户给了参考图：绿线 + 虚分隔 + 右侧金额，
   不要红绿色块带、不要图例）。 */
.balance-pop__axis{font-size:9px;fill:var(--dsw-alias-label-tertiary,#9a9a9e);font-variant-numeric:tabular-nums}
/* 轴两端的刻度线（2026-12-03 用户：「添加0点和24点的时间刻度」）。
   标签本来就有（0:00 / 24:00），缺的是贴着色块底边的**刻度短竖线** ——
   两端只有文字、没有起止标记，色块量到哪儿看不出来。
   竖线在 preserveAspectRatio=none 下会被横向压细，所以走 vectorEffect 关掉缩放。 */
.balance-pop__xtick{stroke:var(--dsw-alias-label-tertiary,#9a9a9e);stroke-opacity:.75;stroke-width:1.5}
/* 跨天时曲线淡出（见 .balance-pop__plotbody 的内联 opacity）。 */
.balance-pop__plotbody{transition:opacity .34s ease}
@media(prefers-reduced-motion:reduce){.balance-pop__plotbody{transition:none}}
/* 纵轴金额刻度提亮（2026-11-27 用户：「顶部的刻度是不是太不明显了」）。
   原来 9.5px + label-secondary，在深色色带上基本涂开；
   现在提到 10.5px、primary 色、加一档字重，数字才读得出来。 */
/* ⚠️ stroke-width 不能太粗：11px 字的笔画才 1px 宽，描边沿轮廓内外各扩一半，
   3px 描边会把字形内部也填满 —— 整个「¥15」变成一块黑瘩瘩，
   在深色背景上看上去就是「消失了」（2026-11-27 用户：「bug了 怎么消失了」）。
   现在 2px：比原来的 2.4px 还细一点，但描边色从 .55 提到 .82，对比反而更强。 */
.balance-pop__axis--value{fill:#ffffff;font-size:11px;font-weight:600;letter-spacing:.2px;
  paint-order:stroke;stroke:rgba(0,0,0,.82);stroke-width:2px;stroke-linejoin:round}
/* 峰谷切换处的虚竖线（09:00 / 12:00 / 14:00 / 18:00） */
/* 峰谷底色：高峰暖橙、空闲淡绿。只给 fill、不给 opacity ——
   色带铺在面积图下面，opacity 会连曲线一起压暗。 */

.balance-pop__band--peak{fill:rgba(226,152,88,.105)}
.balance-pop__band--offpeak{fill:rgba(46,168,118,.075)}
.balance-pop__grid{stroke:rgba(255,255,255,.22);stroke-width:1}
/* 横向金额刻度线：比竖向分界线淡一档，免得和峰谷分界抢注意力 */
.balance-pop__grid-h{stroke:rgba(255,255,255,.09);stroke-width:1;stroke-dasharray:2 4}
/* 曲线下方极淡的绿雾，别做成实心块 */
/* 曲线下方的填充按**峰谷分段**上色（2026-12-01 用户：「是线经过留下的那个颜色」）。
   这里只是兜底色，实际颜色来自 <linearGradient> 的内联 fill —— 别在这条上写死绿，
   否则 CSS 的 fill 会盖掉 SVG 的 presentation attribute，分段永远不生效。 */
.balance-pop__area{fill:rgba(34,197,94,.10)}
/* 跨天时「此刻」的白条从右端滑回 0 点（2026-11-28 用户：「我要的是白条往左滑动到
   0点位置 数据清零」）。曲线是 SVG d 属性、没法插值，但白条只是纯平移 ——
   起点位移量由 --now-dx 给（= 绘图区宽度），滑完正好落到今天的 x 上。 */
@keyframes balance-pop-now-slide{
  0%{transform:translateX(var(--now-dx,0px))}
  100%{transform:none}
}
/* ── 打开时**不做**入场动画（2026-11-27 用户：「打开的时候不要动画了」）──
   要的是 y 轴档位变化时的缩放：¥1 → ¥2 → ¥5，整张图从旧高度展开到新高度，
   看的是"刻度换档"这个动作，不是"窗口弹出来"。
   做法：金额上界变了就给绘图组换 key 重挂，并从旧比例 scaleY 展开到 1。
   --balance-zfrom 由上一档 / 这一档算出来（¥1→¥2 就是 .5，¥2→¥5 是 .4）。 */
/* y 轴数字换档淡入：位置直接到位（文字不能 scaleY，会变形），只淡入。 */
/* 换档时数字从上方滚下来（而不是干巴巴淡入）。
   用 both 收尾在 transform:none：常驻节点留下 transform 会让小字号发虚。
   数值本身不变档位也不换 key，只在 targetMaxY 变时重挂一次。 */
@media (prefers-reduced-motion:reduce){
  .balance-pop__tip{transition:none}
}
@keyframes balance-pop-ylabelroll{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
/* ⚠️ 动画**不能**写在基础类上。写在上面等于「每次节点挂载都自动播一遍」，
   而 y 轴数字每次打开浮窗都是新挂载 → 一打开就滚一下
   （2026-11-27 用户：「打开浮窗的时候 这个数字为什么也会动 这个数字的动画
     只在缩放的时候有」）。现在只有档位真的变了才挂 --anim。 */
.balance-pop__axis--value{animation:none}
.balance-pop__axis--value--anim{animation:balance-pop-ylabelroll .34s cubic-bezier(.33,0,.2,1) both}
@media (prefers-reduced-motion:reduce){
  .balance-pop__axis--value--anim{animation:none}
}
/* 换档不做 transform：会把描边、圆点一起拉变形。
   改成逐帧插值纵轴上限（见 animMaxY）：坐标平滑变化、形状不变
   （2026-11-27 用户：「我说的压只是效果 不是真的东西都变形了」）。 */
@media (prefers-reduced-motion:reduce){
  .balance-pop__plot{animation:none}
}
/* 曲线描边的基础色只是兜底 —— 实际颜色来自 defs 里那条 lineGrad 的内联 stroke，
   按峰谷分段（高峰红 / 空闲绿）。别在这条上改颜色，它只决定「没有渐变时」的样子。 */
.balance-pop__line{fill:none;stroke:var(--dsw-alias-state-success-primary,#22c55e);stroke-width:1.8;
  stroke-linejoin:round;stroke-linecap:round}
/* 当前时刻：白竖线 + 绿点 */
/* 悬停：一条细竖线 + 一个白点，跟着鼠标走 */
.balance-pop__hover-line{stroke:rgba(255,255,255,.42);stroke-width:1;stroke-dasharray:2 2;pointer-events:none}
/* 5 分钟采样点：线色的低调版本（不用 opacity —— 色带那边踩过，opacity 会连带影响兄弟节点观感） */
.balance-pop__hover-dot{fill:#fff;stroke:var(--dsw-alias-bg-layer-1,#232324);stroke-width:1.6;pointer-events:none}
/* 悬停提示：绝对定位在图表容器里，translateX(-50%) 居中，两端由 JS 夹回来 */
/* 两行（2026-11-26 用户：「这个第二行显示」）：上行累计、下行本小时。
   两行都做 space-between，金额那一列自然对齐；min-width 让短的那行不至于把数字拉回去。 */
.balance-pop__tip{position:absolute;top:1px;transform:translateX(-50%);display:inline-flex;flex-direction:column;align-items:stretch;gap:0;padding:3px 8px;border-radius:6px;background:rgba(18,18,20,.93);border:1px solid rgba(255,255,255,.10);box-shadow:0 4px 14px rgba(0,0,0,.45);font-size:10.5px;line-height:1.55;white-space:nowrap;pointer-events:none;z-index:2;min-width:96px;
  /* 宽度真正自适应内容（原来 128px 下限拿掉，短内容也能收紧） */
  width:max-content;
  color:var(--dsw-alias-label-primary,#e6e6e8);
  /* ⚠️ transition-property 必须**常驻**，只让 duration 走变量。
     之前是 inline 整串 transition 在 none 和长串之间切换，同一帧里
     transition-property 变了、left 也变了，浏览器经常**不启动过渡** ——
     表现就是「没动画」（2026-11-27 用户：「没动画啊 你加在哪了」）。
     现在 property 不动、时长由 --tip-dur 控制，跟手写 0ms 即可。 */
  /* 宽度不做过渡（2026-11-27 用户：「就自适应长短吧 不要动画了」）。
     之前尝试过 interpolate-size 与 FLIP，前者在本机不生效、后者会与
     「-100%」随宽度变化叠加成中途抽动，已全部撤掉。
     位秶过渡照旧：跟手 0ms，归位按距离。 */
  transition-property:left,top,transform;
  transition-duration:var(--tip-dur,0ms);
  transition-timing-function:cubic-bezier(.4,0,.2,1)}
.balance-pop__tip-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.balance-pop__tip-left{flex:none;display:inline-flex;align-items:baseline;gap:5px}
.balance-pop__tip-tag{flex:none;font-size:10px;color:var(--dsw-alias-label-tertiary,#9a9aa0)}
.balance-pop__tip-time{color:var(--dsw-alias-label-tertiary,#9a9aa0);font-variant-numeric:tabular-nums}
.balance-pop__tip-cost{font-variant-numeric:tabular-nums;font-weight:600}
/* 第三格：鼠标所在那个小时的消耗合计（2026-11-26 用户：「黑胶囊里面加一个当前小时的总消耗」）。
   三级色 + 更细的分隔，别和左边的累计抢注意力。 */
.balance-pop__tip-hour{color:var(--dsw-alias-label-tertiary,#9a9aa0);font-weight:400}
.balance-pop__tip-hourcost{font-variant-numeric:tabular-nums;font-weight:600;color:var(--dsw-alias-label-secondary,#c9c9cd)}
/* 还没到的时段：金额位换成「暂未产生消耗」。
   弱化到 tertiary 且不加粗 —— 它是一句说明，不是一笔钱（2026-11-26 用户：
   「鼠标移到没到的时间点上显示 0 暂未产生消耗」）。
   white-space 已经是 nowrap，这里只用字号压一点点，免得把胶囊撑太宽。 */
/* ⚠️ 字号必须和正常态一致（都 10.5px）。原来 pending 写了 10px，而
   归位瞬间第二行从「暂未产生消耗」切回「¥x.xx」，行高从 15.5 变回 16.3，
   两行相加胶囊矮/高 1.5px —— 看上去就是「自动归位时窗口高度闪一下」
   （2026-11-27 用户）。要缩小字就整体缩，不能只缩一种状态。 */
.balance-pop__tip-hourcost--pending{font-weight:400;color:var(--dsw-alias-label-tertiary,#9a9aa0)}
/* 位数变化时「¥ 被顶出去」（2026-11-26 用户：「我的意思是数字给￥顶到左边 有动画
   不是这种整体滑动」）。
   ⚠️ 金额列是右对齐的，所以位数一变，**右缘固定、左缘（¥）瞬间挪位**——
   要平滑的正是这个左缘。整体 translateX 做不到（右缘会跟着抖），
   得用 scaleX 并且把原点钉在右缘：压缩态的左缘停在旧位置，展开到 1 就是新位置。
   ⚠️ 动画里**绝对不能有 opacity** —— 之前 from 带 opacity:.35，数字先变淡再变实，
   看着就是闪（用户：「变的时候 不要闪啊 为什么数字会闪啊」）。全程不透明。
   触发条件仍然是「整数位数变化」（见 JSX key 里的 indexOf(".")），同位数内静默换值。 */
.balance-pop__tip-cost,
.balance-pop__tip-hourcost{display:inline-block;transform-origin:right center;animation:balance-pop-tip-push .16s cubic-bezier(.22,.72,.28,1) both}
@keyframes balance-pop-tip-push{from{transform:scaleX(.9)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:reduce){.balance-pop__tip-cost,.balance-pop__tip-hourcost{animation:none}}
/* 面板行的悬停提示（2026-11-27：「我说的小浮窗是鼠标悬停时显示的码」）。
   ⚠️ 这三处原来挂的是**原生 title** → 灰底方框、裸 UUID、配色/圆角/层级都不归主题管
   （同日用户：「这个小浮窗的样式不对」）。当时把 title 全删了，结果**功能一起没了**
   （用户：「这个小浮窗直接不显示了」）—— 删样式不等于删功能，正确解法是自绘。
   固定定位 + portal 到 body：面板本身 overflow:hidden，贴着行下方渲染会被裁掉。
   z-index 必须**高于 .balance-pop 的 10050**，否则被面板压住。 */
.balance-pop__code-tip{box-sizing:border-box;position:fixed;z-index:10060;
  max-width:min(340px,calc(100vw - 24px));padding:5px 9px;
  /* 圆角跟面板里的行同一档（2026-11-28 用户：「这个悬停信息的框也改成大圆角」）。
     原来是 6px，在 24px 圆角的行旁边显得是个硬角小方块。提示框高约 34px，
     18px 半径不到一半（17），两端收成饱满的圆角矩形但不会变成胶囊 —— 和行的观感一致。
     ⚠️ 别写 999px：两行内容时高 ~42px，半径被 clamp 成 21px 就成胶囊了。 */
  border:1px solid var(--dsw-alias-border-l2,#45454d);border-radius:18px;
  background:var(--dsw-alias-bg-module-platform,#27272b);
  box-shadow:0 6px 18px rgba(0,0,0,.28);
  color:var(--dsw-alias-label-primary,#f4f4f5);
  font-size:11px;line-height:1.45;white-space:normal;
  pointer-events:none;animation:balance-heatmap-tooltip-in .12s ease-out both}
.balance-pop__code-tip--above{transform:translateY(-100%)}
.balance-pop__code-tip-title{display:block;font-weight:500;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.balance-pop__code-tip-sub{display:block;margin-top:2px;font-size:10.5px;
  color:var(--dsw-alias-label-tertiary,#9a9aa0);font-variant-numeric:tabular-nums;
  word-break:break-all}
/* 当前时刻的白条：两层 drop-shadow 做泛光（近处锐、远处散）。
   2026-11-26 用户：「白条可以添加泛光效果」。 */
.balance-pop__now{stroke:rgba(255,255,255,.92);stroke-width:1.4;transition:opacity .3s ease;filter:drop-shadow(0 0 2.5px rgba(255,255,255,.8)) drop-shadow(0 0 7px rgba(255,255,255,.35))}
.balance-pop__dot{fill:var(--dsw-alias-state-success-primary,#22c55e);
  stroke:var(--dsw-alias-bg-layer-1,#232324);stroke-width:1.4;
  /* 颜色跟着**绿点所在时刻**的峰谷走（2026-12-01 用户：「小绿点根据当前时段变色
     变色的时候需要变色过去 而不是直接瞬间变过去」）。空闲绿、高峰红，与统计页一致。
     transition 写在这里而不是 --peak 那条上：类名切换时它要留着才能补间，
     只挂在高峰态上的话切回空闲那一下过渡已经消失，又是瞬间跳色。 */
  transition:fill .55s ease}
.balance-pop__dot--peak{fill:var(--dsw-alias-state-error-primary,#e5484d)}
/* 此刻绿点的外圈：空心 + **泛光**（2026-11-27 用户：「泛光的」）。
   写法照「此刻白线」那条来：两层 drop-shadow，一层贴边描轮廓、一层大半径铺光晕，
   才会看着像「亮着」而不是一条灰圈。 */
/* 白色泛光环（2026-11-27 用户：「光圈改成白色」）。和「此刻白线」同色系，
   绿点本身已经是绿的，圈再绿就分不出层次。 */
.balance-pop__dot-ring{fill:none;stroke:rgba(255,255,255,.9);
  stroke-width:1.15;stroke-opacity:.95;pointer-events:none;
  filter:drop-shadow(0 0 2.5px rgba(255,255,255,.75)) drop-shadow(0 0 7px rgba(255,255,255,.34))}
@media(prefers-reduced-motion:reduce){.balance-pop,.balance-pop--closing{animation:none}}
@media(prefers-reduced-motion:reduce){.balance-stats-panel,.balance-stats-panel--closing,.balance-stats-layer,.balance-stats-layer--closing,.balance-stats-card,.balance-stats-group,.balance-stats-heatmap-card{animation:none}.balance-heatmap-cell{transition:none}}
/* ── 展开态底部一行：[设置齿轮][余额胶囊]，余额在设置右边 ──
   全部使用稳定锚点，不依赖 CSS Modules hash 类名（DSH 升级后仍有效）：
   - wide 态特征：底部存在 .balance-footer / .balance-topup（收起态渲染 position:fixed 的 .balance-fab，不影响）
   - footArea 改 row（宿主默认是 column，上下两行）；footerActions 按内容宽靠右排列
   - [data-slot] = slot 出口契约（display:contents）
   ⚠️ 2026-11-24（issue #3）：**绝不许再改宿主自己的控件**。
   这里只改 footArea 的排列方向这一条容器属性 —— 不改 sidebar.settings 的 order、
   尺寸、圆角，也不隐藏它的文字。老实现那三条（order:-1 / 32×32 圆形 / span 隐藏）
   对**所有**装了本插件的用户生效，是明确的反模式；入口排不下的问题改由
   排不下的问题交给 footerActions 的 flex-wrap + .balance-footer 的 flex:1 1 100%：
   自己占满一整行，别的入口被挤到下一行，两边都不裁字。 */
:has(> :has(> [data-slot="sidebar.footer.action"])):has(.balance-footer, .balance-topup){flex-direction:row;align-items:center;gap:4px}
:has(> :has(> [data-slot="sidebar.footer.action"])):has(.balance-footer, .balance-topup) > :has(> [data-slot="sidebar.footer.action"]){order:1;flex:1 1 auto;min-width:0;display:flex;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:4px}
/* settingsArea 宿主自带 flex:none + width:100%（那是 column 布局下的写法）。footArea 改成 row 之后
   它会独占整行、把 footerActions 挤成 0，所以这里必须把它收成「按内容宽」。
   ⚠️ 只动**容器**的伸缩与宽度，按钮的尺寸 / 圆角 / 是否显示文字一律不碰（issue #3 的核心诉求）。
   顺序由上面 footerActions 的 order:1 解决：设置区默认 order 0 排在前，余额落在它的右边。 */
:has(> :has(> [data-slot="sidebar.footer.action"])):has(.balance-footer, .balance-topup) > :has(> [data-slot="sidebar.settings"]){flex:0 0 auto;width:auto;min-width:0}
/* ── 插件配置卡片：DSH「插件」页 → balance-dsh 详情页（slot plugins.bundle.config） ──
   用插件自己的稳定类名（不依赖 DSH 的 CSS Modules hash）；主题变量一律带回退值，
   变量缺失时仍然可读，不会变成透明文字。开关/按钮的真圆角要显式 corner-shape:round，
   否则会被 DSH 主题的全局 superellipse 画成方圆角。 */
.balance-settings{box-sizing:border-box;display:flex;flex-direction:column;width:100%;margin:0;padding:18px 20px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-module-platform,transparent)}
/* 设置卡片里所有带 padding 的块统一 border-box。
   DSH 页面**没有**全局 border-box（而 .balance-settings 自己写了），
   而这些块是 flex column 的子项，被 stretch 拉到父宽之后再加 padding，
   content-box 下左右各多出 24px —— 直接溢出卡片，压在相邻行上，
   看上去就像「显示在最上层」（2026-11-27 用户：「我说的最顶层时显示在最上层」）。 */
.balance-settings__head,.balance-settings__body,.balance-settings__group,
.balance-settings__notice,.balance-settings__newcue,.balance-settings__group-note,
.balance-settings__row,.balance-settings__below,.balance-settings__actions,
.balance-settings__sync-grid,.balance-settings__label,.balance-settings__progress{box-sizing:border-box}
.balance-settings__head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.balance-settings__title{font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-settings__version{font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9a9e);font-variant-numeric:tabular-nums}
.balance-settings__desc{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-settings__group{margin:18px 0 0;padding:14px 0 0;border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22))}
/* 第一个分组紧接折叠头，顶线和额外内边距都去掉，避免双线 */
.balance-settings__body > .balance-settings__group:first-child{margin-top:0;padding-top:0;border-top:0}
/* 分组标题：左侧一道 3px 品牌色竖条做视觉分隔，字号收到 11px 并加字距，比正文弱、比说明强，避免和行内容糊在一起 */
.balance-settings__group-title{display:flex;align-items:center;gap:7px;margin:0 0 4px;font-size:11px;font-weight:600;letter-spacing:.3px;color:var(--dsw-alias-label-secondary,#b9b9bd)}
/* 顶部告示条：设置页最前面的一条范围声明。底色/边框比分组说明再重一档，
   文字提到 primary，整块在深色背景里第一个跳出来。 */
.balance-settings__notice{display:flex;align-items:flex-start;gap:8px;margin:0 0 14px;padding:10px 12px;border-radius:var(--dsw-radius-md,8px);border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 26%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 10%,transparent);font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-settings__notice-icon{flex:none;display:block;margin-top:1px;color:var(--dsw-alias-brand-primary,#4d6bfe)}
.balance-settings__notice-text{min-width:0}
/* 「本版新增」横幅：不依赖侧栏入口也能知道有新功能。
   侧栏那颗 NEW 只在入口可见时才起作用，用户把「侧边栏显示本插件」关掉、
   或者从 DSH「插件」页直接进来时，这是唯一的提示（2026-10-31 用户问
   「如果用户没打开这个设置页面入口 怎么提示用户有新功能」）。
   用品牌色实心胶囊当引子 + 一行白字说明 + 右侧跳转按钮，视觉上比告示条更"新"。 */
.balance-settings__newcue{display:flex;flex-direction:column;gap:6px;margin:0 0 12px;padding:9px 12px;border-radius:var(--dsw-radius-md,8px);border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 26%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 10%,transparent);font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-settings__newcue-badge{flex:none;padding:1.5px 6px;border-radius:999px;corner-shape:round;background:#4d6bfe;color:var(--dsw-alias-label-primary-foreground,#fff);font-size:9.5px;line-height:12px;font-weight:700;letter-spacing:.4px}
.balance-settings__newcue-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.balance-settings__newcue-btn{flex:none;padding:2px 9px;border-radius:999px;corner-shape:round;border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 18%,transparent);color:var(--dsw-alias-brand-primary,#4d6bfe);font:inherit;font-size:11.5px;line-height:16px;cursor:pointer}
.balance-settings__newcue-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 28%,transparent)}
/* 横幅第一行：徽标 + 截断文案 + 去看看 + 展开箭头。
   容器改成列之后，横向排布全部下沉到这一层，所以 min-width:0 必须写在这里，
   否则文案那一格的省略号失效、整行被撑出面板。 */
.balance-settings__newcue-row{display:flex;align-items:center;gap:9px;min-width:0}
/* 展开箭头：CSS 画的小折角，不依赖任何图标字体。
   方向只由 aria-expanded 驱动 —— 改视觉状态不用再加类名。 */
.balance-settings__newcue-more{flex:none;position:relative;width:18px;height:18px;padding:0;border:0;border-radius:999px;corner-shape:round;background:transparent;color:inherit;cursor:pointer;opacity:.7;transition:background .16s ease,opacity .16s ease}
.balance-settings__newcue-more:hover{opacity:1;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 26%,transparent)}
.balance-settings__newcue-more::before{content:"";position:absolute;left:6px;top:5px;width:5px;height:5px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);transition:transform .18s ease}
.balance-settings__newcue-more[aria-expanded="true"]::before{transform:rotate(-135deg);top:7px}
.balance-settings__newcue-list{margin:0;padding:0 0 0 2px;list-style:none;display:flex;flex-wrap:wrap;gap:6px}
/* 每一项是一颗胶囊：宽度跟着文字走（inline-flex + 不写 width），
   换行交给容器的 flex-wrap，一行能塞几颗就塞几颗。 */
.balance-settings__newcue-item{display:inline-flex;align-items:center;box-sizing:border-box;padding:2px 9px;border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 24%,transparent);border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 14%,transparent);color:inherit;font:inherit;font-size:11.5px;line-height:16px;cursor:pointer;opacity:.92;transition:background .16s ease,opacity .16s ease}
.balance-settings__newcue-item:hover{opacity:1;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 26%,transparent)}
/* 跳到目标行时闪一下品牌色底，指出"就是这一行"。
   五条约束（2026-10-31 用户四轮反馈后才定下来，改之前先读完）：
   1. **必须是蓝的** —— 别用 color-mix(品牌色 x%, transparent)：transparent 是
      rgba(0,0,0,0)，跟它混合等于往黑里兑，落在深色底上是一块灰（被报过「没颜色」）。
   2. **必须圆角** —— 满宽方角就是一块灰板（被问过「圆角呢」）。
   3. **向两边各延伸一点点** —— 贴原行宽显得局促；8px 被嫌长，取 6px。
   4. **绝对不能动文字位置** —— 前两版都是给行本身加 margin:0 -6px + 等量 padding 补偿，
      数学上内容区宽度和起点都对，但负 margin 参与 flex 布局，浏览器重排后字就是会跳
      （被报过「字体又变动了」）。现在改用绝对定位的伪元素画底色：inset:0 -6px 相对行本身
      定位，**完全不参与布局**，无论左右扩多少，文字都钉在原地。
   5. 不要动 border-top —— 那是分隔线，抹掉会让相邻两行粘在一起。
   isolation:isolate 建立层叠上下文，::before 的 z-index:-1 才会落在本行背景之上、
   内容之下（少了它会沉到卡片底色后面，整块看不见）。 */
.balance-settings__row--flash{position:relative;isolation:isolate}
.balance-settings__row--flash::before{content:"";position:absolute;inset:0 -6px;border-radius:var(--dsw-radius-md,8px);background:rgba(77,107,254,.17);pointer-events:none;z-index:-1;animation:balance-row-flash 1.4s ease-out both}
/* ⚠️ 末尾的 both 不能省。少了它动画播完 opacity 会回到元素默认值 1，
   蓝底完整地再亮一次、直到 1.5s 时 class 被 JS 摘掉才消失 ——
   看起来就是「高亮之后又闪一下」（2026-10-31 用户报的 bug）。
   both = 播完停在 100% 的 opacity:0，跟后续移除 class 无缝衔接。 */
@keyframes balance-row-flash{0%,30%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.balance-settings__row--flash::before{display:none}}
/* 分组说明条：不是灰小字，而是带图标的淡蓝提示条——要一眼看见「仅支持 DeepSeek Harness」。
   底色用品牌色 10%、边框 26%，文字提到 secondary；图标跟文字同色。 */
.balance-settings__group-note{display:flex;align-items:flex-start;gap:7px;margin:3px 0 5px;padding:8px 10px;border-radius:var(--dsw-radius-md,8px);border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 26%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 10%,transparent);font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary,#b9b9bd)}
.balance-settings__group-note-icon{flex:none;display:block;margin-top:.5px;color:var(--dsw-alias-brand-primary,#4d6bfe);opacity:.9}
.balance-settings__group-note-text{min-width:0}
.balance-settings__group-title::before{content:"";flex:none;width:3px;height:11px;border-radius:1px;corner-shape:round;background:var(--dsw-alias-brand-primary,#4d6bfe);opacity:.75}
.balance-settings__head-btn{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:0;border:0;background:0 0;font:inherit;text-align:left;cursor:pointer;color:inherit}
.balance-settings__head-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:var(--dsw-radius-sm,6px)}
.balance-settings__head-text{flex:1;min-width:0}
.balance-settings__chevron{flex:none;color:var(--dsw-alias-label-tertiary,#9a9a9e);transition:transform .16s ease}
.balance-settings[data-open="true"] .balance-settings__chevron{transform:rotate(180deg)}
.balance-settings__body{margin:10px 0 0;padding:10px 0 0;border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22))}
/* 标签行：文字 + NEW 徽标并排 */
.balance-settings__label-line{display:inline-flex;align-items:center;gap:6px;min-width:0}
/* NEW 徽标：低调底色 + 微弱呼吸光晕。
   先前用的是实心品牌色渐变 + 白字 + 三层强光晕，
   在深色设置页里太刺眼（2026-10-30 反馈「太亮了」）。
   现在：品牌色 18% 薄底 + 6px 弱光晕，呼吸幅度也收窄。 */
/* NEW 徽标：实心品牌蓝 + 白字。原先用 color-mix 调淡（62% 蓝 + 38% 白字、18% 底），
   实测在客户端里淡到看起来就是一行白字，用户反馈「没颜色」—— 小尺寸下必须给足饱和度。 */
.balance-settings__new-badge{flex:none;box-sizing:border-box;padding:0 5px;border-radius:5px;corner-shape:round;font-size:9px;line-height:14px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#fff;background:#4d6bfe;animation:balance-new-glow 3.2s ease-in-out infinite}
/* 呼吸式光晕：只有两层，最大 7px / 32%，足以有「光」的感觉但不刺眼 */
@keyframes balance-new-glow{
  0%,100%{box-shadow:0 0 4px color-mix(in srgb,#4d6bfe 22%,transparent),0 0 8px color-mix(in srgb,#4d6bfe 10%,transparent)}
  50%{box-shadow:0 0 7px color-mix(in srgb,#4d6bfe 40%,transparent),0 0 14px color-mix(in srgb,#4d6bfe 18%,transparent)}
}
/* 尊重减少动态效果：不呼吸，保持平均亮度 */
@media (prefers-reduced-motion:reduce){.balance-settings__new-badge{animation:none;box-shadow:0 0 5px color-mix(in srgb,#4d6bfe 28%,transparent)}}
.balance-settings__row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:11px 0}
/* 行与行之间用半像素淡线分开，避免几行文字堆成一片 */
/* row 下方的全宽内容（节假日同步进度条）。必须渲染在 row 外面：
   塞进 .balance-settings__control 里时，control 是 flex:none、宽度由内容决定，
   进度条一出现就把它撑宽，左边 flex:1 的说明文字跟着换行重排
   （2026-11-27 用户：「这个进度条换个地方 要不然导致左边的字一直在动」）。 */
.balance-settings__below{padding:0 0 11px}
/* 中间插了 below 之后，相邻兄弟选择器断了一节，补回来 */
.balance-settings__below + .balance-settings__row{border-top:.5px solid var(--dsw-alias-border-l1,rgba(127,127,127,.12))}
.balance-settings__row + .balance-settings__row{border-top:.5px solid var(--dsw-alias-border-l1,rgba(127,127,127,.12))}
.balance-settings__label{display:flex;flex-direction:column;gap:3px;min-width:0}
.balance-settings__label-text{font-size:13px;line-height:19px;color:var(--dsw-alias-label-primary,#e6e6e8)}
/* 注意提示（橙）。配色要弱一档：
   底色从 12% 降到 6%、边框 34% → 20%、图标也从原色降到 80%。
   2026-11-27 用户：「这个提示的颜色改成啥了 饱和度这么高」。
   原因是上一轮把半透明底改成实心底（为了不透出下层），
   12% 混在深色底上原本看着很淡，变实心后就是一块橙板。 */
/* 底色直接去掉（改成 6% 透明橙，实际就是几乎看不出来）。
   2026-11-27 用户第二次：「不还是一样吗」—— 6% 橙混进实心深色底，
   算出来是 #2a2118，在深灰背景上仍然是明显的一块棕橙。
   只要底色是不透明的，再少的橙也是「一块色卡」；要弱就得让它半透明。
   这里下层就是卡片自己的底，透出去不会压到别的元素，和 notice 那条不一样。 */
/* 提醒类提示也用和普通提示完全相同的配色。
   2026-11-27 用户拿一条普通提示截图说「改成这种颜色」。
   之前为了「注意」需要单独给橙色（#d97706），两轮降饱和都被嫌显眼——
   底色不透明时再少的橙也是一块色卡，改成半透明又和整个卡片不搭。
   现在彻底同色，区别只留在文字内容上。 */

/* 「注意」提示用橙色。
   2026-11-27 用户：「这个之前的颜色恢复回去」。
   恢复的是最初那一套：**半透明**的 12% 橙底 + 34% 橙边 + 橙类白字。
   中间几轮都是因为「最顶层」那个问题把 transparent 改成了实心底，
   12% 橙一变实心就是一块橙板（他随后说「饱和度这么高」）。
   底色回到半透明就恢复原样，和「最顶层」无关。 */
.balance-settings__group-note--warn{border-color:color-mix(in srgb,#d97706 34%,transparent);background:color-mix(in srgb,#d97706 12%,transparent);color:color-mix(in srgb,#d97706 78%,#e8e8ea)}
.balance-settings__group-note--warn .balance-settings__group-note-icon{color:#d97706;opacity:1}.balance-settings__hint-warn{display:block;margin-top:3px;color:#d97706;font-weight:600}
.balance-settings__hint-error{display:block;margin-top:3px;color:#e5484d;font-weight:600}
/* 同步两行的模式说明（2026-11-27）：从组级提示拆下来的，各自跟在所属行说明文字后面。
   必须 display:block 另起一行 —— 和上一句 inline 拼在一起会变成一长串。
   ⚠️ **要有框**（用户：「提示框成圆角矩形」）：纯文字看不出这是条提示，和普通说明混在一起。
   样式跟 notice / newcue / group-note 同一套 —— 8px 圆角、.5px 26% 边、10% 半透明底
   （半透明，不是 var(--dsw-alias-base) 实心；实心在深色底上会变成一块色卡）。
   宽度用 fit-content **收缩到内容宽**：这两句长短不一，拉满整行会变成两条大色带压过正文。
   ⚠️ width:fit-content + padding 必须配 box-sizing:border-box，否则溢出父宽（DSH 没有全局 border-box）。 */
.balance-settings__hint-mode{
  display:block;box-sizing:border-box;width:fit-content;max-width:100%;
  margin-top:6px;padding:4px 10px;border-radius:var(--dsw-radius-md,8px);
  border:.5px solid color-mix(in srgb,#d97706 26%,transparent);
  background:color-mix(in srgb,#d97706 10%,transparent);
  font-size:12px;line-height:18px;color:#f2ab55}
.balance-settings__hint-mode--free{
  border-color:color-mix(in srgb,#9a9a9e 26%,transparent);
  background:color-mix(in srgb,#9a9a9e 10%,transparent);
  color:#b9b9bd}
.balance-settings__sync-grid{display:grid;grid-template-columns:auto 1fr;gap:7px 16px;font-size:12px;line-height:1.5;align-items:baseline}
.balance-settings__sync-key{color:#9a9a9e;white-space:nowrap}
.balance-settings__sync-val{color:#e8e8ea}
.balance-settings__sync-val--warn{color:#d97706;font-weight:600}
.balance-settings__sync-val--cost{color:#4d6bfe;font-weight:600;font-variant-numeric:tabular-nums}
/* 「模型解析」下面那一行模型名。独占一行，避免和标签挤在一起被从 "v4-" 中间切断。 */
.balance-settings__sync-sub{display:block;margin-top:1px;font-size:11px;font-weight:400;line-height:16px;color:#9a9a9e;word-break:break-all}
.balance-settings__row-actions{display:flex;align-items:center;gap:8px;justify-content:flex-end}
/* 进度条压成一行（track 左 + label 右）：竖排时 track 2px + gap 4px + label 15px = 27px，
   同步过程中整块卡片会明显抽一下。横排只占 13px，且 label 靠右不挤标题。
   ⚠️ 它住在 .balance-settings__below 里（块级、不是 flex 子项），所以**不许**再写
   order / flex —— 2026-11-27 就是靠「flex:1 0 100%」把它当成「能在行内换行的第 4 项」，
   结果参数传错位置时它挤进 .balance-settings__row，把左边说明文字压成一列竖排单字。 */
.balance-settings__progress{display:flex;align-items:center;gap:8px;margin-top:5px;min-height:13px}
/* 轨道很细：它是「还在动」的提示，不该抢走金额和按钮的注意力 */
.balance-settings__progress-track{flex:1 1 auto;min-width:40px;height:2px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}
.balance-settings__progress-fill{height:100%;border-radius:2px;background:rgba(255,255,255,.55);transition:width .35s ease}
/* 拿不到总步数时的兜底：来回扫的滑块。比一条永远为 0 的空轨道诚实。 */
.balance-settings__progress-fill--indeterminate{width:35%;animation:balance-progress-scan 1.2s ease-in-out infinite}
@keyframes balance-progress-scan{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}
.balance-settings__progress-label{flex:0 1 auto;min-width:0;font-size:11px;line-height:13px;color:var(--dsw-alias-label-tertiary,#9a9a9e);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 弹窗里那份（2026-11-27 进度条从行内搬进来）：轨道粗一档、阶段文案在轨道**上方**左对齐。
   label 在 DOM 里仍排在轨道后面，靠 order:-1 提到前面 —— 别再靠调换 JSX 顺序改，
   行内那份万一回来还要用同一套 DOM。 */
.balance-settings__progress--dialog{flex-direction:column;align-items:stretch;gap:6px;margin-top:0;min-height:0}
.balance-settings__progress--dialog .balance-settings__progress-track{height:6px;border-radius:3px;background:rgba(255,255,255,.10)}
.balance-settings__progress--dialog .balance-settings__progress-fill{border-radius:3px;background:rgba(255,255,255,.62)}
.balance-settings__progress--dialog .balance-settings__progress-label{order:-1;flex:0 0 auto;font-size:11.5px;line-height:16px;text-align:left}
/* 同步弹窗（自绘，不依赖 primitives.Modal）。
   fixed + portal 到 body：设置卡片挂在 slot 里，自己画遮罩会被祖先的层叠上下文裁掉。
   ⚠️ 2026-11-27 第二轮：进度态与结果态**共用这一个壳**（用户：「两个同步的弹窗用一个窗口
   不要加载完就换窗口」）。所以宽度一次定死 460px —— 两份内容共用一个壳，壳就不许再变宽变窄，
   否则「换内容」还是会被看成「换窗口」。结果可能很长（失败时十几行诊断），
   max-height + 内容区自滚，标题与按钮钉住不动。 */
.balance-sync-mask{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.48)}
.balance-sync-dialog{box-sizing:border-box;width:min(460px,calc(100vw - 48px));max-height:calc(100vh - 64px);padding:18px 20px 16px;border-radius:14px;background:#232324;border:1px solid rgba(255,255,255,.08);box-shadow:0 18px 48px rgba(0,0,0,.45);color:#e8e8ea;text-align:left;display:flex;flex-direction:column}
.balance-sync-dialog__title{flex:none;font-size:14px;font-weight:600;line-height:20px;margin-bottom:14px}
.balance-sync-dialog__running{flex:none}
.balance-sync-dialog__body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin-right:-8px;padding-right:8px}
.balance-sync-dialog__note{flex:none;margin-top:14px;font-size:13.5px;line-height:1.65;font-weight:600;color:#f2ab55}
.balance-sync-dialog__actions{flex:none;margin-top:16px;display:flex;justify-content:flex-end}
.balance-sync-dialog__btn{box-sizing:border-box;appearance:none;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#e8e8ea;font-family:inherit;font-size:12px;line-height:18px;padding:5px 14px;border-radius:8px;cursor:pointer}
.balance-sync-dialog__btn:hover{background:rgba(255,255,255,.14)}
/* 危险操作（恢复默认这类）：只在确认弹窗里用，颜色和普通按钮拉开，
   避免两颗按钮长得一样、顺手点错。 */
.balance-sync-dialog__btn--danger{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#e5484d) 26%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#e5484d) 52%,transparent);color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-sync-dialog__btn--danger:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#e5484d) 38%,transparent)}
.balance-settings__mode-mini{display:inline-flex;flex:none;align-items:center;border-radius:6px;background:rgba(255,255,255,.06);padding:1px;gap:1px}
.balance-settings__mode-mini-btn{appearance:none;border:0;background:transparent;color:#9a9a9e;font-size:11px;line-height:16px;padding:1px 7px;border-radius:5px;cursor:pointer;font-family:inherit;transition:background .12s,color .12s}
.balance-settings__mode-mini-btn:hover{color:#e8e8ea}
.balance-settings__mode-mini-btn--on{background:rgba(255,255,255,.14);color:#e8e8ea;font-weight:600}
/* 环境没挂载 dsh-llm 时「模型」是真点不了，灰掉并禁用指针，别让人以为能点 */
/* 选中态按「要不要花钱」分色：「模型」走模型、会扣 token → 橙；
   「免费」不调模型 → 绿。两个都是半透明底，不压其他元素。
   2026-11-27 用户：「并且给按钮添加颜色 如果是需要token的就显示橙色」。 */
.balance-settings__mode-mini-btn--on.balance-settings__mode-mini-btn--model{background:color-mix(in srgb,#d97706 26%,transparent);color:#f2ab55}
.balance-settings__mode-mini-btn--on.balance-settings__mode-mini-btn--free{background:color-mix(in srgb,#22c55e 22%,transparent);color:#63dc92}
.balance-settings__mode-mini-btn:disabled{opacity:.38;cursor:not-allowed}
.balance-settings__mode-mini-btn:disabled:hover{color:#9a9a9e}
.balance-settings__sync-note{margin-top:13px;font-size:11px;line-height:1.6;color:#9a9a9e}
.balance-settings__hint{font-size:12px;line-height:17px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-settings__control{display:flex;align-items:center;gap:6px;flex:none}
.balance-settings__unit{font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
/* 文本类输入：数字框那套 96px + 右对齐会把「9-12, 14-18」截掉，单独放宽并左对齐 */
.balance-settings__input--text{width:132px;text-align:left;font-variant-numeric:normal;letter-spacing:.2px}
.balance-settings__input--text::placeholder{color:var(--dsw-alias-label-tertiary,#9a9a9e)}/* 输入框底色照抄 DSH 官方设置页（dsh-client-ui-settings-models 的 input 规则）：
   那边用 --dsw-alias-bg-layer-1，不是 layer-3。深色主题下三层分别是
   bg-layer-1 #232324 / bg-layer-2 #2c2c2e / bg-layer-3 #353638，页面底 bg-base #151517 —
   用 layer-3 比底色亮 32 级，在设置卡片里就是一块发闷的灰板（用户反馈「那个框的颜色太灰了」）。
   layer-1 只亮 14 级，和官方观感一致；浅色主题下 layer-1 = #fff 与底色同色，
   层次完全靠 .5px 的 border-l4 撑，这也是官方那套的样子。 */
.balance-settings__input{box-sizing:border-box;width:96px;height:34px;padding:0 10px;text-align:right;font-variant-numeric:tabular-nums;border:.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.35));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.06));color:var(--dsw-alias-label-primary,#e6e6e8);font:inherit;font-size:13px;font-variant-numeric:tabular-nums;outline:none}
.balance-settings__input:focus-visible{outline:none;border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}
.balance-settings__input--wide{width:100%;max-width:340px;min-width:0;text-align:left}
/* 关掉侧边栏入口后的提醒：壳用 DSH 官方 Modal，这里只留正文排版。 */
.balance-tip-body{margin:0;font-size:13px;line-height:1.7;color:var(--dsw-alias-label-secondary,#b9b9bd)}
/* 节假日数据行：右侧是「状态文案 + 立即同步」两段，窄屏时自动换行靠右。 */
.balance-settings__calendar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
/* 「立即同步」和「同步中…」字数相同但标点不等宽，实测差 4px ——
   而 control 是 flex:none、宽度由内容决定，这 4px 会一路传到左边 label 的宽度上，
   说明文字就在换行边界上来回跳。把按钮宽度钉死，两种文案一样宽。 */
.balance-settings__calendar .balance-settings__btn{min-width:78px}
/* 状态文字（已同步 106 天 · 11-26 21:11）和「模型/免费」挤一行会互相压位置，
   所以让它独占第二行、右对齐。order 把三样排成「切换 + 同步按钮」在上、状态在下。 */
.balance-settings__calendar-note{order:3;flex:1 0 100%;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary,#9a9a9e);text-align:right;font-variant-numeric:tabular-nums;max-width:100%;word-break:keep-all;margin-top:-1px}
.balance-settings__calendar-note--warn{color:var(--dsw-alias-state-warning-primary,#d97706)}
.balance-settings__calendar-note--ok{color:var(--dsw-alias-state-success-primary,#22c55e)}
.balance-settings__calendar-note--error{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-tip-ok{padding:5px 14px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-label-primary,#e6e6e8);color:var(--dsw-alias-bg-layer-3);font:inherit;font-size:13px;line-height:1.5;cursor:pointer}
.balance-tip-ok:hover{opacity:.88}
.balance-settings__toggle{position:relative;box-sizing:border-box;flex:none;width:36px;height:20px;padding:2px;border:none;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3,rgba(127,127,127,.35));cursor:pointer;transition:background .12s ease}
.balance-settings__toggle[aria-checked="true"]{background:var(--dsw-alias-brand-primary,#4d6bfe)}
.balance-settings__toggle::after{content:"";display:block;width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-switch-thumb,#fff);transition:transform .12s ease}
.balance-settings__toggle[aria-checked="true"]::after{background:var(--dsw-alias-label-primary-foreground,#fff);transform:translateX(16px)}
/* 二选一分段控件（余额行外观 新版/旧版） */
.balance-settings__segmented{display:inline-flex;flex:none;padding:2px;gap:2px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
.balance-settings__segment{box-sizing:border-box;padding:2px 12px;border:none;border-radius:999px;corner-shape:round;background:0 0;color:var(--dsw-alias-label-secondary,#b9b9bd);font:inherit;font-size:12px;line-height:18px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s var(--ds-ease-in-out,.2s),color .15s var(--ds-ease-in-out,.2s)}
.balance-settings__segment:hover{color:var(--dsw-alias-label-primary,#e6e6e8)}
.balance-settings__segment--on{background:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-base,#2a2a2c));color:var(--dsw-alias-label-primary,#e6e6e8);box-shadow:0 1px 2px rgba(0,0,0,.2)}
/* 「消耗行加载动效」那一行的实时预览（2026-10-31 用户要求：「在介绍栏预览给用户看红圈位置」）。
   直接复用消耗行的真实类名（.balance-usage-mist / .balance-usage-calc），
   所以这里看到的就是输入框下方真会出现的那个效果 —— 两边永远不会走样，改一处两边一起变。
   **只预览当前选择的那一个**（2026-10-31 第十三轮：「只预览当前选择的样式」）：
   并排播两个会让人以为「两个都生效」，而右边分段控件已经标出选中的是哪个，预览只负责「长什么样」。
   环形高亮保留 —— 它读起来就是「这就是你现在的选择」。
   stage 的 min-width 钉住两种样式的宽度差（计算中那颗比光胶囊宽），切样式时右侧按钮不会左右挪。
   窄屏整块隐藏：640px 以下 label 已经被挤得很窄，再加预览会把文字压断。 */
.balance-settings__preview{display:flex;align-items:center;margin-left:auto;margin-right:8px;flex:none}
.balance-settings__preview-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 7px;border-radius:8px;border:.5px solid color-mix(in srgb,#4d6bfe 55%,transparent);background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.balance-settings__preview-tag{font-size:9.5px;line-height:1;color:var(--dsw-alias-label-tertiary,#9a9a9e);white-space:nowrap}
/* 预览里要把「本会话消耗」这几个字一起画出来 —— 只放一条光带的话看不出这是哪一行，
   真实的那颗胶囊就是「本会话消耗 + 效果」，预览得对得上（2026-10-31 用户：「这个不应该显示对话消耗吗」）。
   胶囊宽度取 81px：真身是 min-width:10.6ch（13px 字号下约 80.8px），预览要是收成 44px，
   光团被裁得更狠、纵向那点涌动就看不出来了 —— 预览跟着真身的尺寸走才不会骗人。
   stage 的 min-width 钉住两种样式的宽度差（「计算中」那颗比光胶囊宽），切样式时右侧按钮不会左右挪。 */
.balance-settings__preview-stage{position:relative;display:inline-flex;align-items:center;gap:5px;height:20px;min-width:140px}
.balance-settings__preview-text{font-size:10.5px;line-height:14px;color:var(--dsw-alias-label-tertiary,#9a9a9e);white-space:nowrap}
.balance-settings__preview-stage .balance-usage-mist{min-width:0;width:81px}
/* .balance-usage-calc 本身只定了尺寸和圆角，字号/行高/nowrap 是从消耗行的 .balance-usage-line 继承来的
   —— 预览里没有那层，不补这三行「计算中」会折成「计算 / 中」两行并撑破胶囊。 */
.balance-settings__preview-stage .balance-usage-calc{height:20px;height:1lh;padding:0 7px;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:18px;white-space:nowrap}
@media (max-width:640px){
  .balance-settings__preview{display:none}
}
/* 版本与更新区块：设置页第一块（紧跟计费范围告示条）。
   默认是中性底色，只在「有新版本」时提亮成品牌色、「刚更新完」时转成功色，
   失败不染色（网络波动不该看起来像错误告警）。 */
.balance-settings__update{margin:0 0 16px;padding:11px 13px;border-radius:var(--dsw-radius-md,8px);border:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}
.balance-settings__update--newer{border-color:color-mix(in srgb,#4d6bfe 42%,transparent);background:color-mix(in srgb,#4d6bfe 14%,transparent)}
.balance-settings__update--done{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#22c55e) 34%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#22c55e) 11%,transparent)}
.balance-settings__update-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.balance-settings__update-title{display:flex;align-items:center;gap:7px;min-width:0;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary,#b9b9bd)}
.balance-settings__update-ver{font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e8);font-variant-numeric:tabular-nums}
/* 新版徽标：实心品牌色胶囊，形状必须是正圆角（DSH 全局把圆角改成 superellipse 了） */
.balance-settings__update-badge{flex:none;padding:1px 7px;border-radius:999px;corner-shape:round;background:#4d6bfe;color:#fff;font-size:11px;font-weight:600;line-height:16px;white-space:nowrap}
.balance-settings__update-btns{display:flex;align-items:center;gap:6px;flex:none}
/* 查询中的进度文案：跟按钮同一行、排在左边，灰一点，不跟主文案抢注意力。 */
.balance-settings__update-busy{flex:none;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary,#9a9a9e);white-space:nowrap}
/* 标题行左侧的状态话（目前只有「已是最新版本。」）—— 成功绿，前面一个细分隔点，
   与「版本 2.0.2」拉开层次但不抢眼。 */
.balance-settings__update-inline{flex:none;font-size:11.5px;line-height:17px;color:var(--dsw-alias-state-success-primary,#22c55e);white-space:nowrap}
.balance-settings__update-inline::before{content:"·";margin:0 2px 0 0;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-settings__update-note{margin:7px 0 0;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-settings__actions{display:flex;align-items:center;gap:8px;margin:14px 0 0;padding:12px 0 0;border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22))}
/* 数据诊断：按钮组 + 报告块。
   报告是等宽文本、要能整段选中复制，所以 pre + user-select:text；
   放不下时自己滚（max-height 限制高度，别把设置页撑到几屏长）。 */
.balance-settings__diag-btns{display:flex;align-items:center;gap:6px;flex:none}
.balance-settings__diag{box-sizing:border-box;margin:8px 0 0;padding:10px 12px;max-height:320px;overflow:auto;border:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base,rgba(0,0,0,.18));color:var(--dsw-alias-label-secondary,#b9b9bd);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;line-height:1.65;white-space:pre;tab-size:2;user-select:text;-webkit-user-select:text}
.balance-settings__diag--error{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-settings__diag-bad{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-settings__diag-warn{color:var(--dsw-alias-state-warning-primary,#d97706)}
.balance-settings__diag-ok{color:var(--dsw-alias-state-success-primary,#3fb950)}
.balance-settings__diag-head{font-weight:600}
.balance-settings__diag-fix{margin:8px 0 0;font-size:12px;line-height:17px}
.balance-settings__diag-fix--ok{color:var(--dsw-alias-state-success-primary,#3fb950)}
.balance-settings__diag-fix--warn{color:var(--dsw-alias-state-warning-primary,#d97706)}
.balance-settings__status{flex:1;min-width:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-tertiary,#9a9a9e)}
.balance-settings__status--error{color:var(--dsw-alias-state-error-primary,#e5484d)}
.balance-settings__status--ok{color:var(--dsw-alias-state-success-primary,#22c55e)}
/* 设置面板的按钮不跟主题走（2026-11-27 用户：
   「插件的设置界面你是不是保持了 dsh 的风格 导致按钮的颜色显示不出来
   可以不用同一个主题的」）。
   原来主按钮是 background:label-primary + color:bg-layer-3 ——
   这两个变量在某些主题里反差太小（或根本未定义），
   字和底一起消失。现在用固定品牌蓝 + 白字，不受主题影响。 */
.balance-settings__btn{box-sizing:border-box;flex:none;white-space:nowrap;padding:5px 14px;
  border:.5px solid rgba(127,127,127,.34);border-radius:var(--dsw-radius-md,8px);
  background:rgba(127,127,127,.12);color:var(--dsw-alias-label-primary,#e6e6e8);
  font:inherit;font-size:13px;line-height:1.5;cursor:pointer;
  transition:background .12s ease,border-color .12s ease,opacity .12s ease}
.balance-settings__btn:hover:not(:disabled){background:rgba(127,127,127,.22);border-color:rgba(127,127,127,.5)}
.balance-settings__btn:disabled{opacity:.4;cursor:default}
.balance-settings__btn--primary{border-color:#4d6bfe;background:#4d6bfe;color:#fff;font-weight:600}
.balance-settings__btn--primary:hover:not(:disabled){background:#5d79ff;border-color:#5d79ff;color:#fff;opacity:1}
.balance-settings__btn--primary:active:not(:disabled){background:#3f5bef;border-color:#3f5bef}
.balance-settings__summary{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9a9e);font-variant-numeric:tabular-nums}

/* ═══ 新版余额 + 当前时段卡片 ═══════════════════════════════════════════════
   目标：把原来挤在一行里的「今日 / 时段 / 余额胶囊」重新分出层次。
     ① 上层：左边是今日消耗的小胶囊，右边是更大的账户余额（标签在上、金额在下）；
     ② 金额正下方：一条随当前时段着色的状态带，明确写出「当前 · 优惠时段 / 高峰时段」
        以及距下一次时段切换还有多久；
     ③ 最下方：保留原版的全天时段刻度条和指针。
   主题适配：表面用 host 的 bg-layer-1/2 半透明玻璃，文字用 label-primary/secondary；
   点缀色用主题的 success / warn。浅色海洋皮肤与深色主题都跟随 host，不写死深色底。
   下面的类都以 .balance-footer--refined 收口，不影响 classic / 窄侧栏紧凑态。 */
.balance-footer--refined{
  --bf-accent:var(--dsw-alias-state-success-primary,#16a36a);
  --bf-accent-ink:color-mix(in srgb,var(--bf-accent) 38%,var(--dsw-alias-label-primary,#18232c));
  position:relative;
  display:flex;
  flex:1 1 100%;
  flex-direction:column;
  align-items:stretch;
  justify-content:flex-start;
  gap:8px;
  box-sizing:border-box;
  width:100%;
  height:auto;
  min-height:0;
  margin:4px 0 3px;
  padding:12px 12px 11px;
  border:1px solid color-mix(in srgb,var(--bf-accent) 25%,var(--dsw-alias-border-l1,rgba(127,127,127,.22)));
  border-radius:16px;
  corner-shape:round;
  background:
    radial-gradient(130% 125% at 100% 0%,color-mix(in srgb,var(--bf-accent) 17%,transparent) 0%,transparent 58%),
    linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-bg-layer-1,#fff) 93%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-2,#eef3f7) 82%,transparent));
  box-shadow:0 6px 18px rgba(19,43,55,.10),inset 0 1px 0 color-mix(in srgb,#fff 48%,transparent);
  -webkit-backdrop-filter:blur(16px) saturate(135%);
  backdrop-filter:blur(16px) saturate(135%);
  white-space:normal;
  overflow:hidden;
  transition:border-color .35s ease,box-shadow .35s ease;
}
.balance-footer--refined.balance-footer--period-peak{
  --bf-accent:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warning-primary,#d97706));
}
.balance-footer--refined.balance-footer--period-offpeak{
  --bf-accent:var(--dsw-alias-state-success-primary,#16a36a);
}
.balance-footer--refined .balance-footer__wave{border-radius:inherit}
.balance-footer--refined .balance-footer__top{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
  row-gap:6px;
  min-width:0;
  width:100%;
}
.balance-footer--refined .balance-footer__summary{
  display:flex;
  align-items:center;
  align-self:center;
  min-width:0;
}
.balance-footer--refined .balance-footer__summary .balance-footer__timeline-meta-item--today{
  display:inline-flex;
  flex:0 1 auto;
  align-items:baseline;
  justify-content:flex-start;
  gap:4px;
  max-width:100%;
  padding:5px 9px;
  border-radius:10px;
  corner-shape:round;
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#1b2730) 6.5%,transparent);
  color:var(--dsw-alias-label-secondary,#52606a);
  font-size:11.5px;
  line-height:16px;
  font-weight:500;
  text-align:left;
  white-space:nowrap;
  cursor:pointer;
  transition:background .16s ease,box-shadow .16s ease;
}
.balance-footer--refined .balance-footer__summary .balance-footer__timeline-meta-item--today:hover,
.balance-footer--refined .balance-footer__summary .balance-footer__timeline-meta-item--today:focus-visible,
.balance-footer--refined .balance-footer__summary .balance-footer__timeline-meta-item--today.balance-footer__today--active{
  background:color-mix(in srgb,var(--bf-accent) 16%,transparent);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bf-accent) 26%,transparent);
}
.balance-footer--refined .balance-footer__today-label{
  color:var(--dsw-alias-label-secondary,#52606a);
  font-weight:500;
}
.balance-footer--refined .balance-footer__today-value{
  color:var(--dsw-alias-label-primary,#1b2730);
  font-weight:600;
}
.balance-footer--refined .balance-footer__account{
  display:flex;
  flex:0 0 auto;
  flex-direction:column;
  align-items:flex-end;
  gap:1px;
  min-width:0;
  margin-left:auto;
}
.balance-footer--refined .balance-footer__account-label{
  color:var(--dsw-alias-label-secondary,#52606a);
  font-size:11px;
  font-weight:500;
  letter-spacing:.04em;
  line-height:15px;
  white-space:nowrap;
}
.balance-footer--refined .balance-footer__value{
  height:auto;
  min-width:0;
  margin:0;
  padding:0;
  border-radius:0;
  background:transparent;
  color:var(--dsw-alias-label-primary,#1b2730);
  font-size:23px;
  font-weight:600;
  letter-spacing:-.02em;
  line-height:1.12;
  text-shadow:none;
  transition:color .3s ease,opacity .15s ease;
}
.balance-footer--refined .balance-footer__value:hover{
  background:transparent;
  box-shadow:none;
  opacity:.82;
  transform:none;
}
.balance-footer--refined .balance-footer__value--healthy{
  color:var(--dsw-alias-label-primary,#1b2730);
  background:transparent;
}
.balance-footer--refined .balance-footer__value--low{
  color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warning-primary,#d97706));
  background:transparent;
}
.balance-footer--refined .balance-footer__value--dense{font-size:19px}
.balance-footer--refined .balance-footer__value--dense2{font-size:15.5px}
.balance-footer--refined .balance-footer__value--topup{
  padding:5px 13px;
  border-radius:999px;
  corner-shape:round;
  background:linear-gradient(135deg,#e5484d,#c93a40);
  box-shadow:0 2px 8px rgba(229,72,77,.24);
  color:#fff;
  font-size:13px;
  font-weight:600;
  line-height:18px;
}
.balance-footer--refined .balance-footer__value--topup:hover{
  background:linear-gradient(135deg,#ef5a60,#d1444a);
  box-shadow:0 3px 12px rgba(229,72,77,.3);
  opacity:1;
}
.balance-footer--refined .balance-footer__value .balance-footer__reveal{
  height:auto;
  line-height:1.12;
}
.balance-footer--refined .balance-footer__refined-timeline{
  display:flex;
  flex-direction:column;
  gap:7px;
  width:100%;
  min-width:0;
}
.balance-footer--refined .balance-footer__status{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:8px;
  row-gap:2px;
  box-sizing:border-box;
  width:100%;
  min-width:0;
  padding:5px 9px;
  border-radius:9px;
  corner-shape:round;
  background:color-mix(in srgb,var(--bf-accent) 11%,transparent);
  color:var(--bf-accent-ink);
  font-size:11.5px;
  font-weight:600;
  line-height:16px;
  white-space:normal;
  cursor:pointer;
  transition:background .3s ease,color .3s ease,box-shadow .16s ease;
}
.balance-footer--refined .balance-footer__status:hover,
.balance-footer--refined .balance-footer__status:focus-visible,
.balance-footer--refined .balance-footer__status.balance-footer__status--active{
  background:color-mix(in srgb,var(--bf-accent) 17%,transparent);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bf-accent) 25%,transparent);
}
.balance-footer--refined .balance-footer__status-main{
  display:inline-flex;
  align-items:center;
  gap:5px;
  flex:0 1 auto;
  min-width:0;
  margin-left:auto;
  white-space:nowrap;
}
.balance-footer--refined .balance-footer__status-dot{
  flex:none;
  width:6px;
  height:6px;
  border-radius:50%;
  corner-shape:round;
  background:var(--bf-accent);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--bf-accent) 18%,transparent);
}
.balance-footer--refined .balance-footer__status-now{
  color:var(--dsw-alias-label-secondary,#52606a);
  font-weight:500;
}
.balance-footer--refined .balance-footer__status-sep{
  opacity:.6;
  font-weight:400;
}
.balance-footer--refined .balance-footer__status-label{
  font-weight:600;
  letter-spacing:.01em;
  color:var(--bf-accent-ink);
}
.balance-footer--refined .balance-footer__status-remain{
  display:inline-flex;
  align-items:baseline;
  gap:4px;
  flex:0 1 auto;
  margin-left:0;
  color:var(--dsw-alias-label-primary,#1b2730);
  font-size:11px;
  font-weight:500;
  font-variant-numeric:tabular-nums;
  line-height:16px;
  white-space:nowrap;
}
.balance-footer--refined .balance-footer__timeline-track{
  height:9px;
  border-color:color-mix(in srgb,var(--dsw-alias-label-tertiary,#8b98a2) 40%,transparent);
  box-shadow:inset 0 1px 1px rgba(0,0,0,.07);
  cursor:pointer;
  transition:border-color .16s ease,box-shadow .16s ease;
}
.balance-footer--refined .balance-footer__timeline-track:hover,
.balance-footer--refined .balance-footer__timeline-track:focus-visible,
.balance-footer--refined .balance-footer__timeline-track.balance-footer__timeline-track--active{
  border-color:color-mix(in srgb,var(--bf-accent) 52%,var(--dsw-alias-label-tertiary,#8b98a2));
  box-shadow:inset 0 1px 1px rgba(0,0,0,.07),0 0 0 2px color-mix(in srgb,var(--bf-accent) 20%,transparent);
}
.balance-footer--refined .balance-footer__timeline-glow{
  filter:blur(2px) saturate(1.1);
  opacity:.28;
}
.balance-footer--refined .balance-footer__timeline-pointer{
  top:-2px;
  bottom:-2px;
}
.balance-footer--refined .balance-footer__summary .balance-footer__timeline-meta-item--today:focus-visible,
.balance-footer--refined .balance-footer__status:focus-visible,
.balance-footer--refined .balance-footer__timeline-track:focus-visible{
  outline:2px solid color-mix(in srgb,var(--bf-accent) 72%,transparent);
  outline-offset:2px;
}
/* ── 收起 / 展开开关 ─────────────────────────────────────────────────────
   展开态：顶部「今日」与「账户余额」之间放一颗 × 小圆钮，点击收起。
   收起态：卡片缩成右侧一枚小胶囊（＋ 当前 · 优惠时段 / 高峰时段），不显示余额金额；整颗可点恢复。
   两种状态都只占侧栏底部一小块；状态记在 localStorage，重挂/刷新后保持。 */
.balance-footer--refined .balance-footer__collapse{
  flex:none;
  align-self:center;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  box-sizing:border-box;
  width:24px;
  height:24px;
  margin:0;
  padding:0;
  border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary,#7b8790) 25%,transparent);
  border-radius:50%;
  corner-shape:round;
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#1b2730) 5%,transparent);
  color:var(--dsw-alias-label-secondary,#52606a);
  font:inherit;
  font-size:17px;
  font-weight:500;
  line-height:1;
  cursor:pointer;
  appearance:none;
  -webkit-appearance:none;
  transition:background .16s ease,color .16s ease,border-color .16s ease,box-shadow .16s ease,transform .12s ease;
}
.balance-footer--refined .balance-footer__collapse:hover,
.balance-footer--refined .balance-footer__collapse:focus-visible{
  background:color-mix(in srgb,var(--bf-accent) 17%,transparent);
  border-color:color-mix(in srgb,var(--bf-accent) 36%,transparent);
  color:var(--bf-accent-ink);
  box-shadow:0 0 0 2px color-mix(in srgb,var(--bf-accent) 12%,transparent);
}
.balance-footer--refined .balance-footer__collapse:active{transform:scale(.92)}
.balance-footer--refined .balance-footer__collapse:focus-visible{
  outline:2px solid color-mix(in srgb,var(--bf-accent) 72%,transparent);
  outline-offset:2px;
}
.balance-footer.balance-footer--refined.balance-footer--refined-collapsed{
  flex:0 0 auto;
  align-self:flex-end;
  flex-direction:row;
  align-items:center;
  justify-content:flex-start;
  gap:6px;
  box-sizing:border-box;
  width:auto;
  max-width:100%;
  min-height:34px;
  height:36px;
  margin:4px 2px 3px auto;
  padding:4px 11px 4px 5px;
  border:1px solid color-mix(in srgb,var(--bf-accent) 29%,var(--dsw-alias-border-l1,rgba(127,127,127,.22)));
  border-radius:999px;
  corner-shape:round;
  background:
    radial-gradient(130% 160% at 100% 0%,color-mix(in srgb,var(--bf-accent) 15%,transparent) 0%,transparent 65%),
    linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-bg-layer-1,#fff) 93%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-2,#eef3f7) 82%,transparent));
  box-shadow:0 4px 14px rgba(19,43,55,.10),inset 0 1px 0 color-mix(in srgb,#fff 48%,transparent);
  -webkit-backdrop-filter:blur(16px) saturate(135%);
  backdrop-filter:blur(16px) saturate(135%);
  color:var(--dsw-alias-label-primary,#1b2730);
  font:inherit;
  font-size:12.5px;
  font-weight:500;
  line-height:18px;
  white-space:nowrap;
  text-decoration:none;
  text-align:left;
  overflow:hidden;
  cursor:pointer;
  appearance:none;
  -webkit-appearance:none;
  transition:border-color .16s ease,box-shadow .16s ease,transform .12s ease;
}
.balance-footer.balance-footer--refined.balance-footer--refined-collapsed:hover,
.balance-footer.balance-footer--refined.balance-footer--refined-collapsed:focus-visible{
  border-color:color-mix(in srgb,var(--bf-accent) 52%,var(--dsw-alias-border-l1,rgba(127,127,127,.22)));
  box-shadow:0 6px 18px rgba(19,43,55,.14),inset 0 1px 0 color-mix(in srgb,#fff 48%,transparent),0 0 0 2px color-mix(in srgb,var(--bf-accent) 14%,transparent);
}
.balance-footer.balance-footer--refined.balance-footer--refined-collapsed:active{transform:scale(.97)}
.balance-footer.balance-footer--refined.balance-footer--refined-collapsed:focus-visible{
  outline:2px solid color-mix(in srgb,var(--bf-accent) 72%,transparent);
  outline-offset:2px;
}
.balance-footer--refined .balance-footer__reopen-plus{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  flex:none;
  width:24px;
  height:24px;
  border-radius:50%;
  corner-shape:round;
  background:color-mix(in srgb,var(--bf-accent) 18%,transparent);
  color:var(--bf-accent-ink);
  font-size:19px;
  font-weight:500;
  line-height:1;
}
.balance-footer--refined .balance-footer__reopen-status{
  display:inline-flex;
  align-items:baseline;
  gap:4px;
  white-space:nowrap;
}
.balance-footer--refined .balance-footer__reopen-now{
  color:var(--dsw-alias-label-secondary,#52606a);
  font-size:11px;
  font-weight:500;
}
.balance-footer--refined .balance-footer__reopen-sep{
  color:var(--dsw-alias-label-tertiary,#7b8790);
  opacity:.8;
  font-size:11px;
  font-weight:400;
}
.balance-footer--refined .balance-footer__reopen-label{
  color:var(--bf-accent-ink);
  font-size:12px;
  font-weight:600;
  letter-spacing:.01em;
}
`;

    const tagId = "balance/balance-widget.css";
    if (typeof document !== "undefined") {
      let tag = document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]");
      if (tag === null) {
        tag = document.createElement("style");
        tag.dataset.plugin = "balance";
        tag.dataset.pluginCss = tagId;
        document.head.appendChild(tag);
      }
      tag.textContent = css;
    }

    // ─── 价格（与服务端默认保持一致；服务端 /balance-api 返回后会覆盖） ───
    // 北京时间 2026-09-10 12:00 起生效的 DeepSeek V4-Flash 空闲时段价（元/百万 tokens）
    // 注：历史消耗由服务端按当时价格回传 cost；这里的默认值只用于拉不到服务端分桶时的本地估算。
    const DEFAULT_PRICING = {
      inputCnyPerMillion: 1, // 输入（缓存未命中）
      cacheReadCnyPerMillion: 0.02, // 输入（缓存命中）
      cacheWriteCnyPerMillion: 0, // DeepSeek 无缓存写入计费
      outputCnyPerMillion: 4, // 输出
    };

    let pricing = DEFAULT_PRICING;
    const pricingListeners = new Set();
    function setPricing(next) {
      if (!next) return;
      pricing = {
        inputCnyPerMillion: Number(next.inputCnyPerMillion ?? DEFAULT_PRICING.inputCnyPerMillion),
        cacheReadCnyPerMillion: Number(next.cacheReadCnyPerMillion ?? DEFAULT_PRICING.cacheReadCnyPerMillion),
        cacheWriteCnyPerMillion: Number(next.cacheWriteCnyPerMillion ?? DEFAULT_PRICING.cacheWriteCnyPerMillion),
        outputCnyPerMillion: Number(next.outputCnyPerMillion ?? DEFAULT_PRICING.outputCnyPerMillion),
      };
      // 逐个订阅者隔离：一个订阅者的 render 异常不能让其他组件收不到新价。
      for (const listener of pricingListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者
        }
      }
    }
    function usePricing() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        const listener = () => force((n) => n + 1);
        pricingListeners.add(listener);
        return () => pricingListeners.delete(listener);
      }, []);
      // 返回原始目录价（分时段计费时由 computeSplitCost 决定高峰×2）
      return pricing;
    }

    /** 按模型取定价 —— **只取定价，不查余额**（2026-11-02：「快速切换对话会导致对话加载速度异常」）。
     *
     *  原来切会话走的是 `fetchBalanceData()`，而 `/balance-api`（不带 lite）每次都会真去查
     *  **官方余额**：实测 `?model=…` 285ms / `?lite=1` 1ms。快速点 5 个对话就是 5 次余额往返排队，
     *  每一次都在和用户真正在看的那个会话抢同一条线程。
     *  定价只跟**模型**有关、跟会话无关，而且一个模型的价格在一次运行里不会变 —— 按模型记 10 分钟，
     *  同一模型下切多少个对话都是 0 次请求。
     *  ⚠️ 走 `lite=1`：服务端会跳过 resolveBalance，只回 pricing。 */
    const pricingByModel = new Map(); // model -> { at }
    const PRICING_MODEL_TTL_MS = 10 * 60 * 1000;
    let pricingModelInFlight = null; // model，同一时刻只问一个
    async function ensurePricingForModel(model) {
      if (typeof model !== "string" || model === "") return;
      const hit = pricingByModel.get(model);
      if (hit && Date.now() - hit.at < PRICING_MODEL_TTL_MS) return; // 命中：连请求都不发
      if (pricingModelInFlight === model) return; // 同一模型正在问，别再发一份
      pricingModelInFlight = model;
      try {
        const res = await fetch("/balance-api?lite=1&model=" + encodeURIComponent(model));
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok && data.pricing) {
          setPricing(data.pricing);
          pricingByModel.set(model, { at: Date.now() });
        }
      } catch {
        // 拿不到就继续用 DEFAULT_PRICING，不阻断任何东西
      } finally {
        if (pricingModelInFlight === model) pricingModelInFlight = null;
      }
    }

    /** 分时段金额：优先按服务端已标注的各模型 cost 累加（byModel）；
     *  无 byModel 时回退到旧的单模型逻辑：高峰桶按目录价 × 倍率、空闲桶按目录价（兼容子代理/旧数据）。
     *  ⚠️ p 必须是**目录价**（服务端 pricing 字段即目录价），倍率由 peakMultiplier 单独给，
     *  否则会与这里的乘法重复翻倍（高峰变 ×4）。 */
    /** 网页搜索 / 抓取按次计费，不属于峰谷，不乘时段倍率。缺失时按 0。 */
    function webToolCostOf(usage) {
      const v = Number(usage?.webToolCost);
      return Number.isFinite(v) && v > 0 ? v : 0;
    }
    function computeSplitCost(usage, p, multiplier = 2) {
      // 网页工具费单独累加：它既不属于高峰也不属于空闲，跟着总额走。
      const web = webToolCostOf(usage);
      if (Array.isArray(usage.byModel) && usage.byModel.length > 0) {
        let total = 0;
        for (const b of usage.byModel) {
          total += typeof b.cost === "number" && Number.isFinite(b.cost) ? b.cost : computeSingleSplitCost(b, p, multiplier);
        }
        return total + web;
      }
      return computeSingleSplitCost(usage, p, multiplier) + web;
    }
    function computeSingleSplitCost(usage, p, multiplier = 2) {
      const costOf = (u, factor) =>
        (((u.inputTokens ?? 0) * p.inputCnyPerMillion +
          (u.cacheReadTokens ?? 0) * p.cacheReadCnyPerMillion +
          (u.cacheWriteTokens ?? 0) * p.cacheWriteCnyPerMillion) /
          1_000_000 +
          ((u.outputTokens ?? 0) * p.outputCnyPerMillion) / 1_000_000) *
        factor;
      return costOf(usage.peak, multiplier) + costOf(usage.offpeak, 1);
    }
      function formatTokens(n) {
        if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
        if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
        return String(n);
      }

    /** 消耗行金额的显示位数（2026-11-01 用户定案：「最少要显示到 0.01，然后小数点左右加起来
     *  最多 5 位」「但是可以比如说 1011.11」）。
     *  · 两位小数是**下限**，任何金额都不许只显示到 0.1；
     *  · 小于 1000 的金额，整数位 + 小数位合计不超过 5 位（123.45 / 12.345 / 1.2345），
     *    这样最常见的三位数金额恒定是 6 个字符，胶囊宽度可预测；
     *  · 1000 及以上允许 4 位整数 + 2 位小数（1011.11），合计 6 位。
     *  ⚠️ 别再改回 toFixed(4)：`≈ ¥120.2032` 那一串比标签还长，数字会被挤到右半边，
     *  而且金额一进百位就换宽度、composer dock 跟着重排。 */
    function formatCostText(cost) {
      const v = Math.abs(Number(cost) || 0);
      // ≥10000 收成 1 位小数：智能体团队把会话金额推到四位数很常见，再留着两位就是
      // 「≈¥12345.67」11 个字符、实测会顶破 10.6ch（约 74.6px）的胶囊宽度预算。
      const decimals = v < 1 ? 4 : v < 10 ? 3 : v < 10000 ? 2 : 1;
      return v.toFixed(decimals);
    }

    // ─── 打开 DeepSeek 平台页面（用量 / 充值 / 账号信息） ───────────────────
    // **一律交给系统默认浏览器**（window.open，DSH 的 Electron 主进程会转给 shell.openExternal）。
    // 用户 2026-10-04 明确要求：不要在软件内开网页。
    // 历史（已删除，别再恢复）：曾实现三级策略——① DSH 官方版 preload 暴露的 globalThis.dshPlatform
    // 原生平台视口（自带平台凭据、无需网页登录）② 应用内侧栏浏览器（无凭据，会要求登录）
    // ③ 系统浏览器。原生视口那套覆盖层（openPlatformPage / closePlatformPage /
    // .balance-platform-* 样式）与侧栏浏览器回退都已随本次改动删除。
    const USAGE_URL = "https://platform.deepseek.com/usage";
    const TOP_UP_URL = "https://platform.deepseek.com/top_up";
    // 「更多账号信息」＝ DSH 原生账号卡片同款入口：它用的是 new URL("/", usageUrl).href，
    // 即平台首页（不是某个子页）。原生那个 <a> 没有走原生平台视口（视口只认 usage / top-up），
    // 是直接开外部窗口，所以这里也传 page = null。
    const PLATFORM_HOME_URL = "https://platform.deepseek.com/";

    /**
     * 量出聊天输入卡片（composer card）的垂直中心（视口坐标）。
     * 收起态圆形余额靠它做「垂直中心对齐聊天栏」，所以不写死像素。
     * @returns 中心 y；量不到返回 null，调用方回退到 CSS 的固定 bottom。
     */
    function measureComposerCenterY() {
      if (typeof document === "undefined") return null;
      try {
        const host = document.querySelector('[data-slot="conversation.composer.bar"]');
        if (host) {
          const own = host.getBoundingClientRect();
          if (own.height > 0) return own.top + own.height / 2;
          // slot 出口容器常常是 display:contents（不生成盒子，rect 全 0），
          // 那种情况取后代里面积最大的元素当卡片
          let best = null;
          for (const el of host.querySelectorAll("*")) {
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;
            if (best === null || rect.width * rect.height > best.width * best.height) best = rect;
          }
          if (best) return best.top + best.height / 2;
        }
        // 再回退到输入元素本身（老版本 DSH 没有 data-slot 标记）
        const editor = document.querySelector('textarea, [contenteditable="true"], [role="textbox"]');
        if (editor) {
          const rect = editor.getBoundingClientRect();
          if (rect.height > 0) return rect.top + rect.height / 2;
        }
      } catch {
        /* 结构变了就当量不到，交给 CSS 兜底 */
      }
      return null;
    }

    /**
     * 找「输入卡片正下方那一行」（composer dock 行）的**真元素**。
     *
     * ⚠️ slot 的出口容器 `[data-slot="conversation.composer.dock"]` 是 `display:contents`
     * （SlotOutlet 里的 ANCHOR_STYLE）—— 它**不生成盒子**，`getBoundingClientRect()` 全 0。
     * 2026-11-02 实测代价：浮窗定位 effect 里那句
     * `if (dockRect.width === 0 || dockRect.height === 0) return;` 直接早退，
     * `floatBox` 永远是 null，卡片一直停在 CSS 兜底的 `right:16px;bottom:16px` ——
     * 中间改了三版公式都"改了跟没改一样"（用户：「你改在哪了」）。
     * 真元素带 `data-composer-dock`（与 `data-composer-card` 出自同一份 InputBar）。
     *
     * @param wrap 本插件自己的浮窗包裹层（宽度 0 的那个）
     * @returns dock 行的元素；实在找不到返回 null（调用方退回 CSS 兜底）
     */
    /** 元素有真实盒子（display:contents 的出口容器量出来是 0×0）。 */
    function hasRealBox(el) {
      if (el === null || el === undefined || typeof el.getBoundingClientRect !== "function") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    /** dock 行是否在自己的祖先链上（多 composer 实例时用来锁定"自己那一个"）。 */
    function ancestorHasAttr(node, attr, maxDepth) {
      let cur = node;
      for (let i = 0; cur !== null && cur !== undefined && i < maxDepth; i += 1) {
        try {
          if (typeof cur.hasAttribute === "function" && cur.hasAttribute(attr)) return true;
        } catch { /* 跨文档 / 代理对象，当作没有 */ }
        cur = cur.parentElement;
      }
      return false;
    }

    function resolveComposerDockRow(wrap) {
      if (typeof document === "undefined") return null;
      // ⚠️ 2026-11-06（DSH 0.2.2 桌面版：「会话消耗浮窗位置异常」）：
      // 原来是 `document.querySelector("[data-composer-dock]")` 取**第一个**。新版 DSH 会同时存在
      // 多个 composer 实例（hero / 对话态），先命中的那个不一定是自己所在的，量出来的矩形就错。
      // 现在先在**自己的祖先链**上找带 data-composer-dock 的那一层，找不到才退全局扫描。
      let node = wrap !== null && wrap !== undefined ? wrap : null;
      for (let i = 0; node !== null && node !== undefined && i < 8; i += 1) {
        let own = false;
        try {
          own = typeof node.hasAttribute === "function" && node.hasAttribute("data-composer-dock");
        } catch { own = false; }
        if (own && hasRealBox(node)) return node;
        node = node.parentElement;
      }
      try {
        const rows = document.querySelectorAll("[data-composer-dock]");
        for (let i = 0; i < rows.length; i += 1) {
          if (hasRealBox(rows[i])) return rows[i];
        }
      } catch {
        /* 结构变了就往下退 */
      }
      // 退路：从包裹层往上爬，跳过所有不生成盒子的层（display:contents 的出口容器）
      let up = wrap !== null && wrap !== undefined ? wrap.parentElement : null;
      for (let i = 0; up !== null && i < 4; i += 1) {
        if (hasRealBox(up) && up.ownerDocument === document) return up;
        up = up.parentElement;
      }
      return null;
    }

    /** 找**当前 composer 自己**那张输入卡片（`[data-composer-card]`）。
     *
     * ⚠️ 2026-11-06 同样的问题：新版 DSH 里 `document.querySelector("[data-composer-card]")`
     * 可能命中另一个实例（隐藏的 hero composer，rect 全 0），下一句守卫 `rect.width > 0` 直接把它
     * 判掉 → 调用方拿到 null → 横向退回「聊天列右缘 − 4 − 浮窗宽」的老公式，浮窗被甩到窗口右边
     * （用户截图：浮窗左缘 x1167，输入卡片右缘才 x1010）。
     * 现在从 dock 往上爬，优先在自己那棵子树里找**可见**的卡片；全都不行才退全局扫描。
     *
     * @param dock resolveComposerDockRow 的结果（可以是 null）
     * @param vw   视口宽度（<=0 表示不校验右缘）
     * @returns 卡片元素；找不到返回 null（调用方退回老公式 / CSS 兜底）
     */
    function resolveComposerCardEl(dock, vw) {
      if (typeof document === "undefined") return null;
      const pick = (root) => {
        if (root === null || root === undefined || typeof root.querySelectorAll !== "function") return null;
        let list;
        try {
          list = root.querySelectorAll("[data-composer-card]");
        } catch {
          return null;
        }
        for (let i = 0; i < list.length; i += 1) {
          const el = list[i];
          if (el === null || el === undefined || typeof el.getBoundingClientRect !== "function") continue;
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.right > 8 && (vw <= 0 || rect.right <= vw)) return el;
        }
        return null;
      };
      // ① 自己的 composer 根：dock 是卡片的兄弟，往上爬到 root 就能同时看到两者
      let scope = dock;
      for (let i = 0; scope !== null && scope !== undefined && i < 6; i += 1) {
        const found = pick(scope);
        if (found !== null) return found;
        scope = scope.parentElement;
      }
      // ② 全局兜底（老版本只有一个实例，行为与原来一致）
      return pick(document);
    }

    /** 同上，直接给矩形（拿不到就是 null）。 */
    function resolveComposerCardRect(dock, vw) {
      const el = resolveComposerCardEl(dock, vw);
      if (el === null || typeof el.getBoundingClientRect !== "function") return null;
      const rect = el.getBoundingClientRect();
      return rect && rect.width > 0 && rect.height > 0 ? rect : null;
    }

    /** 浮窗「上一次量对的位置」，**模块级**（跨组件挂载存活）。
     *
     * 2026-11-02 第十四轮：用户「切换对话的时候 小浮窗会闪很短暂的一帧在之前的旧位置
     * 就是最右下角的位置 太短暂了 我截不到图」。
     * 根因：切会话时 composer 那棵子树会重新挂载 → `useState(null)` 又是 null →
     * 首帧只能吃 CSS 兜底 `.balance-float{right:16px;bottom:16px}`（正是「最右下角」），
     * 而定位 effect 当时是 `useEffect`（paint **之后**才跑）→ 量到再写 → 第二帧才回来。
     * 两刀一起下：
     *   1. 这份 memo 让**重挂载的首帧直接就是上次的位置**（位置本来没变，跨会话一样有效）；
     *   2. 定位 effect 换成 `usePrePaintEffect`（paint 之前同步量），冷启动首帧也不露兜底。
     * ⚠️ 别把它挪进组件里 —— 挪进去就等于每次挂载清零，闪帧原样复现。 */
    let floatBoxMemo = null;
    /** 上一拍测量时的视口宽度：用来区分「窗口被拖动（vw 变了）」和「DSH 内部布局变化（vw 没变，
     *  比如收起/展开侧边栏）」。前者绝对不能挂位置过渡，否则卡片会被窗口边缘拖着橡皮筋走；
     *  后者要挂过渡，否则就是从旧位「闪」到新位（2026-11-03 用户：「能不能添加滑动动画」）。*/
    let floatMeasureVw = null;
    /** 上一拍的「fixed 包含块偏移」。用来判断包含块自己有没有在动 ——
     *  在动就不能挂 left 过渡，否则容器运动 + 过渡追目标会叠成「先跑偏再回来」
     *  （2026-11-06 用户：「展开侧边栏的时候 小浮窗会往左边跑一下」）。*/
    let floatCbOffset = null;

    /** 矩形的可读快照（排障上报用）。 */
    function rectBrief(rect) {
      if (rect === null || rect === undefined) return null;
      return {
        x: Math.round(rect.left), y: Math.round(rect.top),
        w: Math.round(rect.width), h: Math.round(rect.height),
        right: Math.round(rect.right), bottom: Math.round(rect.bottom),
      };
    }

    /** 浮窗几何上报（2026-11-06，排障通道）：内容变了才发，且最多 3 秒一次。
     *  DSH 升级改掉 composer 的 DOM 时，界面只表现为「浮窗位置不对」，
     *  完全看不出是锚点没查到、量到 0×0、还是公式走岔。把这一拍的原始量发给
     *  `/balance-api?geom=1`，然后 `GET /balance-api?diag=1` 的 `floatGeom` 就能看到。
     *  节流是必须的：measure 每 400ms 跑一次，无脑发会把还要算余额/今日的接口刷满。 */
    let floatGeomSentAt = 0;
// 「让浮窗立刻重新量一次」的钩子（2026-11-09，配诊断里的「修复」按钮）。
// measure 定义在浮窗组件的 effect 里，设置卡片根本够不着，只能这样接一根线。
// 没挂上时（浮窗没渲染 / 不在对话页）调它就是空操作，不报错。
let floatRemeasureHook = null;
    let floatGeomKey = "";
    function reportFloatGeom(payload) {
      try {
        if (typeof fetch !== "function") return;
        const key = JSON.stringify(payload);
        if (key === floatGeomKey) return;
        const now = Date.now();
        if (now - floatGeomSentAt < 3000) return;
        floatGeomKey = key;
        floatGeomSentAt = now;
        void fetch("/balance-api?geom=1", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: key,
        }).catch(() => {});
      } catch {
        /* 排障通道绝不许影响界面 */
      }
    }

    /** 打开外部网页：交给系统默认浏览器。DSH 的 Electron 主进程拦截 window.open
     *  并转给 shell.openExternal，所以这里不会弹出应用内窗口。 */
    function openInSystemBrowser(url) {
      try {
        window.open(url, "_blank", "noopener,noreferrer");
      } catch {
        /* ignore */
      }
    }

    /** 打开平台页面：一律走系统默认浏览器，不在应用内开原生视口或内嵌浏览器。
     *  原来还有一个 page 参数（原生视口标识），从未被使用——
     *  历史上那条路径已废弃，留着它只会让调用方以为存在另一种打开方式（2026-10-31 全量审查）。 */
    function openPlatformOrUrl(url) {
      openInSystemBrowser(url);
    }

    /**
     * 外部链接的通用属性：保留 href（可右键复制），点击时拦截默认跳转、改为应用内打开。
     * @param url - 平台页面地址（用作 href 与最终回退目标）。
     * @param page - 已废弃（参数保留以免调用方改动）；现在一律走系统浏览器。
     * @param extra - 追加的事件处理器等属性。
     */
    function externalLink(url, page, extra) {
      const options = extra || {};
      return {
        href: url,
        target: "_blank",
        rel: "noreferrer",
        ...options,
        onClick: (event) => {
          if (event && typeof event.preventDefault === "function") event.preventDefault();
          if (typeof options.onClick === "function") options.onClick(event);
          openPlatformOrUrl(url);
        },
      };
    }

    // ─── 当前会话模型：按模型取价（服务端 /balance-api 按 ?model= 返回对应价格） ───
    /** 当前模型是否属于 DeepSeek 官方模型。
     *  只用明确的 deepseek 名称判断，不能再 includes("flash") / includes("-pro")：
     *  Gemini Flash、其它厂商的 Pro/Chat/Reasoner 都会被误认，导致显示虚假费用。 */
    function isDeepSeekModelName(model) {
      return /deepseek/i.test(String(model || ""));
    }
    let currentModel = "";
    const modelListeners = new Set();
    const modelCache = new Map(); // sessionId -> model
    const modelCacheAt = new Map(); // sessionId -> 上次成功检测时间
    const MODEL_CACHE_TTL_MS = 5000;
    function setCurrentModel(model) {
      if (model === currentModel) return;
      currentModel = model;
      // 逐个订阅者隔离：模型解析结果要送达所有订阅者，不能被一个坏订阅者截断。
      for (const listener of modelListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者
        }
      }
    }
    function useCurrentModel() {
      const [model, force] = react.useState(currentModel);
      react.useEffect(() => {
        const listener = () => force(currentModel);
        modelListeners.add(listener);
        return () => modelListeners.delete(listener);
      }, []);
      return model;
    }
    /** 解析某会话使用的模型，缓存结果并广播。数据源是服务端 `/balance-api?session=` 的 model 字段
     *  （服务端 detectModel 遍历会话事件的 request/header 切换点），取不到就返回空串。
     *  只缓存"取到模型"的结果；取到空串不缓存，以便会话后续可能产出模型时能重新解析。
     *  ⚠️ 空结果必须节流（2026-10-31 第二十二轮审计）：调用方是 `usageKey` 依赖的 effect，
     *  而 usageKey 在流式输出时每个 chunk 都变。取不到模型时不写缓存 → 每个 chunk 都会走一次
     *  fetchServerModel。serverModelProbeAt 挡了 ?session= 那一层，这里对"没取到"也记时间，
     *  15 秒内不再重试。
     *  ⚠️ 2026-12-14（DSH 0.3.0-rc.1）：客户端原来的 `sessions.models({ sessionId })` RPC
     *  **已经不存在**（0.3.0 的全部客户端包里搜不到 `models(`），那一段删掉了，只留服务端检测。 */
    const modelMissAt = new Map(); // sessionId -> 上次取到空模型的时刻
    const MODEL_MISS_RETRY_MS = 15000;
    async function resolveSessionModel(sessionId) {
      if (typeof sessionId !== "string" || sessionId === "") return "";
      if (modelCache.has(sessionId)) {
        const cached = modelCache.get(sessionId);
        if (cached !== "") {
          setCurrentModel(cached);
          if (Date.now() - (modelCacheAt.get(sessionId) ?? 0) < MODEL_CACHE_TTL_MS) return cached;
        }
      }
      if (Date.now() - (modelMissAt.get(sessionId) ?? 0) < MODEL_MISS_RETRY_MS) return "";
      // 服务端 /balance-api?session= 检测实际模型（遍历会话事件）
      const model = await fetchServerModel(sessionId);
      if (model !== "") {
        modelCache.set(sessionId, model);
        modelCacheAt.set(sessionId, Date.now());
        capSessions(modelCache);
        capSessions(modelCacheAt);
        modelMissAt.delete(sessionId);
        setCurrentModel(model);
      } else {
        modelMissAt.set(sessionId, Date.now());
        capSessions(modelMissAt);
      }
      return model;
    }
    function balanceApiUrl() {
      return currentModel === "" ? "/balance-api" : "/balance-api?model=" + encodeURIComponent(currentModel);
    }
    /** 拉取余额 + 按当前模型计算的定价；成功后广播 pricing。
     *  **单飞**：并发调用共用同一个 in-flight Promise。这条接口每次都要真去查官方余额
     *  （实测 419ms），同一时刻发多份毫无意义，只会让服务端排队。
     *  2026-10-31 加，配合 UsageCostLine 里那两处 usageKey 依赖的修复一起堵住请求风暴。 */
    let balanceDataInFlight = null;
    async function fetchBalanceData(controller) {
      // 带 signal 的调用（外部的取消语义）不参与复用，各走各的
      if (controller && controller.signal) {
        const res = await fetch(balanceApiUrl(), { signal: controller.signal });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (data && data.ok) {
          if (data.pricing) setPricing(data.pricing);
          return data;
        }
        throw new Error(t((data && data.error) || t("余额查询失败")));
      }
      if (balanceDataInFlight !== null) return balanceDataInFlight;
      balanceDataInFlight = (async () => {
        const res = await fetch(balanceApiUrl());
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (data && data.ok) {
          if (data.pricing) setPricing(data.pricing);
          return data;
        }
        throw new Error(t((data && data.error) || t("余额查询失败")));
      })();
      try {
        return await balanceDataInFlight;
      } finally {
        balanceDataInFlight = null;
      }
    }

    // 按会话增长的表一律夹住上限（2026-10-31 第二十二轮审计）：Map 保持插入序，
    // 超了就淘汰最旧的键。长命页面里访问几百个会话也只是几十 KB，但没必要留着。
    const CACHE_MAX_SESSIONS = 64;
    function capSessions(map, max = CACHE_MAX_SESSIONS) {
      while (map.size > max) {
        const oldest = map.keys().next();
        if (oldest.done) return;
        map.delete(oldest.value);
      }
    }

    /** 请求服务端按会话检测模型（等价于 /balance-api?session= 返回的 model 字段），失败返回 ""。
     *  **同一会话 15 秒内最多问一次**：模型探测不出来时（新会话、空会话）上层会不停重试，
     *  而这条请求会让服务端解压整份 zstd —— 不设闸门就是灾难（2026-10-31）。 */
    const serverModelProbeAt = new Map();
    async function fetchServerModel(sessionId) {
      if (typeof sessionId !== "string" || sessionId === "") return "";
      const now = Date.now();
      const last = serverModelProbeAt.get(sessionId) ?? 0;
      if (now - last < 5000) return "";
      serverModelProbeAt.set(sessionId, now);
      capSessions(serverModelProbeAt);
      try {
        // ⚠️ 必须带 `lite=1`（2026-11-02「快速切换对话会导致对话加载速度异常」）：
        // 不带它时服务端会顺带 `resolveBalance()` —— 一次官方余额往返，实测 **238ms**，
        // 带 lite 只要 **9ms**，而 `model` 字段照常返回（只是检测会话里的模型，跟余额无关）。
        // 这条在「每进一个新对话」时都会发一次，连点几个对话就叠成几百毫秒的排队。
        const res = await fetch("/balance-api?lite=1&bg=1&session=" + encodeURIComponent(sessionId));
        if (!res.ok) return "";
        const data = await res.json();
        return data && data.ok && typeof data.model === "string" ? data.model : "";
      } catch {
        return "";
      }
    }

    /** 「服务端这一趟没给数据」的重试节奏（2026-11-02 第三轮）。
     *  用户报「从消耗量很大的对话切到消耗量很小的对话还是会加载时长异常」——
     *  真凶不是请求慢（实测 `?lite=1&session=` 7~20ms），而是**一次 null 就再没人问**：
     *  ?session= 可能因为「会话还在被 DSH 装载 / 读盘被 4s 节流 / 本趟读失败」返回 `usage: null`，
     *  客户端把这条空结果当成品写进 `splitMap`，去重记录也留着；小对话的 `usageKey` 之后不再变化，
     *  于是**永远没人重问** → 没有精确值 → 迷雾一直盖到 4 秒兜底才散，看起来就是「加载时长异常」。
     *  大对话边流式边变 `usageKey`，所以它反而不会卡 —— 这就是用户感觉到的「只有小对话慢」。
     *  现在：null 结果按 [400, 900, 1800]ms 重试三次，去重记录同步撤掉；
     *  三次都没拿到才允许收雾显示 `≈ ¥—`（见 costStuck 的第二个条件）。 */
    const SPLIT_NULL_RETRY_DELAYS = [400, 900, 1800];
    // 「服务端正在被 DSH 装载、插件主动让路」时的补拉节奏（2026-11-02 第四轮）。
    // 用户那句「我说的是加载对话历史 是聊天记录」指的是 DSH 自己的「载入历史…」——
    // 那个窗口里插件绝不能再去解压同一个文件。所以这时**不许**用 400ms 的快重试，
    // 改成 [1200, 2500, 4000]ms 慢拍：DSH 装好（实测 0.3~0.9s）后那一次就是 live 数据、0 磁盘。
    const SPLIT_LOADING_RETRY_DELAYS = [1200, 2500, 4000];
    const splitNullRetryCount = new Map();
    // 让路补拉单独一本账（2026-11-02 第五轮之三）。混用 `splitNullRetryCount` 会让一轮
    // 6 秒的让路把 400/900/1800 那三次快补全吃掉，等让路结束反而直接撞 `≈ ¥—`。
    const splitLoadingRetryCount = new Map();
    const splitRetryKeyOf = (sessionId, tokens) => sessionId + "\u0000" + tokens;
    /** `splitMap` 里的条目到底算不算「有数」——判定与 `splitUsable` 同口径。
     *  ⚠️ 去重判据必须用它、不能用「键存在」：`{usage: null}` 也是存在的键。 */
    function splitEntryUsable(entry) {
      if (entry == null || entry.usage == null) return false;
      return (Array.isArray(entry.usage.byModel) && entry.usage.byModel.length > 0)
        || (entry.usage.totalTokens ?? 0) > 0;
    }

    /** 「这条请求是被我们主动取消的」—— 与「请求失败（网络/后端异常）」必须分开：
     *  取消是正常的（用户切走了），**不许写 `{usage:null}` 占位**、也不许留着去重记录；
     *  失败才要写占位。
     *  2026-11-02 用户明确要求：「切换对话的时候 上一个消耗没加载出来就停止上一个对话的消耗加载
     *  就是只加载当前对话的消耗 其他所有点击过的并且没有加载出来的就直接停止终止加载」。 */
    const SESSION_USAGE_ABORTED = Symbol("session-usage-aborted");
    /** 当前在飞的 ?session= 请求：`{ sessionId, controller }`。全局只留一条 ——
     *  用户要的语义就是「只加载当前对话的消耗」，所以新请求起飞前先把别的会话那条掐掉。 */
    let sessionUsageInFlight = null;
    function abortOtherSessionUsage(keepSessionId) {
      const cur = sessionUsageInFlight;
      if (!cur || cur.sessionId === keepSessionId) return;
      sessionUsageInFlight = null;
      try {
        cur.controller.abort();
      } catch {
        // abort 自身失败无所谓，下面照常把去重记录撤掉
      }
    }

    /** 拉取指定会话的分时段 usage 及子代理 usage（/balance-api?session=...），失败返回 null。
     *  服务端会顺带回一个 `today`（利用本次已解压的事件现算），用它做「今日消耗」的实时刷新。
     *  `signal` 是「切走就终止」的取消通道（见 SESSION_USAGE_ABORTED 那段注释）。 */

    async function fetchSessionUsage(sessionId, signal) {
      if (typeof sessionId !== "string" || sessionId === "") return null;
      try {
        // ⚠️ **必须带 `lite=1`（2026-11-02：用户报「加载运行的对话很慢」）**。
        // 不带它时服务端还会顺手 `resolveBalance()` —— 那是一条**官方账号的网络往返**，
        // 本机实测 150~420ms。消耗行要的只是「这个对话用了多少 token」，跟账户余额毫无关系，
        // 却每次都得排在那条网络请求后面：实测 ?session= 184~328ms，`?lite=1&session=` 41ms。
        // 流式输出时这条每 600ms 跑一次，白等的时间直接就是「数字出得慢」。
        // 余额由 60 秒轮询 / 对话完成刷新那条独立的请求负责，两件事不该互相拖累。
        //  `today=1` 则保留：今日的实时值就是靠这条响应带回来的（客户端 raiseTodayFromSession）。
        // ⚠️ `signal` 是「切走就终止」的取消通道（2026-11-02 用户第二轮要求）：
        // 切到别的对话时，上一个对话还没出数的这一条请求立刻 abort —— 只加载当前对话的消耗。
        // abort 之后由调用处**撤销去重记录**，所以点回去会重新问，不会永久停在加载态。 */
        const res = await fetch("/balance-api?lite=1&today=1&session=" + encodeURIComponent(sessionId), {
          signal,
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (!data || !data.ok) return null;
        return {
          usage: data.usage || null,
          subagentUsage: data.subagentUsage || null,
          // ⚠️ 必须原样转发 team（2026-11-01 审计 P0）：这一层漏了它，下面写表处的
          // `u.team ?? null` 恒得 null → teamCount 恒 0 → 圆片、团队明细块、以及
          // 「有团队才启动」的补拉全被同一个自锁卡死，整个团队 UI 等于死代码。
          team: data.team && typeof data.team === "object" ? data.team : null,
          today: data.today && typeof data.today === "object" ? data.today : null,
          // ⚠️ **必须转发 `loading`**（2026-11-02 第五轮之三，实测抓到的真 bug）：
          // 服务端在「DSH 正在装载这个会话」时会主动让路，回 `usage: null` + `loading: true`。
          // 下面的重试分支读的正是 `u.loading`，这一层漏掉它 → `serverLoading` 恒为 false →
          // `SPLIT_LOADING_RETRY_DELAYS`(1200/2500/4000) 变成死代码，客户端仍用 400/900/1800
          // 的快拍去砸那个正在解压 65 MB 的窗口，并且 3 次快拍不到 2 秒就用光预算 →
          // 让路还没结束就先显示 `≈ ¥—`。用户说「怎么还是这样啊」，根子在这一行。
          loading: data.loading === true,
          // ⚠️ **必须转发 `model`**（2026-11-28，模型名一直显示「未知」的真凶）。
          // 这一层是白名单式手动挑字段，原来没有 model —— 上层 `nextEntry` 里那句
          // `typeof u.model === "string" ? u.model : ""` 就恒为 `""`，
          // 于是 `splitMap` 里从头到尾没存过模型名，面板只能退回全局 `currentModel`
          // （会话空闲时为空）→「未知（按 flash 价估算）」。
          // 服务端 `?lite=1&today=1&session=` 实测**始终返回** `model: "deepseek-flash"`，
          // 是这里把值吞掉的。补拉那条路（直接 `res.json()`）反而正常，所以症状是
          // 「跑着的时候有、停下来就没了」之外又多一层「无论跑不跑都可能是空」。
          model: typeof data.model === "string" ? data.model : "",
        };
      } catch (err) {
        // 被我们主动取消：**不是失败**，调用处要拿它来区分「别写占位、别记去重」。
        if (err && (err.name === "AbortError" || err.code === 20)) return SESSION_USAGE_ABORTED;
        return null;
      }
    }

    // ─── 逐位滚动（数字每帧上下翻） ──────────────────────────────────────
    // 把两段金额文本按「小数点对齐」拆成逐位滚动的格子：整数右对齐、小数点一位、
    // 小数左对齐，只有真正变了的数位才滚，其余（小数点、货币后缀、没变的高位）静止。
    // 空位用 \u0000 标记，渲染时换成 NBSP 或退回旧字符撑宽。
    // 余额胶囊（自动刷新）与「本会话消耗」共用这一套 —— 两处滚动观感必须一致
    // （2026-10-30 用户要求「对话消耗的数字变动动画跟余额的自动刷新一样」）。
    const ROLL_EMPTY = "\u0000";
    function buildRollCells(fromText, toText) {
      // ⚠️ 正则必须能吃掉**前导非数字**（¥ / $ 这类货币符号）。
      // 原来写的是 /^([0-9]*)(\.?)([0-9]*)…/，数字段在开头 —— 喂进来的 real 值是
      // totalText（"¥1.9400"），首字符是 ¥，于是 int/dot/frac 全空、**整个串被当成 tail**。
      // tail 现在整段一格且 changed 恒 false ⇒ 余额胶囊会一格都不滚、数字硬切。
      // 拆成 pre（符号）/ int / dot / frac / tail 五段，符号和尾巴各自是静态整格。
      const split = (text) => {
        const m = /^([^0-9]*)([0-9]*)(\.?)([0-9]*)([\s\S]*)$/.exec(text);
        return m
          ? { pre: m[1], int: m[2], dot: m[3], frac: m[4], tail: m[5] }
          : { pre: "", int: "", dot: "", frac: "", tail: text };
      };
      const a = split(fromText);
      const b = split(toText);
      // ⚠️ 位数变化**照样滚**（2026-11-02 用户：「调整显示位数的时候数字滚动动画会丢失」）。
      // 历史：这里原本有一道 `sameShape` 闸门 —— 位数一变就整串静态换值、一格都不滚。
      // 那是为了绕开「--gone 的 max-width 在滚动**期间**收窄 → 邻格被横向挤着走 → 两串数字叠住」
      // （2026-10-31「20.6? CNY」）。代价就是用户现在报的这条：跨精度（9.99 → 10.01、
      // 0.9999 → 1.0013）时数字硬切。
      // 现在把宽度变化**推迟到滚完之后**（见 CSS 的 --gone / --roll-done 两段），
      // 滚动期间每格宽度恒定，所以既不互挤、也不丢动画。位数不同的格子靠下面的
      // padLeft/padRight 对齐（整数右对齐、小数左对齐），多出来的那一格 from 或 to 是空位。
      const padLeft = (s, n) => s.padStart(n, ROLL_EMPTY);
      const padRight = (s, n) => s.padEnd(n, ROLL_EMPTY);
      const intLen = Math.max(a.int.length, b.int.length);
      const fracLen = Math.max(a.frac.length, b.frac.length);
      // 小数点这一格**按新值的形态**决定去留：新值不带小数就是空位（滚走 + --gone 收宽）。
      // 原来是 `a.dot || b.dot` 两边都取「有小数点的那一侧」，于是 99.99 → 100 之后
      // 新值侧仍留着一个小数点，小数位已经收成 0 宽，屏幕上却是 `¥100.`，
      // 要等下一次刷新（数字再变一次）才消失 —— 2026-11-03 定案修掉。
      const dotCells = [];
      if (a.dot !== "" || b.dot !== "") {
        dotCells.push([
          a.dot !== "" ? a.dot : b.dot,
          b.dot !== "" ? b.dot : ROLL_EMPTY,
        ]);
      }
      const rows = [
        [padLeft(a.int, intLen), padLeft(b.int, intLen)],
        ...dotCells,
        [padRight(a.frac, fracLen), padRight(b.frac, fracLen)],
      ];
      const cells = [];
      for (const [left, right] of rows) {
        for (let i = 0; i < left.length; i += 1) {
          cells.push({ from: left[i], to: right[i], changed: left[i] !== right[i] });
        }
      }
      // ⚠️ 尾巴（" CNY" / " USD" 这类）**整段一格**，绝不逐字符拆
      // （2026-11-26 用户：「这个滚动是不是有点问题 我刚刚余光看到了」）。
      // 原来它走和数字一样的逐字符循环，" CNY" 就变成「空格 / C / N / Y」四个独立 span：
      // 每格都是独立的 inline-block，字母之间的字距、抗锯齿、亚像素定位都不再是
      // 一整段文本的排法，整串看起来有点毛；而且它永远不变，拆了也毫无用处。
      // 现在它是一格静态 dcell（changed 恒 false → 不滚），宽度随内容自适应。
      // 前缀（¥ / $）整段一格，永远是静态的；币种不会变，拆字符只会让字距发毛
      if (a.pre !== "" || b.pre !== "") {
        cells.unshift({ from: a.pre, to: b.pre, changed: false, whole: true });
      }
      if (a.tail !== "" || b.tail !== "") {
        cells.push({ from: a.tail, to: b.tail, changed: false, whole: true });
      }
      return cells;
    }

    // ─── 动画台账（统一授权中心，2026-10-31 方案 3）────────────────────────────
    // 之前是 6 个 state 各自计时、各自判断「该不该播」（enterUp / revealSeq /
    // waveToken / roll / todayWipeSeq / todayWipeDone），重播有三个独立成因
    // （组件重挂 / display:none 切换 / 状态残留），堵住一个漏掉另外两个，
    // 于是同一个 bug 反复出现七八轮。
    // 现在收敛成两条规则：
    //   ① 「只许播一次」的动画 → animOnce(name)，台账在**模块级**：
    //      页面刷新 / 插件重载 → 模块重新求值 → 台账清空 → 播一次（这是想要的）；
    //      折叠展开 / 组件重挂 → 模块不重新求值 → 台账还在 → 不播。
    //   ② 其余「事件驱动」的动画（滚动 / 擦除 / 白光）→ 组件 state，
    //      重挂自然归零；再叠一层「重新可见时统一清零」兜住 display 切换。
    const ANIM_LEDGER_KEY = "__balanceAnimLedger";
    function animLedger() {
      const g = globalThis;
      if (!(g[ANIM_LEDGER_KEY] instanceof Map)) g[ANIM_LEDGER_KEY] = new Map();
      return g[ANIM_LEDGER_KEY];
    }
    /** 这个名字的动画是否还能播一次。返回 true 表示「本次由你播」，并立刻记账。 */
    function animOnce(name) {
      const ledger = animLedger();
      if (ledger.get(name) === true) return false;
      ledger.set(name, true);
      return true;
    }
    /** 读账本里记的「上次的值」（用于判断某个数值是否真的变了，跨重挂有效）。 */
    function animRead(name) {
      return animLedger().get(name);
    }
    function animWrite(name, value) {
      animLedger().set(name, value);
    }

    // ── 「离开过对话」单槽标记 ──────────────────────────────────────────────
    // 从侧边栏切到插件页 / 其它视图、再点回**同一个**对话时，会话 id 根本没变，
    // 只比 id 就会判成「不是进场」→ 一个动画都没有、数字直接跳
    // （用户 2026-10-31：「从红圈位置点进对话的时候 对话消耗没有任何动画」）。
    // 判据不能用时间差（点得快就漏），改用「卸载之后我们的消耗行还在不在 DOM 里」：
    //   · 真的离开了对话 → 250ms 后整块对话视图已换掉，行不在 → 打标记；
    //   · 同一对话内的 composer 重挂 → 新实例早把行挂回去了 → 不打标记，动画不重播。
    const COST_REENTRY_PROBE_MS = 250;
    function markCostReentry() {
      animWrite("cost-reentry", true);
    }
    function takeCostReentry() {
      const marked = animRead("cost-reentry") === true;
      if (marked) animWrite("cost-reentry", "");
      return marked;
    }

    // ── 「服务端这次说拿不到」时，旧分桶最多还能顶多久 ────────────────────────
    // 服务端 `usage: null` **不是**"正在解码"（当前 HEAD 已无 skipDisk 短路，null 只来自
    // 读盘抛错 / totalTokens === 0 / 事件缺 turn·step / 会话被压缩清空，见审计清单）。
    // 其中「会话被压缩或清空」「持久化文件坏掉」是**永久**的：若无限期保留旧分桶，
    // 消耗行会安静地一直显示清空前的金额（实测 ¥10.04 vs 真实 ¥0.00），迷雾和本地投影
    // 兜底都不会触发。所以只给一个短窗口做防抖（同一会话连续两趟 null / 一次读失败），
    // 超过就认新结果、退回本地投影。
    const SPLIT_KEEP_MS = 60_000;

    /** 从一次 ?session= 响应里取模型名，缺省继承上一次的值。
     *
     *  ⚠️ **两处写 `splitMap` 的地方都必须用它**（2026-11-28）：主路径（响应到达）和
     *  团队补拉（每 15 秒一次）。补拉那条原来手写对象、漏了 `model`，把主路径刚存进去的
     *  模型名一覆盖就没了 —— 会话跑着的时候主路径一直在写、看不出问题，**一停下来就只剩
     *  补拉在写**，面板 `splitFor.model` 变 undefined → 退回会话空闲时常为空的全局
     *  `currentModel` → 显示「未知（按 flash 价估算）」。用户的描述正是
     *  「没有运行的时候读取不到吗」。
     *  空串一律按"没带"处理：模型名在一个会话里基本不变，旧值永远比空值可靠。 */
    function modelOf(resp, prev) {
      if (resp != null && typeof resp.model === "string" && resp.model !== "") return resp.model;
      if (prev != null && typeof prev.model === "string" && prev.model !== "") return prev.model;
      return "";
    }

    /** 渲染一组滚动格。prefix 只用于 React key（两处调用各用一个前缀，互不干扰）。
     *
     *  **错位起步**（2026-10-31：「所有的数字滚动太生硬了」）：所有位同时起步时，
     *  整串像一块板在平移。这里按「从右数第几位」给每个滚动格加 animation-delay ——
     *  个位最先动，进位逐位往左传递，读起来是机械计数器逐位落位。
     *  没有变化的格子本来就不滚（渲染成静态 dcell），不占错位名额。
     *  每位自身仍是 linear 420ms、位移分毫不差，所以不会退回「快到位置时发虚」。 */
    const ROLL_STAGGER_MS = 38;
    const ROLL_STAGGER_MAX = 4;
    // 纠正滚动（会话消耗行专用）：订正比出场更需要"马上到位"，错位收一半。
    const COST_ROLL_STAGGER_MS = 24;
    const COST_ROLL_STAGGER_MAX = 3;
    /** 加载迷雾的最短可见时长（毫秒）。
     *
     *  2026-11-02 用户：「我要的是之前一样的动画」。之前那版雾能看清，是因为 ?session=
     *  本身要 254~310ms（还搭着余额的网络往返）；现在消耗行走 `lite=1`、服务端 40ms 就回来，
     *  雾会**一闪而过**，看起来跟没有一样。给它一个下限，把当时的手感原样还原。
     *  ⚠️ 只按「会话切换」起算，流式刷新绝不重播（那样很割裂，2026-10-31 定过）。
     *  300ms 是下限不是固定等待：请求更慢时雾跟着更久，跟以前一样。 */
    const COST_FOG_FLOOR_MS = 420;
    /** 「加载超过 1 秒就给个说法」（2026-11-24 用户：「当对话估算加载超过1秒 就在下方显示
     *  提示对话历史过长需要时间 给用户」）。大会话冷启动要解压几十 MB 的 zstd，
     *  光看那团雾分不出「还在算」和「卡住了」。1 秒以下不打扰 —— 正常会话都在这个区间。 */
    const COST_SLOW_HINT_MS = 1000;
    /** 气泡一旦亮起，**至少留这么久**才允许收（2026-11-24 用户：「有的对话可能刚好1秒多一点
     *  导致提示就闪了一下 所以添加提示显示保底1秒」）。1.05 秒的加载会让气泡只存在 50ms，
     *  加上 200ms 的淡出还没走完就没了，看着像闪了一下故障。 */
    const COST_SLOW_HINT_MIN_MS = 1000;
    // 滚动播完后给 roll 打 done 标记（2026-10-31 方案 3 补充）。
    // 为什么必须做：`dout`/`din` 上的 animation 是常驻声明，只要它还在，
    // 元素经历 display:none → 有盒子时浏览器会取消并重建动画，从 0 秒重播。
    // 打了 done 之后 renderRollCells 会挂 --roll-done 把声明整个摘掉，
    // 节点仍常驻（结构不切换、不跳），但已经没有任何动画可以重播。
    // 600ms = 单格 420ms + 最长错位 4×38ms ≈ 572ms，留 30ms 余量。
    const ROLL_SETTLE_MS = 600;
    function useRollSettle(roll, setRoll) {
      react.useEffect(() => {
        if (roll === null || roll.done === true) return;
        const at = roll.at;
        const id = setTimeout(() => {
          setRoll((r) => (r !== null && r.at === at && r.done !== true ? { ...r, done: true } : r));
        }, ROLL_SETTLE_MS);
        return () => clearTimeout(id);
      }, [roll, setRoll]);
    }

    function renderRollCells(cells, prefix, settled, quick) {
      // 先按从右往左给「会滚的格子」编号：最右边的滚动格延迟 0
      const staggerMs = quick === true ? COST_ROLL_STAGGER_MS : ROLL_STAGGER_MS;
      const staggerMax = quick === true ? COST_ROLL_STAGGER_MAX : ROLL_STAGGER_MAX;
      // ⚠️ 只给**会滚的格子**编号，静态格（¥ 前缀、CNY 尾巴）不占号。
      // 用 cells.length 的话，加了符号格之后每个滚动格的 fromRight 整体偏大一档，
      // 延迟被白白推后，看起来就是「旁边的格子先滚、它还在原地」。
      const rollIdx = new Array(cells.length).fill(-1);
      {
        let n = 0;
        for (let k = cells.length - 1; k >= 0; k -= 1) {
          if (cells[k].changed) rollIdx[k] = n++;
        }
      }
      return jsx.jsx("span", {
        className: "balance-footer__roll" + (quick === true ? " balance-footer__roll--quick" : ""),
        children: cells.map((cell, i) => {
          if (!cell.changed) {
            return jsx.jsx("span", { className: "balance-footer__dcell", children: cell.to === ROLL_EMPTY ? "\u00a0" : cell.to }, prefix + i);
          }
          const fromRight = rollIdx[i];
          const step = Math.min(fromRight, staggerMax);
          const delay = step * staggerMs;
          const style = delay > 0 ? { animationDelay: delay + "ms" } : undefined;
          return jsx.jsxs("span", {
            // 新值是空位（位数减少）时加 --gone：滚完自己收成 0 宽，否则尾巴多一格，
            // 胶囊会被撑宽再缩回（2026-10-30 实测 73.66 ↔ 83.53）。
            // settled 为真时再加 --roll-done：把 animation 声明整个摘掉。
            // 这一步不是视觉优化，是「展开侧边栏不许重播」的根治点 ——
            // display:none 的元素重新显示会取消并重建 CSS 动画，只有让声明不存在才挡得住。
            className: "balance-footer__dcell balance-footer__dcell--roll"
              + (cell.to === ROLL_EMPTY ? " balance-footer__dcell--gone" : "")
              + (settled === true ? " balance-footer__dcell--roll-done" : ""),
            // ⚠️ dout 必须显式 hidden 自己那份。--roll-done 那条 CSS 已经写了
            // display:none，这里再兜一层：一旦哪天真丢了那条规则，旧值不会
            // 和新值叠在同一个位置（用户看到的就是「滚动时有别的数字」）。
            children: [
              // 影子格用「新字符」撑宽；新值是空位时退回旧字符 —— 滚动开始那一刻的宽度
              // 正好等于滚动前，之后由 --gone 的 max-width 动画把它平滑收到 0。
              jsx.jsx("span", { className: "balance-footer__dghost", children: cell.to === ROLL_EMPTY ? cell.from : cell.to }),
              jsx.jsx("span", { className: "balance-footer__dout", style: style, children: cell.from === ROLL_EMPTY ? "\u00a0" : cell.from }),
              jsx.jsx("span", { className: "balance-footer__din", style: style, children: cell.to === ROLL_EMPTY ? "\u00a0" : cell.to }),
            ],
          }, prefix + i);
        }),
      });
    }

    /** 面板里的数字滚轮：与余额胶囊 / 今日金额**同一套**实现（buildRollCells +
     *  renderRollCells：420ms 机械计数器过位、逐位错开起步、linear 不发虚）。
     *  2026-11-28 用户：「这里面的所有数字跳动的时候 加上跟今日消耗一样的数字滚动」。
     *  ⚠️ 必须包成组件，不能在 map 里直接调 hook —— 行数会变，hook 数量跟着变，
     *    React 会报 Rendered more hooks than during the previous render。
     *  ⚠️ key 必须是行自己的稳定 id（会话 id / 组 key）：每轮轮询重挂一次的话基准 from
     *    归零，数字就变成硬切，滚不起来。
     *  ⚠️ 传进来的串里**只能有一段数字**（"¥1.2345" / "964.4k" / "3 次" / " · 8 个时段有消耗"）。
     *    buildRollCells 只切开头那一段数字，后面全算静态 tail —— 一句话里塞两个数字时
     *    第二个不会滚（"7 个会话 · 合计 ¥32.80" 必须拆成两个节点各自渲染）。 */
    /** 「全零形状」：每段数字换成 0，点位 / 单位 / 分隔原样保留。
     *  新行入场时从它滚到真实值 —— "¥32.5131" → "¥00.0000"、"964.4k" → "000.0k"。 */
    function zeroLike(text) {
      return String(text == null ? "" : text).replace(/[0-9]/g, "0");
    }
    function PopRoll({ text, enter }) {
      const value = String(text == null ? "" : text);
      // enter：这一行是**新加入**的（不是面板首次打开那批），从全零形状滚上来。
      // ⚠️ 初值只在挂载时取一次，所以调用方不必精确判断"哪一行是新的"：老行 key 不变、
      //   不会重挂，enter 后来变 true 也唤不醒它。
      const [roll, setRoll] = react.useState(
        enter === true ? { from: zeroLike(value), at: Date.now(), done: false } : null,
      );
      const prevRef = react.useRef(value);
      usePrePaintEffect(() => {
        const prev = prevRef.current;
        prevRef.current = value;
        if (prev === value) return;
        setRoll({ from: prev, at: Date.now(), done: false });
      }, [value]);
      useRollSettle(roll, setRoll);
      // 首帧没有基准：这时候拿当前值滚一遍等于"一开面板所有数字都在动"，所以画成静态。
      const cells = roll === null ? buildRollCells(value, value) : buildRollCells(roll.from, value);
      return renderRollCells(cells, "p", roll !== null && roll.done === true);
    }

    // ─── 「剩 3h57m」这类混排文本的逐段滚动 ──────────────────────────────────
    // buildRollCells 只认「整个串是一个数字」（按数字开头切 int/dot/frac/tail），
    // 直接把 "3h57m" 喂进去只会滚开头的 3，h57m 全被当成静态 tail。
    // 这里先按「数字段 / 非数字段」切开，数字段各自滚、字母段保持不动。
    function splitRollTokens(text) {
      return String(text).match(/\d+|\D+/g) || [];
    }

    /** 渲染剩余时间的滚动。
     *  段数变了（1h01m → 1h，分钟归零）**不再整体硬换**：消失的那一段（"01" 和 "m"）
     *  在滚动期间淡出，滚完再把它的宽度收掉（2026-11-02 用户：
     *  「从 1h01m 变到 1h 时 这个 01m 消失也要有动画」）。
     *  段结构是「数字 + 单位」交替且只在尾部增减（见 formatRemain），所以按段序号对齐、
     *  按并集渲染就够，不需要更复杂的对齐算法。 */
    function renderRemainRoll(fromText, toText, prefix, settled) {
      const a = splitRollTokens(fromText);
      const b = splitRollTokens(toText);
      const total = Math.max(a.length, b.length);
      const segs = [];
      for (let i = 0; i < total; i += 1) {
        const from = a[i] ?? "";
        const to = b[i] ?? "";
        const key = prefix + "s" + i;
        if (to === "") {
          // 整段消失：滚动期间淡出（宽度先别动），滚完由 --gone-done 收宽度。
          // 不逐位滚 —— 这一段和邻段同时在动时，横向挤压会让两串字叠住（2026-10-31 的老坑）。
          segs.push(jsx.jsx("span", {
            className: "balance-footer__remain-seg balance-footer__remain-seg--gone"
              + (settled === true ? " balance-footer__remain-seg--gone-done" : ""),
            children: from,
          }, key));
          continue;
        }
        if (/^\d+$/.test(to) || /^\d+$/.test(from)) {
          segs.push(jsx.jsx("span", {
            className: "balance-footer__roll",
            children: renderRollCells(buildRollCells(from, to), key, settled),
          }, key));
          continue;
        }
        segs.push(jsx.jsx("span", { className: "balance-footer__remain-unit", children: to }, key));
      }
      return jsx.jsx("span", { className: "balance-footer__remain", children: segs }, prefix + "wrap");
    }

    /** 值变化时返回递增的 tick：用它当 key 就能让元素重挂、重播一次入场动画，
     *  不用手工管 class 的摘除时机。首帧不触发（只跟着变化走）。 */
    function useChangeTick(value) {
      const prevRef = react.useRef(value);
      const [tick, setTick] = react.useState(0);
      usePrePaintEffect(() => {
        if (prevRef.current === value) return;
        prevRef.current = value;
        setTick((n) => n + 1);
      }, [value]);
      return tick;
    }

    // ─── 高峰/空闲时段（纯客户端判断，无需服务端） ────────────────────────
    // V4 峰谷定价（2026-08-17 生效）：高峰价 = 空闲价 × 2。
    // 官方高峰窗口（北京时间）为 工作日 09:00-12:00、14:00-18:00；
    // 周末与法定节假日全天空闲。**调休上班的周末也算空闲** —— 官方原文「其余时段，
    // 包括周末及中国法定节假日全天均为空闲」，没给调休开例外（2026-12-02 复核，
    // 与 index.js 的 isPeakAt 同口径；CN_CALENDAR 里的 workday 只留作数据，不参与计费）。
    const PEAK_WINDOWS = [
      { start: 9, end: 12 },
      { start: 14, end: 18 },
    ];
    const PEAK_WEEKDAYS = [1, 2, 3, 4, 5]; // 1=周一 … 5=周五，0/6=周末

    // 生效中的高峰窗口。默认 = 官方当前口径，但设置里的「高峰时段」一改就换成用户的。
    // **判定（currentPeriod）和刻度（periodBounds）都必须读 activePeakWindows**，
    // 直接读 PEAK_WINDOWS 会让改了设置的人看到标签和刻度条对不上。
    let activePeakWindows = PEAK_WINDOWS;

    /** "9-12, 14-18" → [{start,end}]。与服务端 parsePeakWindowsText 同规则：
     *  逐段校验，任何一段不合法整串作废（返回 null），宁可回退默认窗口也不错算。 */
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

    /** 应用设置里的窗口文本；解析失败保持当前窗口不动（不因为半截输入把标签打乱）。 */
    function applyPeakWindowsText(text) {
      const parsed = parsePeakWindowsText(text);
      if (parsed !== null) activePeakWindows = parsed;
      return activePeakWindows;
    }
    // 中国大陆法定节假日与调休（北京时区）。**必须与 lib/index.js 的 CN_CALENDAR 完全一致**
    // （服务端负责算钱、客户端只负责显示时段标签）。2026 来自国办发明电〔2025〕7号，
    // 2027 来自国务院 2026-11 的次年安排。每年 11 月前后要补录下一年。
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
"2027-10-05": "holiday", "2027-10-06": "holiday", "2027-10-07": "holiday", "2027-10-09": "workday",
    };

    // 节假日自动补录：与 lib/index.js 同源、同逻辑（客户端只用来显示时段标签）。
    // 拉取失败静默 —— 拿不到就继续用上面的内置表。
    // 与服务端同一份多源列表：某个 CDN 不通就换下一个。
const CN_CALENDAR_SOURCES = [
  "https://fastly.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
  "https://gcore.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
  "https://raw.githubusercontent.com/NateScarlet/holiday-cn/master",
  "https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master",
];
    // 「已成功同步」与「正在同步」必须分成两个集合。
    // 原来只用一个 Set 做占位，三个源全挂时占位留在集合里 —— 那一年就**永远不再重试**，
    // 网络恢复后也看不到调休数据（2026-10-31 全量审查）。
    const cnCalendarYears = new Set();   // 已成功拿到数据
    const cnCalendarInFlight = new Set(); // 正在请求（防并发重复）
    async function ensureCnCalendar(year) {
      if (cnCalendarYears.has(year) || cnCalendarInFlight.has(year)) return;
      cnCalendarInFlight.add(year);
      try {
        for (const base of CN_CALENDAR_SOURCES) {
          try {
            const res = await fetch(base + "/" + year + ".json", { signal: AbortSignal.timeout(6000) });
            if (!res.ok) continue;
            const data = await res.json();
            if (!Array.isArray(data?.days)) continue;
            for (const item of data.days) {
              if (item && typeof item.date === "string" && typeof item.isOffDay === "boolean") {
                CN_CALENDAR[item.date] = item.isOffDay ? "holiday" : "workday";
              }
            }
            cnCalendarYears.add(year);
            return;
          } catch {
            // 这个源连不上：换下一个；全挂就保留内置表
          }
        }
      } finally {
        // 成功也删、失败也删：成功由 cnCalendarYears 记住，失败则允许下次重试。
        cnCalendarInFlight.delete(year);
      }
    }
    {
      const y = new Date(Date.now() + 8 * 60 * 60 * 1000).getUTCFullYear();
      void ensureCnCalendar(y - 1);
      void ensureCnCalendar(y);
      void ensureCnCalendar(y + 1);
    }
    /** 点击目标是否落在统计层 / 平台层内部。
     *  这两层虽然 portal 到 body，但 React 里仍是余额行的子节点，事件会沿组件树冒泡回来；
     *  它们自带关闭逻辑，不能被当成「点了余额行」再 arm 一次打开定时器（2026-10-30 回归：
     *  点关闭按钮 → 捕获阶段先 arm 230ms 打开定时器 → 按钮随即关闭 → 230ms 后又被打开，面板关不掉）。 */
    function isOverlayTarget(target) {
      try {
        return Boolean(target && typeof target.closest === "function" && target.closest(".balance-stats-layer, .balance-platform-layer, .balance-pop"));
      } catch {
        return false;
      }
    }

    // 设置项旁那颗 NEW 的展示时长：24 小时（2026-10-31 由 3 天改短）。
    // 入口那颗 NEW 不看这个时长，它的熄灭条件是「用户点进去过」，见 unseenNewTags。
    const NEW_TAG_TTL_MS = 24 * 60 * 60 * 1000;

    /** 单项 NEW 判定。每项自带起点，互不影响：
     *  - record 里已记下这一版（v === intro）→ 就用 t 计时，不再判 fresh
     *    （否则刚记完就会因 "intro 不大于自己"而立刻消失）
     *  - 没记录或引入版本变了 → 比较「引入版本 vs 用户见过的版本」
     *  旧功能因 fresh=false 直接不显示，所以不可能被新版本重新计时。
     *
     *  返回三个字段，语义各不相同，别混用：
     *  - fresh：这一项「对用户算新功能」。决定要不要写记录，与显示无关。
     *  - show ：设置项旁那颗 NEW 现在要不要亮。按 24 小时窗口算。
     *  - entered：用户有没有点进过插件设置页。侧栏入口那颗 NEW 只看它 ——
     *    点进去过就不再提示，直到下个新功能出现（2026-10-31 用户要求）。 */
    function newTagStateAt(introVersion, record, fallbackFrom, fallbackSince, nowMs, currentVersion) {
      const intro = String(introVersion || "");
      if (intro === "") return { fresh: false, show: false, since: 0, entered: true };
      const curVer = String(currentVersion || "");
      const rec = record && typeof record === "object" && !Array.isArray(record) ? record : null;
      const recV = rec && typeof rec.v === "string" ? rec.v : "";
      const recT = rec ? Number(rec.t) : NaN;
      const now = Number(nowMs);
      const within = (since) => {
        const s = Number(since);
        if (!Number.isFinite(s) || s <= 0) return true;
        return now - s < NEW_TAG_TTL_MS;
      };
      const pick = (since) => {
        const s = Number(since);
        return Number.isFinite(s) && s > 0 ? s : 0;
      };
      // 本版新增的功能：即使 newTagFrom 已经被写成同一个版本号（开发期反复改版本号、
      // 或同版本重装），只要还在 24 小时窗口内就照亮 —— 用户 2026-10-31 报
      // 「NEW 标签不是要显示满 24 小时吗，怎么提前消失了」，根因就是
      // compareVersion("2.1.0", "2.1.0") === 0 让这类项被判成「老功能」。
      // 只对 intro 等于当前版本的项放宽，历史版本的功能依旧不亮。
      const isCurrentIntro = (since) => curVer !== "" && compareVersion(intro, curVer) === 0 && within(since);
      // 已经按这一版记录过：仍要**再判一次"对这名用户算不算新功能"**。
      // 早先这里无条件 fresh:true，只靠 24 小时窗口控制显不显示 —— 结果是
      // 从 2.0.8 升上来的用户，2.0.0 的老功能（余额行样式 / 侧边栏显示本插件 /
      // 右键刷新浪潮）只要 t 落在窗口里就一块标 NEW，等于"每个人高亮的东西都一样"。
      // 现在严格用 引入版本 对比 用户升级前的版本（newTagFrom），每人各不相同：
      // 跨多版升上来的会看到中间所有新功能，只升一版的老功能一条都不亮。
      if (recV !== "" && recV === intro) {
        const baseline = String(fallbackFrom || "");
        // ⚠️ `t` 是「这一项被记下来时的升级时刻」，不许伪造；但它可能来自**上一次**升级 ——
        // 本版新加的功能在用户还没升级时就被 markNewTagsEntered 贴上了旧 t
        // （锚点用的是当时的 newTagSince），于是窗口一天都没走就先判了过期。
        // 2026-11-26 用户报「我这边怎么没有 newtag 标签」就是这个：aggCacheMax 的
        // t = 11/24，而本次升级是 11/26，差 45.5 小时 → within() 恒 false。
        // 窗口起点取两者较晚的那个：既不动 t，也不会让老功能重新计时
        // （reallyFresh 仍然卡着 compareVersion(intro, baseline) > 0）。
        const recSince = Number.isFinite(recT) && recT > 0 ? recT : 0;
        const upSince = Number(fallbackSince) > 0 ? Number(fallbackSince) : 0;
        const since = Math.max(recSince, upSince);
        const reallyFresh = baseline === "" || compareVersion(intro, baseline) > 0 || isCurrentIntro(since);
        const entered = rec !== null && rec.d === true;
        return {
          fresh: reallyFresh,
          show: reallyFresh && within(since),
          since: pick(since),
          entered: entered || !reallyFresh,
        };
      }
      // 没记录（或引入版本变了）：才判这项对用户算不算新
      const baseline = recV !== "" ? recV : String(fallbackFrom || "");
      const since = Number(fallbackSince);
      const fresh = baseline === "" || compareVersion(intro, baseline) > 0 || isCurrentIntro(since);
      if (!fresh) return { fresh: false, show: false, since: 0, entered: true };
      return { fresh: true, show: within(since), since: pick(since), entered: false };
    }

    /** 按数字段比较版本号：1.3.10 > 1.3.9（字符串直接比会错）。
     *  任一段非数字按 0 处理；相等返回 0。 */
    function compareVersion(a, b) {
      const pa = String(a === undefined || a === null ? "" : a).split(".");
      const pb = String(b === undefined || b === null ? "" : b).split(".");
      const len = Math.max(pa.length, pb.length);
      for (let i = 0; i < len; i += 1) {
        const x = Number.parseInt(pa[i], 10) || 0;
        const y = Number.parseInt(pb[i], 10) || 0;
        if (x !== y) return x > y ? 1 : -1;
      }
      return 0;
    }

    // NEW_TAGS：标准——「最近版本加了什么」。放在模块级，因为有两处要用：
    //   ① 设置卡片逐项高亮（「消耗行加载动效」旁边那颗 NEW）；
    //   ② 侧栏「余额与用量」入口图标右上角那颗 NEW 标签（有新功能就亮）。
    // 每项带上「引入版本」：只有比用户上一次跑的版本更新的项才标 NEW，
    // 跨几个版本一次升上来的用户会看到所有中间新功能，已经跑过的不会被重复提示。
    // 维护方式：发版时把本版新增的设置项 key 加进来，引入版本写当次的 pending 值。
    const NEW_TAGS = new Map([
      ["language", "2.4.5"], // 2.4.5：全插件英文（设置项 language）
      ["footerStyle", "2.0.0"], // 余额行样式（新版 timeline / 旧版 classic）
      ["showSidebarEntry", "2.0.0"], // 左侧导航栏入口
      ["refreshWave", "2.0.0"], // 右键刷新涟漪
      ["usageLoadingStyle", "2.0.9"], // 消耗行加载动效：样式1（光团开窗）/ 样式2（计算中），含行内实时预览
      ["todaySessionLimit", "2.1.0"], // 今日消耗扫描上限：多开对话 / 多跑子代理时把今日汇总算全
      ["showUsagePill", "2.1.6"], // 2.1.6：消耗行搬成对话界面右下角小浮窗（两行：本会话估算 / 金额）
      ["diag", "2.2.6"], // 2.2.6：设置页「数据诊断」—— 一键出结论 + 复制 + 查出问题给「修复」
      ["aggCacheMax", "2.3.7"], // 2.3.7：聚合缓存条数上限（原来写死 320，会话多的人装不下）
      ["syncedPricingAt", "2.3.7"], // 2.3.7：一键同步官方价与时段（官网改价不用等插件发版）
      ["syncModePricing", "2.3.7"], // 2.3.7：价格同步走模型还是免费
      ["syncModeCalendar", "2.3.7"], // 2.3.7：节假日同步走模型还是免费
    ]);

    /** NEW_TAGS 的 key → 设置项中文名。横幅要写「本版新增：消耗行加载动效」，
     *  key 是内部标识，不能直接给用户看。加新功能时**这里也要补一行**。 */
    const NEW_TAG_LABELS = {
      language: "界面语言",
      footerStyle: "余额行样式",
      showSidebarEntry: "侧边栏显示本插件",
      refreshWave: "右键刷新浪潮",
      usageLoadingStyle: "消耗行加载动效",
      todaySessionLimit: "今日消耗扫描上限",
      showUsagePill: "对话右下角消耗浮窗",
      diag: "数据诊断",
      aggCacheMax: "聚合缓存条数上限",
      syncModePricing: "价格同步方式",
      syncModeCalendar: "节假日同步方式",
      syncedPricingAt: "同步官方价格与时段",
    };

    /** 模板串里取一张表的三个 NEW 相关字段，缺省一律安全兜底。 */
    function newTagFields(settings) {
      const s = settings && typeof settings === "object" ? settings : {};
      return {
        seen: s.newTagSeen && typeof s.newTagSeen === "object" ? s.newTagSeen : {},
        from: String(s.newTagFrom || ""),
        since: Number(s.newTagSince),
        // 当前插件版本：用来判定「这项是不是本版新增」，见 newTagStateAt 的 isCurrentIntro。
        version: String(s.version || ""),
      };
    }

    /** 设置项旁那颗 NEW 要亮的项（24 小时窗口内）。 */
    function freshNewTags(settings) {
      const { seen, from, since, version } = newTagFields(settings);
      const now = Date.now();
      const out = [];
      for (const [key, intro] of NEW_TAGS) {
        const st = newTagStateAt(intro, seen[key], from, since, now, version);
        if (st.fresh && st.show) out.push({ key, intro });
      }
      return out;
    }

    /** 侧栏入口那颗 NEW 要亮的项：算新功能、还在 24 小时窗口内、而且用户没点进去过。
     *  ⚠️ 必须带上 st.show（24 小时窗口）。只判 !entered 会让**老功能永远亮**：
     *  newTagStateAt 对「已记录」的项是无条件 fresh:true 的（那是给写盘用的），
     *  而 footerStyle 这类 2.0.0 的老项永远不会被写上 e 标记，于是入口 NEW 挂一辈子。
     *  2026-10-31 用户报「怎么消不掉」就是这个 —— 一版之前只判了 fresh，漏了窗口。
     *  熄灭条件仍是「点进去过」，下个新功能自有自己的 24 小时窗口。 */
    function unseenNewTags(settings) {
      const { seen, from, since, version } = newTagFields(settings);
      const now = Date.now();
      const out = [];
      for (const [key, intro] of NEW_TAGS) {
        const st = newTagStateAt(intro, seen[key], from, since, now, version);
        if (st.fresh && st.show && !st.entered) out.push({ key, intro });
      }
      return out;
    }

    /** 只留下 NEW_TAGS 里还存在的 key。
     *  NEW_TAGS 会随版本增删，删掉的功能在 newTagSeen 里留的记录永远没人读，
     *  攒久了就是设置文件里一坨死数据。写盘前一律先过这一步（2026-10-31 用户问「缓存会不会越来越大」）。 */
    function pruneNewTagSeen(seen) {
      const src = seen && typeof seen === "object" ? seen : {};
      const out = {};
      for (const [key] of NEW_TAGS) {
        const rec = src[key];
        if (rec && typeof rec === "object" && !Array.isArray(rec)) out[key] = rec;
      }
      return out;
    }

    /** 用户点进了插件设置页（点侧栏入口、或者从别处打开这张卡片）：
     *  把还没看过的新功能全部标成 e:true，侧栏那颗 NEW 就此熄灭，直到下个新功能出现。
     *  设置项旁那颗 NEW 不受影响，它按自己的 24 小时窗口走。
     *  没有可标的项时返回 null（不写盘、不刷事件）。 */
    function markNewTagsEntered(settings) {
      const unseen = unseenNewTags(settings);
      const { seen, since } = newTagFields(settings);
      // 即使这次没有可标的项，也顺手做一次清理，把已删功能的残记录带走
      const next = pruneNewTagSeen(seen);
      const pruned = Object.keys(next).length !== Object.keys(seen).length;
      if (unseen.length === 0) return pruned ? next : null;
      const anchor = Number.isFinite(since) && since > 0 ? since : Date.now();
      for (const { key, intro } of unseen) next[key] = { v: intro, t: anchor, d: true };
      return next;
    }

    function currentPeriod(atMs) {
      const d = new Date((atMs === undefined ? Date.now() : atMs) + 8 * 60 * 60 * 1000); // 北京时间
      const kind = CN_CALENDAR[
        d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0")
      ];
      if (kind === "holiday") return "offpeak"; // 法定节假日：全天按空闲
      const hour = d.getUTCHours();
      const weekday = d.getUTCDay(); // 0=周日 … 6=周六
      // 与服务端 isPeakAt 同口径：官方定价页把「周末及法定节假日全天」都算空闲，
      // 没有调休例外，所以 workday（调休上班的周末）也按周末处理。
      return PEAK_WEEKDAYS.includes(weekday) && activePeakWindows.some((w) => hour >= w.start && hour < w.end) ? "peak" : "offpeak";
    }
    const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;
    /** 当前时段的区间与剩余时间（供刻度条上方那行 meta 用）。
     *  高峰 = 所在高峰窗口；空闲 = 上一个高峰结束 → 下一个高峰开始
     *  （可能是一整夜、整个周末或整个法定节假日）。
     *  @returns {{ kind: "peak"|"offpeak", start: number, end: number, remainMs: number } | null} */
    function periodSpan(atMs) {
      const now = atMs === undefined ? Date.now() : atMs;
      const kind = currentPeriod(now);
      const HOUR = 3600000;
      const bj = new Date(now + BEIJING_OFFSET_MS);
      const dayStart = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate()) - BEIJING_OFFSET_MS;
      let start = null;
      let end = null;
      if (kind === "peak") {
        const h = (now - dayStart) / HOUR;
        for (const w of activePeakWindows) {
          if (h >= w.start && h < w.end) {
            start = dayStart + w.start * HOUR;
            end = dayStart + w.end * HOUR;
            break;
          }
        }
      }
      if (start === null || end === null) {
        // 空闲：向后找上一个高峰结束、向前找下一个高峰开始（最多看 60 天，覆盖长假）
        let t = Math.floor(now / HOUR) * HOUR;
        for (let i = 0; i < 24 * 60; i++) {
          const probe = t - HOUR;
          if (currentPeriod(probe) === "peak") { start = t; break; }
          t = probe;
        }
        t = Math.floor(now / HOUR) * HOUR;
        for (let i = 0; i < 24 * 60; i++) {
          const probe = t + HOUR;
          if (currentPeriod(probe) === "peak") { end = probe; break; }
          t = probe;
        }
      }
      if (start === null || end === null || end <= start) return null;
      return { kind, start, end, remainMs: end - now };
    }
    /** 把剩余毫秒压成「45m」「3h12m」「2d7h」这种短文案。 */
    function formatRemain(ms) {
      const totalMin = Math.max(0, Math.round(ms / 60000));
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      if (h <= 0) return m + "m";
      if (h < 24) return m === 0 ? h + "h" : h + "h" + m + "m";
      const d = Math.floor(h / 24);
      const rh = h % 24;
      // ⚠️ rh === 0 时**分钟必须单独带上**（2026-11-15 用户截图「空闲 剩 1d」）。
      // 周日上午 08:02 距周一 09:00 正好 24h57m，原来走 rh===0 分支直接 return "1d"，
      // 57 分钟被整段吞掉；而 23h59m 反倒老老实实显示「23h59m」——
      // 24 小时这条边界上精度突然从分钟级掉到天级，看着就像剩余时间算错了。
      // 现在 rh 补 0 时退回分钟档：「1d57m」。比「24h57m」短、语义仍读得通。
      if (rh === 0) return m === 0 ? d + "d" : d + "d" + m + "m";
      return d + "d" + rh + "h";
    }
    /**
     * 余额位数多时返回降字号用的 class（空串 = 不降）。
     *
     * 胶囊的宽度是固定的 121px（.balance-footer__value 的 min-width），正常 16px 字号
     * 能容纳到「999.99 CNY」（121.4px 天然宽度，实测）。整数位一旦到 4 位，
     * 天然宽度就超过固定宽度（1234.56 CNY = 131.3px），会把胶囊撑出侧栏右缘 ——
     * 所以按整数位数降一档字号，让它重新收回 121px 以内。
     *
     * 按「整数位数」而不是整串字符数判断：`¥` 前缀、货币码长短、有没有小数都会
     * 干扰字符数，但整数位数就是金额量级本身，判断最稳。
     * 负数（理论上不会出现）先剥掉符号再数，免得 "-" 被算成一个数位。
     */
    function amountDensity(raw) {
      const text = String(raw ?? "");
      const intPart = text.split(".")[0].replace(/\D/g, "");
      if (intPart.length >= 7) return " balance-footer__value--dense2";
      if (intPart.length >= 3) return " balance-footer__value--dense";
      return "";
    }
    // 余额的**显示**文本（2026-11-24 用户：「当余额超过 1000 时 就不要显示小数了」）。
    // ≥1000 取整、<1000 保持服务端给的两们小数。只影响显示：计费、阈值判断、
    // 低余额告警一律仍用原始 total_balance，所以 999.99 → 1000 那一刻不会因为四舍五入
    // 反过来影响「是否低于阈值」的判定。
    // 顺便让 `amountDensity` 吃的是取整后的串 —— 位数变少，降档也跟着更准。
    function formatTotalDisplay(raw) {
      const text = String(raw ?? "");
      const n = Number.parseFloat(text);
      if (Number.isFinite(n) && Math.abs(n) >= 1000) return String(Math.round(n));
      return text;
    }
    // ⚠️⚠️ **临时预览值**（2026-11-24 用户「帮我给余额先暂时改成 99999 给我看一下」）。
    // 测完把 return 那句改回 `return null;`。返回值是 null 时一切走真实余额，零影响。
    // 提成模块级函数是因为「滚动 effect」也要看到它：预览值从 3 位跳到 5 位时，
    // 逐位滚动会把旧值和新值叠在同一格上（buildRollCells 已按位数补齐，但动画没跑完时两串都在），
    // 屏幕上就是 `99999.00CNY` 和 `12.98CNY` 糊成一坨 —— 预览只为了量宽度，不要动画。
    function balancePreviewValue() {
      try {
        const q = new URLSearchParams(window.location.search).get("mock");
        if (q !== null && /^\d+(?:\.\d+)?$/.test(q)) return Number(q).toFixed(2);
      } catch {
        /* 拿不到 location 就落到下面的默认值 */
      }
      return null;
    }
    // ─── 时段刻度条：色带固定 = 一整天，指针随时刻从左走到右 ────────────────
    // 轨道铺满当天 00:00 → 次日 00:00 的时段色带（不滚动），指针位置 = 现在时刻在当天的比例。
    // 指针每秒前进一次（pointerNow 独立节拍），CSS transition:left 1s linear 补成连续滑动；
    // 稳态每分钟对齐一次直接落位；**跨零点**那一拍挂 --midnight，从右端扫回左端（见那条 CSS）。
    const DAY_MS = 24 * 3600000;
    /** 当天 00:00（北京时间）的毫秒时间戳。色带、指针、跨零点判定共用同一个基准。 */
    function dayStartOf(now) {
      return Math.floor((now + BEIJING_OFFSET_MS) / DAY_MS) * DAY_MS - BEIJING_OFFSET_MS;
    }
    /** 此刻在一整天里的百分比位置（0 → 100）。指针每秒调它一次。 */
    function pointerPercent(now) {
      return ((now - dayStartOf(now)) / DAY_MS) * 100;
    }
    /** 跨零点判定：返回这一拍所属的那一天 + 要不要「从右端扫回左端」。
     *
     *  只有**往前**跨天才扫（2026-11-02 用户要求）。时钟被调回去（NTP 校时 / 手动改系统时间 /
     *  换时区导致 dayStart 变小）就照旧直接落位 —— 那种情况下右→左的扫动没有意义，
     *  反而会让人以为时间真的走完了一天。
     *  一次跨多天（机器睡眠 / 笔记本合盖过夜）也只扫一次，不连播。 */
    function pointerSweepPlan(prevDayStart, now) {
      const dayStart = dayStartOf(now);
      return { dayStart, sweep: dayStart > prevDayStart };
    }
    /** 生成刻度条：当天色带渐变 + 时段文字 + 指针位置。
     *  @returns {{ gradient: string, pointerPct: number }} */
    // 纯函数结果缓存：buildTimeline(now) 完全由 now 决定（内部 currentPeriod 都显式传了 t），
    // 每个渲染周期有**两个**组件各调一次同一个 now，再叠上无关状态的重复渲染 ——
    // 24 次小时采样 + 拼字符串每次都白跑（2026-10-31 全量审查）。
    // 用模块级单槽缓存而不是 useMemo：新增 hook 会往渲染体里加入员，
    // 一旦落点越过早退分支就是 "Rendered more hooks…"，代价远大于这点收益。
    let timelineMemoAt = Number.NaN;
    let timelineMemoValue = null;
    function buildTimeline(now) {
      if (timelineMemoValue !== null && timelineMemoAt === now) return timelineMemoValue;
      const HOUR = 3600000;
      // 当天 00:00（北京时间）。BEIJING_OFFSET_MS 东为正，先平移到北京再取整到天。
      const dayStart = dayStartOf(now);
      const dayEnd = dayStart + DAY_MS;
      // 逐小时采样找出切换点（官方时段都在整点切换，1 小时精度足够）
      const stops = [];
      let prevKind = currentPeriod(dayStart);
      for (let t = dayStart + HOUR; t < dayEnd; t += HOUR) {
        const k = currentPeriod(t);
        if (k !== prevKind) {
          stops.push({ at: t, kind: k });
          prevKind = k;
        }
      }
      const peakColor = "var(--dsw-alias-state-error-primary,#e5484d)";
      const offpeakColor = "var(--dsw-alias-state-success-primary,#22c55e)";
      const colorOf = (k) => (k === "peak" ? peakColor : offpeakColor);
      const pct = (ms) => ((ms - dayStart) / DAY_MS) * 100;
      const parts = [];
      let from = dayStart;
      let kind = currentPeriod(dayStart);
      for (const s of stops) {
        parts.push(colorOf(kind) + " " + pct(from).toFixed(2) + "% " + pct(s.at).toFixed(2) + "%");
        from = s.at;
        kind = s.kind;
      }
      parts.push(colorOf(kind) + " " + pct(from).toFixed(2) + "% 100%");
      const built = {
        gradient: "linear-gradient(90deg," + parts.join(",") + ")",
        pointerPct: pct(now),
      };
      timelineMemoAt = now;
      timelineMemoValue = built;
      return built;
    }
    /** 按当前时段调整价格：高峰 × 倍率、空闲原价。
     *  ⚠️ p 必须是**目录价**（服务端 pricing 字段即目录价）；倍率来自设置的 peakMultiplier，
     *  若服务端传来的价已含倍率，这里会再乘一次造成金额虚高。
     *  ⚠️ 2026-11-02 起**没有任何调用点**（它就是「兜底投影整段乘当前倍率」那半个实现，
     *  兜底投影已删除，见 UsageCostLine 里 `costResolved` 那段）。留着当工具函数，
     *  **绝不许**再拿它去乘整段 usage——那正是「空闲时段会话虚高 2 倍」的来源。 */
    function periodAdjustedPricing(p, multiplier = 2) {
      if (currentPeriod() !== "peak") return p;
      return {
        inputCnyPerMillion: p.inputCnyPerMillion * multiplier,
        cacheReadCnyPerMillion: p.cacheReadCnyPerMillion * multiplier,
        cacheWriteCnyPerMillion: p.cacheWriteCnyPerMillion * multiplier,
        outputCnyPerMillion: p.outputCnyPerMillion * multiplier,
      };
    }

    // ─── 插件设置：与 DSH「插件」页的配置卡片共用同一份 ────────────────────
    // 设置真身在服务端的 <dshHome>/balance-dsh.json（见 lib/index.js），客户端只做
    // 读缓存 + 写提交。默认值与服务端 DEFAULT_SETTINGS 逐字段保持一致：服务端暂时
    // 不可用（例如服务端改动还没重启生效）时 UI 仍按默认值工作，不会白屏或报错。
    const SETTINGS_DEFAULTS = {
      language: "auto",
      refreshIntervalSec: 60,
      lowBalanceThreshold: 10,
      apiKey: "",
      showBalanceRow: true,
      showUsagePill: true,
      showPeriodLabel: true,
      showFab: true,
      footerStyle: "timeline",
      showSidebarEntry: true,
      refreshWave: true,
      // 与服务端 DEFAULT_SETTINGS 逐字段保持一致（selftest 会逐键比对求值后的对象）
      usageLoadingStyle: "wipe",
      entrySeen: false,
      newTagVersion: "",
      newTagSince: 0,
      newTagFrom: "",
      newTagSeen: {},
      fabSize: 60,
      fabLeft: 44,
      statsSessionLimit: 80,
      // 今日消耗单独一个上限，默认比统计宽（服务端 TODAY_MAX_SESSIONS 同值）
      todaySessionLimit: 200,
      statsCacheSec: 300,
      aggCacheMax: 320,
      syncModePricing: "model",
      syncModeCalendar: "model",
      syncedPricingAt: 0,
      syncedPricingFrom: "",
      syncedPricingNote: "",
      priceBaseline: null,
      peakWindowsText: "9-12, 14-18",
      peakMultiplier: 2,
      priceFlash: null,
      pricePro: null,
    };

    let settingsCache = { value: { ...SETTINGS_DEFAULTS }, loaded: false, version: "" };
    const settingsListeners = new Set();
    let settingsInFlight = null;

    // 节假日数据（服务端 /balance-api?calendar=1 同步的那份）。
    // 必须把服务端下发的 days 合进客户端自己的 CN_CALENDAR —— 否则服务端按新公告算钱、
    // 客户端高峰/空闲标签还按内置表，同一时刻两边口径会打架。
    // missing = 服务端「连上了但还没公布」的年份（典型：次年放假安排要等国务院年底发）。
    // 只用于在设置页提示「2027 待公布」，不参与峰谷判定。
    let calendarCache = { fetchedAt: 0, years: [], missing: [], count: 0, loaded: false };
    let calendarInFlight = null;

    /** 把服务端的 days 明细（YYYY-MM-DD → holiday/workday）合并进本地日历表。 */
    function applyCalendarDays(days) {
      if (!days || typeof days !== "object") return;
      let merged = 0;
      for (const [date, kind] of Object.entries(days)) {
        if (typeof date === "string" && (kind === "holiday" || kind === "workday")) {
          CN_CALENDAR[date] = kind;
          merged += 1;
        }
      }
      return merged;
    }

    function adoptCalendar(data) {
      calendarCache = {
        fetchedAt: Number(data.fetchedAt) || 0,
        years: Array.isArray(data.years) ? data.years.map(Number).filter((y) => Number.isFinite(y)) : [],
        missing: Array.isArray(data.missing) ? data.missing.map(Number).filter((y) => Number.isFinite(y)) : [],
        count: Number(data.count) || 0,
        loaded: true,
      };
      applyCalendarDays(data.days);
      // 峰谷判定变了 → 让订阅者（余额行标签、消耗行、设置卡片）都重画
      emitSettings();
      return calendarCache;
    }

    /** 读服务端节假日状态（并发合并）。失败静默 —— 拿不到就继续用内置表。 */
    function fetchCalendarStatus() {
      if (calendarInFlight !== null) return calendarInFlight;
      calendarInFlight = (async () => {
        try {
          const res = await fetch("/balance-api?calendar=1", { headers: { accept: "application/json" } });
          if (!res.ok) return calendarCache;
          const data = await res.json();
          if (!data || data.ok !== true) return calendarCache;
          return adoptCalendar(data);
        } catch {
          return calendarCache;
        } finally {
          calendarInFlight = null;
        }
      })();
      return calendarInFlight;
    }

    /** 手动同步：POST 让服务端去拉当年 ±1 年的国务院公告并落盘。
     *  `mode` 必须跟着请求走（2026-11-27：「我选的免费怎么还消耗我都token」）：
     *  设置页的开关是 350ms 防抖保存，点完「免费」立刻点同步时保存请求还没落，
     *  服务端读已保存的设置就会照模型路径烧 token。带在 query 里以眼前的选择为准。 */
    async function syncCalendar(mode) {
      const q = mode === "free" || mode === "model" ? "&mode=" + mode : "";
      const res = await fetch("/balance-api?calendar=1" + q, {
        method: "POST",
        headers: { accept: "application/json" },
      });
      const data = await res.json();
      if (data && data.ok === true) adoptCalendar(data);
      return data;
    }

    /** 订阅节假日状态；首次使用时自动去读一次。 */
    function useCalendar() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        const listener = () => force((n) => n + 1);
        settingsListeners.add(listener);
        if (calendarCache.loaded !== true) void fetchCalendarStatus();
        return () => settingsListeners.delete(listener);
      }, []);
      return calendarCache;
    }

    /** 一年之内的阶段权重。`done` 是 0：那一年已经计进 `done` 计数了，不能再叠一次。 */
    const CAL_PHASE_WEIGHT = { search: 0.12, fetch: 0.45, parse: 0.85, done: 0 };

    /** 进度百分比。done 是「已经走完几年」，phase 是「当前这一年走到哪一步」。
     *  ⚠️ 必须**单调递增**：早先 done 阶段给了权重 1，于是「2 个年份、第 1 个刚跑完」
     *  算成 (1+1)/2 = 100%，紧接着第 2 年一开始又算成 (0+0.12)/2 = 6% ——
     *  进度条从满格猛地退到最左，用户看到的就是「查询下一年会往左跑」。
     *  现在分母固定为总年数、分子只由「走完几年 + 当前年走到第几步」决定，只会前进。 */
    function calendarProgressPct(p) {
      if (p == null) return 0;
      const total = Number(p.total) || 0;
      const done = Number(p.done) || 0;
      if (total <= 0) return 0;
      if (total <= done) return 100;
      const w = CAL_PHASE_WEIGHT[p.phase] ?? 0;
      return Math.min(100, Math.max(0, ((done + w) / total) * 100));
    }

    /** 同步弹窗（自绘，portal 到 body）。
     *  为什么不用官方 `primitives.Modal`：2026-11-27 用户报「并没有弹窗啊」——
     *  这条路在官方 Modal 上查不到原因（模块能 require、导出里确实有 Modal、
     *  结果弹窗也一直用它）。而「同步中」这张是唯一**必须一开跑就出现**的反馈，
     *  赌不起，所以自己画：官方 Modal 在不在都不影响它。
     *  Esc / 点遮罩 / 点按钮都只是**收起窗口**，不中断服务端那趟同步。
     *
     *  ⚠️ 2026-11-27 第二轮：用户「两个同步的弹窗用一个窗口 不要加载完就换窗口」。
     *  原来是「进度一张自绘窗、结果一张官方 Modal」—— 壳不同、位置不同、大小不同，
     *  同步一结束就是关一张开一张，看着像换了窗口。现在**壳只此一个**：
     *  `phase === "running"` 时渲染进度条，`phase === "result"` 时渲染 `children`
     *  （结果 / 报错内容）。标题、按钮文案由调用方按阶段给，窗口本体不重建、不换位。
     *  所以 `open` 要写成「弹窗开关 && kind 不是 idle」，别在结果阶段把它关掉。 */
    const SyncProgressDialog = (props) => {
      const open = props.open === true;
      const onClose = typeof props.onClose === "function" ? props.onClose : () => {};
      // ⚠️ 同步中**锁住弹窗**（2026-11-27 用户：「不要后台同步 因为有人以为后台同步就可以
      // 切到对话了 一定告诫用户不要离开这个弹窗」）。原来进度态那颗按钮叫「后台同步」，
      // 点了就关窗、同步照跑 —— 用户会读成「可以切去对话了」，走了就再也看不到进度和结果。
      // 现在进度态**根本不给按钮**，Esc 与点遮罩也不关；只有结果态能关（「知道了」）。
      // 代价是同步期间关不掉窗口，但同步本身有服务端超时，而「误以为能走」是实打实的坑。
      // ⚠️ result / locked 必须写在 useEffect **之前**（effect 里要用 locked，且 hook 顺序固定）。
      const result = props.phase === "result";
      const locked = !result;
      // hook 必须写在任何 return 之前（铁律 2）。
      react.useEffect(() => {
        if (!open || locked) return undefined;
        const onKey = (event) => {
          if (event && event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
      }, [open, locked, onClose]);
      if (!open) return null;
      const pct = Number(props.pct) || 0;
      const scanning = !result && (props.indeterminate === true || pct <= 0);
      const node = jsx.jsxs("div", {
        className: "balance-sync-mask",
        onClick: locked ? undefined : onClose,
        children: [
          jsx.jsxs("div", {
            className: "balance-sync-dialog",
            onClick: (event) => {
              if (event && typeof event.stopPropagation === "function") event.stopPropagation();
            },
            children: [
              jsx.jsx("div", { className: "balance-sync-dialog__title", children: props.title || t("正在同步") }),
              // 进度态与结果态**共用这一个壳**，只在中间这段换内容：
              // 结果可能很长（失败时十几行诊断），所以内容区自己滚，标题和按钮钉住。
              result
                ? jsx.jsx("div", { className: "balance-sync-dialog__body", children: props.children })
                : jsx.jsxs("div", {
                    className: "balance-sync-dialog__running",
                    children: [
                      jsx.jsxs("div", {
                        className: "balance-settings__progress balance-settings__progress--dialog",
                        children: [
                          jsx.jsx("div", {
                            className: "balance-settings__progress-track",
                            children: jsx.jsx("div", {
                              className:
                                "balance-settings__progress-fill"
                                + (scanning ? " balance-settings__progress-fill--indeterminate" : ""),
                              style: scanning ? undefined : { width: pct + "%" },
                            }),
                          }),
                          jsx.jsx("span", {
                            className: "balance-settings__progress-label",
                            children: props.label || t("正在同步…"),
                          }),
                        ],
                      }),
                      jsx.jsx("div", { className: "balance-sync-dialog__note", children: props.note || "" }),
                    ],
                  }),
              // 进度态没有按钮：不给「后台同步」这类会被读成「可以走了」的出口。
              locked
                ? null
                : jsx.jsx("div", {
                    className: "balance-sync-dialog__actions",
                    children: jsx.jsx("button", {
                      type: "button",
                      className: "balance-sync-dialog__btn",
                      onClick: onClose,
                      children: props.closeLabel || t("知道了"),
                    }),
                  }),
            ],
          }),
        ],
      });
      // 没有 body（非浏览器环境）时退回内联节点，绝不抛错。
      return typeof document !== "undefined" && document.body ? createPortal(node, document.body) : node;
    };

    /** 通用二次确认弹窗（2026-12-02 用户：「二次确认用弹窗显示」）。
     *  复用同步弹窗那套壳：同一个 .balance-sync-mask / .balance-sync-dialog，
     *  自绘 + createPortal 到 body。不走 primitives.Modal 的理由跟那张窗一样 ——
     *  官方 Modal 在部分版本里静默不出，而「抹掉全部设置」这种操作赌不起。
     *  Esc / 点遮罩 = 取消；确认那颗是 danger 样式，和取消长得不一样。 */
    const ConfirmDialog = (props) => {
      const open = props.open === true;
      const onCancel = typeof props.onCancel === "function" ? props.onCancel : () => {};
      const onConfirm = typeof props.onConfirm === "function" ? props.onConfirm : () => {};
      // hook 必须写在 return 之前（铁律 2）。
      react.useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => {
          if (event && event.key === "Escape") onCancel();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
      }, [open, onCancel]);
      if (!open) return null;
      const node = jsx.jsx("div", {
        className: "balance-sync-mask",
        onClick: onCancel,
        children: jsx.jsxs("div", {
          className: "balance-sync-dialog",
          onClick: (event) => {
            if (event && typeof event.stopPropagation === "function") event.stopPropagation();
          },
          children: [
            jsx.jsx("div", { className: "balance-sync-dialog__title", children: props.title }),
            jsx.jsx("div", { className: "balance-sync-dialog__body", children: props.message }),
            jsx.jsxs("div", {
              className: "balance-sync-dialog__actions",
              children: [
                jsx.jsx("button", {
                  type: "button",
                  className: "balance-sync-dialog__btn",
                  onClick: onCancel,
                  children: props.cancelLabel || t("取消"),
                }),
                jsx.jsx("button", {
                  type: "button",
                  className: "balance-sync-dialog__btn balance-sync-dialog__btn--danger",
                  onClick: onConfirm,
                  children: props.confirmLabel || t("确认"),
                }),
              ],
            }),
          ],
        }),
      });
      return typeof document !== "undefined" && document.body ? createPortal(node, document.body) : node;
    };

    function emitSettings() {
      // 逐个订阅者隔离：设置热更新必须送达所有订阅者。
      for (const listener of settingsListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者
        }
      }
    }

    /** 拉一次设置（并发自动合并）；成功后写缓存并通知订阅者。 */
    function fetchSettingsOnce(force) {
      if (settingsInFlight !== null) return settingsInFlight;
      if (!force && settingsCache.loaded) return Promise.resolve(settingsCache.value);
      settingsInFlight = (async () => {
        try {
          const res = await fetch("/balance-api?config=1");
          const data = await res.json();
          if (data && data.ok === true && data.settings) {
            settingsCache = {
              value: { ...SETTINGS_DEFAULTS, ...data.settings },
              loaded: true,
              version: typeof data.version === "string" ? data.version : settingsCache.version,
              modelSync: data.modelSync ?? null,
            };
            // 高峰窗口跟着设置走：判定与刻度都得换，否则标签会和实际计费对不上
            applyPeakWindowsText(settingsCache.value.peakWindowsText);
          }
        } catch {
          // 服务端不可用：保持默认值，不打扰用户
        } finally {
          settingsInFlight = null;
        }
        emitSettings();
        return settingsCache.value;
      })();
      return settingsInFlight;
    }

    /** 提交设置补丁；成功后以服务端回传的完整设置为准（服务端会做校验与夹紧）。 */
    async function saveSettings(patch) {
      // ⚠️ 设置没加载完就绝不许写盘（2026-10-31 审查）。
      // 下面那一行会把 settingsCache.value 整份带上去，而它在加载完成前是
      // SETTINGS_DEFAULTS —— 那不是"用户现在想要的"，是"出厂默认"。
      // 写下去就是一次静默的配置清空，而且界面还提示"已保存"。
      if (settingsCache.loaded !== true) {
        throw new Error(t("设置还没加载完成，请稍后再试"));
      }
      const res = await fetch("/balance-api?config=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: { ...settingsCache.value, ...patch } }),
      });
      const data = await res.json();
      if (!data || data.ok !== true) throw new Error(t((data && data.error) || t("保存失败")));
      const server = data.settings && typeof data.settings === "object" ? data.settings : {};
      // 服务端还是旧代码时不认识新加字段（normalizeSettings 会把未知键丢掉），
      // 如果直接拿它回传的对象覆盖本地，刚落下去的值会被冲回默认值 ——
      // 表现就是「点了 NEW 它又亮回来」（2026-10-31 实测）。所以把服务端**没回传**的
      // 补丁键保留在本地：会话内行为正确，重启 DSH 让服务端认识之后自然对齐。
      const kept = {};
      for (const key of Object.keys(patch)) {
        if (!(key in server)) kept[key] = patch[key];
      }
      settingsCache = {
        value: { ...SETTINGS_DEFAULTS, ...server, ...kept },
        loaded: true,
        version: typeof data.version === "string" ? data.version : settingsCache.version,
        modelSync: data.modelSync ?? settingsCache.modelSync,
      };
      applyPeakWindowsText(settingsCache.value.peakWindowsText);
      emitSettings();
      return settingsCache.value;
    }

    // ─── 检查更新 ─────────────────────────────────────────────────────────────
    /** 查 npm 上有没有新版本（/balance-api?update=1）。
     *  返回 { ok, current, latest, newer, error }；有新版时 newer = true。
     *  只是查版本号，不下载任何东西；失败时 ok = false 且 error 带原因。 */
    async function fetchUpdateInfo() {
      const res = await fetch("/balance-api?update=1", { headers: { accept: "application/json" }, cache: "no-store" });
      if (!res || !res.ok) throw new Error("HTTP " + (res ? res.status : "?"));
      const data = await res.json();
      const current =
        data && typeof data.current === "string" && data.current !== ""
          ? data.current
          : String(settingsCache.version || "");
      if (!data || data.ok !== true) {
        return {
          ok: false,
          current,
          latest: "",
          newer: false,
          error: data && typeof data.error === "string" ? t(data.error) : t("未知原因"),
        };
      }
      const latest = typeof data.latest === "string" ? data.latest : "";
      return { ok: true, current, latest, newer: compareVersion(latest, current) > 0, error: "" };
    }

    // ─── 启动检查更新 → 侧栏入口红点 ────────────────────────────────────────
    // 每次打开 DeepSeek Harness 查一次 npm，有新版本就在左侧「余额与用量」
    // 入口上亮一颗红点（用户要求）。只查版本号，不下载、不弹窗、不打扰。
    let updateNotice = { latest: "", seen: false };
    const updateNoticeListeners = new Set();
    function emitUpdateNotice() {
      for (const listener of updateNoticeListeners) {
        // 单个订阅者抛错不能影响其它（也别冒泡到渲染阶段）
        try {
          listener();
        } catch {
          /* ignore */
        }
      }
    }

    /** 订阅「有没有新版本」。与 settingsListeners 分开，避免每次改设置都重查。 */
    function useUpdateNotice() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        const listener = () => force((n) => n + 1);
        updateNoticeListeners.add(listener);
        return () => updateNoticeListeners.delete(listener);
      }, []);
      return updateNotice;
    }

    /** 启动检查（每次页面加载跑一次，apply 里延迟调度）。失败静默：没有红点而已。 */
    async function checkUpdateOnStartup() {
      try {
        const info = await fetchUpdateInfo();
        if (!info || info.ok !== true || info.newer !== true) return;
        // latest 变了才重置 seen —— 用户已经无视过 2.0.7，再出 2.0.8 仍然要提示
        if (updateNotice.latest !== info.latest) {
          updateNotice = { latest: info.latest, seen: false };
          emitUpdateNotice();
        }
      } catch {
        /* 网络/接口不可用：当作没新版，不写日志不打扰 */
      }
    }

    /** 订阅设置（首次挂载异步拉一次）。 */
    function useSettings() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        const listener = () => force((n) => n + 1);
        settingsListeners.add(listener);
        void fetchSettingsOnce(false);
        return () => settingsListeners.delete(listener);
      }, []);
      return settingsCache.value;
    }

    // ─── 今日消耗：随余额一起刷新（服务端 60s 缓存，只扫今天动过的会话） ──
    // tried = 至少问过一次（不论成功失败）。用来区分「还在等」和「确实没有」：
    // 等待期间先摆一个不可见占位，让 meta 行高度从一开始就是最终高度 ——
    // 否则「今日 ¥x」这个 flex-basis:100% 的元素一插入，整行就从 1 行变 2 行，
    // 侧栏底部整体被顶下 14px，冷启动繁忙时看着就是「今日余额弹出来那下卡了」。
    // liveIds：服务端扫会话文件 mtime 得到的「最近 90 秒被写过」的会话（裸 uuid）。
    // 轮转补拉优先问这几个 —— 正在跑的对话一定在里面，比按金额猜准得多。
    const todayCache = { value: null, inFlight: null, at: 0, tried: false, ttl: 55000, retries: 0, settled: false, suspect: false, pullAt: 0, liveIds: [], shrinkStreak: 0,
      // ?live=1 探针是否可用：null 未探 / true 支持 / false 不支持（旧版服务端没重启）。
      // 不支持时必须按「活跃」处理，否则探不到活动就把今日彻底停更。
      liveProbe: null };
    // ─── 可疑的 0 不许就地定死（2026-11-09 用户报告：「今日一直显示 ¥0.00，刷新页面才正常」）───
    // 冷启动最初几秒 DSH 的会话索引还没就绪，?today=1 算出来的是「没法看」而不是「没花钱」。
    // 原来只按 3.2 秒补拉 3 次（约 10 秒）就放弃并 settled，而**此后没有任何时机再问一次**：
    //   · 余额轮询不走 today；浮窗走的是 `?lite=1&session=`，服务端在「没有快照基线」时
    //     增量直接 null、且 lite 明确不回退全量 → 响应里没有 today → 客户端不触发刷新；
    //   · 当天快照又因为可疑不落盘 → 增量永远没有基线 → 这个 0 能挂一整天。
    // 现在退避重试：15s → 30s → 60s → 120s → 300s → 封顶 900s，直到拿到可信值（或跨天后自然拿到）。
    // ⚠️ 封顶不能太小：今天**真的**没花钱时 suspiciousEmpty 也为 true（零点后必然如此），
    // 而可疑值服务端不落盘 → 每次重试都是一次全量扫描。15 分钟一次是「能及时纠正」与
    // 「别把主进程一直按在解压上」的折中（一次约 400ms）。
    const TODAY_SUSPECT_RETRY_MS = [15000, 30000, 60000, 120000, 300000, 900000];
    let todaySuspectTimer = null;
    let todaySuspectTries = 0;
    function clearTodaySuspectRetry() {
      if (todaySuspectTimer !== null) {
        clearTimeout(todaySuspectTimer);
        todaySuspectTimer = null;
      }
      todaySuspectTries = 0;
    }
    function scheduleTodaySuspectRetry() {
      if (todaySuspectTimer !== null) return;  // 已经排着就等它，别叠
      const delay = TODAY_SUSPECT_RETRY_MS[Math.min(todaySuspectTries, TODAY_SUSPECT_RETRY_MS.length - 1)];
      todaySuspectTries += 1;
      todaySuspectTimer = setTimeout(() => {
        todaySuspectTimer = null;
        // force=true：可疑值本来就不该被 TTL 压住（服务端那边也没缓存它）
        void fetchTodayOnce(true);
      }, delay);
    }
    /** 这一拍的 0 是不是「不可信」（列不出会话 / 筛不出会话 / 有会话被让路跳过）。 */
    function todayZeroIsSuspect(value) {
      const cost = Number(value?.cost ?? 0);
      if (cost !== 0) return false;
      // ⚠️ 2026-11-11（用户：「我今日本来就没消耗 为什么说数据异常」）：
      // 当天还没花钱时，候选会话天然为空，suspiciousEmpty 必然为 true —— 那是**正常状态**。
      // 把它当「可疑」会让插件白重试一整天。只有「确实漏读」或「列表根本没列出来」才值得重试：
      //   · skipped > 0       —— 有会话被跳过，总额偏低
      //   · emptyListing=true —— 连列表都没列出来，很可能是冷启动索引没好
      return Number(value?.skipped ?? 0) > 0 || value?.emptyListing === true;
    }
    const todayListeners = new Set();
    function notifyToday() {
      // ⚠️ 逐个订阅者隔离（2026-10-31 全量审查）。任何一个订阅者抛错都不能
      //  ① 中断后面的订阅者，② 把异常抛回调用方 —— 有好几处 emit 落在 try 之外，
      //  抛出去就是 unhandled rejection，界面上表现为「刷新一次就再也不更新了」。
      for (const listener of todayListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者，也不影响本次数据更新
        }
      }
    }
    /** 拉一次今日消耗。失败/未支持时保持 null（meta 行只显示时段与剩余时间）。
     *
     *  服务端现在是「快照优先」：冷启动直接返回上次落盘的结果（todayPartial=true），
     *  重算在后台跑。所以拿到 partial 时不能按 55 秒压住缓存 —— 3 秒后补拉一次
     *  把后台算完的新值取回来；连补 3 次还是 partial 就放弃，等下一轮正常刷新。 */
    function fetchTodayOnce(force) {
      if (!force && Date.now() - todayCache.at < todayCache.ttl) return Promise.resolve(todayCache.value);
      if (todayCache.inFlight !== null) return todayCache.inFlight;
      todayCache.inFlight = (async () => {
        try {
          const res = await fetch("/balance-api?today=1", { headers: { accept: "application/json" } });
          if (!res.ok) return todayCache.value;
          const data = await res.json();
          if (data && typeof data.today === "object" && data.today !== null) {
            // ⚠️ 同日不许往小退（2026-11-02，与服务端 mergeTodayMax 同一条规则）。
            // ?today=1 走的是持久化文件口径，当前对话还没落盘的那一截它看不见 ——
            // 于是「先按实时值显示 1.57、一个全量返回又退回 1.06」这种回退会周期性发生，
            // 看着就是今日金额自己在往回跳。两个来源都是真值的下界，取较大者即可。
            const prevToday = todayCache.value;
            // ⚠️ 这里原来另写着一道「prev 更大就保留 prev + provisional:true」，两道问题：
            // ① provisional 这个字段客户端从头到尾**没人读**（诊断面板读的是服务端的
            //    cacheProvisional，不是它），写了等于没写；
            // ② 它抢在 acceptToday 前面把「显著回落就认账」那个自愈闸挡死了 ——
            //    主路径永远走不到 acceptToday 的计数分支。
            // 现在统一交给 acceptToday：小幅回落取大、显著且连续才认账、跨天换账本。
            todayCache.value = acceptToday(data.today, prevToday);
            // 逐会话取大 + 「连续变小就认账」的自愈闸都在 acceptToday 里
            // 服务端顺带给的「此刻在动」列表，轮转按它走
            todayCache.liveIds = Array.isArray(data.liveIds) ? data.liveIds.filter((x) => typeof x === "string" && x !== "") : [];
            todayCache.at = Date.now();
            // 可疑的 0：照常显示（2.2.2 的定案 —— 0 也不许让「今日」整行消失），
            // 但**不许就此定格**，排一条低频退避重试把它纠正回来（见 TODAY_SUSPECT_RETRY_MS）。
            todayCache.suspect = todayZeroIsSuspect(todayCache.value);
            if (todayCache.suspect) scheduleTodaySuspectRetry();
            else clearTodaySuspectRetry();
            const partial = data.todayPartial === true && todayCache.retries < 3;
            todayCache.ttl = partial ? 3000 : 20000;
            // 「首屏数据是否已经定型」：partial 是**同一次计算的分阶段**（先给快照、
            // 后台算完再补），不是真的有新消耗。定型前所有值变化都只换基准、不播滚动，
            // 否则会先按快照揭幕、3 秒后又被补拉的数顶上去 → 用户看到「刚加载完就动」
            // （2026-10-31 反馈）。`partial` 已经含 `retries < 3`，所以重试用尽时
            // `partial` 为 false，同样会走到定型，不会永远不滚。
            if (!partial) todayCache.settled = true;
            notifyToday();
            if (partial) {
              todayCache.retries += 1;
              // 单飞标志要等 finally 才清，所以排到下一轮再拉
              setTimeout(() => { void fetchTodayOnce(true); }, 3200);
            } else {
              todayCache.retries = 0;
              // 补拉用完时还是可疑 0 → 立刻换成「短间隔」那档接着追（15 秒），
              // 别让用户对着一个 0 干等到下一档 30/60 秒。定时器已排着就不重复。
              if (todayCache.suspect) scheduleTodaySuspectRetry();
            }
          }
        } catch {
          // 静默：今日消耗拿不到就不显示，不影响余额
        } finally {
          todayCache.inFlight = null;
          // 只在「问过但没拿到」时才需要通知：成功路径上面已经 notify 过了。
          // 这样失败时会撤掉等待态，不会永久留一条空行。
          if (!todayCache.tried) {
            todayCache.tried = true;
            if (todayCache.value === null) notifyToday();
          }
          // 兜底定型：请求失败（异常 / 非 200）时不会走到成功分支，若不在这里置位，
          // 等待态会永远挂着（`todayWaiting` 依赖 settled）。宁可显示「暂无」也不永远转圈。
          if (!todayCache.settled && todayCache.value === null) {
            todayCache.settled = true;
            notifyToday();
          }
        }
        return todayCache.value;
      })();
      return todayCache.inFlight;
    }
    /** 用 ?session= 响应里的今日值**立即向上抬一次**（2026-11-02）。
     *
     *  为什么需要：?today=1 走的是**持久化文件**口径，当前对话在内存里、还没被 DSH 落盘
     *  的那一截它看不见 —— 冷启动那一刻磁盘上今天还是空的，于是今日显示 ¥0.0000，
     *  而真实消耗早就产生了（用户 2026-11-02：「今日好像在今日第一次打开的时候消耗不计算」）。
     *  服务端在 ?session= 里顺手把「含实时事件的今日桶」算出来了，传上来却只被当成
     *  "去补拉一次" 的开关（还要等 20 秒 TTL 过期才真的发请求），等于白算。
     *
     *  规则（全部必要）：
     *    · **只抬不降**：两个来源都是真值的下界，当日消耗只增不减。任何"降"都只会是
     *      更旧的口径（磁盘落后），显示上宁高不低。
     *    · **跨天换账本**：`date` 一变就整本换掉，并补一次 ?today=1。别把昨天的数字
     *      搬到今天，也别让今天的账卡在昨天 —— 后者正是 2026-11-16「跨天之后今日
     *      一整天 ¥0.00」的成因（旧代码在这里直接 return，而页面常驻时没有第二个人
     *      会去问 ?today=1）。
     *    · **`at` / `ttl` 是 ?today=1 的账**：采纳时不去替它记账，只在该补的时候
     *      调 `pullTodayIfStale()`，否则"其余会话的更新"永远等不到，今日就只剩
     *      当前会话那一桶。
     *    · 采纳即 `settled = true`：手上已经有一个服务端给的确切数字，不必再挂等待态。
     */
    /** 兜 TTL 的补拉闸门（2026-11-16）。
     *
     *  ?session= 600ms 一拍，TTL 到期后每一拍都会走到补拉判断。如果 ?today=1
     *  一直失败（断网 / 服务端报错），`todayCache.at` 就永远不动，光靠 TTL 等于
     *  每 600ms 真发一个请求。这里再压一道 15 秒的最小间隔 —— 成功时 `at` 会刷新、
     *  TTL 重新计时，闸门不影响正常节奏。
     *
     *  为什么需要它：「有的对话不计入今日计费」的另一半就是这个补拉从来没人驱动。
     *  `useToday` 的 effect 依赖 `[]`，TTL 检查只发生在**挂载那一刻**；此后页面常驻，
     *  ?session= 只抬「当前会话」那一桶，其余会话的新消耗要等下一次 ?today=1 ——
     *  而那个时刻从来不会自己到来。 */
    function pullTodayIfStale() {
      if (Date.now() - todayCache.at < todayCache.ttl) return;
      if (Date.now() - todayCache.pullAt < 15000) return;
      todayCache.pullAt = Date.now();
      void fetchTodayOnce(false);
    }

    /** ?session= 带回来的 today 可能**没有** hourly / sessionTitles —— 那两项只有
     *  ?today=1 那条全量路径才会算。直接采纳它会把手里已有的曲线数据抹掉，
     *  小窗就从「有曲线」退回「正在汇总」。这里按字段级继承：新值有就用新的，
     *  没有就留住旧的那份。 */
    function inheritTodayExtras(next, prev) {
      if (next == null || typeof next !== "object") return next;
      if (prev == null || typeof prev !== "object") return next;
      // ⚠️ **跨天必须换账本，一个字都不许继承**（2026-12-03 用户：「跨天了 这个今日消耗的
      // 对话怎么还在」）。现场：00:00 之后第一拍，新账本 sessions = 0、cost = 0，
      // 昨天那份有 2 条共 ¥5.1226 —— `nextBuckets < prevBuckets` 成立 → 把**昨天的
      // bySession / sessionTitles 整份搬进今天**，而 cost 用的是 next 的 0，
      // 面板于是显示「累计 ¥0.0000 · 今天还没有消耗」却挂着两行昨天的对话
      // （合计写 0、明细写 5.2，自相矛盾）。hourly 同理：新的一天 24 个 0 不算「没有
      // hourly」，但旧版快照里缺 hourly 时会把昨天的曲线当今天的画出来。
      // 这三条继承原本是给「增量路径只带一两个桶、少于旧的」用的，**前提是同一本账**；
      // 跨天时那个前提不成立，直接原样返回 next（新的一天本来就是空的）。
      if (prev.date !== next.date) return next;
      const out = { ...next };
      const hasHourly = Array.isArray(next.hourly) && next.hourly.length > 0;
      if (!hasHourly && Array.isArray(prev.hourly) && prev.hourly.length > 0) out.hourly = prev.hourly;
      const hasTitles = next.sessionTitles != null && typeof next.sessionTitles === "object"
        && Object.keys(next.sessionTitles).length > 0;
      if (!hasTitles && prev.sessionTitles != null && typeof prev.sessionTitles === "object") {
        out.sessionTitles = prev.sessionTitles;
      }
      // bySession 同理：增量路径只带「当前会话那一桶 + 其余原样搬运」，正常情况下是全的，
      // 但 baseline 是旧快照时可能只有一两个桶 —— 少于旧的就别用它。
      const nextBuckets = next.bySession && typeof next.bySession === "object" ? Object.keys(next.bySession).length : 0;
      const prevBuckets = prev.bySession && typeof prev.bySession === "object" ? Object.keys(prev.bySession).length : 0;
      if (nextBuckets < prevBuckets) out.bySession = prev.bySession;
      return out;
    }
    /** 逐会话「取大」合并（2026-11-28 用户：「发现金额怎么还出现倒退的情况」）。
     *
     *  轮转补拉和全量 ?today=1 拿的都是**磁盘口径**：正在跑的那个会话，它的实时事件
     *  还没落盘，算出来比手上（?session= 抬过一桶）那份小。原来只比较**总额**是否倒退 ——
     *  只要别的会话涨了，总额没变小就整体替换，于是那一行单独往回跳一格。
     *  「运行中的对话一刷新就少一点」就是这么来的。
     *
     *  这里只把**变小**的条目换回旧值，其余一律用新的；总额保持 next 的（它由 10 秒一次
     *  的全量路径纠正，在这里重算容易和 hourly 打架）。跨天直接换账本，不做合并。
     */
    function mergeTodayKeepMax(next, prev) {
      if (prev == null || next == null || typeof prev !== "object" || typeof next !== "object") return next;
      if (prev.date !== next.date) return next;
      const a = prev.bySession, b = next.bySession;
      if (a == null || b == null || typeof a !== "object" || typeof b !== "object") return next;
      const merged = {};
      for (const id of Object.keys(b)) {
        const x = a[id], y = b[id];
        const cx = Number(x != null ? x.cost : 0);
        const cy = Number(y != null ? y.cost : 0);
        merged[id] = x != null && Number.isFinite(cx) && cx > cy ? x : y;
      }
      // 旧的那份里、这一拍没算到的会话也要留住（会话被跳过 / 列表没列出来时）
      for (const id of Object.keys(a)) {
        if (merged[id] === undefined) merged[id] = a[id];
      }
      return { ...next, bySession: merged };
    }
    /** 连续多少次「服务端比手上小」就认服务端（2026-11-28 用户：
     *  「取大的话如果大的是算错的怎么办」）。
     *
     *  取大是**单调**的：一旦某个值偏高，它会把后面所有正确的低值挡掉，永远锁死。
     *  偏高确实会发生 —— 口径修过（fork 前缀重复计入）、调价、某个会话被算重一次、
     *  甚至服务端 bug 修完之后重新算出的正确值。
     *  所以计一条：「连续 N 次服务端都比手上小」就认定手上那份是错的，
     *  整份采纳服务端，计数清零。轮转 6 秒一次 → 6 次约 36 秒，人几乎察觉不到。
     *  ⚠️ 必须连续：只要有一次服务端没更小就清零，避免来回抖动时误判。
     */
    const KEEP_MAX_GIVEUP = 12;

    /** 采纳一份新的 today：默认取大，但带上面那条「连续变小」的自愈闸。
     *  @param {object|null} next 新值（磁盘口径）
     *  @param {object|null} prev 手上的值（可能含实时事件）
     *  @returns {object} 最终的 today */
    function acceptToday(next, prev) {
      if (next == null || typeof next !== "object") return prev;
      if (prev == null || typeof prev !== "object") { todayCache.shrinkStreak = 0; return next; }
      // ⚠️ **服务端说这一份是"刚完整算完的"就直接采纳，不再取大、不再等自愈闸**
      // （2026-11-29 用户：「这个问题怎么修」——指的是「宁可短暂偏高，代价是真算出更小
      // 的正确值时要连续 12 拍才认」）。服务端知道它这一拍有没有跳过会话（「skipped」）、
      // 有没有算出可疑的空结果，客户端只能靠「降幅超过 2% 且超过 ¥0.5 就记一次、
      // 连续 12 次才认账」这种盲猜。既然服务端知道，就别让客户端猜。
      // 「authoritative」只在**刚重算完的返回值**上带，落盘的快照里没有它 ——
      // 旧快照带这个标记被读出来会被当成"刚刚的权威值"，那才是灾难。
      if (next.authoritative === true) {
        todayCache.shrinkStreak = 0;
        return inheritTodayExtras(next, prev);
      }
      const nc = Number(next.cost ?? 0);
      const pc = Number(prev.cost ?? 0);
      const sameDay = prev.date === next.date;
      // ⚠️ 只有**显著**回落才计入（2026-11-28，自审「监听 A 对话有没有副作用」时发现）。
      // 「实时值比磁盘口径高一截」是常态：A 在跑，它那部分事件还没落盘，
      // 轮转拿回来的 naturally 小几百块。若按「只要更小就计数」，36 秒后就会
      // 触发认账、把这个正常差值当成错误降下来，然后下一拍又被抬上去 ——
      // 数字每半分多钟回来跳一次。所以门槛定成：**降幅超过 2% 且超过 ¥0.5**
      // 才算「可能是算错了」，那种量级只可能来自口径修正 / 算重 / 调价。
      const drop = pc - nc;
      const significant = sameDay && drop > Math.max(0.5, pc * 0.02);
      if (significant) todayCache.shrinkStreak = (todayCache.shrinkStreak || 0) + 1;
      else todayCache.shrinkStreak = 0;
      if (sameDay && (todayCache.shrinkStreak || 0) >= KEEP_MAX_GIVEUP) {
        // 认账：手上那份偏高，整份换成服务端算的
        todayCache.shrinkStreak = 0;
        return inheritTodayExtras(next, prev);
      }
      return mergeTodayKeepMax(inheritTodayExtras(next, prev), prev);
    }


    function raiseTodayFromSession(today) {
      if (today == null || typeof today.cost !== "number" || !Number.isFinite(today.cost)) return;
      const prev = todayCache.value;
      if (prev !== null) {
        // ⚠️ 跨天必须换账本（2026-11-16 用户：「连续开着 跨天了导致第二天今日异常」—— 猜对了）。
        // 原来这里直接 `return`，可 ?session= 是页面挂着期间**唯一**会把 today 带回来的接口：
        //   · `useToday` 的 effect 依赖 `[]`，只在挂载那一刻检查一次 TTL；
        //   · 余额轮询走 `?lite=1`，明确不碰今日；
        //   · partial 补拉早在开局就跑完了。
        // 于是跨天之后 `prev.date` 永远停在昨天，每一拍都被这句 return 挡回去，
        // 今日就钉死在昨天那个数（昨天恰好是 0 → 今天一整天显示 ¥0.00），
        // 直到手动刷新页面。这跟「哪些会话计不计入」无关，纯粹是客户端不换账本。
        // 现在：新的一天直接采纳服务端口径（它含实时事件，比持久化口径只多不少），
        // 再补一次 ?today=1 把「其余会话」那部分也拿回来。昨天的账一个字都不搬过来。
        if (prev.date !== today.date) {
          todayCache.value = inheritTodayExtras(today, prev);
          todayCache.at = Date.now();
          todayCache.tried = true;
          todayCache.settled = true;
          todayCache.suspect = todayZeroIsSuspect(today);
          if (todayCache.suspect) scheduleTodaySuspectRetry();
          else clearTodaySuspectRetry();
          notifyToday();
          void fetchTodayOnce(true);
          return;
        }
        if (!(today.cost > Number(prev.cost ?? 0))) {
          // 值没变大也说明「服务端确实算过今天」——把等待态撤掉即可，别改数字。
          if (!todayCache.settled) {
            todayCache.settled = true;
            notifyToday();
          }
          // 顺手兜 TTL（2026-11-16）：页面常驻时这一段原来没有任何驱动 ——
          // ?session= 只抬「当前会话」那一桶，其余会话的新消耗要等下一次 ?today=1，
          // 而那个时刻从来不会自己到来（用户：「有的对话不计入今日计费」）。
          pullTodayIfStale();
          return;
        }
      }
      todayCache.value = inheritTodayExtras(today, prev);
      todayCache.tried = true;
      todayCache.settled = true;
      notifyToday();
      // 同上：抬完顺手补一次全量，别让「其余会话」永远等不到。
      pullTodayIfStale();
    }

    // 「今日」金额不和插件一起加载：插件本体（余额行 / 指针 / 色带）先渲染出来，
    // **等余额真的到位**之后才去问今日（用户 2026-10-31：打开 DSH 时先加载插件，
    // 加载完再加载今日消耗）。
    // 为什么必须错开：服务端算「今日」要读会话持久化文件，本机实测单个 35 MB 会话
    // 解压 723 ms，和余额请求撞在一起时首屏就要等它；错开之后余额先到，界面立刻有内容。
    // ⚠️ 「隔多久」不再是一个固定常数：用户 2026-11-02 要求**等加载动画真的走完**，
    //    改成排队闸门 loadAnimDoneAt()（见 useToday 上方那段）。原本这里是
    //    `TODAY_AFTER_BALANCE_MS = 560` —— 560ms 只是估计，动画一忙就正好压在尾巴上。
    /** 余额迟迟不回来时的兜底上限 —— 不能因为余额失败就让今日永远不加载。 */
    const TODAY_WAIT_BALANCE_MAX_MS = 2000;
    // 本会话消耗的发出延迟。**只是让首帧先画出来，不是"错峰"** ——
    // 发 fetch 不耗 CPU，真正贵的是服务端解压（同步 CPU，35 MB 会话单次 723 ms）。
    // 曾经是 600ms，用户 2026-10-31 直接问「为什么本对话消耗加载这么慢」：
    // 那 600ms 纯属空等，把同一件迟早要做的事往后推了半秒。
    // ⚠️ 2026-11-02 从 80 调到 240：「快速切换对话会导致对话加载速度异常」。
    // 80ms 下每次点击都会真的发出 `?lite=1&session=`，连点 5 个对话就是 5 个**冷会话解压**
    // （实测单次 350~900ms 同步 CPU，插件与 DSH 同进程 → 界面掉帧、最后那个对话反而最慢）。
    // 240ms 让「连续点」期间的 timer 全部被 cleanup 掉，只有停下来的那个会话发请求。
    // 这个延迟**不会让数字变晚**：迷雾本身就有 300ms 最短可见时长（COST_FOG_FLOOR_MS），
    // 而 `costPending` 会一直盖到响应回来为止。
    const SESSION_USAGE_DELAY_MS = 240;

    /** 「今日」金额的显示精度：**不到 100 固定 2 位，到 100 起不再显示小数**
     *  （2026-11-03 用户：「今日消耗固定显示到小数点第二位」→ 隔一轮又补：「今日消耗到达100之后
     *  就不用显示小数了」）。
     *  早先是按额度分档（<1 → 4 位、<10 → 3 位、<100 → 2 位、<1000 → 1 位、≥1000 → 0 位，
     *  2026-10-31 用户要求「数额小显示 4 位」）—— 四位小数在 11px 的卡片里太长，所以先收成固定 2 位；
     *  而三位整数再带两位小数在窄卡片里同样占地方，于是 ≥100 只留整数。
     *  函数名与签名保持不变：所有调用点、以及 selftest 抽函数真跑的那几条都还走这里。 */
    function todayDecimals(value) {
      // 非有限值（null / NaN / 还没算出来）按两位走，别让 toFixed 收到 NaN 档
      const amount = typeof value === "number" && Number.isFinite(value) ? Math.abs(value) : 0;
      return amount >= 100 ? 0 : 2;
    }

    // ─── 加载动画的排队闸门（2026-11-02 第六轮，用户要求）────────────────────
    //
    // 用户原话：「今日消耗等待插件加载的动画走完再加载 可以防止掉帧 还有指针的动画
    // 排队插件加载完再开始计算今日消耗」。
    // 之后又澄清了一次（2026-11-02 第九轮）：
    // 「我之前说的排队是只需要等插件加载完再开始计算 而不是一个一个的排队计算
    //   插件加载完后 后面的动画一起运行 包括计算消耗」
    // —— 这里是**一个闸门**，不是一条串行的队。
    //
    // 之前是三件事各自起跑：余额行入场动画（约 520ms）、余额数字逐位滚动
    // （420 + 4×38 = 572ms）、时间轴指针入场（580ms），而「今日消耗」在余额到位
    // 560ms 后就发请求 —— 服务端算今日是**同步解压会话文件**（单个 35 MB 实测 723ms），
    // 正好压在动画尾巴上 → 掉帧（用户 2026-10-31 就报过「启动时插件加载动画还是有概率掉帧」）。
    //
    // 现在只有一个闸门：
    //   ① 插件加载动画（余额行入场 + 数字滚动）走完 —— 起跑点 = 余额值**第一次**出现
    //   ② 闸门一开，**同时**：指针入场动画开始播、今日消耗开始算、本会话消耗开始算。
    //     三者之间没有任何先后关系，谁都不等谁。
    // ⚠️ 起跑点只记第一次（noteBalanceAppeared），轮询刷新不能把闸门往后推，
    //    否则每 60 秒那个数字都会「晚出来一截」。
    // ⚠️ **不许再加「A 跑完才轮到 B」的错位**：那会让数字出得更晚，而且用户已经明确否掉。
    const LOAD_ANIM_DONE_MS = 640; // 入场 520 / 滚动 572，取上界再加余量
    const POINTER_INTRO_MS = 620; // 与 CSS balance-ptr-in 的 580ms 对齐 +40 余量
    let loadAnimBaseAt = 0;
    /** 余额值第一次出现 = 加载动画的起跑点。 */
    function noteBalanceAppeared() {
      if (loadAnimBaseAt === 0) loadAnimBaseAt = Date.now();
    }
    /** 插件加载动画走完的时刻；余额一直不回来就用模块加载时刻兜底（闸门不会永远关着）。 */
    function loadAnimDoneAt() {
      return (loadAnimBaseAt || PLUGIN_LOADED_AT) + LOAD_ANIM_DONE_MS;
    }
    /** 某件事最早可以起跑的时刻（毫秒等待）。
     *  · **闸门还没开** → 就等到闸门开，**不再额外叠加自己的 delay**：
     *    用户 2026-11-02 第九轮原话「插件加载完后 后面的动画一起运行 包括计算消耗」——
     *    今日消耗、本会话消耗、指针入场三件事在闸门那一帧同时起跑。
     *  · **闸门已经开过** → 完全恢复各自的节奏（今日 0、本会话消耗 240/600），
     *    后续切对话、流式刷新一点都不变。
     *  ⚠️ 判据用 `>= 0`：正好落在闸门那一毫秒也算「闸门开了」，不许平白多等一个 delay。 */
    function afterLoadAnim(delayMs = 0) {
      const gate = loadAnimDoneAt() - Date.now();
      // `>= 0`：正好落在闸门那一毫秒也要立即起跑（否则会平白多等一个 delay）。
      return gate >= 0 ? gate : delayMs;
    }

    // ─── 浮窗「显形 + 从对话框里升出来」状态机（2026-11-02 用户） ───────────────
    // 用户原话：「插件加载之前 会话消耗小窗不要加载 加载完之后再显示 出现方式 从对话框里出来
    //            然后再加载会话消耗」。三件事有严格先后：**闸门开 → 浮窗升出来 → 才算消耗**。
    // 这里只放判定，别把时间常量散在组件里（单测要直接跑这三个函数）。
    const FLOAT_ENTER_MS = 300; // CSS .28s 动画 + 20ms 余量，演完才允许起雾
    /** 整页只演一次入场：模块级，跨组件挂载存活（切会话重挂载不重播）。 */
    let floatEnterPlayed = false;
    /** 浮窗**升出来之后**才开始算本会话消耗（用户 2026-11-02：
     *  「完全出来之后再开始加载对话消耗」）。也就是闸门 + 入场动画长度。
     *  闸门和入场都过去之后原样返回 delayMs，后续切对话的节奏一点不变。 */
    function afterFloatEnter(delayMs = 0) {
      const gate = loadAnimDoneAt() + FLOAT_ENTER_MS - Date.now();
      return gate >= 0 ? gate : delayMs;
    }
    /** 浮窗现在该不该显形：插件加载动画走完（闸门开）之后才显示。 */
    function floatShouldShowNow() {
      return Date.now() >= loadAnimDoneAt();
    }

    // ─── 窄窗口直接隐藏两张浮卡（2026-11-03 用户）──────────────────────────────
    // 用户原话：「不让小浮窗显示到外面去了 窗口缩到最小的时候 这俩悬浮窗直接隐藏」，并圈出
    // 左下余额卡（¥8.89 / 今日 / 高峰）与右下「本会话消耗估算 ¥31.02」。
    // 主窗口最小宽度 520，这俩卡合计约 213px 宽，窄窗里必然压在聊天框与输入框上；
    // 页面又画不到窗口外面（出窗那套已回滚），所以到这条线就把两块整个藏掉。
    // 860 是「两块卡 + 输入框还摆得下」的下限：再窄就开始盖住输入框的左右两端。
    const NARROW_HIDE_WIDTH = 860;
    const NARROW_FADE_MS = 180; // 与 CSS 里那条 opacity .18s 同值 —— 淡出结束才许真藏
    /** 窗口宽到不下两张浮卡时返回 `{ narrow, gone }`：
     *  · `narrow` = 该开始淡出（调用处写 `opacity:0` + `pointer-events:none`）；
     *  · `gone` = 淡出演完了，这时候才写 `visibility:hidden`
     *    （visibility 一设就立刻不可见，同步写就等于没有淡出）。
     *  首帧窗口本来就窄时 `gone` 初值即 true —— 页面一打开就是藏着的，不该闪一下淡出。
     *  ⚠️ 一律用 `visibility`/`opacity`，不用 display:none、不卸载：`.balance-fab` 的遮挡判定
     *  要靠 `getBoundingClientRect`（display:none 的盒子量出来全 0，判定会永远"没被压住"），
     *  `.balance-usage-line` 还是离场探测与可见性轮询的锚点，抽掉会被误判成「消耗行没开」。 */
    function useNarrowWindow() {
      const read = () => (typeof window === "undefined" ? false : (window.innerWidth || 0) < NARROW_HIDE_WIDTH);
      const [narrow, setNarrow] = react.useState(read);
      const [gone, setGone] = react.useState(read);
      react.useEffect(() => {
        const sync = () => setNarrow(read());
        sync(); // 重挂载（切会话/切视图）时 innerWidth 可能已经变了
        window.addEventListener("resize", sync);
        // resize 在拖拽窗口边缘时会被节流，多挂一个 RO 让「缩到最小」那一下立刻生效
        const ro = typeof ResizeObserver === "function" ? new ResizeObserver(sync) : null;
        if (ro) ro.observe(document.documentElement);
        return () => {
          window.removeEventListener("resize", sync);
          if (ro) ro.disconnect();
        };
      }, []);
      react.useEffect(() => {
        if (!narrow) {
          setGone(false); // 变宽：立刻恢复可见，再让 opacity 自己淡进来
          return undefined;
        }
        const id = setTimeout(() => setGone(true), NARROW_FADE_MS);
        return () => clearTimeout(id);
      }, [narrow]);
      return { narrow, gone };
    }
    /** 这次挂载要不要演入场：**整页只演一次**（切会话重挂载不再重播）。 */
    function floatEnterPlan() {
      return floatEnterPlayed ? "instant" : "replay";
    }
    /** 入场演完（或本来就不演）→ 之后同一页里都按「已就位」处理。 */
    function noteFloatEntered() {
      floatEnterPlayed = true;
    }

    function useToday() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        const listener = () => force((n) => n + 1);
        todayListeners.add(listener);
        // ⚠️⚠️ 周期兜底（2026-11-18，用户：「我在别的对话已经运行并消耗过了 为什么还是0」）。
        //
        // 症状：切到别的对话干活，消耗真实发生，今日却一直停在旧值（常常是 ¥0.00），
        // 刷新页面才好。根因不在 ?session= 的解析，而在**它压根不带 today**：
        // 服务端 lite 分支只在本会话有活跃聚合（`todayReuse` 命中 / `todayAgg` 存在）
        // 时才调 `updateTodayCostWithSession`，否则 `today` 保持 null。
        // 于是 `sessionToday === null` → `raiseTodayFromSession` 从不执行 →
        // 补拉链整个断掉（6548 那行的条件也要求 `sessionToday !== null || suspect`），
        // 昨日修的「跨天换账本」再正确也没有机会跑。
        //
        // 这个 ticker 不依赖任何请求：每 30 秒摸一次 TTL，到期就自己发 ?today=1。
        // 它是唯一一条「不管在哪个会话、有没有流式输出，都一定会到」的驱动。
        // ⚠️ 30 秒改成 10 秒，并且直接走 force（2026-11-28 用户：「我如果问完直接切别的对话
        // 今日消耗就不再实时增加了」）。原来这条路要同时过 ttl(55s) 和 pullAt(15s) 两道，
        // 切走之后最多要等一分多钟才更新一次，看起来就是「不涨了」。
        // 实测 ?today=1 只要 165~318ms（命中快照时服务端不重算），10 秒一次的开销可以忽略。
        // pullTodayIfStale 那条留着不动 —— 它按 ttl 判，是别的入口在用的。
        // ⚠️ 间隔跟「有没有会话在写」挂钩（2026-11-29 用户：「没有对话运行为什么也要监听」）。
        // 一个会话都没在跑的时候，今日消耗根本不会变，每 10 秒扫一遍纯浪费；
        // 服务端 ?today=1 会把 liveIds（最近 90 秒写过文件的会话）带回来，
        // 有就 10 秒一拍，没有就退到 30 秒，等有新活动时自己会转回快档。
        // 用 setTimeout 自调度而不是 setInterval：间隔是动态的。
        let tickTimer = null;
        const tickOnce = () => {
          // 节流必须小于拍间隔，否则每拍都被它挡掉（2026-11-29 用户：15 秒改成 6 秒）。
          // 原来写 9000 是为了配 10 秒拍，现在 6 秒一拍，9000 会让实际周期变成 12 秒。
          if (Date.now() - todayCache.pullAt >= 5000) {
            todayCache.pullAt = Date.now();
            void fetchTodayOnce(true);
          }
        };
        // 空闲时**不算今日**，只问「有没有人在跑」（服务端 ?live=1：一次 readdir + N 次 stat，
        // 不解压、不聚合、连余额都不查）。探到非空才去拉真正的今日数据。
        // 这样「没有对话在运行」的时段是真零扫盘，只剩几次 stat。
        const fetchLiveOnce = async () => {
          try {
            const res = await fetch("/balance-api?live=1", { headers: { accept: "application/json" } });
            if (!res.ok) return [];
            const data = await res.json();
            if (data == null || !Array.isArray(data.liveIds)) {
              // 服务端还不认识这个探针（旧版本 / 没重启）：标记一下，之后一律按活跃处理，
              // 让 10 秒快档照常跑。宁可多扫几次，也不能把今日停掉。
              todayCache.liveProbe = false;
              return [];
            }
            todayCache.liveProbe = true;
            const ids = data.liveIds;
            todayCache.liveIds = ids.filter((x) => typeof x === "string" && x !== "");
            return todayCache.liveIds;
          } catch {
            return [];
          }
        };
        const scheduleTick = () => {
          // 固定 6 秒一拍（2026-11-29 用户：15 秒改成 6 秒）。原来还按「当前会话是否在跑」
          // 分 10/6 两档，那套配合的轮转已经删了，分档没有意义了。
          tickTimer = setTimeout(async () => {
            // 每拍重算，别用外层快照 —— 探测结果就是要改它
            const busy = todayCache.liveProbe === false
              || (Array.isArray(todayCache.liveIds) && todayCache.liveIds.length > 0);
            if (busy) {
              tickOnce();
            } else {
              const ids = await fetchLiveOnce();
              if (ids.length > 0) tickOnce();
            }
            scheduleTick();
          }, 6000);
        };
        scheduleTick();
        // 轮转补拉已于 2026-11-29 删除：全量扫描现在对在跑的会话直接读内存事件
        // （服务端 liveEventsFor），一次 ?today=1 就带全部实时值，不必再单独补差。
        // 已经拿到过值（切会话重新挂载）就直接补拉，不必再等
        if (todayCache.value !== null) {
          // ⚠️ 注释一直写着「切会话重新挂载就直接补拉」，但这一行实际被 ttl 挡住了：
          // 55 秒 TTL 内切过去**一次请求都不发**，界面上停在上一个对话时那份数字，
          // 用户看到的就是「今日消耗怎么切到别的对话就不加载了」（2026-11-29）。
          // 现在重挂即拉，只保留 15 秒节流 —— 来回切会话不至于把服务端打爆，
          // 而单次切换一定会拿到新值。force=true 绕过 ttl，单飞标志仍然生效。
          if (Date.now() - todayCache.pullAt >= 15000) {
            todayCache.pullAt = Date.now();
            void fetchTodayOnce(true);
          }
          return () => {
            if (tickTimer !== null) clearTimeout(tickTimer);
            todayListeners.delete(listener);
          };
        }
        {
          // 用户 2026-10-31：打开 DSH 时先加载插件本体，加载完再加载今日消耗。
          // 用户 2026-11-02（第六轮）：不是「加载完」，而是**加载动画走完**才准算 ——
          // 服务端算今日是同步解压会话文件，压在动画帧上就是掉帧。
          // 用户 2026-11-02（第九轮）：闸门一开就和指针入场**同时**起跑，不排在指针后面。
          // 所以这里先等余额到位（侧栏已经有内容），再等到闸门 open（见 loadAnimDoneAt）。
          let cancelled = false;
          let timer = null;
          let poll = null;
          const startedAt = Date.now();
          const fire = () => {
            if (cancelled) return;
            // 闸门还没开就按剩余时间等；余额来得早时这一等就是「动画走完」的那一下。
            timer = setTimeout(() => { void fetchTodayOnce(false); }, afterLoadAnim(0));
          };
          const waitBalance = () => {
            if (cancelled) return;
            const balanceReady = balanceCache.status !== "loading" || balanceCache.balance !== null;
            // 兜底：余额一直回不来（未登录、断网）时也不能让今日永远不来
            if (balanceReady || Date.now() - startedAt >= TODAY_WAIT_BALANCE_MAX_MS) {
              fire();
              return;
            }
            poll = setTimeout(waitBalance, 120);
          };
          waitBalance();
          return () => {
            cancelled = true;
            if (timer !== null) clearTimeout(timer);
            if (poll !== null) clearTimeout(poll);
            if (tickTimer !== null) clearTimeout(tickTimer);
            todayListeners.delete(listener);
          };
        }
      }, []);
      return todayCache.value;
    }

    // ─── 余额数据：模块级共享缓存 + 轮询（间隔取自 refreshIntervalSec） ────
    // 切换会话时 header 组件会重新挂载，若每个实例各自拉取会先消失再出现（闪烁）；
    // 缓存全局存一份，任何实例挂载都直接读缓存，无需重新请求。
    let balanceCache = { status: "loading", balance: null, error: null, refreshing: false };
    let balancePollTimer = null;
    const balanceListeners = new Set();

    function emitBalance() {
      // 逐个订阅者隔离：任一订阅者抛错不得中断其他订阅者，也不得抛回调用方。
      // emitBalance 有多处调用点在 try 之外（如设置热更新、轮询回调），
      // 抛出去就是 unhandled rejection —— 症状是「某次刷新之后再也没反应」。
      for (const listener of balanceListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者
        }
      }
    }

    // ── 收起态标记（2026-10-31：「隐藏矩形 直接显示在红圈位置 跟显示模型的一样」）──
    // 收起窄屏时**不再浮一块矩形卡片**，改成在 composer 输入框内部（红圈那行）显示一行
    // 余额文本，排版语言对齐 DSH 原生的模型名：小字号、次要色、单行、不抢焦点。
    // 「收起还是展开」是 DSH 根据窗口宽度传给 slot 的 wide，只有 BalanceFooter 拿得到，
    // 而渲染那行文本的组件挂在另一个 slot（composer.bar）里 —— 所以用模块级标记 + 订阅
    // 把这一个布尔值传过去。不用 React context：两个 slot 是各自独立的渲染根。
    

    // 防抖/防并发：同一时刻只允许一个余额请求；两次刷新间隔不小于 800ms。
    // 疯狂右键/轮询/对话刷新并发时自动合并，避免打爆 DeepSeek API。
    let balanceFetchInFlight = false;
    let lastBalanceFetchAt = 0;
    const BALANCE_REFRESH_MIN_INTERVAL = 800;

    async function fetchBalanceOnce(force) {
      const now = Date.now();
      // force = 右键手动刷新。**手动必须绕过 800ms 节流**：那个节流是给自动轮询去重的，
      // 用户亲手点了一下却被"距上次不足 800ms"静默丢掉，看到的就还是上一次的值 ——
      // 2026-10-31「余额不一致」里有一部分就是这个（官方 7.36、插件停在前一次的 7.37）。
      // 防连点交给 onBalanceContextMenu 里的 manualRefreshLockedUntil（580ms 动效锁）。
      if (balanceFetchInFlight || (!force && now - lastBalanceFetchAt < BALANCE_REFRESH_MIN_INTERVAL)) {
        // 这次压根没发出请求：手动标记必须一起清掉，否则它会残留到下一次自动刷新，
        // 把自动更新的响应也标成"手动"——那正是「自动更新不滚动」的成因之一。
        manualFetchPending = false;
        return;
      }
      // 消费标记：这一次响应是不是右键触发的。跟着响应一起进 balanceCache，
      // 渲染层据此决定走「擦除」（手动）还是「滚动」（自动），不再靠时间窗猜。
      // 用户 2026-10-31：「手动更新时擦除样式的 然后滚动就不要了 分清楚了」。
      const manual = manualFetchPending;
      manualFetchPending = false;
      lastBalanceFetchAt = now;
      balanceFetchInFlight = true;
      try {
        const data = await fetchBalanceData();
        balanceCache = { status: "ready", balance: data.balance, error: null, refreshing: false, manual };
        // 加载动画的起跑点（用户 2026-11-02：「今日消耗 / 指针动画都排在加载动画走完之后」）。
        // 放在这里而不是渲染层：**值第一次进缓存**才是入场动画真正开始的时刻。
        // 只记第一次，之后 60 秒轮询刷新不会把闸门往后推。
        noteBalanceAppeared();
      } catch (error) {
        // ⚠️ 失败时**保留上一次成功拿到的数字**（2026-10-31 全量审查）。
        // 原来这里写 `balance: null`，等于「一次网络抖动就把已知余额清空」：
        // 派生计算（低余额判定、剩余天数、提示文案）在 error 帧全部拿到 null，
        // 恢复之后还得重新等一轮轮询才有数。`status: "error"` 已经足够表达「这次没拿到」，
        // 不需要再用抹掉数据来表达。**渲染层照旧先判 `status === "error"` 显示失败文案**，
        // 所以可见行为零变化 —— 这里只是不再丢数据。
        const previousBalance = balanceCache.balance;
        balanceCache = {
          status: "error",
          balance: previousBalance,
          error: error && error.message ? error.message : String(error),
          refreshing: false,
          manual: false,
        };
      } finally {
        balanceFetchInFlight = false;
      }
      emitBalance();
    }

    // 轮询间隔由设置 refreshIntervalSec 决定：间隔变了要重建定时器。
    let balancePollIntervalSec = 0;

    function ensureBalancePolling() {
      const raw = Number(settingsCache.value.refreshIntervalSec);
      const sec = Number.isFinite(raw) && raw > 0 ? raw : 60;
      if (balancePollTimer !== null && balancePollIntervalSec === sec) return;
      if (balancePollTimer !== null) {
        clearInterval(balancePollTimer);
        balancePollTimer = null;
      }
      // ⚠️ 跨模块实例的单例（2026-10-31 第二十二轮审计）：插件热重载会换一份 client.js，
      // 旧实例的 interval 没人清，于是每 60 秒打两次 /balance-api（一次 419ms 的真查询）。
      if (globalThis.__balancePollTimer !== null && globalThis.__balancePollTimer !== undefined) {
        clearInterval(globalThis.__balancePollTimer);
        globalThis.__balancePollTimer = null;
      }
      balancePollIntervalSec = sec;
      fetchBalanceOnce();
      const tick = () => {
        // 没有任何界面在听（组件全卸载）就别再打官方接口；顺手把定时器收掉
        if (balanceListeners.size === 0) {
          if (balancePollTimer !== null) clearInterval(balancePollTimer);
          balancePollTimer = null;
          globalThis.__balancePollTimer = null;
          return;
        }
        fetchBalanceOnce();
      };
      balancePollTimer = setInterval(tick, sec * 1000);
      globalThis.__balancePollTimer = balancePollTimer;
    }

    function useBalance() {
      const [, force] = react.useState(0);
      react.useEffect(() => {
        // 余额变化 → 重渲染；设置变化 → 重渲染并按新间隔重建轮询
        const listener = () => {
          force((n) => n + 1);
          ensureBalancePolling();
        };
        balanceListeners.add(listener);
        settingsListeners.add(listener);
        void fetchSettingsOnce(false);
        ensureBalancePolling();
        return () => {
          balanceListeners.delete(listener);
          settingsListeners.delete(listener);
        };
      }, []);
      return balanceCache;
    }

    // 右键余额：阻止默认菜单、立即显示"刷新中"反馈（防止连按），并触发刷新（防抖合并）。
    // 仅当本次点击真的会发起请求时才显示反馈，避免被防抖合并的点击留下悬挂的"刷新中"状态。
    // 浪潮计数器：右键时自增，余额行把它当 key 用，key 变 → 波浪层重挂 → 动画从头播。
    // 之所以不用 animation 的重播属性，是因为 key 重挂最稳，且能保证连点每次都重新触发。
    let waveSeq = 0;
    const waveListeners = new Set();
    // 水波中心：右键点在元素内的局部坐标（{x,y}，px）。
    // 收起态的涟漪以它为圆心向外扩散（2026-10-31：「鼠标点击的对应区域为波浪中心 向外扩张」）。
    // 放在模块级而不是 state 里，是因为 emitWave 是被 sync 调用的、拿不到组件闭包；
    // 组件在 listener 里把它抄进 state 再渲染。展开态用不到，值留着不碍事。
    let waveOriginPoint = null;
    function emitWave(point) {
      if (point) waveOriginPoint = point;
      // 逐个订阅者隔离（同 emitBalance 的理由）。右键刷新走这条，
      // 订阅者抛错不能让白光停在半路。
      for (const listener of waveListeners) {
        try {
          listener();
        } catch {
          // 单个订阅者异常不影响其他订阅者
        }
      }
    }

    // 「下一次余额请求是不是右键触发的」。`onBalanceContextMenu` 置位，`fetchBalanceOnce`
    // 消费并写进 `balanceCache.manual`，渲染层据此二选一：手动→擦除，自动→滚动。
    // **不要退回时间窗判断**（曾经用一个 4000ms 的时间戳窗口）：窗口短了，右键那次请求
    // 稍慢就被判成自动（该擦却滚了）；窗口长了，会把紧随其后的自动轮询吞进来（该滚却擦）。
    // 用户 2026-10-31：「手动更新时擦除样式的 然后滚动就不要了 分清楚了」。
    let manualFetchPending = false;

    // 网页搜索 / 抓取：官方 2026-10-17 上线独立计费，¥5 / 千次 = ¥0.005 / 次，
    // 北京时间 2026-11-01 00:00 起开始收费（此前免费）。与 lib/index.js 同名常量保持一致。
    const WEB_TOOL_BILLING_START = Date.parse("2026-11-01T00:00:00+08:00");
/** 官方自北京时间 2026-11-18 12:00 起取消「模型调用触发的服务端搜索与网页抓取」的
 *  工具费，改为只算 token。所以「¥5 / 千次」只对 11-01 ~ 11-18 这段历史有效；
 *  之后一律不计次（web_fetch 还是本地匿名 HTTP，本来就不经过 DeepSeek API）。 */
const WEB_TOOL_FREE_FROM = Date.parse("2026-11-18T12:00:00+08:00");
/** 会话行悬停提示的停留门槛（2026-11-28 用户：「这个悬停显示 添加一个计时
 *  放置超过1.5s才显示」，后一路调到 0.5s）。划过一整列行时不该逐个弹 —— 那些 UUID / 口径说明
 *  都是「想细看才要」的信息，不是扫一眼就需要。 */
const ROW_TIP_DELAY_MS = 500;
    // 动效时长：**两态各算各的**（2026-10-31：「收起是收起 展开是展开 动画播放完了
    // 我还不能刷新」）。原来两态共用一个 900（取最大值），展开态白光只有 580ms，
    // 播完之后还要再被锁 320ms —— 用户点下去毫无反应，像卡住了。
    // 收起态：矩形卡的水波 balance-ripple，单圈 900ms。
    // 展开态：余额行的白光 balance-wipe-head，580ms。
    // ⚠️ 改任何一边的 CSS 时长，这里必须同步，否则锁和动画对不上（短了会打断重播，
    // 长了就是"点了没反应"）。
    const WAVE_DURATION_RECT_MS = 700;
    const WAVE_DURATION_STACKED_MS = 580;
    // 动效播放中的排他锁：这段时间内的右键一律忽略。
    // 目的是保证「一次抹除 = 一次真实刷新」，既不出现"白条扫完余额没动"，
    // 也不出现"余额变了但动效没播/播了一半被打断"（2026-10-30 反馈）。
    let manualRefreshLockedUntil = 0;

    function waveLockDuration(element) {
      // 恒等于**当前这一态**的动画时长。刻意**不**跟随 prefers-reduced-motion ——
      // 水波/白条是本插件的签名动效，系统开了「减少动态效果」也照播（用户明确要求）。
      // 靠 classList 认收起态（.balance-fab--rect）而不是读设置：
      // 收起/展开是布局宽度决定的，不是 footerStyle 设置项。
      const list = element && element.classList;
      const isRect = !!list && typeof list.contains === "function" && list.contains("balance-fab--rect");
      return isRect ? WAVE_DURATION_RECT_MS : WAVE_DURATION_STACKED_MS;
    }

    function onBalanceContextMenu(event) {
      if (event && typeof event.preventDefault === "function") event.preventDefault();
      const now = Date.now();
      // 浪潮特效只在 timeline 版且没关时才播。关掉动效就没有可播的东西，
      // 下面两条限制一并取消，回到原来纯 800ms 防抖的行为。
      const waveOn = settingsCache.value.refreshWave !== false;
      // ① 动效还没播完：整次右键作废（不动效、不刷新余额），等它播完再让下一次进来。
      //    锁按时长**分态**算，读的是被点元素自己的 class —— 展开态只锁 580ms，
      //    不会被收起态的 900ms 拖着（2026-10-31：「动画播放完了 我还不能刷新」）。
      if (waveOn && now < manualRefreshLockedUntil) return;
      // ② 这次点击是否真的会发出请求。手动刷新**不受 800ms 节流限制**（那个节流是给
      //    自动轮询去重的），只防重入 —— 否则刚自动刷过 800ms 内点右键会被静默丢掉，
      //    界面停在上一次的值，看着就是「和官网不一致」。
      const willFetch = !balanceFetchInFlight;
      // ③ 会被 800ms 防抖吃掉、根本不会刷新的点击，连动效也不播。
      //    否则白条扫了一遍而余额纹丝不动，看起来像"动了但没扣费"。
      if (waveOn && !willFetch) return;
      if (waveOn) {
        manualRefreshLockedUntil = now + waveLockDuration(event && event.currentTarget);
        // 白光（.balance-footer__wave）每次右键都要扫 —— 用户 2026-10-31 明确
        // 「你别把白光删了」。它是「你点了，我扫一遍」的即时反馈，跟数值变没变无关。
        waveSeq += 1;
        // 记下点击点（相对被点元素的局部坐标），收起态拿它当水波圆心。
        // 拿不到 layout 信息时传 null，渲染层会退回卡片中心。
        let point = null;
        const el = event && event.currentTarget;
        if (el && typeof el.getBoundingClientRect === "function" && typeof event.clientX === "number") {
          const rect = el.getBoundingClientRect();
          point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        }
        emitWave(point);
      }
      // 标记「接下来这次余额请求是右键触发的」—— `fetchBalanceOnce` 会把它塞进响应，
      // 渲染层据此决定数字走**擦除**（手动）还是**滚动**（自动）。精确到请求，不靠时间窗猜。
      if (willFetch) manualFetchPending = true;
      // 白条是"你点了，我扫一遍"的即时反馈；轮询/对话触发的自动刷新不扫光，
      // 改用数字上下滚动（见 BalanceFooter 里的 roll）。
      if (willFetch && !balanceCache.refreshing) {
        balanceCache = { ...balanceCache, refreshing: true };
        emitBalance();
      }
      fetchBalanceOnce(true);
    }

    const USAGE_STATS_CACHE_TTL = 5 * 60_000;
    let usageStatsCache = null;
    let usageStatsCacheAt = 0;
    let usageStatsInFlight = null;

    function getCachedUsageStats() {
      return usageStatsCache && Date.now() - usageStatsCacheAt < USAGE_STATS_CACHE_TTL
        ? usageStatsCache
        : null;
    }

    function fetchUsageStats() {
      const cached = getCachedUsageStats();
      if (cached) return Promise.resolve(cached);
      if (usageStatsInFlight) return usageStatsInFlight;
      usageStatsInFlight = fetch("/balance-api?stats=1")
        .then(async (res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          const data = await res.json();
          if (!data || !data.ok) throw new Error(t((data && data.error) || t("统计加载失败")));
          if (!data.stats) throw new Error(t(data.statsError || t("暂无可用的会话统计")));
          usageStatsCache = data;
          usageStatsCacheAt = Date.now();
          return data;
        })
        .finally(() => {
          usageStatsInFlight = null;
        });
      return usageStatsInFlight;
    }

    /** 定价表内部键 -> 展示名
     *
     *  ⚠️ **展示的是完整型号名，不是 "Flash" / "Pro" 这种短标签**（2026-11-28 用户：
     *  「模型名称显示完整 不要只显示 flash」）。
     *  名字取自 DSH 自己的模型目录（`@deepseek-ai/dsh-llm-deepseek/lib/index.js` 的
     *  `DEFAULT_MODELS`：`{ id:"deepseek-flash", name:"DeepSeek-V4.1-Flash" }`），
     *  这里按 id 复刻一份 —— **不能去 require 那个包**（DSH 兼容铁律 1：禁止依赖内部包）。
     *  ⚠️ 目录是"建议性"的、部署可替换，所以**认不出的 id 一律原样显示**，
     *  绝不能拿短标签瞎猜。 */
    function modelLabel(key) {
      if (key === "deepseek-v4-flash") return "DeepSeek-V4.1-Flash";
      if (key === "deepseek-flash") return "DeepSeek-V4.1-Flash";
      if (key === "deepseek-v4-pro") return "DeepSeek-V4-Pro";
      if (key === "deepseek-pro") return "DeepSeek-V4-Pro";
      if (key === "deepseek-chat") return "DeepSeek-V3";
      if (key === "deepseek-reasoner") return "DeepSeek-R1";
      return String(key || t("未知"));
    }

    /** token 桶求和（服务端统计返回的 peak / offpeak 桶） */
    function bucketTokens(bucket) {
      if (!bucket) return 0;
      return (
        Number(bucket.inputTokens || 0) +
        Number(bucket.outputTokens || 0) +
        Number(bucket.cacheReadTokens || 0) +
        Number(bucket.cacheWriteTokens || 0)
      );
    }

    /** 概览卡片。数值已完整展示，**不挂原生 `title`**——浏览器系统灰框与 DSH 主题不一致。 */
    const StatsCard = react.memo(function StatsCard({ label, value }) {
      return jsx.jsxs("div", {
        className: "balance-stats-card",
        children: [
          jsx.jsx("span", { className: "balance-stats-card__label", children: label }),
          jsx.jsx("span", { className: "balance-stats-card__value", children: value }),
        ],
      });
    });

    /** 明细行：左侧名称、右侧数值（两端对齐）。
     *  曾经画过占比条，但各分组的基准并不统一（Token 构成按 token、按模型/时段按费用、
     *  近期消耗按 90 天总额），同一屏三种尺子无法横向比较，而数值本身已表达量级，
     *  条只会让人猜「这到底占谁的比例」，故去掉。 */
    const StatsRow = react.memo(function StatsRow({ name, value }) {
      return jsx.jsxs("div", {
        className: "balance-stats-row",
        children: [
          jsx.jsx("span", { className: "balance-stats-row__name", children: name }),
          jsx.jsx("span", { className: "balance-stats-row__value", children: value }),
        ],
      });
    });

    /** 明细分组：小标题（可带右侧提示） + 若干明细行。
     *  `index` 只用于卡片逐个浮现的阶梯动画延迟——面板先浮现、各卡片随后依次入场。 */
    function StatsGroup({ title, hint, children, index = 0 }) {
      return jsx.jsxs("div", {
        className: "balance-stats-group",
        style: { animationDelay: (0.08 + index * 0.035).toFixed(3) + "s" },
        children: [
          jsx.jsxs("div", {
            className: "balance-stats-group__title",
            children: [
              jsx.jsx("span", { children: title }),
              hint ? jsx.jsx("span", { className: "balance-stats-group__hint", children: hint }) : null,
            ],
          }),
          children,
        ],
      });
    }

    // ─── 两个「上滑小窗」（2026-11-26）──────────────────────────────────────
    // 用户原话：
    //   「点击左侧的今日消耗可以上滑一个小窗显示那些对话消耗了多少钱」
    //   「点击时段条或者空闲时间可以上滑一个小窗显示对应时间线消耗了多少余额（用时间线来表示）」
    // 原来整行是一个热区（单击=统计面板），现在在 rowInteractions 里按 closest() 分流。

    /** 金额格式化成 ¥x.xxxx：今日明细要看清「哪段对话更贵」，四位小数够用。 */
    function popMoney(n) {
      const v = Number(n);
      if (!Number.isFinite(v)) return "¥0.0000";
      return "¥" + v.toFixed(4);
    }
    /** 悬停金额：固定两位小数（2026-11-26 用户：「只显示到小数点后两位吧」）。
     *  之前按量级分 4/3/2 位，悬停扫过时位数反复跳、也没人看第四位。
     *  ⚠️ 别改 popMoney 本身 —— 余额行、明细列表都用它，那些地方必须固定 4 位。 */
    function popMoneyTip(n) {
      const v = Number(n) || 0;
      return "¥" + v.toFixed(2);
    }
    /** token 数：1234567 → 1.23M，123456 → 123.5k，太小原样。 */
    function popTokens(n) {
      const v = Number(n) || 0;
      if (v >= 1000000) return (v / 1000000).toFixed(2) + "M";
      if (v >= 10000) return (v / 1000).toFixed(1) + "k";
      return String(Math.round(v));
    }

    /** 小窗外壳：定位、三角、头部、Esc / 点外关闭都由它统一处理。
     *  `anchorRect` 是被点那一块的 getBoundingClientRect()，小窗出现在它**上方**
     *  （这就是「上滑」），上方放不下就翻到下面。左右夹在视口内并回填三角位置。 */
    // noScroll：body 自己不吃滚动（2026-11-28 用户：「上方时间线不参与滚动」）。
    // 时间线那个面板里图必须钉住，只有下面的明细列表滚 —— 默认的 body 是
    // overflow-y:auto，图会跟着一起被卷走。置 true 后 body 变成 flex 列，
    // 由里面的滚动区（.balance-pop__scroll）自己收缩并滚。
    function PopShell({ anchorRect, title, subtitle, onClose, children, wide, headExtra, noScroll }) {
      const ref = react.useRef(null);
      const [box, setBox] = react.useState(null);
      const [closing, setClosing] = react.useState(false);
      // ⚠️ 关闭是**延迟**的（130ms 淡出），所以定时器必须能被取消，否则会出现
      // 「有时候点不开」：开着 → 点一下（mousedown 触发 requestClose，排了个 130ms 后的
      // onClose；同一次点击的 click 又把状态 toggle 成 null）→ 130ms 内再点一下想打开，
      // 状态确实变成 {rect} 了，**然后上一次那个定时器到点执行 onClose，把它关掉**
      // （2026-11-27 用户：「有时候点不开时段表」）。
      // 定时器存进 ref，组件卸载就清掉；重开时是新实例，旧定时器不会再打到新状态上。
      const closeTimerRef = react.useRef(null);
      const requestClose = react.useCallback(() => {
        setClosing(true);
        if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          onClose();
        }, 130);
      }, [onClose]);
      react.useEffect(() => () => {
        if (closeTimerRef.current !== null) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      }, []);
      /** 量尺寸 → 算落点。抽出来是为了**能重复调**：
       *  ① 首帧（usePrePaintEffect，paint 之前量，不闪）；
       *  ② 内容变了之后（ResizeObserver）—— 小窗里正文是异步的
       *     （「正在加载」→ 一堆会话行），高度会变，不重算就会压住下面那一行。
       *  ⚠️ 位置没变时必须返回同一个对象，否则 RO 回调 → setState → 重渲染 →
       *  尺寸变化 → RO 回调，转成死循环。 */
      // 记录上一次真正落到 DOM 上的 top 与高度 —— 展开 / 收起时要靠它把**底边**钉住
      // （2026-11-28 用户：「不要往下占 往上移」）。
      // 不能只存 top：底边 = top + h，h 一变就算不出来。
      const lastBoxRef = react.useRef(null);
      const place = react.useCallback((freezeBottom) => {
        const el = ref.current;
        if (el == null) return;
        const vw = typeof window === "undefined" ? 1200 : window.innerWidth;
        const vh = typeof window === "undefined" ? 800 : window.innerHeight;
        const w = el.offsetWidth > 0 ? el.offsetWidth : Math.min(wide ? 498 : 330, vw - 20);
        const h = el.offsetHeight > 0 ? el.offsetHeight : 260;
        // ⚠️ `anchorRect` **允许为空**（2026-11-27：「这个小浮窗直接不显示了」）。
        //    点开时热区可能那一刻量不到矩形：`rectOf` 对 0×0 的元素返回 null，
        //    折叠中的侧栏、入场动画中途、刚切完会话的那一帧都会这样；
        //    调用处 `rectOf(el) ?? rectOf(event.currentTarget)` 两个都 null 就传进来 null。
        //    原来这里第一行是 `if (!anchorRect) return;` —— 于是 box 永远是 null、
        //    面板永远停在 left:-9999px + visibility:hidden，**看起来就是点了没反应**。
        //    那个成因当时没能向用户确证，所以不再赌任何一条路径：拿不到锚点就落在
        //    视口中部偏下，保证**只要组件渲染出来就一定可见、可读、可关**。
        const num = (v) => typeof v === "number" && Number.isFinite(v);
        const anchor = anchorRect != null && num(anchorRect.top) && num(anchorRect.bottom)
          && num(anchorRect.left) && num(anchorRect.width)
          ? anchorRect
          : { left: Math.round(vw / 2), width: 0, top: Math.round(vh * 0.62), bottom: Math.round(vh * 0.62) };
        // GAP 让开小三角（自身 11px、旋转后探出约 6px）+ 4px 呼吸。
        // 原来 10 太紧，内容一高就贴到 anchor 脸上。
        const GAP = 12;
        const wantTop = anchor.top - GAP - h;
        const above = wantTop >= 8;
        const top = above ? wantTop : Math.min(vh - h - 8, anchor.bottom + GAP);
        const cx = anchor.left + anchor.width / 2;
        const left = Math.max(8, Math.min(vw - w - 8, cx - w / 2));
        const next = {
          left: Math.round(left),
          top: Math.round(Math.max(8, top)),
          arrow: Math.round(Math.max(10, Math.min(w - 10, cx - left))),
          above,
        };
        const last = lastBoxRef.current;
        const prevBottom = last == null ? null : last.top + last.h;
        setBox((prev) => {
          if (prev === null) return { ...next, h };
          // ── 只是内容变高 / 变矮（展开一个分组）时**冻结底边** ─────────────────
          // 2026-11-28 两轮：先「展开项的时候 整个小窗会闪一帧」「好像是因为位置原因
          // 导致往下闪了一下」—— 那时冻结的是顶边；后来「不要往下占 往上移」，
          // 说明用户要的是**底边不动、往上长**。
          // 做法：`top = 旧底边 - 新高度`。h 变大 → top 变小 → 顶边往上走，
          // 底边纹丝不动，所以不会像不冻结时那样整块跳一格。
          // ⚠️ 首次（还没有 lastBoxRef）就退回普通 clamp，别把 top 算成 NaN。
          // ⚠️ 也不能因为滚动条出现导致面板宽度变 1~15px 就整块重排 —— 那种抖动同样是一帧闪。
          //    缩放 / 换锚点走的不是这条路（`anchorRect` 变了会重新跑一次不冻结的 place）。
          const clampedTop = Math.max(8, Math.min(prev.top, vh - h - 8));
          const clampedLeft = Math.max(8, Math.min(vw - w - 8, prev.left));
          if (freezeBottom === true) {
            const pinnedTop = prevBottom == null
              ? clampedTop
              : Math.max(8, Math.min(prevBottom - h, vh - h - 8));
            if (prev.top === pinnedTop && prev.left === clampedLeft && prev.h === h) return prev;
            // ⚠️ 把**这次算 top 时用的 h** 一起存进 box，别让下面的 effect 去读实时的
            // offsetHeight —— 展开动画是逐帧长高的，effect 跑起来时动画往往已经推进了
            // 一两像素，基准 h 比 top 对应的 h 偏大 → 底边每帧往后挪一点，全程累积成
            // 「底边缓缓往下走」。用同一份 h 才能保证 prevBottom 严格不变。
            return { ...prev, top: pinnedTop, left: clampedLeft, h };
          }
          return (prev.left === next.left && prev.top === next.top
            && prev.arrow === next.arrow && prev.above === next.above && prev.h === h
            ? prev : { ...next, h });
        });
      }, [anchorRect, wide]);
      usePrePaintEffect(() => { place(); return undefined; }, [place]);
      // 每次 box 真正变了就把「top + 高度」记下来，下次展开 / 收起靠它算底边。
      // 放在 effect 里（而不是 setBox 里）：box 没变的那次不该刷新基准。
      // h 取 box 自带的那份（= 算 top 时用的高度）；只有老状态没带 h 时才回退去量。
      react.useEffect(() => {
        const el = ref.current;
        if (box == null || el == null) return;
        const h = typeof box.h === "number" && box.h > 0 ? box.h : el.offsetHeight;
        lastBoxRef.current = { top: box.top, h };
      }, [box]);
      // 内容高度变化就重量一次（会话行数变、正文从「正在加载」变成列表……）
      // ⚠️ 传 freezeBottom=true：这些变化只影响高度，底边钉住、往上长。
      // ⚠️ RO 和收尾定时器都挂在 ref 上，**不能放在这个 effect 的局部变量里**：
      //    它的依赖是 `[place]`，而 place 依赖 `anchorRect`（对象）—— 父组件每渲染一次
      //    就可能换新引用，effect 跟着重建，cleanup 里的 clearTimeout 会**打断收尾清理**，
      //    滚动区的 inline `max-height` 就永远停在那个比内容小一截的 px 上 →
      //    最后一行的胶囊被面板底边切掉一半（2026-11-28 用户：「最底下的对话 胶囊显示不全了」）。
      const placeRef = react.useRef(place);
      placeRef.current = place;
      const roRef = react.useRef(null);
      const rowCountRef = react.useRef(-1);
      const growTimerRef = react.useRef(0);
      react.useEffect(() => {
        const el = ref.current;
        if (el == null || typeof ResizeObserver !== "function") return undefined;
        if (rowCountRef.current < 0) rowCountRef.current = el.querySelectorAll(".balance-pop__row").length;
        if (roRef.current == null) {
          roRef.current = new ResizeObserver(() => {
            const host = ref.current;
            const scroller = host == null ? null : host.querySelector(".balance-pop__scroll");
            if (host != null && scroller != null) {
              // 残留自清（2026-11-28）：`max-height` 已经不小于内容高 —— 说明过渡到位了、
              // 或者被谁打断了 —— 立刻清成 CSS 原值。有这一条，定时器怎么被折腾都不会把
              // 内容永久裁掉。
              if (scroller.style.maxHeight !== "") {
                const cap = parseFloat(scroller.style.maxHeight);
                if (!Number.isFinite(cap) || cap <= 0 || scroller.scrollHeight <= cap + 1) {
                  scroller.style.maxHeight = "";
                  scroller.style.transition = "";
                }
              }
              const nextCount = host.querySelectorAll(".balance-pop__row").length;
              if (nextCount > rowCountRef.current && lastBoxRef.current != null) {
                // 「新行加入导致面板变高」也要有拉长动画（2026-11-28 用户：「新对话加入时
                // 如果窗口变大 也需要跟展开时一样的窗口拉长动画」）。
                // 展开分组那一侧不用额外做什么：grows 自己用 height 插值一帧一帧长高，
                // RO 逐帧回调 → place(true) 逐帧读高度 → 底边钉住、顶边平滑上移。
                // 而「多出一条明细」是**一帧内**跳 51px，RO 只会拿到一次新高度，直接瞬移。
                //
                // ⚠️ 过渡只能作用在**明细滚动区**，绝不能给面板根节点写 inline `height`
                // （2026-11-28 用户：「现在不能滚动了」）。根节点被锁成某个 px 后不再跟内容
                // 长高，而 body 是 `flex:1 1 auto;min-height:0` —— 收缩压力全压到滚动区把
                // 它压到 0，明明有十几项却滚不动、也看不全。滚动区自己有 404 上限和
                // overflow，被过渡压小只是少露几行、照样能滚。
                const from = scroller.offsetHeight;
                const capRaw = typeof getComputedStyle === "function"
                  ? parseFloat(getComputedStyle(scroller).maxHeight)
                  : NaN;
                scroller.style.transition = "none";
                scroller.style.maxHeight = Math.max(1, from) + "px";
                void scroller.offsetHeight; // 强制落地，否则下面这条不构成过渡起点
                const contentH = scroller.scrollHeight;
                const to = Number.isFinite(capRaw) ? Math.min(contentH, capRaw) : contentH;
                scroller.style.transition = "max-height .24s cubic-bezier(.4,0,.2,1)";
                scroller.style.maxHeight = Math.max(1, to) + "px";
                clearTimeout(growTimerRef.current);
                growTimerRef.current = setTimeout(() => {
                  scroller.style.maxHeight = "";
                  scroller.style.transition = "";
                }, 260);
              }
              rowCountRef.current = nextCount;
            }
            placeRef.current(true);
          });
        }
        roRef.current.disconnect();
        roRef.current.observe(el);
        const bodyEl = el.querySelector(".balance-pop__body");
        if (bodyEl != null) roRef.current.observe(bodyEl);
        return undefined;
      }, [place]);
      // 真正卸载时才断开 RO / 清定时器（不走上面那个会被频繁重建的 effect）。
      react.useEffect(() => () => {
        if (roRef.current != null) {
          roRef.current.disconnect();
          roRef.current = null;
        }
        clearTimeout(growTimerRef.current);
      }, []);

      // 窗口尺寸变了（拖窗口 / 侧栏折叠）也要重算，否则小窗会飘到视口外
      react.useEffect(() => {
        const onResize = () => place();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, [place]);
      react.useEffect(() => {
        const onKey = (e) => { if (e && e.key === "Escape") requestClose(); };
        const onDown = (e) => {
          const el = ref.current;
          if (el == null || e == null) return;
          if (el.contains(e.target)) return;
          // 点在**触发小窗的热区**上时，关闭交给同一轮 click 的 toggle 处理。
          // 否则 mousedown 先把 closing 置上（并排一个 130ms 的 onClose），click 再 toggle，
          // 两边各改一次状态 —— 连点时会互相打断，表现就是「有时候点不开」
          // （2026-11-27 用户反馈）。热区自身的 click 一定会紧跟 mousedown 到来，不会漏。
          if (typeof e.target.closest === "function"
            && (e.target.closest(".balance-footer__today") !== null
              || e.target.closest(".balance-footer__timeline-meta") !== null
              || e.target.closest(".balance-footer__timeline-track") !== null
              // 左下角金额胶囊：点它是“刷新余额”，不是“关弹窗”。不放白名单的话，
              // 一点先把弹窗关掉，看起来就像它自己没了（用户：「我点了下左下角就消失了」）。
              || e.target.closest(".balance-footer__value") !== null
              // 胶囊上面还盖着两层（擦除层 / 刷新白光层），点到它们也算点胶囊。
              || e.target.closest(".balance-footer__reveal") !== null
              || e.target.closest(".balance-footer__wave") !== null)) {
            return;
          }
          requestClose();
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onDown, true);
        return () => {
          window.removeEventListener("keydown", onKey);
          window.removeEventListener("mousedown", onDown, true);
        };
      }, [requestClose]);
      // ⚠️ 首帧（box === null）必须是**完整结构**，只差定位 ——
      //    原来只渲染 title，少了 subtitle 那一行，量出来的高度比真实矮 ~16px，
      //    top 就少减了这 16px，小窗底边正好压住被点的那一行（2026-11-26 截图）。
      //    visibility:hidden 仍然保留，所以这一帧看不到、也不会闪。
      const style = box === null
        ? { left: "-9999px", top: "-9999px", visibility: "hidden" }
        : { left: box.left + "px", top: box.top + "px", "--balance-pop-arrow": box.arrow + "px" };
      return jsx.jsx("div", {
        ref,
        className: "balance-pop" + (closing ? " balance-pop--closing" : "")
          + (box !== null && !box.above ? " balance-pop--below" : "")
          + (wide ? " balance-pop--wide" : ""),
        style,
        onMouseDown: (e) => e.stopPropagation(),
        children: [
          jsx.jsxs("div", {
            className: "balance-pop__head",
            children: [
              jsx.jsxs("div", {
                style: { minWidth: 0 },
                children: [
                  jsx.jsx("h3", { className: "balance-pop__title", children: title }),
                  subtitle ? jsx.jsx("p", { className: "balance-pop__sub", children: subtitle }) : null,
                ],
              }),
              // 右上角左侧的额外控件（目前只有时间线的「常显」开关）。
              headExtra ? jsx.jsx("div", { className: "balance-pop__head-extra", children: headExtra }) : null,
              jsx.jsx("button", {
                className: "balance-pop__close",
                type: "button",
                onClick: requestClose,
                "aria-label": t("关闭"),
                children: "×",
              }),
            ],
          }),
          jsx.jsx("div", {
            className: "balance-pop__body" + (noScroll === true ? " balance-pop__body--fixed" : ""),
            children,
          }),
        ],
      });
    }

    /** 反推服务端 steps 的切分粒度（分钟）。
     *
     *  什么时候需要它：服务端**没给** `stepMin`（旧快照 / 旧服务端 / 某条 return 分支漏发字段），
     *  而 `step` 号本身又不可能自己说明单位 —— 把 3 分钟粒度的 step 当分钟读，
     *  一整天的消耗会全挤进前面几分之一，曲线陡升后拉成一条平线。
     *  （2026-11-27 真踩：`readTodaySnapshot` 漏了 `stepMin`，5.8 小时的消耗被压进前 1.95 小时，
     *    用户原话「好像在加载 导致全集在前面了」。）
     *
     *  判据是**逐小时对账**：`hourly[i]` 是第 i 小时的钱、`steps` 是更细的同一份钱，
     *  按粒度 g 把每个 step 换算成时刻 `step*g` 分钟，落在第 i 小时内的那些加起来就该等于 `hourly[i]`。
     *  取让这个误差最小的 g。
     *
     *  ⚠️ 别改成「看最后一个 step 落不落在最后一个有钱的小时里」—— 凌晨判不出来：
     *  00:30 时 1 分钟（step 30）和 3 分钟（step 10）都能落在第 0 小时里，两种都满足。
     *  对账用的是**全部 24 小时**的分布，凌晨也有区分度。
     *
     *  候选只放能整除 1440 的，且从小到大；误差相同取小的（宁可细一点，别把数据铺到明天去）。 */
    function inferStepMin(rows, byHour) {
      const CANDS = [1, 3, 5, 6, 10, 12, 15, 20, 30, 60];
      if (!Array.isArray(rows) || rows.length === 0) return 1;
      const hours = Array.isArray(byHour) ? byHour : [];
      const hourSum = hours.reduce((s, v) => s + (Number(v) || 0), 0);
      // hourly 也是空的（或全是 0）就没有对账的基准，只能按最细的来
      if (!(hourSum > 1e-9)) return 1;
      let best = 1;
      let bestErr = Infinity;
      for (const g of CANDS) {
        const per = new Array(24).fill(0);
        for (const r of rows) {
          const h = Math.floor((r.step * g) / 60);
          if (h >= 0 && h < 24) per[h] += r.cost;
        }
        let err = 0;
        for (let h = 0; h < 24; h += 1) err += Math.abs(per[h] - (Number(hours[h]) || 0));
        // 相对误差：额大的一天和额小的一天不能用同一个绝对值门槛
        const rel = err / hourSum;
        if (rel < bestErr - 1e-9) {
          bestErr = rel;
          best = g;
        }
      }
      return best;
    }

    /** 今日各对话花了多少：按金额降序，末位单列插件自耗（同步费不属于任何会话）。 */
    function TodayBreakdown({ today, onClose, anchorRect, bare }) {
      const rows = react.useMemo(() => {
        const map = today && today.bySession && typeof today.bySession === "object" ? today.bySession : {};
        const titles = today && today.sessionTitles && typeof today.sessionTitles === "object" ? today.sessionTitles : {};
        let list = Object.keys(map).map((id) => {
          const rec = map[id] || {};
          return {
            id,
            title: typeof titles[id] === "string" && titles[id] !== "" ? titles[id] : t("（未命名会话）"),
            cost: Number(rec.cost) || 0,
            tokens: Number(rec.totalTokens) || 0,
          };
        });
        // 只列**真花过钱**的会话（2026-11-28 用户：「切换对话的时候 也会进入会话列表」）：
        // 每新建 / 切换一个空会话，bySession 里就多一条 0 元记录，界面上立刻冒出一个
        // 「（未命名会话）¥0.0000」的格子，把真账挤到下面。cost / tokens 都为 0 的直接丢掉 ——
        // 它们不影响任何合计（合计是各条 cost 之和），「N 个会话」也跟着变准。
        list = list.filter((r) => r.cost > 0 || r.tokens > 0);
        list.sort((a, b) => b.cost - a.cost);
        return list;
      }, [today]);
      // 父级分组栏的展开状态：`{ [父级目录名]: true }` 表示这一组**被收起**。
      // ⚠️ 只记「被点过」的组 → 新出现的组天然是展开的，不需要初始化。
      // ⚠️ hooks 必须都在第一个 return 之前（bare 分支在下面 60 行处 early return）。
      const [collapsedGroups, setCollapsedGroups] = react.useState({});
      // 入场动画的闸门（2026-11-28 用户：「当有新对话消耗加进来时 也需要加入动画」）：
      // **第一次渲染出非空明细**的那一批不播 —— 打开面板时整屏一起淡入、数字一起从零滚，
      // 看起来像加载失败，也正是早先「首帧静态」那条决定要挡的东西。
      // 之后才挂载的行（新对话今天第一次花钱 / 网页工具第一次出现）才带 --enter。
      // ⚠️ 用 effect 置位而不是渲染期直接改 ref：渲染期改会让"首批"跟"第二批"在同一帧
      //    就分不清（React 可能因 StrictMode 重渲染一次）。
      const seededRef = react.useRef(false);
      // 会话行的入场判据是**这个会话 id 是不是第一次出现**，不是「这一行是不是刚挂载」。
      // 2026-11-28 用户：「对话前面不是有一个竖着蓝色胶囊吗 从胶囊变到三角形 然后就行了」——
      // 某组从 1 条变 2 条时，原来那行会从「直接渲染」变成「组头 + 子行」，key 换了等于重挂，
      // 按挂载判就会把它当成新对话补播一次行淡入 + 数字从零滚。记过的 id 无论怎么重排都静态。
      const knownIdsRef = react.useRef(null);
      const knownIds = knownIdsRef.current;
      // ⚠️ **必须再看 seededRef**（2026-11-28 用户：「点开浮窗时 对话不需要有动画浮出」）：
      // 面板是浮窗，每次打开都重新挂载 —— 挂载帧 rows 还是空的，effect 会把 knownIds 记成
      // 一个**空 Set**（不是 null）。数据到达那一帧，Set 里当然什么都没有 → 所有会话都被判成
      // 「新出现」→ 一打开面板整屏浮出 + 数字从零滚。seededRef 正是"第一次渲染出非空明细之后
      // 才算播种完成"的那个闸门，两个条件一起才是"真的新"。
      const isNewSession = (id) => seededRef.current === true
        && knownIds instanceof Set && id != null && !knownIds.has(id);
      // 组头形变的判据：这一组**上一轮就有、但不到 2 条**（那时还没有组头），这一轮 ≥ 2 条
      // —— 就是"刚刚由单会话升级成组"。
      // ⚠️ 上一轮压根没有这个 key（面板刚打开 / 新项目第一次出现）**不算升级**，不播形变：
      // 否则一打开面板，所有多会话组一起"胶囊变三角"，比不播还乱。

      const groupSizesRef = react.useRef(null);
      const prevSizes = groupSizesRef.current;
      // ⚠️ 上一轮**没有这个 key** 时按 0 条算（2026-11-28 用户：「从一个对话变成可展开的
      // 父级项目 前面文字前面的胶囊变到三角形要过度动画 捏成三角形的一样」）。原来写的是
      // prevSizes.has(g.key)，而「重启后服务端补算把第二个会话送进来」正好让这个 key
      // 在这一轮才第一次出现 → 判成「不是升级」→ 一点动画都没有。
      // 面板刚打开那次仍然不播：seededRef 在首帧还是 false，第二帧 prevSizes 已经收全。
      // ⚠️ **判据不能只挂一帧**（2026-11-28 用户：「从图1变到图2还是没动画啊」）。
      // 原来只比「上一轮 < 2 条、这一轮 ≥ 2 条」：升级那一帧挂上 --grew，紧接着
      // groupSizesRef 就被 effect 更新成 2，下一帧判据翻假、类被摘掉 ——
      // 0.36s 的形变当场被打断。面板里 PopRoll 滚动会连续 setState，一秒重渲染几十次，
      // 所以那一下几乎必然被掐断，看起来就是「直接跳成三角」。
      // 现在命中升级时记一个 420ms 的存活窗口，窗口内 --grew 一直挂着：
      // 动画能播完，中间的重渲染也不会把它摘掉（同名同参数的 animation 不会重播，不会抖）。
      // ⚠️ 窗口判定单独一个函数：主判据那行要留住原字面（selftest 按字符串守它），
      // 而「升级那一帧之后 --grew 立刻被摘掉」这个真问题得靠额外状态解决。
      const grewUntilRef = react.useRef(new Map());
      const grewAlive = (g) => {
        const now = Date.now();
        const before = Number(prevSizes.get(g.key) ?? 0);
        if (before < 2 && g.rows.length >= 2) grewUntilRef.current.set(g.key, now + 420);
        const until = grewUntilRef.current.get(g.key);
        if (until === undefined) return false;
        if (until <= now) { grewUntilRef.current.delete(g.key); return false; }
        return true;
      };
      const grewIntoGroup = (g) => seededRef.current === true && prevSizes instanceof Map
        && grewAlive(g);

      const toggleGroup = react.useCallback((key) => {
        setCollapsedGroups((prev) => ({ ...prev, [key]: prev[key] !== true }));
      }, []);
      // ─── 明细区自绘滚动条（2026-11-28 用户：「滚动条往右移两格 并且滚动条显示出来的
      // 时候 需要淡出」→「展开时需要淡出动画 而不是不滑动的时候 消失的动画 不滑动的时候
      // 一直显示 只有不需要显示滚动条的时候才不显示」）────────────────────────────
      // 口径：**需要滚动就一直显示**，不滚动（鼠标停手）也不隐藏；
      // 只在「内容不够长、根本不需要滚动」时淡出。淡入淡出都交给 opacity 的 transition，
      // 挂 / 摘 --on 即可，**不要用定时器**（早期版本 900ms 自动隐藏，被上面那句否掉）。
      // ⚠️ **故意不用 ref 拿 DOM** —— DSH 的 jsx 工厂不会把 ref 赋成 DOM 引用（踩过），
      // 元素一律从事件里取 `event.currentTarget`，取到一次就存进 scrollEl 供后续复用。
      const [scrollBar, setScrollBar] = react.useState(null);
      const scrollEl = react.useRef(null);
      // 上一次托管的滚动区高度 / CSS 里的上限（只读一次，别每次滚动都 getComputedStyle）。
      const scrollBoxHRef = react.useRef(0);
      const scrollCapRef = react.useRef(0);
      // 有没有分组正展开着 / 「收起布局」下的明细区高度（见下面 syncScrollBar 里的冻结逻辑）。
      const anyOpenRef = react.useRef(false);
      const prevOpenRef = react.useRef(false);
      const settlingRef = react.useRef(false);
      const frozenHRef = react.useRef(0);
      const syncScrollBar = react.useCallback((el) => {
        if (el !== undefined && el !== null) scrollEl.current = el;
        // 面板刚打开 / 展开分组时没有任何鼠标事件，也就没有任何一个入口把元素塞进来。
        // 缓存的那个可能已经随面板卸载（关掉再打开就是新节点），用 isConnected 判活，
        // 死的就按类名重查一次 —— 只查一个元素、只读 scrollHeight，不写任何属性。
        let node = scrollEl.current;
        if (node === null || node.isConnected !== true) {
          node = typeof document !== "undefined"
            ? document.querySelector(".balance-pop__scroll")
            : null;
          scrollEl.current = node;
        }
        if (node === null) return;
        // ⚠️⚠️ 内容高必须量**里面那个 grid**，不能量 node.scrollHeight
        // （2026-11-28 用户：「图3收起后窗口就固定在这个高度了 我得重新点开使用明细才可以」）。
        // scrollHeight 的下限就是 clientHeight —— 一旦上面这个 height 被设成展开时的高度，
        // 内容缩回去之后 scrollHeight 仍然报那个高度 → 算出来的目标值永远等于自己 →
        // 高度锁死、再也降不下来，只能等面板重开（内联 height 随节点一起没了）。
        // grid 是滚动区的直接子元素，高度只由内容决定，跟外面这层 height 无关。
        const inner = node.firstElementChild;
        const innerH = inner !== null && inner !== undefined && typeof inner.offsetHeight === "number"
          ? inner.offsetHeight
          : 0;
        const total = innerH > 0 ? innerH : node.scrollHeight;
        // ─── 高度托管（2026-11-28 用户：「未展开和展开时 窗口高度会跳动」）───────
        // 滚动区原本是「内容多高就多高、超过上限才封顶」，而展开分组的高度是 .24s
        // 逐帧长的 —— 跨过上限那一帧会突然从「内容高」跳到上限，整个浮窗跟着跳一下。
        // 现在把高度交给这里：目标 = min(内容高, CSS 上限)，配合 CSS 的 height 过渡，
        // 变高变矮都平滑。上限从 getComputedStyle 读，不硬编码（那个 302 以后还会改）。
        if (scrollCapRef.current === 0) {
          const cs = typeof window !== "undefined" ? window.getComputedStyle(node) : null;
          scrollCapRef.current = (cs && parseFloat(cs.maxHeight)) || 302;
        }
        // ⚠️⚠️ **展开分组时高度冻结**（2026-11-28 用户：「还是有」—— 原本 6 行 278px，
        // 展开后变 7 行，明细区一路涨到上限 302px，浮窗跟着长高 24px）。
        // 用户的诉求是「未展开和展开时 窗口高度不动」，而不动的前提是：
        // 明细区高度只跟「收起布局的内容高」有关，跟有没有展开、展开了几行**无关**。
        // 所以展开期间一律沿用冻结值（内容多了就在里面滚），收起态才重新量、重新冻结。
        // 这样还有一个好处：完全不依赖行高到底是 43 还是 47px。
        // ⚠️ 展开 / 收起的那 .24s 里一律沿用当前高度（settlingRef），等 transitionEnd
        // 收尾时再重算 —— 否则收起的第一拍读到的是「还没缩完」的内容高，会先把高度
        // 顶到上限、再缩回去，看着就是闪一下。
        let boxH = scrollBoxHRef.current;
        if (settlingRef.current !== true) {
          if (anyOpenRef.current === true && frozenHRef.current > 0) {
            boxH = frozenHRef.current;
          } else {
            boxH = Math.min(total, scrollCapRef.current);
            if (anyOpenRef.current !== true || frozenHRef.current === 0) frozenHRef.current = boxH;
          }
        }
        if (scrollBoxHRef.current !== boxH) {
          scrollBoxHRef.current = boxH;
          node.style.height = boxH + "px";
        }
        // 设完 height 再读 clientHeight（这一读会把布局刷出来）。
        const view = node.clientHeight;
        if (total <= view + 1) {
          // 不需要滚动：只摘 --on 让它淡出，尺寸留着（下次溢出可直接复用）
          setScrollBar((prev) => (prev === null || prev.on !== true ? prev : { ...prev, on: false }));
          return;
        }
        const span = total - view;
        const h = Math.max(20, Math.round((view * view) / total));
        const top = Math.round((node.scrollTop / span) * (view - h));
        // 位置没变就返回原对象，免得滚动时把整块明细重渲染一遍
        setScrollBar((prev) =>
          prev !== null && prev.on === true && prev.h === h && prev.top === top
            ? prev
            : { h, top, on: true });
      }, []);
      // 展开 / 收起分组会改变内容高度，但鼠标没动 → 这里补一次（没有元素就静默跳过）。
      // ⚠️ 依赖用 `rows.length` 而不是 `rows` —— rows 是 useMemo 出来的数组，轮询每回一次
      // 都是新引用，用它会每 5 秒让滚动条重算一遍。
      react.useEffect(() => {
        // 先把「当前有没有展开的分组」同步给 syncScrollBar —— 它是 useCallback([])，
        // 读不到 state，只能走 ref。这个判断必须在调用之前，否则冻结逻辑会看上一拍的值。
        // ⚠️ 语义别搞反：collapsedGroups 记的是「被点过、**收起**」的组
        // （{ [父级目录名]: true }，没记过的组天然是展开的）。所以「有组展开」
        // = 存在一个多会话组，它**不在**这张表里。按 === true 判会正好反过来。
        const collapsed = collapsedGroups === null || collapsedGroups === undefined ? {} : collapsedGroups;
        let open = false;
        for (let i = 0; i < groups.length; i += 1) {
          const g = groups[i];
          if (g.rows.length > 1 && collapsed[g.key] !== true) {
            open = true;
            break;
          }
        }
        // 只有「展开态真的变了」才进入暂缓更新；普通轮询（新会话加入 / 金额跳动）
        // 必须照常更新，否则明细区就永远不会跟着数据长高了。
        // ⚠️ 只暂缓「展开 → 收起」这一下：展开方向不需要等（走冻结分支，高度本来就不动），
        // 而首次渲染若刚好带着展开的组，把 settling 设成 true 会让它永远等不到 transitionEnd
        // （首次渲染没有高度过渡），高度就此再也不会被托管。
        settlingRef.current = prevOpenRef.current === true && open === false;
        prevOpenRef.current = open;
        anyOpenRef.current = open;
        syncScrollBar(null);
      }, [syncScrollBar, collapsedGroups, rows.length]);
      // ─── 行的悬停提示（自绘，不用原生 title）──────────────────────────────
      // 会话行悬停显示**完整标题 + 会话 ID**（2026-11-27 用户：「我说的小浮窗是
      // 鼠标悬停时显示的码」—— 就是那个 UUID）；「插件同步 / 网页工具」悬停显示口径解释。
      // 位置放在行**下方**、左对齐再夹进视口：行宽就是整个面板，居中对齐会把提示
      // 甩到面板正中、跟鼠标离得很远。快到窗口底部时翻到行的上方。
      const [rowTip, setRowTip] = react.useState(null);
      // 悬停 1.5 秒才显示（2026-11-28 用户：「这个悬停显示 添加一个计时 放置超过1.5s才显示」）。
      // 快速划过一整列行时不该逐个弹提示 —— 那些 UUID / 口径说明都是"想细看才要"的信息。
      const rowTipTimer = react.useRef(null);
      const showRowTip = react.useCallback((event, title, sub) => {
        const el = event && event.currentTarget;
        if (el == null || typeof el.getBoundingClientRect !== "function") return;
        if (rowTipTimer.current != null) clearTimeout(rowTipTimer.current);
        rowTipTimer.current = setTimeout(() => {
          rowTipTimer.current = null;
          // ⚠️ 矩形要**在定时器回调里重新量**：1.5 秒里面板可能已经滚动 / 重排，
          // 拿挂载那一刻的坐标会把提示放到别处去。元素已经不在文档里就干脆不显示。
          if (typeof el.getBoundingClientRect !== "function") return;
          const r = el.getBoundingClientRect();
          if (!(r.width > 0 && r.height > 0)) return;
          const vw0 = typeof window === "undefined" ? 1200 : window.innerWidth;
          const vh0 = typeof window === "undefined" ? 800 : window.innerHeight;
          const above = r.bottom + 6 > vh0 - 56;
          setRowTip({
            title,
            sub: sub || "",
            above,
            top: above ? Math.max(8, r.top - 6) : r.bottom + 6,
            left: Math.max(8, Math.min(vw0 - 348, r.left)),
          });
        }, ROW_TIP_DELAY_MS);
      }, []);
      const hideRowTip = react.useCallback(() => {
        // 移开就取消 —— 计时是从"进入"算的，划过不算停留。
        if (rowTipTimer.current != null) {
          clearTimeout(rowTipTimer.current);
          rowTipTimer.current = null;
        }
        setRowTip(null);
      }, []);
      // 父级（会话所在的项目目录）：服务端给 `{ [会话键]: { key, label } }`。
      // 取不到就整表平铺 —— 分组只是展示，缺信息不该影响金额。
      const parents = today && today.sessionParents && typeof today.sessionParents === "object"
        ? today.sessionParents
        : {};
      /** 按父级归组，并保持「金额降序」这个原有次序：组的次序 = 组内最贵那条的次序。 */
      const groups = react.useMemo(() => {
        const list = [];
        const byKey = new Map();
        for (const r of rows) {
          const p = parents[r.id];
          // ⚠️ 拿不到父级的会话**各自成组**（key 带上自己的 id），不能都塞进同一个 "" 组：
          // 不然两个无主会话会被当成「同一父级」收进一个折叠栏里，那个栏的名字还没法起。
          const key = p != null && typeof p.key === "string" && p.key !== "" ? p.key : "?" + r.id;
          // ⚠️ 但**归组**按显示名走，不按上面这个 key（2026-11-28 用户：
          // 「怎么同一个父级的合并怎么还有延迟」）。
          // 服务端的 sessionParents 在增量路径上从基线继承，重启后第一份基线还是
          // 老的目录名 key，而这一拍新算出来的已经是 ws:<路径> —— 同一个项目下
          // 一条用新 key、一条用旧 key，就被拆成两格：一格是 2 会话的组头，
          // 另一格平铺成单行（截图里 crad 那两条就是这样分家的）。
          // 显示名两边一致（现在都是工作区标题），按它归组天然不受 key 形态影响；
          // 没有父级的会话仍按 id 各自成组 —— 见上面 key 那行的兜底。
          const groupKey = p != null && typeof p.label === "string" && p.label !== "" ? "L:" + p.label : key;
          let g = byKey.get(groupKey);
          if (g === undefined) {
            g = {
              // 归组键，不是某一条会话的 key：组内第一条换了也不会让折叠状态 / 动画错位
              key: groupKey,
              label: p != null && typeof p.label === "string" ? p.label : "",
              rows: [],
              cost: 0,
            };
            byKey.set(groupKey, g);
            list.push(g);
          }
          g.rows.push(r);
          g.cost += r.cost;
        }
        // 父级显示名去重（2026-11-28 用户：「这俩格对话怎么名称一样 有问题」）。
        // 服务端的 label 只取项目路径的**尾段**（projectLabel），不同路径下同名的项目
        // 就会显示成一模一样的两格 —— 金额不同、名字一样，看着像重复记账。
        // 重名的补上一层父目录（Plugins/Client），仍重的加序号。
        // 只改显示用的 label，key 一律不动：flip / 展开集合 / 行数快照全靠 key。
        const labelCount = new Map();
        for (const g of list) labelCount.set(g.label, (labelCount.get(g.label) || 0) + 1);
        const labelUsed = new Map();
        for (const g of list) {
          if ((labelCount.get(g.label) || 0) < 2) continue;
          // key 现在两种形态：老的目录压平名，或者服务端给的 ws:<绝对路径>。
          const segs = String(g.key)
            .replace(/^ws:/, "")
            .replace(/^[LP]:/, "")
            .replace(/^--/, "").replace(/--$/, "")
            .replace(/~([0-9A-Fa-f]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
            .split(/[\\/-]/).map((x) => x.trim()).filter((x) => x !== "");
          const tail = segs.slice(-2).join("/");
          let name = tail !== "" ? tail : g.label;
          const seen = (labelUsed.get(name) || 0) + 1;
          labelUsed.set(name, seen);
          if (seen > 1) name = name + " (" + seen + ")";
          g.label = name;
        }
        return list;
      }, [rows, parents]);
      // ⚠️ 这个 effect 必须写在 rows / groups 两个 useMemo **之后**：依赖数组是在渲染期求值的，
      // 提前引用会撞 TDZ（Cannot access 'groups' before initialization）。
      usePrePaintEffect(() => {
        if (seededRef.current !== true && rows.length > 0) seededRef.current = true;
        const nextIds = new Set(knownIdsRef.current instanceof Set ? knownIdsRef.current : []);
        for (const r of rows) nextIds.add(r.id);
        knownIdsRef.current = nextIds;
        const nextSizes = new Map();
        for (const g of groups) nextSizes.set(g.key, g.rows.length);
        groupSizesRef.current = nextSizes;
      }, [rows, groups]);

      // ─── 排名变化时的行位移（2026-11-28）────────────────────────────────────
      // 用户：「重新排序时 只动对应的对话 动画卡BUG了」。
      // ⚠️⚠️ 上一版是读 DOM 的 FLIP（给行挂 data-row-id 再 getBoundingClientRect），
      // 现场结果是**整片行的文字全没了、只剩空气泡**。不碰 DOM 才是对的：
      // 明细是两列等行高的网格，位移量可以直接算出来 ——
      //   行号 = floor(下标 / 2)，列号 = 下标 % 2，一行高 51px（47 + 4，见 grows 那节）。
      // 于是「第 5 名升到第 3 名」= 上移一行 = -51px，不需要量任何东西。
      // 现在全程只有 React state + inline style，行的渲染没有被碰过。
      //
      // 三条判据，缺一条就会「整片乱动」：
      //   ① 只有**消耗量变大**的那一条才动（金额没变的哪怕被挤开也不动）；
      //   ② 只在**同一列内**上下移动时才动（换列要同时横跳半格，看着像飞）；
      //   ③ 有任何分组是展开状态就整轮不动 —— 那时行高不是 51，算出来的位移是错的。
      const flipPrevRef = react.useRef(null);
      const flipAltRef = react.useRef(0);
      const flipSigRef = react.useRef("");
      const rowStepRef = react.useRef(0);
      const [flipMap, setFlipMap] = react.useState(null);
      // 一行连 gap 的步长。**实测**，不写死 51 —— 行高这几轮被调过，写死会滑不到位再跳。
      // 只量一次、量到就缓存；量不到才退回 51（47 + 4）。
      const rowStepOf = () => {
        if (rowStepRef.current > 0) return rowStepRef.current;
        try {
          const el = typeof document !== "undefined" ? document.querySelector(".balance-pop__row") : null;
          if (el !== null && el.offsetHeight > 0) {
            const gap = parseFloat(window.getComputedStyle(el.parentNode || el).rowGap);
            rowStepRef.current = el.offsetHeight + (Number.isFinite(gap) ? gap : 4);
          }
        } catch { /* 量不到就用兜底值 */ }
        return rowStepRef.current > 0 ? rowStepRef.current : 51;
      };
      // 一列连列间距的步长（换列时横移用）。两列是 flex:1 1 0 + gap，
      // 所以列距 = (容器宽 + gap) / 2，只量容器一次就够，不用逐个量。
      // 量不到（面板没布局 / 单列模式）就返回 0，那时只做纵向滑块，不横跳。
      const colStepRef = react.useRef(0);
      const colStepOf = () => {
        if (colStepRef.current > 0) return colStepRef.current;
        try {
          const el = typeof document !== "undefined" ? document.querySelector(".balance-pop__cols") : null;
          if (el !== null && el.offsetWidth > 200) {
            const gap = parseFloat(window.getComputedStyle(el).columnGap);
            const g = Number.isFinite(gap) ? gap : 10;
            colStepRef.current = (el.offsetWidth + g) / 2;
          }
        } catch { /* 量不到就只做纵向 */ }
        return colStepRef.current;
      };
      usePrePaintEffect(() => {
        const layout = [];
        let sig = "";
        for (let i = 0; i < groups.length; i += 1) {
          const g = groups[i];
          const grouped = g.rows.length > 1;
          if (grouped) sig += collapsedGroups[g.key] === true ? "0" : "1";
          let cost = 0;
          for (const r of g.rows) cost += Number(r.cost) || 0;
          layout.push({
            key: grouped ? "g:" + g.key : g.rows[0].id,
            col: i % 2,
            row: Math.floor(i / 2),
            cost,
          });
        }
        const prev = flipPrevRef.current;
        flipPrevRef.current = layout;
        // 展开 / 收起那一轮不播：那时行是「被抽屉顶着往下走」的，grows 自己已经在做
        // 高度动画，再叠一层位移就打架。判据是「展开集合这一轮变没变」，**不是**
        // 「有没有组展开着」—— 后者在默认全展开的面板上恒为真，等于永远不播
        // （2026-11-28 用户：「顺序发生变化时的动画怎么没有」就是这么来的）。
        if (sig !== flipSigRef.current) {
          flipSigRef.current = sig;
          setFlipMap(null);
          return;
        }
        if (prev == null) {
          setFlipMap(null);
          return;
        }
        const step = rowStepOf();
        const cstep = colStepOf();
        const prevBy = new Map(prev.map((x) => [x.key, x]));
        const next = {};
        let any = false;
        for (const it of layout) {
          const was = prevBy.get(it.key);
          // 换列也要动（2026-11-28 用户：「怎么对话自动按大小排序时 没动画」）。
          // 两列是 row-major 填充，排序一变几乎必然换列 —— 原来「换列不播」等于把
          // 绝大多数排序变化都筛掉了，看起来就是「排序没有动画」。
          // 现在横移一整列（dx）配纵向（dy），观感就是行斜着滑到新位子。
          // 量不到列距（单列模式 / 面板没布局）时才退回「只做纵向、跨列不播」。
          if (was == null || (was.col === it.col && was.row === it.row)) continue;
          if (was.col !== it.col && cstep <= 0) continue;
          const dy = (was.row - it.row) * step;
          const dx = (was.col - it.col) * cstep;
          if (Math.abs(dy) < 2 && Math.abs(dx) < 2) continue;
          flipAltRef.current = flipAltRef.current === 0 ? 1 : 0;
          next[it.key] = { dx, dy, alt: flipAltRef.current };
          any = true;
        }
        setFlipMap(any ? next : null);
      }, [groups, collapsedGroups]);
      // 行 / 组头的内联样式：只有这一轮该动的那个才有，其余返回 undefined（不写 style）。
      const flipStyle = (key) => {
        if (flipMap == null) return void 0;
        const hit = flipMap[key];
        if (hit == null) return void 0;
        return {
          "--flip-dx": (hit.dx || 0) + "px",
          "--flip-dy": hit.dy + "px",
          animation: (hit.alt === 1 ? "balance-pop-row-move2" : "balance-pop-row-move")
            + " .34s cubic-bezier(.4,0,.2,1)",
        };
      };
      /** 一条会话行。nested=true 时缩进，挂在组头下面。 */
      // enter：这一行是首次渲染之后才出现的（新对话今天第一次花钱 / 新计费项出现），
      // 挂入场动画 + 数字从零滚（2026-11-28 用户：「当有新对话消耗加进来时 也需要加入动画」）。
      const sessionRow = (r, nested, enter) => jsx.jsxs("div", {
        className: "balance-pop__row" + (nested === true ? " balance-pop__row--nested" : "")
          + (enter === true ? " balance-pop__row--enter" : ""),
        style: flipStyle(r.id),
        // 悬停给完整标题 + 会话 ID：标题在行内被 ellipsis 截掉时，这里是唯一看全的地方
        onMouseEnter: (event) => showRowTip(event, r.title, r.id),
        onMouseLeave: hideRowTip,
        children: [
          jsx.jsx("span", { className: "balance-pop__swatch" }),
          jsx.jsx("span", { className: "balance-pop__name", children: r.title }),
          jsx.jsx("span", {
            className: "balance-pop__meta",
            children: jsx.jsx(PopRoll, { text: popTokens(r.tokens), enter: enter === true }),
          }),
          jsx.jsx("span", {
            className: "balance-pop__amount",
            children: jsx.jsx(PopRoll, { text: popMoney(r.cost), enter: enter === true }),
          }),
        ],
      }, r.id);
      // **没有兄弟就不画下拉框**（2026-11-28 用户：「没有同一个对话的就不要显示下拉框」）。
      // 组头存在的唯一意义是"把同一父级下的多条会话收起来"，只有一条时它没有任何可收的
      // 东西 —— 那个三角点开也只有自己，纯属噪音。所以单会话一律平铺，**不管有没有父级**。
      // ⚠️ 中间试过"有父级就出组头"（因为用户先问过「父级呢」），结果是单会话外面白套一层
      // 壳、还得点一下才能看到那一行自己的金额。父级信息不值得用一次点击去换。
      // 判据只有 rows.length，别再加 label 之类的附加条件。
      const groupNodes = groups.map((g) => {
        if (g.rows.length <= 1) return sessionRow(g.rows[0], false, isNewSession(g.rows[0].id));
        // 默认**收起**（2026-11-28 用户：「默认收起状态 跟单会话一样显示」）。
        // 点开后在**同一个格子里**往下展开，不横跨两列。
        const open = collapsedGroups[g.key] === true;
        return jsx.jsxs("div", {
          className: "balance-pop__grid balance-pop__grid--cell" +
            (open ? " balance-pop__grid--cell--open" : ""),
          children: [
            // 组头挂 --row（**不带 --full**）：跟会话行共用两行式子网格，
            // 箭头顶在色块那一列，所以收起时它跟旁边的单会话同一高度、同一骨架。
            jsx.jsxs("div", {
              className: "balance-pop__row balance-pop__group" +
                (open ? " balance-pop__group--open" : "") +
                (grewIntoGroup(g) ? " balance-pop__group--grew" : ""),
              style: flipStyle("g:" + g.key),
              role: "button",
              tabIndex: 0,
              onClick: () => toggleGroup(g.key),
              onKeyDown: (e) => {
                if (e && (e.key === "Enter" || e.key === " ")) {
                  if (typeof e.preventDefault === "function") e.preventDefault();
                  toggleGroup(g.key);
                }
              },
              children: [
                // 组头第 1 列是展开三角（2026-11-28 用户：「是前面这个改成三角形」）。
                // 会话行那里是圆角矩形色块，只有组头这一格用三角。
                // 刚由「单会话」升级成「组头 + 子行」的那一组，三角从竖着的蓝色胶囊摊开
                // （2026-11-28 用户：「从胶囊变到三角形 然后就行了」）—— 结构变化就靠这一下交代，
                // 原来那行不再重播入场。
                jsx.jsx("span", {
                  className: "balance-pop__group-caret" + (grewIntoGroup(g) ? " balance-pop__group-caret--morph" : ""),
                }),
                jsx.jsx("span", {
                  className: "balance-pop__name",
                  children: g.label !== "" ? g.label : t("其他会话"),
                }),
                jsx.jsx("span", {
                  className: "balance-pop__meta",
                  children: jsx.jsx(PopRoll, { text: g.rows.length + t(" 个会话") }),
                }),
                jsx.jsx("span", {
                  className: "balance-pop__amount",
                  children: jsx.jsx(PopRoll, { text: popMoney(g.cost) }),
                }),
              ],
            }),
            // 子会话靠外层 grid-template-rows 0fr → 1fr 做高度过渡
            // （2026-11-28 用户：「展开导致小浮窗变高时 能不能添加动画 当前窗口变高太生硬了」）。
            // ⚠️ **不能写回条件渲染**（open 为假就直接返回 null）：那样收起的那一帧子行
            // 会被从 DOM 里删掉，高度直接归零 —— 过渡连起点都没有，照样是硬跳。
            // ⚠️ 内层必须带 balance-pop__grid（并覆盖成单列）：行内 swatch / name / meta /
            // amount 的四段子网格靠 `.grid > .row:not(--full) > …` 的**直接子选择器**画，
            // 丢了那个类会静默退回 flex（跟 --cell / --col 那两处是同一个坑，不报错）。
            jsx.jsx("div", {
              className: "balance-pop__grows" + (open ? " balance-pop__grows--open" : ""),
              style: { height: open ? g.rows.length * 51 + 2 + "px" : "0px" },
              
              children: jsx.jsx("div", {
                className: "balance-pop__grows-inner balance-pop__grid",
                children: g.rows.map((r) => sessionRow(r, true, isNewSession(r.id))),
              }),
            }, "__grows"),
          ],
        }, "g:" + g.key);
      });
      const pluginCost = Number(today && today.pluginCost) || 0;
      const pluginCalls = Number(today && today.pluginCalls) || 0;
      // 网页工具费：同样不在任何会话账上。不单列的话「合计 − 会话 − 同步」会剩一截
      // 没头没尾的差额，看起来就像数据没刷新（2026-11-27 用户：「怎么显示有延迟」）。
      const webCost = Number(today && today.webToolCost) || 0;
      const webCalls = (Number(today && today.webSearchCalls) || 0) + (Number(today && today.webFetchCalls) || 0);
      const total = Number(today && today.cost) || 0;
      // 括号里那截「（会话 ¥a + 同步 ¥b + 工具 ¥c）」2026-11-28 用户要求去掉：
      // 「括号内容不需要显示」—— 合计已经能对上右侧每行的账，拆项反而啰嗦。
      // 副标题里的数字也走逐位滚动，所以不能拼成一整串（buildRollCells 只切开头那段数字，
      // 拼起来的话只有「N 个会话」的 N 会滚、金额退化成静态 tail）。
      const subtitle = [
        jsx.jsx("span", { key: "sn", children: jsx.jsx(PopRoll, { text: String(rows.length) }) }),
        jsx.jsx("span", { key: "st", children: t(" 个会话 · 合计 ") }),
        jsx.jsx("span", { key: "sm", children: jsx.jsx(PopRoll, { text: popMoney(total) }) }),
      ];
      // 两条整行计费项也并进同一套格子（2026-11-28 用户：「现在这个不需要显示在最下面了」）。
      // 它们原来带 --full 整行横跨、固定压在列表末尾收尾；现在跟会话行一样只占一格，
      // 走同一套两行式子网格（色块 / 名称 / 次数 + 金额），不再单独占一条整行。
      const billingNodes = [];
      if (webCost > 1e-9) {
        billingNodes.push({ cost: webCost, node: jsx.jsxs("div", {
          // ⚠️ 计费项**不播入场动画**（2026-11-28 用户：「打开浮窗时 插件的动画还在」）。
          // 它们的两列位置由「按金额降序后的下标奇偶」决定，金额一动就可能从右列换到左列 ——
          // 换了父容器，React 就当它重新挂载，于是每次打开浮窗都补播一次淡入 + 数字从零滚。
          // 会话行可以用「id 第一次出现」挡住重播，计费项没有 id、也不该有入场语义，直接不播。
          className: "balance-pop__row",
          // 原来这里也有原生 title（解释按次计费），同一天被删干净了；现在改自绘提示。
          onMouseEnter: (event) => showRowTip(event, t("网页工具"),
            t("网页搜索 / 网页抓取按次计费，¥0.005 / 次，不乘峰谷倍率")),
          onMouseLeave: hideRowTip,
          children: [
            jsx.jsx("span", { className: "balance-pop__swatch balance-pop__swatch--web" }),
            jsx.jsx("span", { className: "balance-pop__name", children: t("网页工具") }),
            jsx.jsx("span", {
              className: "balance-pop__meta",
              children: jsx.jsx(PopRoll, { text: webCalls + t(" 次") }),
            }),
            jsx.jsx("span", {
              className: "balance-pop__amount",
              children: jsx.jsx(PopRoll, { text: popMoney(webCost) }),
            }),
          ],
        }, "__web") });
      }
      if (pluginCost > 0) {
        billingNodes.push({ cost: pluginCost, node: jsx.jsxs("div", {
          className: "balance-pop__row",
          // 「N 次」是**模型调用次数**，不是「你点了几次同步」（2026-11-27 用户：
          // 「为什么我点一次同步它算两次」）。节假日同步按年份循环，补几年就调几次模型：
          // 11 月之后要补「今年 + 明年」两年 → 点一次 = 2 次调用 = 2 笔 token。
          // 价格同步是一次抓取 + 最多一次模型解析，所以通常只记 1 次。
          // ⚠️ 这段解释原来在**原生 title** 里（灰框、不跟主题），2026-11-27 先被删干净、
          // 用户随即报「这个小浮窗直接不显示了」—— 现在改成自绘提示（showRowTip）。
          onMouseEnter: (event) => showRowTip(event, t("插件同步"),
            t("「N 次」是模型调用次数：节假日按年份逐年调模型，11 月前后要补今年 + 明年，点一次会记 2 次")),
          onMouseLeave: hideRowTip,
          children: [
            jsx.jsx("span", { className: "balance-pop__swatch balance-pop__swatch--plugin" }),
            jsx.jsx("span", { className: "balance-pop__name", children: t("插件同步") }),
            jsx.jsx("span", {
              className: "balance-pop__meta",
              children: jsx.jsx(PopRoll, { text: pluginCalls + t(" 次调用") }),
            }),
            jsx.jsx("span", {
              className: "balance-pop__amount",
              children: jsx.jsx(PopRoll, { text: popMoney(pluginCost) }),
            }),
          ],
        }, "__plugin") });
      }
      // 三条计费来源**一起按金额降序排**（2026-11-28 用户：「也正常排序」）——
      // 会话组 / 单会话原本就按 cost 降序（见上面 rows 的 list.sort），
      // 两条计费项以前直接追加在末尾，不管金额大小都排在最后。
      // groups 是按 rows 顺序累加出来的，跟 groupNodes 下标一一对应。
      const ranked = groupNodes.map((node, i) => ({
        node,
        cost: groups[i] ? Number(groups[i].cost) || 0 : 0,
      }));
      billingNodes.forEach((b) => ranked.push(b));
      ranked.sort((a, b) => b.cost - a.cost);
      const allNodes = ranked.map((it) => it.node);
      // 两列各自往下堆（2026-11-28 用户：「展开的时候 不要留空白」）：
      // 两列自动流会让同一行的两格共享行高，一格展开就把旁边那格底下顶出一大块空白。
      // 改成第 0/2/4… 项进左列、第 1/3/5… 项进右列，视觉顺序不变，两列高度互不影响；
      // 只有一项时不分列，走 --one 那条满宽紧凑样式。
      const columnPairs = allNodes.length <= 1
        ? null
        : [0, 1].map((col) => jsx.jsx("div", {
            className: "balance-pop__grid balance-pop__grid--col",
            children: allNodes.filter((_, i) => i % 2 === col),
          }, "__col" + col));
      // ⚠️ 三个条件都要判：只有网页工具费、没有会话也没有插件同步的那天，
      // 原来会掉进「今天还没有消耗」的空态，把刚并进格子的那条也一起吞掉。
      const body = rows.length === 0 && pluginCost <= 0 && webCost <= 1e-9
        ? jsx.jsx("div", { className: "balance-pop__empty", children: t("今天还没有消耗") })
        : jsx.jsxs("div", {
            // ⚠️ 2026-11-27 用户：「每行显示两个」—— 会话行改成**两列网格**，一屏能多看几条。
            // 只有「单会话、无组头」的裸会话行才占一格；两条计费项现在也各占一格
            // （2026-11-28 用户：「现在这个不需要显示在最下面了」）。
            // `--one`：今天只有一条会话时让它独占整行，别留半格空白。
            // 分列时外层走 --cols（纵向 flex），只有一项时保持原来的单列 --one。
            className: "balance-pop__grid"
              + (columnPairs === null ? " balance-pop__grid--one" : " balance-pop__grid--cols"),
            // ⚠️ 会话行本身用上面的 `sessionRow()` 生成，别在 JSX 里再内联一份 ——
            // 两处渲染同一个行结构，改一处漏一处的坑踩过。
            children: columnPairs === null
              ? allNodes
              : jsx.jsx("div", { className: "balance-pop__cols", children: columnPairs }),
          });
      // 悬停提示挂 portal：面板 overflow:hidden，贴行下方渲染会被裁掉。
      // createPortal 不是 hook，放在 early return 之前之后都安全。
      const rowTipNode = rowTip === null || typeof document === "undefined"
        ? null
        : createPortal(jsx.jsx("div", {
            className: "balance-pop__code-tip" + (rowTip.above ? " balance-pop__code-tip--above" : ""),
            style: { top: rowTip.top + "px", left: rowTip.left + "px" },
            role: "tooltip",
            children: [
              jsx.jsx("span", { className: "balance-pop__code-tip-title", children: rowTip.title }),
              rowTip.sub !== ""
                ? jsx.jsx("span", { className: "balance-pop__code-tip-sub", children: rowTip.sub })
                : null,
            ],
          }), document.body);
      // bare：只给内容，不套弹窗壳 —— 合并进「今日消耗时间线」那个面板时用
      // （2026-11-27 用户：「这两个浮窗合并吧 然后这两个选中改成整体」）。
      // ⚠️ 必须排在 useMemo 之后：这里 early return，hook 一条都不能漏在前面。
      // ⚠️ bare 模式也要渲染 subtitle：它写的是「N 个会话 · 合计 ¥x」。
      // 少了这一行，用户只会看到累计 ¥2.1399 而明细只加到 ¥2.1250，看着就像
      // 「插件同步的数据没跟上」（2026-11-27 用户：「这个插件同步的怎么显示有延迟」）。
      // 括号里原先的拆项（会话 + 同步 + 工具）2026-11-28 已按用户要求去掉。
      if (bare === true) {
        return jsx.jsxs("div", {
          // flex 列 + min-height:0：由里面的 .balance-pop__scroll 收缩并滚动。
          className: "balance-pop__breakdown",
          children: [
            subtitle
              ? jsx.jsx("p", {
                  className: "balance-pop__sub balance-pop__sub--inline",
                  children: subtitle,
                })
              : null,
            // 高度上限落在这一层、超了自己上下滚（2026-11-28 用户：「下方高度限制
            // 如果太多就用滚动掉进行上下滚动」）。⚠️ **只包 body，不包 subtitle** ——
            // 那行「N 个会话 · 合计…」是表头，跟着滚走就再也看不到总计了。
            // 外面再套一层 wrap 用来放自绘滚动条：条是 absolute，挂在 wrap 上才不会被
            // 滚动内容带着跑（挂在 scroll 里会跟着 scrollTop 平移）。
            jsx.jsxs("div", {
              className: "balance-pop__scrollwrap",
              children: [
                jsx.jsx("div", {
                  className: "balance-pop__scroll",

                  // 三个入口都取 currentTarget 现算：进入先给个提示、滚轮比 scroll 早一帧、
                  // scroll 负责滚动过程中的位置。没有 ref 可用，只能靠这些事件拿元素。
                  onMouseEnter: (event) => syncScrollBar(event.currentTarget),
                  onWheel: (event) => syncScrollBar(event.currentTarget),
                  onScroll: (event) => syncScrollBar(event.currentTarget),
                  // 展开 / 收起的 .24s 高度过渡结束时再算一次：effect 那一拍 DOM 还没长完，
                  // 「需不需要滚动」会判成不需要，条就一直不出来（2026-11-28 用户：
                  // 「展开第一时间不显示滚动条 我得滚动滚轮才显示」）。
                  onTransitionEnd: (event) => {
                    if (event.propertyName !== "height") return;
                    settlingRef.current = false;
                    syncScrollBar(null);
                  },
                  children: body,
                }, "__scroll"),
                // 条**一直挂着**（不按需 null），只有 --on 在切 ——
                // 否则「第一次溢出」是新建节点 + 直接 opacity:1，浏览器不会给过渡，
                // 看起来就是硬蹦出来，而不是淡入。
                jsx.jsx("div", {
                  className: "balance-pop__sbar"
                    + (scrollBar !== null && scrollBar.on === true ? " balance-pop__sbar--on" : ""),
                  children: jsx.jsx("div", {
                    className: "balance-pop__sbar-thumb",
                    style: {
                      height: (scrollBar === null ? 0 : scrollBar.h) + "px",
                      top: (scrollBar === null ? 0 : scrollBar.top) + "px",
                    },
                  }),
                }, "__sbar"),
              ],
            }),
            rowTipNode,
          ],
        });
      }
      return jsx.jsx(PopShell, {
        anchorRect,
        title: t("今日消耗明细"),
        subtitle,
        onClose,
        children: [body, rowTipNode],
      });
    }

    /** 今日余额时间线：从「今日起始余额」一路降到当前余额，按小时采样。
     *  起始余额 = 当前余额 + 今日已消耗（反推），所以曲线终点必然落在当前余额上。 */
    /** 今日**累计消耗**时间线：从 0 一路涨到此刻花了多少（2026-11-26 用户：
     *  「时间线改成消费的吧」）。原来是余额下降曲线，反推出的起点不够直观，
     *  而且要先知道余额才能画；改成累计消费后纵轴就是「今天花了多少钱」，自洽。
     *  ⚠️ 金额一律不放图里：小卡片里 SVG 会缩放，`text` 跟着缩，
     *  一长就挤成一团（用户截图「右上角数字被挡住了」）。金额全走 header 副标题。 */
    // 扫描动画只在**页面初始化**时播一次（2026-12-01 用户：「我说的是初始化的动画
    // 不是每次打开时的动画」）。放在组件外面：组件挂载/卸载（关掉浮窗再打开）不会重置它，
    // 只有刷新页面才会。原来用的是组件内的 useRef，一关一开就重播一遍 —— 那不是初始化动画，
    // 是每次打开都闪一遍。
    let scanPlayedThisLoad = false;
    // 扫描起点时间戳（模块级，页面生命周期内只设一次）。
    // 进度 = (Date.now() - scanStartAt) / DUR —— 只跟时间有关，
    // 所以 effect 怎么被 cleanup / 重跑，进度都不会往回跳。
    // 用 useRef 时它跟着组件实例走，浮窗一关一开就归零、绿点重新从左边开始。
    let scanStartAt = 0;
    // 时长决定「每帧跳多远」，这是丝滑度的关键（2026-12-01 用户：「感觉动画还是怪怪的
    // 感觉不是很丝滑」）。曲线只占约 288px，700ms 时最大单帧推进 3.85% ≈ 跳 11px，
    // 眼睛一定看成跳动 —— 提帧率救不了，因为问题在位移量本身。
    // 1050ms 把最大帧步压到 2.0% ≈ 5.6px，峰值/平均也从 1.66 降到 1.36。
    const SCAN_DUR_MS = 1150;
    // 进度公式只写一处：初值和每帧都调它，重挂时才接得上当前进度、
    // 不会先闪一帧空曲线再补上。
    // ⚠️ 进度曲线是**两段式**：前 65% 匀速推进，后 35% 二次缓出滑停。
    // 走过的弯路（都别再回去）：
    //   · 纯线性 —— 全程一样快，走到「此刻」硬停，像被切断；
    //   · 纯二次 —— t=0.5 就走 75%，前段猛冲，最后 10% 时间只挪 1%；
    //   · 「二次 70% + 线性 30%」混合 —— 前段冲到平均的 1.66 倍，末速还剩 50%，
    //     两头都不对（用户：「感觉动画还是怪怪的 感觉不是很丝滑」）；
    //   · 把混合降到 35% —— 麻利了，但减速感也没了（用户：「快到点的时候那种减速感呢」）。
    // 现在拆成两件事：**前段速度恒定**（不猛冲），**减速只发生在最后一段**；
    // 而且后段用**三次**缓出 —— 用户要的是「跟飞机降落归位一样 慢慢的归位」，
    // 也就是末段要长、要慢，二次还不够慢（末帧还有 0.49px）。
    // ⚠️ 不要试 n=4：末帧位移会掉到 0.00px，肉眼就是「卡住了」，不是「归位」。
    // 拐点处令 P0 = nK/(nK+1-K)，使前后两段在 K 点的速度严格相等 ——
    // 否则会出现一个速度折点，看起来就是「顿一下」。
    // 实测（n=3, K=0.65）：峰值/平均 1.29、半程 66.3%、末帧 0.05px。
    const SCAN_KNEE = 0.65;
    const SCAN_KNEE_POW = 3;
    const SCAN_KNEE_P0 = (SCAN_KNEE_POW * SCAN_KNEE) / (SCAN_KNEE_POW * SCAN_KNEE + (1 - SCAN_KNEE));
    const scanProgressAt = (now) => {
      if (scanStartAt === 0) return 0;
      const t = Math.min(1, Math.max(0, (now - scanStartAt) / SCAN_DUR_MS));
      if (t <= SCAN_KNEE) return (t / SCAN_KNEE) * SCAN_KNEE_P0;
      const s = (t - SCAN_KNEE) / (1 - SCAN_KNEE);
      return SCAN_KNEE_P0 + (1 - SCAN_KNEE_P0) * (1 - Math.pow(1 - s, SCAN_KNEE_POW));
    };

    function BalanceTimeline({ today, balance, onClose, anchorRect }) {
      // ⚠️ 所有 hook 必须排在任何一个 return 之前。
      // clipId 原来写在「!model.ok 早退」之后：首次渲染 today 还是 null 只跑 1 个 hook，
      // today 到位后变成 2 个 → React 抛 "Rendered more hooks than during the previous render"
      // → 整棵组件树挂掉，左下角余额胶囊直接消失（2026-11-26 用户：「bug了 左下角没了」）。
      const clipId = react.useMemo(() => "balance-pop-clip-" + Math.random().toString(36).slice(2, 9), []);
      // 填充渐变单独一个 id：和 clipId 共用会撞上，一个页面里同时开两张图时互相覆盖。
      const areaGradId = react.useMemo(() => "balance-pop-area-" + Math.random().toString(36).slice(2, 9), []);
      // 曲线描边另开一个：它要**不透明**，和填充那套 0.1 的 stopOpacity 不能共用一个渐变。
      const lineGradId = react.useMemo(() => "balance-pop-line-" + Math.random().toString(36).slice(2, 9), []);
      // 鼠标位置的悬停态：{ hour, acc, cost, label }。和 clipId 一样必须排在早退之前。
      const [hover, setHover] = react.useState(null);
      // 常显开关（2026-11-27 用户：「在这里添加一个小开关 是否要常显的功能」）。
      // ⚠️ 存 localStorage、不走插件设置文件：这是纯展示偏好，
      // 新版本覆盖安装、设置默认值重写都不会改变它（用户：
      // 「这个功能不跟随插件变动」）。默认开。
      // 胶囊上一次停在哪个小时：用来算归位动画的时长。
      // ⚠️ ref 必须和其他 hook 一起排在「if (!model.ok)」之前。
      // ⚠⚠ 初值只能是常量：这里离 nowHour（约 5180 行）还很远，
      // 写 nowHour 会撞 TDZ —— const 声明前引用直接 ReferenceError，
      // BalanceTimeline 一渲染就崩，整个下左角点不开（2026-11-27 用户：
      // 「现在完全点不开了」）。-1 = 还没定过位。
      const lastTipHourRef = react.useRef(-1);
      const [tipAlways, setTipAlwaysBase] = react.useState(() => {
        try { return localStorage.getItem("balance-tip-always") !== "0"; } catch { return true; }
      });
      const setTipAlways = react.useCallback(() => {
        setTipAlwaysBase((v) => {
          const next = !v;
          try { localStorage.setItem("balance-tip-always", next ? "1" : "0"); } catch { /* 私有模式下忽略 */ }
          return next;
        });
      }, []);
      // y 轴换档的缩放起点（上一档 / 这一档：¥1→¥2 是 .5，¥2→¥5 是 .4）。
      // ⚠️ 必须和 clipId / hover 一样排在 model.ok 早退**之前**：
      // 首次渲染 today 还是 null、只跑到早退，数据一到又多出这两个 hook，
      // React 会抛 Rendered more hooks than during the previous render，
      // 整个小窗连图表一起消失。这个坑已经踩过两次了。
      // ── 个人调试：时间加快，直接看挡位缩放动画──
      // 开关：控制台执行 localStorage.setItem("balance-debug-zoom", "1") 后刷新；
      // 关 回去用 removeItem。也认 window.__balanceDebugZoom = true。
      // 开了之后 y 轴上界每 1.6 秒在这几档之间跳，动画连着播，
      // 不用真等金额涨到跳档。不影响真实数据。
      const [debugTick, setDebugTick] = react.useState(0);
      const debugZoom = react.useMemo(() => {
        try {
          if (typeof window !== "undefined" && window.__balanceDebugZoom === true) return true;
          return localStorage.getItem("balance-debug-zoom") === "1";
        } catch { return false; }
      }, []);
      react.useEffect(() => {
        if (!debugZoom) return undefined;
        const t = setTimeout(() => setDebugTick((n) => n + 1), 1600);
        return () => clearTimeout(t);
      }, [debugZoom, debugTick]);
      const prevMaxYRef = react.useRef(0);
      react.useEffect(() => { prevMaxYRef.current = maxY; });
      const model0 = react.useMemo(() => {
        const hourly = Array.isArray(today && today.hourly) ? today.hourly : [];
        if (hourly.length === 0) {
          return {
            ok: false,
            reason: today == null ? t("正在加载今日数据…") : t("这一版服务端还没返回按小时的用量，重启 DSH 后可用"),
          };
        }
        // ⚠️ 不能拿数组下标当小时。buildHourlySlots 现在是铺满 24 格的密集数组，
        //    但快照里的旧数据不一定 —— 一律按 slot.hour 归位，缺的小时补 0。
        const byHour = new Array(24).fill(0);
        for (const slot of hourly) {
          const h = Number(slot && slot.hour);
          if (!Number.isInteger(h) || h < 0 || h > 23) continue;
          byHour[h] += Number(slot && slot.cost) || 0;
        }
        // 分钟级粒度（服务端 byStep）：钱**真正发生在哪一格**就落在哪一格。
        // 原来只有 hourly，只能把整小时的量平均摊成 12 段 —— 长时间没动、10:11 突然花一笔，
        // 摊完就成了「10:00 起匀速爬坡」，和事实不符
        // （2026-11-27 用户：「有的时候不用平摊 比如 我很长时间没用 但是在10:11分产生消耗
        //  就要指定在这个时间段」）。有 steps 就按它落位，没有才退回平摊。
        // ⚠️ 粒度**以服务端为准**（响应里的 `stepMin`），不写死。2026-11-27 服务端从 1 分钟
        // 改成 3 分钟（用户：「改成3分钟粒度吧 减轻性能开销」，折线点数 1441 → 481），
        // 但如果只刷新页面、没重启 DSH，服务端还是旧的 1 分钟 —— 写死 3 会让每一笔
        // 三倍错位（第 100 分钟的钱跑到第 300 分钟）。
        // ⚠️ 但**读不到也不能一律按 1 分钟**：服务端的快照路径（readTodaySnapshot）一度漏发
        // `stepMin`，于是 3 分钟粒度的 step 0~116 被当成「第 0~116 分钟」，
        // 5.8 小时的消耗全挤进前 1.95 小时 → 曲线陡升后拉成一条平线
        // （2026-11-27 用户：「好像在加载 导致全集在前面了」）。
        // 所以读不到就**反推**：拿 steps 按候选粒度铺开，跟 hourly 逐小时对账，取最吻合的那个。
        const stepMinRaw = Math.round(Number(today && today.stepMin));
        const rawSteps = (Array.isArray(today && today.steps) ? today.steps : [])
          .map((it) => ({ step: Math.floor(Number(it && it.step)), cost: Number(it && it.cost) || 0 }))
          .filter((r) => Number.isInteger(r.step) && r.step >= 0 && Math.abs(r.cost) >= 1e-12);
        const STEP_MIN = stepMinRaw > 0 && 1440 % stepMinRaw === 0
          ? stepMinRaw
          : inferStepMin(rawSteps, byHour);
        const STEPS_PER_HOUR = Math.round(60 / STEP_MIN);
        const STEPS = STEPS_PER_HOUR * 24;
        const stepCost = new Array(STEPS).fill(0);
        let hasStepData = false;
        for (const r of rawSteps) {
          if (r.step >= STEPS) continue;
          stepCost[r.step] += r.cost;
          hasStepData = true;
        }
        // 差额**按比例**摊到有消耗的小时上：hourly 只统计会话消耗，今日总额里还有同步费用
        // 这类没记到小时上的钱，不摊的话 hover 到 23:00 的累计会永远比副标题那行「累计 ¥x」少一截。
        // ⚠️ 绝不能按时钟线性摊（之前那版就是）：那样没消耗的小时也会凭空冒出钱，
        // 05:08 显示「本小时 ¥0.0028」，一点参考意义都没有
        // （2026-11-26 用户：「如果没有实际消耗的 就不要计算值了 有问题 我要的是仅供参考」）。
        // 按比例缩放的三个好处：形状不变、总和等于今日总额、0 消耗的小时恒为 0。
        const dayTotal = Number(today && today.cost) || 0;
        const hourlySum = byHour.reduce((s, v) => s + v, 0);
        const scale = hourlySum > 1e-9 && dayTotal > hourlySum + 1e-9 ? dayTotal / hourlySum : 1;
        let acc = 0;
        const pts = [{ at: 0, acc: 0 }];
        if (hasStepData) {
          // 每一格按**自己的**真实金额累加，不做任何平摊。
          // ⚠️ 2026-11-27 删掉了原来那条「该小时有 ≥20 格非零就整小时均分」的分支
          // （用户：「某个时间段突然用的很多 然后某个时间段突然不怎么用了 他应该是呈现一个坡的
          //  平摊机制是不是会补这个坡」—— 会，那个坡会被抹成匀速直线。实测 05:00 那一小时
          //  中途差 ¥1.22，占该小时 41%）。那条判据本身是反的：密的时候每格本来就有值、
          //  连线自然成坡，不需要摊；疏的时候恰恰是「孤立台阶」，而它反而走精确分支。
          // 差额仍**按比例**放大到有消耗的格上（同步费这类钱没有时刻归属），
          // 等比缩放不改形状，没消耗的格恒为 0。
          const stepSum = stepCost.reduce((s, v) => s + v, 0);
          const stepScale = stepSum > 1e-9 && dayTotal > stepSum + 1e-9 ? dayTotal / stepSum : 1;
          for (let k = 0; k < STEPS; k += 1) {
            acc += stepCost[k] * stepScale;
            pts.push({ at: ((k + 1) * STEP_MIN) / 60, acc });
          }
        } else {
          // 服务端没给 steps（旧版本 / 旧快照 / 粒度对不上）：退回整小时平摊。
          // ⚠️ 它同样不会补没用的时段：byHour[没消耗的小时] = 0，摊 0 还是 0。
          for (let k = 0; k < STEPS; k += 1) {
            acc += (byHour[Math.floor(k / STEPS_PER_HOUR)] * scale) / STEPS_PER_HOUR;
            pts.push({ at: ((k + 1) * STEP_MIN) / 60, acc });
          }
        }
        // ⚠️ 累计终值不能小于今日总额。hourly 全空但 today.cost 有钱的时候
        // （新的一天刚开、分小时数据还没写进来，或者钱全在 pluginCost 上），
        // byHour 全是 0 ⇒ acc 恒 0，副标题就会显示「累计 ¥0.0000 · 今天还没有消耗」，
        // 而实际上有消耗 —— 用户看到的就是「怎么看不到消耗」（2026-11-26）。
        // 曲线仍然按真实 acc 画（没数据就是贴底的虚线），只有这个标量兜底。
        const total = Math.max(acc, dayTotal);
        // 纵轴上界：至少 1 分钱，免得今天零消耗时除 0。
        // 上界 = 总额**向上取到「还没到的下一级刻度」**，只多抬这一级
        // （2026-11-27 用户：「不用全显示 刚刚那样挺好的 没到就先别显示 只显示没到的下一级」）。
        //   ¥3.74 → ¥4  → 刻度 1/2/3/4（3.74 已过 3，下一级是 4）
        //   ¥5.00 → ¥5  → 刻度 1..5
        //   ¥5.50 → ¥10 → 5~20 这一档每 5，下一级就是 10，中间没有 6/7/8/9
        // 早前那版直接抬到档位「边界」（¥3.74 → ¥5），等于把没到的两级也画出来，太满。
        // ⚠️ 50 以上**每 50 一档**（2026-11-27 用户：「超过50应该就显示100 往后就是50 50的刻度了」）。
        // 早前是每 100 一档（100/200/300），¥120 会被抬到 ¥200 —— 上面一半是空的，
        // 曲线整天贴在中线以下。现在 ¥120 → ¥150，只多抬一档。
        // 边界对齐：t=50 走上一档（return 50）；t=50.01 → 100；t=100 → 100；t=101 → 150。
        // 没有硬性天花板 —— t 多大就抬到多少，只是步长固定 50。
        const maxY = (() => {
          const t = total > 1e-9 ? total : 0.01;
          if (t <= 5) return Math.ceil(t);
          if (t <= 20) return Math.ceil(t / 5) * 5;
          if (t <= 50) return Math.ceil(t / 10) * 10;
          return Math.ceil(t / 50) * 50;
        })();
        return { ok: true, pts, total, maxY, hourly: byHour, scale, STEP_MIN, STEPS_PER_HOUR, STEPS, activeHours: byHour.filter((v) => v > 0).length };
      }, [today]);
      // ── 跨天（2026-11-28 用户：「我要的是白条往左滑动到0点位置 数据清零」）──
      // 新的一天 hourly 是空的 → model.ok 变 false → 图表会直接换成「今天还没有消耗」，
      // 白条连载体都没有、更谈不上滑动。所以先把**昨天那张图冻住 0.7 秒**：白条从右端
      // 滑回 0 点、动画播完，再切到新的一天（数据清零）。
      const chartDayOf = () => {
        const raw = today?.date;
        if (typeof raw === "string" && raw !== "") return raw;
        // ⚠️ fallback 必须和服务端 beijingDayKey() **同格式**（月/日补零）。
        // 原来写的是 (getUTCMonth()+1) 不补零 → 首帧拿到 "2026-12-1"，
        // 数据一到服务端给 "2026-12-01"，两次 chartDay 不相等 →
        // 被当成「跨天」，白条/绿点从 24:00 滑回 0:00 播一遍
        // （2026-12-01 用户：「怎么回事 又是从右往左从24点往0点的」）。
        const d = new Date(Date.now() + 8 * 3600000);
        return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
      };
      const chartDay = chartDayOf();
      const holdModelRef = react.useRef(null);
      const chartDayRef = react.useRef("");
      // 挂载时刻：跨天滑动只在「面板真的跨过了零点」时播。
      // 打开面板时数据后到 / 快照回退造成的日期变化一律不播（那方向必然是从右往左）。
      const chartMountAtRef = react.useRef(Date.now());
      const [daySlide, setDaySlide] = react.useState(null);
      // 每次拿到可用的图就留一份快照；跨天那一拍 model0 已经不可用，就靠它顶住。
      if (model0.ok === true) holdModelRef.current = model0;
      react.useEffect(() => {
        const prev = chartDayRef.current;
        chartDayRef.current = chartDay;
        if (prev === "" || prev === chartDay) return undefined;
        // 只认「日期往前推进」这一次；倒着变（旧快照顶上来）不滑。
        if (prev >= chartDay) return undefined;
        // 新的一天开始时面板必须已经挂载着，否则就是打开时数据后到，不是跨天。
        const dayStartMs = Date.parse(chartDay + "T00:00:00+08:00");
        if (chartMountAtRef.current >= dayStartMs) return undefined;
        setDaySlide((w) => ({ seq: (w === null ? 0 : w.seq) + 1 }));
        return undefined;
      }, [chartDay]);
      // 兜底收尾：动画没播起来（元素被裁掉 / 首次渲染没有过渡）也要把冻结撤掉，
      // 否则图表会一直显示昨天的数据。
      react.useEffect(() => {
        if (daySlide === null) return undefined;
        const id = setTimeout(() => setDaySlide(null), 700);
        return () => clearTimeout(id);
      }, [daySlide]);
      const model = model0.ok === true
        ? model0
        : (daySlide !== null && holdModelRef.current !== null ? holdModelRef.current : model0);
      // ⚠️ 必须在 model 之后（读它的字段）、但在 model.ok 早退之前。
      // 上一版插在了另一个 useMemo 后面，model 还在临时性死区 →
      // 一点左下角就崩（用户：「又崩了」）。
      const DEBUG_MAX_Y = [2, 5, 10, 20, 50, 12, 4];
      // ⚠️ 换档的**源**要用 model0（新的一天），不能用冻结的 model（昨天）
      // （2026-12-03 用户：「缩放也要对应」）。跨天那 0.7 秒里 `model` 是昨天的快照，
      // 拿它当源的话纵轴一直停在昨天的档位，直到白条滑完、图换成新的一天，
      // 刻度才"啪"地跳一次 —— 视觉上就是「滑是滑了，缩放没跟上」。
      // 现在白条一开始往左滑，纵轴就同时朝新一天的档位插值（20 帧 × 26ms ≈ 520ms，
      // 与 620ms 的滑动基本同步收尾）。非跨天时 model0 === model，行为不变。
      const scaleSrc = model0.ok === true ? model0 : model;
      const targetMaxY = scaleSrc.ok ? (debugZoom ? DEBUG_MAX_Y[debugTick % DEBUG_MAX_Y.length] : scaleSrc.maxY) : 0;
      // ── 逐帧插值纵轴上限 ──
      // ⚠️ 必须排在 model.ok 早退**之前**：否则首次渲染（数据还没到）
      // 这两个 hook 不跑，数据一到突然多跑两个 → Rendered more hooks than
      // during the previous render，整个图直接崩（2026-11-27 用户：「bug了」）。
      const [animMaxY, setAnimMaxY] = react.useState(0);
      // y 轴数字的滚入动画开关：**首次挂载（打开浮窗）不播**，
      // 只有金额上界真的换档（缩放）时才允许。
      // 不这样阻一下的话，CSS 动画会在每次新节点挂载时自动播放。
      const [labelAnim, setLabelAnim] = react.useState(false);
      const prevLabelMaxRef = react.useRef(targetMaxY);
      react.useEffect(() => {
        const to = targetMaxY;
        if (to <= 1e-9) return undefined;
        const from = animMaxY > 1e-9 ? animMaxY : to;
        if (Math.abs(from - to) < 1e-9) { if (animMaxY !== to) setAnimMaxY(to); return undefined; }
        const STEPS = 20;
        let i = 0;
        let timer = null;
        const tick = () => {
          i += 1;
          const t = i / STEPS;
          const e = 1 - Math.pow(1 - t, 3);   // ease-out，不过冲
          setAnimMaxY(i >= STEPS ? to : from + (to - from) * e);
          if (i < STEPS) timer = setTimeout(tick, 26);
        };
        timer = setTimeout(tick, 26);
        return () => clearTimeout(timer);
      }, [targetMaxY]);
      // 档位（targetMaxY）真的变了才把数字动画开着；一开就一直开，
      // 后续靠 key 重挂触发播放。首次挂载时两者相等，不会置 true。
      react.useEffect(() => {
        if (prevLabelMaxRef.current === targetMaxY) return;
        prevLabelMaxRef.current = targetMaxY;
        setLabelAnim(true);
      }, [targetMaxY]);
      // 实际用的上限：插值中用插值值，否则用目标值。
      // ⚠️ 必须在 animMaxY 之后（上一版在前面 → TDZ）。
      // ── 入场扫描进度 ──
      // 2026-12-01 用户：「加载的时候是从左到右 未扫到的区域就是没有线 点的高度跟随扫过
      // 区域的数据 缩放也是也一样的 就相当于重新走一遍」。
      // 0 → 1 表示「扫到哪了」：曲线只画到 progress 对应的时刻，纵轴上限也按**已扫到**
      // 那部分的最大累计值算 —— 于是扫的过程中线一路被压扁，像重新走了一遍这一天。
      // ⚠️ 必须排在 model.ok 早退之前：否则首次渲染（数据还没到）这两个 hook 不跑，
      // 数据一到突然多跑两个 → Rendered more hooks than during the previous render。
      // 初始化擦出：只在**本页面第一次**渲染这个图时挂 CSS 动画。
      // 用 useState 把决定冻结在首帧 —— 若在渲染时直接读 scanPlayedThisLoad，
      // effect 把它置 true 之后任何重渲染都会摘掉 class，动画会被打断在半路。
      // 初始化擦出：遮罩宽度从 0 逐帧推到全宽（2026-12-01 第三版）。
      // 前两版分别用「截数据」和「CSS 动画 + var(--scan-w)」，用户三次反馈方向反了。
      // 现在改成 JS 逐帧写 `<rect width>`：值是 state，方向没有任何解释空间，
      // 也不依赖 keyframes 里能不能解析 var()。曲线本身始终完整绘制，只被遮罩裁。
      // 进度 0 → 1。语义是「绿点走到哪了」：
      //   0   = 还在 0 点
      //   1   = 已经走到「此刻」，白条此刻浮现
      // 已经播过就直接 1（一打开就是完成态，不播动画）。
      const [scanW, setScanW] = react.useState(() =>
        (scanPlayedThisLoad ? 1 : scanProgressAt(Date.now())));
      // ⚠️ 弧长表缓存必须声明在 **model.ok 早退之前**：它是 hook。
      // 放在下面（早退之后）时，加载态不跑、数据到达才跑 →
      // 「Rendered more hooks than during the previous render」→ 整棵树卸载。
      const arcRef = react.useRef(null);
      react.useEffect(() => {
        // ⚠️ 必须等 `model.ok` —— 加载态启动过一版：每 22ms 一次 setScanW、连跑 34 次，
        // 全落在「用户正在点左下角打开浮窗」的那 750ms 里，空转重渲染。
        // 数据没到就没有曲线可扫，等到了再开始。
        if (!model.ok) return undefined;
        if (scanPlayedThisLoad) return undefined;
        // ⚠️ 进度必须**用模块级时间戳**算，不能数步数（用户：「绿点怎么是从24往0点跑的」）。
        // 数步数时每次 effect 重跑都从 i=0 重新计数，进度往回跳一截 = 绿点退回左端。
        // ⚠️ 也**不能**在这里就把 scanPlayedThisLoad 置 true：那样 effect 一旦重跑
        // 就直接 return，scanW 永久卡在中间值、曲线只画一半。改为扫完才置位。
        if (scanStartAt === 0) scanStartAt = Date.now();
        const at = () => scanProgressAt(Date.now());
        if (at() >= 1) {
          scanPlayedThisLoad = true;
          setScanW(1);
          return undefined;
        }
        let timer = null;
        const tick = () => {
          const p = at();
          setScanW(p);
          // ⚠️ 必须是 16ms —— 浏览器 vsync 是 16.67ms。原来写 22ms，每帧都错过一个
          // vsync，实际 45fps 且间隔在 22~26ms 之间抖，看起来就是一顿一顿的
          // （2026-12-01 用户：「初始化的动画感觉卡卡的」）。
          if (p < 1) timer = setTimeout(tick, 16);
          else scanPlayedThisLoad = true;
        };
        tick();
        return () => clearTimeout(timer);
      }, [model.ok]);

      // ⚠⚠ `maxY` **必须在这里定义**（早退之前），不能挪到 model.ok 之后。
      // 上面 6712 那个 `useEffect(() => { prevMaxYRef.current = maxY })` 在**加载态**
      // 也会执行：today 还没到时 model.ok 为假、函数早早 return，`maxY` 从未初始化，
      // 于是那次 effect 回调读它就是 `Cannot access before initialization` →
      // React 卸载整棵树 → 左下角余额组件整个消失。
      // 2026-12-01 做扫描动画时把它挪到早退后面，正好踩中（用户：「就是在加载的时候
      // 点击左下角的组件就会崩溃」）。跟 6661 那条「所有 hook 排在 return 之前」是同一类坑，
      // 区别只在于这里被引用的是**普通 const**而不是 hook。
      const maxY = animMaxY > 1e-9 ? animMaxY : (targetMaxY || 1);
      if (!model.ok) {
        return jsx.jsx(PopShell, {
          anchorRect,
          title: t("今日消耗时间线"),
          subtitle: t("0:00 → 现在"),
          onClose,
          children: jsx.jsx("div", { className: "balance-pop__empty", children: model.reason }),
        });
      }
      // W 跟着卡片 498 走（内容宽 ~474），别留太多缩放，1px 线会发虚；
      // 加宽是为了让「每小时 60 分钟」在横轴上真的分得开（2026-11-27 用户：
      // 「每小时拆成60份 然后可以拉长一点 显示的全一点」）。
      const W = 494;
      // 高度：色块 494 宽。
      // 124 是「太高了」那版（2.7:1 偏方），100 是更早「扁得厉害」那版（3.5:1）。
      // 高度 116 → 128（2026-11-27）：上面多出来的 12px 给纵轴最顶一档刻度。
      // 原来 PAD_T = 6，顶档（maxY）的 baseline 只能在 11，11px 字的顶部落在 2px：
      // 几乎贴着 SVG 上沿，看上去就是「最顶上的刻度被切了一半」
      // （2026-11-27 用户两次：「最顶上的刻度」「顶上还是这样啊」）。
      // 128 → 144（2026-11-27 用户：「适当的拉高一点折线图呢」）：128 的**绘图区**
      // 只有 82px（H − FRAME_T 2 − FRAME_B 16 − INSET_Y 28），一天的累计坡挤在
      // 一条窄带里，坡度和拐点都看不出来。加 16px 后绘图区 98px（+20%），
      // 高宽比 3.86:1 → 3.43:1。别再往上走 —— 那会踩回「太高了」那版的老印象。
      // ⚠️ 只有 viewBox 用它（"0 0 W H"），SVG 自带等比缩放，改这一个数就够。
      const H = 144;
      // 2026-11-26 用户：「外面的框不要了」—— 只剩带圆角的色带本身，
      // FRAME 现在只表示「绘图区到 SVG 边缘的留白」，不再画任何边框。
      const FRAME_L = 2;
      const FRAME_T = 2;
      const FRAME_R = 2;
      const FRAME_B = 16; // 下面留给坐标轴
      const FRAME_W = W - FRAME_L - FRAME_R;
      const FRAME_H = H - FRAME_T - FRAME_B;
      // 横向留白由两端刻度定：去掉外框之后色块就是最外层，
      // 「0:00」「24:00」这两个标签得完整落在可见区里（2026-11-26 用户：
      // 「保证0点1分和23点59分显示全就行了 可以多一点点 为了显示清除」）。
      // 16 + 4 让两端标签各留出 ~16px，label 不会贴到卡片边缘。
      // ⚠️ 26 不是 16：这里同时要容下左侧的金额刻度。
      // 刻度是 textAnchor="end" 贴在 x = PAD_L - 2，「¥15」在 11px 字下宽约 23px，
      // 16 只够「¥5」（约 17px）—— 多一位就从画布左边被裁掉。
      // 用户截图里「¥15」只剩一半，看上去就是「顶部刻度看不清」
      // （2026-11-27 用户：「顶部的刻度」）。
      // 26 → 34（2026-11-27）：纵轴上界改成「>50 每 50 一档」之后，三位数刻度
      // （¥100 / ¥150 / ¥200）变成常态，而「¥150」约 29px、「¥200」约 27px，
      // 26 的留白仍然会把 ¥ 削掉一截（预览图里 ¥200 看着像 £200）。
      // 34 = 29px 字宽 + 右端 x=32 上留 3px 肉；¥200 左端落在 7px、¥150 落在 5px。
      const INSET_X = 34;
      // 上下内缩不对称已不可行：下面要留给时间轴，上面要留给顶档刻度。
      // 14 让 PAD_T = 16，顶档 baseline 落在 19 左右，字顶离上沿 ~11px，彻底不碰边。
      const INSET_Y = 14;
      const PAD_L = FRAME_L + INSET_X;
      const PAD_T = FRAME_T + INSET_Y;
      const plotW = FRAME_W - INSET_X * 2;
      const plotH = FRAME_H - INSET_Y * 2;
      // ⚠️ 与 xPlot 同式 **必须保持**。曾经 xOf 不内缩、xPlot 内缩 8px，
    // 两套坐标只在 12:00 重合：用户对着 9 点的分隔线指，悬停读数却是 08:53
    // （2026-11-27 用户：「这时间不对吧 我都对齐了 怎么是8:51」）。
    // 现在色块 / 竖分隔线 / 横网格 / 折线 / 绿点 / 轴刻度 全部走这一个坐标。
    // xOf = 色块的外缘（铺满绘制区，左右各留 PLOT_PAD_X 的肉）
    // xPlot = 数据座标（折线 / 绿点 / 轴刻度 / 悬停换算 / 分隔线）
    // 两套坐标只在**色块两端**差 8px，中间的分界全部走 xPlot，
    // 所以对着分隔线指一定读得准（2026-11-27 用户：「这时间不对吧」）。
    const xOf = (h) => PAD_L + (Math.max(0, Math.min(24, h)) / 24) * plotW;
      // 数据图元（曲线 / 圆点 / 竖线 / 刻度）要在两端再内缩 PLOT_PAD_X：
      // 色块是 8px 圆角，0 点的白点和竖线正好压在圆角上被裁掉一半
      // （2026-11-26 用户：「0点的时候 被圆角挡住了 可以往左右两边留点余量 保证都在色块内」）。
      // 内缩值取圆角半径：圆心落在圆角圆心正上/正下方，整颗点都在色块内。
      // ⚠️ 色带和分隔线仍用 xOf —— 色块必须铺满绘图区，内缩了会露出背景。
      const PLOT_PAD_X = 8;
      const xPlot = (h) => PAD_L + PLOT_PAD_X + (Math.max(0, Math.min(24, h)) / 24) * (plotW - PLOT_PAD_X * 2);
      // 累计消费是**向上长**的：0 贴底、total 贴顶。
      // 最低点要比裁剪边界高 1px —— 曲线贴底那一段正好落在 clip 边界上，
      // 1.8px 描边有一半被裁掉，看起来就和升上去那截不是一个颜色。
      const plotBase = PAD_T + plotH - 1;
      // 只画已经发生的那一段（终点是「此刻」，不是 24:00）
      const nowBJT = new Date(Date.now() + 8 * 3600000);
      const nowHour = nowBJT.getUTCHours() + nowBJT.getUTCMinutes() / 60;

      // 扫描期间的纵轴上限 = **已扫到那部分**的最大累计值。
      // 这就是用户说的「点的高度跟随扫过区域的数据 缩放也是也一样的」：
      // 线边走边被压扁 —— 开头几十块钱占满整格，扫到后面自然缩下去。
      // 扫完之后用正常那个上限（含换档插值）。
      // ⚠️ 下限给 1e-6 而不是 0：yOf 要除以 maxY，0 会算出 NaN，整条 path 变成 "MNaN"
      // 直接被浏览器丢弃 —— 表现为扫描头几帧线整个不见。

      // 调试档位循环：真实 maxY 不变，只覆盖纵轴上界（连带刻度一起）。
      const yOf = (v) => {
        const t = Math.max(0, Math.min(1, v / maxY));
        return PAD_T + (1 - t) * (plotH - 1);
      };

      // ── 绿点重走一遍 ──
      // 进度按**曲线弧长**算，不按时间（2026-12-01 用户：「在斜线的滑动太慢了
      // 不要根据时段的长短来算速度 而是线的长度」）。
      // 按时间算的时候：陡峭段只占很少的时间份额、却要爬很长一段高度，
      // 绿点在斜线上就慢得像卡住；按弧长算则整条线匀速跑完。
      const scanDone = scanW >= 1;
      // 累计弧长表（折线近似：pts 每 3 分钟一格，够密）。
      // ⚠️ **必须缓存**（2026-12-01 用户：「我刚刚看的时候又从24点往0点」）。
      // 原来每帧重算，而纵向坐标借了 yOf（读动画插值中的 maxY）—— 纵轴一换档，
      // 整张表每帧都不一样，反查出的位置就跟着跳，看起来像绿点倒退。
      // 现在：① 存 ref，只有 model 或「此刻的分钟数」变了才重算；
      //       ② 纵向用固定归一化（acc / 目标上限），完全不依赖 maxY。
      const arcKey = (() => {
        const n = model.pts ? model.pts.length : 0;
        const tot = model.maxY > 1e-9 ? model.maxY : 1;
        return n + "|" + tot.toFixed(4) + "|" + Math.floor(nowHour * 60);
      })();
      if (arcRef.current === null || arcRef.current.key !== arcKey) {
        const list = [];
        for (const p of model.pts) {
          if (p.at > nowHour + 1e-9) break;
          list.push(p);
        }
        if (list.length < 2) {
          arcRef.current = { key: arcKey, lut: null };
        } else {
          // ⚠️ **绿点要和曲线从同一个点出发**（2026-12-03 用户：「绿点初始化时也从最[左]边
          // 出发」）。折线在 `dl` 里插了一条「色块左缘 → 0:00」的水平引线，
          // 而弧长表的 x 全部是 xPlot(at)，首点落在 xPlot(0) = 左缘内侧 8px ——
          // 于是初始化那一帧绿点在线的起点右边 8px、单独冒出来，跟曲线不是一体的。
          // 这里同样把引线放进弧长表：复制首点一次、第一项的 x 直接钉到 PAD_L。
          // 效果：scanW=0 时绿点在色块最左缘，和线头重合，再沿着引线走进 0:00。
          const lut = [{ at: list[0].at, acc: list[0].acc }, ...list];
          const xs = lut.map((p) => xPlot(p.at));
          xs[0] = PAD_L;
          const lymax = model.maxY > 1e-9 ? model.maxY : 1;
          const ys = lut.map((p) => PAD_T + (1 - Math.max(0, Math.min(1, p.acc / lymax))) * (plotH - 1));
          const cum = [0];
          for (let i = 1; i < lut.length; i += 1) {
            const dx = xs[i] - xs[i - 1];
            const dy = ys[i] - ys[i - 1];
            cum.push(cum[i - 1] + Math.sqrt(dx * dx + dy * dy));
          }
          arcRef.current = { key: arcKey, lut: { list: lut, xs, cum, total: cum[cum.length - 1] } };
        }
      }
      const scanLut = arcRef.current ? arcRef.current.lut : null;
      // 此刻的累计：在 pts 上**按分钟线性插值**。
      // ⚠️ 绿点要报当前分钟的准确累计（2026-12-01 用户：「就是绿点显示当前准确分钟累计值
      // 然后图标依旧按每三分钟来画」）。pts 仍是 3 分钟一格、曲线的点一个都没加密，
      // 这里只是把相邻两点连成直线取值 —— 累计是连续量，插值不会编出没发生过的钱。
      const accAtNow = () => {
        const spN = model.STEPS_PER_HOUR || 20;
        const kN = Math.min(model.STEPS || 480, Math.max(0, nowHour * spN));
        const iN = Math.floor(kN);
        const n0 = model.pts[iN] ? model.pts[iN].acc : 0;
        const n1 = model.pts[iN + 1] ? model.pts[iN + 1].acc : n0;
        return iN >= (model.STEPS || 480) ? n0 : n0 + (n1 - n0) * (kN - iN);
      };
      const nowAt = Math.max(0, Math.min(24, nowHour));
      // 进度 → 目标弧长 → 反查落在哪两点之间 → 线性插值出时刻和累计值
      const scanPt = (() => {
        // 扫完后（以及刚过零点采样点不足时）不走弧长反查，直接锚到「此刻的分钟」。
        // 反查只能落在 list 的采样点上（3 分钟一格），会停在 01:03 这种格，
        // 而白条和胶囊标的都是此刻，一眼就对不上。
        if (scanW >= 1 || scanLut == null) return { at: nowAt, acc: accAtNow(), x: xPlot(nowAt) };
        const target = scanLut.total * Math.max(0, Math.min(1, scanW));
        const cum = scanLut.cum;
        let i = 0;
        while (i < cum.length - 2 && cum[i + 1] < target) i += 1;
        const seg = cum[i + 1] - cum[i];
        const t = seg > 1e-9 ? (target - cum[i]) / seg : 0;
        const a = scanLut.list[i];
        const b = scanLut.list[i + 1] || a;
        // ⚠️ 横坐标也从弧长表插值，**不能**再用 xPlot(at) 现算：
        // 表里第一段是「色块左缘 → 0:00」的水平引线（x 从 PAD_L 到 xPlot(0)），
        // 用 xPlot(at) 会把这 8px 抹掉，绿点第一帧还落在 0:00 内侧、和线头对不上。
        const ax = scanLut.xs ? scanLut.xs[i] : xPlot(a.at);
        const bx = scanLut.xs ? scanLut.xs[i + 1] : xPlot(b.at);
        return { at: a.at + (b.at - a.at) * t, acc: a.acc + (b.acc - a.acc) * t, x: ax + (bx - ax) * t };
      })();
      const scanHourNow = scanPt.at;
      // 绿点 / 白条的横坐标：扫描期间用弧长表给的 x（含「色块左缘 → 0:00」那段引线），
      // 扫完后就是此刻的 xPlot。见 scanPt 里的说明。
      const scanX = Number.isFinite(scanPt.x) ? scanPt.x : xPlot(scanPt.at);
      const scanAcc = scanPt.acc;
      // ⚠️ **曲线一律实线**（2026-12-01 用户指着凌晨那截问：「为什么是虚线 我要求的
      // 不是全程实线吗」）。这里原来有一段「末点累计为 0 就画虚线」的逻辑：2026-11-26
      // 为的是把「有图但没分小时数据」和「真的花了 0 元」区分开，因为零值时曲线贴底、
      // 和色块下边框糊成一条。但实际用起来第一条印象就是「线是虚线 = 坏了」，而且
      // 零点刚过时它必定是零值，于是每天开场都先看到一段虚线 —— 那才是真正像故障的画面。
      // 贴底那条线的可辨识度问题已经由 `plotBase` 解决（最低点比裁剪边界高 1px，
      // 见上面那段注释），不再需要靠虚线去提示，所以整段删掉。
      // 曲线只画到**绿点扫到的位置**，未滑到的不显示（2026-12-01 用户：「我是要就是
      // 重新从0点滑倒当前时段 未滑到的不显示 就是根据数据重新跑一遍」）。
      // 截断点是 scanHourNow 而不是 nowHour —— 曲线和绿点一起从左往右长出来。
      // 扫完时 scanHourNow === nowHour，终态就是「画到此刻」。
      // ⚠️ 纵轴仍固定用最终 maxY：之前一版让上限跟着进度涨，曲线全程贴顶、
      // 跟着被压扁，看着像「从右往左」。
      const clipped = model.pts.filter((p) => p.at <= scanHourNow + 1e-9);
      // ⚠️ 曲线必须画到**此刻**，不能只截到最后一个整点。
      // pts 是每小时一个点，只 filter 的话终点落在 23:00；而悬停上限是 nowHour（23:52），
      // 中间那 52 分钟没有线、悬停却有数字 —— 看着就像在算还没发生的钱
      // （2026-11-26 用户指着 24:00 附近：「怎么还算没有的东西」）。
      // 这里补一个 at = nowHour 的插值点，线、白点、可悬停范围三者对齐。
      {
        const tailAt = Math.max(0, Math.min(24, scanHourNow));
        const lastAt = clipped.length > 0 ? clipped[clipped.length - 1].at : -1;
        if (tailAt > 1e-9 && tailAt - lastAt > 1e-9) {
          // ⚠️ 末点高度必须用**插值值** scanAcc，不能取整数采样点（2026-12-01 用户：
          // 「线怎么出来的是一段一段的」）。原来写的是 `model.pts[kIdx].acc` ——
          // 索引按 floor 取，于是在相邻两个 3 分钟采样点之间，高度是一个**阶梯**：
          // at 在连续移动、acc 却每跨一格才跳一次，曲线末端就一顿一顿地长。
          // scanPt 里已经是精确的线性插值，直接拿它。
          clipped.push({ at: tailAt, acc: scanAcc });
        }
      }
      // 折线上的采样点标记。曲线是 **3 分钟**一格（见 STEP_MIN）——
      // 一格一颗的话一小时 20 颗、凌晨那截直接糊成实线，所以只按整点打。
      // 打点的语义是「这一段有数据」，不是「这里是采样边界」。只打有消耗的小时。
      // 逐帧插值纵轴上限：每一帧都用真实坐标重算，
      // 所以描边粗细、圆点大小、文字字号全都不变，变的只是位置。
      // 用 setTimeout 递归（DSH 里 rAF 会被挂起）。20 帧 × 26ms ≈ 520ms。
      // transition 需要两个帧：先拿起点渲染一次，下一帧才改成 1。
      // 不这样做的话，两个值在同一次渲染里写完，浏览器只看到终值、不播过渡。
      // 两拍：
      //   1. 先把位移瞬时摆到 yShift、并把 transition 关掉 — — 否则起点这一帧自己就在动，
      //      看上去是只滑了 1/20 就被拉回 0（用户：「还是一帧一帧的」）。
      //   2. 下一拍开 transition、改回 0 — — 这一次才是真正要看的那段滚动。
      // 绿点 / 白条用的点：扫描期间是「绿点走到哪」，扫完后就等于「此刻」。
      // ⚠️ 不能用 clipped 末点 —— 那现在是 24:00，绿点会直接跳到最右边。
      const last = { at: Math.max(0, Math.min(24, scanHourNow)), acc: scanAcc };
      // 绿点所在时刻属于高峰还是空闲。按**当天零点 + last.at 小时**换算回时间戳，
      // 不能直接用 Date.now()：扫描时绿点在中间位置，颜色要跟它走。
      // 空闲用绿、高峰用红，与统计页 / 底部胶囊同口径（都走 success / error 两个别名）。
      const dotPeriod = currentPeriod(
        Date.parse(chartDay + "T00:00:00+08:00") + last.at * 3600000
      );
      // 折线在每小时一个采样点，画出来是硬拐角（2026-11-26 用户：「线段有点丑 拐弯太生硬了」）。
      // 用 Fritsch–Carlson 单调三次插值：普通 Catmull-Rom 会在台阶前后过冲，
      // 画成「先回弹再冲上去」，而累计消耗只增不减，过冲就是假的。
      const dl = (() => {
        // ⚠️ 扫描期间**抽稀**（2026-12-01 用户：「这个初始化的帧率还是太低了感觉」）。
        // 实测 16:54 时 clipped 有 340 个点、曲线只占 288.7px —— 平均间距 0.85px，
        // 比一个像素还窄，这些点在屏幕上完全重合。而每帧要为它们做 340 次 xPlot/yOf、
        // 340 次 toFixed、拼出 340 段贝塞尔的 d 字符串，浏览器每帧还要整条重新解析。
        // 抽到 1/3（114 点、2.55px 间距）形状肉眼无差，计算量和路径解析都降到 1/3。
        // ⚠️ 只在扫描过程中抽；scanW >= 1 之后用完整点集，最终画面是精确的。
        // ⚠️ 末点（scanAcc 那个精确的「此刻」）必须保留，否则曲线末端差半格。
        let src = clipped;
        if (scanW < 1 && clipped.length > 140) {
          src = [];
          for (let i = 0; i < clipped.length; i += 3) src.push(clipped[i]);
          const tailPt = clipped[clipped.length - 1];
          if (src[src.length - 1] !== tailPt) src.push(tailPt);
        }
        let n = src.length;
        if (n === 0) return "";
        const xs = src.map((p) => xPlot(p.at));
        const ys = src.map((p) => yOf(p.acc));
        // 起点的**水平引线**（2026-11-27 用户：「给初始画平的绿线 这样就不像从下面直接冲出来的感觉」）。
        // xPlot(0) 落在 PAD_L + PLOT_PAD_X，绘图区最左那 8px 一直是空的，曲线等于在
        // 离边缘 8px 处凭空冒出来。
        // ⚠️ 只把首点钉到 PAD_L **不够**（2026-12-03 用户：「0点之前不是有点空余的位置吗
        // 从空余位置显示到0点 这一小段位置就当他没消耗」）：那样 PAD_L 和下一采样点
        // (0:03) 之间是**一整段贝塞尔**，8px 空隙里就已经在爬坡了，看不出「空的那截是平的」。
        // 现在插一个**同高度的中间点**：PAD_L → xPlot(0) 严格水平（当作没消耗），
        // 过了 0:00 才按真实斜率起来。x 仍只动首点、不动 at ——
        // 悬停 / 打点 / 颜色带全部按 at 取，不受影响。
        if (xs.length > 0) {
          xs.unshift(PAD_L);
          ys.unshift(ys[0]);
        }
        // ⚠️ 插完必须同步点数：下面所有循环 / 切线数组都按 n 走，
        // 沿用插入前的 src.length 会少算最后一段（曲线尾端凭空少一截）。
        n = xs.length;
        if (n === 1) return "M" + xs[0].toFixed(2) + " " + ys[0].toFixed(2);
        const dx = [];
        const d = [];
        for (let i = 0; i < n - 1; i += 1) {
          dx.push(xs[i + 1] - xs[i]);
          d.push(dx[i] === 0 ? 0 : (ys[i + 1] - ys[i]) / dx[i]);
        }
        // 切线：中间取相邻差分的平均，变号（平台/拐点）就压成 0
        const m = new Array(n);
        // **两头都水平入弯**：起点归零是 2026-11-27 就要的（「弯曲地方要点圆过度」），
        // 终点原来写的是 `m[n-1] = d[n-2]`（直接用末段斜率）—— 末段一旦陡，Hermite 就是
        // 「起点切线 0、终点切线巨大」，画出来先贴地躺一小段再**直角竖着冲上去**，
        // 正好是用户这次指的「不要直拐 要过渡」（2026-11-28）。
        // 改成 0 之后末段是 S 形：两端水平、中间最陡，终点位置不变（Hermite 必过端点），
        // 所以「累计到此刻多少」照样准，只是进入末点那一下由直角变成弧线。
        // 限制器会把相邻切线一并压低，不会因此过冲。
        m[0] = 0;
        m[n - 1] = 0;
        for (let i = 1; i < n - 1; i += 1) {
          m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
        }
        // 限制器：保证 α²+β² ≤ 9，否则陡升段仍会轻微过冲
        for (let i = 0; i < n - 1; i += 1) {
          if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
          const a = m[i] / d[i];
          const b = m[i + 1] / d[i];
          const sq = a * a + b * b;
          if (sq > 9) {
            const t = 3 / Math.sqrt(sq);
            m[i] = t * a * d[i];
            m[i + 1] = t * b * d[i];
          }
        }
        let out = "M" + xs[0].toFixed(2) + " " + ys[0].toFixed(2);
        for (let i = 0; i < n - 1; i += 1) {
          const h = dx[i] / 3;
          out += "C" + (xs[i] + h).toFixed(2) + " " + (ys[i] + m[i] * h).toFixed(2)
            + " " + (xs[i + 1] - h).toFixed(2) + " " + (ys[i + 1] - m[i + 1] * h).toFixed(2)
            + " " + xs[i + 1].toFixed(2) + " " + ys[i + 1].toFixed(2);
        }
        return out;
      })();
      // 峰谷色带：逐小时扫 currentPeriod，把连续同类时段合并成一段。
      // 2026-11-26 用户：「高峰和空闲的颜色呢」—— 光靠虚竖线只能看清分界，
      // 看不出哪一段是高峰，所以底色要跟上。
      const dayStart = dayStartOf(Date.now());
      const bands = [];
      let prevKind = currentPeriod(dayStart);
      let segStart = 0;
      for (let h = 1; h <= 24; h += 1) {
        const kind = h === 24 ? "" : currentPeriod(dayStart + h * 3600000);
        if (kind !== prevKind) {
          bands.push({ from: segStart, to: h, kind: prevKind });
          segStart = h;
          if (h < 24) prevKind = kind;
        }
      }
      const dividers = bands.filter((b) => b.to < 24).map((b) => b.to);
      // y 轴横向刻度：步长**阶梯式**，钱越多格子越疏
      // （2026-11-27 用户：「加入5块之前每1块为一个刻度 5块之后每5块一个刻度 20之后就改成10块
      //  一个刻度 50之后就每100一个刻度」）。
      //   0~5   每 1
      //   5~20  每 5
      //   20~50 每 10
      //   50+   每 100
      // 只画网格线，**不在图里写数字** —— 金额一律靠悬停胶囊报，
      // 画在 SVG 里会连同曲线一起被裁、还会和刻度标签抢空间。
      // ⚠️ 刻度**数值**用目标档位，不能用插值中的 maxY：插值期间 maxY 每帧都变，
      // 数值跟着重算就会一直跳（2026-11-27 用户：「就是这种效果 但是数字会跳动」）。
      // 位置仍然走 yOf（分母是插值中的 maxY），所以刻度是平滑移动的。
      const yTicks = (() => {
        const top = targetMaxY || 1;
        const raw = [];
        // ⚠️ 用 <= ：maxY 已经取整到档位边界（¥3.74 → ¥5），顶档那一条必须画得出来，
        // 否则轴顶到 5 却只标到 4，用户还是觉得「刻度不全」。
        const add = (v) => { if (v > 1e-9 && v <= top + 1e-9) raw.push(v); };
        for (let v = 1; v <= 5; v += 1) add(v);
        for (let v = 10; v <= 20; v += 5) add(v);
        for (let v = 30; v <= 50; v += 10) add(v);
        for (let v = 150; v < top; v += 100) add(v);
        // 密集处省略：上限一大，1/2/3/4/5 就全挤在底部几十像素里，一堆数字反而
        // 看不清。按**像素间距**过滤：距上一条不足 MIN_TICK_GAP 就跳过
        // （2026-11-27 用户：「到密集的时候 可以省略密集处的刻度」）。
        // 距离用 top（目标档位）算，不用插值中的 maxY，否则每帧过滤结果不一样、又会跳。
        const MIN_TICK_GAP = 11;
        const denom = top > 1e-9 ? top : 1;
        const out = [];
        let lastY = Infinity;
        for (const v of raw) {
          const y = PAD_T + (1 - v / denom) * (plotH - 1);
          if (Math.abs(y - lastY) < MIN_TICK_GAP) continue;
          out.push(v);
          lastY = y;
        }
        return out;
      })();
      // 左侧**标签**只留两条：顶档 + 接近一半的那档（网格线仍然按 yTicks 全画）。
      // 2026-11-27 用户：「不用显示所有消耗刻度」—— 四个数字（¥10 ¥5 ¥3 ¥1）挤在
      // 90px 高的绘图区左边，比曲线本身还抢眼。
      const yLabels = (() => {
        const top = targetMaxY || 1;
        const ticks2 = yTicks;
        if (ticks2.length === 0) return [top];
        const half = top / 2;
        let pick = null;
        for (const v of ticks2) {
          if (v >= top - 1e-9) continue;
          if (pick === null || Math.abs(v - half) < Math.abs(pick - half)) pick = v;
        }
        return pick === null ? [top] : [pick, top];
      })();
      // 内层圆角 8（比外框的 12 小一档）：2026-11-26 用户「算了还是加圆角吧 里面的色块可以延申一点点」。
      const R = 8;
      const ticks = [0, 6, 12, 18, 24];
      // 0 点 / 24 点的刻度线：短竖线，压在色块下沿外面一点点。
      // 走 xPlot，与折线 / 绿点 / 色块分界同一套坐标。
      const tickMark = (h, key) => jsx.jsx("line", {
        key,
        className: "balance-pop__xtick",
        // preserveAspectRatio=none 会把纵向描边横向压细，用这个属性关掉缩放
        vectorEffect: "non-scaling-stroke",
        shapeRendering: "crispEdges",
        x1: xPlot(h), y1: plotBase + 2, x2: xPlot(h), y2: plotBase + 7,
      });
      const hh0Tick = tickMark(0, "xt0");
      const hh24Tick = tickMark(24, "xt24");
      // 两端的标签**居中压在刻度线上**，和 6:00 / 12:00 / 18:00 同一套对齐。
      // 原来 0:00 用 textAnchor=start + 内收 6px、24:00 用 end - 内收 6px
      // （2026-11-26 用户：「让时间在色块内」）—— 那时没有刻度线，怕字头压到色块边界上。
      // 加了刻度线之后这个内收就成了错位：字明显偏到刻度线内侧
      // （2026-12-03 用户：「既然添加了0点和24点的刻度 那这个字的位置是不是要准确点」）。
      // 居中后「0:00」左半截会探出色块左缘约 13px，落在纵轴数字下面那片空白里，
      // 不会和任何东西打架；右端的「24:00」离 SVG 右沿还有 30px，也不会被裁。
      const TICK_ANCHOR = "middle";
      // 鼠标横向位置 → 小时。preserveAspectRatio=none 只影响绘制，
      // getBoundingClientRect 拿到的是实际像素宽度，反解回 viewBox 坐标即可。
      // ⚠️ 只接受有限数字并取整：任何非法值都会渲染成 "01e-9" / "NaN" 这种垃圾
      const pad2 = (n) => {
        const v = Math.round(Number(n)) || 0;
        return v < 10 ? "0" + v : "" + v;
      };
      // 当前那个小时的已知消耗。
      // ⚠️ 现在是按 hourly 直取，不再用 pts 相邻差 —— pts 已经加密到 5 分钟一段，
      // pts[i+1]-pts[i] 变成「那 5 分钟的一份」，不是整小时了。
      const currentHourCost = (() => {
        const i = Math.min(23, Math.max(0, Math.floor(nowHour)));
        return (model.hourly[i] || 0) * (model.scale || 1);
      })();
      const onHoverMove = (event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!(rect.width > 0)) return;
        const userX = ((event.clientX - rect.left) / rect.width) * W;
        // ⚠️ 必须用 xPlot 的逆，不能用 xOf 的逆。
        // 绘制时两端各内缩 PLOT_PAD_X（8px，给色块圆角让位），
        // 反解还按 xOf 算的话：0:00 处的鼠标会被解成 00:37、24:00 处解成 23:22。
        // 两个后果都撞上过 —— 悬停位置整体偏、以及鼠标放在绿点（此刻）上时
        // 解出来的 raw 比 nowHour 大，直接被下面那条 range 判定拦掉，
        // 于是「鼠标放在绿点上没有反应」（2026-11-26 用户）。
        const raw = ((userX - PAD_L - PLOT_PAD_X) / (plotW - PLOT_PAD_X * 2)) * 24;
        // 只报**已经发生**的那一段：鼠标滑到「现在」右边就什么都不显示
        // （2026-11-26 用户：「没到的地方就不要计算了」）。
        // 曲线本来也只画到此刻（clipped），右边那截是空白，报数等于凭空编一段钱出来。
        // ⚠️ 范围按**像素**判、并且两端各给 NOW_HIT_PX 热区：
        // 绿点只有 r=3，要求像素级精准的话鼠标放上去 3px 就没反应
        // （2026-11-26 用户：「鼠标放在绿点上应该显示当前的今日消耗」）。
        const NOW_HIT_PX = 6;
        // 吸附范围（比命中范围小得多）。
        // ⚠️ 原来判「此刻」直接拿 NOW_HIT_PX=6px，凌晨时 nowHour 很小，
        // 6px 横跨 0:00~0:24 —— 鼠标停在 00:00 也会被当成此刻，
        // 于是 00:00 就报出今日总额 ¥0.85，把平摊曲线整个盖掉
        // （2026-11-26 用户：「我的平摊算法呢」）。
        // 现在只认绿点附近 2px（≈4 分钟）吸附，再往左老老实实按插值报。
        const NOW_SNAP_PX = 2;
        const nowPx = xPlot(nowHour);
        // 范围放到整条轴（2026-11-26 用户：「鼠标移到没到的时间点上显示 0 暂未产生消耗」）。
        // 原来右端只到绿点 + 热区，此刻右边整片灰着不能碰 —— 现在能停，只是金额报「还没到」。
        if (!(userX >= xPlot(0) - NOW_HIT_PX && userX <= xPlot(24) + NOW_HIT_PX)) { setHover(null); return; }
        // 贴着绿点时直接吸附到此刻（时刻和金额一起吸）；右侧保留满命中范围方便把绿点点中
        const nearNow = userX >= nowPx - NOW_SNAP_PX && userX <= nowPx + NOW_HIT_PX;
        const hour = nearNow ? nowHour : Math.min(24, Math.max(0, raw));
        // 记下纵向位置，黑胶囊要跟着鼠标躲曲线（2026-11-26 用户：「还有这个黑胶囊挡住了」）。
        const userY = ((event.clientY - rect.top) / rect.height) * H;
        emitHover(hour, userY);
      };
      // 按「某个时刻 + 鼠标纵坐标」出胶囊。抽成独立函数是为了让**滚轮/方向键**能复用：
      // 图宽 474 铺 24 小时，一分钟只占 0.33px —— 鼠标动一像素就跨 3 分钟，
      // 再宽的卡片也治不好（要 480px 才 3 分钟/px）。所以精确定位交给滚轮/方向键，
      // 指针只负责落个大概位置（2026-11-27 用户：「怎么还是只能3分钟的看」）。
      // 构造胶囊数据（纯函数）。抽出来是为了**常显**：鼠标不在图上时
      // 渲染层直接用 buildHover(nowHour) 算一份「此刻」的，不再需要先把鼠标摆上去。
      const buildHover = (hour, userY) => {
        const future = hour > nowHour + 1e-9;
        // 取**所在的 5 分钟段**（四舍五入到最近的段边界），段内不再插值。
        // 段内插值是纯猜测：这一小时花了 ¥1.20，但不知道是哪一分钟，
        // 按 4/60 摊出来是 ¥0.08，跟「已经花了 ¥1.20」完全对不上
        // （2026-11-27 用户拿着 0:04 的截图问「这个是准确数值是吗」）。
        // 现在每一格报它自己那一份，误差 ≤ byHour/STEPS_PER_HOUR。
        // ⚠️ 兜底值必须与 STEP_MIN 同值（3 分钟 ⇒ 20）—— 早前是 12（5 分钟），
        // 模型里字段缺失时会静默退回粗粒度吸附，胶囊上的时刻就只在整 5 分上跳
        // （2026-11-27 用户指着「06:54 累计」说「我说的是这个显示每分钟」）。
        const sp = model.STEPS_PER_HOUR || 20;
        // ⚠️ 数据粒度（3 分钟一格）不能动 —— pts 只有 STEPS+1 个点，按 60 格去索引
        // 会直接跑出 1440，model.pts[1439] 是 undefined、累计变 0。
        // 脚本要的是**浮窗里的时刻**每分钟（2026-12-01 用户：「浮窗里的时间能不能的粒度
        // 能不能改成每分钟显示 然后图标不变」），所以只把「显示用的时刻」细化，
        // 采样 / 曲线 / 绿点 / 色带一概不动。
        const PER_MIN = 60;
        const minuteIdx = Math.min(1440, Math.max(0, Math.round(hour * PER_MIN)));
        // ⚠️ segHour 必须紧跟在 minuteIdx 后面定义：下面算累计插值的 kf 要用它。
        // 上一版把它留在原来「算 segI0」的位置，而 kf 在更上面 → 引用未初始化的 const
        // → 每次 buildHover 都抛 Cannot access before initialization，
        // 小浮窗不显示、一开常显就整块崩（2026-12-01 用户：「小浮窗不显示了 我打开常显就崩了」）。
        // node --check 查不出这种顺序错误。
        const segHour = minuteIdx / PER_MIN;
        // stepIdx 仍按数据粒度算，只留给 minuteCost（它是「这一格」的增量，不能插值）
        const stepIdx = Math.min(model.STEPS || 480, Math.max(0, Math.round(hour * sp)));
        // pts[i] 存的是第 i+1 格**末**的累计（pts[i].at = (i+1)*STEP_MIN/60），
        // 所以要取 segHour 那一刻的累计，索引是 stepIdx-1 而不是 stepIdx（差一分钟）。
        const accIdx = stepIdx - 1;
        const a0 = accIdx >= 0 && model.pts[accIdx] ? model.pts[accIdx].acc : 0;
        const aPrev = accIdx - 1 >= 0 && model.pts[accIdx - 1] ? model.pts[accIdx - 1].acc : 0;
        // 这一分钟自己花了多少 = 相邻两个累计之差（2026-11-27 用户：
        // 「就是这里滑动可以看到每一分钟的消耗 这样显示的可以准确一点」）。
        // 直接读曲线的差分，所以和画出来的线永远一致，不会出现「胶囊和曲线对不上」。
        const minuteCost = Math.max(0, a0 - aPrev);
        // 累计按 segHour 在相邻两个采样点之间线性插值：pts[i].at = i/sp，
        // 所以索引就是 segHour*sp。累计是连续量，插值只是把两点连成直线，
        // 不会编出没发生过的钱；不插值的话 01:06 会报 01:03 那一格的累计。
        const kf = Math.min(model.STEPS || 480, Math.max(0, segHour * sp));
        const ki = Math.floor(kf);
        const kAcc0 = model.pts[ki] ? model.pts[ki].acc : 0;
        const kAcc1 = model.pts[ki + 1] ? model.pts[ki + 1].acc : kAcc0;
        const accSeg = ki >= (model.STEPS || 480) ? kAcc0 : kAcc0 + (kAcc1 - kAcc0) * (kf - ki);
        // 时刻吸附到**所在的分钟**：06:54 就是 06:54，不再四舍五入到 5 分钟一档
        // （2026-11-27 用户：「我说的是这个显示每分钟」）。
        const segI0 = Math.min(24, Math.floor(segHour + 1e-9));
        // ⚠️ 上限必须 clamp 到 59：原来按 3 分钟格，分钟数只可能是 0/3/…/57，
        // 到不了 60；改成每分钟后 minuteIdx/60 的浮点误差会凑出 59.999…
        // round 之后就是 60，胶囊上会显示「01:60」。
        const segMin = Math.min(59, Math.round((segHour - segI0) * 60));
        // 该小时整小时的钱（不再显示，留着给悬停胶囊以外的用途）
        const hourCost = (model.hourly[Math.min(23, Math.max(0, Math.floor(hour)))] || 0) * (model.scale || 1);
        // 第二行是**整小时**汇总（2026-11-27 用户：「小时还是不变」）：
        // 左端标这一段属于哪个整点，跨整点悬停时才看得出来。
        const hourFrom = Math.min(23, Math.max(0, Math.floor(segHour + 1e-9)));
        const hourLabel = pad2(hourFrom) + ":00-" + pad2(Math.min(24, hourFrom + 1)) + ":00";
        // 鼠标压在曲线末端那颗绿点上时，直接报**今日总额**。
        // ⚠️ 这里不能用 onHoverMove 的 nearNow：抽成 emitHover 之后它不在这个作用域里，
        // 每次悬停都抛 ReferenceError，setHover 一次都没执行 —— 鼠标放上去什么都不显示（用户：
        // 「鼠标放在折线图上能看到对应时间的消耗」）。
        // onHoverMove 在 nearNow 时把 hour 直接定成 nowHour，所以这里比一下就等价。
        const onNow = Math.abs(hour - nowHour) < 1e-6;
        // 报的是**累计**（零点到此刻一共花了多少），不是这一小段单独花了多少 ——
        // 按段拆的话，没记录的时间 hover 上去恒是 ¥0.0000，看着像坏了。
        // 这一小时自己的消耗另开一格（2026-11-26 用户：「黑胶囊里面加一个当前小时的总消耗」）。
        return {
          // hour 是**未吸附**的插值位置，竖线要跟手；hourSnap 是吸附到分钟后的时刻，
          // 第二行「00:00-01:00」必须按它算 —— 否则 00:59 会被 round 到 01:00（第一行），
          // 而第二行仍写 00:00-01:00，两行自相矛盾。
          hour,
          hourSnap: segHour,
          // 指针是否贴着绿点（= 悬停时刻就是此刻）。
          // ⚠️ 这个判断必须在**发射时**做一次、存进 hover，渲染时直接用；
          // 不能在渲染层拿 hover.hour 跟实时 nowHour 反复比较 —— hover 只在鼠标移动时更新，
          // 鼠标停在绿点上不动时 nowHour 每分钟往前走一格，一比较就每 60 秒熄一次
          // （2026-11-28 用户：「我指针重合怎么又开始样式不一样了 一会是有光圈的
          // 一会是变成白色实心点的」）。
          onNow,
          // 此刻与未来都报今日总额（未来不会让累计变大）
          acc: (onNow || future) ? model.total : accSeg,
          hourCost: future ? 0 : hourCost,
          // 第一行的钱 = 截到此刻的累计（与曲线同源）；第二行 = 该小时合计
          minuteCost: future ? 0 : minuteCost,
          hourLabel,
          future,
          // 不再写「此刻」这个词 —— 用户要看的是「当前时间 + 累计」
          // （2026-11-26：「显示此刻吗 不应该显示当前时间累计」）。
          // 第一行是**这一分钟**的消耗：时刻 + 这一分钟花了多少
          // （2026-11-27 用户圈着第二行说「小时还是不变 我说的是第一行的」）。
          label: pad2(segI0) + ":" + pad2(segMin),
          y: userY,
        };
      };
      const emitHover = (hour, userY) => { setHover(buildHover(hour, userY)); };
      // 滚轮 = 逐分钟微调（上 = 往后、下 = 往前），一格一分钟，不受像素密度限制。
      // 只在胶囊已经开着时生效，并且吞掉默认滚动，否则页面跟着滚。
      // ⚠️ 不调 preventDefault：React 的 onWheel 是 passive 监听，调了只会报警告、
      // 拦不住页面滚动。胶囊本来就贴着图表，滚一点点不影响阅读。
      const stepHoverBy = (minutes) => {
        if (hover == null) return;
        const next = Math.round(hover.hourSnap * 60 + minutes) / 60;
        emitHover(Math.min(24, Math.max(0, next)), hover.y);
      };
      const onHoverWheel = (event) => {
        if (hover == null) return;
        stepHoverBy((event && event.deltaY) < 0 ? 1 : -1);
      };
      // 方向键逐分钟：←/→ 各走一分钟，和滚轮同一套落点
      const onHoverKey = (event) => {
        if (event == null) return;
        if (event.key === "ArrowLeft") { stepHoverBy(-1); return; }
        if (event.key === "ArrowRight") { stepHoverBy(1); }
      };
      const onHoverLeave = () => setHover(null);
      // 黑胶囊的位置：横向跟着竖线（靠边时改对齐方式，不夹 left），
      // 纵向跟着鼠标 —— 鼠标在图表上半部就挂到下方、下半部挂到上方，别压住曲线本身。
      // 原来钉在 top:1px，曲线爬到右上角时正好被它盖住（2026-11-26 用户：「黑胶囊挡住了」）。
      // 归位用**滑动**，但时长跟距离走（2026-11-27 用户：「是滑动的动画」）。
      // 之前固定 100ms：从最右边归位就是 100ms 横跨 300px（~3000px/s），
      // 看上去像跳帧而不像滑。现在 90ms 起、每小时 +14ms、封顶 300ms，
      // 长距离也是可跟踪的匀速滑行。
      const tipPos = (hv) => {
        const pctX = xPlot(hv.hour) / W;
        // ⚠️ 不能居中：居中会横跨在竖线上，「此刻」那根白条就被胶囊盖死了
        // （2026-11-27 用户：「往右靠一点 遮住白条了」）。
        // 现在一律**贴着竖线向一侧展开**，左半边向右、右半边向左，
        // 中间留 6px，线与胶囊永不相交；同时两端也不会出界。
        // ⚠️ 两边必须写成**同一种形式** calc(% + px)。
        // 之前右展开写的是纯 6px、左展开写的是 calc(-100% - 6px)，
        // 一个是纯 px、一个是百分比混合 —— 浏览器**无法插值**，
        // 方向一翻就是硬切一个胶囊宽度，看上去就像冲到最右边
        // （2026-11-27 用户：「好像只有在虚线的左侧才会导致」）。
        const alignX = pctX > 0.55 ? "translateX(calc(-100% - 6px))" : "translateX(calc(0% + 6px))";
        // ⚠️ 垂直基点用**曲线在该时刻的高度**，不是鼠标高度。
        // 用鼠标高度时，鼠标一旦落在曲线上（用户就是顺着线走的）胶囊反而
        // 挂到曲线那一侧、直接盖住它（2026-11-27 用户：「遮挡到折现了」）。
        // 现在按「曲线在上半部就挂下方、在下半部就挂上方」，胶囊永远在线的反侧。
        const curveY = yOf(hv.acc);
        const below = curveY < H * 0.5;
        const y = Math.max(2, Math.min(H - 2, curveY));
        // 归位用**滑动**，但时长跟距离走（2026-11-27 用户：「是滑动的动画」）。
        // 之前固定 100ms：从最右边归位就是 100ms 横跨 300px（~3000px/s），
        // 看上去像跳帧而不像滑。现在 90ms 起、每小时 +14ms、封顶 300ms。
        // 跟手中间那些帧不过渡（不卡）；**进入**和**归位**都按距离滑。
        // 只保留**松开归位**的动画（2026-11-27 用户：「算了 就留松开归位的动画吧」）。
        // 鼠标在图上（含刚进入）一律 0ms 跟手，不过渡也就不会出现任何冲过头；
        // 只有 hover 变空、胶囊要回「此刻」时才按距离滑。
        const prevHour = lastTipHourRef.current;
        const dur = hover || prevHour < 0
          ? 0
          : Math.round(Math.min(200, 80 + Math.abs(hv.hour - prevHour) * 10));
        // 下一次算距离用就是这一次的位置。
        // 原来靠一个 react.useEffect 同步，但那个 effect 写在 model.ok 早退**之后** ——
        // 首次渲染（today 还是 null）少跑一个 hook，数据到位后多跑一个，React 抛
        // Rendered more hooks → 刚启动就点开时间线直接崩（2026-11-27 用户：
        // 「插件还在加载的时候点击左下角 插件就会崩」）。
        lastTipHourRef.current = hv.hour;
        return {
          left: pctX * 100 + "%",
          top: (y / H) * 100 + "%",
          // 两行之后胶囊更高（~32px），偏移从 10 提到 14。
          transform: alignX + " " + (below ? "translateY(14px)" : "translateY(calc(-100% - 14px))"),
          // 只写时长：property 列表由 CSS 常驻提供，这样过渡才能真正启动。
          // 0ms 时 CSS 那边也不会走过渡，相当于直接落位
          "--tip-dur": dur + "ms",
        };
      };
      // 第二行左端标签现在由 hover.minLabel 给出（分钟区间），组件体里不再需要
      // 反解整点 —— 原来那个 i0h 是给「03:00-04:00」用的，已随分钟化一起删掉。
      // 常显（2026-11-27 用户：「其实胶囊常显也可以加」）：鼠标离开就贴回「此刻」，
      // 不再整块消失。真正悬停时跟手（hover 非空就用它）。
      // ⚠️ 只有胶囊（tip）常显；竖虚线与白点仍然只跟真实悬停，
      // 否则会和「此刻」的白线 + 绿点重叠成两套。
      // 开关关掉时 shownHover 可以是 null（那就是「胶囊不常显」）。
      const shownHover = tipAlways ? (hover ?? buildHover(nowHour, yOf(model.total))) : hover;
      // 面积跟着**曲线**走，所以右边界取全天末点（24:00），不是游标那个此刻点。
      const areaEnd = clipped.length > 0 ? clipped[clipped.length - 1].at : 0;
      const area = clipped.length > 1
        ? dl + "L" + xPlot(areaEnd).toFixed(2) + " " + plotBase + "L" + PAD_L + " " + plotBase + "Z"
        : "";
      // 白条（此刻竖线 + 绿点 + 光圈）的跨天滑动。
      // ⚠️ **锚点必须换成新的一天**（2026-12-03 用户：「跨天怎么是直接瞬移的 不是从24点
      // 滑到0点」）。原来锚点用的是 `last.at`，而跨天这 0.7 秒里 `model` 是**冻结的昨天**，
      // `last.at` = 24 → 白条的基位本来就在右端；`--now-dx` 再把它右移一整个绘图宽 →
      // 起点落在裁剪区外面（看不见），终点回到右端 —— 屏幕上的观感是"白条没动、然后整张图
      // 跳到新的一天"，也就是瞬移。
      // 现在：基位锚到**新一天的此刻**（00:0x，即左端），起点由 `--now-dx` 补回昨天的右端，
      // 位移 = xPlot(24) - xPlot(此刻)，于是从左往右量是满宽、白条真的从 24 点滑到 0 点。
      const slideAt = Math.min(24, Math.max(0, nowHour));
      const nowAnchor = daySlide === null
        ? { at: last.at, acc: last.acc, x: scanX }
        : { at: slideAt, acc: 0, x: xPlot(slideAt) };
      const nowSeq = daySlide === null ? 0 : daySlide.seq;
      const nowSlide = daySlide === null ? void 0 : {
        "--now-dx": Math.round(xPlot(24) - xPlot(slideAt)) + "px",
        animation: "balance-pop-now-slide 620ms linear",
      };
      return jsx.jsx(PopShell, {
        anchorRect,
        wide: true,
        // 图钉住、只有下面明细滚（2026-11-28 用户：「上方时间线不参与滚动」）
        noScroll: true,
        title: t("今日消耗时间线"),
        // 常显开关：放在右上角、关闭按钮左边。
        headExtra: jsx.jsxs("button", {
          className: "balance-pop__switch" + (tipAlways ? " balance-pop__switch--on" : ""),
          type: "button",
          onClick: setTipAlways,
          "aria-pressed": tipAlways ? "true" : "false",
          title: tipAlways ? t("常显：鼠标离开后胶囊仍在「此刻」") : t("不常显：鼠标离开就隐藏胶囊"),
          children: [
            jsx.jsx("span", { className: "balance-pop__switch-dot" }),
            jsx.jsx("span", { children: t("常显") }),
          ],
        }),
        // 「今天还没有消耗」只在**真的一分钱没花**时出现。total > 0 但 activeHours 为 0
        // 说明钱不在分小时账上（pluginCost 等），这时候说「还没有消耗」是错的。
        // 金额单独拆成一个节点加粗提亮（2026-11-27 用户：
        // 「这个今日消耗可以显眼一点」）。
        subtitle: [
          jsx.jsx("span", { key: "s0", children: t("累计 ") }),
          // 金额与「N 个时段有消耗」各走一个 PopRoll：一句话里两个数字拼在一起时只有第一个会滚。
          jsx.jsx("strong", {
            key: "s1",
            className: "balance-pop__sub-amount",
            children: jsx.jsx(PopRoll, { text: popMoney(model.total) }),
          }),
          jsx.jsx("span", {
            key: "s2",
            children: [
              model.activeHours > 0
                ? jsx.jsx(PopRoll, { key: "ah", text: " · " + model.activeHours + t(" 个时段有消耗") })
                : jsx.jsx("span", {
                    key: "ah",
                    children: model.total > 1e-9 ? "" : t(" · 今天还没有消耗"),
                  }),
              debugZoom ? jsx.jsx("span", { key: "dz", children: t("  · 调试上限 ¥") + maxY }) : null,
            ],
          }),
        ],
        onClose,
        // ⚠️ 图 + 明细**同一个面板**（2026-11-27 用户：「这两个浮窗合并吧」）。
        // 原来点「今日」开明细、点时段条开时间线，两个浮窗内容互补却要分别点开；
        // 合并后图在上、明细在下，点哪一块都开这一个。
        // ⚠️ 这层是 flex 列容器：上面的图（.balance-pop__chart）flex:none 钉住不动，
        //    下面的明细自己 flex:1 + 内部滚动（`.balance-pop__body--fixed` 才撑得住）。
        children: jsx.jsxs("div", {
          className: "balance-pop__chart-wrap",
          children: [
        jsx.jsx("div", { className: "balance-pop__chart", children: [
          jsx.jsxs("svg", {
          key: "svg",
          className: "balance-pop__svg",
          viewBox: "0 0 " + W + " " + H,
          role: "img",
          "aria-label": t("今日消耗时间线"),
          style: { cursor: "crosshair" },
          // 一分钟一格、24 小时铺 474px ⇒ 1px 跨 3 分钟，鼠标扫过只能落在 3 的倍数上。
          // 所以精调交给滚轮和方向键（各一格 = 一分钟），鼠标只负责落个大概位置。
          tabIndex: 0,
          onWheel: onHoverWheel,
          onKeyDown: onHoverKey,
          onMouseMove: onHoverMove,
          onMouseLeave: onHoverLeave,
          children: [
            // 色带和面积图裁成圆角（2026-11-26 用户：「边缘加上圆角」）。
            // 只裁这两层：坐标轴文字在底部两角，一起裁会把「0:00」「24:00」切掉一半。
            jsx.jsx("defs", {
              children: [
                jsx.jsx("clipPath", {
                  id: clipId,
                  // ⚠️ 裁剪框必须跟 xOf 走（和色块同范围）。
                  // 曾经用 PAD_L/plotW（18–476），而色块内缩到 26–468 之后完全落在
                  // 裁剪框内部，圆角根本碰不到边，直接露出矩形的直角
                  // （2026-11-27 用户：「圆角呢」）。
                  children: jsx.jsx("rect", { x: PAD_L, y: PAD_T, width: plotW, height: plotH, rx: R, ry: R }),
                }),
                // 曲线下方填充的峰谷分段色（2026-12-01 用户：「是线经过留下的那个颜色」）。
                // 用**水平渐变 + 同 offset 双 stop** 做硬切：每个峰谷边界处放两个 stop，
                // 前一个还是前段颜色、后一个立刻换成后段颜色，于是切点精确落在边界上，
                // 和色带的分界线、轴刻度完全对齐。
                // ⚠️ gradientUnits 必须是 userSpaceOnUse：默认的 objectBoundingBox 会把
                // 渐变铺满 path 的包围盒，而包围盒的左右边界随曲线高度变 —— 分段会跟着漂。
                // ⚠️ offset 直接用 h/24：xPlot 是线性的（h/24 映射到等宽区间），换算无需再算一遍。
                // ⚠️ 颜色与「此刻绿点」同源：高峰红 #e5484d、空闲绿 #22c55e。
                jsx.jsx("linearGradient", {
                  key: "areaGrad",
                  id: areaGradId,
                  gradientUnits: "userSpaceOnUse",
                  x1: xPlot(0), y1: 0, x2: xPlot(24), y2: 0,
                  children: bands.flatMap((b) => {
                    const c = b.kind === "peak" ? "#e5484d" : "#22c55e";
                    return [
                      jsx.jsx("stop", { key: "af" + b.from, offset: b.from / 24, stopColor: c, stopOpacity: 0.1 }),
                      jsx.jsx("stop", { key: "at" + b.to, offset: b.to / 24, stopColor: c, stopOpacity: 0.1 }),
                    ];
                  }),
                }),
                // 曲线描边同一套硬切，只是不透明（2026-12-01 用户：「线的颜色也改一下吧」）。
                // 之所以能直接照搬：stroke 一样吃 url(#gradient)，而渐变按 x 位置取色，
                // 所以曲线末端那段近乎垂直的陡升也会按所在的 x 位置正确染色。
                jsx.jsx("linearGradient", {
                  key: "lineGrad",
                  id: lineGradId,
                  gradientUnits: "userSpaceOnUse",
                  x1: xPlot(0), y1: 0, x2: xPlot(24), y2: 0,
                  children: bands.flatMap((b) => {
                    const c = b.kind === "peak" ? "#e5484d" : "#22c55e";
                    return [
                      jsx.jsx("stop", { key: "lf" + b.from, offset: b.from / 24, stopColor: c }),
                      jsx.jsx("stop", { key: "lt" + b.to, offset: b.to / 24, stopColor: c }),
                    ];
                  }),
                }),
              ],
            }),

            // 色块不参与缩放（2026-11-27 用户：「压缩的时候 色块不要被压缩
            // 只压缩里面的刻度」）。底色表示的是「24 小时长什么样」，和金额上限无关，
            // 跟着 scaleY 一起变形反而像色块自己在抽动。
            // 色块只在它自己的位置，不跟着缩放组一起动
            // （2026-11-27 用户：「就是色块只在对应的位置 不要乱动」）。
            jsx.jsx("g", {
              key: "bands",
              clipPath: "url(#" + clipId + ")",
              children: [
                  // 色块横向归两类边（…………………………………………………………………………
                  //   外缘（0:00 与 24:00）→ xOf，贴着绘制区边缘，左右才有那几像素肉
                  //   内部分界→ xPlot，和轴刻度、分隔线、折线同一套坐标
                  // 不这样分的话，两者只能二选一：全走 xOf 则分隔线与刻度错 2px、
                  // 对着分隔线指会读错时间；全走 xPlot 则色块两端内缩、左右没了余量
                  // （2026-11-27 用户两条反馈分别对应这两个坑）。
                  bands.map((b) => {
                    const bx = b.from <= 0 ? xOf(0) : xPlot(b.from);
                    const bx2 = b.to >= 24 ? xOf(24) : xPlot(b.to);
                    return jsx.jsx("rect", {
                      key: "b" + b.from,
                      className: "balance-pop__band balance-pop__band--" + b.kind,
                      x: bx,
                      y: PAD_T,
                      width: Math.max(0, bx2 - bx),
                      height: plotH,
                    });
                  }),
                  dividers.map((h) => jsx.jsx("line", {
                    key: "d" + h,
                    className: "balance-pop__grid",
                    // 描边按屏幕像素算，不跟着 viewBox 缩放走 —— 否则 1px 虚线被摊到亚像素上会发虚
                    vectorEffect: "non-scaling-stroke",
                    // 分界线的 x 由时间换算得到（119.25 / 153 / 175.5 / 220.5），
                    // 每条落在不同的亚像素位置、抗锯齿程度就不同，看着像粗细不一。
                    // crispEdges 把竖线吸附到像素网格，四条才对得齐。
                    shapeRendering: "crispEdges",
                    x1: xPlot(h), y1: PAD_T, x2: xPlot(h), y2: PAD_T + plotH,
                  })),
  
              ],
            }),
            jsx.jsx("g", {
              className: "balance-pop__plot",

              // 原点钉在绘图区的 0 线（plotBase），底边不动、上面伸缩
              children: [
            jsx.jsx("g", {
              className: "balance-pop__plotbody",
              // 跨天滑动期间把**昨天的曲线**淡出（2026-12-03 用户：「缩放也要对应」）。
              // 纵向刻度这时已经在朝新一天的档位插值，而冻住的形状还是昨天的量级 ——
              // 不淡出就会被不断压低的上界顶出裁剪区，看起来像曲线自己炸了。
              // 0.34s 比 620ms 的滑动短，白条滑到一半时曲线已经淡干净，
              // 收尾那一下换成新的一天（空图）就看不出来了。
              style: { opacity: daySlide !== null ? 0 : 1 },
              clipPath: "url(#" + clipId + ")",
              children: [
                // 横向网格跟 yTicks 走 —— yTicks 已经按像素间距过滤掉密集处，
                // 所以这里不用再自己算一套。网格线与左侧数字始终一一对应。
                yTicks.map((v) => jsx.jsx("line", {
                  key: "yh" + v,
                  className: "balance-pop__grid-h",
                  vectorEffect: "non-scaling-stroke",
                  shapeRendering: "crispEdges",
                  x1: xOf(0), y1: yOf(v), x2: xOf(24), y2: yOf(v),
                })),
                // ⚠️ fill 必须走**内联 style**：CSS 里 .balance-pop__area 那条 fill 会盖掉
                // SVG 的 presentation attribute，写在属性上分段永远不生效。
                area ? jsx.jsx("path", {
                  className: "balance-pop__area",
                  d: area,
                  style: { fill: "url(#" + areaGradId + ")" },
                }) : null,
                jsx.jsx("path", {
                  className: "balance-pop__line",
                  d: dl,
                  // 描边按峰谷分段取色（2026-12-01 用户：「线的颜色也改一下吧」）。
                  // ⚠️ 必须走内联 style：CSS 里 .balance-pop__line 那条 stroke 会盖掉
                  // SVG 的 presentation attribute，写成 stroke 属性会静默失效、线还是全绿。
                  style: { stroke: "url(#" + lineGradId + ")" },
                  // scaleY 会把描边一起压细（粗细变了就像“折线变了”）
                  vectorEffect: "non-scaling-stroke",
                  // 不设 strokeDasharray —— 见上面「曲线一律实线」那段说明。
                }),
                // 悬停位置的竖线（在裁剪组里，贴边时不会跑出色块）
                hover ? jsx.jsx("line", {
                  key: "hv",
                  className: "balance-pop__hover-line",
                  vectorEffect: "non-scaling-stroke",
                  shapeRendering: "crispEdges",
                  x1: xPlot(hover.hour), y1: PAD_T, x2: xPlot(hover.hour), y2: PAD_T + plotH,
                }) : null,
              ],
            }),
              // 光标也在缩放组里，跟着一起动（2026-11-27 用户：「绿点也要动的」）。
              // 白条（此刻竖线）：**扫完之后才浮现**（用户：「到当前时间之后 白条浮现」）。
              // 扫描期间绿点自己在走，同时出现一条白条会打架。
              jsx.jsx("line", {
                key: "now" + nowSeq,
                className: "balance-pop__now",
                opacity: (scanDone || daySlide !== null) ? 1 : 0,
                x1: nowAnchor.x, y1: PAD_T, x2: nowAnchor.x, y2: PAD_T + plotH,
                style: nowSlide,
                onAnimationEnd: () => setDaySlide(null),
              }),
              // 绿点外面包一个**常亮的空心圈**（2026-11-27 用户：
              // 「鼠标重合和常显时 绿圈外面包一个空心圈 常量的」）。
              // 常驻，不受 hover 影响；重合时白点落在它里面也不会混。
              // 泛光圈只在两种情况下亮：
              //   1. 鼠标与此刻重合（不分开关）；
              //   2. 「常显」开着、且鼠标不在图上。
              // 开关关掉时归位状态不亮 —— 那时候连胶囊都不在，
              // 只剩一个白圈孤零零地亮着很突冗（2026-11-27 用户：
              // 「关闭常显的话 除非指针对齐 这个白色光圈就不要显示了」）。
              // 判据用 hover.onNow（发射时算好、随 hover 一起存下来的布尔）。
              // 不用 hourSnap 跟 last.at 比大小 —— 2026-11-28 用户：「我指针重合
              // 怎么又开始样式不一样了 一会是有光圈的 一会是变成白色实心点的」。
              // hourSnap 的吸附格是 **3 分钟**（STEPS_PER_HOUR = 20），而 last.at 是补出来的
              // 此刻点，两者的差按分钟在 0 ~ 半个格之间锯齿：nowHour 的分钟数模 3 余 1 或 2 时
              // 差正好是 1/60，`< 1/60` 判不成立 → 每 3 分钟里有 2 分钟画成实心白点。
              // 也不能拿 hover.hour 去跟实时 nowHour 比：鼠标停在绿点上不动时 nowHour
              // 每分钟往前走，一比较就每分钟熄一次。所以判一次、存进 hover。
              // onHoverMove 里落在绿点热区（NOW_SNAP_PX）时 hour 被钉成 nowHour，
              // 这条判据因此精确等于「指针贴在绿点上」。
              (hover ? hover.onNow === true : tipAlways) ? jsx.jsx("circle", {
                className: "balance-pop__dot-ring",
                key: "ring" + nowSeq,
                cx: nowAnchor.x, cy: yOf(nowAnchor.acc), r: 6.4,
                style: nowSlide,
              }) : null,
              jsx.jsx("circle", {
                key: "dot" + nowSeq,
                // 颜色跟绿点**自己所在时刻**的峰谷走，不是跟「现在」走 ——
                // 扫描过程中绿点会经过高峰段和空闲段，颜色应当随它一起变，
                // 扫完之后 last.at 就等于 nowHour，两者自然合一。
                // ⚠️ 必须挂在同一个元素上用 class 切换，不能改 key 或条件渲染另一颗圆：
                // 换节点等于新建元素，transition 没有起点，仍然是一下变过去。
                className: "balance-pop__dot" + (dotPeriod === "peak" ? " balance-pop__dot--peak" : ""),
                cx: nowAnchor.x, cy: yOf(nowAnchor.acc), r: 3,
                style: nowSlide,
              }),
              // 鼠标手动指到此刻时**不画实心白点**：
              // 那里已经有绿点 + 白光圈，再叠一个白点就脏了
              // （2026-11-27 用户：「如果我手动重合 就不要哪个实心白点了」）。
              // ⚠️ 这个条件和上面一条必须**严格互斥**（同一判据取反），否则会出现
              // 「两个都不画」或「两个都画」。
              hover && hover.onNow !== true ? jsx.jsx("circle", {
                key: "hdot",
                className: "balance-pop__hover-dot",
                cx: xPlot(hover.hour), cy: yOf(hover.acc), r: 3,
              }) : null,
              ],
            }),
            // 左侧金额刻度（2026-11-27 用户：「刻度数字显示出来」）。
            // 画在绘图区左缘之外、且**不在 clip 组里** —— 放进去会连同曲线一起被裁掉。
            // 文字用整数：¥1 / ¥5 / ¥10 / ¥150，不补 .00，否则每行四个字符会挤到曲线上。
            // ⚠️ 标签要防重叠：阶梯步长在低额区很密（¥1~¥5 只占底部两成高度），
            // 五条线挤进二十来像素会把 ¥1~¥5 糊成一团黑块。网格线照画，**标签按间距跳着写**：
            // 与上一个已画标签的中心距不足 11px 就跳过，宁可少标几个也不能叠。
            // key 带上 maxY：换档时重挂一次，搭 CSS 淡入，
            // 否则数字会“啪”一下换成另一批（2026-11-27 用户：
            // 「除了光标和背景色块 其他的都跟着数值走」）。
            yLabels.map((v) => jsx.jsx("text", {
              // ⬇️ 用 targetMaxY 而不是 maxY：maxY 在插值期间每帧都变，
              // key 跟着变就等于每帧重挂、每帧重播淡入 —— 屏幕上就是一片乱闪。
              key: "yv" + targetMaxY + "-" + v,
              className: "balance-pop__axis balance-pop__axis--value"
                + (labelAnim ? " balance-pop__axis--value--anim" : ""),
              x: PAD_L - 2,
              // 最顶上那个刻度（就是 maxY 那一档）的 yOf 恰好等于 PAD_T = 6，
              // 文字 baseline 在 9、字号 11 → 顶部到 1px，几乎贴着色带边、被上面的
              // 卡片内边距压住，看上去就是「最顶上的刻度看不见」（2026-11-27 用户）。
              // 所以给 baseline 一个下限：再高也不低于 11。
              y: Math.max(yOf(v) + 3.5, 15),
              textAnchor: "end",
              children: "¥" + v,
            })),
            ticks.map((h) => jsx.jsx("text", {
              key: "t" + h,
              className: "balance-pop__axis",
              // 五个刻度一律居中压在各自的刻度线上（divider 也走 xPlot，位置对得死）
              x: xPlot(h),
              y: H - 3,
              textAnchor: TICK_ANCHOR,
              children: h + ":00",
            })),
            // 0 点 / 24 点的刻度线：标签之外再给色块两端一个起止标记
            // （2026-12-03 用户：「添加0点和24点的时间刻度」）。
            // 与标签一样走 xPlot，所以位置和折线、色块分界完全对齐。
            hh0Tick, hh24Tick,
          ],
          }),
          // 悬停提示：贴着鼠标位置，靠近两端时收进卡片内，别被 overflow:hidden 裁掉
          shownHover ? jsx.jsx("div", {
            key: "tip",
            className: "balance-pop__tip",
            // 跟随期间**不过渡**（2026-11-27 用户：「这个跟随动画有bug
            // 我指针速度太快就出现卡顿了」）。
            // mousemove 每帧都会改 left/top，而 CSS transition 每次都从头重开 →
            // 胶囊永远在追一个每 16ms 就变一次的目标，快速移动时就是一顿一顿的。
            // 现在只有**回位**（鼠标离开 → 常显「此刻」）走过渡，跟手时零延迟。
            className: "balance-pop__tip",
            // 靠边时改对齐方式而不是夹 left：夹了 tooltip 就和竖线脱开，
            // 不夹又会被 .balance-pop 的 overflow:hidden 切掉。
            style: tipPos(shownHover),
            // 两行：上行「时刻 累计 → 总额」，下行「本小时 → 该小时合计」。
            // 值按分钟吸附（见 onHoverMove 的 sFrac），同一分钟内数字不动，
            // 换分钟才跳一次 —— 不挂动画，闪的问题就没了。
            children: [
              jsx.jsxs("span", {
                key: "r1",
                className: "balance-pop__tip-row",
                children: [
                  // 时刻 + 「累计」必须包在一起：直接丢给 space-between 的话，
                  // 三个子元素会被拉成三列，「累计」被推到正中间、离时刻
                  // 一大截（2026-11-27 用户：「隔的太远了吧」）。
                  jsx.jsxs("span", {
                    key: "t",
                    className: "balance-pop__tip-left",
                    children: [
                      jsx.jsx("span", { className: "balance-pop__tip-time", children: shownHover.label }),
                      // 「累计」字样：光有时刻 + 金额看不出口径。
                      jsx.jsx("span", { className: "balance-pop__tip-tag", children: t("累计") }),
                    ],
                  }),
                  // key 里带**整数位数**（小数点的位置）：只有位数变化才重挂、才播滑入。
                  // ⚠️ 不能用字符串长度 —— ¥8.9808 和 ¥12.337 都是 7 个字符，
                  // 整数位从 1 位变 2 位的恰恰是 ￥ 会挪位置的那种情况，长度抓不到。
                  // 同位数内静默换值，不会像之前那样每帧重播动画闪成一片。
                  // 还没到的时段不给 ¥0.00（读起来像“花了 0 元”，实际是“还没发生”）。
              // 第二行很早就是这么做的，第一行按分钟化时漏了。
              jsx.jsx("span", {
                // ⚠️ 第一行 = **今日累计消耗**，不分过去 / 未来。
                // 曲线本身画的就是累计，报差分就变成「胶囊和曲线对不上」
                // （2026-11-27 用户圈着这一行：「上面是当前累计消耗」）。
                // 未来时段 buildHover 已经把 acc 置成 model.total，所以这里直接报就是
                // 「截到此刻的今日累计」；不再换成「暂未消耗」
                // （2026-11-27 用户：「我说的是第一行 显示累计消耗：今日消耗数值」）。
                // 四位小数，和副标题那个「累计 ¥x.xxxx」同一口径。
                key: "c" + popMoney(shownHover.acc).length,
                className: "balance-pop__tip-cost",
                children: popMoney(shownHover.acc),
              }),
                ],
              }),
              jsx.jsxs("span", {
                key: "r2",
                className: "balance-pop__tip-row",
                children: [
                  // 第二行左标签 = **整小时**区间（03:00-04:00）。
                  // 分钟化只改第一行（2026-11-27 用户圈着第二行：「小时还是不变 我说的是第一行的」）；
                  // 这一行保留整小时汇总，横向滑动时只在跨整点那一下变化。
                  jsx.jsx("span", {
                    key: "l",
                    className: "balance-pop__tip-hour",
                    children: shownHover.hourLabel,
                  }),
                  // 还没到的时段不给 ¥0.00 —— 那读起来像「花了 0 元」，
                  // 实际是「这段时间还没发生」（2026-11-26 用户：「显示 0 暂未产生消耗」）。
                  jsx.jsx("span", {
                    key: shownHover.future ? "vdone" : "v" + popMoneyTip(shownHover.hourCost).indexOf("."),
                    className: "balance-pop__tip-hourcost" + (shownHover.future ? " balance-pop__tip-hourcost--pending" : ""),
                    children: shownHover.future ? t("暂未产生消耗") : popMoneyTip(shownHover.hourCost),
                  }),
                ],
              }),
            ],
          }) : null,
        ] }),
        jsx.jsx("div", { className: "balance-pop__hr" }),
        jsx.jsx(TodayBreakdown, { bare: true, today }),
          ],
        }),
      });
    }

    // ─── 用量统计面板（点余额胶囊打开） ──────────────────────────────────
    // ⚠️ 这一段是 2026-11-26 从 old/package/lib/client.js 原样搬回来的：
    //     中途重写时只留了 4 组、丢了「账户余额」卡、「近期消耗」「日均与峰值」，
    //     用户一眼看出「少了不少东西」。原来的 6 组 + 4 张卡才是对的，别再精简。
function UsageStatsPanel({ onClose, panelRef, closing }) {
      const liveBalance = useBalance();
      const [heatmapTooltip, setHeatmapTooltip] = react.useState(null);
      // 加载进度条的「已用 X.Xs」—— 服务端一次返回、给不出百分比，但一个还在涨的数字
      // 就是"它没卡住"的直接证据（用户 2026-11-24：「加载时添加一个实时的加载条」）。
      const [statsElapsedMs, setStatsElapsedMs] = react.useState(0);
      const [state, setState] = react.useState(() => {
        const cached = getCachedUsageStats();
        return cached
          ? { loading: false, data: cached, error: "" }
          : { loading: true, data: null, error: "" };
      });
      const statsLoading = state.loading;
      react.useEffect(() => {
        if (!statsLoading) return undefined;
        const startedAt = Date.now();
        setStatsElapsedMs(0);
        // 100ms 一拍：数字"在跳"的感觉比每秒一次明显，代价可忽略（只是 setState 一个数值）。
        // 用 setTimeout 递归而不是 rAF —— DSH 渲染进程里 rAF 会被窗口可见性挂起。
        let timer = 0;
        const tick = () => {
          setStatsElapsedMs(Date.now() - startedAt);
          timer = setTimeout(tick, 100);
        };
        timer = setTimeout(tick, 100);
        return () => clearTimeout(timer);
      }, [statsLoading]);
      react.useEffect(() => {
        let disposed = false;
        fetchUsageStats().then(
          (data) => { if (!disposed) setState({ loading: false, data, error: "" }); },
          (error) => {
            if (disposed) return;
            setState({ loading: false, data: null, error: error && error.message ? error.message : String(error) });
          },
        );
        return () => { disposed = true; };
      }, []);
      react.useEffect(() => {
        const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
      }, [onClose]);

      const data = state.data;
      const stats = data && data.stats;
      // ⚠️ 兜底必须是**稳定引用**（2026-10-31 全量审查）。
      // 原来兜底成空数组字面量，stats 缺 days 时每次渲染都生成新引用，
      // 作为 useMemo 依赖就等于「依赖永远在变」—— 下面 heatmap / derived 的 memo 全部作废，
      // 白算一遍还是一样慢。改成模块级冻结常量。
      const days = stats && Array.isArray(stats.days) ? stats.days : EMPTY_ARRAY;
      const showHeatmapTooltip = react.useCallback((event, label) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;
        const center = rect.left + rect.width / 2;
        const top = Math.max(12, rect.top - 7);
        if (center < 162) {
          setHeatmapTooltip({ label, align: "left", style: { left: Math.max(12, rect.left), top } });
        } else if (center > viewportWidth - 162) {
          setHeatmapTooltip({ label, align: "right", style: { right: Math.max(12, viewportWidth - rect.right), top } });
        } else {
          setHeatmapTooltip({ label, align: "center", style: { left: center, top } });
        }
      }, []);
      const hideHeatmapTooltip = react.useCallback(() => setHeatmapTooltip(null), []);
      const heatmap = react.useMemo(() => {
        const cells = [];
        const maxTokens = Math.max(0, ...days.map((day) => Number(day.totalTokens || 0)));
        const firstDay = days[0] && days[0].date;
        const leading = firstDay ? (new Date(firstDay + "T00:00:00Z").getUTCDay() + 6) % 7 : 0;
        for (let i = 0; i < leading; i++) {
          cells.push(jsx.jsx("span", { className: "balance-heatmap-cell balance-heatmap-cell--blank" }, "blank-" + i));
        }
        for (let dayIndex = 0; dayIndex < days.length; dayIndex++) {
          const day = days[dayIndex];
          const tokens = Number(day.totalTokens || 0);
          const ratio = maxTokens > 0 ? tokens / maxTokens : 0;
          const level = tokens === 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
          const costText = "¥" + Number(day.cost || 0).toFixed(4);
          const sessionsText = String(Number(day.sessions || 0));
          const ariaLabel = day.date + t("，消耗 ") + formatTokens(tokens) + t(" Token，费用 ") + costText + t("，会话 ") + sessionsText;
          const tooltip = day.date + t(" · 消耗 ") + formatTokens(tokens) + t(" Token · 费用 ") + costText + t(" · 会话 ") + sessionsText;
          cells.push(jsx.jsx("button", {
            type: "button",
            tabIndex: -1,
            className: "balance-heatmap-cell" + (level > 0 ? " balance-heatmap-cell--" + level : ""),
            "aria-label": ariaLabel,
            onMouseEnter: (event) => showHeatmapTooltip(event, tooltip),
            onMouseLeave: hideHeatmapTooltip,
            onFocus: (event) => showHeatmapTooltip(event, tooltip),
            onBlur: hideHeatmapTooltip,
          }, day.date));
        }
        return cells;
      }, [days, hideHeatmapTooltip, showHeatmapTooltip]);
      const balance = liveBalance.balance || (data && data.balance);
      const total = stats && stats.total;
      const balanceText = balance
        ? String(balance.total_balance ?? "0.00") + " " + String(balance.currency || "CNY")
        : t("不可用");

      // —— 派生统计：全部对旧缓存 / 缺失字段容错（数值缺失按 0、数组缺失按空） ——
      const num = (v) => Number(v || 0);
      const derived = react.useMemo(() => {
        const t = total || {};
        const dayList = Array.isArray(days) ? days : [];
        const activeDays = dayList.filter((d) => num(d.totalTokens) > 0);
        const sumRange = (n) =>
          dayList.slice(-n).reduce(
            (acc, d) => {
              acc.tokens += num(d.totalTokens);
              acc.cost += num(d.cost);
              return acc;
            },
            { tokens: 0, cost: 0 },
          );
        const today = dayList.length > 0 ? dayList[dayList.length - 1] : null;
        const peakDay = activeDays.reduce(
          (best, d) => (best == null || num(d.totalTokens) > num(best.totalTokens) ? d : best),
          null,
        );
        const inputTokens = num(t.inputTokens);
        const cacheReadTokens = num(t.cacheReadTokens);
        const cacheWriteTokens = num(t.cacheWriteTokens);
        const outputTokens = num(t.outputTokens);
        const billedInput = inputTokens + cacheReadTokens + cacheWriteTokens;
        const activeCount = activeDays.length;
        return {
          activeCount,
          todayTokens: num(today && today.totalTokens),
          todayCost: num(today && today.cost),
          week: sumRange(7),
          month: sumRange(30),
          avgTokens: activeCount > 0 ? num(t.totalTokens) / activeCount : 0,
          avgCost: activeCount > 0 ? num(t.cost) / activeCount : 0,
          peakDay,
          inputTokens,
          cacheReadTokens,
          cacheWriteTokens,
          outputTokens,
          hitRate: billedInput > 0 ? cacheReadTokens / billedInput : 0,
          byModel: Array.isArray(t.byModel) ? t.byModel.filter((m) => m && num(m.totalTokens) > 0) : [],
          peakTokens: bucketTokens(t.peak),
          offpeakTokens: bucketTokens(t.offpeak),
          peakCost: num(t.peakCost),
          offpeakCost: num(t.offpeakCost),
          // 网页搜索 / 抓取：按次计费，不计入峰谷
          webSearchCalls: num(t.webSearchCalls),
          webFetchCalls: num(t.webFetchCalls),
          webSearchBillable: num(t.webSearchBillable),
          webFetchBillable: num(t.webFetchBillable),
          webToolCost: num(t.webToolCost),
        };
      }, [days, total]);
      const webBillingStarted = Date.now() >= WEB_TOOL_BILLING_START && Date.now() < WEB_TOOL_FREE_FROM;
      const fmtCost = (v) => "¥" + num(v).toFixed(4);
      const denomCost = num(total && total.cost) > 0 ? num(total.cost) : 1;
      const rangeDays = Number(stats && stats.rangeDays) || 90;

      const body = state.loading
        ? jsx.jsxs("div", {
          className: "balance-stats-progress",
          children: [
            // 圆形转圈：底环 + 亮弧，亮弧自己转、弧长呼吸（见 CSS 那两条 keyframes）
            jsx.jsx("svg", {
              className: "balance-stats-spinner",
              viewBox: "0 0 32 32",
              "aria-hidden": "true",
              children: [
                jsx.jsx("circle", { className: "balance-stats-spinner__track", cx: 16, cy: 16, r: 13 }),
                jsx.jsx("circle", { className: "balance-stats-spinner__arc", cx: 16, cy: 16, r: 13 }),
              ],
            }),
            jsx.jsx("div", { className: "balance-stats-progress__text", children: t("正在汇总会话记录…") }),
            statsElapsedMs > 0
              ? jsx.jsx("div", { className: "balance-stats-progress__elapsed", children: t("已用 ") + (statsElapsedMs / 1000).toFixed(1) + "s" })
              : null,
          ],
        })
        : state.error
          ? jsx.jsx("div", { className: "balance-stats-error", children: state.error })
          : jsx.jsxs(jsx.Fragment, {
              children: [
                !liveBalance.balance && data.balanceError ? jsx.jsx("div", { className: "balance-stats-error", children: t("余额：") + data.balanceError }) : null,
                jsx.jsxs("div", {
                  className: "balance-stats-top",
                  children: [
                    jsx.jsxs("div", {
                      className: "balance-stats-cards",
                      children: [
                        jsx.jsx(StatsCard, { label: t("账户余额"), value: balanceText }),
                        jsx.jsx(StatsCard, { label: t("90 天估算费用"), value: fmtCost(total && total.cost) }),
                        jsx.jsx(StatsCard, { label: t("90 天计费 Token"), value: formatTokens(Number(total?.totalTokens || 0)) }),
                        jsx.jsx(StatsCard, { label: t("活跃天数"), value: derived.activeCount + " / " + rangeDays + t(" 天") }),
                      ],
                    }),
                    jsx.jsxs("div", {
                      className: "balance-stats-heatmap-card",
                      children: [
                        jsx.jsxs("div", {
                          className: "balance-stats-section-title",
                          children: [
                            jsx.jsx("span", { children: t("近 90 天使用热力图") }),
                            jsx.jsxs("span", {
                              className: "balance-stats-legend",
                              children: [t("少"), 0, 1, 2, 3, 4].map((item, index) => index === 0
                                ? item
                                : jsx.jsx("i", { className: "balance-heatmap-cell balance-heatmap-cell--" + item }, "legend-" + item)).concat([t("多")]),
                            }),
                          ],
                        }),
                        jsx.jsx("div", { className: "balance-heatmap-wrap", children: jsx.jsx("div", { className: "balance-heatmap", children: heatmap }) }),
                      ],
                    }),
                  ],
                }),
                jsx.jsxs("div", {
                  className: "balance-stats-grid",
                  children: [
                    jsx.jsxs(StatsGroup, {
                      index: 0,
                      title: t("Token 构成"),
                      hint: t("缓存命中率 ") + (derived.hitRate * 100).toFixed(1) + "%",
                      children: [
                        jsx.jsx(StatsRow, { name: t("未缓存输入"), value: formatTokens(derived.inputTokens)}),
                        jsx.jsx(StatsRow, { name: t("缓存读取"), value: formatTokens(derived.cacheReadTokens)}),
                        jsx.jsx(StatsRow, { name: t("缓存写入"), value: formatTokens(derived.cacheWriteTokens)}),
                        jsx.jsx(StatsRow, { name: t("输出"), value: formatTokens(derived.outputTokens)}),
                      ],
                    }),
                    derived.byModel.length > 0
                      ? jsx.jsxs(StatsGroup, {
                          index: 1,
                          title: t("按模型"),
                          children: derived.byModel.map((item) =>
                            jsx.jsx(
                              StatsRow,
                              {
                                name: modelLabel(item.model),
                                value: fmtCost(item.cost) + " · " + formatTokens(Number(item.totalTokens || 0)),
                              },
                              "model-" + item.model,
                            )),
                        })
                      : null,
                    derived.peakTokens > 0 || derived.offpeakTokens > 0
                      ? jsx.jsxs(StatsGroup, {
                          index: 2,
                          title: t("时段拆分"),
                          hint: t("高峰占 ") + ((derived.peakCost / denomCost) * 100).toFixed(0) + "%",
                          children: [
                            jsx.jsx(StatsRow, {
                              name: t("高峰（×2）"),
                              value: fmtCost(derived.peakCost) + " · " + formatTokens(derived.peakTokens),
                            }),
                            jsx.jsx(StatsRow, {
                              name: t("空闲"),
                              value: fmtCost(derived.offpeakCost) + " · " + formatTokens(derived.offpeakTokens),
                            }),
                          ],
                        })
                      : null,
                    derived.webSearchCalls + derived.webFetchCalls > 0
                      ? jsx.jsxs(StatsGroup, {
                          index: 3,
                          title: t("网页工具"),
                          hint: webBillingStarted ? t("¥5 / 千次") : (Date.now() >= WEB_TOOL_FREE_FROM ? t("只算 token") : t("免费期内")),
                          children: [
                            jsx.jsx(StatsRow, {
                              name: "Search / Fetch",
                              value: derived.webSearchCalls + " / " + derived.webFetchCalls + t(" 次"),
                            }),
                            jsx.jsx(StatsRow, {
                              name: t("网页工具费用"),
                              // 11-18 12:00 起官方取消按次计费（服务端搜索只算 token，
                              // web_fetch 更是本地匿名 HTTP）。所以这里不能再报「计费 N 次」——
                              // 那 13 次全是 fetch，单价 0，报出来是 ¥0.0000 配「计费 13 次」，自相矛盾。
                              value: webBillingStarted
                                ? fmtCost(derived.webToolCost) + t(" · 计费 ") + (derived.webSearchBillable + derived.webFetchBillable) + t(" 次")
                                : Date.now() >= WEB_TOOL_FREE_FROM
                                  ? t("¥0 · 服务端搜索 / 本地抓取，只算 token")
                                  : t("免费期内 · 11-01 起按 ¥5 / 千次计费"),
                            }),
                          ],
                        })
                      : null,
                    jsx.jsxs(StatsGroup, {
                      index: 4,
                      title: t("近期消耗"),
                      children: [
                        jsx.jsx(StatsRow, {
                          name: t("今日"),
                          value: formatTokens(derived.todayTokens) + " · " + fmtCost(derived.todayCost),
                        }),
                        jsx.jsx(StatsRow, {
                          name: t("近 7 天"),
                          value: formatTokens(derived.week.tokens) + " · " + fmtCost(derived.week.cost),
                        }),
                        jsx.jsx(StatsRow, {
                          name: t("近 30 天"),
                          value: formatTokens(derived.month.tokens) + " · " + fmtCost(derived.month.cost),
                        }),
                      ],
                    }),
                    jsx.jsxs(StatsGroup, {
                      index: 5,
                      title: t("日均与峰值"),
                      children: [
                        // 日均 = 总额 / 活跃天，没有「占比」语义，因此不画条（否则是条空轨道）
                        jsx.jsx(StatsRow, {
                          name: t("日均（按活跃天）"),
                          value: formatTokens(derived.avgTokens) + " · " + fmtCost(derived.avgCost),
                        }),
                        jsx.jsx(StatsRow, {
                          name: derived.peakDay ? t("峰值日 ") + derived.peakDay.date : t("峰值日"),
                          value: derived.peakDay
                            ? formatTokens(Number(derived.peakDay.totalTokens || 0)) + " · " + fmtCost(derived.peakDay.cost)
                            : "—",
                        }),
                      ],
                    }),
                ] }),
                jsx.jsxs("div", {
                  className: "balance-stats-footer",
                  children: [
                    jsx.jsx("span", {
                      children:
                        t("已扫描 ") + String(stats?.scannedSessions || 0) + t(" 个会话") +
                        // 上限必须读用户实际设置（`statsSessionLimit` 默认 80），
                        // 原来硬编码「最近 200 个」—— 那是今日扫描上限，扫的是两件事，
                        // 文案长期在骗人（2026-10-31 全量审查）。
                        (stats?.limited
                          ? t("（为保证性能仅取最近 ") + String(settingsCache.value?.statsSessionLimit ?? 80) + t(" 个）")
                          : "") +
                        t("；按北京时间和实际模型峰谷价格估算，结果缓存 5 分钟。"),
                    }),
                    jsx.jsxs("div", {
                      className: "balance-stats-actions",
                      children: [
                        // 2026-11-13：统计面板底下原来还挂着一个跳官网的入口，用户说多余了，已删。
                        // 面板本身就在算用量，再挂一个外链只会让人以为官网那个才是准的。
                        // 官方「去充值」走同一个原生平台视口（带平台凭据，不用网页登录）
                        jsx.jsx("a", {
                          className: "balance-stats-link balance-stats-link--primary",
                          ...externalLink(TOP_UP_URL, "top-up"),
                          children: t("去充值"),
                        }),
                        // 「更多账号信息」对齐 DSH 原生账号卡片：开平台首页（外部窗口）
                        jsx.jsx("a", {
                          className: "balance-stats-link",
                          ...externalLink(PLATFORM_HOME_URL, null),
                          children: t("更多账号信息"),
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            });
      return jsx.jsxs("section", {
        ref: panelRef,
        className: "balance-stats-panel" + (closing ? " balance-stats-panel--closing" : ""),
        role: "dialog",
        "aria-label": t("余额与使用统计"),
        children: [
          jsx.jsxs("header", {
            className: "balance-stats-header",
            children: [
              jsx.jsxs("div", {
                children: [
                  jsx.jsx("h2", { className: "balance-stats-title", children: t("余额与使用统计") }),
                  jsx.jsx("p", { className: "balance-stats-subtitle", children: t("余额快捷菜单 · 双击打开 DeepSeek API 用量页") }),
                ],
              }),
              jsx.jsx("button", { className: "balance-stats-close", type: "button", onClick: onClose, "aria-label": t("关闭"), children: "×" }),
            ],
          }),
          jsx.jsx("div", { className: "balance-stats-body", children: body }),
          heatmapTooltip ? createPortal(jsx.jsx("div", {
            className: "balance-heatmap-tooltip balance-heatmap-tooltip--" + heatmapTooltip.align,
            style: heatmapTooltip.style,
            role: "tooltip",
            children: heatmapTooltip.label,
          }), document.body) : null,
        ],
      });
    }

    // ─── 旧版余额行用的钱包图标（footerStyle === "classic" 时才渲染） ──────
    function WalletIcon() {
      return jsx.jsxs("svg", {
        width: 16,
        height: 16,
        viewBox: "0 0 24 24",
        fill: "none",
        xmlns: "http://www.w3.org/2000/svg",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        children: [
          jsx.jsx("path", { d: "M21 12V7H5a2 2 0 0 1 0-4h14v4" }),
          jsx.jsx("path", { d: "M3 5v14a2 2 0 0 0 2 2h16v-5" }),
          jsx.jsx("path", { d: "M18 12a2 2 0 0 0 0 4h4v-4Z" }),
        ],
      });
    }

    // ─── 余额显示：单击统计，双击 DeepSeek 用量页，右键刷新 ─────────────
// 指针入场动画：从刻度 0 滑到当前时刻，只在页面生命周期的第一次挂载播一次。
// ⚠️ **不要用「模块加载时刻 + 时间窗口」判断**（试过，不行）：client 模块在页面启动早期就加载了，
//   而侧栏组件要等首屏渲染 + 会话恢复完才挂载，中间经常超过好几秒，于是动画被判定成"过期"、
//   指针直接落在终点 —— 用户看到的就是「当前不是从 0 开始的」（2026-10-30 第四次现场反馈）。
// 正确做法：用「是否已经播完过一次」的标记，播完才置位。挂载被中断 / StrictMode 双跑都能补播。
// POINTER_INTRO_MAX_AGE_MS 只是兜底上限，防止挂载后很久才展开侧栏又莫名滑一次。
const POINTER_INTRO_MAX_AGE_MS = 30000;
const PLUGIN_LOADED_AT = Date.now();
let pointerIntroDone = false;

// 时间轴指针：一根 2px 竖条，位置 = 此刻在当天的百分比。
//
// ⚠️ 四件事必须守住：
// 1) 位置由 **React state 渲染**（inline style），不是 ref 里手写 style.left ——
//    在 DSH 里 ref 拿不到 DOM，指针会永远停在 0%（2026-10-30 两次现场反馈）。
// 2) **不要用 requestAnimationFrame**：DSH 渲染进程里它会被窗口可见性挂起。
// 3) 它必须**独立成一个组件**：补间每拍都 setState，挂在 BalanceFooter 里会带着
//    余额行、时间轴、胶囊全部重渲染 —— 一次入场动画要重渲上百次整块 footer，
//    桌面版启动首屏本来就忙，那就是用户看到的「掉帧 / 初始化很卡」。
// 4) 稳态**不要**跑逐帧定时器：指针每分钟才动 0.069%（约 0.14px），按分钟对齐一次就够。
//    旧版稳态也跑 16ms 定时器，等于页面开着就一直 62Hz 唤醒，纯浪费。
function TimelinePointer() {
  // 入场动画 = 一条 CSS animation，React 全程只渲染 2 次（挂载一次、摘类一次）。
  //
  // ⚠️ 三条历史教训，都别再退回去：
  //   1) 逐帧 setState（16ms × 37 拍）会在重启 DSH 的首屏高峰上抢主线程 → 掉帧。
  //   2) 用 CSS transition + 延后一拍设终点，**有时候动画会被吞**：transition 的起点取
  //      「上一次样式计算的值」，而首屏繁忙时浏览器可能还没为这个元素算过样式，
  //      那次变更就被当成首次赋值，直接跳到终点、一帧都不播（2026-10-30 反馈「有时候重启时指针动画会吞掉」）。
  //   3) 所以现在用 animation：keyframes 里有**显式的 from/to**，不依赖上一次计算值。
  //      元素一插入就带着动画，opacity/left 从 3px 补到终点，浏览器时间线怎么排都不会漏播；
  //      首屏忙时它只会晚一点开始，但一定播完整。
  const [view, setView] = react.useState(() => {
    const expired = Date.now() - PLUGIN_LOADED_AT > POINTER_INTRO_MAX_AGE_MS;
    const wantIntro = !pointerIntroDone && !expired;
    // 排队（2026-11-02 用户要求「指针的动画排队 插件加载完再开始」）：
    // 闸门还没开就先挂 --pending 待在**0 点**，等 loadAnimDoneAt() 到了再挂 --intro
    // 从 3px 滑到当前时段。
    // ⚠️ 注意**不能**直接挂 --intro 挂着 CSS 动画等它 —— 那动画是从插入时刻起跑的，
    // 不存在"延迟起播"这回事。
    // ⚠️ 也**不能**像原来那样「待在终点 + 不可见」：用户 2026-11-02 第二十六轮要求
    // 「指针全程不要消失在时段条上」，所以待命位置必须是 0 点、而且看得见 —— 闸门一开
    // 顺着同一个点往右滑（keyframes from:3px 正好等于 0 点的落点），全程连续、不闪不消失。
    const waiting = wantIntro && Date.now() < loadAnimDoneAt();
    return {
      pct: waiting ? 0 : pointerPercent(Date.now()),
      intro: wantIntro && !waiting,
      pending: waiting,
    };
  });
  react.useEffect(() => {
    const expired = Date.now() - PLUGIN_LOADED_AT > POINTER_INTRO_MAX_AGE_MS;
    const wantIntro = !pointerIntroDone && !expired;
    // 与刷新白条（CSS 里 balance-wipe-head 的 .58s）同一个时长、同一条曲线。
    const INTRO_MS = 580;
    const IDLE_MS = 60000;
    let gateTimer = 0;
    let introTimer = 0;
    let idleTimer = 0;
    const idleIn = (now) => IDLE_MS - (now % IDLE_MS) + 30;
    const scheduleIdle = () => {
      idleTimer = setTimeout(tick, idleIn(Date.now()));
    };
    // 上一拍所属的那一天（北京时间 00:00 起点）。挂载时初始化 → 打开页面那一刻不会误播扫回动画。
    let lastDayStart = dayStartOf(Date.now());
    // 跨零点的次数，兼作 span 的 key：每次跨天都 +1 让节点重挂，CSS animation 才会重新起播
    // （只靠 class 的 true→false→true 在「一次睡过好几天」时会漏掉一次重播）。
    let sweepSeq = 0;
    function tick() {
      // 稳态：不带动画直接落位（每分钟才动 0.069%，跳过去看不出来），下一拍对齐到下一个整分钟。
      // 跨零点例外：那一拍带上 sweep，指针从右端扫回左端（见 CSS 的 --midnight）。
      const now = Date.now();
      const plan = pointerSweepPlan(lastDayStart, now);
      lastDayStart = plan.dayStart;
      if (plan.sweep) sweepSeq += 1;
      setView({ pct: pointerPercent(now), intro: false, pending: false, sweep: sweepSeq });
      scheduleIdle();
    }
    /** 闸门开：把落点按「现在」重算一次（等闸门这几百毫秒里时刻在走），再挂 --intro 起播。 */
    function playIntro() {
      setView({ pct: pointerPercent(Date.now()), intro: true, pending: false });
      introTimer = setTimeout(() => {
        // 到站：置位标记（之后的重挂载不再重播），并摘掉动画类。
        // animation 是 both，摘类前后都在终点，不会跳。
        pointerIntroDone = true;
        setView((v) => ({ pct: v.pct, intro: false, pending: false }));
        scheduleIdle();
      }, INTRO_MS + 40);
    }
    if (wantIntro) {
      // 和今日消耗、本会话消耗用**同一个**闸门：加载动画走完就一起起跑，谁也不排队等谁。
      const gateWait = afterLoadAnim(0);
      if (gateWait > 0) gateTimer = setTimeout(playIntro, gateWait);
      else playIntro();
    } else {
      scheduleIdle();
    }
    return () => {
      clearTimeout(gateTimer);
      clearTimeout(introTimer);
      clearTimeout(idleTimer);
    };
    // 依赖故意为空：只在挂载时读一次初值，之后由 CSS animation + 分钟对齐自己跑。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 刻度两端各留 2px 余量：指针 2px 宽、margin-left 让它以 left 为中心线，直接贴 0%/100%
  // 会有一半被父级 overflow 裁掉，看着就像指针跑到轨道外面去了。
  // 把 [0,100] 线性压进 [2px, 100% - 2px]：中心线 = inset + (p/100) × (宽 - 2 × inset)，
  // 展开成 calc 就是「p% + inset px - (p/100) × 2 × inset px」。
  // ⚠️ 2026-11-02 第二十七轮：3px → 2px（用户「指针的0点往左一个像素吧」）。
  //    `inset` 与两条 keyframes 的端点（`balance-ptr-in{from:2px}` / `balance-ptr-midnight{from:calc(100% - 2px)}`）
  //    **必须同值**：差 1px 的话「待命 0 点 → 入场起跳」和「跨零点扫回起点」都会当场跳一下。
  const pct = view.pct;
  const inset = 2;
  const shift = inset - (pct / 100) * 2 * inset;
  const pos = "calc(" + pct.toFixed(4) + "% + " + shift.toFixed(2) + "px)";
  // 跨零点扫回：次数兼作 key（每次跨天都重挂，animation 才会重播）。
  // 入场 / 隐身排队期间不挂 —— 那两个动作优先，别在首屏那一刻抢同一根竖条。
  const sweepSeq = view.sweep || 0;
  const sweepClass =
    !view.intro && !view.pending && sweepSeq > 0 ? " balance-footer__timeline-pointer--midnight" : "";
  return jsx.jsx("span", {
    key: "pointer-" + sweepSeq,
    className:
      (view.intro
        ? "balance-footer__timeline-pointer balance-footer__timeline-pointer--intro"
        : view.pending
          ? "balance-footer__timeline-pointer balance-footer__timeline-pointer--pending"
          : "balance-footer__timeline-pointer") + sweepClass,
    // left 给稳态用；--balance-ptr-to 是 keyframes 的终点（两者取值相同）。
    style: { left: pos, "--balance-ptr-to": pos },
  });
}

// 色带分布变化时的交叉淡入（2026-10-30 加，用户「如果第二天的时段分布不一样 时刻条里的颜色分布我需要有渐变动画」）。
//
// 色带是一条 linear-gradient，而 background-image 在 CSS 里 **不可插值** —— 直接换 gradient
// 永远是硬切：周五 → 周六（整条从「红绿相间」变成「通体绿」）会啪一下换掉，很扎眼。
// 所以做两层交叉淡入：新的那条从 opacity 0 淡到本该有的不透明度，盖住旧的那条，
// 播完把旧层摘掉。视觉上就是颜色分布自己慢慢挪过去。
//
// 触发时机只有两个，都不会天天发生：
//   1) 跨零点 —— 第二天的分布不同（工作日 ↔ 周末、节前 ↔ 假期）；
//   2) 节假日表刚同步完，把当天的口径纠正了。
// 没有定时器：只跟着传入的 gradient 字符串变化走，一天最多一次。
//
// 首挂不播（seq === 0 时不挂动画类）—— 色带不该有自己的入场动画，那会让首屏又多一份动效。
const BAND_FADE_MS = 620;
function TimelineBand(props) {
  const gradient = props.gradient;
  const [view, setView] = react.useState(() => ({ now: gradient, prev: null, seq: 0 }));
  // 分布变了：把当前这条降级成 prev（留在下面），新的那条顶上来并 +1 换 key。
  // key 变了才是新元素，CSS animation 才会重新播。
  react.useEffect(() => {
    setView((v) => (v.now === gradient ? v : { now: gradient, prev: v.now, seq: v.seq + 1 }));
  }, [gradient]);
  // 淡入播完再摘掉旧层，防止 prev 一天天堆下去。
  react.useEffect(() => {
    if (!view.prev) return;
    const timer = setTimeout(() => {
      setView((v) => (v.prev ? { now: v.now, prev: null, seq: v.seq } : v));
    }, BAND_FADE_MS + 80);
    return () => clearTimeout(timer);
  }, [view.prev, view.seq]);
  // seq === 0 是首挂，不带动画类；之后每一层都带，靠 key 变化重新起播。
  const fadeCls = view.seq > 0 ? " balance-footer__timeline-fade" : "";
  // --balance-band-to 是 keyframes 的终点 opacity：色带本体 1、泛光层保持原本的 .45，
  // 否则泛光会被动画拉成实心（它静态就是半透明的）。
  const layer = (cls, bg, to, key) => jsx.jsx("span", {
    className: cls + fadeCls,
    style: { background: bg, "--balance-band-to": to },
  }, key);
  const layers = [];
  if (view.prev) {
    layers.push(jsx.jsx("span", { className: "balance-footer__timeline-glow", style: { background: view.prev } }, "pg"));
    layers.push(jsx.jsx("span", { className: "balance-footer__timeline-band", style: { background: view.prev } }, "pb"));
  }
  layers.push(layer("balance-footer__timeline-glow", view.now, "0.45", "g" + view.seq));
  layers.push(layer("balance-footer__timeline-band", view.now, "1", "b" + view.seq));
  return jsx.jsx("span", { className: "balance-footer__timeline-clip", children: layers });
}

/* 今日等待胶囊两层光团的**起始相位**：每次挂载现取一次随机。
   为什么必须随机：两层光团的 animation-delay 原来写死 -.5s / -1.1s，于是每次重挂
   （展开侧栏 / 切会话 / 重开 DSH）第一帧都落在同一姿态，B 那团 .72 的亮芯正好被
   推到右下角 —— 用户 2026-10-31：「每次开始动画的时候 都是右下角发白」。
   而且挂载→出值→擦出 这条时序本身是确定的（余额就绪后 +560ms 发请求、约 400ms 回），
   所以连擦出那一瞬间的光团相位每次也基本一致，两次录像截出来能一模一样。
   取随机相位后整条时序被去同步，各次不再复读。
   ⚠️ 必须用 useState 的初始化函数取值 —— 每次挂载算一次。放在渲染体里直接
   Math.random() 会让每次余额轮询重渲染都换一次相位，光团原地乱跳。 */
const TODAY_FLOW_PERIOD_A_MS = 1400;
const TODAY_FLOW_PERIOD_B_MS = 2200;
function makeTodayFlowStyle() {
  // 只在周期的 20%~80% 里取：两端是 ease-in-out 速度趋 0 的位置，
  // 落在那里会重演「刚加载出来看着没在动」。
  const fracA = 0.2 + Math.random() * 0.6;
  const fracB = 0.2 + Math.random() * 0.6;
  return {
    "--today-flow-a": "-" + (fracA * TODAY_FLOW_PERIOD_A_MS / 1000).toFixed(3) + "s",
    "--today-flow-b": "-" + (fracB * TODAY_FLOW_PERIOD_B_MS / 1000).toFixed(3) + "s",
  };
}

// ── 侧栏底部同排入口数（2026-11-24）────────────────────────────────────────
//
// 宿主把那一条放在 footerActions 里（display:flex、row、不换行）。我们只读、不改它：
// 数一下同一排有几个可见入口，超过 1 个就把自己收缩成「只留金额」的精简态。
//
// ⚠️ 测量纪律（AGENTS 记过一整版的坑）：
//   [data-slot="sidebar.footer.action"] 是 SlotOutlet 的出口容器，display:contents
//   —— 不生成盒子，getBoundingClientRect() 全 0。所以数的是它的**子元素**（真元素），
//   而且每个注册项各有一个 outlet，必须遍历 row 下**所有** outlet 才数得全
//   （只 querySelector 一个会漏掉 dsh-mobile 的「移动访问」）。
function measureFooterCrowd() {
  try {
    if (typeof document === "undefined") return 1;
    const outlet = document.querySelector('[data-slot="sidebar.footer.action"]');
    const row = outlet?.parentElement ?? null;
    if (row === null) return 1;
    const shown = (n) => n !== null && n !== void 0
      && typeof n.getClientRects === "function" && n.getClientRects().length > 0;
    let count = 0;
    for (const node of Array.from(row.children)) {
      if (node?.getAttribute?.("data-slot") === "sidebar.footer.action") {
        for (const inner of Array.from(node.children)) if (shown(inner)) count += 1;
      } else if (shown(node)) {
        count += 1;
      }
    }
    return count;
  } catch {
    return 1;
  }
}
/** 同排是否还有别的入口（有就收缩成只留金额）。 */
function useFooterCompact() {
  const [crowded, setCrowded] = react.useState(false);
  react.useEffect(() => {
    let disposed = false;
    const sync = () => {
      if (disposed) return;
      const next = measureFooterCrowd() > 1;
      setCrowded((prev) => (prev === next ? prev : next));
    };
    sync();
    const onResize = () => sync();
    if (typeof window !== "undefined") window.addEventListener("resize", onResize);
    let ro = null;
    let mo = null;
    try {
      const outlet = document.querySelector('[data-slot="sidebar.footer.action"]');
      const row = outlet?.parentElement ?? null;
      const footArea = row?.parentElement ?? null;
      if (typeof ResizeObserver === "function") {
        ro = new ResizeObserver(sync);
        if (footArea !== null) ro.observe(footArea);
        if (row !== null) ro.observe(row);
      }
      // 别的插件挂载/卸载发生在**别的** outlet 上，所以要盯整棵子树
      if (typeof MutationObserver === "function" && row !== null) {
        mo = new MutationObserver(sync);
        mo.observe(row, { childList: true, subtree: true });
      }
    } catch {
      // 观察器不可用就只靠 resize
    }
    const t1 = setTimeout(sync, 60);
    const t2 = setTimeout(sync, 260);
    return () => {
      disposed = true;
      clearTimeout(t1);
      clearTimeout(t2);
      if (typeof window !== "undefined") window.removeEventListener("resize", onResize);
      if (ro !== null) ro.disconnect();
      if (mo !== null) mo.disconnect();
    };
  }, []);
  return crowded;
}

    // ── 余额卡片的收起状态（跨 BalanceFooter / UsageCostLine 共用）──
    // 左侧余额卡片收起时，右侧「本会话消耗估算」也要同步隐藏。两个组件分别注册在不同
    // slot 里，不能用各自的 useState；这里放一个最小外部 store，谁切换就通知所有订阅者。
    const REFINED_COLLAPSED_KEY = "balance-card-collapsed";
    let refinedCollapsedValue = (() => {
      try { return localStorage.getItem(REFINED_COLLAPSED_KEY) === "1"; } catch { return false; }
    })();
    const refinedCollapsedListeners = new Set();
    function setRefinedCollapsedValue(next) {
      const value = next === true;
      if (refinedCollapsedValue === value) return;
      refinedCollapsedValue = value;
      try { localStorage.setItem(REFINED_COLLAPSED_KEY, value ? "1" : "0"); } catch { /* 私有模式忽略 */ }
      for (const listener of refinedCollapsedListeners) {
        try { listener(); } catch { /* 单个订阅者异常不影响其它 */ }
      }
    }
    function useRefinedCollapsedValue() {
      const [, rerender] = react.useState(0);
      react.useEffect(() => {
        const listener = () => rerender((n) => n + 1);
        refinedCollapsedListeners.add(listener);
        return () => { refinedCollapsedListeners.delete(listener); };
      }, []);
      return refinedCollapsedValue;
    }

    function BalanceFooter({ wide }) {
      // 同排还有别的入口时收缩成「只留金额」（见 useFooterCompact 那段注释）
      const crowded = useFooterCompact();
      const crowdClass = crowded ? ' balance-footer--compact' : '';
      const state = useBalance();
      const settings = useSettings();
      const today = useToday();
      // 窗口缩到很窄时整块不显示（2026-11-03 用户：「窗口缩到最小的时候 这俩悬浮窗直接隐藏」）。
      // ⚠️ 必须待在这一片（所有 return 之前），理由见下面这条注释。
      const narrowWindow = useNarrowWindow();
      // 余额卡片的「收起 / 展开」状态：只在本地界面偏好里记住，不写服务端设置。
      // 关闭后不整块卸载：还留一个「＋ 当前 · 优惠时段 / 高峰时段」小胶囊在原地，点击即可恢复。
      // 放在所有早退 return 之前，保证 hooks 数量恒定。
      const refinedCollapsed = useRefinedCollapsedValue();
      const toggleRefinedCollapsed = (event) => {
        if (event && typeof event.stopPropagation === "function") event.stopPropagation();
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        setRefinedCollapsedValue(!refinedCollapsed);
      };
      // 切换会卸载当前按钮，键盘焦点要主动交给新状态里的控件，不然会掉回页面根。
      const refinedCollapseRef = react.useRef(null);
      const refinedReopenRef = react.useRef(null);
      const refinedWasCollapsedRef = react.useRef(refinedCollapsed);
      react.useEffect(() => {
        if (refinedWasCollapsedRef.current === refinedCollapsed) return;
        refinedWasCollapsedRef.current = refinedCollapsed;
        const target = refinedCollapsed ? refinedReopenRef.current : refinedCollapseRef.current;
        if (target && typeof target.focus === "function") target.focus();
      }, [refinedCollapsed]);
      // ⚠️⚠️ 今日金额的派生值与 hook 必须待在这一片（所有 return 之前）。
      // 组件下半部分有多条早退分支：state.status === "error" / !state.balance / depleted，
      // 首帧 balance 还是 null 就走 2778 那条 return；等数据回来那一帧才继续往下执行。
      // 一旦把 hook 放在早退之后，两次渲染的 hook 数量就不同 —— React 抛
      // "Rendered more hooks than during the previous render"，整个余额行崩溃，
      // 错误边界一兜，左下角就空了（2026-10-31 用户反馈「左下角的显示消失了」）。
      // 记牢：BalanceFooter 里新增的任何 hook 都只能加在这一片。
      const todayCost = today !== null && Number.isFinite(Number(today.cost)) ? Number(today.cost) : null;
      // 显示精度固定 2 位（见 todayDecimals）。
      const todayText = todayCost === null ? null : todayCost.toFixed(todayDecimals(todayCost));
      // 两个小窗的数据源。⚠️ 必须在这一片（所有早退 return 之前）取值 ——
      // 和 todayCost 同一个理由：早退分支之后取会让两次渲染的 hook / 变量数量不同。
      // `today` 是 useToday() 的整份对象（含 bySession / sessionTitles / hourly / pluginCost）。
      const todayForPop = today;
      // ⚠️ `state.balance` 是**对象**（{total_balance, currency, ...}），金额在 total_balance 上，
      // 而且它是字符串。直接 Number(state.balance) 会得到 NaN → 曲线永远画不出来。
      // 用 total_balance（= 充值余额，与胶囊显示的主数字同源），别用「充值+赠送」的和。
      const balanceForPop = (() => {
        const raw = state !== null && state.balance !== null && typeof state.balance === "object"
          ? state.balance.total_balance
          : null;
        const n = Number(raw);
        return Number.isFinite(n) && n >= 0 ? n : null;
      })();
      const [todayRoll, setTodayRoll] = react.useState(null);
      // 今日等待胶囊的光团起始相位：**每次挂载随机一次**（见 makeTodayFlowStyle 的注释）。
      // 不能用 useRef 装 —— 那样每次渲染都会重新算；useState 的初始化函数只跑一次。
      const [todayFlowStyle] = react.useState(makeTodayFlowStyle);
      const lastTodayTextRef = react.useRef(null);
      usePrePaintEffect(() => {
        const prev = lastTodayTextRef.current;
        lastTodayTextRef.current = todayText;
        // 从等待态第一次拿到真实值：这是「首次出场」，走 CSS 入场动画（--enter），
        // 不进滚动分支 —— 滚格子前 40% 是全透明的，从空白升起时看着就是硬切。
        if (todayText === null || prev === null) return;
        if (prev === todayText) return;
        // 首屏数据还没定型（?today=1 的 partial 补拉阶段）：这里的变化是「同一次计算
        // 算完了」，不是有新消耗，只换基准、不播滚动。否则会先按快照揭幕、3 秒后补拉
        // 的数顶上来时再滚一次 —— 用户看到的就是「刚加载完今日消耗，下一秒就动了」
        // （2026-10-31 反馈）。定型之后（settled）所有变化照常滚动。
        if (!todayCache.settled) return;
        setTodayRoll({ from: prev, to: todayText, at: Date.now() });
      }, [todayText]);
      // 值变成 null（今日数据没了）时清空，避免拿旧基准继续滚。
      react.useEffect(() => {
        if (todayText === null) setTodayRoll(null);
      }, [todayText]);
      // 滚完定格：摘掉 animation 声明，展开侧栏不再重播
      useRollSettle(todayRoll, setTodayRoll);

      // 入场动画只播一次：拿到值后 300ms 摘掉 --enter（CSS 时长 260ms + 40ms 余量）。
      // 不摘的话每次 todayRoll 结束回到静态分支都会重播一遍。
      // ⚠️ 这个时刻同时决定**底层加载动画（mist）什么时候卸载** —— 揭幕期间它盖在数字上面，
      // 只露出没扫到的区域（用户 2026-10-31 要求）。卸载必须紧跟动画结束：早了会在
      // 数字还没铺满时露出空白，晚了则数字已完全盖住、mist 还会多挡 100ms（能看出来）。
      // ⚠️ 260ms 是 2026-10-31 定的（460 → 340 → 260，两轮「快一点」+「擦除的速度有点慢」）。
      // **不要顺手把这个 300 和下面 label 位移的 .46s 一起改** —— 那个是「今日」二字
      // 跟着金额宽度变化滑动用的过渡，和揭幕是两件事，它的时长另有标定理由。
      // 余额行「从下往上擦出」——加载态已经不渲染任何东西了（原来那行「余额加载中…」
      // 和余额胶囊高度不同，叠上今日消耗后整块高度对不齐），所以值到达时用这条遮罩
      // 从底部往上扫一遍：没扫到的区域不显示，和今日揭幕同一套擦除机制，只是方向换成正交。
      //
      // ⚠️ **标记必须在初始化时就写**（2026-10-31 第五轮）。原来是在 380ms 的定时器里
      // 写 globalThis，而那个定时器会被 effect cleanup 清掉 —— 只要你在这几百毫秒内
      // 折叠/展开一次，标记就永远设不上，下次挂载又是「首次」→ 再播一遍。
      // 用户反复看到「展开一瞬间数字又跳」，根子就在这里。
      // 现在改成：初始化时若还没播过，就**当场**把标记写成 true，再由本次挂载播一次。
      // 定时器只负责收尾（把 --enter 摘掉），即使被取消，标记也已经落定。
      // 启动入场动画：DSH 启动 / 插件重载 / 页面刷新时，余额第一次出现从下往上擦出
      // （用户 2026-10-31 原话：「添加一个从下到上的动画跟浪潮一样 滑动上去
      // 没滑到的地方不显示 一样的擦除机制」）。
      //
      // 授权只问 animOnce 一次，**不再依赖任何定时器**：
      //   · 首次挂载 → true → 挂 --enter-up → 播一次
      //   · 任何一次重挂（折叠/展开侧栏都会重挂）→ false → 类根本不挂 → 播不了
      //   · 页面刷新 / 插件重载 → 模块重新求值、台账清空 → 又能播一次（这是想要的）
      // 定时器只负责「播完把类摘掉」，即使被 cleanup 取消也无所谓 —— 授权已经落定，
      // 下一轮挂载本来就是 false。
      const [enterUp, setEnterUp] = react.useState(() => animOnce("footer-enter"));
      react.useEffect(() => {
        if (!enterUp) return;
        // 等余额真的到了再起算（余额是纯网络，实测 419ms；从这里计时才不会
        // 出现「计时走完、数字才到」导致动画根本没播的情况）
        if (!state.balance) return;
        // 340ms 动画 + 40ms 余量
        const id = setTimeout(() => setEnterUp(false), 380);
        return () => clearTimeout(id);
      }, [enterUp, state.balance]);
      // 四个渲染分支共用，漏一处就会有一条路径不播动画。
      const footerEnterClass = enterUp ? " balance-footer--enter-up" : "";

      // ── 唯一的「展开兜底」（2026-10-31 方案 3）──────────────────────────────
      // DSH 折叠侧栏时要么把 footArea 设成 display:none、要么把组件卸载，
      // 两条路都会让挂在元素上的 CSS 动画从 0 秒重播。所以这里只有一件事：
      // 重新可见时，把所有「事件驱动」的动画状态统一清零。
      // 「只许播一次」的动画（今日首播 / 余额入场）不在这里处理 —— 它们由
      // 模块级台账 animOnce 授权，重挂时读到的就是 false，压根没有动画可播。
      const clearAnimations = react.useCallback(() => {
        setRevealSeq(0);
        setWaveToken(0);
        setRoll(null);
        setTodayWipe({ seq: 0, done: true });
        setTodayRoll(null);
        setEnterUp(false);
      }, []);
      react.useEffect(() => {
        let wasHidden = false;
        const timer = setInterval(() => {
          if (typeof document === "undefined") return;
          // 窗口不可见时直接跳过：getClientRects() 会强制一次 layout，140ms 一次就是
          // 每秒 7 次无谓的整页重排（2026-10-31 全量审查）。看不见的时候没人观察动画，
          // 这里也不改 wasHidden —— 回到可见后的下一拍（≤140ms）照常判定，行为不变。
          if (document.visibilityState !== "visible") return;
          const el = document.getElementById("balance-footer-root");
          if (el === null) return;
          // getClientRects() 为空 = 祖先 display:none（或自身不可见），即「已折叠」
          const visible = el.getClientRects().length > 0;
          if (!visible) {
            wasHidden = true;
            return;
          }
          if (!wasHidden) return;
          wasHidden = false;
          clearAnimations();
        }, 140);
        return () => clearInterval(timer);
      }, [clearAnimations]);

      // 「今日揭幕已经播过」——记在**模块级**，不放组件 state。
      // 折叠/展开侧栏会让 BalanceFooter 卸载重挂，state 全部归零；而揭幕
      // （__body 上的 balance-today-num-wipe）是挂在元素上的 CSS 动画，节点一重建就从头播，
      // 用户看到的就是「点侧边栏按钮导致今日消耗数字滚一下」（2026-10-31 反馈）。
      // 今日是全局数（不分会话），所以用一个布尔就够，不需要按 sessionId 记。
      // 「今日」的擦出动画：**值变了就播，展开侧栏不播**（2026-10-31 第十轮）。
      // 之前有两版都是错的：
      //   ① 动画无条件挂在 __body 上 → 每次有值/每次重挂都播；
      //   ② 改成「整页只播一次」的布尔闸门 → 用户立刻发现「擦出动画怎么改成这样了」，
      //      因为今日数值刷新（扣费）时也再也不播了，观感退化成硬跳。
      // 现在用一个序号：todayText 每变一次 +1，序号即 key，只有它变了才重新挂载播动画。
      // 展开侧栏时序号不变 → 本来不会重播；再叠上下面的可见性清零（display:none
      // 的元素重新显示时 CSS 动画会从 0 秒重播）就彻底安全。
      // 擦出序号 + 「这次擦出播完了没有」，**必须是同一个 state**（2026-10-31 第三轮：
      // 「今日加载的动画 未扫过的区域动画不要初始化 继续播放」）。
      // 拆成两个 state 会漏出一整帧：todayText 变成值的那个 commit 里，todayWipeDone
      // 还是上一轮的 true，而雾的卸载条件（todayCost !== null && todayWipeDone）当场成立
      // → 雾被卸载；等 effect 再把 done 置 false，下一次渲染才把它重新挂上去。
      // 于是右半边（没扫到的那块）的加载动画是**全新插入的 DOM**，
      // ::before / ::after 两层 radial 光团的 CSS 动画从 0 秒重播 —— 用户看到的就是
      // 「未扫过的区域闪回初始形状」。合并成一个对象后，「新值 + 未播完」在同一次
      // setState 里一起生效，DOM 节点自始至终没离开过，动画一路接着播。
      const [todayWipe, setTodayWipe] = react.useState({ seq: 0, done: true });
      // 拆成两个局部量只是给下面所有读点（含 FAB 与各条 selftest 断言）保留原名。
      const todayWipeSeq = todayWipe.seq;
      const todayWipeDone = todayWipe.done;
      // 「这次擦出播完了没有」。它在擦出期间必须是 false —— 因为 mist（加载动画）
      // 要靠它决定何时卸载：用户 2026-10-31 明确要的效果是
      // 「只显示扫过区域的数字，没扫到的还是原来的加载动画」，
      // 也就是擦出过程中 mist 必须还在、盖住右半边；扫完才撤。
      // done 与 seq 同一个 state，见上面的注释。
      // ⚠️ 必须是 paint 之前跑的 effect（usePrePaintEffect，2026-10-31 第十六轮）。
      // 用 react.useEffect 的话它在 paint 之后才跑，于是"值到手"那一帧先被画出来是
      // done=true 的状态：雾层拿到 --clear（全透明），下一帧才翻成 --wipe 从 0% 重新盖住 ——
      // 肉眼就是「数字先闪现一帧、然后被雾盖住再扫一遍」。挪到 paint 前，这一次 commit
      // 重渲染完才出图，第一张图就是雾已经盖好的擦出首帧。
      usePrePaintEffect(() => {
        if (todayText === null) {
          animWrite("today-last", null);
          // 回到等待态 = 下一次出值要重新擦一遍。
          // 跨天归零、切会话待算、首屏还没算出来都会走到这里。
          animWrite("today-pending", true);
          return;
        }
        // ⚠️ 「上次的值」必须存在**模块级台账**里，不能用组件 ref（2026-10-31 方案 3）。
        // 折叠/展开侧栏会让 BalanceFooter 重挂、ref 归零 → 本次 effect 会误判成
        // 「值变了」→ 又擦一遍。这就是「展开会重播扣费动画」的最后一条漏网路径。
        // 台账在模块级：重挂时记得上次的值，只有真的变了才往下走。
        if (animRead("today-last") === todayText) return;
        animWrite("today-last", todayText);
        // ⚠️ 擦出的判据是「**是不是从等待态跳出来的**」，不是「是不是第一次出值」，
        // 也不是「值有没有变」。三者的区别（2026-10-31 两轮踩完）：
        //   · 只看「值变了」  → 今日是每几秒自动补拉的活数据，一次对话里会反复擦，
        //                       看起来像整块在重新加载（用户：「自动更新时会触发擦出」）。
        //   · 只看「第一次」  → 整个页面生命周期只擦一次，刷新后/跨天后/切会话后
        //                       再也看不到擦出（用户：「我的动画呢 只有加载动画」）。
        //   · 看「等待态出口」→ 每次从 null 到有值都擦一次，纯数值刷新只滚动。这才是对的。
        if (animRead("today-pending") !== true) return;
        animWrite("today-pending", false);
        // ⚠️ seq 和 done 必须**在同一次 setState 里**一起翻，这是「未扫过的区域不要
        // 初始化」的关键：分开写就会漏出「done 还是 true」的那一帧，雾被卸载又重挂。
        setTodayWipe((w) => ({ seq: w.seq + 1, done: false }));
        // ⚠️ 这里**不要**开计时器（2026-10-31 审查发现的高危 bug）。
        // 计时器原来写在这个 effect 里，cleanup 是 clearTimeout(id)。可这个 effect 的依赖是
        // todayText —— 今日是每几秒自动补拉的活数据，只要补拉在 300ms 内再来一次，
        // cleanup 就会把计时器取消，而本 effect 因为 today-pending 已经翻成 false 会直接
        // return、不再补一个新的。结果 done 永久停在 false：雾永远盖着、数字再也
        // 看不见，且不会自愈（后续任何一次刷新都走的是同一条 return 路径）。
        // 现在只负责递增序号，由下面那个依赖 todayWipeSeq 的 effect 独占计时器 ——
        // 它的 cleanup 只在下一次真的重新擦出时执行，普通数值刷新碰不到它。
      }, [todayText]);
      // 擦出的收尾：序号每变一次就重开一个 300ms 的窗口，窗口结束才摘掉雾。
      // 260ms 是 CSS 那条动画的时长，+40ms 余量；早了露空白、晚了雾多挡一截。
      react.useEffect(() => {
        if (todayWipeSeq === 0) return undefined;
        const id = setTimeout(() => setTodayWipe((w) => ({ seq: w.seq, done: true })), 300);
        return () => clearTimeout(id);
      }, [todayWipeSeq]);
      // ⚠️ 滚动结束后**不要**把 todayRoll 置回 null（用户 2026-10-31：「被滚动的数字
      // 即将滚动到位时会有变化，看着很割裂」）。动画是 forwards，420ms 播完就停在终点，
      // 清空状态会让整串从 dghost/dout/din 结构切成单个静态 dcell —— 两种结构的高度
      // 与基线有亚像素差，看着就是"到头又跳一下"。保持滚动态，节点不动，视觉连续。
      // 下一次数值变化时 effect 会把它换成新的 roll（key 换掉、动画重播）。
      // 订阅浪潮计数器：右键时递增，触发重渲染；波浪层用 waveSeq 当 key 重挂来重播动画
      // ⚠️ 白光必须由**组件内的 token** 驱动，不能用模块级的 `waveSeq` 判断（2026-10-31 第二轮）：
      // `waveSeq` 是模块级变量，重挂不归零；一旦右键刷新过或发生过消费刷新，它就永远 > 0，
      // 之后每次折叠/展开侧栏（组件重挂、DOM 重建）都会把白光从头播一遍。
      // 这就是「打开 dsh 之后没消费就没事，一旦产生消费，点收起/展开就还有这个 bug」的原因。
      // `waveToken` 初值 0 = 本次挂载还没收到过 emitWave → 不渲染白光；
      // 只有真正右键（emitWave）才 +1，节点才出现、动画才播。
      const [waveToken, setWaveToken] = react.useState(0);
      // 水波圆心（相对 FAB 的局部坐标）。null = 没收到点击位置，涟漪退回卡片中心。
      const [waveOrigin, setWaveOrigin] = react.useState(null);
      react.useEffect(() => {
        // 每次右键都同步抄一份圆心：waveOriginPoint 是模块级的，
        // 只在 emitWave 传了坐标时才更新，所以展开态右键（余额行）也会写进去，
        // 但收起态只在它自己挂载且右键时才渲染涟漪，不影响。
        const listener = () => {
          setWaveToken((n) => n + 1);
          setWaveOrigin(waveOriginPoint);
        };
        waveListeners.add(listener);
        return () => waveListeners.delete(listener);
      }, []);

      // ── 自动刷新的数字滚轮 ────────────────────────────────────────────────
      // 金额一变化就播一次：旧值向上滑出、新值从下方滑入，像翻页计数器。
      // 手动刷新（4s 内右键过）由白条负责，这里直接跳过，避免两种动效打架。
      const rollText = state.status !== "error" && state.balance
        ? String(state.balance.total_balance ?? "") + " " + (state.balance.currency || "CNY")
        : null;
      const [roll, setRoll] = react.useState(null);
      const lastRollTextRef = react.useRef(null);
      // 手动擦出时的底层内容＝「上一帧显示的值」。ref 天然滞后一帧，正好就是它。
      // 用户 2026-10-30 的原话：「没被光条扫到的区域接着显示 不要直接消失了」——
      // 所以扫过的那层（sweep）才是新内容，没扫到的部分由 base 撑着，仍是旧值。
      const revealBaseRef = react.useRef(null);
      react.useEffect(() => {
        if (rollText !== null) revealBaseRef.current = rollText;
      }, [rollText]);
      // 擦出真正的驱动源：**手动刷新 + 金额确实变了**才 +1（用户 2026-10-31：
      // 「这个扣费 bug 又出现了，手动刷新如果余额变了就变啊，没变就不要硬变」）。
      // 不能用 `"reveal-" + waveSeq` —— 那样每次右键都从 0 重播擦除，金额一模一样也照擦，
      // 看着就是"没扣费却硬变"。也不能把 totalText 塞进 key —— 自动刷新也会变 key，
      // 而自动刷新本来就该只滚不擦，两者叠加又是一种重影。
      // 是否"手动"由 `state.manual`（响应自带）决定，见下面 usePrePaintEffect。
      const [revealSeq, setRevealSeq] = react.useState(0);
      // 用 usePrePaintEffect（优先 useLayoutEffect）：必须在浏览器 paint 之前就把 roll 挂上，
      // 否则这一帧画的是纯文本新值、下一帧才变成滚动格 —— 用户看到的就是"数字比动画先播"。
      usePrePaintEffect(() => {
        const prev = lastRollTextRef.current;
        lastRollTextRef.current = rollText;
        // 归属由响应自己带：`state.manual` 是这次余额变化的来源。
        // **手动 → 只擦除、绝不滚动**；**自动 → 只滚动、绝不擦除**（用户 2026-10-31：
        // 「手动更新时擦除样式的 然后滚动就不要了 分清楚了」）。
        // 这条判据精确到请求，不再有"时间窗猜错"的可能。
        const manual = state.manual === true;
        // ⚠️ 预览值生效时**一律不滚**，直接把 roll 定成静态（2026-11-24）。
        // 预览是从真实余额一步跳到 99999.00，整数位从 2 位变 5 位：buildRollCells 会把旧值
        // 左侧补空位对齐，可动画只有 420ms，两串数字在中途同框；预览页刷新频率高、动画还没走完
        // 就重渲染，屏幕上就成了 `99999.00CNY` 压着 `12.98CNY` 的乱码。
        // 预览本来只为量宽度，不要动画。
        if (balancePreviewValue() !== null) {
          setRoll(null);
          return;
        }
        if (rollText === null || prev === null || prev === rollText) return;
        if (manual) {
          // 手动刷新期间不滚（擦除已经给足反馈），但**必须把 roll 同步到当前值**。
          // 只 `return` 的话 `roll` 还停在上一次的 `from`，而下面渲染用
          // `buildRollCells(roll.from, rollText)` —— 旧 from 配新 rollText 是两个不同数字，
          // 动画 key（roll.at）又没换，两串数字直接叠在一起糊掉。
          setRoll({ from: rollText, to: rollText, at: Date.now() });
          // 值确实变了（上面已确认 prev !== rollText）→ 擦一次。值没变根本走不到这里。
          setRevealSeq((n) => n + 1);
          return;
        }
        setRoll({ from: prev, to: rollText, at: Date.now() });
      }, [rollText, state.manual]);

      // 逐位拆开：只在真正变了的数位上做上下滚动。实现见模块级的 buildRollCells ——
      // 「本会话消耗」用的是同一个函数，两处滚动因此逐格一致（2026-10-30 用户要求）。
      // 用「当前文本」而不是 roll.to 作终点：滚动结束后状态不再清空，若期间数值又变了
      // 但还没产生新 roll，用 roll.to 会显示上一轮的值。from 仍是上一轮起点，动画照常。
      const rollCells = roll === null ? null : buildRollCells(roll.from, rollText);
      // 同上：滚完保持滚动态，不要切回静态结构（会造成"到头跳一下"）。
      // 余额消失（未登录 / 失败）时才清空基准。
      react.useEffect(() => {
        if (rollText === null) setRoll(null);
      }, [rollText]);
      // 滚完定格：摘掉 animation 声明，展开侧栏不再重播
      useRollSettle(roll, setRoll);
      // 设置里的外观值：夹到安全范围，手改 JSON 写出畸形值也不会把 UI 搞坏
      const rawSize = Number(settings.fabSize);
      const fabSize = Number.isFinite(rawSize) ? Math.min(120, Math.max(32, rawSize)) : 60;
      const rawLeft = Number(settings.fabLeft);
      const fabLeft = Number.isFinite(rawLeft) ? Math.min(600, Math.max(0, rawLeft)) : 44;
      const rawThreshold = Number(settings.lowBalanceThreshold);
      const lowThreshold = Number.isFinite(rawThreshold) ? rawThreshold : 10;
      // 圆钮里字号随直径等比缩放（60px → 13px；长金额 → 11px）
      const fabFont = Math.max(9, Math.round((fabSize * 13) / 60));
      const fabFontDense = Math.max(8, Math.round((fabSize * 11) / 60));
      const [statsOpen, setStatsOpen] = react.useState(false);
      const [statsClosing, setStatsClosing] = react.useState(false);
      // 时间轴的"此刻"：每分钟推进一次（剩余时间“剩 5h40m”的分钟位需要这个节拍）。
      // 必须对齐到整分钟：若用 setInterval 从挂载时刻起算，刷新点会漂在任意秒数，
      // 且与真实时间最多错开 60 秒——在 12:00 / 14:00 / 18:00 这些峰谷边界上，
      // 会出现“标签还在空闲、剩余时间已归零”的矛盾画面。
      const [timelineNow, setTimelineNow] = react.useState(() => Date.now());
      react.useEffect(() => {
        let timer = null;
        const tick = () => {
          setTimelineNow(Date.now());
          // 距下一个整分钟的毫秒数；再自校正一次，避免 setTimeout 累计漂移
          timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 30);
        };
        timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 30);
        // 窗口最小化 / 切换回来时补一次：后台定时器可能被浏览器节流，回来时先对齐
        const onVisible = () => {
          if (typeof document === "undefined" || document.visibilityState !== "hidden") {
            setTimelineNow(Date.now());
          }
        };
        if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
          document.addEventListener("visibilitychange", onVisible);
          if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
            window.addEventListener("focus", onVisible);
          }
        }
        return () => {
          if (timer !== null) clearTimeout(timer);
          if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
            document.removeEventListener("visibilitychange", onVisible);
            if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
              window.removeEventListener("focus", onVisible);
            }
          }
        };
      }, []);
      // ── 时段（高峰/空闲）与剩余时间的动画 ──────────────────────────────
      // 两者都从 timelineNow 派生，所以必须在它之后、且仍在所有早退 return 之前。
      // 和今日金额同理：任何新 hook 都不许越过下面的早退分支（会触发 React 的
      // "Rendered more hooks than during the previous render"，整条余额行崩掉）。
      const periodNow = currentPeriod(timelineNow);
      const periodLabelNow = periodNow === "peak" ? t("高峰") : t("空闲");
      // 空闲 ⇄ 高峰切换时给整词重挂一次，让它淡入上浮；首帧不触发。
      const periodTick = useChangeTick(periodLabelNow);
      const spanNow = periodSpan(timelineNow);
      // 今日金额一变化，整块宽度就变，而容器是 justify-content:center —— 整块重新居中，
      // 「今日」二字被推着左右挪。用户 2026-10-31 明确：要的是**滑过去**，不是跳一下。
      //
      // 纯 CSS 做不到：位移不是由某个可过渡的属性驱动的，是 flex 居中重算出来的。
      // 所以这里量出来再补 —— paint 前把 label 挪回「旧位置」，下一帧放开 transition
      // 让它自己滑到新位置。
      //
      // ⚠️ 量的是 **label 自己的 left**，不是金额宽度。两个原因：
      //  ① 启动时最关键的那一跳发生在「等待态 → 有值」，而等待态渲染的是
      //     `--today-wait`，根本没有 `.balance-footer__today-value` 节点，量宽度会直接
      //     return，于是这一跳完全没有过渡（用户 2026-10-31：「启动时今日还是会跳过去」）。
      //  ② 直接量 left 就是真实位移量，不用再推导 ΔW/2，也不依赖居中算法。
      //
      // 之所以能用 DOM：DSH 的 jsx 工厂不赋 ref，但 document.querySelector 照样能拿到节点。
      //
      // ── 2026-11-02 第十一轮第三版：修「今日二字会莫名其妙滑动」────────────────
      // 原来写的是 `left = rect.left` + `shift = prev - left`，两个真 bug 叠加：
      //  ① **rect.left 是视觉位置，包含我们自己挂的 translateX**。上一段 460ms 还没走完
      //     （今日补拉 3 次 / ?session= 抬升 / 团队 15s 一拍，都可能正好撞上）就又来了
      //     新值，记进 prev 的已经是偏移过的位置 → shift 算错 → 标签先被 transition:none
      //     硬拽到错误的位置，再往回滑，看着就是「抖一下又滑一下」，方向还可能反。
      //  ② 内层那个 500ms 清场定时器**从来没被取消过**（cleanup 只清了 16ms 那个）：
      //     上一段到点把 transform 清成 ""，正好把新一段的过渡打断在半路 —— 滑到一半定住。
      // 现在改成：**先清 transform 再量**（永远拿到布局位置，与动画无关），两个定时器都
      // 进 ref 且新一段开始前全部取消；正在滑的时候从「当前视觉位置」接着走，不瞬移。
      // ⚠️ 这段位移平滑现在由**三处共用**：「今日」二字、时段词「空闲」、时段词「高峰」。
      //    三者的 left 都是 flex 居中推出来的（居中 = (行宽 − 内容宽)/2），
      //    任何一处内容宽度一变，位置就跳，而纯 CSS 过渡不了一个由布局算出来的位置。
      //    2026-11-24 用户：「忘记给当前时段添加左右滑动的效果了 因为如果从剩10h到
      //    剩9h59m的话 当前空闲或高峰二字会直接瞬移」—— 就是这一处漏掉了时段词。
      // 连「剩」前缀一起存：滚动要对齐补的是数字段，前缀是非数字段、保持不动。
      const remainText = spanNow === null ? null : t("剩 ") + formatRemain(spanNow.remainMs);
      const glideLeft = react.useRef(Object.create(null));   // key → 上一次布局 left
      const glideTimers = react.useRef(Object.create(null)); // key → 进行中的定时器
      const clearGlideTimers = () => {
        for (const key of Object.keys(glideTimers.current)) {
          for (const timer of glideTimers.current[key] ?? []) clearTimeout(timer);
          glideTimers.current[key] = [];
        }
      };
      // 把 el 从「旧位置」平滑推到现在的位置。逻辑与原先只服务「今日」那版完全一致。
      const glideTo = (el, key) => {
        // ⚠️ 元素不在场（换时段后另一个词根本不存在）就把它记的位置**作废**。
        //    否则下次它出现时 prev 还是几小时前的坐标，shift 几十像素，一进场就猛滑一下
        //    —— 正是 AGENTS 里记的「prev 过期 → shift 巨大」那个坑。
        if (!el) {
          glideLeft.current[key] = null;
          return;
        }
        // ⚠️ 元素没有盒子时（切到设置页，DSH 会给祖先挂 display:none）rect 全是 0。
        //    这时量出来的「位置」是假的，记下来就污染了基准，切回来那一刻 shift 足有 50px、
        //    整块猛滑一下。getClientRects() 对 display:none 返回空列表，是唯一可靠的判断
        //    （用 rect.width/left 判 0 会误伤真的贴在左边缘的元素；visibility:hidden 仍返回 rect，
        //    那时位置是对的，照常处理）。
        if (el.getClientRects().length === 0) {
          glideLeft.current[key] = null;
          el.style.transition = "";
          return;
        }
        const prev = glideLeft.current[key] ?? null;
        // 正在滑的时候先记下当前视觉位置：新的一段要接着这里走，否则会瞬移回布局位置。
        const gliding = el.style.transform !== "";
        const visualNow = gliding ? el.getBoundingClientRect().left : 0;
        // ⚠️ 必须先清 transform 再量 —— 否则量到的是「布局位置 + 上一段残留位移」。
        // 这一步在 paint 之前，而且紧接着就把 translateX 补回去，所以不会闪。
        el.style.transition = "none";
        el.style.transform = "";
        const left = el.getBoundingClientRect().left;
        glideLeft.current[key] = left;
        // 首次挂载没有参照，只记位置不滑动。
        if (prev === null) {
          el.style.transition = "";
          return;
        }
        // 静止时：新位置比旧位置左了多少，就先右移多少回到旧位置，再过渡回 0。
        // 正在滑时：从当前视觉位置接着走（不再叠「上一段本该补的距离」，否则会越补越歪）。
        const shift = gliding ? visualNow - left : prev - left;
        if (Math.abs(shift) < 0.5) {
          el.style.transition = "";
          return;
        }
        el.style.transform = "translateX(" + shift.toFixed(2) + "px)";
        // 下一帧才放开过渡。这里用 setTimeout 而不是 rAF —— DSH 渲染进程里
        // rAF 会被窗口可见性挂起，回调可能永远不来（见 AGENTS「UI 易错点」）。
        const id = setTimeout(() => {
          // 460ms 不是随手写的：启动那一刻的位移只有 2.2px，320ms 滑完肉眼看不出在动、
          // 只觉得"顿了一下"；拉到 460ms 才读得出是平滑挪过去的（2026-10-31 反馈）。
          el.style.transition = "transform .46s cubic-bezier(.22,.72,.28,1)";
          el.style.transform = "translateX(0px)";
          const done = setTimeout(() => {
            // 清干净：transition 留着会影响后续任何位移，
            // transform 留着更糟 —— 残留的 translateX(0px) 会让这块独立成合成层，
            // 小字号中文在 GPU 纹理里渲染直接发虚（用户 2026-10-31：「数字变糊了」）。
            el.style.transition = "";
            el.style.transform = "";
            glideTimers.current[key] = [];
          }, 500);
          glideTimers.current[key] = [done];
        }, 16);
        glideTimers.current[key] = [id];
      };
      usePrePaintEffect(() => {
        if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
        clearGlideTimers();
        glideTo(document.querySelector(".balance-footer__timeline-meta-item--today .balance-footer__today-label"), "today");
        // 时段词两种形态各查一次：同一时刻只有一个在 DOM 里，
        // 另一个拿到 null 直接跳过（换时段时会从空闲切到高峰，位置同样要滑过去）。
        glideTo(document.querySelector(".balance-footer__timeline-meta-item--peak"), "peak");
        glideTo(document.querySelector(".balance-footer__timeline-meta-item--offpeak"), "offpeak");
        return clearGlideTimers;
      }, [todayText, remainText]);
      const remainPrevRef = react.useRef(null);
      const [remainRoll, setRemainRoll] = react.useState(null);
      usePrePaintEffect(() => {
        const prev = remainPrevRef.current;
        remainPrevRef.current = remainText;
        // 首次拿到（等待 → 有值）不做滚动，交给元素自身挂载即可；
        // 之后每分钟整分钟跳一次才滚，滚的是变了的那个数字段。
        if (remainText === null || prev === null || prev === remainText) return;
        setRemainRoll({ from: prev, to: remainText, at: Date.now() });
      }, [remainText]);
      // 同上：滚完保持滚动态，不要再切回静态结构（会造成"到头跳一下"）。
      // 剩余时间消失时清空即可。
      react.useEffect(() => {
        if (remainText === null) setRemainRoll(null);
      }, [remainText]);
      // 滚完定格：摘掉 animation 声明，展开侧栏不再重播
      useRollSettle(remainRoll, setRemainRoll);
      // 指针位置见模块作用域的 TimelinePointer —— 刻意拆成独立组件：
      // 补间只重渲染那一根 2px 竖条，不会带着整个余额行一起重渲染。
      const clickTimer = react.useRef(null);
      const closeTimer = react.useRef(null);
      const layerRef = react.useRef(null);
      const panelRef = react.useRef(null);
      react.useEffect(() => () => {
        if (clickTimer.current !== null) clearTimeout(clickTimer.current);
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
      }, []);
      // ── 收起态纵向定位：距左缘 == 距底边（左下角等距，见渲染处的 fabStyle/rectStyle）──
      // ⚠️ 这里原来有一段用 anchorRef 量 composer 中心、再写 anchor.style.top 的
      // 「垂直居中」逻辑，2026-10-31 全量审查时删掉了。原因是**方案已被取代**，
      // 不是因为 ref 拿不到节点：
      //   · 那时 .balance-stats-anchor--compact 还是 position:fixed，靠 style.top 摆位置；
      //   · 现在那个 anchor 已经改成 position:static（只做 Tooltip 挂载点），fixed 定位
      //     挪到了 .balance-fab 自己身上、bottom 由渲染处按左边距内联注入（左下角等距）。
      //   两套并存时，旧的 top 依然会写进 style —— 对 static 元素无效但会留在 DOM 上，
      //   一旦将来有人把 anchor 改回 fixed 就会和 bottom 打架（fixed 同时有 top 和
      //   bottom 会被拉伸成一条）。所以整段清掉，纵向位置只保留一个来源。
      // 它原来还挂了 ResizeObserver 监听卡片尺寸变化 —— 那部分职责由下面测量 effect 的
      // window resize + 400ms 轮询承担，覆盖同样的场景。
      // measureComposerCenterY 保留（实现没问题），目前没有调用方。
      const closeStats = react.useCallback(() => {
        if (!statsOpen || statsClosing) return;
        // 任何关闭路径都先撤销待执行的「打开」定时器，避免关掉后又被自己弹回来
        if (clickTimer.current !== null) {
          clearTimeout(clickTimer.current);
          clickTimer.current = null;
        }
        setStatsClosing(true);
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => {
          closeTimer.current = null;
          setStatsOpen(false);
          setStatsClosing(false);
        }, 140);
      }, [statsOpen, statsClosing]);
      // 点击遮罩（即 layer 自身）关闭；点击面板内部不关闭。
      // 窗口缩放不再关闭面板（居中布局会自适应，旧实现是锚定按钮需要重算位置）。
      const handleBackdropClick = (event) => {
        if (event.target === layerRef.current) closeStats();
      };
      const openStats = (event) => {
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        if (clickTimer.current !== null) clearTimeout(clickTimer.current);
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = null;
        setStatsClosing(false);
        clickTimer.current = setTimeout(() => {
          clickTimer.current = null;
          setStatsClosing(false);
          setStatsOpen(true);
        }, 230);
      };
      const openUsagePage = (event) => {
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        if (clickTimer.current !== null) clearTimeout(clickTimer.current);
        clickTimer.current = null;
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = null;
        setStatsClosing(false);
        setStatsOpen(false);
        // 双击：打开官方用量页 —— 一律交系统默认浏览器（见 openPlatformOrUrl）。
        // ⚠️ 参数只能传 URL（2026-11-02 用户：「双击余额的检查官方用量怎么没了」）。
        // 这里曾经写成 `openPlatformOrUrl("usage", USAGE_URL)` —— 函数只有一个形参，
        // 于是真正被打开的是相对地址 "usage"（会解析成 127.0.0.1:xxxx/usage），
        // 双击看起来毫无反应。USAGE_URL 才是要传的那个。
        openPlatformOrUrl(USAGE_URL);
      };
      // ─── 三个点击热区（2026-11-26 拆分）────────────────────────────────
      // 原来整行只有一个动作（单击=统计面板），用户要的是「点哪块看哪块」：
      //   · 余额胶囊      → 统计面板（原样）
      //   · 左侧「今日 ¥x」→ 今日各对话花了多少（todayPop）
      //   · 时段词 / 刻度条 → 今日余额时间线（timelinePop）
      // 两个小窗都带被点那一块的 rect（出现位置锚在它上方 = 「上滑」）。
      const [todayPop, setTodayPop] = react.useState(null);
      const [timelinePop, setTimelinePop] = react.useState(null);
      /** 按 closest() 判断这次点的是哪一块；都不是就返回空串（= 整行默认动作）。
       *  ⚠️ 顺序要紧：`.balance-footer__today` 是 `.balance-footer__timeline-meta` 的子节点，
       *  先判 now 才能把它从时段那一支里摘出来。 */
      const hitAreaOf = (target) => {
        if (target == null || typeof target.closest !== "function") return "";
        if (target.closest(".balance-footer__today") !== null) return "today";
        if (target.closest(".balance-footer__timeline-meta-item--today") !== null) return "today";
        if (target.closest(".balance-footer__status") !== null) return "timeline";
        if (target.closest(".balance-footer__timeline-meta") !== null) return "timeline";
        if (target.closest(".balance-footer__timeline-track") !== null) return "timeline";
        return "";
      };
      /** 这次点的是不是余额胶囊。单击开统计面板、双击开官方用量页都只认它。
       *  `reveal` / `wave` 是胶囊内部的擦除层和刷新白光层 —— 不认的话，
       *  那两层压在胶囊上面时点下去会没反应。 */
      const isOnCapsule = (target) => {
        if (target == null || typeof target.closest !== "function") return false;
        return target.closest(".balance-footer__value") !== null
          || target.closest(".balance-footer__reveal") !== null
          || target.closest(".balance-footer__wave") !== null;
      };
      const rectOf = (el) => {
        if (el == null || typeof el.getBoundingClientRect !== "function") return null;
        const r = el.getBoundingClientRect();
        if (r == null || r.width <= 0 || r.height <= 0) return null;
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      // 余额元素的交互。悬停提示不用原生 title，统一走主题化浮层（见 withPanel）。
      const interactions = {
        // 单击：热区分流（今日 → 明细，时段条 → 时间线，其余 → 统计面板）；
        // 顺便阻止 <a href> 的默认跳转（否则会同时弹系统浏览器）
        onClick: (event) => {
          if (event && typeof event.preventDefault === "function") event.preventDefault();
          const area = hitAreaOf(event && event.target);
          if (area !== "") {
            // 兜一层：`event.target` 可能是行内文字节点外的任意后代，用它的 closest 父级量矩形
            const el = area === "today"
              ? (event.target.closest(".balance-footer__today") || event.target.closest(".balance-footer__timeline-meta-item--today"))
              : (event.target.closest(".balance-footer__refined-timeline") || event.target.closest(".balance-footer__timeline") || event.target.closest(".balance-footer__timeline-track"));
            const rect = rectOf(el) ?? rectOf(event.currentTarget);
            // ⚠️ 点开就**强制**拉一次 ?today=1，不走 TTL（2026-11-26 实测：
            // 小窗打开时手上那份 `today` 可能还是 null / 旧对象 —— hourly 与 sessionTitles
            // 都是这一版才加的字段，旧缓存里根本没有，于是小窗永远停在「正在汇总」。
            // 用户点开就是要看最新数据，多一次请求完全值得。
            void fetchTodayOnce(true);
            // 两个热区开**同一个**面板（2026-11-27 用户：「这两个选中改成整体」）：
            // 图和时间线明细已经合并在一张卡里，点「今日」或点时段条都开它，
            // 再点一下关掉。todayPop 保留变量名是为了改动面最小，实际不再单独开窗。
            setTodayPop(null);
            setTimelinePop((prev) => (prev !== null ? null : { rect }));
            return;
          }
          setTodayPop(null);
          setTimelinePop(null);
          // ⚠️ 只有**余额胶囊**才开统计面板（2026-11-26 用户：
          // 「只有点击余额胶囊才弹出统计界面」）。原来整行都是热区，点空白也弹，很吵。
          if (!isOnCapsule(event && event.target)) return;
          openStats(event);
        },
        onDoubleClick: openUsagePage,
        onContextMenu: onBalanceContextMenu,
      };
      // 展开态整行用的是同一套动作，但挂到 .balance-stats-anchor（primitives.Tooltip 的外层）
      // 并走捕获阶段 —— 内层任何元素都吃不掉事件，Tooltip 也覆盖不到这层 props
      // （2026-10-30 反馈「整栏显示了，只有右侧余额胶囊可点击」就是挂在 cloneElement 目标那层惹的）。
      const rowInteractions = {
        onClickCapture: (event) => {
          if (isOverlayTarget(event && event.target)) return;
          interactions.onClick(event);
        },
        onDoubleClick: (event) => {
          if (isOverlayTarget(event && event.target)) return;
          // 双击（打开官方用量页）同样只认余额胶囊（2026-11-26 用户：
          // 「双击的交互也是只应用在余额胶囊上」）。原来整行双击都会跳浏览器。
          if (!isOnCapsule(event && event.target)) return;
          interactions.onDoubleClick(event);
        },
        onContextMenu: (event) => {
          if (isOverlayTarget(event && event.target)) return;
          interactions.onContextMenu(event);
        },
      };
      // extraProps：展开态把「单击统计 / 双击用量页 / 右键刷新」挂到 anchor 这一层。
      // 之前挂在内部的 .balance-footer 上，而那一层正是 primitives.Tooltip 的 cloneElement 目标，
      // props 可能被 Tooltip 的触发逻辑覆盖，结果只有金额胶囊响应、整行看着能点却点不动
      // （2026-10-30 反馈）。提到 Tooltip 外层 + 捕获阶段，双保险。
      // hint 三态（2026-11-26 用户：「这个显示只应用在余额条上」）：
      //   · 字符串 → 用这句自定义文案
      //   · null   → **不挂 Tooltip**（收起态圆钮 / 矩形卡：它们只是显示金额，挂那句
      //              「单击查看余额与使用统计…」会跟着圆钮一路飘）
      //   · undefined → 默认文案，**只有展开态余额条该用这个**
      const DEFAULT_PANEL_HINT = t("单击查看余额与使用统计，双击打开 DeepSeek API 用量页，右键刷新");
      const withPanel = (node, hint, anchorStyle, extraProps) => {
        const tipLabel = hint === null
          ? null
          : (typeof hint === "string" && hint !== "" ? hint : DEFAULT_PANEL_HINT);
        return jsx.jsxs("div", {
        className: "balance-stats-anchor balance-stats-anchor--" + (wide ? "wide" : "compact"),
        style: anchorStyle,
        ...(extraProps || null),
        children: [
          // 悬停提示走 DSH 主题化浮层：primitives.Tooltip 内部是 cloneElement(children, {ref})，
          // 不会插入额外 DOM 层，因此不破坏余额行在 flex 容器里的 42px 布局（浮层本身 portal 到 body）。
          tipLabel === null ? node : jsx.jsx(Tooltip, {
            label: tipLabel,
            side: "top",
            delayMs: 400,
            children: node,
          }),
          // 两个「上滑小窗」：都 portal 到 body —— 余额行在一个 overflow 容器里，
          // 留在原地会被裁掉（和统计面板同一个理由）。
          todayPop !== null ? createPortal(jsx.jsx(TodayBreakdown, {
            today: todayForPop,
            anchorRect: todayPop.rect,
            onClose: () => setTodayPop(null),
          }), document.body) : null,
          timelinePop !== null ? createPortal(jsx.jsx(BalanceTimeline, {
            today: todayForPop,
            balance: balanceForPop,
            anchorRect: timelinePop.rect,
            onClose: () => setTimelinePop(null),
          }), document.body) : null,
          // 统计面板：居中弹层 + 半透明遮罩（点击遮罩 / Esc / 关闭按钮均可关闭）
          statsOpen ? createPortal(jsx.jsx("div", {
            ref: layerRef,
            className: "balance-stats-layer" + (statsClosing ? " balance-stats-layer--closing" : ""),
            onMouseDown: handleBackdropClick,
            children: jsx.jsx(UsageStatsPanel, {
              onClose: closeStats,
              panelRef,
              closing: statsClosing,
            }),
          }), document.body) : null,
        ],
        });
      };

      // 收起态浮窗被 composer 压住时直接隐藏（2026-10-31：「如果被遮挡直接隐藏就行了」）。
      // ⚠️ 必须量**真实矩形**，不能按 bottom:140 之类常量去推算：上一版就是这样错的 ——
      // 算出来的位置和实际画出来的位置差了一百多像素，于是明明压在 composer 上却判定"没遮挡"。
      // 几何只有一个来源：DOM。谁改 CSS 都不用同步改这里。
      const [fabCovered, setFabCovered] = react.useState(false);
      // 2026-11-02 第十一轮第八版：「还有这个 显示在左下角 左边和底边距离边框一致」。
      // 收起态浮窗**不再**量 composer 去对齐它的底边 —— 那套的代价是距视口底一百多像素、
      // 卡片悬在聊天区中间偏左。现在固定待在左下角，且**距左缘 = 距底边**：
      // 圆钮取 fabLeft、矩形卡取 rectLeft，左缘一改底边同步跟，两条缝永远一样宽。
      // 因为位置是纯常量推导（不再依赖 DOM），原来那个「量 composer 底边」的测量态整个删掉了。
      // 位置是否已经确定。首帧一律 false → 浮窗虽然渲染但 visibility:hidden
      // （2026-10-31：「为什么加载插件的时候 浮窗的位置会闪动」）。闪动的成因是首帧吃
      // SETTINGS_DEFAULTS、设置回来后位置又变一次；现在位置不再测量，门控主要是等设置。
      // 保留「测到锚点才 ready」的旧语义：测不到时由下面的 800ms 硬超时兜底显形。
      const [fabReady, setFabReady] = react.useState(false);
      // ⚠️ 光等测量还不够（2026-10-31「这个 bug 还在」）。
      // fabSize / fabLeft / footerStyle 全部来自 /balance-api?config=1，首帧用的是
      // SETTINGS_DEFAULTS，设置一回来就被真实值替换 —— 于是 effect 重跑、重新测量、
      // 浮窗换到一个新位置。测量本身没错，它诚实地量了两次**不同的东西**。
      // 所以显形条件必须是「测量完成 且 设置已就位」，两者缺一都还会闪。
      // fabSettled 是硬超时兜底：设置请求失败时 loaded 永远为 false，不能让浮窗
      // 因此永久不可见。
      // ⚠️ 它的计时器**必须放在下面主 effect 里面、并且在 wide 为 true 时归零**
      // （2026-10-31 第三次：「是在这个位置 然后跳到当前位置」）。
      // 之前写成独立的 [] effect，于是插件加载时（侧栏还展开着）计时器就开始跑，
      // 800ms 到点时一次测量都还没发生（wide === true 时 effect 直接 return），
      // fabVisible 被硬超时打开 → 浮窗先画在 CSS 兜底的 140px；等用户收起侧栏、
      // 测量真正跑起来，才跳到实测位置。红圈那个位置换算出来正是 821-140-105=576，
      // 就是这条兜底规则的位置。
      const [fabSettled, setFabSettled] = react.useState(false);
      // 800ms 之后无论如何都显示；之前必须「测到位置 + 设置已加载」双满足
      const fabVisible = fabSettled || (fabReady && settingsCache.loaded === true);
      // ⚠️ 用 usePrePaintEffect（paint 前同步）而不是 useEffect：后者在 paint 之后跑，
      // 至少会多一帧停在兜底位置。DSH 里没有 useLayoutEffect 时它会退回 useEffect。
      usePrePaintEffect(() => {
        if (wide) {
          // 展开态不需要浮窗，直接归零。同值 setState 会被 React 跳过，不会多渲染一轮。
          setFabCovered(false);
          // 收起态的"显形门控"也一起复位：下次真正进入收起态时重新计时、重新测量，
          // 绝不能让上一次（甚至从未开始过的）计时结果把浮窗提前放出来。
          setFabReady(false);
          setFabSettled(false);
          return undefined;
        }
        let stopped = false;
        const measure = () => {
          if (stopped) return;
          if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
          const fab = document.querySelector(".balance-stats-anchor--compact .balance-fab")
            || document.querySelector(".balance-fab");
          // ⚠️ 锚点用 **dock 行**，不是 conversation.composer.bar（2026-10-31：「位置太靠上」）。
          // 实测 composer.bar 在真实 DSH 里挂的是**整个输入区容器**（高 700px 以上），
          // 不是那张输入卡片 —— 任何基于它的几何都会算偏：
          //   · 用 c.top  → 得到容器的顶部，浮窗被推到聊天区中间（"太靠上"）；
          //   · 用 c.bottom → 得到容器的底部，浮窗被推出视口（"浮窗不显示了"）。
          // dock 行是插在输入卡片**正下方**的那一条（本插件自己的消耗行就挂在里面），
          // 它的 top 几乎等于卡片底边，高度也只是一行 —— 几何稳定、语义明确。
          // ⚠️ 锚点有三个候选，按可靠性排序（2026-10-31：「位置太靠上」＋「不是你改了什么」）。
          // 之前几版都在猜 DSH 的 DOM：
          //   · conversation.composer.bar  → 实测挂的是**整个输入区容器**（高 700px+），
          //     用它算出来的位置要么把浮窗顶到聊天区中间，要么推出视口。
          //   · conversation.composer.dock → 出口容器是 display:contents（rect 全 0），
          //     守卫直接 return，浮窗默默退回 CSS 兜底 —— 表现就是"改了跟没改一样"。
          // 所以主锚点换成**插件自己的消耗行**（.balance-usage-line）：它一定挂在 dock 行里、
          // 一定在输入卡片正下方，而且是我们自己的类名，不依赖 DSH 内部属性。
          // 没开消耗行显示时才退到 dock slot，两者都没有就退回 CSS 兜底。
          // ⚠️ 2026-11-02 第十轮：锚点**不能再取 .balance-usage-line** ——
          // 消耗行已经搬进右下角小浮窗（position:fixed），它不在 dock 行里了：
          // 拿它测出来的 top 是浮窗的顶边（比输入卡片高出一大截），浮窗会被顶到聊天区中间，
          // 而且遮挡判定会拿 FAB 去跟那块固定卡片比，结果不可预测。
          // 现在取「浮窗包裹层的父节点」= composer dock 那一行本身（包裹层自己被压成 0×0，
          // 但它在布局里、父节点就是那一行，几何与原来的 pill 同一行）。
          // 依次退：dock slot 的 data-slot → 都没有就交给 CSS 兜底。
          const floatWrap = document.querySelector(".balance-usage-wrap--float");
          // 同一个坑：包裹层的父节点是 display:contents 的出口容器（rect 全 0），
          // 拿它做遮挡判定等于永远不相交 —— 必须resolve 到真正的 dock 行。
          const anchorEl = resolveComposerDockRow(floatWrap);
          if (fab === null || anchorEl === null) {
            setFabCovered(false);
            return;
          }
          const f = fab.getBoundingClientRect();
          const d = anchorEl.getBoundingClientRect();
          // 位置不再测量（左下角等距，见渲染处的 fabStyle / rectStyle）——
          // 这个 effect 现在只负责「显形门控」与「遮挡判定」两件事。
          // 测不到锚点时**不要**置 ready，让浮窗维持不可见，
          // 由下面的 800ms 兜底负责"实在测不到也不能永远不显示"。
          setFabReady(true);
          if (f.width === 0 || f.height === 0) {
            setFabCovered(false);
            return;
          }
          // 遮挡判定 = 浮窗和锚点**真正相交**，不再只比 x 区间。
          // 原注释写「它和输入卡片同宽」，但锚点早就换成我们自己的窄 pill（.balance-usage-line），
          // 拿一句失效的假设去判几何迟早出事（2026-10-31 全量审查）。
          // ⚠️ 2026-11-02 第十轮：pill 搬去右下角浮窗之后，这里的锚点变成 dock 行本身，
          // 而圆钮的 bottom 就是按「dock 行顶边 + 8px」算的 —— 它必然与行顶叠 8px。
          // 原来那个 +4px 的 Y 判据于是恒为真，圆钮会被判成「被压住」直接不渲染。
          // 所以 Y 判据放到 +12px：只有真的压进去超过设计的那 8px 才算遮挡。
          // （浮窗卡片那块另算：它挂在右下角，圆钮挪到那一侧时照样该让位 —— 见下面的 probe。）
          const floatEl = document.querySelector(".balance-float");
          const floatRect = floatEl !== null && typeof floatEl.getBoundingClientRect === "function"
            ? floatEl.getBoundingClientRect()
            : null;
          if (floatRect !== null && floatRect.width > 0 && floatRect.height > 0) {
            const overlapX = f.right > floatRect.left + 4 && f.left < floatRect.right - 4;
            const overlapY = f.bottom > floatRect.top + 4 && f.top < floatRect.bottom - 4;
            setFabCovered(overlapX && overlapY);
            return;
          }
          const overlapX = f.right > d.left + 4 && f.left < d.right - 4;
          const overlapY = f.bottom > d.top + 12 && f.top < d.bottom - 4;
          setFabCovered(overlapX && overlapY);
        };
        measure();
        // 不用 requestAnimationFrame：DSH 渲染进程里它会被窗口可见性挂起
        window.addEventListener("resize", measure);
        // 不可见时不测：400ms 一次 getBoundingClientRect 同样是强制 layout。
        // 位置只在看得见的时候才有意义，回到可见后 400ms 内必然重新测到一次。
        const timer = setInterval(() => {
          if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
          measure();
        }, 400);
        // 兜底：进入收起态后 800ms 内一次都没测到（消耗行迟迟没挂载 / 被用户关掉）
        // 就按 CSS 的 140px 显形。宁可位置不够理想，也不能因为测量失败让浮窗永远不可见。
        // ⚠️ 计时器必须在**这里**（收起态专属），不能放到 [] 里另行启动 —— 否则侧栏还
        // 展开着的时候它就开始跑，到点时一次测量都没发生，浮窗会先画在兜底位置。
        const fallback = setTimeout(() => {
          if (!stopped) setFabSettled(true);
        }, 800);
        return () => {
          stopped = true;
          window.removeEventListener("resize", measure);
          clearInterval(timer);
          clearTimeout(fallback);
        };
        // ⚠️ 依赖里**不能**放 fabCovered / fabReady：它们的 setState 会重跑本
        // effect、重建定时器，变成"测一次→重建→再测一次"的抖动循环。同值写入本来就会被
        // React 跳过。
      }, [wide, fabSize, fabLeft, settings.footerStyle]);

      // 收起态标记那套模块级广播（compactState / compactListeners / notifyCompact）
      // 和它的消费者组件已于 2026-10-31 全量审查时**整块删除**：那个 slot 注册会把
      // 整个插件搞没，组件从来不会挂载，广播零消费者。别再加回来。

      if (!wide) {
        // 设置里关掉圆钮就整个不渲染（统计面板入口随之消失，符合「关掉显示」的预期）
        if (settings.showFab === false) return null;
        // 被 composer 压住就隐藏：宁可这一块不显示，也不要盖住输入框
        if (fabCovered) return null;
        if (state.status === "error" || !state.balance) return null;
        const b = state.balance;
        // 尺寸 / 水平位置由设置决定，用内联样式覆盖 CSS 默认值（CSS 保留 60px/44px 兜底）。
        // bottom = 左边距 → 「左边和底边距离边框一致」（CSS 兜底 bottom:44px 与 left:44px 同值）。
        const fabStyle = {
          width: fabSize + "px",
          height: fabSize + "px",
          left: fabLeft + "px",
        };
        // 左下角等距：底边距 = 距左缘（矩形卡的左缘是 rectLeft，见下）
        fabStyle.bottom = fabLeft + "px";
        // 位置未定之前不可见（见上面 fabVisible 的说明）。visibility 而不是 display:none ——
        // 后者会让元素没有盒子、getBoundingClientRect 全 0，遮挡判断就永远测不出来。
        if (!fabVisible || narrowWindow.gone) fabStyle.visibility = "hidden";
        // 窄窗口：先淡出（opacity 过渡写在 CSS 里），淡完才由 gone 挂 visibility
        if (narrowWindow.narrow) {
          fabStyle.opacity = 0;
          fabStyle.pointerEvents = "none"; // opacity:0 仍然吃点击，必须一起关掉
        }
        const anchorStyle = { left: fabLeft + "px" };
        const total = Number.parseFloat(b.total_balance ?? "0");
        // 「余额不足」必须听服务端的 is_available，**不能**用 total <= 0 推断
      // （2026-10-31 审查）：`total_balance` 只是**充值余额**，赠送钱包单列在 granted_balance 里
      // （见 AGENTS「主数字只等于充值余额」）。所以「充值花光但赠送还有」时 total 是 0、
      // is_available 却是 true —— 旧写法会把这种账号判成没钱：余额行变成「去充值」、
      // 圆钮变成充值卡，而实际还能用。只有在服务端没给这个字段时才退回按金额推断。
      const depleted = typeof b.is_available === "boolean"
        ? b.is_available === false
        : (!Number.isFinite(total) || total <= 0);
        // ⚠️ 必须 portal 到 body：收起态 DSH 把整个 footArea 设为 display:none
        // （`[data-windows-titlebar] .<hash>_collapsed .<hash>_footArea{display:none}`），
        // 而 `sidebar.footer.action` 就在 footArea 里。display:none 的祖先不会生成盒子，
        // 后代即使 position:fixed 也完全不渲染——组件确实被调用了（wide=false），但 DOM 不可见。
        // portal 到 body 后 position:fixed 才真正生效（2026-09-28 用户反馈「收起侧边栏余额不显示」）。
        // 圆形 FAB 放不下长文本：余额显示「¥<金额>」，余额耗尽时用「充值」而不是「去充值」
        // ⚠️ 符号按币种走（2026-11-13 issue #2）：原来一律写死 ¥，纯 USD 账号会显示成
        // 「¥12.50」，既错又丢信息。展开态那条（totalText）本来就是「金额 + 币种代码」，
        // 这里只有 60px 的圆，用符号更省地方。
        // CNY / 空 → ¥（历史默认，绝大多数账号）；USD → $；其它币种用三位代码 + 空格。
        const currencySign = (code) => {
          const c = String(code || "").toUpperCase();
          if (c === "" || c === "CNY" || c === "RMB") return "¥";
          if (c === "USD") return "$";
          return c + " ";
        };
        const balanceText = currencySign(b.currency) + b.total_balance;

        // ─── 新版（timeline）收起态：矩形卡片（2026-10-31） ────────────────────
        // 「这个同样跟随新版跟旧版的选择 当前样式是旧版 显示一个矩形 里面显示跟新版里一样的东西
        //   动画也要在」——所以新版收起态不再是圆钮，而是一块竖排小卡：
        //   余额（逐位滚动） / 时段词 / 刻度条（含指针） / 今日金额（等待态是雾）。
        // 全部沿用展开态那套 state 和 CSS 类，不另写一份动画，滚动/雾/指针原样继承。
        // 宽度锁在 fabSize（默认 60），高度由内容撑开——收起态侧栏本来就窄，只能竖排。
        if (settings.footerStyle === "timeline") {
          // ⚠️ 这里**必须继续渲染**矩形浮层（2026-10-31：「插件改没了」）。
          // 曾经为了「隐藏矩形 直接显示在红圈位置」把这段换成 return null、把整块交给
          // conversation.composer.bar 里的 CompactBalanceLine —— 结果那个 slot 根本没渲染，
          // 于是收起态两边都是空的，整个插件看起来消失了。
          // slots.register 对不存在的 slot 名是**静默失败**（不抛错、不报警），所以
          // 不能靠"注册没报错"判断它可用。
          // 现在只留浮层（2026-11-02 起挪到左下角、距左缘 = 距底边）。原来还并着一条
          // composer.bar 文本行，那个 slot 从未渲染成功，已随 2026-10-31 死代码清理删除。
          // 宽度独立于圆钮尺寸：圆钮 60px 装四行内容字会被挤到 9px（2026-10-31 用户：
          // 「太小了吧」）。收起态侧栏约 56px，但 FAB 是 position:fixed 浮层，
          // 可以比侧栏宽——这里按 fabSize 的 1.85 倍走，默认 112px。
          // 112px 是「时段剩余时间 + 今日二字都要放得下，且中文不落到 9px 亚像素」的实测值
          // （2026-10-31：「可以再大一点 让字体显示清楚」）。
          const rectW = Math.max(96, Math.round(fabSize * 1.85));
          // ⚠️ 定位基准必须是**圆钮中心**，不是圆钮左边缘（2026-10-31：「我怎么感觉你
          // 一直在动这个矩形的位置呢」）。fabLeft 是圆钮**左缘**的坐标，圆钮只有 fabSize
          // 宽，而卡片有 1.85 倍宽 —— 直接写 left: fabLeft 时左缘被钉住、多出来的宽度
          // 全部朝右长，于是每次调整 fabSize 或宽度系数，卡片右缘就跟着往右漂一截，
          // 看起来像"卡片在移动"而不是"卡片变胖"。
          // 按中心对齐后加宽是左右对称扩张，卡片看上去定在原地。
          const rectLeft = Math.max(4, Math.round(fabLeft + fabSize / 2 - rectW / 2));
          const rectStyle = { width: rectW + "px", left: rectLeft + "px" };
          // 左下角等距：矩形卡比圆钮宽，左缘被 rectLeft 顶到更左边，底边就用 rectLeft ——
          // 视觉上左、底两条缝一样宽。两条分支各自带 bottom，否则只有圆钮贴角、
          // 矩形卡还挂在 CSS 的 44px 上（两种布局手感不一致）。
          rectStyle.bottom = rectLeft + "px";
          // 同样要带可见性控制，否则矩形卡会先闪一下兜底位置（用户反馈的就是这种浮窗）
          if (!fabVisible || narrowWindow.gone) rectStyle.visibility = "hidden";
          if (narrowWindow.narrow) {
            rectStyle.opacity = 0;
            rectStyle.pointerEvents = "none";
          }
          // ⚠️ 余额**只用数字**，绝不用展开态的 `rollCells`：那个基于 `totalText`
          // =「17.87 CNY」，塞进 81px 会被 `overflow:hidden` 裁成「17.87 CN\」
          // （2026-10-31 实测截图）。币种在收起态没有横向空间，展开态才显示。
          // 滚动起点同样要把 `roll.from` 里的币种剥掉，否则 from 含 CNY、to 不含，
          // 逐位比对会整串错位。
          // ≥1000 取整（与侧栏胶囊同一口径，见 formatTotalDisplay）
      const rectNum = formatTotalDisplay(b.total_balance);
          const stripCurrency = (s) => String(s == null ? "" : s).replace(/\s*[A-Z]{3}\s*$/, "");
          const rectRoll = roll === null ? null : { from: stripCurrency(roll.from), at: roll.at, done: roll.done };
          // ⚠️ 余额耗尽时整卡的跳转目标换成充值页（2026-11-13）：卡片里那一行「充值」
          // 不能再嵌一个 <a>（a 套 a 是非法 HTML，浏览器会把外层拆开、点击行为也乱），
          // 所以直接把外层这颗 a 的 href 换掉 —— 点卡片任意位置都是去充值。
          const rectFab = withPanel(jsx.jsxs("a", {
            className: "balance-fab balance-fab--rect" + (depleted ? " balance-fab--rect-topup" : ""),
            style: rectStyle,
            ...externalLink(depleted ? TOP_UP_URL : USAGE_URL, depleted ? "top-up" : "usage"),
            ...interactions,
            children: [
              // 右键水波（2026-10-31：「设计成水面波浪样式的 鼠标点击的对应区域为波浪中心 向外扩张」）。
              // 只放**一圈**（2026-10-31：「只显示一条就够了」）：三圈错开会读成"重复的同心环"，
              // 单圈从点击点推到边缘就已经把"水面被点了一下"讲清楚了。
              // 判据与展开态一致：只有本次挂载真的收到过 emitWave 才渲染，
              // 否则重挂时 CSS 动画会从 0 重播一次（"没消费却凭空荡一圈水"）。
              waveToken === 0 || settings.refreshWave === false
                ? null
                : jsx.jsx("span", {
                  className: "balance-fab__ripple-layer",
                  key: "wave-" + waveToken,
                  "aria-hidden": "true",
                  children: jsx.jsx("span", {
                    className: "balance-fab__ripple",
                    style: {
                      left: (waveOrigin === null ? 56 : waveOrigin.x) + "px",
                      top: (waveOrigin === null ? 80 : waveOrigin.y) + "px",
                    },
                  }),
                }),
              // 余额（耗尽时这一行换成「充值」，卡片其余部分 —— 今日 / 时段 / 刻度条 —— 照常保留）
              jsx.jsx("span", {
                className: "balance-fab__value"
                  + (depleted
                    ? " balance-fab__value--topup"
                    : (total > 0 && total < lowThreshold ? " balance-fab__value--low" : "")),
                children: depleted
                  ? t("充值")
                  : jsx.jsx("span", {
                    className: "balance-footer__roll",
                    children: renderRollCells(
                      buildRollCells(rectRoll === null ? rectNum : rectRoll.from, rectNum),
                      "f" + (rectRoll === null ? "" : rectRoll.at),
                      rectRoll !== null && rectRoll.done === true,
                    ),
                  }),
              }),
              // 今日消费紧贴余额下方（2026-10-31 箭头标注：「今日消费显示在」这一行）。
              // 「今日」二字**常显、不进动画**（2026-10-31：「今日二字不算在动画里」），
              // 与展开态同一口径：标签恒定不动，只有金额部位在等待/滚动。
              jsx.jsxs("span", {
                className: "balance-fab__today" + (todayCost === null ? " balance-fab__today--waiting" : ""),
                children: [
                  jsx.jsx("span", { className: "balance-fab__label", children: t("今日") }),
                  todayCost === null
                    // 等待态只占金额那一格：消耗行的 5 颗亮芯光球（深底上要的是亮的东西在流动，
                    // 展开态那套「两层光团 + 毛玻璃」在纯深色卡上只会得到一块灰白补丁）。
                    ? jsx.jsx("span", {
                      className: "balance-fab__today-mist",
                      children: jsx.jsx("span", {
                        className: "balance-usage-mist",
                        children: ORB_INDICES.map((i) => jsx.jsx("span", { key: "orb-" + i, className: "balance-usage-mist__orb" })),
                      }),
                    })
                    : jsx.jsxs("span", {
                      // 收起态也要「从左到右扫过」的擦出（2026-10-31：「浮窗的今日加载动画也要有
                      // 从左到右显示出来」）。复用展开态那条链路：todayWipeSeq 当 key（换 key 才重挂、
                      // 动画才从 0 起播），todayWipeDone 决定什么时候摘掉 --enter 类。
                      // 两者都由同一个 effect 驱动，所以「等待态出口才擦、自动刷新只滚动」的
                      // 语义在两种布局下完全一致，不需要为收起态再写一套判据。
                      key: "fab-today-" + todayWipeSeq,
                      className: "balance-fab__today-inner"
                        + (todayWipeSeq > 0 && !todayWipeDone ? " balance-fab__today-inner--enter" : ""),
                      children: [
                        jsx.jsxs("span", {
                          className: "balance-fab__today-body",
                          children: [
                            jsx.jsx("span", { className: "balance-fab__cur", children: "¥" }),
                            jsx.jsx("span", {
                              className: "balance-footer__today-num",
                              children: renderRollCells(
                                buildRollCells(todayRoll === null ? todayText : todayRoll.from, todayText),
                                "t" + (todayRoll === null ? "" : todayRoll.at),
                                todayRoll !== null && todayRoll.done === true,
                              ),
                            }),
                          ],
                        }),
                        // 擦出期间盖在上层的加载雾（2026-10-31：「跟展开不一样啊 展开是没擦到
                        // 的地方还是加载动效」）。直接复用展开态那个类：它带着 --today-hole 的
                        // 遮罩挖洞动画，洞从 0% 长到 100%，和下面数字的 clip-path 同一条缓动、
                        // 同一个 260ms —— 于是"数字被扫开、没扫到的地方还是雾"这件事自然成立。
                        // 只在擦出窗口内渲染：平时它是 absolute + z-index:1 的整块遮罩，
                        // 常驻会一直盖着数字。
                        todayWipeSeq > 0 && !todayWipeDone
                          ? jsx.jsx("span", {
                            // 收起态只在擦出窗口内渲染这一层，所以直接挂 --wipe
                            // （动画声明在修饰类上，见上方 .balance-footer__today-reveal__mist--wipe）
                            className: "balance-footer__today-reveal__mist balance-footer__today-reveal__mist--wipe balance-fab__today-wipe-mist",
                            children: jsx.jsx("span", {
                              className: "balance-usage-mist",
                              children: ORB_INDICES.map((i) => jsx.jsx("span", { key: "orb-" + i, className: "balance-usage-mist__orb" })),
                            }),
                          })
                          : null,
                      ],
                    }),
                ],
              }),
              // 时段词 + 剩余时长（2026-10-31：「多显示一点信息 比如时段剩余时间」）。
              // spanNow 在 compact 分支之前就算好了，这里直接用；remainText 那个变量
              // 定义在分支之后，拿不到，所以现场拼一份。放不下「剩 1d20h」时靠 CSS 收字。
              jsx.jsx("span", {
                className: "balance-fab__period balance-fab__period--" + periodNow,
                children: [
                  jsx.jsx("span", { children: periodLabelNow }),
                  spanNow === null
                    ? null
                    : jsx.jsx("span", {
                      className: "balance-fab__remain",
                      children: t("剩 ") + formatRemain(spanNow.remainMs),
                    }),
                ],
              }),
              // 刻度条：直接复用展开态的 track + 色带 + 指针，指针自己按 timelineNow 走
              jsx.jsx("span", {
                className: "balance-fab__track",
                children: jsx.jsx("span", {
                  className: "balance-footer__timeline-track balance-footer__timeline-track--" + periodNow,
                  children: [
                    jsx.jsx(TimelineBand, { gradient: buildTimeline(timelineNow).gradient }),
                    jsx.jsx(TimelinePointer, {}),
                  ],
                }),
              }),
            ],
          // null = 不挂 Tooltip：那句「单击查看余额…」只属于展开态余额条
          }), null, anchorStyle);
          return typeof document === "undefined" ? rectFab : createPortal(rectFab, document.body);
        }
        // 两种情况都经 withPanel：收起态的定位落在它渲染的 .balance-stats-anchor--compact
        // 上（那个 div 只做 Tooltip 挂载点、position:static，真正的 fixed 定位在 .balance-fab
        // 自己身上，bottom 由渲染处按左边距内联注入）。
        const fab = depleted
          ? withPanel(jsx.jsx("a", {
              className: "balance-fab balance-fab-dark",
              style: { ...fabStyle, fontSize: fabFont + "px" },
              ...externalLink(TOP_UP_URL, "top-up", { onContextMenu: onBalanceContextMenu }),
              children: t("充值"),
            }), t("余额不足，单击前往充值"), anchorStyle)
          : withPanel(jsx.jsx("a", {
              className: "balance-fab" + (balanceText.length > 6 ? " balance-fab--dense" : ""),
              style: { ...fabStyle, fontSize: (balanceText.length > 6 ? fabFontDense : fabFont) + "px" },
              ...externalLink(USAGE_URL, "usage"),
              ...interactions,
              children: balanceText,
            // null = 不挂 Tooltip（理由同上）
            }), null, anchorStyle);
        return typeof document === "undefined" ? fab : createPortal(fab, document.body);
      }

      // 展开态余额行：设置里关掉就不渲染（收起态圆钮由上面的 showFab 单独控制）
      if (settings.showBalanceRow === false) return null;

      // 右键刷新的浪潮层：整块从左往右扫一道泛光。用户 2026-10-30 明确
      // 「别给我整个光条删了」——所以这层保留；金额胶囊内部另有 __reveal 的擦除揭示，
      // 两层叠加：泛光负责「你点了」，擦出负责「新数字出现」。
      //
      // ⚠️ 白光只在**本次挂载真的收到过 emitWave** 时才渲染（`waveToken > 0`）。
      // 判据必须用组件内的 `waveToken`，不能用模块级的 `waveSeq`：那个变量重挂不归零，
      // 只要右键过一次或发生过一次消费刷新就永远 > 0，于是每次折叠/展开侧栏
      // （组件重挂、DOM 重建、CSS 动画从 0 起播）都会凭空扫一道白光 ——
      // 这正是「没有消费时没事，一旦产生消费，点收起/展开就还有这个 bug」
      // （2026-10-31 两轮，第二轮的截图正是在展开那一瞬间拍的）。
      const waveNode = settings.refreshWave === false || waveToken === 0
        ? null
        : jsx.jsx("span", { className: "balance-footer__wave", key: "wave-" + waveToken });

      if (state.status === "error") {
        return withPanel(jsx.jsxs("div", {
          className: "balance-footer" + footerEnterClass + crowdClass, id: "balance-footer-root",
          ...interactions,
          children: [
            // 失败原因统一走主题化浮层，避免把长错误塞进 42px 的余额行
            jsx.jsx(Tooltip, {
              label: state.error || t("余额查询失败"),
              side: "top",
              delayMs: 200,
              children: jsx.jsx("span", { className: "balance-footer__value balance-footer__value--error", children: t("余额读取失败") }),
            }),
          ],
        }));
      }
      if (!state.balance) {
        // ⚠️ **不占位**（2026-10-31：「把这个不要了 不用占位了，因为当前多了个今日消耗
        // 导致高度不一致」）。原来这里渲染「余额加载中…」一行文字，它和真正的余额胶囊
        // 高度不同，所以加载中 → 加载完会顶一下；再叠上今日消耗那一条，整块高度更不齐。
        // 现在加载态直接不渲染，侧栏底部高度由「有没有余额」决定 —— 值到了才出现。
        // （原先还有一条 clip-path 从下往上擦出的入场动画，因为挂在根节点上、
        //   重挂即重播，已整条删除，原因见 CSS 里那段注释。）
        return null;
      }

      const b = state.balance;
      // ⚠️ 临时预览开关（2026-11-24 用户：「帮我给余额先暂时改成 99999 给我看一下」）：
      // 地址栏加 `?mock=99999` 就能把主数字换成指定值，用来在真实的侧栏宽度下看
      // 万位金额会不会撑破胶囊 / 挤掉左边的时段文字。不加这个参数时**一个字节都不影响**，
      // 完全走真实余额。要用的时候重新加载页面并带上参数即可，不用改代码。
      const totalsPreview = balancePreviewValue();
      const totalRaw = totalsPreview ?? b.total_balance;
      // 显示用（≥1000 取整），计算与阈值判断仍用原值。
      const totalText0 = formatTotalDisplay(totalRaw);
      const total = Number.parseFloat(totalRaw ?? "0");
      // 「余额不足」必须听服务端的 is_available，**不能**用 total <= 0 推断
      // （2026-10-31 审查）：`total_balance` 只是**充值余额**，赠送钱包单列在 granted_balance 里
      // （见 AGENTS「主数字只等于充值余额」）。所以「充值花光但赠送还有」时 total 是 0、
      // is_available 却是 true —— 旧写法会把这种账号判成没钱：余额行变成「去充值」、
      // 圆钮变成充值卡，而实际还能用。只有在服务端没给这个字段时才退回按金额推断。
      const depleted = typeof b.is_available === "boolean"
        ? b.is_available === false
        : (!Number.isFinite(total) || total <= 0);
      const currency = b.currency || "CNY";
      const totalText = totalText0 + " " + currency;
      // 位数多就降字号：一旦整数位到 4 位，16px 的胶囊会宽过 121px 的固定宽度
      // （1234.56 CNY 131.3px / 12345.67 CNY 141.1px），把自己撑出容器右缘。
      // 降一档字号就能收回来，宽度重新恒定 —— 配合 .balance-footer__value 的 min-width。
      const valueDensity = amountDensity(totalText0);
      // ⚠️ 余额耗尽**不再整行早退**（2026-11-13 用户：「在新版样式情况下 余额用完
      // 只替换余额处为充值按钮」）。原来这里直接 return 一个「spacer + 去充值」，于是
      // 新版样式底下「今日消耗 / 时段词 / 剩余时间 / 色带指针」**整块消失** ——
      // 那几项跟余额无关，账户没钱了它们照样有效，藏起来之后用户分不清是「没钱了」
      // 还是「插件坏了」（issue #2 就是被这么误判成插件坏掉的）。
      // 现在只把金额胶囊换成一颗充值按钮，其余元素的布局一格都不动。
      // 点击走 externalLink → openPlatformOrUrl → window.open，由 DSH 交给系统默认浏览器。
      const valueNode = depleted
        ? jsx.jsx("a", {
          className: "balance-footer__value balance-footer__value--topup" + valueDensity,
          ...externalLink(TOP_UP_URL, "top-up", {
            // 阻止冒泡：不要把「充值」的点击误当成本行余额的单击/双击
            onClick: (event) => event.stopPropagation(),
            onDoubleClick: (event) => event.stopPropagation(),
            onContextMenu: onBalanceContextMenu,
          }),
          children: t("充值"),
        })
        : null;

      // 与 periodSpan / buildTimeline 同源都用 timelineNow：三者必须指向同一时刻，
      // 否则边界那一分钟会出现“标签已是高峰、剩余时间还按空闲算”的自相矛盾。
      // period / spanNow / remainText 已在上面随 timelineNow 一起算好（那里也在早退之前），
      // 这里直接复用，避免同一帧内算两遍、也保证动画用的值和显示的值是同一个。
      const period = periodNow;
      const low = total > 0 && total < lowThreshold;
      // 时段模块：上方一行 meta（今日消耗 · 时段 · 剩余时间）+ 下方扁刻度条。
      // 色带固定 = 当天完整时段，指针 = 此刻在当天的位置。
      const span = spanNow;
      // meta 分两段：①「今日 ¥x」②「时段词 + 剩余时间」。
      // 第二段整体不换行（包在 __group 里），所以窄侧栏折行时一定是
      // 「今日 ¥x」独占上面一行、「空闲 剩 3h57m」落到下面一行 —— 用户 2026-10-30 指定。
      const metaItem = (text, cls, key) =>
        jsx.jsx("span", { className: "balance-footer__timeline-meta-item" + (cls || ""), children: text }, key);
      // 时段词挂 key="${periodTick}"：空闲 ⇄ 高峰 切换时重挂一次，播 --period-swap 的淡入。
      // ⚠️ 启动首帧**不许播**：periodTick 首帧是 0，以此判断「还没切换过」，
      // 这时不挂动画类 —— 打开 DSH 时「空闲」就是静态出现的，不该有任何动效
      // （用户 2026-10-31 明确）。切换过一次之后 tick ≥ 1，类会一直挂着，
      // 但因为 key 只在换词时变，动画也只在换词那一帧重播。
      const periodNodeItem = jsx.jsx("span", {
        className: "balance-footer__timeline-meta-item balance-footer__timeline-meta-item--" + period
          + (periodTick > 0 ? " balance-footer__period-swap" : ""),
        children: periodLabelNow,
      }, "period-" + periodTick);
      const tail = [periodNodeItem];
      if (span !== null) {
        tail.push(jsx.jsx("span", {
          className: "balance-footer__timeline-meta-item",
          style: { fontVariantNumeric: "tabular-nums" },
          children: remainRoll === null
            ? remainText
            // 终点用当前文本而不是 remainRoll.to：滚动结束后状态不再清空，
            // 若期间又跳了一分钟但还没产生新 roll，用 .to 会停在上一轮的值。
            : renderRemainRoll(remainRoll.from, remainText, "r" + remainRoll.at, remainRoll.done === true),
          // key 跟着滚动回合走：每轮重挂，滚动态和静态之间切换不会被 React 复用成同一个元素，
          // 否则 dout/din 的动画不会重新起播。
        }, remainRoll === null ? "remain-" + remainText : "remain-roll-" + remainRoll.at));
      }
      // 「今日 ¥x」是 meta 里的第一项（flex-basis:100%，独占第一行）——
      // 数据没到之前先摆一个等待态，让这一行的高度从一开始就是最终高度 ——
      // 条件渲染会让整块从 1 行变 2 行，侧栏底部（含设置按钮）整体被顶下 14px，
      // 那一下重排就是「今日余额弹出来时卡住」。
      // 等待态只在「还在等」时出现；确认拿不到（tried 且为 null）就整项不渲染，不留空行。
      // todayCost / todayText / 滚动 hook 都在函数最顶部（早退分支之前）算好了 ——
      // 这里是普通派生，不是 hook，放在哪都行。
      // 等待态覆盖两种情况：
      //  1) 还没拿到任何值（`tried === false`）—— 老语义
      //  2) 拿到了但**还没定型**（`settled === false`，即 ?today=1 的 partial 补拉阶段）
      // 第 2 条是 2026-10-31 补的：冷启动首次返回的是落盘快照，3 秒后才补拉出精算值，
      // 而快照偏高 → 用户看到「¥17.29 刚显示完就往下变成 ¥16.x」。那不是新消耗，
      // 是同一次计算的两个阶段，所以**连揭幕都要等定型**，宁可多等 3 秒也不显示一个
      // 会当场缩水的数。定型后只揭幕一次，之后的值变化才走滚动。
      // 定型之前一律保持等待态（有值也先不揭幕）；定型之后才按「有没有值」决定显示还是整项隐藏。
      // `fetchTodayOnce` 保证一定会定型（成功非 partial、重试用尽、或彻底失败都会置 true），
      // 所以这里不会永久挂住。
      // null 一律走等待态（2026-11-05）。原来写的是「tried 之后仍为 null 就整项不渲染」，
      // 结果是今日消耗为 0 时打开 DSH，这一行直接消失（用户：「今日怎么消失了 你哪里改错了」）。
      // 现在服务端只在「会话被让路跳过」时发 null（见 index.js 的 todayUntrustedZero），
      // 那种情况本来就该显示加载态并补拉，不该把整行抽掉。
      const todayWaiting = !todayCache.settled || todayCost === null;
      // 等待时「今日」二字常显，只有金额部位在动（用户 2026-10-31：今日二字固定显示）。
      // 动效语言跟随设置里的「消耗行加载动效」，两处不混用。
      const todayLoadingIsText = settings.usageLoadingStyle === "text";
      const metaChildren = [];
      if (todayCost !== null || todayWaiting) {
        metaChildren.push(jsx.jsx("span", {
          className:
            "balance-footer__timeline-meta-item balance-footer__timeline-meta-item--today" +
            (todayCost === null ? " balance-footer__timeline-meta-item--today-waiting" : "") +
            // 小窗开着时高亮（2026-11-26 用户：「点击今日 或者时段消耗 需要高亮显示按钮」）
            // 小窗开着时高亮。两个热区（今日 / 时段条）现在开同一个面板，
            // 所以高亮也跟着同一个 state 走，看起来才是一个整体
            // （2026-11-27 用户：「这两个选中改成整体」）。
            (timelinePop !== null ? " balance-footer__today--active" : ""),
          children: [
            // 「今日」二字恒定不动：**不给它挂任何动画类**（用户 2026-10-31 反馈
            // 「刷新出来的时候今日二字也会闪一下」—— 根因就是以前整块挂了淡入动画）。
            // 唯一的动作是金额宽度变化时的真实滑动，由上面的 usePrePaintEffect
            // 直接写 style 驱动（不走类名，也不换 key，所以不会重挂）。
            jsx.jsx("span", { key: "label", className: "balance-footer__today-label", children: t("今日") }),
            // ⚠️ 等待态和出数值态必须是**同一个节点树**（2026-10-31：「触发从左往右的擦除动画时
            // 右边的未被经过的位置变回了动画初始样子 看起来就是闪回去了 很割裂」）。
            // 原来分成 key:"wait" / key:"value" 两个分支，数据一到 React 就把整块卸载重挂，
            // mist 是**新插入的 DOM**，里面两层 radial 光团（::before / ::after）的 CSS 动画
            // 从 0 重新起播 —— 已经流动到某个相位的雾突然跳回初始形状，看起来就是"闪回去"。
            // 现在只有一个 .balance-footer__today-value 容器，mist 用恒定 key 常驻，
            // 等待态只是「没有 body」而已，节点不动、动画不断。
            jsx.jsx("span", {
              key: "value",
              className: "balance-footer__today-value"
                + (todayCost === null ? " balance-footer__today-value--waiting" : ""),
              children: jsx.jsx("span", {
                key: "reveal",
                className: "balance-footer__today-reveal",
                children: [
                  // mist **永久常驻，不再按条件卸载**（2026-10-31 第四轮：
                  // 「今日加载的动画 未扫过的区域动画不要初始化 继续播放」）。
                  // 原来写的是 `todayCost !== null && todayWipeDone ? null : <mist>`，
                  // 但 todayWipeDone 只能在 effect / 定时器里翻，而 effect 跑在**渲染之后** ——
                  // 于是「值到手」的那一帧 done 还是 true，mist 当场被卸载，下一帧再挂回来。
                  // 这一来一回是两个不同的 DOM 节点，::before / ::after 两层 radial 光团的
                  // CSS 动画从 0 秒重播 —— 没扫到的右半边"闪回初始形状"，正是用户说的"初始化"。
                  // 现在干脆不卸载：`.balance-footer__today-reveal__mist` 的遮罩动画
                  // （--today-hole 0% → 100%）播完后整层就是全透明，本来就看不见了，
                  // 根本不需要摘 DOM。元素自始至终是同一个，光团动画一路接着播。
                  // 回到等待态时只是这个类被去掉（inner 没有蒙版、恢复可见），节点依然不动。
                  jsx.jsx("span", {
                    key: "mist",
                    // ⚠️ 必须同时挂 balance-footer__today-wait：
                    // 今日那套"11px 胶囊 + 两层 radial 光团 + 毛玻璃"的样式全部写在
                    // .balance-footer__today-wait .balance-usage-mist 选择器下面，
                    // 漏了这个父类，里面的 .balance-usage-mist 就只剩消耗行那套默认样式，
                    // 而今日的雾是靠 ::before/::after 两层光团实现的 —— 结果就是完全透明，
                    // 看着像"mist 根本没渲染"（2026-10-31 实测踩过）。
                    className: "balance-footer__today-wait"
                      + (todayCost === null ? "" : " balance-footer__today-reveal__mist")
                      // 擦出窗口内挂 --wipe（动画从 0 起播）；已经擦完则挂 --clear
                      // （钉在洞开到底的透明态，且没有任何 animation 声明）。
                      // 两个都不挂 ⇒ 等待态，雾整块可见。
                      // ⚠️ 判据只看 done、不看 seq：值到手那一帧就必须已经是 --wipe，
                      // 否则会漏出"雾先透明一帧、再被盖住扫一遍"的闪烁。
                      + (todayCost === null ? "" : (todayWipeDone
                        ? " balance-footer__today-reveal__mist--clear"
                        : " balance-footer__today-reveal__mist--wipe")),
                    "aria-hidden": "true",
                    // 光团起始相位（每次挂载随机一次），把 CSS 里写死的 -.5s / -1.1s 换成变量
                    style: todayFlowStyle,
                    children: todayLoadingIsText
                      ? jsx.jsx("span", {
                        className: "balance-usage-calc",
                        children: [
                          t("计算中"),
                          jsx.jsx("span", {
                            className: "balance-usage-calc__dots",
                            "aria-hidden": "true",
                            children: [0, 1, 2].map((i) => jsx.jsx("span", { className: "balance-usage-calc__dot", children: "." }, i)),
                          }, "dots"),
                        ],
                      })
                      : jsx.jsx("span", {
                        className: "balance-usage-mist",
                        children: [
                          ...ORB_INDICES.map((i) => jsx.jsx("span", { key: "orb-" + i, className: "balance-usage-mist__orb" })),
                          jsx.jsx("span", { className: "balance-footer__today-fog" }, "fog"),
                        ],
                      }),
                  }),
                  todayCost === null
                    ? null
                    : jsx.jsx("span", {
                      // key 绑序号：值每变一次就重挂一次，动画随之从 0 播；
                      // 值没变（折叠/展开侧栏）序号不动，节点不重挂，不重播。
                      key: "body-" + todayWipeSeq,
                      className: "balance-footer__today-reveal__body"
                        + (todayWipeSeq > 0 && !todayWipeDone ? " balance-footer__today-reveal__body--enter" : ""),
                      children: [
                        // ¥ 仍然在滚动区外层：buildRollCells 按「数字开头」拆分，
                        // 把它包进去会被当成整串 tail，变成一格整体平移。
                        // 单独给个类做右间距：¥ 是宽字符，直接挨着数字会显得贴在一起。
                        jsx.jsx("span", { key: "cur", className: "balance-footer__today-cur", children: "¥" }),
                        // ⚠️ 外层 key 必须恒定（"num"），只有内层变化的格子才重挂。
                        // 之前是 todayRoll === null ? key:"text" : key:"roll-"+at —— 滚动结束
                        // todayRoll 清空时 key 变了，React 把整串卸载重挂，那一帧里被滚动的格子
                        // 从动画终态重新起算，看着就是「位置异常一下再回正」
                        // （2026-10-31 用户反馈）。现在外层永不重挂，只看内层的 changed 标志。
                        jsx.jsx("span", {
                          key: "num",
                          // 首次出场（等待态结束、冷启动拿到金额）走独立入场动画：
                          // 不复用 dout/din 那套滚格子 —— balance-roll-in 前 40% 是 opacity:0
                          // （给「旧值滚出、新值滚入」留的重叠时间），从空白升起时那段就是纯空白，
                          // 看起来跟直接蹦出来没区别（逐帧截图确认 0/70/140ms 三帧全空）。
                          className: "balance-footer__today-num",
                          children: renderRollCells(
                            // from 取滚动起点；静态时 from === to，所有格 changed=false，等价纯静态。
                            // 静态也走逐字格，是为了让宽度和滚动态完全相等（裸文本没有逐字 inline-block
                            // 的字距补偿，来回切会让整串左右挪）。
                            buildRollCells(todayRoll === null ? todayText : todayRoll.from, todayText),
                            // prefix 里带 at：每次滚动只让「变化的那一格」换 key 重挂，动画才重新起播；
                            // 没变的格 key 保持稳定，不会被牵连重挂。
                            "t" + (todayRoll === null ? "" : todayRoll.at),
                            // 播完就定格：摘掉 animation 声明，展开侧栏不再重播
                            todayRoll !== null && todayRoll.done === true,
                          ),
                        }),
                      ],
                    }),
                ],
              }),
            }, "value"),
          ],
        }, "today"));
      }
      metaChildren.push(jsx.jsx("span", {
        className: "balance-footer__timeline-meta-group" + (timelinePop !== null ? " balance-footer__timeline--active" : ""),
        children: tail,
      }, "tail"));
      // 高亮只挂在**最内层**可点区域上（见下面 CSS）：挂到 .balance-footer__timeline-meta
      // 会连「今日」一起亮，看起来像选了整行。
      const metaNode = jsx.jsx("span", { className: "balance-footer__timeline-meta", children: metaChildren });
      // 新版把「meta 行 + 刻度条」当结构主体，不存在"关掉只剩金额"的形态，
      // 所以这里不看 showPeriodLabel；那个开关只在旧版有意义（见下面的 classic 分支）。
      const timelineBand = buildTimeline(timelineNow);
      // 刷新时不替换时段模块：刻度条保持原样，刷新反馈只落在右侧金额（半透明 + 浪潮）。
      // 刻度条在 timeline 内部、meta 下方，宽度跟随侧栏（width:100%）。
      // 容器是普通 flex（不 wrap），实际排版是两段：
      //   [                             今日 ¥x]   ← meta 第一行（独占、居中）
      //   [空闲 剩 3h57m]            [¥x • 空闲]   ← meta 第二行 + 金额胶囊
      //   [==== 刻度条（跟随侧栏宽度）====]
      // 「今日」占满左列宽度并居中，与下面「空闲 剩 3h57m」在左列内部成组。
      const periodNode = jsx.jsxs("span", {
        className: "balance-footer__timeline",
        children: [
          metaNode,
          jsx.jsxs("span", {
            className: "balance-footer__timeline-track balance-footer__timeline-track--" + period + (timelinePop !== null ? " balance-footer__timeline-track--active" : ""),
            children: [
              // 裁剪层让四周各留 1px，颜色不贴边框。
              // 里面是泛光 + 色带两层，换日时由 TimelineBand 做交叉淡入（gradient 不可插值）。
              jsx.jsx(TimelineBand, { gradient: timelineBand.gradient }),
              // 指针：位置 = 此刻在当天的比例，随时间从左走到右。
              // 指针是独立组件，自己管 state 和补间，不带着余额行重渲染。
              jsx.jsx(TimelinePointer, {}),
            ],
          }),
        ],
      });
      // 布局：左侧 [meta + 刻度条] 竖排，右侧金额。行高不够时整块自动变高。
      // 旧版样式（footerStyle === "classic"）：回到早期那版「钱包图标 + 余额 + 金额」的纯文字行，
      // 时段提示退化成金额前的一小段文字，不再画刻度条。
      if (settings.footerStyle === "classic") {
        // 逐字还原 1.3.1 备份里的旧版：图标 + 「余额」 + 单个胶囊，胶囊内是「金额 • 时段」。
        // 胶囊靠 margin-left:auto 推到右缘（见 .balance-footer--classic 规则），
        // 刷新反馈也照备份：时段文字变成灰色「刷新中…」，不扫光、不改透明度。
        const classicPeriod = settings.showPeriodLabel === false
          ? null
          : state.refreshing
            ? jsx.jsx("span", { className: "balance-footer__period-inline balance-footer__period-inline--refreshing", children: t("刷新中…") })
            : jsx.jsx("span", {
                className: "balance-footer__period-inline balance-footer__period-inline--" + period,
                children: period === "peak" ? t("高峰") : t("空闲"),
              });
        return withPanel(jsx.jsxs("div", {
          className: "balance-footer balance-footer--classic" + footerEnterClass + crowdClass, id: "balance-footer-root",
          children: [
            jsx.jsx("span", { className: "balance-footer__icon", children: jsx.jsx(WalletIcon, {}) }),
            jsx.jsx("span", { className: "balance-footer__label", children: t("余额") }),
            valueNode !== null ? valueNode : jsx.jsxs("span", {
              className: "balance-footer__value" + (low ? " balance-footer__value--low" : " balance-footer__value--healthy") + valueDensity,
              children: [
                totalText,
                // 分隔点用元素而不是字符串：inline-flex 会把匿名文本条目的首尾空白按规范去掉，
                // 写成 " • " 就只剩一个紧贴的圆点。间距交给 CSS margin，两侧才能真对称。
                classicPeriod === null ? null : jsx.jsx("span", { className: "balance-footer__sep", children: "•" }),
                classicPeriod,
              ],
            }),
          ],
        }), undefined, undefined, rowInteractions);
      }
      // ── 新版余额卡片 ──────────────────────────────────────────────────
      // 侧栏宽度足够时把原来的单行时间线改为有层次的卡片：
      //   今日小胶囊（左） + 账户余额（右）
      //   + 余额正下方的「当前 · 优惠时段 / 高峰时段」状态带
      //   + 全天色带
      // 这里复用原来的 today 节点、十位滚轮 / 等待雾、reveal / wave、TimelineBand
      // 与 TimelinePointer；只重新编排布局，不另起一套数据或动画实现。
      // 窄侧栏 / 同排有其他入口时仍走下面的紧凑态，不改动它的尺寸算法。
      if (!crowded) {
        const refinedPeriodLabel = period === "peak" ? t("高峰时段") : t("优惠时段");
        if (refinedCollapsed) {
          return withPanel(jsx.jsxs("button", {
            type: "button",
            ref: refinedReopenRef,
            className: "balance-footer balance-footer--refined balance-footer--period-" + period + " balance-footer--refined-collapsed",
            id: "balance-footer-root",
            "aria-label": t("展开余额卡片") + " · " + t("当前") + " " + refinedPeriodLabel,
            "aria-expanded": false,
            onClick: toggleRefinedCollapsed,
            onContextMenu: (event) => event.stopPropagation(),
            children: [
              jsx.jsx("span", { className: "balance-footer__reopen-plus", "aria-hidden": "true", children: "+" }),
              jsx.jsxs("span", {
                className: "balance-footer__reopen-status",
                children: [
                  jsx.jsx("span", { className: "balance-footer__reopen-now", children: t("当前") }),
                  jsx.jsx("span", { className: "balance-footer__reopen-sep", "aria-hidden": "true", children: "·" }),
                  jsx.jsx("span", { className: "balance-footer__reopen-label", children: refinedPeriodLabel }),
                ],
              }),
            ],
          }), t("当前") + " · " + refinedPeriodLabel + " · " + t("点击展开余额卡片"), undefined, rowInteractions);
        }
        const refinedTimelineKeyDown = (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          if (typeof event.preventDefault === "function") event.preventDefault();
          interactions.onClick(event);
        };
        const refinedRemain = span === null
          ? null
          : jsx.jsx("span", {
              className: "balance-footer__status-remain",
              children: [
                jsx.jsx("span", {
                  children: period === "peak" ? t("距优惠时段") : t("距高峰"),
                }),
                jsx.jsx("span", { children: formatRemain(span.remainMs) }),
              ],
            });
        const refinedToday = metaChildren[0] == null ? null : react.cloneElement(metaChildren[0], {
          role: "button",
          tabIndex: 0,
          "aria-haspopup": "dialog",
          "aria-expanded": timelinePop !== null,
          onKeyDown: refinedTimelineKeyDown,
        });
        const refinedValue = valueNode !== null ? valueNode : jsx.jsx("span", {
          className: "balance-footer__value" + (low ? " balance-footer__value--low" : " balance-footer__value--healthy") + valueDensity,
          children: jsx.jsx("span", {
            className: "balance-footer__reveal"
              + (settings.refreshWave === false ? " balance-footer__reveal--off" : "")
              + (revealSeq > 0 ? " balance-footer__reveal--animate" : ""),
            key: "reveal-" + revealSeq,
            children: [
              jsx.jsx("span", {
                className: "balance-footer__reveal-base",
                children: totalsPreview !== null
                  ? totalText
                  : (revealBaseRef.current !== null ? revealBaseRef.current : totalText),
              }, "base"),
              jsx.jsx("span", {
                className: "balance-footer__reveal-sweep",
                children: jsx.jsx("span", {
                  key: "f",
                  children: renderRollCells(
                    rollCells === null ? buildRollCells(totalText, totalText) : rollCells,
                    "f" + (rollCells === null ? "" : roll.at),
                    roll !== null && roll.done === true,
                  ),
                }),
              }, "sweep"),
            ],
          }),
        });
        return withPanel(jsx.jsxs("div", {
          className: "balance-footer balance-footer--refined balance-footer--period-" + period + footerEnterClass,
          id: "balance-footer-root",
          children: [
            waveNode,
            jsx.jsxs("div", {
              className: "balance-footer__top",
              children: [
                jsx.jsx("div", {
                  className: "balance-footer__summary",
                  children: refinedToday,
                }),
                jsx.jsx("button", {
                  type: "button",
                  ref: refinedCollapseRef,
                  className: "balance-footer__collapse",
                  "aria-label": t("收起余额卡片"),
                  "aria-expanded": true,
                  onClick: toggleRefinedCollapsed,
                  onContextMenu: (event) => event.stopPropagation(),
                  children: jsx.jsx("span", { "aria-hidden": "true", children: "×" }),
                }, "collapse"),
                jsx.jsxs("div", {
                  className: "balance-footer__account",
                  children: [
                    jsx.jsx("span", {
                      className: "balance-footer__account-label",
                      children: t("账户余额"),
                    }),
                    refinedValue,
                  ],
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "balance-footer__refined-timeline",
              children: [
                jsx.jsxs("div", {
                  className: "balance-footer__status balance-footer__status--" + period + (timelinePop !== null ? " balance-footer__status--active" : ""),
                  role: "button",
                  tabIndex: 0,
                  "aria-haspopup": "dialog",
                  "aria-expanded": timelinePop !== null,
                  onKeyDown: refinedTimelineKeyDown,
                  children: [
                    refinedRemain,
                    jsx.jsxs("span", {
                      className: "balance-footer__status-main",
                      children: [
                        jsx.jsx("span", { className: "balance-footer__status-dot", "aria-hidden": "true" }),
                        jsx.jsx("span", { className: "balance-footer__status-now", children: t("当前") }),
                        jsx.jsx("span", { className: "balance-footer__status-sep", "aria-hidden": "true", children: "·" }),
                        jsx.jsx("span", { className: "balance-footer__status-label", children: refinedPeriodLabel }),
                      ],
                    }),
                  ],
                }),
                jsx.jsxs("span", {
                  className: "balance-footer__timeline-track balance-footer__timeline-track--" + period + (timelinePop !== null ? " balance-footer__timeline-track--active" : ""),
                  role: "button",
                  tabIndex: 0,
                  "aria-haspopup": "dialog",
                  "aria-expanded": timelinePop !== null,
                  onKeyDown: refinedTimelineKeyDown,
                  children: [
                    jsx.jsx(TimelineBand, { gradient: timelineBand.gradient }),
                    jsx.jsx(TimelinePointer, {}),
                  ],
                }),
              ],
            }),
          ],
        }), t("余额卡片：点击金额看统计，点 × 收起，右键刷新"), undefined, rowInteractions);
      }
      return withPanel(jsx.jsxs("div", {
        className: "balance-footer balance-footer--stacked" + footerEnterClass + crowdClass, id: "balance-footer-root",
        children: [
          // 抹除层覆盖整块显示区（today 行 + meta 行 + 时段条）：白条经过哪里，哪里才显影
          waveNode,
          periodNode === null
            ? jsx.jsx("span", { className: "balance-footer__spacer" })
            : periodNode,
          valueNode !== null ? valueNode : jsx.jsx("span", {
            className: "balance-footer__value" + (low ? " balance-footer__value--low" : " balance-footer__value--healthy") + valueDensity,
            // key 绑定 waveSeq：只有右键手动刷新才 +1 → 重挂 → 白光把金额重新擦一遍。
            // 自动刷新（60s 轮询 / 对话完成触发的 fetch）不动 waveSeq，所以不会擦，
            // 数字继续走下面那套逐位滚动 —— 两套动效完全分开（2026-10-30 用户要求）。
            children: jsx.jsx("span", {
              className: "balance-footer__reveal"
                + (settings.refreshWave === false ? " balance-footer__reveal--off" : "")
                // 擦除动画的闸门：只有 revealSeq 真的 +1 过（手动刷新 + 金额确实变了）
                // 才挂，重挂时 revealSeq 归 0 → 不挂 → 不会凭空重播一次「扣费动画」。
                + (revealSeq > 0 ? " balance-footer__reveal--animate" : ""),
              // key 用 `revealSeq`：**只有「手动刷新 + 金额真的变了」才 +1**，值没变就绝不重挂、
              // 绝不擦（用户 2026-10-31：「手动刷新如果余额变了就变啊，没变就不要硬变」）。
              // 白光（.balance-footer__wave）仍然是每次右键必扫，它才是「你点了」的固定反馈。
              key: "reveal-" + revealSeq,
              children: [
                // 底层（常显）：光条没扫到的区域就是它，所以内容不会先消失再长出来。
                // ⚠️ 预览值生效时**底层直接写新值**（2026-11-24）：ref 是上一轮渲染留下的旧值，
                // 而上面 sweep 层拿的是新值，没挂 --animate（revealSeq 为 0）时 clip-path 是 none、
                // 两层都画出来 → `99999.00CNY` 压着 `12.98CNY`。正常刷新两层内容相同，看不出来；
                // 预览一步从 3 位跳到 5 位才暴露。预览只要宽度，底层跟新值就好。
                jsx.jsx("span", {
                  className: "balance-footer__reveal-base",
                  children: totalsPreview !== null
                    ? totalText
                    : (revealBaseRef.current !== null ? revealBaseRef.current : totalText),
                }, "base"),
                // 上层：被 clip-path 从左边擦开的那一层，光条走到哪，哪才盖住底层。
                jsx.jsx("span", {
                  className: "balance-footer__reveal-sweep",
                  // 滚动格与「本会话消耗」共用 renderRollCells —— 两处必须逐格一致。
                  // 静态时就地渲染同一套逐字格（from === to），宽度与滚动态完全相等；
                  // 外层 key 恒定，只有变化的格子换 key 重挂，滚动结束不会整串重挂闪一下（2026-10-31）。
                  children: jsx.jsx("span", {
                    key: "f",
                    children: renderRollCells(
                      rollCells === null ? buildRollCells(totalText, totalText) : rollCells,
                      "f" + (rollCells === null ? "" : roll.at),
                      // 播完就定格：摘掉 animation 声明，展开侧栏不再重播
                      roll !== null && roll.done === true,
                    ),
                  }),
                }, "sweep"),
              ],
            }),
          }),
        ],
      }), undefined, undefined, rowInteractions);
    }


    // ─── 当前会话消耗：输入区 dock ──────────────────────────────────────────
function UsageCostLine({ useProjection, sessionId }) {
      const settings = useSettings();
      // 右侧「本会话消耗估算」与左侧余额卡片共用收起状态：
      //   左侧收起 → 右侧隐藏；左侧再次展开 → 右侧自动出现并常驻。
      // 右侧被用户点击隐藏后，要等左侧重新收起再展开才会恢复。
      const refinedCollapsed = useRefinedCollapsedValue();
      const [refinedUsageDismissed, setRefinedUsageDismissed] = react.useState(false);
      const p = usePricing();
      // 高峰倍率来自设置（服务端 pricing 字段是目录价，倍率由这里单独乘）
      const peakMultiplier = (() => {
        const n = Number(settings.peakMultiplier);
        return Number.isFinite(n) && n > 0 ? n : 2;
      })();
      const model = useCurrentModel();
      const deepseekBillable = isDeepSeekModelName(model);
      // `useProjection` 是 DSH 通过 slot props 传进来的**可选** hook。
      // 原来写成 `typeof useProjection === "function" ? useProjection("tokenUsage") : undefined`
      // —— 条件调用 hook，同一个合规问题（判定恒定，故运行期没错，但规则上一旦变就崩）。
      // 改成先落到恒定函数再无条件调用：缺失时 useProjectionFallback 返回 undefined，
      // 和原来的分支返回值一模一样，行为零变化。
      const projectionHook = typeof useProjection === "function" ? useProjection : useProjectionFallback;
      const usage = projectionHook("tokenUsage");
      // 分时段分桶按「会话 → 分桶」存档。切换会话时 React 不会重建组件，旧会话的分桶
      // 会留在 state 里；不带会话归属就会拿上一个会话的金额当本会话显示
      // （切对话瞬间金额先跳到别的数字、再跳回正确值——2026-10-30 反馈）。
      // 存成表而不是单值：来回切会话时命中缓存，立刻就是正确金额，不闪。
      const SPLIT_CACHE_MAX = 32;
      const [splitMap, setSplitMap] = react.useState(() => ({}));
      // 「空结果重试」的踢腿计数器：+1 就让下面那个请求 effect 重跑一拍。
      // 值本身没意义，只用作依赖里的触发信号（真正的重试次数记在模块级 splitNullRetryCount）。
      const [splitRetryGen, setSplitRetryGen] = react.useState(0);
      // splitMap 的镜像：下面那个请求 effect 需要知道「这个会话问过没有」来决定用
      // 首挂载延迟还是 debounce 延迟，但直接把 splitMap 放进依赖会让每次响应都重跑 effect
      // （响应 → setSplitMap → effect 重跑 → 再请求），死循环。用 ref 读当前值。
      const splitMapRef = react.useRef(splitMap);
      splitMapRef.current = splitMap;
      // ⚠️ 价格变了要重算，否则屏幕上的金额会停在旧价上（2026-11-26 实测发现）。
      // usageKey 只由 token 数构成、不含价格，所以同步完不会触发 ?session= 重发，
      // 而 askedSessions 又把会话标成「问过」，两边一起把数字钉死在旧价。
      // 判据用 settings.syncedPricingAt：同步成功、手动改价都会让它变。
      const lastPricingAtRef = react.useRef(null);
      react.useEffect(() => {
        const at = Number(settings.syncedPricingAt) || 0;
        // 首次只记账不清缓存，避免刚打开页面就白拉一轮
        if (lastPricingAtRef.current === null) {
          lastPricingAtRef.current = at;
          return;
        }
        if (lastPricingAtRef.current === at) return;
        lastPricingAtRef.current = at;
        if (globalThis.__balanceAsked instanceof Set) globalThis.__balanceAsked.clear();
        setSplitMap({});
      }, [settings.syncedPricingAt]);
      // 消耗明细面板：**点击展开**（对齐 DSH 原生「会话统计」的交互——点开切换 + 选中态 + portal 浮层）
      const [detailsOpen, setDetailsOpen] = react.useState(false);
      const detailsAnchorRef = react.useRef(null);
      const detailsPanelRef = react.useRef(null);
      // 定位与"点外部关闭"复用 DSH primitives 的 hook，行为/视觉都与原生浮层一致。
      // hook 本身在模块级已规范化成「恒定可调用」（缺失时是 no-op，返回 null），
      // 所以这里**无条件调用**，不再写在条件分支里 —— 见模块顶部「可选 hook 的恒定点」。
      const anchoredPosition = useAnchoredPositionHook({
        open: detailsOpen,
        anchorRef: detailsAnchorRef,
        panelRef: detailsPanelRef,
        side: "top",
        gap: 6,
        margin: 8,
      });
      useDismissOnOutsidePointerHook(detailsAnchorRef, detailsOpen, setDetailsOpen, detailsPanelRef);
      react.useEffect(() => {
        if (!detailsOpen) return;
        const onKeyDown = (event) => {
          if (event.key === "Escape") setDetailsOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
      }, [detailsOpen]);
      react.useEffect(() => {
        if (!refinedCollapsed) return;
        // 左侧收起时顺便清掉右侧的展开明细与「本次已手动关闭」，这样下次展开左卡
        // 右侧估算会按「常驻打开」的规则重新出来。
        setDetailsOpen(false);
        setRefinedUsageDismissed(false);
      }, [refinedCollapsed]);

      // ── 右下角小浮窗的定位（2026-11-02 第十轮起，第十一轮三次调整定形）──
      // 用户要的最终位置：**右下角、底边与聊天框（输入卡片）底边齐平、中间留一点空隙**。
      // 位置不写死：量 DOM 的矩形。水平 = 聊天列右缘 + 4px，竖直 = 输入卡片底边 - 6px，
      // 侧栏折叠 / 窗口缩放 / 输入框变高都跟着走。量不到就退回 CSS 的 right:16px;bottom:16px。
      // ⚠️ dock 行自己只是**兜底**（老版本 DSH 找不到 [data-composer-card] 时）：它插在输入卡片
      // **正下方**，用它当唯一锚点会把卡片顶在输入框右下角。这里往上取一层（dock 的父节点 = 卡片那一列），
      // 但只在父节点尺寸合理时采用 —— DSH 有些版本里父节点是整个 700px 高的输入区容器，
      // 那会把卡片顶到聊天区中间（2026-10-31 在收起态浮窗上就踩过这个坑）。
      // ⚠️ 一秒一次的量法：getBoundingClientRect 会强制 layout，看不见的时候直接跳过
      // （与 BalanceFooter 的可见性探测同一条纪律）。
      // ⚠️ 初值取模块级 memo（`floatBoxMemo`）：切会话会重挂这棵子树，初值若是 null，
      // 首帧就落在 CSS 兜底的 16/16（=「最右下角」）—— 那就是用户看到的那一帧闪动。
      const [floatBox, setFloatBox] = react.useState(floatBoxMemo);
      // 位置变化要不要走滑动过渡，见 measure 里那段判定。
      const [floatSlide, setFloatSlide] = react.useState(false);
      // ⚠️ 必须是 paint 之前的 effect（usePrePaintEffect）：`useEffect` 在 paint 之后跑，
      // 冷启动（memo 还是 null）时首帧同样会露出兜底位置。
      usePrePaintEffect(() => {
        if (typeof document === "undefined" || typeof document.querySelector !== "function") return undefined;
        let disposed = false;
        // ⚠️ 重挂载（切会话 / 切视图）后的**第一拍测量**不许挂滑动过渡（2026-11-24：
        // 「切换对话时 对话消耗浮窗会有从左往右的动画」）。
        // 原因：floatBoxMemo 里存的是**上一个会话**的位置，新会话的输入卡片宽度不同 →
        // cardRect.right 不同 → 锚左缘算出来的 left 不同 → 首拍 movedPx 轻松过 12px →
        // 被判成「内部布局在动」而 slideOn()，屏幕上看就是卡片从旧位置滑到新位置。
        // 那不是布局在动，是换了内容。首拍直接落位，之后的真实位移照旧走过渡。
        let firstMeasure = floatBoxMemo !== null;   // 冷启动 memo 是 null，本来就没过渡可挂
        // ⚠️ 前置两个占位（measure 里要用，而它们真正定义在 measure 之后 —— 用 const 直接引用
        // 会在首次 measure() 时撞上 TDZ）。
        //  · sync：把观察者补挂到**当前**这棵 DOM 上。收起/展开侧边栏时 DSH 会重建 composer 子树，
        //    旧元素上的 ResizeObserver 从此不再回调；原来只在「1 秒兜底」里补挂，中间那一下就只能
        //    等补拍（60ms 起跳）—— 用户看到的「位置刷新有延迟」就是这段（2026-11-03）。
        //  · settle：判定为「视口没变、位置却变了」（= 内部布局在动）时继续跟几拍，别在半路停住。
        //  · slideOn / slideOff：位置滑动过渡的挂/摘。**不能每一步 measure 都重新裁决**：
        //    跳变那一拍挂上类之后，紧跟的补拍（16ms 后）movedPx 已经是 0，若此时把类摘掉，
        //    过渡会被同帧取消 —— 屏幕上就是「位置直接跳过去、动画一点没有」（2026-11-03 反馈）。
        //    所以挂上就保持 FLOAT_SLIDE_HOLD_MS，只有「视口宽变了」（拖窗口）才立刻摘。
        const FLOAT_SLIDE_MIN_PX = 12;   // 小于这个位移直接落位：细碎移动也滑会显得跟不上手
        const FLOAT_SLIDE_HOLD_MS = 420; // 保住过渡的时长：> 0.15s 过渡 + 几拍补拍
        let slideHold = null;
        const measureCtl = {
          sync: () => {},
          settle: () => {},
          slideOn: () => {
            if (slideHold !== null) clearTimeout(slideHold);
            setFloatSlide((prev) => (prev === true ? prev : true));
            slideHold = setTimeout(() => {
              slideHold = null;
              if (!disposed) setFloatSlide(false);
            }, FLOAT_SLIDE_HOLD_MS);
          },
          slideOff: () => {
            if (slideHold !== null) {
              clearTimeout(slideHold);
              slideHold = null;
            }
            setFloatSlide((prev) => (prev === false ? prev : false));
          },
        };
        // ⚠️ 元素缓存（2026-11-06：「收起和展开时的小浮窗滑动 有点掉帧的感觉」）。
        // 侧栏的展开/收起是 CSS width 过渡，每帧都会 layout → ResizeObserver 每帧回调 →
        // measure 每帧跑。原来每拍都要 resolveComposerDockRow + resolveComposerCardEl 里
        // 若干次 querySelectorAll/getBoundingClientRect，光找锚点就把一帧的预算吃掉一半。
        // 锚点元素在两次侧栏动画之间是**稳定的**（只有它们的 rect 在动），所以缓存引用、
        // 每拍只重取 rect；一旦元素被重建（isConnected 或尺寸变化）才重新解析。
        let dockCache = null;
        let cardCache = null;
        const measure = () => {
          if (disposed) return;
          const wrap = document.querySelector(".balance-usage-wrap--float");
          // ⚠️ 必须拿**真元素**：前面几版查的是 [data-slot="conversation.composer.dock"]，
          // 那是 display:contents 的出口容器 → rect 全 0 → 被下面的守卫直接 return 掉，
          // 于是这套定位从来没生效过，卡片一直停在 CSS 兜底的 16/16（见 resolveComposerDockRow 的注释）。
          let dock = dockCache;
          let dockRect = dock !== null && dock.isConnected !== false && typeof dock.getBoundingClientRect === "function"
            ? dock.getBoundingClientRect()
            : null;
          if (dockRect === null || dockRect.width === 0 || dockRect.height === 0) {
            dock = resolveComposerDockRow(wrap);
            dockCache = dock;
            dockRect = dock !== null && typeof dock.getBoundingClientRect === "function"
              ? dock.getBoundingClientRect()
              : null;
          }
          if (dock === null || dockRect === null || dockRect.width === 0 || dockRect.height === 0) return;
          // 往上取一层（卡片那一列），只在高度合理且确实在 dock 上方时才用
          let box = dockRect;
          const outer = dock.parentElement;
          if (outer !== null && typeof outer.getBoundingClientRect === "function") {
            const outerRect = outer.getBoundingClientRect();
            if (outerRect.width > 0 && outerRect.height > 0
              && outerRect.height <= 420 && outerRect.top < dockRect.top) {
              box = outerRect;
            }
          }
          const vw = window.innerWidth || 0;
          const vh = window.innerHeight || 0;
          if (vw === 0 || vh === 0) return;
          // 量到的矩形必须在视口里（切视图时 slot 可能还在、但整块被挪到视口外）
          if (box.top <= 0 || box.top >= vh) return;
          const FLOAT_EDGE_GAP = 6;
          const FLOAT_SIDE_GAP = 16;
          // 抖动阈值：锚点（输入卡片底边 / 聊天列右缘）在 DSH 自己两次 render 之间会差 1px，
          // 例如「刚载入」与「跑起来」两态的输入卡片高度差 1px。这么小的修正肉眼无意义，
          // 但会让浮窗整体跳一下 —— 阈值内不写 state，保持原位（见下面 setFloatBox）。
          const FLOAT_JITTER_PX = 1;
          // 聊天框（输入卡片）本身：横向贴它的右缘、纵向贴它的底边，两个方向都锚这一个元素。
          // ⚠️ 2026-11-02 第十二轮：「始终显示 防止高分辨率全屏导致小浮窗很靠右」——
          // 原来横向锚的是聊天列（box.right = 整条输入区的右缘）。列宽跟着窗口长，而输入卡片有
          // max-width 居中：4K / 全屏时卡片还是中间那一条、列却铺到大半屏，卡片就被甩到离输入框
          // 几百像素的屏幕最右边（用户截图：1920 宽下卡片在 x1808，输入框右缘才 1573）。
          // 现在锚**输入卡片自己的右缘 + FLOAT_SIDE_GAP**，窗口再宽也跟输入框走。
          let cardRect = null;
          {
            // 2026-11-06（DSH 0.2.2）：改走 resolveComposerCardRect —— 它会在**自己那棵 composer
            // 子树**里挑可见的卡片，不再被另一个实例（隐藏的 hero composer，rect 全 0）抢走，
            // 也就不会掉进「聊天列右缘 − 4」那条老公式、把浮窗甩到窗口最右边。
            // 同样走缓存：稳定时每拍只读一次 rect，省掉 querySelectorAll + 遍历（见 dockCache 的注释）。
            let card = cardCache;
            let cachedRect = card !== null && card.isConnected !== false && typeof card.getBoundingClientRect === "function"
              ? card.getBoundingClientRect()
              : null;
            if (cachedRect === null || cachedRect.width === 0 || cachedRect.height === 0
              || cachedRect.right <= 8 || cachedRect.right > vw) {
              card = resolveComposerCardEl(dock, vw);
              cardCache = card;
              cachedRect = card !== null && typeof card.getBoundingClientRect === "function"
                ? card.getBoundingClientRect()
                : null;
            }
            if (cachedRect !== null && cachedRect.width > 0 && cachedRect.height > 0) cardRect = cachedRect;
          }
          // 浮窗自己的宽度（fixed 定位，包裹层被压成 0×0 不影响卡片自己的矩形）
          let floatW = 0;
          let selfElRef = null;
          let selfRectRef = null;
          if (wrap !== null && typeof wrap.querySelector === "function") {
            const selfEl = wrap.querySelector(".balance-float");
            if (selfEl !== null && typeof selfEl.getBoundingClientRect === "function") {
              const selfRect = selfEl.getBoundingClientRect();
              selfElRef = selfEl;
              selfRectRef = selfRect;
              if (selfRect.width > 0) floatW = selfRect.width;
            }
          }
          if (floatW <= 0) floatW = 101; // 兜底：标签 77 + 左右 padding 24
          // ── fixed 的包含块偏移（2026-11-06 DSH 0.2.2「会话消耗浮窗位置异常」的真凶）──────
          // 实测数据：算出来 left=1021 / bottom=41，屏幕上卡片却在 x1174 / 底边距 46；
          // 1174 − 1021 = 153 = composer 容器（dock 的父元素）的左缘，46 − 41 = 5 = 它到底边的距离。
          // 也就是说 `position:fixed` **不再相对视口**，而是相对那个容器 —— 新版给 composer 的
          // 祖先加了 `transform` / `filter` 这类会生成包含块的属性，fixed 后代就会被它「捕获」。
          // 解法不是 portal（切视图时祖先 display:none，portal 出去会浮在设置页上），
          // 而是**量出包含块偏移再补偿**：`rect.left − computed.left` 恒等于包含块原点，
          // 与当前写的是 left 还是 right、有没有过渡都无关，所以每次测量都能自校准。
          let cbOffsetX = 0;
          let cbOffsetBottom = 0;
          if (selfElRef !== null && selfRectRef !== null
            && selfElRef.isConnected !== false
            && typeof window.getComputedStyle === "function") {
            try {
              const cs = window.getComputedStyle(selfElRef);
              const csLeft = parseFloat(cs.left);
              const csBottom = parseFloat(cs.bottom);
              if (Number.isFinite(csLeft)) cbOffsetX = Math.round(selfRectRef.left - csLeft);
              if (Number.isFinite(csBottom)) cbOffsetBottom = Math.round((vh - selfRectRef.bottom) - csBottom);
            } catch {
              cbOffsetX = 0;
              cbOffsetBottom = 0;
            }
          }
          // ⚠️ 包含块原点是「视口内的一点」，必须落在 [0, 视口尺寸] 里。
          // 跑出这个范围只能是这一拍量到了不可靠的东西：侧栏展开/收起时 composer 子树会被整块重建，
          // 刚挂上的那个元素还没布局 → rect 全 0 → `rect.left − computed.left` 变成负的一大截（−870 这种）。
          // ⚠️ 而且这一拍**不能只回退偏移、照旧写位置**：屏幕落点 = left − (本拍偏移 − 真偏移)，
          // 偏移是旧值、left（卡片右缘）已经是新布局时，两者不同步，落点就凭空平移了那 66px ——
          // 正是 2026-11-06 用户说的「过冲 收起和展开都是」（截图：浮窗压在输入框右下角）。
          // 所以整拍丢弃，等下一拍（补拍 16ms 内一定还有一拍）重算。
          if (!(cbOffsetX >= 0 && cbOffsetX <= vw) || !(cbOffsetBottom >= 0 && cbOffsetBottom <= vh)) {
            return;
          }
          // 横向：卡片**左缘**落在「输入卡片右缘 + 16px」。
          // ⚠️ 2026-11-02 第十六轮：「切换对话之后有非常短距离的位移」—— 上一版锚的是 right
          // （`vw - (卡片右缘 + 16 + floatW)`），公式里含**浮窗自己的宽度**：切会话时卡片内容
          // 从「金额（可能带团队圆片）」变成迷雾胶囊（9ch），宽度一变、右缘钉着不动 →
          // **左缘整体平移 ΔW**；要等下一拍 measure（RO 回调 / 补拍）把 right 重算回来才复位，
          // 屏幕上就是那一下极短的横向位移。锚左缘之后：左缘只由输入卡片几何决定，
          // 宽度变化一律往**右**长，左缘永远不动。
          // 只在会顶出视口右侧时才收（clamp），正常版面永远走不到那一支。
          const sideTarget = cardRect !== null
            ? Math.round(cardRect.right + FLOAT_SIDE_GAP)
            : Math.round(box.right - 4 - floatW); // 老版本没有 data-composer-card：仍贴在列右缘内侧 4px
          const left = Math.max(8, Math.min(sideTarget, Math.max(8, Math.round(vw - floatW - 8))));
          // 2026-11-02 第十一轮第十一版：「还是跟聊天框底部齐平吧 留点空隙」。
          // 竖直方向锚 **聊天框自己的底边**：DSH 输入卡片的根节点带 data-composer-card（.card），
          // dock 行是它的**兄弟**、在它下方，所以拿卡片底边比拿 dock 的 top 更贴用户说的"底部"。
          // 再往上让 FLOAT_EDGE_GAP 的空隙，看起来齐平但不会贴死。
          // 历史两版都不许回去：锚整列顶边 → 卡片跑到右上角；底边距 = 右边距 → 掉到窗口最底。
          let anchorBottom = null;
          if (cardRect !== null && cardRect.bottom > 8 && cardRect.bottom <= vh) anchorBottom = cardRect.bottom;
          // 老版本 DSH 没有 data-composer-card：退回 dock 行顶边，同样留空隙
          if (anchorBottom === null) anchorBottom = dockRect.top;
          const bottom = Math.max(8, Math.round(vh - anchorBottom + FLOAT_EDGE_GAP));
          // ── 位置变化用不用滑动过渡（2026-11-03 用户：「当收起侧边栏时 会话消耗的浮窗会更新位置
          //    但是是闪过去的 能不能添加滑动动画」）────────────────────────────────
          // 判据只有一条：**这一步到底是「视口宽没变、位置变了」还是「视口宽也变了」**。
          //  · 视口宽没变 → 是 DSH 自己的布局在动（收起/展开侧边栏 → 输入卡片变宽），
          //    给 150ms 的 `left/bottom` 过渡，卡片滑过去而不是闪过去；
          //  · 视口宽变了 → 用户在拖窗口边缘，这次必须**不挂过渡**，否则卡片滞后于窗口，
          //    拖动时像被橡皮筋拽着（4 拍补拍都还在，位置本身不会错）。
          // 位移 ≤ FLOAT_JITTER_PX 的那种抖动早已被下面 setFloatBox 吞掉，走不到这里。
          // 写进 style 的是**补偿过包含块偏移**的值（见 cbOffsetX 的注释）：
          // 视口目标 (left, bottom) − 包含块偏移 = fixed 实际需要的 left/bottom。
          const styleLeft = Math.round(left - cbOffsetX);
          const styleBottom = Math.round(bottom - cbOffsetBottom);
          // ⚠️ 包含块自己正在动（展开/收起侧边栏：容器一边变宽一边平移）时**不许挂 left 过渡**。
          // 2026-11-06 用户：「展开侧边栏的时候 小浮窗会往左边跑一下」。两个动画源打架：
          // 容器原点每帧在移动（fixed 后代跟着它走），同时 `left` 又在 150ms 里追一个移动中的目标 ——
          // 屏幕上就是先偏出去再被拉回来。包含块一动就瞬时对齐（容器本身是平滑的，看着照样连续）。
          const cbMoved = floatCbOffset === null
            || floatCbOffset.x !== cbOffsetX
            || floatCbOffset.bottom !== cbOffsetBottom;
          floatCbOffset = { x: cbOffsetX, bottom: cbOffsetBottom };
          // ⚠️ 位置**直接写 DOM**，不经过 React（2026-11-06：「有点掉帧的感觉」）。
          // 侧栏展开/收起是 width 过渡，这个值每帧都在变；走 state 就等于每帧重渲染整个浮窗子树
          // （标签 + 团队圆片 + 迷雾 + 滚格子），而位置只是两个长度，直接写 style 就够了。
          // React 那边因此**不再管 left/bottom**（见渲染处），也就不会在下次渲染时把新值覆盖回去；
          // 元素首次挂载由 pre-paint 的这一次 measure 写入，不会露 CSS 兜底。
          if (selfElRef !== null && selfElRef.style !== null && typeof selfElRef.style === "object") {
            try {
              selfElRef.style.left = styleLeft + "px";
              selfElRef.style.bottom = styleBottom + "px";
              selfElRef.style.right = "auto";
            } catch {
              /* 写不进去就靠下面的 setFloatBox 兜底 */
            }
          }
          // 排障采样：这一拍到底量到了什么（见 reportFloatGeom 的注释）。
          // ⚠️ **必须放在写 style 之后**（2026-11-09）：self 这一项读的是「卡片现在到底在哪」，
          // 放在写之前读到的是**上一拍**渲染的位置 —— 位置刚变过就会差好几像素，
          // 诊断里白白报一个「✗ 偏移」（实测差 6px）。写完之后读，getBoundingClientRect
          // 会强制刷新布局，拿到的才是这次写进去的落点。
          // 代价只是几次 getBoundingClientRect，POST 有节流，出问题时可从 ?diag=1 直接读。
          try {
            // ⚠️ 采样本身要花钱（两次 querySelectorAll + 最多八个 getBoundingClientRect）。
            // 侧栏动画期间 measure 每帧跑，必须**先判节流再采样**，否则排障通道自己就是掉帧源。
            if (Date.now() - floatGeomSentAt < 3000) throw 0;
            const collect = (sel) => {
              if (typeof document.querySelectorAll !== "function") return null;
              const list = document.querySelectorAll(sel);
              const rects = [];
              for (let i = 0; i < list.length && i < 4; i += 1) {
                const el = list[i];
                if (el !== null && el !== undefined && typeof el.getBoundingClientRect === "function") {
                  rects.push(rectBrief(el.getBoundingClientRect()));
                }
              }
              return { count: list.length, rects };
            };
            let selfRect = null;
            if (wrap !== null && typeof wrap.querySelector === "function") {
              const selfEl = wrap.querySelector(".balance-float");
              if (selfEl !== null && typeof selfEl.getBoundingClientRect === "function") {
                selfRect = rectBrief(selfEl.getBoundingClientRect());
              }
            }
            reportFloatGeom({
              vw: Math.round(vw),
              vh: Math.round(vh),
              dock: rectBrief(dockRect),
              box: rectBrief(box),
              card: rectBrief(cardRect),
              composerCards: collect("[data-composer-card]"),
              composerDocks: collect("[data-composer-dock]"),
              self: selfRect,
              cbOffsetX,
              cbOffsetBottom,
              left,
              bottom,
              styleLeft: Math.round(left - cbOffsetX),
              styleBottom: Math.round(bottom - cbOffsetBottom),
            });
          } catch {
            /* ignore */
          }
          const vwNow = Math.round(vw);
          const vwChanged = floatMeasureVw !== null && vwNow !== floatMeasureVw;
          floatMeasureVw = vwNow;
          const movedPx = floatBoxMemo === null
            ? 0
            : Math.max(Math.abs(floatBoxMemo.left - styleLeft), Math.abs(floatBoxMemo.bottom - styleBottom));
          // 大跳变 + 视口没变 → 内部布局在动（收起/展开侧边栏），挂滑动过渡并保持一段；
          // 视口变了 → 用户在拖窗口边缘，立刻摘掉过渡，卡片必须紧跟窗口（否则像被橡皮筋拽着）。
          const isFirst = firstMeasure;
          firstMeasure = false;
          if (isFirst || vwChanged || cbMoved) measureCtl.slideOff();
          else if (movedPx >= FLOAT_SLIDE_MIN_PX) measureCtl.slideOn();
          // 布局还在动（侧边栏展开/收起带动输入卡片变宽）→ 顺手把观察者补挂到当前 DOM 上，
          // 并再跟几拍。少了这两句，元素一被重建就退回「等兜底轮询」的老路 = 位置刷新慢半拍。
          measureCtl.sync();
          // ⚠️ 包含块自己在动时（侧栏展开/收起的 width 过渡）**不排补拍**：
          // 那段里 ResizeObserver 每帧都会回调 measure，本来就不缺触发源；
          // 每帧再排 8 个定时器（0/16/40/…/400ms）纯属自己给自己加戏，是掉帧的一半来源。
          // 首拍同样不排补拍：刚重挂载时位置已经用 memo 落对了，排八拍纯属白烧
          if (!isFirst && movedPx > FLOAT_JITTER_PX && !cbMoved) measureCtl.settle();
          // 写 state 的同时记进模块级 memo：下一帧/下一次重挂载的首帧都用这个值，
          // 不再等测量（否则切会话会闪一帧 CSS 兜底的 16/16）。
          setFloatBox((prev) => {
            // ⚠️ **1px 级的抖动量直接吞掉**（2026-11-02 第二十一轮）。
            // 用户原话：「从别的对话切到正在运行的对话，在加载完之后会导致小浮窗轻微上移几格像素」。
            // 逐像素量两张截图（1282×821）确认过：加载中卡片占 y742–783、出数后占 y741–782 ——
            // **整卡平移 1px、高度没变**，所以不是内容把卡片撑高，而是锚点（输入卡片底边）
            // 在「刚载入 / 跑起来」两态之间差了 1px，浮窗跟着走。
            // 1px 的修正在屏幕上看不出，但位移本身看得见，所以阈值内保持原位（真实的 resize 一定 >1px，
            // 不会被它挡住；切会话时 memo 里那份也照样生效）。
            if (
              prev !== null &&
              Math.abs(prev.left - styleLeft) <= FLOAT_JITTER_PX &&
              Math.abs(prev.bottom - styleBottom) <= FLOAT_JITTER_PX
            ) {
              floatBoxMemo = prev;
              return prev;
            }
            if (prev !== null && prev.left === styleLeft && prev.bottom === styleBottom) {
              floatBoxMemo = prev;
              return prev;
            }
            floatBoxMemo = { left: styleLeft, bottom: styleBottom };
            return floatBoxMemo;
          });
        };
        measure();
        // ── 触发源（2026-11-02 第十三轮：「点击窗口最大化和恢复时 小浮窗位置会异常跳动一下」）──
        // 根因：resize 事件到的这一拍，DSH 自己的输入卡片**还没重排**（它的宽度来自响应式的 CSS 变量
        // + 居中 max-width，要等它下一次 render 才落定），于是量到的是中间态；原来下一拍得等 1 秒的
        // 定时器，屏幕上就是「先跳到中间位置、过一会儿再弹回来」。截图实测：中间态 right=313、
        // 正确值 237，差的 76px 恰好是输入卡片当时的宽度差。
        // 现在三路触发：① resize 立刻量（兜住 vw 变化）；② 之后 0/60/180/400ms 各补一拍收尾；
        // ③ ResizeObserver 盯住输入卡片 / dock 行 / 卡片自身 —— 它的回调在 layout 之后、paint 之前，
        //    布局一落定就**当帧**量对，中间态不会留在屏幕上。
        const settleTimers = [];
        const clearSettle = () => {
          while (settleTimers.length > 0) clearTimeout(settleTimers.pop());
        };
        const scheduleSettle = () => {
          clearSettle();
          // 拍子要比 DSH 侧边栏自身的展开/收起过渡更密：原来只有 0/60/180/400 四拍，
          // 中间那段 60ms 一跳，位置看起来就是「一顿一顿地追」（2026-11-03「位置刷新有延迟」）。
          for (const delay of [0, 16, 40, 80, 130, 200, 300, 400]) {
            settleTimers.push(setTimeout(() => {
              if (!disposed) measure();
            }, delay));
          }
        };
        measureCtl.settle = scheduleSettle;
        let resizeObserver = null;
        const observed = new Set();
        const syncObservers = () => {
          if (typeof ResizeObserver !== "function") return;
          if (resizeObserver === null) {
            try {
              resizeObserver = new ResizeObserver(() => {
                if (!disposed) measure();
              });
            } catch {
              resizeObserver = null;
              return;
            }
          }
          const targets = [];
          const floatWrap = document.querySelector(".balance-usage-wrap--float");
          const dockRow = resolveComposerDockRow(floatWrap);
          // 2026-11-06：观察目标同样要挑「自己这张卡」。原来 querySelector 取第一个，
          // 命中隐藏的 hero composer 就等于把 RO 挂在一个永不变化的零尺寸元素上（位置慢半拍）。
          const composerCard = resolveComposerCardEl(dockRow, window.innerWidth || 0);
          if (composerCard !== null) targets.push(composerCard);
          // ⚠️ 光盯 composer 卡片不够：收起/展开侧边栏时 DSH 会把 composer 子树整块重建，
          // 旧元素上的观察随元素一起失效 —— 那一刻没有任何东西通知我们「布局变了」，
          // 只剩兜底轮询，位置就慢半拍（2026-11-03「点击收起和展开的时候 位置刷新有延迟」）。
          // 把 composer 的祖先链也一起盯住：侧栏一折叠，聊天列宽度变 → 祖先的 RO 立刻回调。
          // 祖先一般不会被重建，所以这条链是稳定的触发源。
          let ancestor = composerCard;
          for (let depth = 0; depth < 4 && ancestor !== null; depth += 1) {
            ancestor = ancestor.parentElement;
            if (ancestor === null || ancestor === document.body || ancestor === document.documentElement) break;
            targets.push(ancestor);
          }
          if (dockRow !== null) targets.push(dockRow);
          if (floatWrap !== null && typeof floatWrap.querySelector === "function") {
            const selfEl = floatWrap.querySelector(".balance-float");
            if (selfEl !== null) targets.push(selfEl);
          }
          for (const el of targets) {
            if (observed.has(el)) continue;
            try {
              resizeObserver.observe(el);
              observed.add(el);
            } catch { /* 观察不了就只靠上面两路 */ }
          }
        };
        syncObservers();
        measureCtl.sync = syncObservers;
        // 把这次的 measure 挂出去：诊断里的「修复」按钮靠它把位置重算一遍。
        floatRemeasureHook = measure;
        const onResize = () => {
          measure();
          scheduleSettle();
        };
        // 兜底轮询 400ms：万一 RO 那条链也断了（元素被整棵换掉、又没有祖先尺寸变化），
        // 到这一拍就能把观察重新挂回去。1 秒太慢 —— 那正是用户看到的「点了没反应、过一会儿才动」。
        const timer = setInterval(() => {
          if (typeof document.visibilityState === "string" && document.visibilityState !== "visible") return;
          syncObservers();
          measure();
        }, 400);
        window.addEventListener("resize", onResize);
        return () => {
          disposed = true;
          clearInterval(timer);
          // 只拆自己挂的那个，别把后来者的钩子清掉
          if (floatRemeasureHook === measure) floatRemeasureHook = null;
          clearSettle();
          if (slideHold !== null) {
            clearTimeout(slideHold);
            slideHold = null;
          }
          window.removeEventListener("resize", onResize);
          if (resizeObserver !== null) {
            try {
              resizeObserver.disconnect();
            } catch { /* 忽略 */ }
            resizeObserver = null;
          }
        };
      }, []);

      // 会话 token 总量（未缓存输入 + 缓存读/写 + 输出）；为 0 时代表还没有消耗。
      const usageKey = usage
        ? (usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0) + (usage.outputTokens ?? 0)
        : 0;

      // 切会话的第一帧：projection 里的 usage 可能还是上一个会话的，这一帧算出来的金额
      // 会属于**旧对话**（用户 2026-10-30 反馈「点对话之前会显示余额，而且这个余额不是正确余额」）。
      // 判据：sessionId 变了、usageKey 没跟着变 → usage 还没换过来 → 这一帧不显示数字。
      // 只影响 1 帧（下一帧 effect 就更新 stamp），不会造成可见停顿。
      const usageStampRef = react.useRef({ sessionId, usageKey });
      const staleUsage =
        usageStampRef.current.sessionId !== sessionId && usageStampRef.current.usageKey === usageKey;
      react.useEffect(() => {
        usageStampRef.current = { sessionId, usageKey };
        // ⚠️ 必须带依赖（2026-10-31 第二十二轮审计）：原来没有依赖数组，
        // 每个 chunk / 输入框每次按键引起的重渲染都会跑一遍并新建对象。
      }, [sessionId, usageKey]);

      // 解析本会话使用的模型，并按模型刷新定价（/balance-api?model=...）
      //
      // ⚠️ 2026-10-31 性能修复：原来这里只要 `resolveSessionModel` 返回非空就
      // `fetchBalanceData()`，而依赖是 [sessionId, usageKey] —— `usageKey` 是 token 总数，
      // **流式输出时每来一个 chunk 就变一次**。`resolveSessionModel` 命中缓存时依旧返回
      // 模型名（不是 ""），于是早退条件永远不成立 → **每个 token 打一次 /balance-api**，
      // 而那条接口每次都要真去查官方余额（实测 419ms）。一个十秒回复能把官方接口打几十次，
      // 服务端排队后整体变慢 —— 用户 2026-10-31 就是问这个：「以前没这么慢的啊」。
      // 现在用 ref 记住"已经为哪个会话的哪个模型刷过定价"，只有模型真的换了才重发。
      // ⚠️ 2026-11-02：这里**不许**再调 `fetchBalanceData()`（切会话 = 一次官方余额往返，285ms）。
      // 定价按模型缓存，切会话命中缓存时零请求；余额由 60 秒轮询 / 对话完成那条独立负责。
      const pricingModelRef = react.useRef("");
      react.useEffect(() => {
        let disposed = false;
        resolveSessionModel(sessionId).then((resolved) => {
          if (disposed || resolved === "") return;
          const stamp = String(resolved);
          if (pricingModelRef.current === stamp) return;
          pricingModelRef.current = stamp;
          if (!isDeepSeekModelName(resolved)) return;
          void ensurePricingForModel(resolved);
        });
        return () => {
          disposed = true;
        };
      }, [sessionId, usageKey]);
      // 模型选择器可以在不产生新 token 的情况下切换（例如从 DeepSeek 切到 step-5）。
      // 上面的 effect 只依赖 token 变化，收不到这种切换；这里每 5 秒轻量复核一次当前
      // 会话模型，确保非 DeepSeek 模型及时隐藏估算。fetchServerModel 自身也有 5 秒闸门。
      react.useEffect(() => {
        if (typeof sessionId !== "string" || sessionId === "") return undefined;
        let disposed = false;
        const tick = () => {
          if (disposed) return;
          if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
          void resolveSessionModel(sessionId);
        };
        const timer = setInterval(tick, 5000);
        return () => {
          disposed = true;
          clearInterval(timer);
        };
      }, [sessionId]);

      // 会话 token 总量变化（新消息/新消耗）时，拉取服务端分时段 usage，跨时段精确计费
      // 同时"对话完成"即刷新一次余额（token 变化 = 一条新回复落库）
      //
      // ⚠️ 这条请求服务端要**解压会话持久化文件**（本机实测：35 MB 会话 = 19331 帧、
      // 解压 134 MB、单次 723 ms，同步 CPU）。和余额请求同时发出去时两者互相拖，
      // 首屏就要等它 —— 这就是「插件加载慢 + 掉帧」的直接来源。
      //
      // 原来这里等 600ms 才发，理由是「错开首屏那一下」。但那 600ms 是**纯客户端空等**：
      // 发一条 fetch 本身不耗 CPU，真正贵的是服务端解压，而那是服务端自己的线程、
      // 迟早要做。等 600ms 只是把同一件事推后，用户却实打实多等半秒。
      //
      // ⚠️ 2026-10-31 性能修复（第二处）：这个 effect 的依赖同样含 `usageKey`，
      // 而 `usageKey` 在流式输出时每来一个 chunk 就变一次。原来固定 80ms 延迟 →
      // chunk 间隔一旦超过 80ms 就会连续发 ?session=，而这条请求会让服务端
      // **整份解压会话 zstd（42 MB 实测 ~900ms 同步 CPU）**，几个窗口叠起来足以把界面拖死。
      // 现在按「问过没有」分流：
      //   · 首挂载（该会话从没问过）→ 80ms 立刻发，用户第一次看这个会话要快；
      //   · 已问过（流式进行中的反复变化）→ 600ms **debounce**：每次变化都 clearTimeout
      //     重排，流式期间一个包都不发，等输出停下来才问一次。
      //     不能简单把延迟调到 600ms —— 那会把首屏也一起推迟半秒（正是上一轮犯过的错）。
      // ── 进场：每「换进一个对话」算一次新进场 ────────────────────────────────
      // 用户 2026-10-31 第十八轮：「怎么点击过的对话只有展开动画 没有加载动画了」。
      // 之前把「出过数」「开过窗」都记成整页生命周期内的永久事实，于是点回任何看过的对话
      // 都直接显示旧数字、一个动画都没有。真正要挡的只有一件事：
      // **同一个对话内部的重挂/重渲染不许把动画从头再放一遍**（折叠展开侧栏就属于这种）。
      // 所以拿模块级台账记「当前这个对话是第几次进场」，判据是「会话 id 换了没有」：
      //   · 点进另一个对话（含点回看过的）→ 改台账 + 清掉该会话的就绪/开窗记忆 → 重新进场；
      //   · 从插件页 / 其它视图点回**同一个**对话（会话 id 没变）→ 也算进场，
      //     靠「离开过对话」的标记（markCostReentry）把台账清成 fresh，见下面 costMountRef；
      //   · 同一对话里重挂（侧栏折叠展开、DSH 重渲染 composer）→ 台账不变 → 什么都不重放。
      // ⚠️ 这个 effect 必须声明在下面那个 ?session= 请求 effect **之前**：
      // 进场要把「同一 usageKey 不再问」的去重记录清掉，让请求真发出去 —— 否则请求被去重跳过、
      // 数据永远是缓存里那一份，"加载动画"就永远等不到它该等的东西。
      // 「这个对话已经出过数」只记**一个槽**（最后出过数的那个会话 id），不按会话各存一条。
      // 这不是省内存，是语义：进场 = 「换进一个对话」，只要槽里不是当前会话，就得重新演一遍
      // 迷雾 → 数据到位 → 开窗 → 定格。
      // ⚠️ 2026-11-01 用户第三次反馈同一个症状：「从侧边栏点进对话的时候 不会触发加载动画
      // 并且余额是从 90 跳到 115」。根因就是这里曾经是一本**按会话永久记忆**的 Set：任何看过
      // 一次的对话，之后每次点回去都被判成「已就绪」→ 迷雾整个跳过 → 先露出旧值（或本地投影：
      // 不分 era、不含子代理，¥90 那一档就是这么来的），等服务端结果回来再直接跳到 ¥115。
      // 单槽的语义正好是「这一次进场」，和下面开窗那本 cost-reveal-played 完全同构 ——
      // 两本账各用一个槽，就不会再出现「迷雾按会话记、开窗按槽记」那种互相打架的状态。
      // 键名是单数（cost-ready-session），旧的多会话键名已废弃。
      // ⚠️ 再从别的视图点回**同一个**对话也算一次新进场：那时会话 id 没变，
      // 下面那条 `costEpisodePrev !== sessionId` 判不出来 → 迷雾/开窗全被跳过。
      // 所以先看有没有「离开过对话」的标记（见 markCostReentry），有就当场把台账按
      // 「换会话」处理一遍，让这一次挂载从第一帧起就是 fresh。
      // ⚠️ 必须只做一次（ref 守卫）。若每次渲染都清一遍，`costEpisodeFresh` 会永远为真，
      // sessionReady 恒假 —— 迷雾再也收不起来，一直转圈。
      const costMountRef = react.useRef(false);
      // 「视图没卸载、只是被切走」时靠它把重新进场推一次（见下面的兜底 effect）。
      // 它在请求 effect 的依赖里（见 `}, [sessionId, usageKey, costReentrySeq]`）：
      // bump 一次 = 重跑一次 ?session=。⚠️ 光 bump 不请请求是不行的 —— 那只让
      // `costEpisodeFrom` 和 `splitFor` 一直指向同一个对象，迷雾死等 4 秒兜底。
      const [costReentrySeq, setCostReentrySeq] = react.useState(0);
      // 「这一帧本该渲染消耗行吗」—— 由渲染体每帧写入，供两条离场探测读。
      // ⚠️ 判离场只能用它做前提（2026-11-01 审计 P1）：`!usage`（新会话还没装载）、
      // 零 token、设置里关掉消耗行 这三种情况**本来就不渲染** `.balance-usage-line`，
      // 把它们当成"离开对话"会让流式期间行短暂缺席也触发一次假进场 → 动画无端重播。
      const lineRenderableRef = react.useRef(false);
      if (costMountRef.current === false) {
        costMountRef.current = true;
        if (takeCostReentry()) {
          animWrite("cost-episode", "");
          animWrite("cost-ready-session", "");
          animWrite("cost-reveal-played", "");
        }
      }
      const costEpisodePrev = animRead("cost-episode");
      const costEpisodeFresh = sessionId != null && sessionId !== "" && costEpisodePrev !== sessionId;
      const splitNow = sessionId ? splitMap[sessionId] || null : null;
      // 「这次进场开始时手上那份 split」。等它被新数据换掉，就说明这一次的加载结束了。
      // 用它而不是计时器：缓存命中时也能在响应回来那一刻准时收雾，不靠猜时间。
      const [costEpisodeFrom, setCostEpisodeFrom] = react.useState(splitNow);
      usePrePaintEffect(() => {
        if (!costEpisodeFresh) return;
        animWrite("cost-episode", sessionId);
        // 这一次进场要重新演：迷雾 + 开窗都得重现（单槽清空 = 抹掉「已出数」的记忆）。
        animWrite("cost-ready-session", "");
        animWrite("cost-reveal-played", "");
        // 清掉去重记录 → 下面那个 effect 会真的发一次 ?session=（服务端有指纹缓存，没变就是纯读）。
        const askedMap = globalThis.__balanceUsageAsked;
        if (askedMap instanceof Map) askedMap.delete(sessionId);
        setCostEpisodeFrom(splitNow);
      }, [costEpisodeFresh, sessionId, splitNow]);
      // 卸载后探测「是不是真的离开了对话」——离开才打标记，让下一次挂载重新进场。
      // ⚠️ 这个定时器故意不在 cleanup 里取消：卸载之后正是它该跑的时候。
      // ⚠️ 前提是「刚才真的在显示数字」（lineRenderableRef）。本来就没渲染行的时候
      // 查不到行是必然的、不是离开的证据 —— 新会话 usage 还是 null 时改个设置就会卸载，
      // 那时打上标记，之后任意一次重挂都会无端重播（2026-11-01 审计 P1-2）。
      react.useEffect(() => () => {
        setTimeout(() => {
          if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
          if (!lineRenderableRef.current) return;
          if (document.querySelector(".balance-usage-line") === null) markCostReentry();
        }, COST_REENTRY_PROBE_MS);
      }, []);
      // 兜底：视图**没有卸载**、只是被切走藏起来（display:none / 被换出视口）时，
      // 上面那条卸载探测不会跑，点回来照样一声不响。这里按「自己的消耗行还占不占位置」
      // 判断离场：连续两次量不到盒子才算离开，再量到盒子就把这次进场重做一遍。
      // ⚠️ 阈值不能只取一次 —— 布局切换的那一帧本来就量不到盒子，取一次会误判成离场。
      react.useEffect(() => {
        if (typeof document === "undefined" || typeof document.querySelector !== "function") return undefined;
        let hiddenTicks = 0;
        const timer = setInterval(() => {
          // ⚠️ 前提：这一帧本该渲染消耗行。`!usage`（新会话还没装载）/ 零 token /
          // 设置里关掉消耗行 这三种情况行本来就不存在，量不到盒子**不是**离开的证据；
          // 把它们算成离场，等于让「流式期间行短暂缺席」触发一次假进场（动画无端重播）。
          if (!lineRenderableRef.current) {
            hiddenTicks = 0;
            return;
          }
          const line = document.querySelector(".balance-usage-line");
          const visible = line !== null && line.getClientRects().length > 0;
          if (!visible) {
            hiddenTicks += 1;
            return;
          }
          if (hiddenTicks < 2) {
            hiddenTicks = 0;
            return;
          }
          hiddenTicks = 0;
          animWrite("cost-episode", "");
          animWrite("cost-ready-session", "");
          animWrite("cost-reveal-played", "");
          const askedMap = globalThis.__balanceUsageAsked;
          if (askedMap instanceof Map && sessionId != null) askedMap.delete(sessionId);
          // 触发一次渲染，让上面那段「进场」判定重新跑（台账已清成 fresh）
          setCostReentrySeq((n) => n + 1);
        }, 900);
        return () => clearInterval(timer);
      }, [sessionId]);
      react.useEffect(() => {
        if (!deepseekBillable) return undefined;
        if (usageKey === 0) return;
        // 空 sessionId 直接不参与（2026-11-01 审计 P2）：fetchSessionUsage 会返回 null，
        // 但表里会留下一个 "" 键 + 去重记录，白占淘汰槽位，还会把第 33 个真实会话挤出去。
        if (sessionId == null || sessionId === "") return;
        // ⚠️ 「这个会话的用量在第几版 token 数上问过」——记在**模块级**，不随组件卸载丢失。
        // 折叠/展开侧栏会让 BalanceFooter 卸载重挂 → 组件内 ref/state 全部归零 →
        // 这个 effect 会重新跑一遍并立刻发 ?session=，而那条请求会顺带刷新今日缓存；
        // 值一变，今日和余额的数字就当场滚一次 —— 用户看到的就是
        // 「点击侧边栏按钮导致刷新异常，今日消耗和余额数字滚动」（2026-10-31 反馈）。
        // 现在按 `usageKey` 去重：token 数没变就绝不再问，重挂也不问。
        //
        // ⚠️ **只允许在请求真正发出之后才记录**（2026-10-31：「会话消耗一直在加载」）。
        // 曾经在 effect 顶部就 `set`，而下面 `fire` 里的 timer 在 `disposed` 时会直接 return——
        // 记录写了、请求没发，此后同一 usageKey 被永久跳过，本会话消耗永远拿不到数据、
        // 一直停在加载态。所以把 set 挪进 timer 内部、紧随 `disposed` 判断之后。
        const usageAskedMap = globalThis.__balanceUsageAsked instanceof Map
          ? globalThis.__balanceUsageAsked
          : (globalThis.__balanceUsageAsked = new Map());
        // ⚠️ **去重判据必须同时确认「结果真的还在」**（2026-10-31：「还是会一直处在加载动画
        // 不知道怎么复现的」）。
        // 原来只判 `usageAskedMap.get(sessionId) === usageKey` 就 return，而两者生命周期不同：
        //   · usageAskedMap → globalThis，跨挂载存活
        //   · splitMap      → useState，只在当前挂载内有效
        // 折叠/展开侧栏、切布局、改设置都会让 BalanceFooter 卸载重挂 → splitMap 清空、
        // usageAskedMap 还留着记录 → 这里直接 return，请求永远不发 → splitAsked 恒为 false
        // → costPending 恒为 true → 本会话消耗永久停在加载动画。
        // 重挂本身是常态，所以这个 bug 看起来「不知道怎么复现」，其实只要重挂就中。
        // 补上 haveResult 之后：结果丢了就重问一次，代价只是那一次解压。
        // ⚠️ 2026-11-02 再收一格：**「有键」不算「有数」**。服务端偶尔回 `usage: null`
        // （会话还在被 DSH 装载 / 读盘节流 / 本趟读失败），旧判据会把这条空结果当成"问过了"，
        // 而小对话的 `usageKey` 之后不再变化 → 永远不再问 → 迷雾一直盖到 4 秒兜底。
        // 现在只有「真的能算出金额的条目」才算问过，空结果一律允许重问。
        const haveUsableSplit = splitEntryUsable(splitMapRef.current[sessionId]);
        if (usageAskedMap.get(sessionId) === usageKey && haveUsableSplit) return;
        // 这一拍是不是「空结果重试」（2026-11-02 第三轮）：重试不该再吃 600ms 的流式 debounce，
        // 否则 [400,900,1800] 再加上 600 就变成 1 秒起步、三次跑完近 5 秒 —— 又成了「加载很久」。
        const pendingRetry = (splitNullRetryCount.get(splitRetryKeyOf(sessionId, usageKey)) ?? 0) > 0;
        let disposed = false;
        // `asked` 也走模块级：重挂后仍记得「问过」，走 600ms debounce 而不是首挂载快路径。
        const askedSessions = globalThis.__balanceAsked instanceof Set
          ? globalThis.__balanceAsked
          : (globalThis.__balanceAsked = new Set());
        const asked = askedSessions.has(sessionId) || Object.prototype.hasOwnProperty.call(splitMapRef.current, sessionId);
        askedSessions.add(sessionId);
        let timer = null;
        let poll = null;
        // ⚠️ **切走就终止上一个对话的加载**（2026-11-02 用户第二轮，明确要求的语义）：
        // 「切换对话的时候 上一个消耗没加载出来就停止上一个对话的消耗加载 就是只加载当前对话的消耗
        //  其他所有点击过的并且没有加载出来的就直接停止终止加载」。
        // 所以进入这个 effect 的第一件事，就是把**别的会话**那条在飞的 ?session= 掐掉。
        // ⚠️ 但绝不能像 2026-10-31 第十一轮那样在 cleanup 里无脑 abort：「快速点了几个对话就一直加载」
        // 的根因是 abort 之后结果永远拿不到、`usageAskedMap` 里的去重记录还留着，点回去直接被跳过。
        // 现在两条一起做：abort + **撤销该会话的去重记录**（见 SESSION_USAGE_ABORTED 分支），
        // 点回去会重新发请求，不会卡在加载态。
        abortOtherSessionUsage(sessionId);
        const fire = () => {
          if (disposed) return;
          // 已问过 → 600ms debounce（流式期间每次 usageKey 变化都会重跑本 effect 并清掉这个
          // timer，所以一个包都不会发，等输出停下来才问一次）。
          // 首挂载 → SESSION_USAGE_DELAY_MS，只留够画首帧。
          // 2026-11-02 第九轮：首挂载这一拍还要**等插件加载动画走完**（afterFloatEnter）——
          // 用户在同一个闸门后面等齐三件事：「插件加载完后 后面的动画一起运行 包括计算消耗」。
          // 2026-11-02 第十五轮追加：「完全出来之后再开始加载对话消耗」——
          // 所以「本会话消耗」这一拍比指针/今日多等一段浮窗入场（FLOAT_ENTER_MS）：
          // 闸门与入场都过去之后 afterFloatEnter 原样返回 240/600，切对话节奏一点不变。
          timer = setTimeout(() => {
            if (disposed) return;
            // 起飞前再掐一次：等这 240ms/600ms 的间隙里用户可能又切走了。
            abortOtherSessionUsage(sessionId);
            // 到这里才记录：请求确实要发了。写在 effect 顶部会让「被取消的那次」也留下
            // 记录，于是同一 usageKey 永远不再重试 —— 会话消耗卡在加载态。
            usageAskedMap.set(sessionId, usageKey);
            const controller = typeof AbortController === "function" ? new AbortController() : null;
            sessionUsageInFlight = controller ? { sessionId, controller } : null;
            fetchSessionUsage(sessionId, controller ? controller.signal : undefined).then((u) => {
              // 自己这条已经跑完：把槽清掉（只清自己，别清掉后来者的）。
              if (sessionUsageInFlight && sessionUsageInFlight.controller === controller) {
                sessionUsageInFlight = null;
              }
              // ⚠️ **被我们主动取消 ≠ 失败**（2026-11-02 用户要求「切走就终止」）。
              // abort 之后绝不能写占位、也不能留着去重记录，否则点回去会命中去重、永久停在加载态
              // （这正是 2026-10-31 那次「快速点几个对话就一直加载」的根因）。
              // 删掉记录就够了：回到该对话时 `haveUsableSplit` 为假，effect 会重新问。
              if (u === SESSION_USAGE_ABORTED) {
                if (usageAskedMap.get(sessionId) === usageKey) usageAskedMap.delete(sessionId);
                return;
              }
              // ⚠️ `disposed` 只表示「这一轮 effect 失效」（切会话 / 依赖变化），
              // **不表示组件卸载，更不表示这个结果没用**。
              // 2026-10-31：「点击 A 对话还在加载，我这时候立即点击 B 对话 就能卡出这个 bug」——
              // A 的请求已发出，切到 B 后 A 的 effect 被清理，响应回来若直接 return，
              // splitMap 里就没有 A 的数据；而 A 的去重记录还在，再点回 A 会命中去重、
              // 永不重发 → 一直加载。
              // 所以：结果照写进 splitMap（它按 sessionId 索引，对全部会话有效），
              // 只跳过「扣费/今日刷新」这类只该由当前会话触发的事。
              // ⚠️ **必须等今日值定型（settled）之后才允许由 ?session= 触发刷新**
              // （2026-10-31：「打开 dsh 之后没有运行的对话 但是它自己跳动了 就很奇怪」）。
              // 原因：?session= 的响应里带着服务端用 updateTodayCostWithSession 增量算出的
              // today，而 ?today=1 那边还有一条「快照 → 精算」的补拉。两路同时写同一个数，
              // 用户什么都没做，数字就自己变了两次。
              // 2026-11-02 补充：现在**先直接采纳**它（`raiseTodayFromSession`，只抬不降），
              // 因为磁盘口径看不见当前会话还没落盘的那一截 —— 只当"补拉开关"用的时候，
              // 冷启动会一直停在 ¥0.0000，最长要等一个 TTL(20s) 才动。
              const sessionToday = u && u.today && typeof u.today.cost === "number" ? u.today : null;
              if (sessionToday !== null) raiseTodayFromSession(sessionToday);
              // ⚠️ 拿不到增量时**也要允许触发一次全量**（2026-11-09 那个「今日一整天 0」的第二个缺口）：
              // 服务端在「当天快照不存在」时 `updateTodayCostWithSession` 直接返回 null，
              // 而 lite 路径明确不回退全量（为了流式时 600ms 一次不打爆磁盘）——
              // 于是响应里根本没有 today，这里原来两个 if 全不成立，一次都不会去问 ?today=1。
              //
              // ⚠️ 2026-11-18 再补一层（用户：「我在别的对话已经运行并消耗过了 为什么还是0」）：
              // 原来这里还要求 `sessionToday !== null || suspect === true`，可 lite 分支
              // **只在本会话有活跃聚合时才带 today**，切到别的会话时 `sessionToday` 恒为 null，
              // 而真 0 又不算 suspicious（2026-11-11 的定案）—— 两个条件同时为假，
              // 补拉链彻底断掉，今日就永远停在切过去那一刻的旧值。
              // 现在无条件走 `pullTodayIfStale()`：TTL + 15 秒闸门在它内部，节奏不变。
              if (!disposed && todayCache.settled) pullTodayIfStale();
              // ⚠️ **空结果要重试**（2026-11-02 第三轮，「从大对话切到小对话还是加载很久」的真因）：
              // 服务端这一趟可能因为「会话还在被 DSH 装载 / 读盘被 4s 节流 / 本趟读失败」返回 null。
              // 旧行为把这条 null 当成品：写进表 + 去重记录留着 → 小对话的 usageKey 不再变化 →
              // 此后**没有任何人再问一次** → 没有精确值 → 迷雾一直盖到 4 秒兜底。
              // 现在按 [400, 900, 1800]ms 重试三次（撤去重记录 + 踢一拍 effect），三次都空才认账。
              // 只在还停在当前会话时排重试（`disposed` 表示用户已经切走，别再为它烧 CPU）。
              const gotUsable = u && u.usage != null;
              const retryKey = splitRetryKeyOf(sessionId, usageKey);
              // 服务端说「DSH 正在装载这个会话，我先不读盘」→ 慢拍补拉（见 SPLIT_LOADING_RETRY_DELAYS）。
              // ⚠️ 让路这几次**不占 null 重试的预算**：两本账各 3 次，谁也别吃谁的额度。
              const serverLoading = !!(u && u.loading === true);
              if (gotUsable) {
                splitNullRetryCount.delete(retryKey);
                splitLoadingRetryCount.delete(retryKey);
              } else if (!disposed && u !== SESSION_USAGE_ABORTED) {
                const delays = serverLoading ? SPLIT_LOADING_RETRY_DELAYS : SPLIT_NULL_RETRY_DELAYS;
                const counter = serverLoading ? splitLoadingRetryCount : splitNullRetryCount;
                const tries = counter.get(retryKey) ?? 0;
                if (tries < delays.length) {
                  counter.set(retryKey, tries + 1);
                  if (counter.size > 64) {
                    const oldest = counter.keys().next().value;
                    if (oldest !== void 0) counter.delete(oldest);
                  }
                  // 撤掉去重记录，否则下一拍会被上面那条守卫直接跳过
                  if (usageAskedMap.get(sessionId) === usageKey) usageAskedMap.delete(sessionId);
                  setTimeout(() => {
                    if (disposed) return;
                    setSplitRetryGen((x) => x + 1);
                  }, delays[tries]);
                }
              }
              // 拿不到也记一条（usage:null），表示"这个会话已经问过了"，按本地估算走。
              // ⚠️ 但**「问过了」不再等于「永不再问」**（2026-11-02）：见下面 SPLIT_NULL_RETRY_DELAYS。
              // ⚠️ 这里**不判断 disposed**：`splitMap` 按 sessionId 索引、对全部会话有效，
              // 切走后收到的结果照样要落表，否则点回去还得再等一轮解压。
              // ⚠️ **拿到 null 时不许立刻把表里那份可用结果冲掉**（2026-11-01：「余额从 90 跳到 115」）。
              // 界面本来有上一次算好的分桶（era 分价 + 子代理都在里面）。一律覆盖成 null →
              // `splitUsable` 变假 → 整行退回**本地投影**（不分 era、不含子代理，跨调价点的大会话
              // 被压低近 20%），下一次响应再换回真值 —— 用户看到的就是「没有加载动画，数字从 90 跳到 115」。
              // 但也不能无限期保留（见 SPLIT_KEEP_MS）：服务端这次说拿不到，可能意味着会话已被
              // 压缩/清空、或者持久化文件读失败，永久留旧值就是安静地显示错数。
              const nowMs = Date.now();
              // ⚠️ `model` 必须一起存（2026-11-28 用户：「这个模型显示有bug 没有运行的时候读取不到吗」）：
              // 服务端 ?session= 每次都返回检测出来的模型（实测 `"deepseek-flash"`），
              // 原来这里只留 usage / subagentUsage / team，把 model 扔了 ——
              // 详情面板只好去读全局 `currentModel`（`useCurrentModel()` 的模块级广播值），
              // 那个值只在 `resolveSessionModel()` 成功时才写，会话空闲 / RPC 拿不到时一直是空，
              // 面板就显示「未知（按 flash 价估算）」。存进 splitMap 后，面板用的是**这个会话自己**的结果。
              const nextEntry = u && u.usage != null
                ? {
                  usage: u.usage,
                  subagentUsage: u.subagentUsage ?? null,
                  team: u.team ?? null,
                  model: typeof u.model === "string" ? u.model : "",
                  at: nowMs,
                }
                : null;
              setSplitMap((prev) => {
                const old = prev[sessionId];
                const oldUsable = old != null && old.usage != null
                  && ((Array.isArray(old.usage.byModel) && old.usage.byModel.length > 0)
                    || (old.usage.totalTokens ?? 0) > 0);
                // null 结果 + 表里有可用值 + **还没过保鲜期** → 值不动，但换一个新的条目对象。
                // ⚠️ 绝不能直接 `return prev`（2026-11-01 审计 P0）：进来的等待判据是
                // `costEpisodeFrom === splitFor`（见 costEpisodeAwaiting），靠"响应到达 →
                // splitFor 换身份"来判断这一次进场问完了。原样返回 prev 的话身份永远不变 →
                // 点回一个看过的大对话、恰好这一趟服务端回 `usage: null` → 迷雾死等 4 秒兜底，
                // 散开时数字和进场前一模一样。
                // 现在：条目对象换新（身份变 → 立刻收雾、接着开窗），`usage` 仍是原来那个引用
                // （金额、峰谷拆分、滚动基准全不变），`at` 也沿用旧值（保鲜期不因"又空跑一趟"而续命）。
                // ⚠️ 也不能写成 `return { ...prev }` —— 那样 `prev[sessionId]` 还是同一个引用，等于没修。
                if (nextEntry === null && oldUsable && nowMs - (old.at ?? 0) < SPLIT_KEEP_MS) {
                  return { ...prev, [sessionId]: { ...old } };
                }
                const nextEntryPlaceholder = { usage: null, subagentUsage: null, team: null, model: "", at: nowMs };
                let entry = nextEntry ?? nextEntryPlaceholder;
                // ⚠️ **模型名空时继承上一次的值**（2026-11-28）：服务端有几个分支不带 `model`
                // （切走后提前返回、拿不到事件、只有余额没有会话数据），而在 9710 行直接覆盖成
                // 空串就等于把已经检测到的模型抹掉 —— 面板当场退回「未知（按 flash 价估算）」。
                // 模型名在一个会话里基本不会变，旧值永远比空值可靠。
                if (entry.model === "" && old != null && typeof old.model === "string" && old.model !== "") {
                  entry = { ...entry, model: old.model };
                }
                const next = { ...prev, [sessionId]: entry };
                // 对象保持插入顺序，最旧的在最前；超出上限就淘汰它（避免长会话列表无限增长）
                const keys = Object.keys(next);
                for (let i = 0; i < keys.length - SPLIT_CACHE_MAX; i += 1) {
                  // ⚠️ **必须同步删掉去重记录**（2026-10-31：「点了几个会话之后就开始一直加载了，
                  // 别的对话也是的」）。原来只删 splitMap 条目、usageAskedMap 还留着，
                  // 那个会话再进来时命中去重 → 请求被跳过 → splitMap 里又没有它的数据 →
                  // costPending 永远为 true，本会话消耗一直转圈。
                  // 上限当时是 6，所以「点几个会话」就必然触发。
                  delete next[keys[i]];
                  if (typeof usageAskedMap?.delete === "function") usageAskedMap.delete(keys[i]);
                  // ⚠️ `__balanceAsked` 也必须一起淘汰（2026-11-01 审计 P0）：它只增不删，
                  // 而 `splitMap` 只有 SPLIT_CACHE_MAX(32) 个槽。超过 32 个会话之后，
                  // 点回任何老会话都会命中 `asked` → 走 600ms debounce 而不是首挂载的 80ms，
                  // 每次切回都白等 520ms。淘汰口径跟着 splitMap 一起走，两边永远同一个集合。
                  askedSessions.delete(keys[i]);
                  if (typeof globalThis.__balanceAsked?.delete === "function") {
                    globalThis.__balanceAsked.delete(keys[i]);
                  }
                }
                return next;
              });
            }).catch(() => {
              // 请求本身失败（网络 / 后端异常）时把去重记录撤掉，否则同一 usageKey
              // 再也不会重试，本会话消耗会一直停在加载态。
              usageAskedMap.delete(sessionId);
              // 在飞槽也要清（只清自己那条，别把后来者的清掉）
              if (sessionUsageInFlight && sessionUsageInFlight.controller === controller) {
                sessionUsageInFlight = null;
              }
              // ⚠️ **还要给 splitMap 写一条占位结果**（2026-10-31）。
              // 只删去重记录不够：对话已经结束、`usageKey` 不再变化时这个 effect 不会重跑，
              // 于是没有任何人再去发请求 → `splitAsked` 恒 false → 永久加载。
              // 写 `{usage:null}` 让 `splitAsked` 立刻成立，UI 退出加载态、改走本地估算显示
              // 一个数字；下次 usageKey 变化时去重记录已删，会正常重试拿到真实值。
              setSplitMap((prev) => (Object.prototype.hasOwnProperty.call(prev, sessionId)
                ? prev
                : { ...prev, [sessionId]: { usage: null, subagentUsage: null, team: null } }));
            });
            fetchBalanceData().catch(() => {});
          }, afterFloatEnter(pendingRetry ? SESSION_USAGE_DELAY_MS : asked ? 600 : SESSION_USAGE_DELAY_MS));
        };
        if (asked) {
          fire();
        } else {
          // 首挂载：**等余额先回来再发**。
          // 余额是纯网络（实测 419ms）；?session= 可能要服务端整份解压会话 zstd
          // （42 MB 实测 ~900ms 同步 CPU）。两者同时出发会互相拖，首屏反而更慢 ——
          // 曾经用固定 600ms 硬等是为了这个，但那 600ms 不管余额快慢都照等。
          // 现在跟着余额的真实就绪时刻走：余额一到就发，和今日那套同一个判据。
          const startedAt = Date.now();
          const waitBalance = () => {
            if (disposed) return;
            const ready = balanceCache.status !== "loading" || balanceCache.balance !== null;
            if (ready || Date.now() - startedAt >= 1500) { fire(); return; }
            poll = setTimeout(waitBalance, 100);
          };
          waitBalance();
        }
        return () => {
          disposed = true;
          if (timer !== null) clearTimeout(timer);
          if (poll !== null) clearTimeout(poll);
        };
        // ⚠️ `costReentrySeq` 必须在依赖里（2026-11-01 审计）：它是「视图没卸载、只是被切走
        // 又切回来」这条路唯一的抓手。不进依赖就只有台账被清、没有任何请求起飞 →
        // `splitFor` 身份不变 → `costEpisodeAwaiting` 的 `costEpisodeFrom === splitFor` 恒真 →
        // 迷雾死等 4 秒兜底才散，白白露一段"卡住"的动画。
        // 误触发已知会放大成真请求，所以两条离场探测都加了 `lineRenderableRef` 前提（见声明处）。
      }, [sessionId, usageKey, costReentrySeq, splitRetryGen, deepseekBillable]);

      // ── 金额与逐位滚动 ────────────────────────────────────────────────────
      // ⚠️ 这段是**计算 + hooks**，必须写在下面两处早退之前：hook 不能跟在条件 return 后面，
      // 否则「usage 为 null 的帧」与「有 usage 的帧」hook 数量不同，React 会直接抛错。
      // 所以 splitFor / split / splitUsable / cost 在这里算，早退之后不再重复定义。
      const splitFor = sessionId ? splitMap[sessionId] || null : null;
      const split = splitFor ? splitFor.usage : null;
      const subagentUsage = splitFor ? splitFor.subagentUsage : null;
      // 智能体团队（Agent Teams）的 roster + 按人头费用。
      // 服务端从本会话的 team/member 事件解出来，没团队就是 null —— 整块不渲染。
      const team = splitFor ? splitFor.team ?? null : null;
      const teamMembers = team && Array.isArray(team.members) ? team.members : [];
      const teamCount = teamMembers.length;
      const teamCost = team && Number.isFinite(team.cost) ? team.cost : 0;
      // 服务端分桶可能"非 null 但为空"（拿不到该会话事件），此时必须回退本地投影估算，否则金额会显示 ¥0.0000
      const splitUsable =
        split != null && ((Array.isArray(split.byModel) && split.byModel.length > 0) || (split.totalTokens ?? 0) > 0);
      // 「这个会话问过服务端没有」——没问过就还在算。
      // ⚠️ 2026-11-02 **口径反转**（用户：「之前没加动画的时候 数字显示的很快啊 最多因为计算纠正之后
      // 数值跳动了一下 也很快啊」）：本地投影**立刻显示**，服务端的逐时段分桶到了再滚一下纠正（快档 .24s）。
      // 早先的「与其先闪一个会变的数字，不如先留空，拿到结果后一次到位」已经被推翻 ——
      // 那条让每次进场都要等服务端往返（?session= 254~310ms），观感就是"数字出得慢"。
      // 需要知道的代价：高峰时段点进旧会话，本地投影会把整段历史按当前时段价乘一次（实测 ¥107 → 纠正成 ¥69），
      // 用户明确接受这个"跳一下"，别再用等待去掩盖它。
      const splitAsked =
        sessionId != null && sessionId !== "" && Object.prototype.hasOwnProperty.call(splitMap, sessionId);
      const costPending = !splitAsked && usageKey > 0;
      // ⚠️ 这一行必须声明在下面那个 shouldMarkReady 的 **deps 数组**之前（2026-10-31 第十九轮：
      // 「我的消耗呢」—— 整行消失）。上一版把它写在 effect 之后，React 求值 deps 数组时
      // 这个 const 还没初始化 → `Cannot access 'costEpisodeAwaiting' before initialization`
      // → 组件抛错 → DSH 把这个 slot 整块吞掉，界面上连「本会话消耗」几个字都没有。
      // 判据是 split 对象的**身份**：进场时记下手上那份缓存，新响应会写进一个新对象，
      // 一旦换了身份就说明这一次真的问完了 → 收雾、接着播开窗。
      // ⚠️ 判据里**必须含 costEpisodeFresh**（2026-10-31 第十九轮：「顺序错了…先展开然后再加载」）。
      // 切会话那一帧 `costEpisodeFrom` 还停在上一个对话的对象上，只比身份会算出「不在等待」→
      // 先渲染出数字并把开窗授权领掉，下一帧才变成迷雾 —— 顺序整个反过来。
      // 进场那一帧一律算等待；等 `costEpisodeFrom` 落成本次进场起点之后，再由身份判断接管。
      // ⚠️ 必须带一条**超时兜底**（2026-10-31 第二十一轮审计）：
      // 判断"数据回来了"靠 split 对象换身份，可请求失败时 catch 分支只在「表里没有该会话」时
      // 才写占位；点回一个**看过的**对话、而那次请求失败 → 对象永远不换 → 迷雾永远不收，
      // 界面上就是一直转圈、数字再也不出现。4 秒后放弃等待，退回缓存里那个数字。
      const [costEpisodeExpired, setCostEpisodeExpired] = react.useState(false);
      usePrePaintEffect(() => {
        if (!costEpisodeFresh) return;
        setCostEpisodeExpired(false);
      }, [costEpisodeFresh]);
      // ⚠️ `costEpisodeFresh` 必须在 expired 之外单独判（2026-10-31 第二十二轮审计）。
      // 上一趟进场超时过（expired=true）之后，再切进任何对话：首个 commit 里 expired 还是 true，
      // 若它参与进来，这一帧就不是「等待」→ 先渲染数字、当场把开窗授权领掉，layout effect
      // 才把 expired 翻回 false，之后才进迷雾 —— 数据回来时授权已用完，数字凭空跳出。
      // 进场那一帧永远算等待；超时只用来结束「同一次进场里」的等待。
      const costEpisodeAwaiting = sessionId != null && sessionId !== ""
        && (costEpisodeFresh || (!costEpisodeExpired && costEpisodeFrom === splitFor));

      // 「服务端明确说拿不到这个会话的分桶」（`usage: null`）——
      // 这一帧显示的是**本地投影**：不分 era、不含子代理、倍率按当前时段统一乘，
      // 跨过调价点的大会话会被压低近 20%（用户看到的 ¥90 那一档就是它）。
      // 所以它既不算「已出数」，也不能在迷雾退场后被当成最终值。
      const splitUnresolved = splitAsked && splitFor != null && split == null;
      const costProvisional = splitUnresolved && !costEpisodeExpired;
      // 「这一次进场还在等数据」（含服务端给了 null、现在显示的是本地投影）。
      // 只为下面那个 4 秒兜底计时器服务：请求挂死时不能让迷雾永远转圈。
      const costWaiting = costEpisodeAwaiting || costProvisional;

      // 「这个对话已经出过数字了」—— 出过就不再显示加载动效（但记忆只属于**这一次进场**）。
      // 用户 2026-10-31：「如果对话在工作时，实时的对话消耗会导致会话加载动效重新播放，这样看起来很割裂」。
      // 每轮对话结束 usageKey 都会变、就会重新请求，任何一个让 splitAsked 短暂为 false 的帧
      // （响应被丢弃、请求重排、缓存未就绪）都会让迷雾态重新插入 DOM，CSS 动画从 0 秒重播一遍。
      // 加载动效的语义是「还没算出来」，不是「正在刷新」—— 所以要记，但只记**当前这一次进场**。
      // ⚠️ 记忆必须是**模块级**的（2026-10-31 第十五轮）：折叠/展开侧栏会让 BalanceFooter 卸载重挂，
      // 组件内 ref/state 全归零 → 迷雾重新插入 DOM、开窗从 0 重播。用今日那本 animLedger。
      // ⚠️ 但记忆只能是**单槽**，绝不能按会话各存一条（2026-11-01 再次反馈）：按会话存等于
      // 「整页生命周期只给每个对话一次」，点回看过的对话就什么都不播、数字直接跳 —— 见进场那一段。
      // 单槽语义 = 换对话（含点回看过的）→ 槽里不是它 → 重新进场；同一对话内重挂/流式刷新 →
      // 槽里就是它 → 不再闪。
      // ⚠️ `!costEpisodeFresh` 不能省（2026-10-31 第二十轮：「先是展开 然后什么都不显示 然后加载」）。
      // 进场那一帧槽里可能还是刚离开的那个对话；只要这一帧算就绪，迷雾就被整个跳过 ——
      // 先渲染出数字、把开窗授权领掉（第一帧看到的是展开），紧接着进场逻辑才清槽、
      // 下一帧才切成迷雾，数据回来时授权已用完 → 数字凭空跳出。
      const sessionReady = sessionId != null && sessionId !== ""
        && !costEpisodeFresh && animRead("cost-ready-session") === sessionId;
      const shouldMarkReady = !costPending && splitAsked && usageKey > 0 && sessionId != null && sessionId !== "";
      // ⚠️ 「已经出过数」的记忆**不许在渲染期写**（2026-10-31 全量审查）。
      // 渲染期改台账在 StrictMode 双调用 / 并发渲染下会写进一次被丢弃的渲染里，
      // 于是这个对话被记成「已就绪」但界面从没出过数 → 加载动效永不再播，一直是空白。
      // 放到 layout effect（paint 之前同步）里写，时序与原意一致。
      usePrePaintEffect(() => {
        // 进场等待期内不许记账（2026-10-31 第十八轮）：进场那一段刚把槽清掉，
        // 这里要是马上写回去，sessionReady 立刻变 true、迷雾被掐掉，又变成"点回看过的对话没动画"。
        // 三个条件都要：costEpisodeFresh 是「进场那一帧」（此刻 episodeFrom 还没设好，
        // costEpisodeAwaiting 可能是 false，光靠它挡不住）；costEpisodeAwaiting 是「还在等数据」；
        // splitUnresolved 是「拿到的是 null、显示的是本地投影」（记账等于把假数字变成已出数）。
        if (!shouldMarkReady || costEpisodeAwaiting || costEpisodeFresh || splitUnresolved) return;
        animWrite("cost-ready-session", sessionId);
      }, [shouldMarkReady, sessionId, costEpisodeAwaiting, costEpisodeFresh, splitUnresolved]);
      // ⚠️ **2026-11-02 二次定案：恢复原来的迷雾判据**。
      // 上一版（同一天早上）把判据改成「这一帧算不算得出金额」，结果是把所有「有数」的情形
      // 都不当加载 —— 用户看到的直接后果是「加载时的迷雾动画没了」，而那时数字也没快到
      // 让人满意的程度（?session= 还搭着余额的网络往返）。现在的处置：
      //   · 迷雾判据回到 `(staleUsage || costPending) && !sessionReady`（和 2026-10-31 那版一致）；
      //   · 真正让数字变快的地方放到**请求本身**（消耗行改走 `lite=1`，不查余额），
      //     不靠删动画换速度；
      //   · 因为请求快了，再加 `COST_FOG_FLOOR_MS` 保证雾至少看清一次，而不是一闪而过。
      // 数字「先本地投影、再纠正」那套滚动保留（用户接受那一下跳），只是不再是**进场**的主路径。
      // 子代理消耗（2026-10-31：「把字智能体的消费也算上 并且显示在这里」）。
      // 主会话和子代理分开算（各自有 byModel / peak / offpeak 桶），但**合计进同一个数字**：
      // 消耗行金额、明细浮层的「Token 用量」和「本会话金额」都是「含子代理」的口径，
      // 浮层里再用独立几行把子代理自己那一份拆出来，数字可对账。
      // ⚠️ 服务端曾经永远返回 null（枚举路径在 DSH 上必抛），所以这几行的历史行为是
      // 「从来没出现过」—— 如果它们又不出现，先查 lib/index.js 的 sumSubagentUsage。
      // ⚠️ 判据不能只看 `totalTokens`（2026-11-01 审计 P0）：子代理可能**只**用了网页工具
      // （0.005/次，不计 token），那时 totalTokens 为 0 而金额不为 0，整行子代理会被吞掉。
      const hasSubagent = subagentUsage != null
        && ((subagentUsage.totalTokens ?? 0) > 0 || (subagentUsage.webToolCost ?? 0) > 0);
      const subagentCost = hasSubagent ? computeSplitCost(subagentUsage, p, peakMultiplier) : 0;
      const subagentNewTokens = hasSubagent
        ? (subagentUsage.inputTokens ?? 0) + (subagentUsage.outputTokens ?? 0)
        : 0;
      // 「这一次进场最近一次拿到的**精确值**」——投影增量的锚点。
      // 只按会话记住（切会话就不认），存 token 总数、金额和平均单价（元/token）。
      const costExactRef = react.useRef({ sessionId: null, tokens: 0, cost: 0, rate: 0 });
      const subagentCount = hasSubagent ? (subagentUsage.sessions ?? 0) : 0;
      // 服务端分桶可用时算出来的**精确值**（含子代理）。不可用时为 null。
      const splitCostValue = splitUsable ? computeSplitCost(split, p, peakMultiplier) + subagentCost : null;
      // ⚠️ **兜底投影已删除**（2026-11-02 用户：「既然有了加载过程 并且有了动画 这个兜底投影是不是
      // 就可以取消了删除了」）。原来拿不到分桶时会把**整段 token** 按**当前时段**价重算
      // （高峰窗 9–12 / 14–18 的倍率是 2），一条全部跑在空闲窗的会话于是被正正好放大 2 倍
      // （实测 337.4M token、peak 桶为 0：真值 ¥19.4691 / 投影 ¥38.9382，就是那对 39.89 → 19.47）。
      // 现在只有两种数：
      //   · 服务端精确值（byModel 已标价）；
      //   · 这次进场曾经拿到过精确值 → 按**平均单价补增量**（新 token 与旧 token 同源，单位成本几乎一致）。
      // 两者都没有 ⇒ `cost === null`，继续迷雾；4 秒兜底之后显示 `¥—`（说明算不出来，而不是编一个数）。
      const lastExact = costExactRef.current;
      const canDeltaProject =
        lastExact.sessionId === sessionId && lastExact.tokens > 0 && usageKey >= lastExact.tokens;
      const heldCost = canDeltaProject
        ? lastExact.cost + (usageKey - lastExact.tokens) * lastExact.rate
        : null;
      const cost = splitCostValue != null
        ? splitCostValue
        : heldCost != null
          ? heldCost
          : usageKey === 0
            ? subagentCost // 一条 token 都没有的新对话：¥0.0000，不要傻等
            : null;
      const costResolved = cost != null;
      // ── 显形门控 + 入场动画（2026-11-02 用户）───────────────────────────────
      // 「插件加载之前 会话消耗小窗不要加载 加载完之后再显示 出现方式 从对话框里出来
      //   然后再加载会话消耗」——三段先后顺序，缺一段都不是他要的：
      //   ① 闸门（loadAnimDoneAt）之前：浮窗 `visibility:hidden`，但它仍然**挂在 DOM 里**
      //      （`.balance-usage-line` 是离场探测/可见性轮询的锚点，抽掉会让那两处误判成"消耗行没开"）；
      //   ② 闸门开：给它挂 `.balance-float--enter`，从输入卡片边沿升出来；
      //   ③ 升完（FLOAT_ENTER_MS 之后）：`floatEntered` 才放行迷雾 —— 加载动画从这一刻才开始播。
      // ⚠️ 闸门用轮询而不是一次性 setTimeout：`loadAnimDoneAt()` 的起跑点会在「余额第一次出现」
      //    那一刻才定下来（noteBalanceAppeared），挂载时算出的终点可能偏早。
      const [floatShown, setFloatShown] = react.useState(() => floatShouldShowNow());
      // 窄窗口（窗口缩到最小附近）整块不显示，见 useNarrowWindow 的说明。
      const narrowWindow = useNarrowWindow();
      react.useEffect(() => {
        if (floatShown) return undefined;
        const id = setInterval(() => {
          if (!floatShouldShowNow()) return;
          clearInterval(id);
          setFloatShown(true);
        }, 80);
        return () => clearInterval(id);
      }, [floatShown]);
      // `floatEnter` = 正在演入场；`floatEntered` = 已经就位（迷雾/开窗的放行条件）。
      // 重挂载（切会话）时若整页已经演过，直接就位，不再重播。
      const [floatEnter, setFloatEnter] = react.useState(false);
      const [floatEntered, setFloatEntered] = react.useState(() => floatEnterPlan() === "instant");
      react.useEffect(() => {
        if (!floatShown) return undefined;
        if (floatEnterPlan() === "instant") {
          setFloatEntered(true);
          return undefined;
        }
        setFloatEnter(true);
        const id = setTimeout(() => {
          noteFloatEntered();
          setFloatEnter(false);
          setFloatEntered(true);
        }, FLOAT_ENTER_MS);
        return () => clearTimeout(id);
      }, [floatShown]);
      const [costFogFloor, setCostFogFloor] = react.useState(false);
      react.useEffect(() => {
        // `usageKey > 0` 才起算：一条 token 都没有的对话没什么可算的，别凭空演 300ms。
        if (sessionId == null || sessionId === "" || !(usageKey > 0)) {
          setCostFogFloor(false);
          return undefined;
        }
        // ⚠️ 浮窗还没升出来就别点亮最低可见时长的计时器 —— 否则那 300ms 会在
        // `visibility:hidden` 期间白白烧掉，用户升出来时看到的是数字而不是加载动画。
        if (!floatEntered) {
          setCostFogFloor(false);
          return undefined;
        }
        setCostFogFloor(true);
        const id = setTimeout(() => setCostFogFloor(false), COST_FOG_FLOOR_MS);
        return () => clearTimeout(id);
      }, [sessionId, usageKey > 0, floatEntered]);
      // ⚠️ `costStuck`：请求挂死时（4 秒都没回来）雾必须收，否则一直转圈、数字永不出现
      // —— 这正是 `costEpisodeExpired` 那条兜底存在的理由（2026-10-31 第二十一轮）。
      // 2026-11-02：删掉兜底投影之后，「拿不到分桶」也要能被这 4 秒收掉，否则雾永远不散、
      // 连 `¥—` 都不会出现。
      // ⚠️ 但**已经拿到答复（null）且重试机会用尽**时，这 4 秒不该再等 —— 那是「算不出来」，
      // 不是「还在算」。小对话的 usageKey 不会变，硬等 4 秒就是用户说的「加载时长异常」
      // （2026-11-02 第三轮：从大对话切到小对话时最明显）。所以 costStuck 多了第二个条件。
      const costRetryLeft = sessionId
        ? Math.max(0, SPLIT_NULL_RETRY_DELAYS.length - (splitNullRetryCount.get(splitRetryKeyOf(sessionId, usageKey)) ?? 0))
        : 0;
      const costAnsweredNull = splitAsked && !costResolved && costRetryLeft === 0;
      const costStuck = (costEpisodeExpired && (costPending || !costResolved)) || costAnsweredNull;
      // ⚠️ `floatEntered` 必须在这一行里：浮窗还没从对话框里升出来时**不许出雾**，
      // 否则升出来那一刻雾的 keyframes 早播到一半（甚至播完），用户看到的是「先有数字」，
      // 与他要的顺序（升出来 → 加载消耗 → 出数）相反。
      // ⚠️⚠️ `(!sessionReady || costFogFloor)` 里的后半段不能省（2026-11-02 第十七轮：
      // 「小浮窗加载出来之后 我的消耗计算动画呢 这个别删啊」）。请求现在被推迟到「升完」那一刻
      // 才发，`?lite=1&session=` 只要 40ms 就回来 → `sessionReady` 立刻成立 → 只靠 `!sessionReady`
      // 的话雾存在不到 40ms，看上去就是「动画没了」。`costFogFloor` 是「入场后至少看清一次」的
      // 300ms，让它**压过 sessionReady** 才真的兑现了它的语义（早先这条被 `!sessionReady` 遮住，
      // 只是靠请求慢才看得见雾）。它只按「换会话 / 入场完成」起算，流式刷新期间不会重播。
      const showCostLoading = (staleUsage || costPending || costFogFloor || !costResolved)
        && floatEntered && (!sessionReady || costFogFloor) && !costStuck;
      // 「这次加载已经超过 1 秒了」（2026-11-24 用户：「当对话估算加载超过1秒
      // 就在下方显示 提示对话历史过长需要时间 给用户」→ 又改成「可以单独显示一个小浮窗」）。
      // 两个方向都要有下限：
      //   亮 —— 连续加载满 COST_SLOW_HINT_MS 才亮（1 秒以下不打扰，正常会话都在这个区间）；
      //   收 —— 亮了之后至少留 COST_SLOW_HINT_MIN_MS 才允许收（2026-11-24 用户：
      //        「有的对话可能刚好1秒多一点 导致提示就闪了一下 所以添加提示显示保底1秒」）。
      //        只加亮的下限的话，1.05 秒的加载会让气泡只活 50ms，连 200ms 的淡出都走不完。
      // ⚠️ 依赖里必须有 costSlowHint：收的那一支要靠它判断「这次是真亮过还是没亮过」。
      //    亮了以后 effect 会再跑一遍，但第一支的 `if (costSlowHint) return` 会挡住重排，
      //    不会自己重启定时器，也不会死循环。
      // ⚠️ 记「亮起时刻」用 ref 不用 state：它不参与渲染，写它不该触发重渲染。
      // ⚠️ 显示的判据是 costSlowHint **自己**，绝不能再串一个 showCostLoading ——
      //    showCostLoading 在「加载结束」那一帧就变 false，串上它等于保底时长作废：
      //    1.05 秒的加载依旧只亮 50ms（2026-11-24 自查出来的 bug，用户本来就是在报这个「闪一下」）。
      //    costSlowHint 只在 showCostLoading 期间才被置 true，收起有保底，本身就是完整判据。
      const [costSlowHint, setCostSlowHint] = react.useState(false);
      const slowHintShowAt = react.useRef(0);
      const slowHintSession = react.useRef(sessionId);
      react.useEffect(() => {
        // 换会话 = 全新一轮：上一个会话的亮起状态不许带过来，
        // 否则切到一个慢会话时会「刚进来就显示历史过长」，其实它还没加载满 1 秒。
        let hintOn = costSlowHint;
        if (slowHintSession.current !== sessionId) {
          slowHintSession.current = sessionId;
          slowHintShowAt.current = 0;
          hintOn = false;
          if (costSlowHint) setCostSlowHint(false);
        }
        if (showCostLoading) {
          if (hintOn) return undefined;   // 已经亮着，别重排
          const id = setTimeout(() => {
            slowHintShowAt.current = Date.now();
            setCostSlowHint(true);
          }, COST_SLOW_HINT_MS);
          return () => clearTimeout(id);
        }
        // 加载结束了：没亮过就什么都不用做（大多数情况）
        if (!hintOn) return undefined;
        // 亮过就补足保底时长，剩余多少等多少
        const left = COST_SLOW_HINT_MIN_MS - (Date.now() - slowHintShowAt.current);
        if (left <= 0) {
          setCostSlowHint(false);
          return undefined;
        }
        const id = setTimeout(() => setCostSlowHint(false), left);
        return () => clearTimeout(id);
      }, [showCostLoading, costSlowHint, sessionId]);
      // 等待兜底：4 秒还没等到（请求一直不返回 / 服务端卡住），停止等、退回缓存值。
      // ⚠️ 依赖只留这三个（2026-10-31 第二十二轮审计）：早先 `showCostLoading` 也在依赖里，
      // 而它含 staleUsage / costPending，流式期间每变一次就 cleanup 重排 → 计时器被无限顺延，
      // 卡住的会话永远等不到 expired，兜底等于没写。
      // ⚠️ 判据用 `costWaiting`（进场等待 + 服务端给 null 的临时值）。两者都要能被这 4 秒收掉：
      // 服务端一直返回 null 时迷雾不能永久转圈，超时就退回本地投影那个数字。
      react.useEffect(() => {
        // ⚠️ `!splitAsked` 就不开始计时（2026-11-02 第十八轮）：?session= 现在被推迟到
        // 「浮窗升完」才发（闸门 640ms + 入场 300ms），而这条 4 秒原本从**挂载**起算 ——
        // 等于有效等待只剩 3 秒出头。大会话冷解压（同步 ~800ms）+ 重试一撞就超时，
        // 迷雾被 `costStuck` 收掉、露出 `¥ —` 占位符（用户：「你是先显示占位符的」）。
        // 改成「问出去之后才开始数这 4 秒」，语义也才对：兜的是**等答复**，不是等自己发请求。
        if (!costWaiting || costEpisodeExpired || !splitAsked) return undefined;
        const id = setTimeout(() => {
          setCostEpisodeExpired(true);
          // 一行诊断：用户再报「加载很久」时，这一行就能定位到卡在哪一段
          // （是请求压根没发 / 发了回 null / 有数据但算不出钱）。只在超时那一刻打一次。
          try {
            console.warn(t("[balance] 本会话消耗等待超时"), {
              sessionId,
              usageKey,
              asked: splitAsked,
              usable: splitUsable,
              nullRetries: splitNullRetryCount.get(splitRetryKeyOf(sessionId, usageKey)) ?? 0,
            });
          } catch {
            // 控制台不可用不影响渲染
          }
        }, 4000);
        return () => clearTimeout(id);
      }, [costWaiting, costEpisodeExpired, sessionId, splitAsked]);
      // 记住这一帧的精确值，供下一帧的增量投影用。
      // ⚠️ 写 ref 放在 effect 里（不在渲染期），StrictMode 下渲染两次也不会写出半成品。
      react.useEffect(() => {
        if (splitCostValue == null || usageKey <= 0) return;
        costExactRef.current = {
          sessionId,
          tokens: usageKey,
          cost: splitCostValue,
          rate: splitCostValue / usageKey,
        };
      }, [sessionId, usageKey, splitCostValue]);
      // 位数由 formatCostText 决定（至少两位小数、千位以下合计不超过 5 位数字），
      // 不再固定 toFixed(4) —— 那个会显示成 ≈ ¥120.2032，宽度不可控且挤到右侧。
      // `cost === null`（拿不到分桶、也没有可用的增量锚点）→ 占位 `—`：迷雾 4 秒后仍未算出时
      // 就显示它。**不许再编一个数字**（那正是 2 倍误差的来源）。
      const costText = costResolved ? formatCostText(cost) : "—";

      // 逐位滚动：数值一变就翻（和余额胶囊自动刷新共用 buildRollCells/renderRollCells）。
      // usePrePaintEffect 是必须的 —— 等 useEffect（paint 之后）才挂滚动结构的话，
      // 会先渲染一帧纯文本新值，用户看到的就是「数字比动画先出来」（2026-10-30 反馈）。
      // skipCostRoll：切会话/待算/无 usage 时把基准清空，这样下次出现是「首次显示」而不是「从某个值滚过来」。
      // 加载动效风格：决定等待时显示什么、数据到手怎么进场（两种语言不混用）
      const loadingIsText = settings.usageLoadingStyle === "text";
      // ⚠️ 2026-11-02 定案：`costPending` **参与** skipCostRoll。代价和收益一起记下来，别反复横跳：
      //   · 收益：待算期间不拿「增量投影」当滚动起点 —— 不会出现压在迷雾底下的半截滚动，
      //     也不会每来一帧投影就翻一次数；
      //   · 代价：服务端精确值到达、把投影顶掉的那一下按「首次显示」处理（走开窗揭幕，
      //     而不是从投影值滚过去）。这是这套闸门接受的取舍。
      // `!costResolved` 也要丢：占位 `—` 不是数字，拿它当滚动起点会拼出「空格子 + 小数点」那种
      // 半截结构（用户 2026-11-02 看到过一瞬间 `_._`）。占位单独静态渲染，见下面两处 body。
      const skipCostRoll = staleUsage || !usage || showCostLoading || costPending || !costResolved;
      const [costRoll, setCostRoll] = react.useState(null);
      const lastCostTextRef = react.useRef(null);
      usePrePaintEffect(() => {
        const prev = lastCostTextRef.current;
        lastCostTextRef.current = skipCostRoll ? null : costText;
        if (skipCostRoll || prev === null || prev === costText) return;
        setCostRoll({ from: prev, to: costText, at: Date.now() });
      }, [costText, skipCostRoll]);
      // 同上：滚完保持滚动态（forward 停在终点），不要切回静态结构。
      // 只在「整段失效」时清空 —— 切会话 / 待算 / 无 usage 时必须丢弃旧会话的滚动基准，
      // 否则会拿上一个会话的数字当起点。
      react.useEffect(() => {
        if (skipCostRoll) setCostRoll(null);
      }, [skipCostRoll]);
      // 滚完定格：摘掉 animation 声明，展开侧栏不再重播
      useRollSettle(costRoll, setCostRoll);

      // ── 开窗（数字出场）的「只许播一次」闸门，和今日消耗同一套逻辑 ─────────────
      // 用户 2026-10-31 第十五轮：「这个动画的逻辑也跟今日消耗的逻辑一样 不要在触发展开的
      // 动画时 动画重头播放」。今日那边靠 ① 模块级台账判「该不该播」② 播完把 animation
      // 声明整个摘掉（节点不动、但已经没有任何动画可以重播）。这里照抄这两条：
      //   · 台账键按会话隔离：换会话＝新会话，照常开一次窗；同一会话重挂/重渲染绝不再开。
      //   · 授权在 paint 之前落定（usePrePaintEffect），所以带闸门类的那一帧就是首帧，
      //     不会先露一帧「已经开好」的静止态再倒回 0 秒。
      //   · 340ms（280ms 动画 + 60ms 余量）后把类摘掉：类一摘，两条 animation
      //     声明就消失，此后节点怎么重挂都没有动画可重播，落点与动画终点逐像素一致
      //     （mist 的洞本来就是 86%、body 本来就不裁切）。
      // ⚠️ 授权必须**等数字真的要出现那一帧**才发（2026-10-31 第十七轮：「动画彻底消失了」）。
      // 上一版是在组件挂载时就授权记账 —— 但挂载时还在迷雾态（showCostLoading），数字要等
      // 服务端算完才出来，几百毫秒到几秒之后。等数字真出来时台账早被记成"播过"、
      // 闸门类也不再挂，于是那一趟开窗一次都没演过。判据必须带上 showCostLoading：
      // 只有「迷雾已经退场、数字这一帧要渲染」时才算一次出数。
      // ⚠️ 记忆用**单槽**「最后开过窗的会话」而不是按会话各存一条（第十八轮）：
      // 按会话存等于"整页生命周期只给每个对话一次"，第二次点进去什么都不播。
      // 单槽的语义正好是要的那条：换会话 → 槽里的不是它 → 播；同一会话重挂 → 槽里是它 → 不播。
      const costRevealKey = sessionId != null && sessionId !== "" ? "cost-reveal:" + sessionId : "";
      const [costRevealFor, setCostRevealFor] = react.useState("");
      const costRevealOn = costRevealKey !== "" && costRevealFor === costRevealKey;
      const costRevealPlayed = animRead("cost-reveal-played");
      // ⚠️ 开窗（擦出）只在「刚从迷雾里出来」的那一帧授权（2026-11-02：「动画不要为了动画而动画」）。
      // 没有迷雾的数字一律直接给 —— 现在绝大多数进场都没有迷雾（本地投影立刻能算出数），
      // 若还按会话授权一次开窗，等于每次切对话都白演 280ms 的 clip 擦出，数字看着就"慢半拍"。
      // 判据用一个 ref 记住上一帧是不是迷雾（layout effect 在 paint 前跑，读到的是上一次 commit 的值）。
      const costCameFromFog = react.useRef(false);
      usePrePaintEffect(() => {
        // ⚠️ `!usage` 必须挡掉（2026-10-31 第十八轮：「还是没有」）。挂载时 usage 往往还是
        // null（首屏还没拿到），而那时 staleUsage / costPending 可能都是 false ——
        // showCostLoading 算出来是 false，于是额度被当场领走，而这一帧组件在下面
        // `if (!usage) return null` 直接返回、什么都没渲染。等真数据到了一看：额度已用完，
        // 迷雾那一趟也就永远等不到开窗。判据要覆盖「这一帧到底会不会渲染出数字」：
        // usage 有值 + 不在迷雾 + 不是样式2。
        // loadingIsText（样式2「计算中」）根本不会渲染 reveal 这棵树，同理别烧额度。
        if (showCostLoading || loadingIsText || !usage || costRevealKey === "" || costRevealOn) return;
        if (!costCameFromFog.current) return;
        if (costRevealPlayed === costRevealKey) return;
        animWrite("cost-reveal-played", costRevealKey);
        setCostRevealFor(costRevealKey);
      }, [showCostLoading, loadingIsText, usage, costRevealKey, costRevealOn, costRevealPlayed]);
      usePrePaintEffect(() => {
        // ⚠️ 必须并上 `usage != null`：usage 还没到时组件在下面直接 return null、屏幕上什么都没有，
        // 那一帧不算"演过迷雾"。否则首个数字冒出来时会白演一次 280ms 擦出 —— 又变回"数字慢半拍"。
        costCameFromFog.current = showCostLoading && usage != null;
      }, [showCostLoading, usage]);
      react.useEffect(() => {
        // 依赖是「被授权的那个会话键」而不是任何数值：普通刷新碰不到这个计时器，
        // 只有真的换会话（键变了）才会清掉 —— 与今日那边同一条教训。
        if (costRevealFor === "") return undefined;
        const id = setTimeout(() => setCostRevealFor(""), 340);
        return () => clearTimeout(id);
      }, [costRevealFor]);

      // 智能体团队：队友在跑的时候，**Lead 自己的 token 不变** ——
      // usageKey 不动 ⇒ 上面那条 ?session= 效果不会重发 ⇒ 团队圆片和人均金额会一直停在
      // 第一次拿到的值上（用户看到的就是「队友干了半天，钱没涨」）。
      // 所以只要这个会话有 team，就每 15 秒自己补一次（绕过 usageAskedMap 去重），
      // 把结果按 sessionId 写回 splitMap —— 与普通响应同一条写入口径，
      // 因此不会重播开窗动画（那个由「已就绪」台账与 cost-reveal-played 按会话把关）。
      // 页面不可见时跳过：后台标签页没人看，白扫一趟 zstd 只是抢主线程。
      react.useEffect(() => {
        if (!deepseekBillable) return undefined;
        if (teamCount === 0) return undefined;
        if (sessionId == null || sessionId === "") return undefined;
        let disposed = false;
        let timer = 0;
        let inFlight = null;
        // 连续几次「拿回来的东西没变」——用来退避。团队挂一整天很常见，
        // 光是「有 team 就每 15 秒问一次」等于 480 次/两小时的白跑，
        // 而队友真正干活时数据每轮都变，会立刻回到 15 秒。
        let quiet = 0;
        let lastSig = "";
        const schedule = (ms) => {
          timer = setTimeout(tick, ms);
        };
        const tick = async () => {
          if (disposed) return;
          // 页面不可见就跳过这一轮（不请求、不计退避），等下一拍再看
          if (typeof document !== "undefined" && document.visibilityState === "hidden") {
            schedule(TEAM_REFRESH_MS);
            return;
          }
          let sig = "";
          // ⚠️ 必须有超时 + abort（2026-11-01 审计 P1）：这条是 setTimeout 递归链，
          // 下一拍只在 await 之后才排。请求挂住（休眠唤醒 / 网络黑洞 / 服务端卡在解压）
          // 整条链就永久断掉 —— 之后该会话的团队金额再也不更新，界面上看不出任何异常。
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          inFlight = ctrl;
          const cutoff = setTimeout(() => {
            try {
              if (ctrl !== null) ctrl.abort();
            } catch {
              /* 老运行时没有 abort 就靠 catch 兜着 */
            }
          }, TEAM_FETCH_TIMEOUT_MS);
          try {
            // lite=1：只算本会话 usage + 子代理 + 团队，**不查余额、不碰今日**。
            // 补拉只为更新团队那点数字，没必要连带 419ms 的余额请求。
            const url = "/balance-api?lite=1&bg=1&session=" + encodeURIComponent(sessionId);
            const res = await fetch(url, ctrl !== null ? { signal: ctrl.signal } : undefined);
            const u = await res.json();
            if (disposed) return;
            if (u && u.ok !== false && u.usage != null) {
              // 指纹：token 总数 + 团队每人（phase/金额/token）。完全一致就不写 splitMap，
              // 免得每 15 秒换一次对象身份、白白重渲染整行。
              const members = Array.isArray(u.team?.members) ? u.team.members : [];
              sig = [
                u.usage.totalTokens ?? 0,
                u.subagentUsage?.totalTokens ?? 0,
                members.map((m) => [m.id, m.phase, Math.round((Number(m.cost) || 0) * 1e4), m.tokens ?? 0]),
              ].join("|");
              if (sig !== lastSig) {
                lastSig = sig;
                quiet = 0;
                // ⚠️ 补拉**不能**用 null 冲掉表里能用的值（2026-11-01 审计 P1）：
                // 服务端那一趟可能是某个子会话读失败、被 catch 成 null 的。整条覆盖 →
                // 子代理行和团队圆片瞬时消失、金额掉一截、下一拍再跳回来。
                // 普通 ?session= 路径有 oldUsable + SPLIT_KEEP_MS 保护，补拉走同一条口径。
                setSplitMap((prev) => {
                  const old = prev[sessionId];
                  return {
                    ...prev,
                    [sessionId]: {
                      usage: u.usage,
                      subagentUsage: u.subagentUsage ?? old?.subagentUsage ?? null,
                      team: u.team ?? old?.team ?? null,
                      // ⚠️ **`model` 必须一起带上**（2026-11-28，用户「没有运行的时候读取不到吗」的真凶）。
                      // 这条补拉每 15 秒跑一次，原来把整个条目换成不含 `model` 的对象 ——
                      // 主路径（9693）刚存进去的模型名被它一覆盖就没了，面板 `splitFor.model`
                      // 变 undefined → 退回全局 `currentModel`（会话空闲时是空）→ 显示「未知」。
                      // 会话跑着的时候主路径一直在写、看不出问题；一停下来就只剩补拉在写，
                      // 于是「没有运行的时候读取不到」。空串按"没带"处理，别拿空串盖掉有效值。
                      model: modelOf(u, old),
                      at: Date.now(),
                    },
                  };
                });
              } else {
                quiet += 1;
              }
            } else {
              quiet += 1;
            }
          } catch {
            /* 补拉失败（含超时 abort）就等下一轮；界面保留上一份，不闪 */
            quiet += 1;
          } finally {
            clearTimeout(cutoff);
            inFlight = null;
          }
          if (disposed) return;
          // 退避：连续 quiet 次没变化 → 15s → 30s → 45s → 60s（封顶 4 倍）
          schedule(TEAM_REFRESH_MS * Math.min(TEAM_REFRESH_MAX_FACTOR, quiet + 1));
        };
        schedule(TEAM_REFRESH_MS);
        return () => {
          disposed = true;
          clearTimeout(timer);
          // 卸载时把飞出去的请求收掉，别让它挂到超时才结束
          try {
            if (inFlight !== null) inFlight.abort();
          } catch {
            /* 没有 abort 就算了 */
          }
        };
      }, [sessionId, teamCount > 0, deepseekBillable]);

      // 「这一帧本该渲染消耗行吗」—— 由渲染体每帧写入（见 lineRenderableRef 的声明处）。
      // 三处早退（`!usage` / 全零 / 关掉消耗行）都不渲染行，探测必须先问这个再下结论。
      lineRenderableRef.current = deepseekBillable && usage != null && settings.showUsagePill !== false
        && ((usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0)
          + (usage.cacheWriteTokens ?? 0) + (usage.outputTokens ?? 0)) > 0;
      if (!deepseekBillable) return null;
      if (!usage) return null;

      const uncachedInput = usage.uncachedInputTokens ?? 0;
      const cacheRead = usage.cacheReadTokens ?? 0;
      const cacheWrite = usage.cacheWriteTokens ?? 0;
      const output = usage.outputTokens ?? 0;
      // 新增内容 = 未缓存输入 + 输出（不含缓存重读）
      const newTokens = uncachedInput + output;
      // 计费总量 = 未缓存输入 + 缓存重读/写入 + 输出，与 DeepSeek 账单口径一致
      const billedTotal = uncachedInput + cacheRead + cacheWrite + output;
      // 面板顶部那颗大数字和「计费 tokens」都用**含子代理**的口径，
      // 否则标题 ¥/tok 和下面拆出来的子代理几行加起来对不上。
      const panelBilledTotal = billedTotal + (hasSubagent ? (subagentUsage.totalTokens ?? 0) : 0);
      if (newTokens === 0 && billedTotal === 0) return null;

      const peakTokens = splitUsable ? split.peak.inputTokens + split.peak.cacheReadTokens + split.peak.cacheWriteTokens + split.peak.outputTokens : 0;
      const offpeakTokens = splitUsable ? split.offpeak.inputTokens + split.offpeak.cacheReadTokens + split.offpeak.cacheWriteTokens + split.offpeak.outputTokens : 0;

      // 子代理那几项已经在上面（cost 之前）算过了 —— 它们必须参与合计，
      // 而合计又被 cost 依赖，所以只能在 cost 前面算，这里不再重复声明。

      // 缓存命中率口径与 DSH 相同：缓存读取 / (缓存读取 + 未缓存输入)
      const cacheHitBase = cacheRead + uncachedInput;
      const cacheHitPercent = cacheHitBase > 0 ? Math.round((cacheRead / cacheHitBase) * 100) : 0;

      // pill = 图标 + 文字标签 + 金额：DSH 那颗 pill 已经在显示「{tok} · 缓存命中 {%}」，
      // 所以这里不再重复那些数字，但**保留文字说明**（用户要求「最早之前的文字」）。
      // 图标与 DSH 那颗保持一致（都用 IconDatabaseOutlineRegular）——换别的图标会「不搭配」
      // （2026-09-28 反馈「图标换了 不搭配」，仪表版被否掉）。
      // 图标缺失（DSH 改 API）时不渲染，文字照常显示，不影响点击。
      // ⚠️ 2026-11-02 第十一轮：图标不画了。用户要的是「第一列字样、第二列数字」两列，
      // 图标会变成第三列、还把卡片撑宽（他这轮的诉求就是「调小一点 太大了」）。
      // 图标本身没删，侧栏/统计面板/圆钮还在用同一颗 IconDatabaseOutlineRegular。
      const children = [
        jsx.jsx("span", { key: "label", className: "balance-usage-label balance-float__label", children: t("本会话消耗估算") }),
        // 两行布局（2026-11-02 第十一轮第四版：用户「说错了 是两行 不是两列 上面显示文本 下面显示数字」）：
        // 数字那一行 = 团队圆片 + 金额，必须包成**一行** —— flex-direction:column 会把直接子节点
        // 各拆一行，不包的话圆片和金额竖成两行、卡片变三行。
        jsx.jsxs("span", {
          key: "value",
          className: "balance-float__value-row",
          // ⚠️ 升出来那 300ms（`FLOAT_ENTER_MS`）里数字/占位符**一律不画**（2026-11-02 第十八轮：
          // 「你看 你是先显示占位符的」）。这时还没到「加载消耗」那一步，而 `costResolved` 尚未成立，
          // 渲染出来就是那枚 `¥ —` —— 用户的观感是「先闪一个占位符，再变迷雾，再出数」。
          // ⚠️ 用 `opacity:0` 而**不是** `visibility:hidden`（第十九轮：「现在就是从空的 突然闪出迷雾
          // 加载动画 很突兀」）：opacity 能走 `.balance-float__value-row` 上那条 200ms transition，
          // 迷雾是「淡进来」而不是硬切；visibility 是布尔切换，必闪。
          // 尺寸不能动：行仍占原来的高与宽，否则卡片在升出来途中会跳一下。
          ...(floatEntered ? null : { style: { opacity: 0 } }),
          children: [
            // 智能体团队（Agent Teams）：有 teammate 时挂一个小圆片，说明这颗数字是
            // 「本会话 + 团队 N 人」的合计（每人明细在点开的浮层里按人头列出）。
            // 没有团队时整个节点不渲染，一行还是原来的样子。
            teamCount > 0
              ? jsx.jsxs("span", {
                key: "team",
                className: "balance-usage-team",
                // 原来这里是原生 title（「含 N 个团队成员（智能体团队）的消耗」），hover 弹灰框，
                // 跟浮窗主题完全不搭。圆片上本来就写着「团队 2」，解释不需要 hover 也有。
                children: [t("团队 "), String(teamCount)],
              })
              : null,
            jsx.jsx("span", {
              key: "cost",
              className: "balance-usage-cost" + (showCostLoading ? " balance-usage-cost--pending" : ""),
              // 两种加载动效二选一（usageLoadingStyle），**两套语言不混用**：
              //   "wipe"（默认）：等待时一团白色迷雾在原地呼吸 → 数据到手「炸开」显示数字
              //           （2026-10-31 用户：「加载的时候是一团白色迷雾 然后像爆炸一样显示出来」）。
              //   "text"：等待时显示带呼吸的「计算中…」胶囊 → 数据到手**直接渐入**，不放光不放雾
              //           （2026-10-30 用户：「用的如果是计算中就不要用光条动画了 计算完直接渐入就行了」）。
              // 两种都只在等待期间出现，都不亮错误值。
              // ⚠️ 样式1 的等待态和揭幕态现在是**同一棵树**（2026-10-31 第十八轮：
              // 「不重播的意思是开始展开的时候 没有被触及到的区域继续播放动画 而不是重头开始播放」）。
              // 原来等待态渲染 .balance-usage-mist、揭幕态另起一棵 .balance-usage-reveal__mist，
              // 数字一到手就是**换节点**，里面 5 团光球的 CSS 动画全部从 0 秒重跑 ——
              // 于是开窗那一刻，没被扫到的区域里那团光会"跳回去重新流"。
              // 现在容器只有一棵：__mist 常驻（等待态靠 --wait 把洞钉在 0%，也就是整块可见），
              // 出数时只多挂一个 __body，光球节点的身份不变、相位一路接着走。
              children: loadingIsText
                ? (showCostLoading
                  ? jsx.jsxs("span", {
                    className: "balance-usage-calc",
                    key: "calc-" + (sessionId || ""),
                    children: [
                      t("计算中"),
                      // 三个点拆开逐个闪：单个 "…" 是一个字，没法分段动
                      jsx.jsx("span", {
                        className: "balance-usage-calc__dots",
                        "aria-hidden": "true",
                        children: [0, 1, 2].map((i) => jsx.jsx("span", { className: "balance-usage-calc__dot", children: "." }, i)),
                      }, "dots"),
                    ],
                  })
                  // 样式2（计算中）：就是一层淡入，没有开窗也没有光
                  : jsx.jsx("span", {
                    className: "balance-usage-fade",
                    key: "fade-" + (sessionId || ""),
                    children: jsx.jsxs("span", {
                      className: "balance-usage-cost-inner",
                      children: [
                        // ⚠️ 2026-11-02 第十一轮：用户要求「然后就不要约等于了」——≈ 从消耗行里撤掉
                        // （它以前是 2026-11-01「约等于还是加回去吧」加进来的，现在估算语义由标签
                        //  「本会话消耗估算」承担，符号就不再重复一遍了）。
                        jsx.jsx("span", { children: "¥" }, "cur"),
                        // 静态也走逐字格：裸文本与 inline-block 逐字格的宽度/字距不等，
                        // 来回切换会让整串左右挪一下（同今日金额，2026-10-31）。
                        // 外层 key 恒定，只有变化的那一格换 key 重挂，否则滚动结束整串重挂会闪一下。
                        // ⚠️ 占位 `—` 不进滚格子（理由见下面 reveal 分支同一处）。
                        costResolved
                          ? jsx.jsx("span", {
                            children: renderRollCells(
                              costRoll === null ? buildRollCells(costText, costText) : buildRollCells(costRoll.from, costText),
                              "u" + (costRoll === null ? "" : costRoll.at),
                              // 播完就定格：摘掉 animation 声明，展开侧栏不再重播
                              costRoll !== null && costRoll.done === true,
                              // 快档：这一串是"订正"（本地投影 → 服务端逐时段分桶），不是出场秀
                              true,
                            ),
                          }, "txt")
                          : jsx.jsx("span", { className: "balance-usage-dash", children: "—" }, "dash"),
                      ],
                    }),
                  }))
                : jsx.jsxs("span", {
                  className: "balance-usage-reveal" + (costRevealOn ? " balance-usage-reveal--enter" : ""),
                  key: "reveal-" + (sessionId || ""),
                  children: [
                    // 底层：加载态那团光（一整条，不切），**等待态和揭幕态是同一个节点**。
                    // mask 在正中间挖一个随开窗扩大的椭圆洞，数字从洞里显出来，光留在两侧。
                    // 等待态挂 --wait 把洞钉在 0%（整块可见＝加载动画），出数时摘掉它、挂 --enter 播开窗。
                    jsx.jsx("span", {
                      className: "balance-usage-reveal__mist"
                        + (showCostLoading ? " balance-usage-reveal__mist--wait" : ""),
                      "aria-hidden": "true",
                      children: jsx.jsx("span", {
                        className: "balance-usage-mist",
                        children: ORB_INDICES.map((i) => jsx.jsx("span", { key: "orb-" + i, className: "balance-usage-mist__orb" })),
                      }),
                    }, "mist"),
                    // 上层：金额本体（≈ + ¥ + 数字），被 clip-path 从中缝向两侧打开 —— 「开窗」只发生在这一层。
                    // 只在出数之后才存在 —— 等待期容器里只有光，宽度靠 .balance-usage-reveal 的 min-width 撑住。
                    // ⚠️ ≈ 就在 __body **里面**（2026-11-01 用户最终定案：「约等于还是加回去吧 并且算到动画
                    //    里去 没有约等于中间空了一块好奇怪」）。它跟着开窗一起显形，是这一层的一部分：
                    //    单独拎出去当常显符号（上一版）会和雾叠着、看着像"符号长在动画上"，整串去掉又让
                    //    胶囊中间空一截。放回来之后内容 = ≈ ¥121.17，居中填满，视觉最自然。
                    showCostLoading
                      ? null
                      : jsx.jsxs("span", {
                        className: "balance-usage-reveal__body",
                        children: [
                          // ⚠️ ≈ 已撤掉（2026-11-02 第十一轮：「然后就不要约等于了」）。
                          // 原来的注释是「≈ 单独成节点：U+2248 在中文字体里落在数学符号的中线…
                          // 串在一起会显得整个符号往下掉」—— 节点一起删了，那条排版顾虑也随之消失。
                          // 「是估算」这件事现在由左列标签「本会话消耗估算」直说，不再靠符号暗示。
                          jsx.jsx("span", { children: "¥" }, "cur"),
                          // 只有数字参与逐位滚动：¥ 是定值，跟着滚会把整个符号一起翻。
                          // 静态也走逐字格 + 外层 key 恒定，理由同上（宽度恒定、滚动结束不重挂）。
                          // ⚠️ 占位 `—`（拿不到分桶、4 秒兜底之后）**不进滚格子**：它不是数字，
                          // 滚格子会按「小数点对齐」拆出一个只有 `.` 的中间格，加上空位就是一串
                          // 看着像 `_._` 的碎片（用户 2026-11-02 抓到过一瞬间）。占位直接静态文本。
                          costResolved
                            ? jsx.jsx("span", {
                              children: renderRollCells(
                                costRoll === null ? buildRollCells(costText, costText) : buildRollCells(costRoll.from, costText),
                                "u" + (costRoll === null ? "" : costRoll.at),
                                // 播完就定格：摘掉 animation 声明，展开侧栏不再重播
                                costRoll !== null && costRoll.done === true,
                                // 快档：订正滚动（同上面那处）
                                true,
                              ),
                            }, "txt")
                            : jsx.jsx("span", { className: "balance-usage-dash", children: "—" }, "dash"),
                        ],
                      }, "body"),
                  ],
                }),
            }),
          ],
        }),
      ];

      // ── 点击展开的明细浮层（结构与 DSH 原生「会话统计」一致：标题 + 分隔线 + dl 两列网格）──
      // 图片：官方把图片按尺寸折成 token 并入**输入**（没有单独的图片费用）。
      // 服务端返回的 usage 不做图片级拆分，所以 token 数用官网「图片 Token 计算器」同一算法估算（标「约」）。
      // ⚠️ 这部分金额**已经在**上面的输入里，这里只做说明，绝不能再加一笔（会翻倍）。
      const imageCount = Number(split?.imageCount ?? 0) || 0;
      const imageTokens = Number(split?.imageTokens ?? 0) || 0;
      const usageDetails = [
        [t("缓存命中"), cacheHitPercent + "%"],
        [t("未缓存输入"), formatTokens(uncachedInput) + " tok"],
        [t("缓存读取"), formatTokens(cacheRead) + " tok"],
      ];
      if (cacheWrite > 0) usageDetails.push([t("缓存写入"), formatTokens(cacheWrite) + " tok"]);
      usageDetails.push([t("输出"), formatTokens(output) + " tok"]);
      if (imageCount > 0) {
        usageDetails.push([
          t("图片"),
          imageCount + t(" 张 · 约 ") + formatTokens(imageTokens) + t(" tok · 已计入输入"),
        ]);
      }

      // 模型名（2026-11-28 用户：「模型名称显示完整 不要只显示 flash」）：
      // ① 全局 `model`（`useCurrentModel()`）优先 —— 它是 DSH 模型目录里的**完整显示名**
      //    （如 `DeepSeek-V4.1-Flash`，用户自定义过的还可能带 ` Max` 之类后缀），
      //    且由 `resolveSessionModel()` 按**当前会话**解析后广播，切会话会重新解析。
      // ② 退回 `splitFor.model` —— 服务端 ?session= 检测出来的**裸 id**（`deepseek-flash`），
      //    经 `modelLabel` 映射成完整型号名（`DeepSeek-V4.1-Flash`）。
      // 两级都是完整名，只是②拿不到自定义后缀。原来这里写 `splitFor.model || model`，
      // 把①这个唯一带完整后缀的来源排到了后面，等于永远用②的裸 id 映射。
      // ⚠️ 判空要写在外面：`modelLabel("")` 自己会返回「未知」，直接 || 兜底永远轮不到。
      const resolvedModel = model || (splitFor && splitFor.model) || "";
      const costDetails = [
        [t("新增 tokens"), formatTokens(newTokens) + " tok"],
        [t("计费 tokens"), formatTokens(panelBilledTotal) + " tok"],
        [t("模型"), resolvedModel === "" ? t("未知（按 flash 价估算）") : modelLabel(resolvedModel)],
      ];
      // 金额口径要写明白：算完 = 服务端逐条按发生时段分桶；算完前 / 拿不到 = 本地按当前时段估算。
      // 估算会把整段历史按「此刻」的峰谷价乘一次，高峰窗口里自然偏高 —— 说清楚，别让它冒充精确值。
      if (costPending) {
        costDetails.push([t("金额"), t("正在取服务端分时段用量")]);
      } else if (!splitUsable) {
        costDetails.push([t("金额"), t("按当前时段估算（服务端未返回分桶）")]);
      }
      if (splitUsable) {
        costDetails.push(
          [t("高峰 tokens"), formatTokens(peakTokens) + " tok"],
          [t("空闲 tokens"), formatTokens(offpeakTokens) + " tok"],
        );
      }
      if (hasSubagent) {
        costDetails.push(
          [t("子代理"), subagentCount + t(" 个 · 已计入上方合计")],
          [t("子代理 tokens"), "+" + formatTokens(subagentNewTokens) + t(" / 计费 ") + formatTokens(subagentUsage.totalTokens)],
          [t("子代理金额"), "≈ ¥" + subagentCost.toFixed(4)],
        );
      }
      // 网页搜索 / 抓取：按次计费，既不属于高峰也不属于空闲，所以单列。
      // 官方 2026-10-17 上线 Search / Fetch API，北京时间 2026-11-01 00:00 起收费（¥5 / 千次）。
      // 之前这一行只在统计弹窗里有，消耗明细浮层里漏了（2026-10-30 反馈）。
      const webSearchCalls = Number(split?.webSearchCalls ?? 0) || 0;
      const webFetchCalls = Number(split?.webFetchCalls ?? 0) || 0;
      const webBillable =
        (Number(split?.webSearchBillable ?? 0) || 0) + (Number(split?.webFetchBillable ?? 0) || 0);
      const webToolCost = Number(split?.webToolCost ?? 0) || 0;
      if (webSearchCalls + webFetchCalls > 0) {
        // ⚠️ 「免费期内」是**有期限**的文案（2026-11-02 用户：「今天都11/2号了 怎么还显示啊」）。
        // 原来只判 `webToolCost > 0`：计费已开始、但这几次调用本来就不计费（或在 11-01 之前发生的）
        // 时，金额是 0，于是永远显示「免费期内（11-01 起收费）」。必须和统计面板一样按日期判。
        const webBillingStarted = Date.now() >= WEB_TOOL_BILLING_START && Date.now() < WEB_TOOL_FREE_FROM;
        costDetails.push(
          [t("网页搜索 / 抓取"), webSearchCalls + " / " + webFetchCalls + t(" 次")],
          [
            t("网页工具费用"),
            webToolCost > 0
              ? "¥" + webToolCost.toFixed(4) + t(" · 计费 ") + webBillable + t(" 次")
              : webBillingStarted
                ? webBillable > 0
                  ? t("¥0.0000 · 计费 ") + webBillable + t(" 次")
                  : t("¥0.0000 · 均在免费期内产生")
                : Date.now() >= WEB_TOOL_FREE_FROM
                  ? t("¥0 · 服务端搜索 / 本地抓取，只算 token")
                  : t("免费期内（11-01 起收费）"),
          ],
        );
      }

      const detailRows = (prefix, rows) =>
        rows.flatMap(([label, value], index) => [
          jsx.jsx("dt", { key: prefix + index + "t", children: label }),
          jsx.jsx("dd", { key: prefix + index + "d", children: value }),
        ]);

      const panelChildren = [
        jsx.jsxs("div", {
          className: "balance-usage-panel__title",
          children: [
            jsx.jsxs("span", {
              className: "balance-usage-panel__label",
              children: [
                typeof primitives.IconDatabaseOutlineRegular === "function"
                  ? jsx.jsx(primitives.IconDatabaseOutlineRegular, {})
                  : null,
                t("Token 用量"),
              ],
            }),
            jsx.jsx("span", { className: "balance-usage-panel__value", children: formatTokens(panelBilledTotal) + " tok" }),
          ],
        }),
        jsx.jsx("div", { className: "balance-usage-panel__rule" }),
        jsx.jsx("dl", { className: "balance-usage-panel__details", children: detailRows("u", usageDetails) }),
        jsx.jsxs("div", {
          className: "balance-usage-panel__title balance-usage-panel__title--second",
          children: [
            jsx.jsxs("span", {
              className: "balance-usage-panel__label",
              children: [
                typeof primitives.IconGaugeOutlineRegular === "function"
                  ? jsx.jsx(primitives.IconGaugeOutlineRegular, {})
                  : null,
                t("本会话金额"),
              ],
            }),
            jsx.jsx("span", {
              className: "balance-usage-panel__value",
              // cost 现在可能是 null（拿不到分桶、也没有增量锚点，见 costResolved）。
              // 直接 toFixed 会抛 TypeError、整块明细炸掉 —— 显示 `≈ ¥—`。
              children: costResolved ? "≈ ¥" + cost.toFixed(4) : "≈ ¥—",
            }),
          ],
        }),
        jsx.jsx("div", { className: "balance-usage-panel__rule" }),
        jsx.jsx("dl", { className: "balance-usage-panel__details", children: detailRows("c", costDetails) }),
      ];

      // 智能体团队（Agent Teams）：按人头列出 teammate 的消耗。
      // 数据来自本会话事件里的 team/member roster + 每个子会话自己的费用，
      // 合计已经包含在上面的「本会话金额」里 —— 这一块只是拆开看，**不再加钱**。
      if (teamCount > 0) {
        panelChildren.push(
          jsx.jsxs("div", {
            className: "balance-usage-panel__title balance-usage-panel__title--second",
            children: [
              jsx.jsxs("span", {
                className: "balance-usage-panel__label",
                children: [
                  typeof primitives.IconUserOutlineRegular === "function"
                    ? jsx.jsx(primitives.IconUserOutlineRegular, {})
                    : null,
                  t("智能体团队"),
                ],
              }),
              jsx.jsx("span", {
                className: "balance-usage-panel__value",
                children: teamCount + t(" 人 · ≈ ¥") + teamCost.toFixed(4),
              }),
            ],
          }),
          jsx.jsx("div", { className: "balance-usage-panel__rule" }),
          jsx.jsx("dl", {
            className: "balance-usage-panel__details",
            children: detailRows(
              "t",
              teamMembers.map((m) => [
                (m && typeof m.name === "string" && m.name !== "" ? m.name : t("未命名队友"))
                  + (m && teamPhaseLabel(m.phase) !== "" ? " · " + teamPhaseLabel(m.phase) : ""),
                "≈ ¥" + (Number(m && m.cost) || 0).toFixed(4),
              ]),
            ),
          }),
        );
      }

      // 设置里关掉消耗行就整个不渲染（点开的明细浮层随之一并消失）
      if (settings.showUsagePill === false) return null;
      // 左侧余额卡片收起时同步隐藏右侧估算；点击右侧估算本身也会把它收起，
      // 直到左侧重新收起再展开（effect 里已把 dismissed 复位）。
      if (refinedCollapsed || refinedUsageDismissed) return null;

      return jsx.jsxs("div", {
        className: "balance-usage-wrap balance-usage-wrap--float",
        children: [
          jsx.jsxs("button", {
            type: "button",
            ref: detailsAnchorRef,
            // 两个类名都要留着：`.balance-usage-line` 是「这一帧本该渲染消耗行吗」的探测锚点
            // （订阅/离场判定都在用 document.querySelector 找它），`.balance-float` 才是浮窗外观。
            className: "balance-usage-line balance-float"
              + (floatEnter ? " balance-float--enter" : "")
              + (floatSlide ? " balance-float--slide" : "")
              + (costSlowHint ? " balance-float--slow" : ""),
            "aria-label": t("点击隐藏本会话消耗估算"),
            title: t("点击隐藏本会话消耗估算"),
            onClick: () => {
              setDetailsOpen(false);
              setRefinedUsageDismissed(true);
            },
            style: {
              // ⚠️ 位置不在这里写（2026-11-06：「有点掉帧的感觉」）。
              // left/bottom 由定位 effect 直接写到 DOM 上（它每帧都在变，走 state 会每帧重渲染整棵子树）；
              // 这里只负责把 CSS 兜底那条 `right:16px` 关掉，否则 left/right 同时生效会被拉伸。
              // 首帧不会露兜底：那个 effect 是 pre-paint 的，量完立刻写。
              ...(floatBox === null ? null : { right: "auto" }),
              // 插件加载动画走完之前不显形（用户：「插件加载之前 会话消耗小窗不要加载」）。
              // 用 visibility 而不是不渲染：`.balance-usage-line` 必须留在 DOM 里（离场探测/轮询靠它）。
              // 窗口缩到很窄时整块藏起来（2026-11-03：「这俩悬浮窗直接隐藏」＋「隐藏的时候淡出」）：
              // 先 opacity 过渡到 0，`gone` 到点才挂 visibility（同步挂就等于没有淡出）。
              ...(narrowWindow.narrow ? { opacity: 0, pointerEvents: "none" } : null),
              ...(floatShown && !narrowWindow.gone ? null : { visibility: "hidden" }),
            },
            // 单行两列：第一列「本会话消耗估算」的字样，第二列金额胶囊（迷雾 / 开窗 / 逐位滚全在）。
            // 2026-11-02 第十一轮：用户「只显示本会话的消耗 不要今日消耗 然后调小一点 太大了
            // 我要的是第一列显示本会话消耗估算的字样 第二列显示消耗数字 保留动画」——
            // 所以今日那一整行（连带它的雾/擦出/滚 & 图标）都撤掉了，卡片回到 20px 高。
            // 两行常驻内容 + 卡片外那颗慢加载气泡，用展开写法拼成一个数组
            // （原来是对象简写 `children,`，加第三个节点必须改成展开，否则语法不成立）。
            children: [
              ...children,
              // 慢加载气泡（2026-11-24 用户：「当对话估算加载超过1秒 就在下方显示
              // 提示对话历史过长需要时间 给用户」→ 又改口「可以单独显示一个小浮窗」）。
              // 挂在卡片底部之外、靠 bottom:100% 定位到正上方，所以**不影响卡片高度**
              // （卡片始终 42px，不再有"长高 13px"的抖动）。
              // 常驻节点 + 只切 opacity：条件渲染没有过渡，会出现/消失得很硬。
              jsx.jsx("span", {
                key: "slow",
                className: "balance-float__slow-tip",
                "aria-hidden": costSlowHint ? void 0 : "true",
                // ⚠️ 文字**不许**跟着 costSlowHint 一起清空：一清空，opacity 的淡出
                // 就没有内容可看，视觉上是硬切（2026-11-24 用户：「提示消失没有动画了」）。
                // 常驻 + 只切 aria-hidden/透明度，进出场才都看得见。
                children: jsx.jsx("b", { children: t("历史过长，稍候") }),
              }),
            ],
          }),
          detailsOpen
            ? createPortal(
                jsx.jsx("div", {
                  ref: detailsPanelRef,
                  className: "balance-usage-panel",
                  role: "dialog",
                  "aria-label": t("本会话 Token 用量"),
                  style: anchoredPosition ?? void 0,
                  children: panelChildren,
                }),
                document.body,
              )
            : null,
        ],
      });
    }

    // ─── 左侧导航栏的「余额与用量」面板 ─────────────────────────────────────
    // 图标：sidebar.panellist 只渲染这一小块（DSH 负责旁边的文字与点击），
    //       宽展开时 16px、收起成 rail 时 18px，由 slot props.size 给。
    function BalancePanelIcon({ size, active }) {
      const p = typeof size === "number" ? size : 16;
      const settings = useSettings();
      // 未读 = 这个按钮还没被点开过。跟版本号完全无关：
      //   · 用户从 1.3.0 直接跳到 1.3.5（跳过中间版本）也会看到红点
      //   · 点过之后写回 entrySeen: true，红点永久消失，重启也不回来
      //   · 判定用 !== true 而不是 === false，老设置文件里没有这个键也照样算未读
      const notice = useUpdateNotice();
      // 有新版本、且还没点开过面板 → 在图标右上角挂一个「新版本！」胶囊。
      // 用户要求：别再让它跟「有新内容」的未读红点用同一个提示（重复且不显眼）。
      const updateHint = notice.latest !== "" && notice.seen !== true && !active;
      // 有新功能、而且用户还没点进去过 → 入口挂一颗 NEW 标签。
      // 熄灭条件是「点进去过」，不是时间：点进去之后外侧这颗就没了，
      // 直到下个新功能出现（2026-10-31 用户要求）。
      // 这一套**固定开启**，不提供关闭开关（用户明确说过「这个强制打开 不需要这个开关」）——
      // 它只在一个短窗口内出现，不构成长期打扰，关掉反而让用户错过新功能。
      const newFeature = !updateHint && !active && unseenNewTags(settings).length > 0;
      // 优先级：新版本！> NEW > 未读红点。三者永不同时出现（挤在一格里谁也看不清）。
      const unread = settings.entrySeen !== true && !active && !updateHint && !newFeature;
      // 关掉「侧边栏显示本插件」→ 这一格直接不渲染（图标消失）。
      // 位置必须在所有 hook 之后，否则不同渲染间 hook 数量不一致，React 会直接报错。
      if (settings.showSidebarEntry === false) return null;
      const svg = jsx.jsx("svg", {
        width: p,
        height: p,
        viewBox: "0 0 24 24",
        fill: "none",
        xmlns: "http://www.w3.org/2000/svg",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        style: { display: "block" },
        children: [
          jsx.jsx("path", { d: "M21 12V7H5a2 2 0 0 1 0-4h14v4" }),
          jsx.jsx("path", { d: "M3 5v14a2 2 0 0 0 2 2h16v-5" }),
          jsx.jsx("path", { d: "M18 12a2 2 0 0 0 0 4h4v-4Z" }),
        ],
      });
      if (!unread && !updateHint && !newFeature) return svg;
      // 点一下图标（标签就在图标右上角，点哪都算）就立刻熄灯：
      // 本地先乐观置 true 并广播，标签在同一帧消失，不等 HTTP 往返；
      // 持久化走 fire-and-forget，失败也只是下次进来再写一次。
      // 用 pointerdown 而不是 click —— panellist 那一行的 click 归 DSH 的 selectPanel 处理，
      // pointerdown 只负责"标记已读"，不抢它的点击行为（事件照常冒泡）。
      const markSeen = () => {
        // 三个提示原因各自熄各自的：不能因为 entrySeen 已是 true 就整段 early return，
        // 否则「有新版本」「有新功能」那两颗点永远清不掉。
        if (updateHint) {
          updateNotice = { ...updateNotice, seen: true };
          emitUpdateNotice();
        }
        // NEW 标签：用户点进来了，把还没看过的新功能标成 d:true —— 外侧这颗立即熄灭，
        // 一直保持熄灭，直到下一个新功能出现（没有总开关，也就没有"要不要关"的问题）。
        const entered = markNewTagsEntered(settingsCache.value);
        if (entered) {
          settingsCache = {
            ...settingsCache,
            value: { ...settingsCache.value, newTagSeen: entered },
          };
          emitSettings();
          void saveSettings({ newTagSeen: entered }).catch(() => {});
        }
        if (settingsCache.value.entrySeen !== true) {
          settingsCache = {
            ...settingsCache,
            value: { ...settingsCache.value, entrySeen: true },
          };
          emitSettings();
          void saveSettings({ entrySeen: true }).catch(() => {});
        }
      };
      // 外层 span 只为了挂定位；DSH 的 panellist 容器不裁子元素
      // 三种提示按优先级取一个：有新版 → 「新版本！」胶囊；否则有未读新功能 → 「NEW」标签；
      // 否则若没点开过 → 原来那颗未读红点。
      return jsx.jsxs("span", {
        className:
          "balance-panel-icon" + (unread ? " balance-panel-icon--unread" : ""),
        onPointerDown: markSeen,
        children: [
          svg,
          unread
            ? jsx.jsx("span", { className: "balance-panel-icon__dot", "aria-hidden": "true" })
            : null,
          updateHint
            ? jsx.jsx("span", { className: "balance-panel-icon__new", children: t("新版本！") })
            : null,
          newFeature
            ? jsx.jsx("span", {
              className: "balance-panel-icon__new balance-panel-icon__new--feature",
              children: "NEW",
            })
            : null,
        ],
      });
    }

    // 页面：点侧栏「余额与用量」后，主区域按 keyed slot "main" 渲染这个组件。
    // 内容直接复用配置卡片（它自带折叠头、分组、即时保存），外面套一层页面留白。
    function BalancePanelPage() {
      const settings = useSettings();
      // 打开即视为已读：只写一次，失败也不打扰（下次打开再试）
      react.useEffect(() => {
        // 只要不是确切的 true 就写一次（undefined / false 都算未读），
        // 保证「点开过」这件事一定被持久化，红点之后不会再回来。
        if (settings.entrySeen !== true) {
          void saveSettings({ entrySeen: true }).catch(() => {});
        }
        // 打开这一页也算「点进去过」：侧栏那颗 NEW 到此为止，直到下个新功能。
        // 直接打开面板页（不经过侧栏图标）的用户同样要熄灭它。
        const entered = markNewTagsEntered(settingsCache.value);
        if (entered) void saveSettings({ newTagSeen: entered }).catch(() => {});
        // 打开面板就能看到顶部的「版本与更新」区块，所以新版本红点到此为止。
        // seen 只存在内存里（不写盘）：下次启动重新检查，真有新版会再亮。
        if (updateNotice.latest !== "" && updateNotice.seen !== true) {
          updateNotice = { ...updateNotice, seen: true };
          emitUpdateNotice();
        }
      }, [settings.entrySeen]);
      return jsx.jsxs("div", {
        className: "balance-panel-page",
        children: [
          jsx.jsxs("div", {
            className: "balance-panel-page__head",
            children: [
              jsx.jsx("h2", { className: "balance-panel-page__title", children: t("余额与用量") }),
              jsx.jsx("p", {
                className: "balance-panel-page__desc",
                children: t("DeepSeek 账户余额与本机会话消耗统计的设置。改动即时保存；标了「需重启」的项在重启 DeepSeek Harness 后生效。"),
              }),
            ],
          }),
          jsx.jsx(BalanceSettingsCard, { view: "page" }),
        ],
      });
    }

    // ─── 插件配置卡片：DSH「插件」页 → balance-dsh → 设置 ─────────────────────
    // slot 契约（dsh-client-ui-plugin-manager 的 plugins.bundle.config，keyed 类型）：
    //   key        = bundle 的包名，本插件即 "balance-dsh"
    //   ownerProps = { view: "summary" | "page", form?: ConfigPageForm }
    //   view="summary" → 插件列表里的单行摘要；view="page" → 详情页完整表单
    //                   （渲染在 bundle 描述与行列表之间）
    // 刻意**不用** ownerProps.form：那要接入 DSH 的 settings schema（内部 API，
    // 无兼容承诺），配置值改走插件自己的 /balance-api?config=1（见 lib/index.js），
    // 所以这里忽略 form、自己读写。缺失 view / props 时按 page 渲染，不会崩。
    // ─── 数据诊断（2026-11-09：「能不能在插件设置页里添加数据诊断按钮」）─────────
    // 起因：用户报「今日一直 ¥0.00」时，光看界面分不清是数据算错了、还是界面没刷新，
    // 得靠外部 PowerShell 打接口才看得出来。这里把那套自查搬进设置页，点一下就把
    // `?diag=1` 的关键字段摆成一张能选中复制、能直接贴给别人的纯文本表。
    // 刻意只读、不发任何写请求，也不改任何设置。
    function formatDiagMoney(value) {
      const n = Number(value);
      return Number.isFinite(n) && value !== null && value !== undefined ? "¥" + n.toFixed(4) : "¥—";
    }
    function formatDiagTime(ms) {
      const n = Number(ms);
      if (!Number.isFinite(n) || n <= 0) return "—";
      try {
        return new Date(n).toLocaleString("zh-CN", { hour12: false });
      } catch {
        return "—";
      }
    }
    function formatDiagRect(rect) {
      if (rect == null || typeof rect !== "object") return "—";
      const x = Number(rect.x ?? 0);
      const y = Number(rect.y ?? 0);
      const right = Number(rect.right ?? x);
      const bottom = Number(rect.bottom ?? y);
      return `${x}..${right} × ${y}..${bottom}`;
    }
    /** usage 的 token 分项：只印非零的那几项，再给个总数。 */
    function formatDiagTokens(usage) {
      const u = usage != null && typeof usage === "object" ? usage : {};
      const parts = [];
      let sum = 0;
      const pick = [
        [t("输入"), u.inputTokens],
        [t("输出"), u.outputTokens],
        // ⚠️ DSH 的 TokenUsage 字段是 cacheWriteTokens（没有 cacheCreationTokens），
        // 读老名字时「缓存写」这一项永远不显示、总数也少算（2026-12-14 修）。
        [t("缓存写"), u.cacheWriteTokens ?? u.cacheCreationTokens],
        [t("缓存读"), u.cacheReadTokens],
      ];
      for (const [name, raw] of pick) {
        const n = Number(raw ?? 0);
        if (!Number.isFinite(n) || n === 0) continue;
        sum += n;
        parts.push(name + " " + n);
      }
      return { sum, text: parts.length ? parts.join("  ") : t("全 0") };
    }
    /** 点「数据诊断」时**直接告诉用户有没有问题**（2026-11-09：「如果数据异常会提醒用户吗」）。
     *  只列字段等于让用户自己判，多数人看不懂 `suspiciousEmpty=false` 是什么意思。
     *  所以先跑一遍能查的检查，把结论摆在报告最上面：
     *    error = 这个数现在就是错的（假 0、取不到、定位偏掉）
     *    warn  = 数值可能不准，但插件已经在自动纠正，或者纯粹是「正在算」
     *  没抓到任何一条 = 一切正常。 */
    function collectDiagIssues(data, settings) {
      const d = data != null && typeof data === "object" ? data : {};
      const s = settings != null && typeof settings === "object" ? settings : {};
      const issues = [];

      // 升级残留（2026-11-27）：启动时服务端已经清过一轮历史版本文件，所以这里非空
      // 基本只说明「插件进程还没重启」。不是故障，但值得说一句，别让人对着目录猜。
      const obsolete = Array.isArray(d.obsolete) ? d.obsolete.filter((x) => typeof x === "string" && x !== "") : [];
      if (obsolete.length > 0) {
        issues.push({
          level: "warn",
          text: t("插件目录里还留着历史版本的文件：") + obsolete.join(t("、")) + t("（重启插件后自动清理）"),
        });
      }

      // 余额
      if (d.balance == null) {
        issues.push({
          level: "error",
          text: d.balanceError ? t("余额不可用：") + d.balanceError : t("余额不可用：未登录或网络失败"),
        });
      } else if (d.balanceError) {
        issues.push({ level: "error", text: t("余额读取失败：") + d.balanceError });
      }

      // 今日
      const today = d.today;
      const td = d.todayDiag != null && typeof d.todayDiag === "object" ? d.todayDiag : null;
      const snap = td != null && td.snapshot != null && typeof td.snapshot === "object" ? td.snapshot : null;
      if (today == null || typeof today !== "object") {
        issues.push({
          level: "warn",
          text: `今日未返回（todayPartial=${d.todayPartial === true}），客户端处于等待态`,
        });
      } else {
        const cost = Number(today.cost ?? 0);
        // ⚠️ 2026-11-11 用户（截图：今日 ¥0.0000 / sessions=0 / suspiciousEmpty=true）：
        // 「我今日本来就没消耗 为什么说数据异常」。
        // 当天还没产生消耗时，今天的候选会话天然为空 → suspiciousEmpty 必然为 true，
        // **那是正常状态，不是假 0**。服务端也是这个口径：suspiciousEmpty 只负责「不落盘」，
        // 不改变发给客户端的值。所以只有「确实漏算了」才算异常：
        //   · skipped > 0        —— 有会话被让路跳过没读，总额必然偏低 → error
        //   · emptyListing=true  —— 连会话列表都没列出来，可能还没索引好 → warn（也可能真没会话）
        //   · cost=0 && 还在算    —— 提示一下就行
        // 其余情况（今天就是没花钱）**一个字都不报**。
        let skipped = 0;
        for (const s of [today, snap]) {
          if (s == null || typeof s !== "object") continue;
          skipped = Math.max(skipped, Number(s.skipped ?? 0) || 0);
        }
        const emptyListing = today.emptyListing === true || snap?.emptyListing === true;
        const pending = td != null && (td.cacheProvisional === true || td.recomputing === true);
        if (cost === 0 && skipped > 0) {
          issues.push({
            level: "error",
            text: `今日 ¥0.0000 偏低：${skipped} 个会话读取被跳过，已排入退避重试`,
          });
        } else if (cost === 0 && emptyListing) {
          issues.push({
            level: "warn",
            text: t("今日会话列表为空（DSH 索引未就绪）；存在消耗时将于重算后更新"),
          });
        } else if (cost === 0 && pending) {
          issues.push({ level: "warn", text: t("今日重算中，当前 0 为占位值") });
        }
      }

      // 本会话 / 会话服务
      if (d.diag != null && typeof d.diag === "object") {
        if (d.diag.sessionsUsable === false) {
          issues.push({ level: "warn", text: t("DSH 会话服务不可用（sessionsUsable=false），本会话消耗回退磁盘读取，耗时增加") });
        }
      }
      // 设置页点诊断时请求不带 session，usage 必然是 null —— 那不是故障，
      // 报告里「本会话」段已经写明「未参与统计」，这里再报一条只会让人以为坏了。
      if (d.usage == null && d.loading !== true && d.diag?.sessionRequested === true) {
        issues.push({ level: "warn", text: t("本会话 usage 缺失（会话未载入内存或事件为空），金额显示为 ¥—") });
      }
      if (d.loading === true) {
        issues.push({ level: "warn", text: t("DSH 正在装载本会话，插件让路（正常状态，数秒后恢复）") });
      }

      // 浮窗定位
      const g = d.floatGeom;
      if (g != null && typeof g === "object") {
        const selfX = g.self != null && Number.isFinite(Number(g.self.x)) ? Number(g.self.x) : null;
        const left = Number.isFinite(Number(g.left)) ? Number(g.left) : null;
        if (selfX !== null && left !== null && Math.abs(selfX - left) > 2) {
          issues.push({
            level: "error",
            text: `浮窗定位偏移 ${Math.abs(selfX - left)}px（实际 x=${selfX}，期望 x=${left}）`,
          });
        }
      }

      // 设置自检：这几项填成 0 会让数字永远不对，但界面上完全看不出来
      if (Number(s.todaySessionLimit ?? 1) <= 0) {
        issues.push({ level: "error", text: t("设置项「今日扫描上限」= 0，今日金额将恒为 0") });
      }
      if (Number(s.statsSessionLimit ?? 1) <= 0) {
        issues.push({ level: "error", text: t("设置项「统计扫描上限」= 0，统计面板将恒为 0") });
      }
      if (Number(s.peakMultiplier ?? 1) <= 0) {
        issues.push({ level: "error", text: t("设置项「高峰倍率」= 0，高峰时段金额将被计为 0") });
      }
      return issues;
    }

    /** 单行着色（2026-11-11 用户：「这个诊断日志太乱了 怎么全红 就给错误信息标红就行了」）。
     *  整块变红会让人以为满屏都是故障，实际上只有结论和那几条问题需要红。
     *  返回的 class 只挂在那几行上，其余保持正文色。 */
    function diagLineClass(line) {
      // ⚠️ 局部变量**不能叫 `t`**：外层 `t` 是翻译函数，遮蔽之后 `t("诊断结论")`
      // 变成拿字符串当函数调用，一点「数据诊断」就 TypeError，设置页整片崩掉
      // （2026-12-04 用户：「数据诊断有bug点击之后插件设置页直接崩溃」）。
      const text = typeof line === "string" ? line : "";
      if (text.startsWith(t("诊断结论"))) {
        if (text.includes("FAIL")) return "balance-settings__diag-bad balance-settings__diag-head";
        if (text.includes("WARN")) return "balance-settings__diag-warn balance-settings__diag-head";
        return "balance-settings__diag-ok balance-settings__diag-head";
      }
      if (text.startsWith("  ✗")) return "balance-settings__diag-bad";
      if (text.startsWith("  !")) return "balance-settings__diag-warn";
      return "";
    }
    /** 结论段：报告最上面那几行。 */
    function formatDiagVerdict(issues) {
      const bad = issues.filter((x) => x.level === "error");
      const warn = issues.filter((x) => x.level === "warn");
      const out = [];
      if (bad.length === 0 && warn.length === 0) {
        out.push(t("诊断结论  PASS   6 项检查通过：余额 / 今日 / 本会话 / 浮窗 / 设置 / 升级残留"));
        return out;
      }
      const head = [];
      if (bad.length !== 0) head.push(`FAIL ${bad.length} 项`);
      if (warn.length !== 0) head.push(`WARN ${warn.length} 项`);
      out.push(`诊断结论  ${head.join("  ·  ")}`);
      for (const item of bad) out.push(`  ✗ ${item.text}`);
      for (const item of warn) out.push(`  ! ${item.text}`);
      return out;
    }

    /** 一份「出问题时能把整条链路对出来」的诊断文本。
     *  ⚠️ 2026-11-09 第二轮（用户：「诊断出来的信息是不是太少了 如果用户遇到别的数据异常
     *  这东西复制过来好像也不知道哪里有问题」）：所以正文按环节分段把**能拿到的都列出来**，
     *  末尾再附一段**原始响应 JSON**（截断）—— 任何没被提到的情况都能从原始数据里查，
     *  不用再让用户去开控制台。 */
    function formatDiagnostics(data, version, settings) {
      const d = data != null && typeof data === "object" ? data : {};
      const s = settings != null && typeof settings === "object" ? settings : {};
      const lines = [];
      // ⚠️ 2026-11-11：桌面版页面的 hostname 是 `app`、port 为空，原来拼出来是「app:?」，
      // 看着像故障。直接取 location.host（有端口才带端口），空的就写个破折号。
      const where = (() => {
        if (typeof location !== "object" || location === null) return "—";
        // 浏览器一定有 host（hostname + 非空才带 :port）；测试夹具只给 hostname/port，
        // 所以这里自己拼一遍，别指望 location.host 一定存在。
        if (typeof location.host === "string" && location.host !== "") return location.host;
        const host = String(location.hostname || "");
        const port = String(location.port || "");
        if (host === "") return "—";
        return port === "" ? host : host + ":" + port;
      })();
      lines.push(`balance-dsh ${version || "—"} · ${where} · ${formatDiagTime(Date.now())}`);
      const issues = collectDiagIssues(d, s);
      lines.push("");
      for (const line of formatDiagVerdict(issues)) lines.push(line);

      // ── 升级残留 ──（启动时已清一轮；这里还列得出名字，就是进程还没重启）
      const obsoleteList = Array.isArray(d.obsolete) ? d.obsolete.filter((x) => typeof x === "string" && x !== "") : [];
      lines.push("");
      lines.push(`升级残留   ${obsoleteList.length === 0 ? t("无") : obsoleteList.join("、") + t("   （重启插件后自动清理）")}`);

      // ── 余额 ──
      const bal = d.balance;
      const balObj = bal != null && typeof bal === "object" ? bal : null;
      const balTotal = balObj === null ? null : balObj.total_balance ?? balObj.totalBalance ?? null;
      const granted = balObj === null ? null : balObj.granted_balance ?? balObj.grantedBalance ?? null;
      lines.push("");
      lines.push(t("── 余额 ──"));
      lines.push(
        `总额 ${balTotal == null ? "¥—" : formatDiagMoney(balTotal)}` +
          (granted == null ? "" : `   赠送 ${formatDiagMoney(granted)}`) +
          (balObj === null ? t("   （未登录或取不到）") : `   可用=${balObj.is_available !== false}`),
      );
      if (d.balanceError) lines.push(`balanceError  ${d.balanceError}`);

      // ── 今日 ──
      // 响应里的 `today` 经常是**增量/合并**出来的值（带 `provisional: true`），
      // 那种对象不带 suspiciousEmpty / emptyListing / skipped —— 只看它会得出「一切正常」。
      // 所以判定要把 `todayDiag.snapshot` 里那份落盘快照的标记也一起算进来。
      const today = d.today;
      const td = d.todayDiag != null && typeof d.todayDiag === "object" ? d.todayDiag : null;
      const snap = td != null && td.snapshot != null && typeof td.snapshot === "object" ? td.snapshot : null;
      // ⚠️ 2026-11-11（用户：「我今日本来就没消耗 为什么说数据异常」）：
      // `suspiciousEmpty` **不算**「不可信」。它的含义是「今天的候选会话为空」——
      // 当天还没产生消耗时它必然为 true，那是正常状态，不是假 0。
      // 服务端那边保留它只为了「这种 0 先别落盘」（保守，防止假 0 固化），
      // 但给用户看的时候只有「确实漏读」或「列表根本没列出来」才叫不可信。
      const anySuspect =
        Number(today?.skipped ?? 0) > 0 ||
        today?.emptyListing === true ||
        Number(snap?.skipped ?? 0) > 0 ||
        snap?.emptyListing === true;
      lines.push("");
      lines.push(t("── 今日 ──"));
      if (today == null || typeof today !== "object") {
        lines.push(`—   未返回（todayPartial=${d.todayPartial === true}）`);
      } else {
        lines.push(
          `金额   ${formatDiagMoney(today.cost)}   date=${today.date ?? "—"}   ` +
            `sessions=${today.sessions ?? 0}   tokens=${today.totalTokens ?? 0}`,
        );
        // 2026-11-11（用户：「今日消耗为什么还是异常为0 明明都消耗了token了」）：
        // 冷启动那一拍服务端可能先发一个「还在算」的占位（sessions=0 / tokens=0 / partial=true），
        // 真值要等后台算完再补。光看上面那行会以为「今天真的没花钱」，所以直接把状态写出来。
        if (d.todayPartial === true) {
          lines.push(
            Number(today.cost ?? 0) === 0
              ? t("状态   partial=true   尚无结果，当前 0 为占位值，重算完成后替换")
              : t("状态   partial=true   后台重算中，当前为增量结果"),
          );
        }
        // 三态：光看 today 是分不出「真 0」和「还在算」的
        const zeroCost = Number(today.cost ?? 0) === 0;
        const pending = td != null && (td.cacheProvisional === true || td.recomputing === true);
        const verdict = !zeroCost
          ? t("是")
          : anySuspect
            ? t("否（可疑零值，已排入退避重试）")
            : pending
              ? t("待定（provisional 或重算中）")
              : t("是");
        lines.push(
          `可信   ${verdict}   suspiciousEmpty=${today.suspiciousEmpty === true}  ` +
            `emptyListing=${today.emptyListing === true}  skipped=${today.skipped ?? 0}   ` +
            `partial=${d.todayPartial === true}`,
        );
      }
      if (td != null) {
        lines.push(
          `缓存   cost=${td.cacheCost == null ? "—" : Number(td.cacheCost).toFixed(4)}   ` +
            `TTL=${Math.round(Number(td.cacheExpiresInMs ?? 0) / 1000)}s   ` +
            `provisional=${td.cacheProvisional === true}   recomputing=${td.recomputing === true}`,
        );
        if (snap == null) {
          lines.push(t("快照   —   不存在（可疑结果不落盘，或今日尚未计算）"));
        } else {
          lines.push(
            `快照   ${formatDiagMoney(snap.cost)}   date=${snap.date ?? "—"}   v=${snap.v ?? "—"}   ` +
              `sessions=${snap.sessions ?? 0}   at=${formatDiagTime(snap.at)}`,
          );
          lines.push(
            `标记   suspiciousEmpty=${snap.suspiciousEmpty === true}  ` +
              `emptyListing=${snap.emptyListing === true}  skipped=${snap.skipped ?? 0}`,
          );
        }
      }

      // ── 本会话 ──
      lines.push("");
      lines.push(t("── 本会话 ──"));
      const usage = d.usage;
      if (usage != null && typeof usage === "object") {
        const tk = formatDiagTokens(usage);
        lines.push(`金额 ${formatDiagMoney(usage.cost)}   model=${d.model ?? "—"}   tokens ${tk.sum}`);
        if (tk.text !== t("全 0")) lines.push(`分项 ${tk.text}`);
        const extra = [];
        if (usage.peakCost != null) extra.push(`高峰 ${formatDiagMoney(usage.peakCost)}`);
        if (usage.offpeakCost != null) extra.push(`空闲 ${formatDiagMoney(usage.offpeakCost)}`);
        if (usage.webToolCost != null) extra.push(`网页工具 ${formatDiagMoney(usage.webToolCost)}`);
        if (extra.length) lines.push(`拆分 ${extra.join("  ")}`);
      } else {
        lines.push(t("—   请求未带 session，不参与本次统计（本会话明细用 /balance-dsh-diag）"));
      }
      const team = d.team;
      if (team != null && typeof team === "object" && Number(team.count ?? 0) > 0) {
        lines.push(`团队 ${team.count} 人   ${formatDiagMoney(team.cost)}   tokens ${team.tokens ?? 0}`);
      }
      if (d.subagentUsage != null && typeof d.subagentUsage === "object") {
        lines.push(`子代理 ${formatDiagMoney(d.subagentUsage.cost)}   sessions=${d.subagentUsage.sessions ?? 0}`);
      }

      // ── 设置（口径类，出问题时先确认这些没被改过） ──
      lines.push("");
      lines.push(t("── 设置 ──"));
      lines.push(
        `轮询 ${s.refreshIntervalSec ?? "—"}s · 今日扫描上限 ${s.todaySessionLimit ?? "—"} · ` +
          `统计上限 ${s.statsSessionLimit ?? "—"} · 统计缓存 ${s.statsCacheSec ?? "—"}s · ` +
          `聚合缓存 ${s.aggCacheMax ?? "—"} 条 · ` +
          `低余额阈值 ${s.lowBalanceThreshold ?? "—"}`,
      );
      lines.push(
        `高峰 ${s.peakWindowsText ?? "—"} × ${s.peakMultiplier ?? "—"} · ` +
          `浮窗 ${s.showUsagePill === false ? t("关") : t("开")} · 余额行 ${s.showBalanceRow === false ? t("关") : t("开")} · ` +
          `侧栏入口 ${s.showSidebarEntry === false ? t("关") : t("开")} · 圆钮 ${s.showFab === false ? t("关") : t("开")}`,
      );

      // ── 浮窗定位 ──
      lines.push("");
      lines.push(t("── 浮窗 ──"));
      const g = d.floatGeom;
      if (g == null || typeof g !== "object") {
        lines.push(t("—   无测量数据（浮窗未渲染或页面刚加载）"));
      } else {
        const selfX = g.self != null && Number.isFinite(Number(g.self.x)) ? Number(g.self.x) : null;
        const left = Number.isFinite(Number(g.left)) ? Number(g.left) : null;
        const aligned = selfX !== null && left !== null && Math.abs(selfX - left) <= 2;
        lines.push(
          `${aligned ? t("✓ 对齐") : t("✗ 偏移")}   left=${left ?? "—"}   self.x=${selfX ?? "—"}   ` +
            `styleLeft=${g.styleLeft ?? "—"}   视口=${g.vw ?? "?"}×${g.vh ?? "?"}`,
        );
        lines.push(`card ${formatDiagRect(g.card)}   dock ${formatDiagRect(g.dock)}`);
        lines.push(
          `cbOffsetX=${g.cbOffsetX ?? "—"}   cbOffsetBottom=${g.cbOffsetBottom ?? "—"}   ` +
            `测量于 ${formatDiagTime(g.at)}`,
        );
      }

      // ── 会话读取（服务端 diag） ──
      const diag = d.diag;
      lines.push("");
      lines.push(t("── 会话读取 ──"));
      if (diag != null && typeof diag === "object") {
        lines.push(
          `sessionsUsable=${diag.sessionsUsable === true}   sessionLoading=${diag.sessionLoading === true}   ` +
            `sessionUndefined=${diag.sessionUndefined === true}   hasGet=${diag.hasGet === true}`,
        );
        if (diag.persistedError) lines.push(`persistedError=${diag.persistedError}`);
        if (d.loading === true) lines.push(t("loading=true   会话装载中，插件让路"));
      } else {
        lines.push(t("—   请求未带 session，服务端未计算"));
      }

      // ── 原始响应：没被上面提到的东西全在这里，出问题时能对到具体字段 ──
      lines.push("");
      lines.push(t("── 原始响应（最多 6000 字）──"));
      let raw = "";
      try {
        raw = JSON.stringify(d);
      } catch {
        raw = t("[序列化失败]");
      }
      lines.push(raw.length > 6000 ? raw.slice(0, 6000) + t(" …（已截断，共 ") + raw.length + t(" 字）") : raw);
      return lines.join("\n");
    }

    function BalanceSettingsCard(props) {
      const view = props && props.view;
      const settings = useSettings();
      const [draft, setDraft] = react.useState(null);
      const [saving, setSaving] = react.useState(false);
      const [status, setStatus] = react.useState({ kind: "", text: "" });
      // 「恢复默认」的二次确认（2026-12-02 用户：「添加恢复默认二次确认」）。
      // 这一下会把全部设置（轮询间隔、阈值、显示开关、语言…）一次性抹成出厂值，
      // 写盘还是即时的、没有撤销入口，误点一次就得逐项改回来。
      // 不走 Modal：按钮就在设置页底部，弹窗比原地换按钮更打扰；
      // 点一下变成「取消 / 确认恢复」两个按钮，点取消或改任何一项就复原。
      const [resetAsk, setResetAsk] = react.useState(false);
      // 「本版新增」横幅的下拉展开（2026-12-02 用户：「添加一个下拉展开的按钮吧
      // 不要悬浮显示了」）。原来是 title 悬停看全文，但悬停要等系统提示、还挡视线，
      // 改成点一下在横幅里展开逐条列表，每条都能点击跳到对应设置项。
      const [newCueOpen, setNewCueOpen] = react.useState(false);
      // 版本与更新的状态机：
      //   idle       — 没查过
      //   checking   — 正在问 npm
      //   ok         — 查到了；newer 表示有没有新版
      //   installing — 正在下载并覆盖本机安装
      //   installed  — 覆盖完成，等重启
      //   error      — 查询或更新失败
      const [updateCheck, setUpdateCheck] = react.useState({ kind: "idle" });
      // 官方价同步的状态。kind: idle | syncing | ok | error
      const [pricingSync, setPricingSync] = react.useState({ kind: "idle" });
      // 同步成功后弹一张「同步到什么了」的卡片。用户 2026-11-26 要求：
      // 「同步计费信息成功显示一个弹窗 里面显示同步到了什么内容」
      const [pricingModal, setPricingModal] = react.useState(false);
      const [calendarModal, setCalendarModal] = react.useState(false);
      // 失败时也要有一份结果可展示（成功那份在 calendarSync.result 里）
      const [calendarSyncResult, setCalendarSyncResult] = react.useState(null);
      // 节假日同步的实时进度（服务端 ?calendarProgress=1 轮出来的）。
      // 走模型要 10 秒左右，纯静止的「同步中…」看着像卡死。
      const [calendarProgress, setCalendarProgress] = react.useState(null);
      // 数据诊断（设置页 → 「数据诊断」→ 点一下出表）：
      //   idle/loading/ok/error 四态 + 一份已经拼好的纯文本。只读，不写任何设置。
      const [diagReport, setDiagReport] = react.useState({ kind: "idle", text: "" });
      const [diagCopied, setDiagCopied] = react.useState(false);
      // 「修复」按钮（2026-11-09 用户：「如果异常能不能添加一个修复按钮」）。
      // kind: idle / running / done（全好了）/ partial（修完还剩问题）/ failed
      const [diagFix, setDiagFix] = react.useState({ kind: "idle", note: "" });

      // 拿到设置后灌一次草稿；draft 已有内容就不再覆盖，避免打断正在输入的用户。
      // ⚠️ 必须等 `loaded === true` 再灌（2026-10-31 审查）：
      // `useSettings()` 的初值是 SETTINGS_DEFAULTS，真正的值要等 /balance-api?config=1。
      // 原来无条件灌一次，于是草稿被**出厂默认值冻结** —— 之后 patch() 提交的是整份草稿，
      // 用户改一个开关，轮询间隔 / 阈值 / 扫描上限 / apiKey 全部被默认值覆盖回出厂。
      // 这正好踩中「设置绝不许被默认值覆盖」那条铁律。
      react.useEffect(() => {
        if (settingsCache.loaded !== true) return;
        setDraft((current) => (current === null ? { ...settings } : current));
      }, [settings]);

      const value = draft === null ? settings : draft;
      // 实时保存：改动后 debounce 落盘，避免连续输入时每敲一个键都发一次请求。
      // 用 ref 拿「最新值」，否则快速连续改两个字段时第二个 patch 会基于过期闭包丢改动。
      const valueRef = react.useRef(value);
      valueRef.current = value;
      const saveTimer = react.useRef(null);
      const pendingRef = react.useRef(null);
      react.useEffect(() => () => {
        if (!saveTimer.current) return;
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
        // ⚠️ 卸载时要把还没发出去的改动**补发**（2026-10-31 全量审查）。
        // 原来只 clearTimeout：改动在 350ms debounce 里，用户改完立刻切页/关面板
        // 就整条丢掉 —— 而界面刚刚还提示过「修改中…」，属于静默数据丢失。
        // saveSettings 是模块级函数，组件卸载后照常可调用。
        const payload = pendingRef.current;
        pendingRef.current = null;
        if (payload) {
          void saveSettings(payload).catch(() => {
            // 补发失败只能放弃：此时已经没有 UI 可以提示了
          });
        }
      }, []);

      const commit = async (next) => {
        setSaving(true);
        try {
          await saveSettings(next);
          setStatus({ kind: "ok", text: t("已保存") });
        } catch (error) {
          setStatus({ kind: "error", text: error && error.message ? error.message : String(error) });
        } finally {
          setSaving(false);
        }
      };
      const queueSave = (next) => {
        pendingRef.current = next;
        if (saveTimer.current) clearTimeout(saveTimer.current);
        setStatus({ kind: "", text: t("修改中…") });
        saveTimer.current = setTimeout(() => {
          saveTimer.current = null;
          const payload = pendingRef.current;
          pendingRef.current = null;
          if (payload) commit(payload);
        }, 350);
      };
      // 关掉侧边栏入口时的提醒弹窗。这一项一关，本设置页就没有常驻入口了，
      // 所以必须当场告诉用户以后怎么回来（侧边栏 -> 插件 -> balance-dsh）。
      const [sidebarTip, setSidebarTip] = react.useState(false);
      // 弹窗用 DSH 官方的 Modal（primitives.Modal）—— Esc / 点遮罩 / 焦点管理都由它负责，
      // 我们只给标题、正文和底部按钮。取不到时退化成纯文字按钮，绝不自己画遮罩。
      const tipModal = primitives && typeof primitives.Modal === "function" ? primitives.Modal : null;
      const tipButton = primitives && typeof primitives.Button === "function" ? primitives.Button : null;
      // 节假日数据：状态来自服务端，按钮触发一次强制同步。
      const calendar = useCalendar();
      const [calendarSync, setCalendarSync] = react.useState({ kind: "idle", text: "" });
      const calendarBusy = calendarSync.kind === "syncing";
      const calendarSummary = (() => {
        // 同步失败：直接把服务端给的原因摆出来，别拿旧数据冒充成功。
        if (calendarSync.kind === "error") return calendarSync.text;
        // 只要有数据就一律显示同一句「已同步 N 天 · 上次同步时刻 · 待公布」——
        // **同步成功之后同样要显示时刻**（2026-10-30 反馈「只有在同步过程中才显示上次同步时间」）。
        // 旧写法让 ok 分支返回另拼的一句「已更新 2025 / 2026（72 天）（2027 待公布）」：
        // 既丢了时刻，又把年份列表塞回来，200px 宽里直接折成两行、断在「公布)」中间。
        // 现在 ok 只负责变色（--ok 绿），文案一律由这里按缓存渲染。
        if (calendar.fetchedAt > 0) {
          const at = new Date(calendar.fetchedAt);
          const stamp =
            at.getFullYear() + "-" + String(at.getMonth() + 1).padStart(2, "0") + "-" +
            String(at.getDate()).padStart(2, "0") + " " + String(at.getHours()).padStart(2, "0") + ":" +
            String(at.getMinutes()).padStart(2, "0");
          // 只报日期与时刻，不报完整年份列表：那串太长会把左边的标题挤成一字一行。
          // 「同步了哪几年」由服务端 days 的键直接决定，用户点「立即同步」那边也能看到。
          // 「2027 待公布」内部用不换行空格（\\u00A0）焊死：卡片窄到 298px 时，
          // 普通空格会允许断在「2027」和「待公布」之间，把这三个字拆成两行（实测）。
          // 焊死后只可能断在前面的「 · 」处，两行就是「已同步…时刻」/「· 2027 待公布」。
          const pending = calendar.missing.length > 0
            ? " · " + calendar.missing.map(String).join("\u00A0/\u00A0") + t("\u00A0待公布")
            : "";
          return t("已同步 ") + calendar.count + t(" 天 · ") + stamp.slice(5) + pending;
        }
        // 走模型时是「搜索 + 抓公告全文 + 解析」，实测约 10 秒；写出来免得看着像卡死。
        if (calendarSync.kind === "syncing") return calendarSync.text || t("正在同步…");
        return t("尚未同步，正在用插件内置表。");
      })();
      // 进度条现在只画在弹窗里，百分比与阶段文案提到这里算一次，
      // 免得 JSX 里再写一段 IIFE（行内那份已随进度条一起搬走）。
      const calendarProgressPctVal = calendarProgressPct(calendarProgress);
      const calendarProgressText = (() => {
        const p = calendarProgress;
        if (p == null || p.label == null || p.label === "") {
          return calendarSync.text || t("正在同步…");
        }
        const total = Number(p.total) || 0;
        const done = Number(p.done) || 0;
        if (total <= 1) return p.label;
        const cur = p.phase === "done" ? done : Math.min(total, done + 1);
        return String(cur) + "/" + String(total) + " · " + p.label;
      })();
      // 同步期间每 400ms 问一次进度。setTimeout 递归而不用 setInterval：
      // 一次请求挂住时不会堆出几条并发；组件卸载立刻停。
      react.useEffect(() => {
        if (calendarSync.kind !== "syncing") {
          setCalendarProgress(null);
          return;
        }
        let alive = true;
        let timer = null;
        const tick = async () => {
          try {
            const res = await fetch("/balance-api?calendarProgress=1", { headers: { accept: "application/json" } });
            const data = await res.json();
            // ⚠️ 必须校验 running 是布尔：旧版服务端不认这个路由，会回一份完整余额状态，
            // 它的 ok 同样是 true —— 不校验就把它当进度用，进度条永远停在 0（已实测）。
            if (alive && data && data.ok === true && typeof data.running === "boolean") {
              setCalendarProgress(data);
            }
          } catch {
            /* 进度拿不到不影响同步本身，下一拍再试 */
          }
          if (alive) timer = setTimeout(tick, 400);
        };
        void tick();
        return () => {
          alive = false;
          if (timer !== null) clearTimeout(timer);
        };
      }, [calendarSync.kind]);

      const onSyncCalendar = async () => {
        if (calendarBusy) return;
        setCalendarSync({ kind: "syncing", text: t("正在搜索国务院公告并解析，约 10 秒…") });
        // 进度条只在弹窗里（2026-11-27：「如果用户点同步 弹出弹窗 并提醒用户不要离开
        // 并且弹窗里面是进度条 原先的进度条移到弹窗里」）。弹窗一开就显示，
        // 结果到了还是这张弹窗切换内容（kind 从 syncing 变 ok/error）—— 不另开一张。
        setCalendarModal(true);
        try {
          // 以**用户眼前选中的那个开关**为准，不等 350ms 的保存落盘（见 syncCalendar 注释）
          const data = await syncCalendar(value.syncModeCalendar === "free" ? "free" : "model");
          if (data && data.ok === true) {
            // 成功不另拼一句文案：syncCalendar() 内部已经 adoptCalendar(data) 刷新了缓存，
            // calendarSummary 会带着新的同步时刻自己重渲染；这里只把状态切成 ok（绿色）。
            // 另存一份结果给弹窗用（同步到哪几年、加了多少天、这次花了多少 token）。
            setCalendarSync({ kind: "ok", text: "", result: data });
            setCalendarModal(true);
            // 这次同步走模型烧的 token 已经记进服务端账本（notePluginSpend），
            // 但手里这份 today 是同步之前的 —— 不主动拉一次，「插件同步 N 次 / ¥x」
            // 就要等到下一次 today 轮询才变（2026-11-27 用户：「更新速度有延迟」）。
            // 服务端那边同一笔记账也会作废今日缓存，两边合起来才是「点完就变」。
            void fetchTodayOnce(true);
          } else {
            setCalendarSync({
              kind: "error",
              text: t((data && data.error) || t("同步失败，继续使用本地数据。")),
            });
            // 失败也弹窗：服务端已经把「模型为什么没成」「流结构」「chunk 数」「候选模型」都带回来了，
            // 只塞进指针文字一行根本看不出来。弹窗里逐项列。
            setCalendarSyncResult(data ?? null);
            setCalendarModal(true);
          }
        } catch (error) {
          setCalendarSync({
            kind: "error",
            text: t("同步失败：") + (error instanceof Error ? error.message : String(error)),
          });
        }
      };
      const tipClose = () => setSidebarTip(false);
      const tipFooter = tipButton
        ? jsx.jsx(tipButton, { variant: "primary", onClick: tipClose, children: t("知道了") })
        : jsx.jsx("button", {
            type: "button",
            className: "balance-tip-ok",
            onClick: tipClose,
            children: t("知道了"),
          });

      const patch = (key, next) => {
        // ⚠️ 只提交改动的这一个键，不再整份草稿一起发（2026-10-31 审查）。
        // saveSettings 会和服务端自己那份设置合并，所以单键提交既够用又安全；
        // 整份提交一旦碰上草稿没跟上真实值（设置还没加载完 / 别的页刚改过），
        // 就会把其余字段静默写回旧值。
        // 改了任何一项就当放弃这次确认 —— 否则「确认恢复」会一直挂在底部，
        // 用户改完别的设置再误点一下，刚改的又被抹回出厂值。
        if (resetAsk) setResetAsk(false);
        setDraft((current) => ({ ...(current === null ? valueRef.current : current), [key]: next }));
        queueSave({ [key]: next });
      };
      // 弹窗里点「确认恢复」才走到这里；底部那颗按钮只负责打开弹窗。
      const doReset = () => {
        setResetAsk(false);
        const next = { ...SETTINGS_DEFAULTS };
        setDraft(next);
        queueSave(next);
      };
      // 检查更新：只查版本号，不动任何文件。
      const onCheckUpdate = () => {
        if (updateCheck.kind === "checking" || updateCheck.kind === "installing") return;
        setUpdateCheck({ kind: "checking" });
        void fetchUpdateInfo()
          .then((info) => {
            if (info.ok !== true) {
              setUpdateCheck({ kind: "error", error: info.error });
              return;
            }
            setUpdateCheck({ kind: "ok", newer: info.newer, latest: info.latest, current: info.current });
          })
          .catch((error) => {
            setUpdateCheck({ kind: "error", error: error instanceof Error ? error.message : String(error) });
          });
      };

      // 一键同步官方价与时段。用 POST：它写配置、还可能调模型（花 token），
      // GET 带副作用不符合语义，也不该被浏览器预取。
      // 同步花了多少钱。usage = { inputTokens, outputTokens, costCny, model, calls }
      // 金额小到 0.0001 级，固定四位；token 加千分位便于一眼判断量级。
      const syncCostText = (usage) => {
        if (!usage || typeof usage !== "object") return t("未消耗 token");
        const inTok = Number(usage.inputTokens ?? 0);
        const outTok = Number(usage.outputTokens ?? 0);
        const cny = Number(usage.costCny ?? 0);
        const n = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return "≈ " + n(inTok) + t(" 输入 + ") + n(outTok) + t(" 输出 token ≈ ¥") + cny.toFixed(4)
          + (Number(usage.calls ?? 0) > 1 ? "（" + usage.calls + t(" 次调用）") : "");
      };

      const onSyncPricing = () => {
        if (pricingSync.kind === "syncing") return;
        setPricingSync({ kind: "syncing", text: t("正在抓官网并解析，约 5 秒…") });
        // 价格同步也先弹窗（2026-11-27：「点同步 弹出弹窗 并提醒用户不要离开」）：
        // 它没有进度接口，所以只有一条来回扫的轨道 + 明确的时间预期，不伪造百分比。
        setPricingModal(true);
        void (async () => {
          try {
            // 同节假日：带上眼前选中的同步方式，别等服务端那份可能还没保存的设置
            const modeQuery = "&mode=" + (value.syncModePricing === "free" ? "free" : "model");
            const res = await fetch("/balance-api?sync=1" + modeQuery, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
            const data = await res.json();
            if (data?.ok === true) {
              setPricingSync({
                kind: "ok",
                how: data.how ?? "",
                model: data.model ?? "",
                parsed: data.parsed ?? null,
                usage: data.usage ?? null,
                modelSkipReason: data.modelSkipReason ?? "",
                chunkShape: data.chunkShape ?? "",
                at: Date.now(),
              });
              setPricingModal(true);
              // 同节假日：这次同步的 token 已记进服务端账本，主动拉一次今日，
              // 免得「插件同步」那行等下一拍轮询才更新（2026-11-27：「更新速度有延迟」）。
              void fetchTodayOnce(true);
              // 服务端已经写盘了，本地缓存跟上，界面立刻显示新价
              if (data.settings) {
                settingsCache = {
                  ...settingsCache,
                  value: { ...SETTINGS_DEFAULTS, ...data.settings },
                  version: settingsCache.version,
                };
                applyPeakWindowsText(settingsCache.value.peakWindowsText);
                emitSettings();
              }
            } else if (res.status === 405) {
              setPricingSync({
                kind: "error",
                error: t("同步接口还没加载"),
                hint: t("界面已经是新版，但插件服务端要重启 DSH 才会加载新代码。重启后再点一次即可。"),
              });
            } else {
              setPricingSync({
                kind: "error",
                error: data?.error ?? ("HTTP " + res.status),
                hint: data?.hint ?? "",
              });
            }
          } catch (error) {
            setPricingSync({ kind: "error", error: error instanceof Error ? error.message : String(error) });
          }
        })();
      };

      // 数据诊断：打一次 `?diag=1`，把关键字段拼成纯文本摆出来。
      // 刻意每次都重新请求（不缓存）—— 用户点它的时机就是「刚刚好像不对」，
      // 拿缓存等于拿现场之前的数据，反而误导。
      const onRunDiag = () => {
        if (diagReport.kind === "loading") return;
        setDiagCopied(false);
        setDiagReport({ kind: "loading", text: "" });
        void (async () => {
          try {
            // 必须带 today=1：不然响应里 today 恒为 null（服务端只在要今日或带会话时才去算），
            // 诊断报告就成了「什么都没查到」。带 today 会触发一次今日计算，点一下才跑一次，可接受。
            const response = await fetch("/balance-api?diag=1&today=1", { headers: { accept: "application/json" } });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const data = await response.json();
            // 查出 error 级问题就把整块换成警告色 —— 用户点这个按钮就是想确认「是不是出事了」，
            // 一份平淡的等宽文本会让人误以为一切正常。
            const issues = collectDiagIssues(data, settingsCache.value);
            const bad = issues.some((x) => x.level === "error");
            setDiagReport({
              kind: bad ? "warn" : "ok",
              text: formatDiagnostics(data, settingsCache.version, settingsCache.value),
            });
          } catch (error) {
            setDiagReport({
              kind: "error",
              text: t("诊断请求失败：") + (error instanceof Error ? error.message : String(error)),
            });
          }
        })();
      };
      /** 「修复」：把能自己恢复的那几样清掉再重算一遍。
       *  ⚠️ 刻意**不碰用户的设置**（那是有意配的值，不是故障），也不删落盘快照
       *  （可疑的 0 本来就落不了盘，「只增不减」保护着可信那份，删了只会让下次冷启动更慢）。
       *  修完立刻重新诊断一次，剩多少问题如实显示 —— 不假装修好了。 */
      const onFixDiag = () => {
        if (diagFix.kind === "running") return;
        setDiagCopied(false);
        setDiagFix({ kind: "running", note: "" });
        const notes = [];
        void (async () => {
          // ① 今日：清内存缓存与重试状态。可疑的 0 是被「已 settled」和缓存 TTL 钉住的，
          //    不清这两个，重新请求也只会拿到同一个值。
          todayCache.at = 0;
          todayCache.tried = false;
          todayCache.settled = false;
          todayCache.suspect = false;
          todayCache.retries = 0;
          clearTodaySuspectRetry();
          notes.push(t("今日缓存已清"));
          // ② 余额：本来就是实时请求，这里只是强制立刻重拉一次
          void fetchBalanceOnce(true);
          notes.push(t("余额重拉"));
          // ③ 浮窗：让浮窗自己重新量一次（拿不到钩子就跳过后面的提示）
          if (typeof floatRemeasureHook === "function") {
            try {
              floatRemeasureHook();
              notes.push(t("浮窗已重新定位"));
            } catch {
              /* 量不到就当没有这一步 */
            }
          }
          // ④ 让服务端也清一次今日缓存（进行中的重算会继续喂旧值），再拿最新数据重出报告
          try {
            const response = await fetch("/balance-api?diag=1&today=1&fix=1", {
              headers: { accept: "application/json" },
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const data = await response.json();
            if (data.fix != null && typeof data.fix === "object") {
              if (data.fix.clearedTodayCache === true) notes.push(t("服务端缓存已清"));
              if (data.fix.cancelledRecompute === true) notes.push(t("已中止进行中的重算"));
            }
            const issues = collectDiagIssues(data, settingsCache.value);
            const bad = issues.some((x) => x.level === "error");
            setDiagReport({
              kind: bad ? "warn" : "ok",
              text: formatDiagnostics(data, settingsCache.version, settingsCache.value),
            });
            setDiagFix({
              kind: bad ? "partial" : "done",
              note: notes.join("；") + (bad ? t("；还剩问题，见下方结论") : t("；已恢复")),
            });
            // 服务端算完之后，客户端再跟一次，让界面数字也换成新的
            void fetchTodayOnce(true);
          } catch (error) {
            setDiagFix({
              kind: "failed",
              note: t("修复请求失败：") + (error instanceof Error ? error.message : String(error)),
            });
          }
        })();
      };

      const onCopyDiag = () => {
        const text = diagReport.text;
        if (!text) return;
        const done = () => {
          setDiagCopied(true);
          // 提示两秒后自己收回，不占地方
          setTimeout(() => setDiagCopied(false), 2000);
        };
        // navigator.clipboard 在非 secure context 下可能不存在；失败就让用户手动选中。
        try {
          if (navigator?.clipboard?.writeText) {
            void navigator.clipboard.writeText(text).then(done).catch(() => {});
            return;
          }
        } catch {
          // 落到下面的手动提示
        }
      };

      // 更新入口（用户要求：「检查到新版本时不要直接下载，要提醒用户是否下载」
      // + 「不是弹窗，是在检查更新那个位置变成『检测到新版本，是否更新』（更新）」）。
      // 所以只有一层：查到新版后同一块区域直接问「是否更新？」，旁边的按钮就叫「更新」，
      // 点了才下载。不弹窗、不再多点一次确认。
      const onDoInstall = () => {
        if (updateCheck.kind === "checking" || updateCheck.kind === "installing") return;
        setUpdateCheck({ kind: "installing", latest: updateCheck.latest });
        void fetch("/balance-api?update=1", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        })
          .then((res) => {
            if (!res || !res.ok) throw new Error("HTTP " + (res ? res.status : "?"));
            return res.json();
          })
          .then((data) => {
            if (!data || data.ok !== true) {
              setUpdateCheck({ kind: "error", error: t((data && data.error) || t("更新失败")) });
              return;
            }
            // registry 上刚好被撤掉 / 本地已经是这个版本：服务端会回 installed:false
            if (data.installed === false) {
              setUpdateCheck({ kind: "ok", newer: false, latest: data.to || "", current: data.from || "" });
              return;
            }
            setUpdateCheck({
              kind: "installed",
              to: data.to || "",
              failed: Array.isArray(data.failed) ? data.failed : [],
              // 服务端会判断这次更新是否「持久」：按 npm 版本装进 profile 的，只覆盖文件
              // 会被重启时的声明版本盖回去（用户 2026-10-31 报的版本回归）。
              persisted: data.persisted !== false,
              warning: typeof data.warning === "string" ? data.warning : "",
              command: typeof data.command === "string" ? data.command : "",
            });
          })
          .catch((error) => {
            setUpdateCheck({ kind: "error", error: error instanceof Error ? error.message : String(error) });
          });
      };

      const updateBusy = updateCheck.kind === "checking" || updateCheck.kind === "installing";
      // 一行说明文字：四种状态各说一句，idle 也给一句提示（区块默认就可见，不留空白）
      // 标题行左侧的一句话状态。「已是最新版本」这种短状态放这里（不再单独占一行），
      // 长文案（有新版本时的覆盖/备份/重启说明）仍走下面的 updateNote。
      const updateInline = (() => {
        if (updateCheck.kind === "ok" && !updateCheck.newer) return t("已是最新版本。");
        return "";
      })();

      // 查询中的进度文案走右侧（按钮左边），不占下面那一行 ——
      // 用户要求「这个查询也放在右边」。它短，跟按钮排一行正好。
      const updateBusyNote =
        updateCheck.kind === "checking" ? t("正在查询 npm registry…") : "";

      const updateNote = (() => {
        if (updateCheck.kind === "installing") return t("正在下载并替换本机安装文件，请稍候…");
        if (updateCheck.kind === "installed") {
          const failed = updateCheck.failed || [];
          if (failed.length > 0) {
            return t("已更新到 ") + updateCheck.to + t("，但有 ") + failed.length + t(" 个文件没覆盖成功（") + failed.join("；") + t("）。重启后如仍异常，请先从插件市场重装。");
          }
          // 不持久的那一次必须说清楚：重启会退回旧号，并给出能真正生效的命令。
          if (updateCheck.persisted === false) {
            return t("已就地更新到 ") + updateCheck.to + t("，但本机是按 npm 版本装进 profile 的 —— 重启后可能退回旧号。")
              + t("请执行 ") + (updateCheck.command || "dsh plugin install balance-dsh@" + updateCheck.to)
              + t("（或 设置 → 插件 里的更新）后再重启。");
          }
          // 2026-11-27：更新时会清理旧版本残留的 lib/*.js，拿掉几个就如实说几个。
          const cleaned = Array.isArray(updateCheck.removed) ? updateCheck.removed.length : 0;
          const cleanNote = cleaned > 0 ? t("（已清理 ") + cleaned + t(" 个旧文件）") : "";
          return t("已更新到 ") + updateCheck.to + cleanNote + t("，重启 DeepSeek Harness 后生效。");
        }
        if (updateCheck.kind === "error") return t("检查失败：") + updateCheck.error + t("（可稍后重试）");
        if (updateCheck.kind === "ok") {
          // 「已是最新版本」不在这里出 —— 它走 updateInline，显示在标题行左侧。
          if (!updateCheck.newer) return "";
          return t("检测到新版本 ") + updateCheck.latest
            + t("（当前 ") + (updateCheck.current || settingsCache.version || "—") + t("），是否更新？")
            + t("更新会覆盖本机插件文件（旧文件先备份到 ~/.dsh/balance-update-backup/），")
            + t("完成后需重启 DeepSeek Harness 生效。");
        }
        // 初始态不写任何引导文案（用户要求：这行小字删掉）。
        return "";
      })();

      // NEW 相关：NEW_TAGS / freshNewTags / markNewTagsEntered 都在模块级
      // （侧栏入口那颗 NEW 标签也要用同一套判定，不能在组件里再定义一份）。
      // ⚠️ 这几个派生值 + 下面那个记录 effect + 折叠状态，**必须写在早退之前**。
      // 它们原来排在 `if (view === "summary")` 后面，于是同一实例从 summary 切到 page 时
      // hook 数量从 N 变成 N+2，React 抛 "Rendered more hooks than during the previous render"，
      // 设置卡片连同整页一起白掉。设置卡片是常驻 UI，正确性优先于就近定义。
      const newTagSince = Number(value.newTagSince);
      // 升级前的版本（空串 = 全新安装）
      const newTagFrom = String(value.newTagFrom || "");
      const newTagSeen = value.newTagSeen && typeof value.newTagSeen === "object" ? value.newTagSeen : {};
      // ⚠️ 版本号走 settingsCache.version，**不是** value.version（2026-10-31 审查）。
      // 服务端把 version 放在 settings 的**兄弟字段**里（见 lib/index.js 的响应体），
      // settings 对象里从来没有这个键，所以 String(value.version || "") 恒为空串。
      // 而 isCurrentIntro 见到空串恒判 false，于是「本版新增必须亮满 24 小时」会提前熄灭 ——
      // 那正是 2026-10-31 修过一次的回归，别再退回 value.version。
      const currentVersion = String(settingsCache.version || value.version || "");
      // 逐项记录时用的起点是**升级时刻**（服务端在版本变化那一刻写下的 newTagSince），
      // 不是「这次渲染的时刻」。用户 2026-10-31 明确要求：「更新完开始计算，不需要打开插件设置页才显示」——
      // 侧栏入口会挂「新版本！」胶囊，看到就会点进来，窗口不该等他点进来才起跑。
      // 所以升级后隔两天才打开设置页，看到的就只剩一天，而不是又白送三天。
      react.useEffect(() => {
        if (settingsCache.loaded !== true) return;
        const now = Date.now();
        const anchor = Number(newTagSince) > 0 ? Number(newTagSince) : now;
        const patch = {};
        for (const [key, intro] of NEW_TAGS) {
          const rec = newTagSeen[key];
          // 已按这个版本记过了，不重复写盘、也不把起点往后推
          if (rec && typeof rec === "object" && rec.v === intro) continue;
          // 对用户不是新功能就不记（否则以后 baseline 变了会误显示）
          if (!newTagStateAt(intro, rec, newTagFrom, newTagSince, now, currentVersion).fresh) continue;
          patch[key] = { v: intro, t: anchor };
        }
        if (Object.keys(patch).length === 0) {
          // 没新东西要记，但顺手把已删功能的残记录清理掉（写盘前统一 prune）
          const pruned = pruneNewTagSeen(newTagSeen);
          if (Object.keys(pruned).length !== Object.keys(newTagSeen).length) {
            void saveSettings({ newTagSeen: pruned }).catch(() => {});
          }
          return;
        }
        void saveSettings({ newTagSeen: { ...pruneNewTagSeen(newTagSeen), ...patch } }).catch(() => {
          // 写盘失败不影响本次渲染：下次进入会重试
        });
        // currentVersion 必须进依赖：它来自异步加载的 settingsCache，加载完成前是空串，
        // 判定结果会从"不是新功能"翻成"是新功能"。
      }, [newTagFrom, newTagSince, newTagSeen, currentVersion]);
      // 整张设置卡片可折叠，形式对齐 DSH 原生 DisclosureRow —— 一行标题 + 描述 + 右侧 chevron，
      // 展开时箭头翻转 180 度。**默认展开**：只有插件列表里的单行摘要（view === "summary"）
      // 保持收起，点进详情页 / 设置页 / 侧栏面板页时一进来就摊开所有选项。
      const [openSettings, setOpenSettings] = react.useState(view !== "summary");

      // 插件列表里的单行摘要
      if (view === "summary") {
        const shown = [
          value.showBalanceRow !== false ? t("余额行") : null,
          value.showUsagePill !== false ? t("消耗行") : null,
          value.showFab !== false ? t("圆钮 ") + value.fabSize + "px" : null,
        ].filter(Boolean).join(" · ");
        return jsx.jsx("span", {
          className: "balance-settings__summary",
          children: t("每 ") + value.refreshIntervalSec + t("s 刷新余额 · ") + (shown === "" ? t("界面全部隐藏") : shown),
        });
      }

      // NEW 相关：NEW_TAGS / freshNewTags / markNewTagsEntered 都在模块级
      // （侧栏入口那颗 NEW 标签也要用同一套判定，不能在组件里再定义一份）。
      const isNew = (key) => {
        const intro = NEW_TAGS.get(key);
        if (!intro) return false;
        return newTagStateAt(intro, newTagSeen[key], newTagFrom, newTagSince, Date.now(), currentVersion).show;
      };
      // 顶部「本版新增」横幅：和逐项 isNew 同一套判定（24 小时窗口），
      // 所以横幅消失的时机跟设置项旁那颗 NEW 完全一致，不会出现"横幅没了但某行还有 NEW"。
      const pendingNew = freshNewTags(value);
      // 横幅文案只算一次：既当内容、也当 title（悬停看全文）。
      // 这一行是 nowrap + ellipsis，功能攒多了必然被截断 —— 2026-12-02 用户：
      // 「更新日志如果太长显示不全 添加悬浮显示」。原生 title 就够，不另造浮层。
      const newCueText = pendingNew.length === 0
        ? ""
        : t("本版新增：") + pendingNew
          .map((item) => t(NEW_TAG_LABELS[item.key] || item.key))
          .join(" · ");
      // 点名跳到那一行：设置卡片很长，光说"有新功能"用户还得自己找。
      const focusNewRow = (key) => {
        try {
          const el = document.querySelector('[data-newtag="' + key + '"]');
          if (!el) return;
          if (typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ block: "center", behavior: "smooth" });
          }
          // 先摘再强排一次：连点同一个按钮也要重播闪一下，而不是没反应
          el.classList.remove("balance-settings__row--flash");
          void el.offsetWidth;
          el.classList.add("balance-settings__row--flash");
          // 动画是 1.4s，1.5s 后才摘 class：留 100ms 余量，别在动画没播完时把伪元素抽走。
          // 伪元素本身靠 animation-fill-mode:both 停在 opacity:0，所以中间不会有回跳。
          window.setTimeout(() => el.classList.remove("balance-settings__row--flash"), 1500);
        } catch {
          // 定位失败只是不滚、不闪，设置本身照常可用
        }
      };
      // 逐项记录用的 effect 已经上移到早退之前（见「NEW 相关」那段说明）——
      // hook 不能跟在条件 return 后面。这里只留纯计算。
      // ⚠️ below 是**整行下方的全宽内容**，渲染在 row 的**外面**。
      // 不能塞进 control：control 是 flex:none，宽度由内容决定，一塞进去
      // control 就变宽，左边 flex:1 的说明文字跟着重排
      // （2026-11-27 用户：「这个进度条换个地方 要不然导致左边的字一直在动」）。
      const row = (key, label, hint, control, extra, below) => {
        const main = jsx.jsxs("div", {
          className: "balance-settings__row",
          // 顶部「本版新增」横幅靠它定位跳转（querySelector('[data-newtag="key"]')）
          "data-newtag": key,
          children: [
            jsx.jsxs("div", {
              className: "balance-settings__label",
              children: [
                jsx.jsxs("span", {
                  className: "balance-settings__label-line",
                  children: [
                    jsx.jsx("span", { className: "balance-settings__label-text", children: label }),
                    isNew(key)
                      ? jsx.jsx("span", { className: "balance-settings__new-badge", children: "NEW" })
                      : null,
                  ],
                }),
                hint ? jsx.jsx("span", { className: "balance-settings__hint", children: hint }) : null,
              ],
            }),
            // extra 是可选的「中间预览」：夹在说明文字和右侧控件之间，
            // 由 margin-left:auto 贴向控件一侧（用户指的那块空白就在这里）。
            extra || null,
            jsx.jsx("div", { className: "balance-settings__control", children: control }),
          ],
        }, key);
        if (!below) return main;
        // ⚠️ below 走**数组**返回，不用 react.Fragment。jsx 工厂的第 3 个参数不是 key，
        // 传进去会被当成一个额外的文本 child 渲染出来，整行的 flex 布局直接崩成竖排
        // （2026-11-27 用户截图：「法定节假日」一个字一行）。
        return [main, jsx.jsx("div", { className: "balance-settings__below", children: below }, key + "-below")];
      };

      const toggle = (key, label, onClick) => jsx.jsx("button", {
        type: "button",
        role: "switch",
        "aria-checked": value[key] === true,
        "aria-label": label,
        className: "balance-settings__toggle",
        onClick: onClick || (() => patch(key, value[key] !== true)),
      });

      const numberInput = (key, min, max) => jsx.jsx("input", {
        className: "balance-settings__input",
        type: "number",
        min,
        max,
        step: 1,
        value: value[key],
        onChange: (event) => patch(key, event.target.value),
      });

      const numberRow = (key, label, hint, min, max, unit) =>
        row(key, label, hint, [
          numberInput(key, min, max),
          jsx.jsx("span", { className: "balance-settings__unit", children: unit, key: key + "-unit" }),
        ]);

      // 文本行：用于「高峰时段」这类要手写表达式的项。
      // 边输边存（和 numberRow 一致），半截输入由服务端原样存下、解析失败时回退默认窗口，
      // 所以打到一半不会被弹回。
      const textRow = (key, label, hint, placeholder) =>
        row(
          key,
          label,
          hint,
          jsx.jsx("input", {
            className: "balance-settings__input balance-settings__input--text",
            type: "text",
            value: value[key] == null ? "" : String(value[key]),
            placeholder,
            spellCheck: false,
            onChange: (event) => patch(key, event.target.value),
          }),
        );

      // onToggle（可选）拿到的是「点完之后的新值」，用来在关掉某项时追加副作用
      const toggleRow = (key, label, hint, onToggle) =>
        row(
          key,
          label,
          hint,
          toggle(key, label, onToggle ? () => onToggle(value[key] !== true) : undefined),
        );

      // 二选一分段控件：用于「余额行外观」这类互斥选项。第 5 参 extra 是可选的行内预览。
      // 每行自己的「模型 / 免费」小切换。之所以不做一个全局开关：
      // 价格同步和节假日同步的收益不一样，用户可能只想让一个花钱
      // （2026-11-26：「就是需要模型还是免费同步」—— 直接放各行上）。
      // 服务端在 ?config=1 里回 modelSync:{ok,reason}。不可用时「模型」那颗按钮要禁用，
      // 否则用户点了没反应、或者走一遍再退回免费，完全看不出为什么。
      const modelSyncOk = settingsCache?.modelSync?.ok !== false;
      const modelSyncReason = settingsCache?.modelSync?.reason ?? "";
      const modeMini = (key) => jsx.jsx("div", {
        className: "balance-settings__mode-mini",
        role: "radiogroup",
        "aria-label": t("同步方式"),
        children: [
          { value: "model", label: t("模型") },
          { value: "free", label: t("免费") },
        ].map((opt) => jsx.jsx("button", {
          key: opt.value,
          type: "button",
          role: "radio",
          "aria-checked": value[key] === opt.value,
          title: opt.value === "model"
            ? (modelSyncOk ? t("调用模型，读得准，会消耗 token") : (modelSyncReason || t("这个环境用不了模型同步")))
            : t("不调用模型，不花钱，官网改版可能读不出来"),
          // 环境没挂载 dsh-llm 时「模型」是真用不了，禁掉并让 title 说明原因
          disabled: opt.value === "model" && !modelSyncOk,
          className:
            "balance-settings__mode-mini-btn balance-settings__mode-mini-btn--" + opt.value +
            (value[key] === opt.value ? " balance-settings__mode-mini-btn--on" : ""),
          onClick: () => patch(key, opt.value),
          children: opt.label,
        }, opt.value)),
      });

      // 每行自己的模式说明（2026-11-27 用户：「把这个整体的提示撤了 设置成每项的提示」）。
      // 原来是一条覆盖两行的 group-note（「两行都走模型，会产生少量 token 消耗…」），
      // 用户看「价格与时段」那一行时得回头对一句「两行都…」才知道这行花不花钱。
      // 现在挪进各自行的 hint：**用哪种模式就说哪种模式的代价**，免费只说免费的事。
      // 金额按实测给的量级：账本 29 次调用 ¥0.0603，单次折合 ¥0.002 上下，写「不到 ¥0.01」留足余量。
      // ⚠️ 必须自己另起一行（display:block），否则会和上一句连成一长串 ——
      // 同 hint-warn / hint-error 的做法；走模型才用警示橙，免费用普通灰，别整行染橙。
      const syncModeTip = (key) => {
        const free = value[key] === "free";
        return jsx.jsx("span", {
          className: "balance-settings__hint-mode" + (free ? " balance-settings__hint-mode--free" : ""),
          children: free
            ? t("当前免费：不调用模型、不产生消耗；官网改版后可能读不出来。")
            : t("当前走模型：会产生少量 token 消耗（单次折合不到 ¥0.01）。"),
        });
      };

      // 同步弹窗顶部那句「不要离开」（2026-11-28 用户：「两个同步用免费时 弹窗不需要再提醒
      // 会白白消耗 token 的文字」）。**只有走模型才提 token 的事** —— 免费模式本来就不花 token，
      // 那句话留在弹窗里只剩干扰，用户会读成「免费模式也在扣钱」，跟行内 hint 自相矛盾。
      // 2026-11-28 再收一句（用户截图指着这句：「展示作用 删掉 不要句号后面的字了」）：
      // 原来结尾还挂着一句「同步到的数据只作展示用。」，删掉 —— 句号收尾，别在后面续话。
      const syncLeaveNote = (free) =>
        t("⚠️ 同步期间请不要离开这个弹窗 —— 离开这次同步就失效了") +
        (free ? "。" : t("，还会白白浪费 token。"));

      const choiceRow = (key, label, hint, options, extra) => row(key, label, hint, jsx.jsx("div", {
        className: "balance-settings__segmented",
        role: "radiogroup",
        "aria-label": label,
        children: options.map((opt) => jsx.jsx("button", {
          key: opt.value,
          type: "button",
          role: "radio",
          "aria-checked": value[key] === opt.value,
          className: "balance-settings__segment" + (value[key] === opt.value ? " balance-settings__segment--on" : ""),
          onClick: () => patch(key, opt.value),
          children: opt.label,
        }, opt.value)),
      }), extra);

      // 折叠状态 openSettings 已经上移到早退之前（hook 不能跟在条件 return 后面）。
      const chevron = jsx.jsx("svg", {
        className: "balance-settings__chevron",
        viewBox: "0 0 16 16",
        width: 14,
        height: 14,
        "aria-hidden": "true",
        children: jsx.jsx("path", {
          d: "M4 6.5l4 4 4-4",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        }),
      });
      // note：分组级说明（可选），渲染在分组标题下方、行上方，用来说明这组的口径/适用范围
      // note 可以是一句话，也可以是 { text, tone: "warn" }（警告用琥珀色，别和普通说明混在一起）。
      const group = (key, title, rows, note) => {
        const noteText = note !== null && typeof note === "object" ? note.text : note;
        const noteWarn = note !== null && typeof note === "object" && note.tone === "warn";
        return jsx.jsxs("div", {
        className: "balance-settings__group",
        children: [
          jsx.jsx("div", { className: "balance-settings__group-title", children: title }),
          noteText
            ? jsx.jsxs("div", {
                className: "balance-settings__group-note" + (noteWarn ? " balance-settings__group-note--warn" : ""),
                children: [
                  // 同顶部告示那颗：宽高必须等于 viewBox 的 16，14/16 的非整数缩放会把描边抹糊。
                  jsx.jsxs("svg", {
                    className: "balance-settings__group-note-icon",
                    viewBox: "0 0 16 16",
                    width: 16,
                    height: 16,
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: 1.5,
                    strokeLinecap: "round",
                    children: [
                      jsx.jsx("circle", { cx: 8, cy: 8, r: 6.4 }),
                      jsx.jsx("path", { d: "M8 7.3v3.9" }),
                      jsx.jsx("circle", { cx: 8, cy: 4.9, r: 0.85, fill: "currentColor", stroke: "none" }),
                    ],
                  }),
                  jsx.jsx("span", { className: "balance-settings__group-note-text", children: noteText }),
                ],
              })
            : null,
          ...rows,
        ],
        }, key);
      };

      // 自定义价格已从界面移除：价格本来就跟随官方内置价表（官方调价时更新插件即可），
      // 普通用户没有自己填的必要。服务端仍支持 settings.priceByModel 覆盖价，
      // 需要的人可以直接改 ~/.dsh/balance-dsh.json。

      return jsx.jsxs("div", {
        className: "balance-settings",
        "data-open": openSettings ? "true" : "false",
        children: [
          jsx.jsxs("button", {
            type: "button",
            className: "balance-settings__head-btn",
            "aria-expanded": openSettings,
            onClick: () => setOpenSettings((prev) => prev !== true),
            children: [
              jsx.jsxs("div", {
                className: "balance-settings__head-text",
                children: [
                  jsx.jsxs("div", {
                    className: "balance-settings__head",
                    children: [
                      jsx.jsx("span", { className: "balance-settings__title", children: t("余额与用量") }),
                      settingsCache.version
                        ? jsx.jsx("span", { className: "balance-settings__version", children: "v" + settingsCache.version })
                        : null,
                    ],
                  }),
                  jsx.jsx("p", {
                    className: "balance-settings__desc",
                    children: t("余额刷新、界面显示与计费口径。改动即时保存；服务端相关项需重启 DeepSeek Harness。"),
                  }),
                ],
              }),
              chevron,
            ],
          }),

          openSettings ? jsx.jsxs("div", {
            className: "balance-settings__body",
            children: [
              // 顶部告示：计费范围限制放在最前面，打开设置第一眼就看到，
              // 不用翻到「计费」分组才发现。
              jsx.jsxs("div", {
                className: "balance-settings__notice",
                children: [
                  // ⚠️ 宽高必须等于 viewBox 的 16，**不要**写成 15（2026-10-31 用户报「感叹号是糊的」）：
                  // 15/16 = 0.9375 的非整数缩放会让 1.5px 的描边落在半像素上，
                  // 抗锯齿把圆圈和竖线一起抹成灰边。1:1 映射后每个单位正好一个设备像素。
                  jsx.jsxs("svg", {
                    className: "balance-settings__notice-icon",
                    viewBox: "0 0 16 16",
                    width: 16,
                    height: 16,
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: 1.5,
                    strokeLinecap: "round",
                    children: [
                      jsx.jsx("circle", { cx: 8, cy: 8, r: 6.4 }),
                      jsx.jsx("path", { d: "M8 7.3v3.9" }),
                      jsx.jsx("circle", { cx: 8, cy: 4.9, r: 0.85, fill: "currentColor", stroke: "none" }),
                    ],
                  }),
                  jsx.jsx("span", {
                    className: "balance-settings__notice-text",
                    children: t("计费仅支持 DeepSeek Harness 内的 DeepSeek 官方模型与账号；其他大模型不计入金额。"),
                  }),
                ],
              }),
              // 「本版新增」横幅：只在有条目新功能未过期时出现。
              // 它不依赖侧栏入口 —— 用户关闭「侧边栏显示本插件」、或从 DSH「插件」
              // 页直接进来时，这是唯一能看到"有新功能"的地方（2026-10-31 用户提问）。
              pendingNew.length > 0
                ? jsx.jsxs("div", {
                  className: "balance-settings__newcue",
                  children: [
                    jsx.jsxs("div", {
                      className: "balance-settings__newcue-row",
                      children: [
                        jsx.jsx("span", { className: "balance-settings__newcue-badge", children: "NEW" }),
                        jsx.jsx("span", {
                          className: "balance-settings__newcue-text",
                          children: newCueText,
                        }),
                        jsx.jsx("button", {
                          type: "button",
                          className: "balance-settings__newcue-btn",
                          onClick: () => focusNewRow(pendingNew[0].key),
                          children: t("去看看"),
                        }),
                        // 展开按钮：只用 aria-expanded 驱动箭头方向，不写额外 state 类。
                        jsx.jsx("button", {
                          type: "button",
                          className: "balance-settings__newcue-more",
                          "aria-expanded": newCueOpen ? "true" : "false",
                          "aria-label": newCueOpen ? t("收起本版新增") : t("展开本版新增"),
                          onClick: () => setNewCueOpen((open) => !open),
                        }),
                      ],
                    }),
                    newCueOpen
                      ? jsx.jsx("ul", {
                        className: "balance-settings__newcue-list",
                        children: pendingNew.map((item) =>
                          jsx.jsx("li", {
                            key: item.key,
                            children: jsx.jsx("button", {
                              type: "button",
                              className: "balance-settings__newcue-item",
                              onClick: () => focusNewRow(item.key),
                              children: t(NEW_TAG_LABELS[item.key] || item.key),
                            }),
                          })),
                      })
                      : null,
                  ],
                })
                : null,
              // 版本与更新：放在最前面（用户要"往上放一点"）。
              // 检查、更新、结果说明都在这一块，底部只留保存状态与「恢复默认」。
              jsx.jsxs("div", {
                className:
                  "balance-settings__update" +
                  (updateCheck.kind === "error"
                    ? " balance-settings__update--error"
                    : updateCheck.kind === "installed"
                      ? " balance-settings__update--done"
                      : updateCheck.kind === "ok" && updateCheck.newer
                        ? " balance-settings__update--newer"
                        : ""),
                children: [
                  jsx.jsxs("div", {
                    className: "balance-settings__update-head",
                    children: [
                      jsx.jsxs("div", {
                        className: "balance-settings__update-title",
                        children: [
                          t("版本 "),
                          jsx.jsx("strong", {
                            className: "balance-settings__update-ver",
                            children: settingsCache.version || "—",
                          }),
                          updateCheck.kind === "ok" && updateCheck.newer
                            ? jsx.jsx("span", {
                                className: "balance-settings__update-badge",
                                children: t("新版 ") + updateCheck.latest,
                              })
                            : null,
                          updateInline
                            ? jsx.jsx("span", {
                                className: "balance-settings__update-inline",
                                children: updateInline,
                              })
                            : null,
                        ],
                      }),
                      jsx.jsxs("div", {
                        className: "balance-settings__update-btns",
                        children: [
                          // 查询中的文案排在按钮左边（用户要求放在右边，别占下面那行）
                          updateBusyNote
                            ? jsx.jsx("span", {
                                className: "balance-settings__update-busy",
                                children: updateBusyNote,
                              })
                            : null,
                          // 检查更新：进行中禁用并显示进度（checking / installing 共用这个位置）
                          jsx.jsx("button", {
                            type: "button",
                            className: "balance-settings__btn",
                            onClick: onCheckUpdate,
                            disabled: updateBusy,
                            children: updateCheck.kind === "checking"
                              ? t("检查中…")
                              : updateCheck.kind === "installing"
                                ? t("更新中…")
                                : t("检查更新"),
                          }),
                          // 「更新」只在检测到新版时出现，点它才真的下载 ——
                          // 上面的说明文字已经把"是否更新"问出来了，这里就是那个「是」。
                          updateCheck.kind === "ok" && updateCheck.newer
                            ? jsx.jsx("button", {
                                type: "button",
                                className: "balance-settings__btn balance-settings__btn--primary",
                                onClick: onDoInstall,
                                children: t("更新"),
                              })
                            : null,
                        ],
                      }),
                    ],
                  }),
                  updateNote
                    ? jsx.jsx("div", { className: "balance-settings__update-note", children: updateNote })
                    : null,
                ],
              }),

          // 两个同步都是「去官方拉当前口径」，单起一类放最前 —— 它们决定算钱对不对，
          // 比下面的余额参数重要得多。
          group("sync", t("官方同步"), [
            row(
              "syncedPricingAt",
              t("价格与时段"),
              jsx.jsxs("span", {
                children: [
                  t("抓一次官网，把最新价与时段覆盖到本地配置。"),
                  // 这一行自己的模式说明（原来归组级提示管，2026-11-27 拆下来）
                  syncModeTip("syncModePricing"),
                  pricingSync.kind === "error"
                    ? jsx.jsx("span", {
                        className: "balance-settings__hint-error",
                        children: t("✕ 同步失败：") + pricingSync.error + (pricingSync.hint ? "（" + pricingSync.hint + "）" : "") + t("。现有配置未改动。"),
                      })
                    : null,
                ],
              }),
              jsx.jsxs("div", { className: "balance-settings__row-actions", children: [
                modeMini("syncModePricing"),
                jsx.jsx("button", {
                  type: "button",
                  className: "balance-settings__btn balance-settings__btn--primary",
                  onClick: onSyncPricing,
                  disabled: pricingSync.kind === "syncing",
                  children: pricingSync.kind === "syncing" ? t("同步中…") : t("立即同步"),
                }),
              ] }),
            ),
            // 节假日同样决定算钱口径（法定节假日全天按空闲价），和价格同步并排。
            row(
              "calendar",
              t("法定节假日"),
              jsx.jsxs("span", {
                children: [
                  t("同步当年放假与调休日期，全天按空闲价计费。"),
                  // 同上：节假日这一行自己的模式说明。它一次同步会按年份循环调模型
                  // （11 月之后是「今年 + 明年」两趟），所以和价格行不是同一笔量级 ——
                  // 但仍是「不到 ¥0.01」一档，具体次数看当年目标年份。
                  syncModeTip("syncModeCalendar"),
                  calendar.fetchedAt > 0
                    ? null
                    : jsx.jsx("span", {
                        className: "balance-settings__hint-warn",
                        children: t("⚠️ 还没同步过，先用内置日历"),
                      }),
                ],
              }),
              jsx.jsxs("div", {
                className: "balance-settings__calendar",
                children: [
                  modeMini("syncModeCalendar"),
                  jsx.jsx("span", {
                    className:
                      "balance-settings__calendar-note" +
                      (calendarSync.kind === "error"
                        ? " balance-settings__calendar-note--error"
                        : calendarSync.kind === "ok"
                          ? " balance-settings__calendar-note--ok"
                          : calendar.fetchedAt > 0
                            ? ""
                            : " balance-settings__calendar-note--warn"),
                    children: calendarSummary,
                  }),
                  jsx.jsx("button", {
                    type: "button",
                    className: "balance-settings__btn balance-settings__btn--primary",
                    onClick: onSyncCalendar,
                    disabled: calendarBusy,
                    children: calendarBusy ? t("同步中…") : t("立即同步"),
                  }),
                ],
              }),
              // ⚠️ 第 5 个参数是 extra（行内、说明文字与控件之间），第 6 个才是 below。
              // 2026-11-27 这里少写了一个 null，进度条落到 extra 位 → 它带着 flex:1 0 100%
              // 把整行占满，左边「法定节假日」被压成一列竖排单字（用户截图就是这个）。
              // 现在显式占住 extra（null），进度条走 below，在整行**下面**独立一行。
              null,
              // 进度条已经搬进弹窗（2026-11-27 用户：「原先的进度条移到弹窗里」），
              // 这行下面不再常驻任何东西 —— below 位留 null，行高与原来一致。
              null,
            ),
          ]),
          // ⚠️ 这里原来有第 4 个参数（group-note），一条覆盖两行的「两行都走模型…」。
          // 2026-11-27 用户：「把这个整体的提示撤了 设置成每项的提示」—— 已拆进上面两行的
          // hint（见 syncModeTip）。**别再往 sync 组加组级提示**：哪一行花不花钱是行自己的事，
          // 组级那一句在只有一行走模型时还得绕个弯说「另一行不花钱」。

          // 语言放在最前：它是唯一一个「改完之后整个界面都变」的项，
          // 藏在一堆余额设置中间会让人找不到。
          group("general", t("通用"), [
            choiceRow("language", t("界面语言"), t("跟随系统语言；也可以强制中文或英文。改完立即生效，不需要重启。"), [
              { value: "auto", label: t("跟随系统") },
              { value: "zh", label: t("简体中文") },
              { value: "en", label: t("英文") },
            ]),
          ]),

          group("balance", t("余额"), [
            numberRow("refreshIntervalSec", t("余额刷新间隔"), t("轮询间隔；对话产生新消耗时也会顺带刷新。"), 5, 3600, t("秒")),
            numberRow("lowBalanceThreshold", t("低余额警示阈值"), t("余额低于该值时金额转为琥珀色。"), 0, 100000, t("元")),
            // 「API Key」输入框已按用户要求撤掉（2026-11-27：「这个选项删除 不需要了」）。
            // 服务端的 apiKey 字段与回退链路一律不动：已保存过的值仍能用于
            // 「官方账号读不到余额」的兜底，只是不再在界面上暴露与编辑。
          ]),

          // 侧边栏那排：全是「展开侧边栏后长什么样」，和对话区无关，所以和下面拆开
          group("sidebar", t("侧边栏"), [
            toggleRow("showBalanceRow", t("侧边栏余额行"), t("展开侧边栏时底部紧挨设置齿轮的那一行。")),
            choiceRow("footerStyle", t("余额行样式"), t("新版：上方一行文字信息 + 扁刻度条；旧版：钱包图标 + 「余额」 + 金额的纯文字行。"), [
              { value: "timeline", label: t("新版") },
              { value: "classic", label: t("旧版") },
            ]),
            toggleRow(
              "showSidebarEntry",
              t("侧边栏显示本插件"),
              t("在左侧导航栏底部（插件 / 自动化任务 那一组）加一个「余额与用量」入口，点开是本页。关掉之后要再打开，走侧边栏「插件」→ balance-dsh。改这一项需刷新页面。"),
              (next) => {
                patch("showSidebarEntry", next);
                if (next === false) setSidebarTip(true);
              },
            ),
            // 这两项各只属于一种样式，按当前选择出现：
            //   浪潮 = 新版独有（旧版刷新走「刷新中…」文字，没有白条可关）
            //   时段标签 = 新版不可关闭（刻度条是新版的结构主体），只有旧版才允许收成纯金额
            value.footerStyle === "timeline"
              ? toggleRow("refreshWave", t("右键刷新浪潮"), t("右键余额时，金额会被一道白光从左往右擦出来（和输入区「本会话消耗」同一个动效）。"))
              : null,
            value.footerStyle === "classic"
              ? toggleRow("showPeriodLabel", t("高峰 / 空闲标签"), t("旧版余额行里「金额 • 时段」的时段部分；关掉后只留金额。"))
              : null,
          ]),

          // 对话区那排：消耗浮窗、它的加载动效、以及收起侧边栏后那颗圆钮
          group("conversation", t("对话界面"), [
            toggleRow("showUsagePill", t("会话消耗行"), t("对话界面右下角的小浮窗：一行两列（「本会话消耗估算」+ 金额），点开是明细浮层。")),
            // 两种加载动效互斥，用分段按钮选（和「余额行外观」同一个控件，视觉一致）。
            // 选项文字用「样式1 / 样式2」而不是效果名，所以旁边直接播一个真预览 ——
            // 用户不用读描述、看动画就知道选的是哪个（2026-10-31 要求「在介绍栏预览给用户看」）。
            // 预览**只画当前选中的那一个**（第十三轮：「只预览当前选择的样式」），节点跟着 value 走。
            choiceRow("usageLoadingStyle", t("消耗行加载动效"), t("等对话用量时显示什么。"), [
              { value: "wipe", label: t("样式1") },
              { value: "text", label: t("样式2") },
            ], jsx.jsx("div", {
              className: "balance-settings__preview",
              "aria-hidden": "true",
              children: jsx.jsxs("div", {
                className: "balance-settings__preview-item",
                children: [
                  jsx.jsx("span", {
                    className: "balance-settings__preview-tag",
                    children: value.usageLoadingStyle === "text" ? t("样式2") : t("样式1"),
                  }),
                  jsx.jsxs("span", {
                    className: "balance-settings__preview-stage",
                    children: [
                      jsx.jsx("span", {
                        className: "balance-settings__preview-text",
                        // 与真实浮窗同一个文案（2026-11-02 第十一轮定稿：「本会话消耗估算」，
                        // 因为这轮把 ≈ 撤了，估算语义只能由文字说明）
                        children: t("本会话消耗估算"),
                      }),
                      value.usageLoadingStyle === "text"
                        ? jsx.jsxs("span", {
                          className: "balance-usage-calc",
                          children: [
                            t("计算中"),
                            jsx.jsx("span", {
                              className: "balance-usage-calc__dots",
                              "aria-hidden": "true",
                              children: [0, 1, 2].map((i) => jsx.jsx("span", { className: "balance-usage-calc__dot", children: "." }, i)),
                            }, "dots"),
                          ],
                        })
                        : jsx.jsx("span", {
                          className: "balance-usage-mist",
                          children: ORB_INDICES.map((i) => jsx.jsx("span", { key: "orb-" + i, className: "balance-usage-mist__orb" })),
                        }),
                    ],
                  }),
                ],
              }, "p-cur"),
            })),

            // 收起侧边栏后那颗悬浮圆钮 —— 它出现在对话区左下角，属于这一组
            toggleRow("showFab", t("显示圆钮"), t("收起侧边栏时左下角的悬浮圆形余额。")),
            numberRow("fabSize", t("圆钮直径"), t("圆钮大小；圆内字号按比例缩放。"), 32, 120, "px"),
            numberRow("fabLeft", t("圆钮距左缘"), t("数值越大越靠右；收起态卡片左下角等距，所以它同时也是距底边的距离。"), 0, 600, "px"),
          ]),

          // 这四个都是「扫描多少 / 记多少」的性能旋钮，和界面无关，单独一组
          group("stats", t("性能与缓存"), [
            numberRow("todaySessionLimit", t("今日消耗扫描上限"), t("启动时最多统计今天动过的多少个会话（多开对话、多跑子代理时调大，越大越全也可能越慢）。"), 10, 2000, t("个")),
            numberRow("statsSessionLimit", t("扫描会话数上限"), t("统计面板最多回看多少个历史会话（越大越慢）。"), 10, 2000, t("个")),
            numberRow("statsCacheSec", t("统计缓存时长"), t("统计结果缓存多久；0 = 每次重新扫描。"), 0, 3600, t("秒")),
            numberRow(
              "aggCacheMax",
              t("聚合缓存条数上限"),
              t("最多记住多少个会话算过的结果。超过就从最旧的开始丢 —— 丢掉的不会丢数据，只是下次打开那个会话要重算一遍。会话多、把上面两个上限调大的人可以调高。"),
              100,
              5000,
              t("条"),
            ),
          ]),

          // 数据诊断排在最后：它是排障入口，不是日常设置，出问题时往下翻一屏就能找到，
          // 平时不占视线。只读，不写任何设置。
          group("diag", t("数据诊断"), [

            row(
              "diag",
              t("生成诊断报告"),
              // 2026-11-09 用户：「把这段指令放在诊断按钮的说明里面」—— 命令和按钮同源，
              // 说明里直接把指令写出来，用户看到这一行就知道会话里也能调。
              t("把余额、今日消耗的可信度、会话读取状态、浮窗定位原样列成一张表；数字不对劲时点一下，复制出来就能直接发给别人看。只读取，不改任何设置。会话里也可以直接发 /balance-dsh-diag，那条会带上本会话明细。"),
              jsx.jsxs("div", {
                className: "balance-settings__diag-btns",
                children: [
                  jsx.jsx("button", {
                    type: "button",
                    className: "balance-settings__btn",
                    onClick: onRunDiag,
                    disabled: diagReport.kind === "loading",
                    children:
                      diagReport.kind === "loading"
                        ? t("读取中…")
                        : diagReport.kind === "idle"
                          ? t("数据诊断")
                          : t("重新诊断"),
                  }),
                  // 只有查出问题时才出现「修复」—— 一切正常时多一个按钮只会让人以为还有事没做
                  diagReport.kind === "warn"
                    ? jsx.jsx("button", {
                        type: "button",
                        className: "balance-settings__btn",
                        onClick: onFixDiag,
                        disabled: diagFix.kind === "running",
                        children: diagFix.kind === "running" ? t("修复中…") : t("修复"),
                      })
                    : null,
                  diagReport.text
                    ? jsx.jsx("button", {
                        type: "button",
                        className: "balance-settings__btn",
                        onClick: onCopyDiag,
                        children: diagCopied ? t("已复制") : t("复制"),
                      })
                    : null,
                ],
              }),
            ),
            // 修完说清楚做了什么、还剩什么 —— 只报「成功」而不提剩余问题等于骗人
            diagFix.note
              ? jsx.jsx("div", {
                  className:
                    "balance-settings__diag-fix" +
                    (diagFix.kind === "failed" || diagFix.kind === "partial"
                      ? " balance-settings__diag-fix--warn"
                      : " balance-settings__diag-fix--ok"),
                  children: diagFix.note,
                })
              : null,
            diagReport.text
              ? jsx.jsx("pre", {
                  // 只给「结论 + ✗ / ! 那几行」上色，其余走正文色。
                  // 整块变红（旧的 --error）会让人以为满屏都是故障。
                  className: "balance-settings__diag",
                  children: diagReport.kind === "error"
                    ? diagReport.text
                    : diagReport.text.split("\n").map((line, i, all) => {
                        const cls = diagLineClass(line);
                        return [
                          cls === ""
                            ? line
                            : jsx.jsx("span", { className: cls, children: line }),
                          i === all.length - 1 ? "" : "\n",
                        ];
                      }),
                })
              : null,
          ]),

          jsx.jsxs("div", {
            className: "balance-settings__actions",
            children: [
              jsx.jsx("span", {
                className: "balance-settings__status" +
                  (status.kind === "error" ? " balance-settings__status--error" : status.kind === "ok" ? " balance-settings__status--ok" : ""),
                children: saving ? t("保存中…") : status.text,
              }),
              jsx.jsx("button", {
                type: "button",
                className: "balance-settings__btn",
                onClick: () => setResetAsk(true),
                disabled: saving,
                children: t("恢复默认"),
              }),
            ],
          }),
            ],
          }) : null,

          // 「恢复默认」的二次确认（2026-12-02 用户：「二次确认用弹窗显示」）。
          // 和下面的同步弹窗同一层、同一个壳，不再是页底原地换按钮。
          jsx.jsx(ConfirmDialog, {
            open: resetAsk,
            title: t("恢复默认"),
            message: t("这项操作会把全部设置恢复成出厂值，包括轮询间隔、各项阈值、显示开关和界面语言，且无法撤销。"),
            confirmLabel: t("确认恢复"),
            cancelLabel: t("取消"),
            onCancel: () => setResetAsk(false),
            onConfirm: doReset,
          }),

          // 价格同步：进度 → 结果**同一张窗**（2026-11-27 用户：「两个同步的弹窗用一个窗口
          // 不要加载完就换窗口」）。原来进度走自绘窗、结果走 primitives.Modal，同步一结束
          // 就是关一张开一张，壳不同、位置不同、大小不同。现在 kind 一变只换**壳里的内容**。
          // ⚠️ open 必须写成「弹窗开关 && 不是 idle」—— 结果阶段把它关掉就又是换窗口了。
          // 抓官网 + 解析没有分阶段进度，所以只有一条扫描轨道（indeterminate），绝不写假百分比。
          jsx.jsx(SyncProgressDialog, {
            open: pricingModal && pricingSync.kind !== "idle",
            phase: pricingSync.kind === "syncing" ? "running" : "result",
            title:
              pricingSync.kind === "syncing"
                ? t("正在同步模型价格")
                : pricingSync.kind === "ok"
                  ? t("价格与时段已同步")
                  : t("价格同步没成功"),
            label: pricingSync.text || t("正在抓官网并解析…"),
            indeterminate: true,
            note: syncLeaveNote(value.syncModePricing === "free"),
            onClose: () => setPricingModal(false),
            children:
              pricingSync.kind === "error"
                ? jsx.jsxs("div", {
                    className: "balance-settings__sync",
                    children: [
                      jsx.jsx("div", {
                        className: "balance-settings__sync-note",
                        style: { marginTop: 0 },
                        children: pricingSync.error || t("同步失败"),
                      }),
                      pricingSync.hint
                        ? jsx.jsx("div", { className: "balance-settings__sync-note", children: pricingSync.hint })
                        : null,
                    ],
                  })
                : jsx.jsxs("div", {
                    className: "balance-settings__sync",
                    children: [
                      jsx.jsxs("div", {
                        className: "balance-settings__sync-grid",
                        children: [
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("高峰时段") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: (pricingSync.parsed?.peakWindowsText ?? "—") + t("（工作日北京时间）") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("高峰倍率") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: "×" + (pricingSync.parsed?.peakMultiplier ?? "—") + t("（高峰价 = 空闲价 × 倍率）") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("flash 输入") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: t("未命中 ¥") + (pricingSync.parsed?.priceFlash?.inputCnyPerMillion ?? "—") + t(" · 命中 ¥") + (pricingSync.parsed?.priceFlash?.cacheReadCnyPerMillion ?? "—") + t(" / 百万 tokens") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("flash 输出") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: "¥" + (pricingSync.parsed?.priceFlash?.outputCnyPerMillion ?? "—") + t(" / 百万 tokens") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("pro 输入") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: t("未命中 ¥") + (pricingSync.parsed?.pricePro?.inputCnyPerMillion ?? "—") + t(" · 命中 ¥") + (pricingSync.parsed?.pricePro?.cacheReadCnyPerMillion ?? "—") + t(" / 百万 tokens") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("pro 输出") }),
                          jsx.jsx("span", { className: "balance-settings__sync-val", children: "¥" + (pricingSync.parsed?.pricePro?.outputCnyPerMillion ?? "—") + t(" / 百万 tokens") }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("解析方式") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val" + (pricingSync.how === "model" ? " balance-settings__sync-val--warn" : ""),
                            children:
                              pricingSync.how === "model"
                                ? [
                                    t("模型解析"),
                                    // 模型名单独一块、独占一行：整串 "deepseek-official/deepseek-v4-flash"
                                    // 太长，跟着「模型解析」挤会从 "v4-" 后面硬断成两截。
                                    jsx.jsx("span", { className: "balance-settings__sync-sub", children: "（" + (pricingSync.model || t("未知模型")) + "）" }, "model"),
                                  ]
                                : t("本地正则解析（免费模式，未消耗 token）"),
                          }),
                          // 选了模型却没走成 —— 把服务端给的原因原样摆出来，别让人对着「没走模型」猜
                          pricingSync.how !== "model" && pricingSync.modelSkipReason
                            ? jsx.jsxs("div", {
                                style: { display: "contents" },
                                children: [
                                  jsx.jsx("span", { className: "balance-settings__sync-key", children: t("模型没跑成") }),
                                  jsx.jsx("span", {
                                    className: "balance-settings__sync-val balance-settings__sync-val--warn",
                                    style: { wordBreak: "break-all", lineHeight: "17px" },
                                    children: pricingSync.modelSkipReason,
                                  }),
                                ],
                              })
                            : null,
                          pricingSync.how !== "model" && pricingSync.modelSkipReason !== "" && pricingSync.chunkShape
                            ? jsx.jsxs("div", {
                                style: { display: "contents" },
                                children: [
                                  jsx.jsx("span", { className: "balance-settings__sync-key", children: t("流结构") }),
                                  jsx.jsx("span", {
                                    className: "balance-settings__sync-val",
                                    style: { wordBreak: "break-all", lineHeight: "16px", fontSize: "10.5px" },
                                    children: pricingSync.chunkShape,
                                  }),
                                ],
                              })
                            : null,
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("本次消耗") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val" + (pricingSync.usage ? " balance-settings__sync-val--cost" : ""),
                            children: syncCostText(pricingSync.usage),
                          }),
                        ],
                      }),
                      jsx.jsx("div", {
                        className: "balance-settings__sync-note",
                        children: t("已写入本地配置，升级插件不会覆盖。这些是目录价，展示时按上面倍率区分高峰 / 空闲。"),
                      }),
                    ],
                  }),
          }),

          // 节假日同步：进度 → 结果**同一张窗**（2026-11-27 用户：「两个同步的弹窗用一个窗口
          // 不要加载完就换窗口」）。原来进度走自绘、成功 / 失败各走一张官方 Modal，同步一结束
          // 就是关一张开一张。现在 kind 一变只换壳里的内容：标题、正文、按钮文案。
          // ⚠️ open 必须写成「弹窗开关 && 不是 idle」—— 结果阶段关掉就又变成换窗口了。
          jsx.jsx(SyncProgressDialog, {
            open: calendarModal && calendarSync.kind !== "idle",
            phase: calendarSync.kind === "syncing" ? "running" : "result",
            // 标题必须反映真实结果：只要还有年份没拿到（failedYears），就不能写「已同步」——
            // 2026-11-26 用户看到「已同步」同时看到「模型没跑成」，两句互相打脸。
            title:
              calendarSync.kind === "syncing"
                ? t("正在同步法定节假日")
                : calendarSync.kind === "error"
                  ? t("节假日同步没成功")
                  : (Array.isArray(calendarSync.result?.failedYears) && calendarSync.result.failedYears.length > 0)
                    ? t("法定节假日部分同步")
                    : t("法定节假日已同步"),
            label: calendarProgressText,
            pct: calendarProgressPctVal,
            note: syncLeaveNote(value.syncModeCalendar === "free"),
            onClose: () => setCalendarModal(false),
            children:
              calendarSync.kind === "error"
                ? jsx.jsxs("div", {
                    className: "balance-settings__sync-grid",
                    children: [
                      jsx.jsx("span", { className: "balance-settings__sync-key", children: t("结果") }),
                      jsx.jsx("span", { className: "balance-settings__sync-val balance-settings__sync-val--warn", children: calendarSync.text || t("同步失败") }),
                      ...(calendarSyncResult?.modelSkipReason
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("模型没跑成") }),
                            jsx.jsx("span", {
                              className: "balance-settings__sync-val balance-settings__sync-val--warn",
                              style: { wordBreak: "break-all", lineHeight: "17px" },
                              children: calendarSyncResult.modelSkipReason,
                            }),
                          ]
                        : []),
                      ...(calendarSyncResult?.chunkCount != null
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("收到 chunk") }),
                            jsx.jsx("span", { className: "balance-settings__sync-val", children: String(calendarSyncResult.chunkCount) }),
                          ]
                        : []),
                      ...(calendarSyncResult?.chunkShape
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("流结构") }),
                            jsx.jsx("span", {
                              className: "balance-settings__sync-val",
                              style: { wordBreak: "break-all", lineHeight: "16px", fontSize: "10.5px" },
                              children: calendarSyncResult.chunkShape,
                            }),
                          ]
                        : []),
                      ...(calendarSyncResult?.candidates
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("候选模型") }),
                            jsx.jsx("span", {
                              className: "balance-settings__sync-val",
                              style: { wordBreak: "break-all", lineHeight: "16px", fontSize: "10.5px" },
                              children: calendarSyncResult.candidates,
                            }),
                          ]
                        : []),
                      ...(calendarSyncResult?.modelListRaw
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("模型列表") }),
                            jsx.jsx("span", {
                              className: "balance-settings__sync-val",
                              style: { wordBreak: "break-all", lineHeight: "15px", fontSize: "10px" },
                              children: calendarSyncResult.modelListRaw,
                            }),
                          ]
                        : []),
                      ...(Array.isArray(calendarSyncResult?.failedYears) && calendarSyncResult.failedYears.length > 0
                        ? [
                            jsx.jsx("span", { className: "balance-settings__sync-key", children: t("失败年份") }),
                            jsx.jsx("span", { className: "balance-settings__sync-val", children: calendarSyncResult.failedYears.join(" / ") }),
                          ]
                        : []),
                    ],
                  })
                : jsx.jsxs("div", {
                    className: "balance-settings__sync",
                    children: [
                      jsx.jsxs("div", {
                        className: "balance-settings__sync-grid",
                        children: [
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("同步年份") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val",
                            children: Array.isArray(calendarSync.result?.years) && calendarSync.result.years.length > 0
                              ? calendarSync.result.years.join(" / ")
                              : t("没有变化"),
                          }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("新增天数") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val",
                            children: Number(calendarSync.result?.added ?? 0) > 0
                              ? calendarSync.result.added + t(" 天")
                              : t("0 天（已是最新）"),
                          }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("日历总量") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val",
                            children: (calendar.count ?? 0) + t(" 天")
                              + (Array.isArray(calendar.missing) && calendar.missing.length > 0
                                ? "（" + calendar.missing.join(" / ") + t(" 待公布）")
                                : ""),
                          }),
                          // 失败年份要进弹窗：光有「模型没跑成」看不出是哪一年没拿到。
                          ...(Array.isArray(calendarSync.result?.failedYears) && calendarSync.result.failedYears.length > 0
                            ? [
                                jsx.jsx("span", { className: "balance-settings__sync-key", children: t("失败年份") }),
                                jsx.jsx("span", {
                                  className: "balance-settings__sync-val balance-settings__sync-val--warn",
                                  children: calendarSync.result.failedYears.join(" / ") + t("（沿用本地数据）"),
                                }),
                              ]
                            : []),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("数据来源") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val",
                            children: calendarSync.result?.usage
                              ? t("模型搜索国务院公告")
                              : t("没走模型（取的是第三方 JSON，未消耗 token）"),
                          }),
                          // 「数据来源」说的是材料从哪来，「解析方式」说的是谁把材料变成日期 ——
                          // 两件事，原来只写了前一半，用户对着弹窗问「怎么假期同步没有显示解析方式」
                          // （2026-11-27）。模型名由服务端 calendarStatus() 的 `model` 带回来，
                          // 走免费模式时是空串 → 显示内置规则。
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("解析方式") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val" + (calendarSync.result?.usage ? " balance-settings__sync-val--warn" : ""),
                            children: calendarSync.result?.usage
                              ? [
                                  t("模型解析"),
                                  // 同价格那边：模型名单独占一行，整串跟着「模型解析」会从 "v4-" 后面硬断
                                  jsx.jsx("span", { className: "balance-settings__sync-sub", children: "（" + (calendarSync.result?.model || t("未知模型")) + "）" }, "model"),
                                ]
                              : t("内置规则（未走模型，未消耗 token）"),
                          }),
                          jsx.jsx("span", { className: "balance-settings__sync-key", children: t("本次消耗") }),
                          jsx.jsx("span", {
                            className: "balance-settings__sync-val" + (calendarSync.result?.usage ? " balance-settings__sync-val--cost" : ""),
                            children: syncCostText(calendarSync.result?.usage),
                          }),
                          // 选了模型却没花钱，一定有个原因 —— 别让用户对着「未消耗 token」猜。
                          // 用数组展开而不是 Fragment：项目的 jsx 工厂里没有 Fragment，别赌。
                          ...(calendarSync.result?.modelSkipReason
                            ? [
                                jsx.jsx("span", { className: "balance-settings__sync-key", children: t("模型没跑成") }),
                                jsx.jsx("span", {
                                  className: "balance-settings__sync-val balance-settings__sync-val--warn",
                                  style: { wordBreak: "break-all", lineHeight: "17px" },
                                  children: calendarSync.result.modelSkipReason,
                                }),
                              ]
                            : []),
                        ],
                      }),
                      jsx.jsx("div", {
                        className: "balance-settings__sync-note",
                        children: t("法定节假日全天按空闲价计费，调休上班的周末同样按空闲。已写入本地配置，升级插件不会覆盖。"),
                      }),
                    ],
                  }),
          }),

          // 关掉侧边栏入口后的提醒：直接用 DSH 官方 Modal 渲染。
          tipModal && sidebarTip
            ? jsx.jsx(tipModal, {
                open: true,
                title: t("已关闭侧边栏入口"),
                closeLabel: t("关闭"),
                onClose: tipClose,
                footer: tipFooter,
                children: jsx.jsx("p", {
                  className: "balance-tip-body",
                  children:
                    t("之后想再打开，去侧边栏「插件」→ balance-dsh，就能回到这个设置页，")
                    + t("把「侧边栏显示本插件」重新打开。刷新页面后生效。"),
                }),
              })
            : null,
        ],
      });
    }

    // ─── 插件主体 ───────────────────────────────────────────────────────────
    // ⚠️ 只 inject slots。`sessions` 是**可选**服务，只用来解析当前会话的模型
    // （取不到就退回服务端 detectModel / 默认 flash 价），把它写进 inject 意味着
    // DSH 哪天不再提供它，整个 apply 会被跳过 —— 5 个 slot 全部不注册、界面静默消失，
    // 而这个插件已经因为 DSH 内部 API 变动崩过多次（见 AGENTS 铁律 4：
    // 可选服务用 ctx.get() 拿，不要放进 inject）。改成运行时探测，缺了只降级模型解析。
    const inject = ["slots"];

    function apply(ctx) {
      // 余额显示：展开态底部胶囊（order 20 排在市场 10 之后、紧挨设置）；收起态悬浮 FAB
      // 布局：footerActions 开了 flex-wrap，.balance-footer 占满一整行（flex:1 1 100%），
      // 所以别的插件也占这一行时会被挤到下一行，两边都不裁字（见 .balance-footer 那段注释）。
      ctx.slots.inject("sidebar.footer.action", () =>
        ctx.slots.register(
          {
            name: "sidebar.footer.action",
            id: "balance",
            order: 20,
          },
          BalanceFooter,
        ),
      );

      // 对话统计区（对话框下方）的会话消耗行
      // ⚠️ conversation.composer.bar 的注册已撤除（2026-10-31）。
      // 试过把收起态余额塞进 composer 内部（「红圈是在聊天框里面」），但注册后
      // 侧栏余额行和消耗行**同时消失**，整个插件看起来没加载。DSH 的这个 slot
      // 名即使存在也不接受这种用法，且 slots.register 静默失败、无日志可查。
      // 收起态继续用矩阵浮层（bottom 已抬到 140px，不会压 composer）。
      ctx.slots.inject("conversation.composer.dock", () =>
        ctx.slots.register(
          {
            name: "conversation.composer.dock",
            id: "balance-usage",
            order: 30,
          },
          UsageCostLine,
        ),
      );

      // 左侧导航栏面板入口（1.3.2）：
      //   sidebar.panellist = 列表型 slot，DSH 拿 options.id / options.label / options.order
      //                       生成「图标 + 文字」那一行（插件 / 自动化任务 / Purge / 更多 同一组），
      //                       slot 本体只负责画图标 —— ownerProps 是 {size, active}（0.3.0 起，
      //                       早先是 {wide}），size 由 DSH 给，见 BalancePanelIcon 的默认 16。
      //   点击后 DSH 调 layout.selectPanel(id)，主区域用 keyed slot "main" 按 activePanelId 取内容，
      //   所以再注册一个 key 同名的 main 条目就是点开后的页面。
      // 开关「侧边栏显示本插件」要**立刻**生效，不能等刷新：
      //   拿到 disposer 就把它注销掉（整行消失），拿不到就退回组件内 return null（图标消失）。
      //   注意别在 inject 回调里按当时的缓存值提前 return —— 那时 fetchSettingsOnce 还没回来，
      //   settingsCache 永远是默认值 true，开关会看起来完全没反应。
      ctx.slots.inject("sidebar.panellist", () => {
        let dispose = null;
        let registered = false;
        // ⚠️ label 传 **thunk**：DSH 0.3.0 起类型是 `string | (() => string)`，每次投影重读。
        // 原来传字符串时，语言一换这一行就永远停在注册时的语言（2026-12-02 用户：
        // 「好多地方还是中文」，截图里侧边栏仍是「余额与用量」而面板标题已经是英文），
        // 只能销毁再重注册去刷新它 —— 而重注册撞 id 会被 DSH 静默丢弃。改 thunk 之后这两件事都消失。
        const syncEntry = () => {
          const want = settingsCache.value.showSidebarEntry !== false;
          if (want && !registered) {
            const result = ctx.slots.register(
              {
                name: "sidebar.panellist",
                id: "balance",
                order: 30,
                label: () => t("余额与用量"),
              },
              BalancePanelIcon,
            );
            registered = true;
            dispose = typeof result === "function" ? result : null;
            return;
          }
          if (!want && registered && dispose) {
            try {
              dispose();
            } catch {
              // 释放失败就保持原状：状态不变，免得下一拍重复注册撞 id（DSH 会静默丢弃）
              return;
            }
            registered = false;
            dispose = null;
          }
        };
        syncEntry();
        settingsListeners.add(syncEntry);
        return () => {
          settingsListeners.delete(syncEntry);
          if (dispose) {
            try {
              dispose();
            } catch {
              /* 释放失败不影响卸载 */
            }
            dispose = null;
            registered = false;
          }
        };
      });
      // 启动检查更新：等 UI 先跑起来再查（2.5s），别跟首屏抢网络。
      // 每次页面加载 = 每次打开 DeepSeek Harness，符合「每次打开都检查一次」。
      // 节假日数据：跟更新检查一样是「后台补一次」，但更早 —— 峰谷标签一上来就该是准的。
      void fetchCalendarStatus();
      if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
        window.setTimeout(() => {
          void checkUpdateOnStartup();
        }, 2500);
      }

      ctx.slots.inject("main", () =>
        ctx.slots.register(
          {
            name: "main",
            key: "balance",
          },
          BalancePanelPage,
        ),
      );

      // DSH「插件」页 → 点 balance-dsh → 详情页里的配置卡片。
      // slot 契约：plugins.bundle.config 是 keyed 类型，key 必须是 **bundle 的包名**
      // （本插件 = "balance-dsh"），DSH 的插件管理页按这个 key 派发。
      // 该 slot 由 dsh-client-ui-plugin-manager 声明（页面没打开时不存在），但
      // slots.inject 是惰性的——slot 出现时才回调，所以这里直接注册即可。
      // 旧版 DSH 没有这个 slot 时 inject 静默无效，不影响其余功能。
      ctx.slots.inject("plugins.bundle.config", () =>
        ctx.slots.register(
          {
            name: "plugins.bundle.config",
            key: "balance-dsh",
          },
          BalanceSettingsCard,
        ),
      );
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
