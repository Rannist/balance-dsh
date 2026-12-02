# balance-dsh

[中文](README.md) | [English](README.en.md)

A DeepSeek Harness plugin that shows your DeepSeek account balance and the token / cost usage of the current session, straight in the web UI.

> **DeepSeek only — other model providers are not supported.**
> The balance comes from the official DeepSeek account (falling back to a DeepSeek API key when you are not signed in). Costs are estimated from DeepSeek's official price list, and model detection recognises DeepSeek model names only. If you drive DeepSeek Harness through another vendor or a self-hosted service (OpenAI, Claude, a local model, …), this plugin will **not** produce correct balance or cost figures: the balance shows as unavailable and the model falls back to Flash pricing. Treat the numbers as indicative only.

Latest version on [npm](https://www.npmjs.com/package/balance-dsh); once installed you can also check for and apply updates from the plugin's settings card.

## Features

### Sidebar balance row

When the sidebar is expanded, the row sits at the bottom, right next to the settings gear. Two styles are switchable in the settings UI:

- **New (default)**: one line of text on top, one flat gauge bar underneath.
  - The text has two parts: `Today ¥21.42` (cost accumulated today) and `Off-peak 3h57m left` (the current period plus how long until it flips — red during peak, green during off-peak).
  - The gauge covers a **whole day**: coloured segments mark which parts of the day are peak and which are off-peak, and a pointer shows "where in today we are right now", advancing one notch per minute. On a date change, or after syncing new holiday data, the colour distribution cross-fades.
  - **When the sidebar is dragged narrow and one line no longer fits, it becomes three lines** — `Today ¥21.42` / `Off-peak 3h57m left` / the gauge — all centred. It never collapses into an ellipsis and never pushes the settings gear out of alignment.
  - Both the "Today" amount and the "Off-peak / Peak" segment **slide** into place instead of jumping: going from `10h55m left` to `10h54m left`, you can see it move.
- **Classic**: a plain text row of wallet icon + `Balance` + amount (with currency unit), optionally with a period label on the right.

The amount is coloured by balance state: comfortable in the theme green, below the threshold (10 CNY by default) in amber, and once the balance is exhausted the whole amount pill turns into a red **"Top up"** button that takes you straight to the top-up page. When the amount changes, only the digits that changed roll — the block never flashes as a whole.

### Collapsed floating button

When the sidebar is collapsed, the balance becomes a **circular** floating button in the bottom-left corner (liquid-glass look, `¥amount` inside, "Top up" when the balance is exhausted). Both the diameter and the distance from the left edge are configurable.

It is pinned to the **bottom-left corner, with the same gap from the bottom edge as from the left**, and it is **not aligned to the chat box** — resizing the window, or gaining or losing a line above the composer, leaves it exactly where it is.

### Refreshing

- Refreshes automatically every **60 seconds** by default; the interval is configurable (5–3600 s).
- A refresh also happens whenever the conversation produces new usage.
- **Right-click** any balance element to refresh immediately (debounced, so repeated clicks do not hammer the API).

### Background cost

The plugin runs in the **same process** as your conversation, so it is deliberately split into three tiers and does essentially nothing while idle:

| State | What the plugin does every 6 s | Measured cost |
|---|---|---|
| No conversation running | Reads only the **mtime** of each session file under `sessions/` — no decompression, no content | ~10 ms |
| A conversation is running | Adds one "today's usage" recomputation (reads the in-memory events of the current conversation, no disk decompression) | ~150–200 ms |
| Conversation just ended / switched | As above, plus one read of that session | see below |

- **Today's recomputation is throttled to 20 s**: even if you spam the refresh button, it is not recomputed on every request.
- **The session file currently being written is not re-read repeatedly**: it is skipped as long as its mtime has not changed.
- A very large historical session (tens of MB) incurs a one-off cost of about one second the first time it is read; afterwards it is skipped by mtime.

If it still feels sluggish, turn "today's usage" off in the settings UI and the plugin is left with nothing but the balance query (one network request per 60 s).

### Balance and usage statistics

**Single-click the balance** to open a centred dialog (with a translucent blurred backdrop) showing:

- Account balance, billable tokens over the last 90 days, estimated cost, active days
- Token breakdown and cache hit rate
- Split by model (Flash / Pro) and by peak / off-peak
- Today / last 7 days / last 30 days, daily average and peak day
- A daily usage heat map

Click the backdrop, press `Esc`, or click the close button to dismiss it.

### Peak / off-peak billing

- Peak hours are **09:00–12:00 and 14:00–18:00 on weekdays (Beijing time)**.
- **Everything else is billed as off-peak**: weekends and Chinese public holidays, all day. **Weekends that are worked to make up for a holiday are still off-peak** — the official wording is "all other periods, including weekends and Chinese public holidays all day, are off-peak", with no exception for make-up workdays.
- Holiday and make-up-workday data is synced automatically from the State Council announcements (a public data source), with the current year's table bundled as an offline fallback, so **no yearly manual maintenance is needed**; the settings UI shows the last sync time and lets you trigger a sync immediately.
- Cost is calculated **precisely across period boundaries**: tokens in a peak window are charged at the peak price and tokens in an off-peak window at the list price, bucketed by each message's **event time** — the whole session is never estimated from "the current period".

### Session usage popover

A small card in the **bottom-right corner** of the conversation, two rows: `Session usage` on top, the amount underneath. No icon and no `≈` — the label itself already says it is an estimate.

- **Attached to the composer**: it sits at the composer's bottom-right corner. On a full-screen 4K window it follows the composer instead of being flung to the far right of the screen.
- **Rises out of the composer**: plays exactly once per page load, and switching conversations does not replay it.
- **Loading**: a layer of frosted-glass fog covers the amount; the moment the data arrives a highlight sweeps across and the digits appear with it. **Once per conversation** — later live updates only roll the digits and do not replay the animation.
- **When the history is long**: a small "History is long, one moment" bubble floats above the card and stays for at least one second, so a 1.05 s load does not flash and vanish.
- **Digits roll in place** — only the ones that changed.

**Click** it to expand the detail overlay: token usage, cache hit rate, model, peak / off-peak split, sub-agent usage, web search / fetch counts and cost, image count and estimated tokens.

### Very narrow windows

Below **860 px** of window width, the bottom-left button and the bottom-right usage popover **fade out** — near the minimum window size neither card covers any text. Widening past 860 px brings them back.

### Agent teams

When a team (Lead + teammates) is active in the session:

- The popover gains a small `Team N` chip, indicating that the amount is the total of **this session + N teammates** (teammate spend is already counted as sub-sessions).
- The detail overlay gains an "Agent team" block listing each teammate's `name · status` and `≈ ¥amount`, with the team total in the top-right corner.
- The team amount refreshes automatically while teammates work; it never sticks at a stale value.
- For a teammate forked from a parent session, the plugin counts only the usage it produced itself and never double-counts the parent's cost.

### Web search / fetch billed per call

Calls to `web_search` / `web_fetch` are counted. They have been billed per call since **2026-11-01 00:00 (Beijing)** (¥5 per thousand calls); earlier calls are labelled "free period". This cost is outside peak/off-peak pricing and is simply added on top.

### Image (vision) usage

When you send an image, DeepSeek converts it into tokens based on its dimensions and **bills those tokens together with text tokens** — there is no separate "image fee". In other words the image usage is already inside the input; what the plugin does is surface it. The detail overlay gains a line like:

```
Images    12 · about 4,300 tok · already counted in input
```

The token count is estimated with the same algorithm as the official documentation site's image token calculator, so it matches the official numbers. The same image is counted once, even when it appears in two events at the same time.

Note that **once an image is in the context, every later request re-counts it as input** (usually hitting the cache, at a much lower unit price). So "12 images · about X tok" describes the size of those images, not the accumulated cost they generate.

### Viewing official usage

Double-click the balance, or click "View official usage" / "Top up" in the statistics panel, and the official page opens in this order:

1. **The DeepSeek Harness built-in platform window** (preferred). It carries the platform's login credentials, so **you do not have to sign in again on the web**.
2. The in-app side-panel browser (when the built-in window is unavailable).
3. The system default browser (last resort).

The balance reset / top-up entry is the `top-up` page in that same window, and the two pages can be switched between directly.

### Settings card

Location: **"Plugins"** in the top-left of the main UI → click `balance-dsh` → the "Balance & usage" card. It contains:

- **Version and updates**: shows the current version; "Check for updates" reads the latest version number from npm (version only, no download). When a newer version exists the button becomes "New version X found — update?" in place, and only clicking "Update" downloads and overwrites the local plugin files (the old files are backed up to `~/.dsh/balance-update-backup/` first). **DeepSeek Harness must be restarted for the update to take effect.**
- **Check on startup**: every time DeepSeek Harness starts, one check runs shortly afterwards; when a newer version exists, a **"New version!"** chip appears next to the "Balance & usage" entry on the left. A failed or offline check stays completely silent.
- **Holiday data**: shows the sync state (days synced, last sync time, years not yet announced) and a "Sync now" button.
- **Sidebar entry toggle**: turning it off removes "Balance & usage" from the left navigation. At that moment an official notice dialog explains where to turn it back on.

The whole card collapses (click the title row to expand / collapse). **There is no save button** — changes save automatically after about 0.35 s and the bottom-left corner walks through "Editing… → Saving… → Saved". "Restore defaults" writes every default value back at once. Settings live in `balance-dsh.json` inside your `.dsh` directory.

### The `/balance-dsh-rannist` command

Type `/balance-dsh-rannist` in a conversation to query the balance breakdown and the current session's usage.

The author suffix is deliberate: DSH command names are globally unique, and generic names like `/balance` collide with other balance plugins (the first registration wins and the later command disappears entirely), so the full name is used with no alias. Note that DSH accepts **lowercase** command names only; uppercase is rejected at registration time.

### Data diagnostics

When a number looks wrong (today stuck at 0, session usage that does not add up, a popover in the wrong place), pull a live report from either entry point:

- **In a conversation**: type `/balance-dsh-diag` — it carries the current session, so this session's breakdown, sub-agents and team are all counted;
- **In the settings page**: Plugins → `balance-dsh` → "Data diagnostics" at the bottom → click "Data diagnostics". No session id is available there, and those items are marked as not part of the statistics.

Both produce the same content, and **the very first line is the conclusion** — you do not need to read the fields yourself, it tells you whether anything was found:

```
Verdict  FAIL 1  ·  WARN 1
  ✗ Balance unavailable: not signed in
  ! This session's usage is missing (session not in memory, or no events), amount shows ¥—
```

When everything is fine it is a single line: `Verdict  PASS   5 checks passed: balance / today / this session / popover / settings`.

**Only those lines are coloured**: the verdict line takes its colour from severity (red with an error, amber with warnings only, green when all good), the `✗` lines are red and the `!` lines amber, while the rest of the body keeps the normal colour — a wall of red would suggest everything is broken.

The checks cover: balance unavailable / today **really did** miss sessions / today's session list came back empty / this session's usage unreadable / DSH session service unavailable / popover misplaced / a scan limit or multiplier left at 0 in settings.

> **Today showing ¥0 is not itself an anomaly.** When no usage has happened yet, today's candidate sessions are naturally empty and the server flags `suspiciousEmpty` — that only means "nothing has happened today", not a fake 0. The diagnostics report a problem with today in two cases only: sessions were skipped to yield and not read (`skipped > 0`, where the total really is short), or the session list could not be produced at all (`emptyListing`, possibly because the DSH index is not ready). If nothing was spent today, it reports nothing at all.

The report is followed by the full picture: balance, today's trustworthiness, today's cache and on-disk snapshot, this session (amount, model, token breakdown, peak / off-peak split), sub-agents and team, the settings actually in effect, popover geometry, session read state, and **finally a raw response JSON** (up to 6000 characters) — anything the prose does not call out can be traced to a field there without opening a console. The settings page has a "Copy" button; paste the whole block.

When a problem is found, a **"Fix"** button appears next to it. It clears the parts that can recover on their own and recomputes:

- today's in-memory cache, retry count and "settled" marker (a fake 0 is pinned by exactly those);
- the balance is fetched again immediately;
- the popover re-measures its position;
- the server side clears today's cache once and aborts any in-flight recomputation.

It **does not touch your settings** (those are intentional values, not a fault) and **does not delete the on-disk snapshot** (a suspicious 0 cannot be persisted anyway, and the "only grow" protection guards the trustworthy one). After fixing, it runs the diagnostics again immediately and says honestly what is left: "Recovered", or further anomalies listed below — it never pretends to have fixed something because you clicked a button.

It is a read-only action: no settings are changed and no files are written. Field meanings and criteria are in the FAQ entry "Today keeps showing ¥0.00 and never moves" below.

## How the numbers are calculated

**Every amount the plugin shows is a local estimate, not a DeepSeek invoice.** For exact figures use "View official usage" to open the official page.

- The heat map aggregates the last 90 days of session token usage in Beijing time.
- Cost is estimated from each message's **actual model** and **peak / off-peak window**: peak tokens at the peak price, off-peak tokens at the list price.
- **Peak / off-peak attribution uses the request start time** (falling back to the message completion time when unavailable). **DeepSeek has not published whether a request spanning a boundary is billed from start or completion**, so this is a reasonable guess rather than an official rule; if they actually bill the generated portion piecewise, a boundary-crossing request really costs something between "all peak" and "all off-peak", and this plugin cannot produce that middle value under either convention. (The practical impact is small: requests average about 6 seconds and even long ones stay in the minutes, so hitting a boundary is very unlikely.)
- Other known sources of error: local token counts may differ from the official billing basis (system prompt and tool-call internals are unpublished); cache hits may be judged differently; prices must be updated in the plugin after an official repricing; models are inferred from switch points in the session, so different versions under the same name cannot be told apart.
- The peak multiplier is applied exactly once: peak buckets are multiplied, off-peak buckets keep the list price, and web tool fees never take a peak multiplier.
- **Image tokens are already included in the input** and the plugin never charges for them a second time (that would double the amount). "Images about X tok" in the details is the summed size of the images themselves, estimated with the official calculator; an image left in the context is re-counted as input on every turn, and that shows up under "cache read".
- To keep DeepSeek Harness responsive with many historical sessions, the statistics panel looks back over at most **80** sessions by default and today's usage scans **200** (today should be generous, history should be fast — the two limits are configurable independently); results are cached for 5 minutes so re-opening the panel does not re-request. **Both limits, the refresh interval and every display toggle are configurable in the settings UI.**
- **Today's usage skips re-reading files that have not changed**: after a session file is read once its mtime is remembered, and as long as not a single byte has been written it is never decompressed again — an unchanged file cannot contain new usage. As soon as a new event is written the mtime changes, the file is re-read on the next pass, and nothing is missed.
- The account balance is read from the **official DeepSeek Harness account** first (available as soon as you sign in, no API key needed), falling back to an API key. When neither is available you can still see local token and cost statistics; only the balance shows as unavailable.

## Installation

Prerequisite: DeepSeek Harness Desktop is installed and you know your profile directory (usually `C:\Users\<you>\.dsh\profiles\desktop\`).

### Option 1: install from npm (recommended)

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm add balance-dsh
```

### Option 2: install from a tarball

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm add "file:C:\path\to\balance-dsh-<version>.tgz"
```

### Option 3: install from GitHub

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
dsh plugin --profile desktop add github:Rannist/balance-dsh
```

> After an npm install the plugin ships its own `dsh.bundle.patch` (`cordis.patch.yml`), so it registers itself automatically and **you do not need to edit the profile's cordis.patch.yml by hand**. Manual registration is needed only for old tarballs or a hand-rolled install:

```yaml
# cordis.patch.yml in the profile directory (manual installs only)
- insert:
    - id: balance
      name: balance-dsh
```

### Where the balance comes from

**Official DeepSeek Harness Desktop**: after signing in to a DeepSeek account inside the app, the plugin **reads the official balance automatically with zero configuration**.

**Other environments** (or when you do not want to sign in): use an API key, one of three ways —

1. the `DEEPSEEK_API_KEY` environment variable, or
2. `config.apiKey` in the registration entry, or
3. `DEEPSEEK_API_KEY` in the Harness credential store.

### Restarting

Client-side UI changes take effect **on page refresh**; server-side logic (refresh interval, statistics range, API key, billing multiplier, …) requires **restarting DeepSeek Harness Desktop**.

## Configuration

### Visual settings (recommended)

**"Plugins"** in the top-left of the main UI → click `balance-dsh` → the "Balance & usage" card on the detail page. Groups, top to bottom:

| Group | What you can change |
|---|---|
| Version and updates | current version, check for updates, update in place |
| Official sync | sync method (model sync / free sync), prices and periods, public holidays (a dialog shows what was synced and what it cost) |
| Balance | balance refresh interval, low-balance warning threshold |
| Sidebar | balance row toggle, balance row style (new / classic), sidebar entry toggle, right-click refresh ripple, (classic only) peak / off-peak label toggle |
| Conversation UI | session usage row toggle, loading animation (style 1 highlight wipe / style 2 calculating), floating button toggle, button diameter, button distance from the left edge (which is also the distance from the bottom) |
| Performance and caching | today's scan limit, session scan limit, statistics cache duration, aggregate cache entry limit |
| Data diagnostics | generate a report, fix (appears only when a problem is found), copy |

At the very top of the card is a fixed scope statement: "Billing covers only DeepSeek's official models and accounts inside DeepSeek Harness; other models are not counted."

### Configuration file / registration overrides

You can also override values in the plugin registration entry (or `cordis.patch.yml`):

```yaml
- id: balance
  name: balance-dsh
  config:
    apiKey: sk-xxxx                        # optional; defaults to the DEEPSEEK_API_KEY env var / credential
    peakWindows:                           # optional; Monday to Friday by default, as below
      - {start: 9, end: 12}
      - {start: 14, end: 18}
    peakWeekdays: [1, 2, 3, 4, 5]          # optional; 1=Mon … 5=Fri, 0/6=weekend
    price:                                 # optional; overrides per model (CNY per million tokens)
      inputCnyPerMillion: 1
      cacheReadCnyPerMillion: 0.02
      cacheWriteCnyPerMillion: 0
      outputCnyPerMillion: 4
```

> Note: the plugin already applies peak / off-peak billing automatically (peak price = list price × multiplier, 2 by default). To change the multiplier set `peakMultiplier`; the legacy `config.peak: true` now has **no effect at all** (`peakMultiplier` takes precedence, so the two never stack and never double).

## Uninstalling

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm remove balance-dsh
```

If you registered it by hand, also remove the `balance` entry from the profile's `cordis.patch.yml`.

## Permissions / data

- With an official account signed in, the balance is read through **DeepSeek Harness's built-in account service** (the credentials are managed by the app itself; the plugin never touches or stores any token).
- Only when falling back to an API key does it query the `/user/balance` endpoint on `api.deepseek.com`, and only when you **refresh manually** or a conversation completes.
- The update check requests nothing but this package's version number from `registry.npmjs.org` and sends no account information; an in-place update downloads only this plugin's own release package.
- Holiday data comes from a public mirror of State Council announcements (holiday-cn on `cdn.jsdelivr.net`) and is read-only, never reported anywhere.
- The plugin collects no conversation content and uploads none to any third party.
- Usage statistics are computed entirely from local session data; nothing is sent to any service other than DeepSeek.

## Price list (off-peak prices, CNY per million tokens)

| Model | Input (cache miss) | Input (cache hit) | Output |
|---|---|---|---|
| deepseek-flash | 1 | 0.02 | 4 |
| deepseek-v4-pro | 4.5 | 0.15 | 13.5 |
| deepseek-chat (legacy) | 2 | 0.5 | 3 |
| deepseek-reasoner (legacy) | 4 | 1 | 16 |

Prices effective from **2026-09-10 12:00 (Beijing time)** (the flash line was lowered from 1.5 / 0.05 / 4.5); **peak price = off-peak price × multiplier (2 by default)**. Historical usage before a repricing is still calculated at the old price and is never recalculated.

When DeepSeek reprices again, update `MODEL_PRICING` in `lib/index.js` and `DEFAULT_PRICING` in `lib/client.js`, and move the replaced prices into `LEGACY_MODEL_PRICING`.

## FAQ

**The amount does not match the official page**
That is expected. The plugin computes a **local estimate** (event tokens × price list), while the official invoice contains differences the plugin cannot see — see "How the numbers are calculated" above. For exact figures click "View official usage".

**Why is a weekend worked to make up for a holiday not peak?**
The official pricing page says "all other periods, **including weekends** and Chinese public holidays **all day**, are off-peak", with no exception for make-up workdays. The plugin implements exactly that. If you have evidence of an official rule to the contrary, change `isPeakAt` in `lib/index.js` and `currentPeriod` in `lib/client.js` (both must use the same rule).

**I changed the refresh interval but nothing happened immediately**
Server-side settings need a DeepSeek Harness restart; purely visual settings (toggles, styles, button size) take effect on a page refresh.

**I clicked update but the version number did not change**
An in-place update only replaces the plugin files on disk. Node does not hot-swap loaded modules, so **DeepSeek Harness must be restarted** to run the new code.

**I turned off the sidebar entry — how do I get it back?**
Top-left "Plugins" → `balance-dsh` → turn "Show this plugin in the sidebar" back on in the card above.

**"Today" keeps showing ¥0.00 and never moves — how do I check whether it is wrong?**

Since 2.2.4 the plugin corrects this itself: a suspicious 0 is retried with a 15 s → 30 s → 60 s → 120 s → 300 s → 900 s backoff, and updated as soon as a real value is available. No manual refresh needed.

To look at the live state yourself, there are two entry points (same content):

1. **In a conversation**: send `/balance-dsh-diag` — it carries the current session, so this session's breakdown, sub-agents and team are all counted.
2. **In the settings page**: Plugins → `balance-dsh` → "Data diagnostics" at the bottom → click "Data diagnostics". No session id is available there, and those items are marked as not part of the statistics.

Both print the state as a table: balance / today's trustworthiness / today's cache and on-disk snapshot / this session (amount, model, token breakdown, peak / off-peak split) / sub-agents and team / the settings actually in effect / popover geometry / session read state, and **finally a raw response JSON** — anything the prose does not call out can be traced to a field there without opening a console. The settings page has a "Copy" button; paste the whole block. Read-only, nothing is changed.

The "today" section is the important one:

```
-- Today --
Amount   ¥0.8258   date=2026-11-09   sessions=1   tokens=18859726
Trust    trusted  suspiciousEmpty=false  emptyListing=false  skipped=0   partial=false
Cache    cost=0.8258   expires in 41s   provisional=false   recomputing=false
Snapshot ¥0.8258   date=2026-11-09   v=2   sessions=1   at=2026-11-09 00:42:19
Flags    suspiciousEmpty=false  emptyListing=false  skipped=0
```

"Trust" has three states: `trusted` / `untrusted (fake 0, will retry with backoff)` / `provisional (the server is still computing, this pass is not final)`.

The criteria:

| Flag | Meaning |
|---|---|
| `suspiciousEmpty` | sessions could be listed but none matched today → possibly a fake 0 |
| `emptyListing` | the session list could not be produced at all (the DSH index is not ready on a cold start) → definitely a fake 0 |
| `skipped` | some sessions were skipped to yield and not read → the total is too low |

If any of them is true and `cost` is `0`, it is a fake 0 (the plugin keeps retrying); if `cost` is greater than 0, the number is trustworthy.

You can also just ask the API instead of using the command or button. Take the port from the browser's address bar, after `127.0.0.1:` (it changes on every DeepSeek Harness restart):

```powershell
(Invoke-RestMethod 'http://127.0.0.1:63787/balance-api?diag=1&today=1').today
```

If you do not want to hunt for the port, this line probes it automatically (high ports only, one-second timeout each — usually a few seconds):

```powershell
$p = (Get-NetTCPConnection -State Listen | ? { $_.LocalPort -gt 60000 } | % LocalPort | sort -Unique | ? { try { (Invoke-RestMethod "http://127.0.0.1:$_/balance-api?today=1" -TimeoutSec 1).ok } catch {} })[0]; (Invoke-RestMethod "http://127.0.0.1:$p/balance-api?today=1").today
```

And take a look at the on-disk snapshot (not existing is normal — suspicious results are deliberately not persisted, so a fake 0 cannot be frozen in):

```powershell
Select-String -Path "$env:USERPROFILE\.dsh\balance-today.json" -Pattern 'emptyListing|"at"|"cost"'
```

**The session usage popover is in the wrong place — how do I check?**

The same "Data diagnostics" report has a section for it: `card` is the composer rect it is anchored to, `left` is the computed target position, `styleLeft` is the value actually written to the style (`cbOffsetX` / `cbOffsetBottom` are coordinate offsets introduced by the DSH container), and `self` is where the card really landed. Normally `self.x` should equal `left`; if it does not, the positioning chain is broken.

You can also read it straight from the API:

```powershell
(Invoke-RestMethod 'http://127.0.0.1:63787/balance-api?diag=1').floatGeom
```

## License

MIT
