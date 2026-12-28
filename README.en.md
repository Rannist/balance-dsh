# balance-dsh

[中文](README.md) | [English](README.en.md) | [Русский](README.ru.md)

A DeepSeek Harness plugin: see your account balance, today's spend, and what the current session has cost, right in the UI. The interface is available in Chinese, English and Russian, and additional language packs can be added without changing the code.

> **DeepSeek only.** The balance comes from your DeepSeek account and costs are estimated from the official price list. With other providers or self-hosted models the balance is unavailable and costs fall back to Flash pricing — treat those numbers as rough reference only.

## Usage

### Sidebar balance row

Appears at the **bottom** of the expanded sidebar and lays itself out to fit the sidebar width: side by side with the other entries there when there is room, or on a full row of its own when there isn't — nothing is truncated and nothing else gets pushed out.

- **今日 ¥21.42** — today's total spend across all sessions.
- **空闲 剩 3h57m** — whether it's currently peak or off-peak and how long until it switches (peak red, off-peak green).
- The bar underneath draws the **whole day's** peak / off-peak layout, with a pointer marking where you are in it.

The row has a new and a legacy style, switchable in settings.

| Action | Result |
|---|---|
| Click the balance | Open usage statistics (balance, last 90 days, model and peak split, daily heatmap) |
| Double-click the balance | Open the official usage page (already signed in) |
| Right-click the balance | Refresh immediately |
| Click the peak / off-peak label | Open the same usage statistics |

Amount colour: green while you have balance, amber below the threshold (¥10 by default), and the whole amount turns into a red **Top up** button once the balance is gone.

### Collapsed button

With the sidebar collapsed, the balance becomes a round floating button in the bottom-left corner, pinned there independently of the chat box — it stays put however the window is resized. Diameter and left offset are configurable. It reads "Top up" when the balance runs out.

### Session cost card

A small card in the **bottom-right** of the conversation: an upper line `Estimated session cost` and the amount below. It follows the input box, including on a 4K full-screen window.

**Click** it to expand the breakdown: token usage, cache hit rate, model, peak / off-peak split, subagent and team cost, web search / fetch counts, and image count with tokens.

Below a window width of **860px**, both the collapsed button and the cost card fade out and hide, and come back when the window widens.

### Settings card

Top-left **Plugins** → `balance-dsh` → the "Balance & usage" card.

There is **no save button** — changes save automatically after about 0.35 seconds (the corner shows "Editing… → Saving… → Saved"). "Restore defaults" writes every default back immediately.

The card covers: version and updates, official data sync, refresh interval and low-balance threshold, sidebar style and toggles, cost-line style and button size, scan limits and cache duration, and diagnostics.

### Interface language

Top-left **Plugins** → `balance-dsh` → the "Balance & usage" card → **General** → **Language**.

- Built-in choices: **Follow system**, **简体中文**, **English**, **Русский**.
- **Follow system** detects the browser/system language and understands regional variants (`ru-RU → ru`, `pt-BR → pt`). If no installed language matches, English is used.
- A translation without a Russian or custom entry falls back to English first, then to the Chinese source, so a partial translation never shows raw keys.
- The change applies automatically after saving (about 0.35 s), with no restart.
- The `/balance-dsh-rannist` and `/balance-dsh-diag` slash commands use the same selected language; their descriptions are refreshed when the language setting changes.

**Add another language:** create `<DSH_HOME>/balance-dsh/locales/<code>.json` (for example `C:\Users\<you>\.dsh\balance-dsh\locales\de.json`) and refresh the page. The pack is discovered at runtime — no rebuild or DSH restart is needed, and the new language immediately appears in the selector. To bundle a language with the plugin, add `locales/<code>.json` to the repository and run `pnpm run build:locales`. Format, plural forms and validation rules are documented in [locales/README.md](locales/README.md).

### Commands

| Command | Purpose |
|---|---|
| `/balance-dsh-rannist` | Query the balance and current session cost from the chat |
| `/balance-dsh-diag` | Produce a diagnostic report when numbers look wrong — **the first line is the verdict** |

The author suffix is deliberate: DSH command names are globally unique, so a generic name like `/balance` would collide with another balance plugin.

## Things to know

- **Every amount is a local estimate, not a DeepSeek invoice.** For exact figures, open the official usage page.
- **Peak hours**: weekdays 09:00–12:00 and 14:00–18:00 (Beijing time).
- **Everything else is billed off-peak**: weekends, public holidays all day, and **make-up workday weekends are also off-peak** — the official wording is "all other periods, including weekends and Chinese public holidays all day, are off-peak", with no exception for make-up workdays.
- **Web search / fetch is billed per call** (¥0.005 each), added on top and not subject to the peak multiplier.
- **Images are converted to tokens by size** and are already part of the input charge; the plugin never bills them twice.
- **Server-side settings** (refresh interval, scan limits, API key, peak multiplier) need a **DeepSeek Harness restart**; purely visual settings need only a **page refresh**.
- Non-DeepSeek models are not meaningfully supported: only DeepSeek model names are recognised, and only DeepSeek prices are in the table.

## How it works

- **Balance source**: reads the DeepSeek Harness account first (sign in inside the app, no API key needed), falling back to an API key otherwise.
- **Billing**: each message is bucketed by its **event timestamp** into peak or off-peak and priced accordingly — not the whole session priced by the current period, so sessions spanning a boundary stay accurate. Peak price = list price × multiplier (2 by default, applied once).
- **Holidays**: synced automatically from a public mirror of the State Council announcements, with the current year baked in as an offline fallback, make-up workdays included — no yearly maintenance.
- **Caching**: today's recomputation is throttled, and session files whose modification time has not changed are skipped, so refreshing repeatedly stays cheap.

## Installation

Requires the DeepSeek Harness desktop app. The first three options need neither your profile directory nor a terminal.

### Option 1: add it from the Plugins page (recommended)

Left nav **Plugins** → **+ Add plugin** at the top right → enter `balance-dsh` → install.

### Option 2: install via dsh-market

If you have the `dsh-market` plugin, you can also search `balance-dsh` in its marketplace and install from there.

### Option 3: ask DSH to install it in the chat

Send this to DSH as-is:

```
Please install the balance-dsh plugin into this DeepSeek Harness:
add the latest published version to the desktop profile, then tell me the version
you installed and whether DeepSeek Harness needs a restart for it to take effect.
```

It runs the install itself, reads the version back, and tells you whether a restart is needed — no terminal on your side.

### Option 4: npm

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm add balance-dsh
```

### Option 5: from a tarball

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm add "file:C:\path\to\balance-dsh-<version>.tgz"
```

### Option 6: from GitHub

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
dsh plugin --profile desktop add github:Rannist/balance-dsh
```

> Whichever route you take, the package ships `dsh.bundle.patch`, so the plugin registers itself — **no manual `cordis.patch.yml` edit needed**. Only legacy tarballs and manual installs require the registration:

```yaml
# profile cordis.patch.yml (manual installs only)
- insert:
    - id: balance
      name: balance-dsh
```

### Restarting

Client-side changes apply on a **page refresh**; server-side changes need a **DeepSeek Harness restart**.

## Configuration

### Visual settings (recommended)

Top-left **Plugins** → `balance-dsh` → the "Balance & usage" card. Groups, top to bottom:

| Group | Options |
|---|---|
| General | Interface language (follow system / 简体中文 / English / Русский / custom language packs) |
| Version & updates | Current version, check for updates, update in place |
| Official sync | Sync method (model sync / free sync), prices and periods, public holidays |
| Balance | Refresh interval, low-balance threshold |
| Sidebar | Balance row toggle, row style (new / legacy), sidebar entry toggle, right-click ripple, (legacy only) peak label |
| Conversation | Session cost row toggle, loading effect, show button, button diameter, left offset |
| Performance & caching | Today's scan limit, session scan limit, stats cache duration, aggregate cache size |
| Diagnostics | Generate report, repair (only when something is wrong), copy |

### Config file / registration override

You can also override settings in the plugin registration (or `cordis.patch.yml`):

```yaml
- id: balance
  name: balance-dsh
  config:
    language: auto                         # optional; auto | zh | en | ru | installed pack code
    apiKey: sk-xxxx                        # optional; falls back to DEEPSEEK_API_KEY
    peakWindows:                           # optional; weekdays by default, as below
      - {start: 9, end: 12}
      - {start: 14, end: 18}
    peakWeekdays: [1, 2, 3, 4, 5]          # optional; 1=Mon … 5=Fri, 0/6=weekend
    price:                                 # optional; per-field price override (CNY per million tokens)
      inputCnyPerMillion: 1
      cacheReadCnyPerMillion: 0.02
      cacheWriteCnyPerMillion: 0
      outputCnyPerMillion: 4
```

> Billing already applies peak / off-peak automatically (peak price = list price × multiplier, 2 by default). To change the multiplier set `peakMultiplier`; the legacy `config.peak: true` now has **no effect** (`peakMultiplier` wins, the two never stack or double).

## Uninstall

```powershell
cd C:\Users\<you>\.dsh\profiles\desktop
pnpm remove balance-dsh
```

If you added the registration manually, remove the `balance` entry from the profile's `cordis.patch.yml`.

## Permissions / data

- With the official account signed in, the balance is read through the **DeepSeek Harness account service** (credentials stay with the app; the plugin never touches or stores a token).
- Only when falling back to an API key does it query `/user/balance` on `api.deepseek.com`.
- Update checks request only this package's version from `registry.npmjs.org` and send no account information; in-place updates download only this plugin's own release.
- Holiday data comes from a public mirror of State Council announcements (holiday-cn on `cdn.jsdelivr.net`) — read only, nothing reported back.
- The plugin collects no conversation content and uploads none to third parties.
- All usage statistics are computed locally from session data.
- Language packs are read from local JSON files; they are never executed and nothing from them is uploaded.

## Prices (off-peak, CNY per million tokens)

| Model | Input (cache miss) | Input (cache hit) | Output |
|---|---|---|---|
| deepseek-flash | 1 | 0.02 | 4 |
| deepseek-v4-pro | 4.5 | 0.15 | 13.5 |
| deepseek-chat (legacy) | 2 | 0.5 | 3 |
| deepseek-reasoner (legacy) | 4 | 1 | 16 |

Prices effective from **2026-09-10 12:00 (Beijing time)**; **peak price = off-peak price × multiplier (2 by default)**. Historical usage keeps the prices in force at the time and is never recomputed.

## FAQ

**The amount differs from the official page**

Expected. The plugin computes a local estimate (event tokens × price table); the official invoice includes differences the plugin cannot see. Use the official usage page for exact figures.

**Why aren't make-up workday weekends treated as peak?**

The official pricing page says "all other periods, **including weekends** and Chinese public holidays **all day**, are off-peak". There is no exception for make-up workdays, so the plugin follows that wording.

**I changed the refresh interval and nothing happened**

Server-side settings need a DeepSeek Harness restart; visual settings apply on a page refresh.

**I updated but the version number didn't change**

An in-place update only replaces the files on disk. Node does not hot-swap loaded modules, so **restart DeepSeek Harness**.

**I turned off the sidebar entry — how do I get it back?**

Top-left **Plugins** → `balance-dsh` → toggle "Show this plugin in the sidebar" back on.

**"Today" is stuck at ¥0.00**

Run `/balance-dsh-diag` in the session; the first line tells you whether today really has no spend yet or something is genuinely being missed. A suspicious zero is retried automatically with backoff (15s → 30s → 60s → 120s → 300s → 900s). If the report offers a **repair** button, it clears the state that can recover on its own and recomputes — it never changes your settings.

**The session cost card is in the wrong place**

`/balance-dsh-diag` includes a positioning section showing which input card it anchored to.

## License

MIT
