# Языковые пакеты / Language packs

The plugin ships with three interface languages: `zh` (source), `en` and `ru`.
Every extra language is just a JSON file — no React or translation hooks need to be touched.

## Quick start: add a language pack without rebuilding

1. Create a file in `<DSH_HOME>/balance-dsh/locales/`, for example `de.json`.
   On Windows with the default profile this is
   `C:\Users\<you>\.dsh\balance-dsh\locales\de.json`.
2. Use this structure:

   ```json
   {
     "code": "de",
     "label": "Deutsch",
     "messages": {
       "界面语言": "Sprache",
       "余额与用量": "Guthaben und Verbrauch",
       " 个会话": { "one": " Sitzung", "other": " Sitzungen" }
     }
   }
   ```

3. Refresh the DeepSeek Harness page. The language appears in
   **Plugins → balance-dsh → Balance & usage → Language** and can be selected
   immediately, without restarting DSH or rebuilding the plugin.

`locales/en.json` is a complete key reference: keys are the original Chinese UI
strings and values are the English translations. A custom pack may be partial —
any missing key falls back to English, then to the Chinese source. Plural-form
objects (`zero`, `one`, `two`, `few`, `many`, `other`) are optional; when present,
`Intl.PluralRules` chooses the form for the number shown.

## Built-in / bundled languages

Create `locales/<name>.json` in the repository and run:

```powershell
pnpm run build:locales
pnpm test
```

The build validates every pack and embeds the registry into
`lib/client.js` (the client bundle is served as one browser script). Restart
DeepSeek Harness or recompose the plugin to load the new server files. If you
prefer not to touch the bundle, the runtime method above is enough: every JSON
file in the package's `locales/` directory is also returned by
`GET /balance-api?locales=1`.

## Rules and limitations

- Language codes look like `de`, `pt-BR` or `zh-Hant` (2–3 letters plus optional
  subtags). `auto` and `zh` are reserved. Filtering is case-insensitive.
- `label` is the language's own name (autonym), up to 64 characters.
- Only `*.json` files directly in the language directory are read; hidden files,
  underscore-prefixed files, subdirectories and symlinks are ignored. Each file
  is limited to 512 KiB and 6000 messages.
- Built-in `zh`, `en` and `ru` cannot be replaced by a pack, and a user pack
  cannot replace a bundled or already-registered language with the same code.
  The first pack for a code wins; add a new code to add a language.
- The same packs are used by Host-side command output (`/balance-dsh-rannist`
  and `/balance-dsh-diag`), so a custom pack translates both the interface and
  command text. Command descriptions are refreshed when the saved language
  changes.
- Packs are data only: nothing is executed. `__proto__`, `prototype` and
  `constructor` keys are rejected.
- A malformed pack is skipped silently and never prevents the plugin from loading.
- Interface language is stored in the plugin settings (`language: "auto"` follows
  the system/browser language; a forced code wins). `auto` matches regional
  variants, e.g. `ru-RU → ru` and `pt-BR → pt`.
