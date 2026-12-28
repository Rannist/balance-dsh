#!/usr/bin/env node
/**
 * Offline checks for the localization layer. No DSH runtime is needed.
 *
 *   node scripts/check-i18n.mjs
 *
 * Covers: locale-pack schema, parity of bundled dictionaries, completeness of
 * client and Host strings, English/Russian plural forms, generated-block
 * freshness, runtime-pack precedence, Host translation helpers, and version
 * consistency.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import {
  CLIENT_FILE,
  END_MARKER,
  START_MARKER,
  loadLocalePacks,
  renderLocaleBlock,
} from "./build-locales.mjs";
import {
  createTranslator,
  discoverLocalePacks,
  normalizeLanguageSetting,
  resolveLanguageCode,
} from "../lib/locale-packs.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const fail = (message) => failures.push(message);
const assert = (condition, message) => {
  if (!condition) fail(message);
};

const packs = loadLocalePacks();
const byCode = new Map(packs.map((pack) => [pack.code, pack]));
const en = byCode.get("en");
const ru = byCode.get("ru");
assert(en, "locales/en.json is required");
assert(ru, "locales/ru.json is required");
assert([...byCode.keys()].join(",") === "en,ru", "expected bundled locale packs: en, ru");

const source = readFileSync(CLIENT_FILE, "utf8");
const hostSource = readFileSync(path.join(ROOT, "lib", "index.js"), "utf8");
const eol = source.includes("\r\n") ? "\r\n" : "\n";

// 1. Generated block must match the JSON sources (no hand-edited drift).
const expectedBlock = renderLocaleBlock(packs).split("\n").join(eol);
const start = source.indexOf(START_MARKER);
const end = source.indexOf(END_MARKER);
assert(start !== -1 && end > start, "locale markers are missing in lib/client.js");
if (start !== -1 && end > start) {
  const actualBlock = source.slice(start, end + END_MARKER.length);
  assert(actualBlock === expectedBlock, "embedded locale block is stale — run `pnpm run build:locales`");
}

// 2. Every literal translation key used by the UI must be present in every bundle.
const literalKeys = new Set();
for (const match of source.matchAll(/\bt\("((?:[^"\\]|\\.)*)"\)/g)) {
  try {
    literalKeys.add(JSON.parse('"' + match[1] + '"'));
  } catch {
    fail(`cannot decode literal t() key at offset ${match.index}`);
  }
}
for (const match of source.matchAll(/\btCount\([^,\n]+,\s*"((?:[^"\\]|\\.)*)"\)/g)) {
  try {
    literalKeys.add(JSON.parse('"' + match[1] + '"'));
  } catch {
    fail(`cannot decode literal tCount() key at offset ${match.index}`);
  }
}
for (const pack of packs) {
  const missing = [...literalKeys].filter((key) => !Object.prototype.hasOwnProperty.call(pack.messages, key));
  assert(missing.length === 0, `${pack.code}: missing ${missing.length} UI keys: ${missing.slice(0, 5).map(JSON.stringify).join(", ")}`);
}
if (en && ru) {
  const enKeys = Object.keys(en.messages);
  const ruKeys = Object.keys(ru.messages);
  const missingInRu = enKeys.filter((key) => !Object.prototype.hasOwnProperty.call(ru.messages, key));
  const extraInRu = ruKeys.filter((key) => !Object.prototype.hasOwnProperty.call(en.messages, key));
  assert(missingInRu.length === 0, `ru: missing English keys: ${missingInRu.slice(0, 5).map(JSON.stringify).join(", ")}`);
  assert(extraInRu.length === 0, `ru: keys absent from English: ${extraInRu.slice(0, 5).map(JSON.stringify).join(", ")}`);
  for (const key of ruKeys) {
    const value = ru.messages[key];
    if (typeof value === "object") {
      assert(Array.isArray(value) === false && value !== null, `ru: invalid plural object for ${JSON.stringify(key)}`);
      if (value !== null && typeof value === "object") {
        assert(Object.keys(value).some((category) => category === "few" || category === "many"), `ru: plural object for ${JSON.stringify(key)} lacks few/many forms`);
      }
    }
  }
}

// 3. Every tCount() key needs real plural forms in each built-in target locale.
const countKeys = new Set();
for (const match of source.matchAll(/\btCount\([^,\n]+,\s*"((?:[^"\\]|\\.)*)"\)/g)) {
  try {
    countKeys.add(JSON.parse('"' + match[1] + '"'));
  } catch {
    // Reported above.
  }
}
if (en) {
  for (const key of countKeys) {
    assert(
      en.messages[key] !== null && typeof en.messages[key] === "object" && typeof en.messages[key].one === "string" && typeof en.messages[key].other === "string",
      `en: tCount() key must have {one, other}: ${JSON.stringify(key)}`,
    );
  }
}
if (ru) {
  for (const key of countKeys) {
    const message = ru.messages[key];
    assert(
      message !== null && typeof message === "object" &&
        typeof message.one === "string" && typeof message.few === "string" &&
        typeof message.many === "string" && typeof message.other === "string",
      `ru: tCount() key must have {one, few, many, other}: ${JSON.stringify(key)}`,
    );
  }
}

// 3b. Host command / command-description strings must also exist in every pack.
const hostKeys = new Set();
for (const match of hostSource.matchAll(/\btx\("((?:[^"\\]|\\.)*)"/g)) {
  hostKeys.add(JSON.parse('"' + match[1] + '"'));
}
hostKeys.add("balance-dsh 数据诊断（余额 / 今日 / 本会话 / 浮窗 / 设置全字段）");
hostKeys.add("查询 DeepSeek 余额与当前会话消耗");
for (const pack of packs) {
  const missing = [...hostKeys].filter((key) => !Object.prototype.hasOwnProperty.call(pack.messages, key));
  assert(missing.length === 0, `${pack.code}: missing Host keys: ${missing.slice(0, 5).map(JSON.stringify).join(", ")}`);
}

// 4. Locale metadata and package version consistency.
assert(/^[A-Za-zА-Яа-яЁё]/.test(ru?.label ?? ""), "ru: label should be a human-readable autonym");
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
const host = readFileSync(path.join(ROOT, "lib", "index.js"), "utf8");
const hostVersion = host.match(/const PLUGIN_VERSION = "([^"]+)";/)?.[1];
assert(hostVersion === pkg.version, `version mismatch: package.json ${pkg.version} vs lib/index.js ${hostVersion}`);
assert(pkg.files.includes("locales"), "package.json files must include locales");
assert((pkg.scripts ?? {})["build:locales"], "package.json must expose build:locales");

// 5. Old two-language-only checks must be gone.
assert(!source.includes("const EN_TEXT ="), "legacy EN_TEXT dictionary still present in client.js");
assert(!source.includes("const isEn ="), "legacy isEn() helper still present in client.js");

// 6. Host-side locale-pack discovery, validation and plural-aware translation.
const tempRoot = mkdtempSync(path.join(os.tmpdir(), "balance-dsh-i18n-"));
try {
  const userLocales = path.join(tempRoot, "locales");
  mkdirSync(userLocales, { recursive: true });
  writeFileSync(
    path.join(userLocales, "de.json"),
    JSON.stringify({
      code: "de",
      label: "Deutsch",
      messages: {
        "界面语言": "Sprache",
        " 个会话": { one: " Sitzung", other: " Sitzungen" },
      },
    }),
  );
  writeFileSync(path.join(userLocales, "bad.json"), JSON.stringify({ code: "auto", label: "Bad", messages: { a: "b" } }));
  writeFileSync(path.join(userLocales, "broken.json"), "{ not valid JSON");
  writeFileSync(path.join(userLocales, "README.txt"), "ignored");
  writeFileSync(
    path.join(userLocales, "ru.json"),
    JSON.stringify({ code: "ru", label: "Подмена", messages: { "界面语言": "ПОДМЕНА" } }),
  );
  writeFileSync(
    path.join(userLocales, "zh.json"),
    JSON.stringify({ code: "zh", label: "Источник", messages: { "界面语言": "ПОДМЕНА" } }),
  );
  const discovered = discoverLocalePacks({ dataDir: tempRoot });
  const codes = discovered.map((pack) => pack.code).sort();
  assert(codes.join(",") === "de,en,ru", `Host discovery returned unexpected codes: ${codes.join(",")}`);
  const german = discovered.find((pack) => pack.code === "de");
  assert(german?.label === "Deutsch" && german?.messages["界面语言"] === "Sprache", "custom German pack was not read correctly");
  const bundledRu = discovered.find((pack) => pack.code === "ru");
  assert(bundledRu?.label === "Русский", "user files must not override built-in en/ru packs on the Host");

  // A symlinked/junctioned locales root must be ignored as well.
  try {
    const externalLocales = path.join(tempRoot, "external-locales");
    mkdirSync(externalLocales, { recursive: true });
    writeFileSync(
      path.join(externalLocales, "fr.json"),
      JSON.stringify({ code: "fr", label: "Français", messages: { "界面语言": "Langue" } }),
    );
    const linkedRoot = path.join(tempRoot, "linked-root");
    mkdirSync(linkedRoot, { recursive: true });
    symlinkSync(externalLocales, path.join(linkedRoot, "locales"), "junction");
    const linkedPacks = discoverLocalePacks({ dataDir: linkedRoot });
    assert(!linkedPacks.some((pack) => pack.code === "fr"), "a symlinked locale root must not be followed");
  } catch (error) {
    if (error && error.code !== "EPERM" && error.code !== "EACCES" && error.code !== "ENOTSUP") throw error;
  }

  const hostMessages = new Map(discovered.map((pack) => [pack.code, pack]));
  const ruTranslator = createTranslator({
    packs: discovered,
    language: "ru",
    systemLocale: "en-US",
  });
  assert(ruTranslator.language === "ru", "forced ru should win");
  assert(ruTranslator.t("界面语言") === "Язык интерфейса", "ru UI translation mismatch");
  assert(ruTranslator.tn(1, " 个会话") === " сессия", "ru plural (1) mismatch");
  assert(ruTranslator.tn(2, " 个会话") === " сессии", "ru plural (2) mismatch");
  assert(ruTranslator.tn(5, " 个会话") === " сессий", "ru plural (5) mismatch");
  assert(ruTranslator.tn(21, " 个会话") === " сессия", "ru plural (21) mismatch");
  assert(ruTranslator.tn(11, " 个会话") === " сессий", "ru plural (11) mismatch");
  assert(ruTranslator.t("nonexistent key") === "nonexistent key", "missing key should fall back to source");
  const enTranslator = createTranslator({ packs: discovered, language: "en", systemLocale: "ru-RU" });
  assert(enTranslator.tn(1, " 个会话") === " session", "en plural (1) mismatch");
  assert(enTranslator.tn(3, " 个会话") === " sessions", "en plural (3) mismatch");

  const deTranslator = createTranslator({ packs: discovered, language: "de", systemLocale: "ru-RU" });
  assert(deTranslator.t("界面语言") === "Sprache", "custom German translation mismatch");
  assert(deTranslator.tn(1, " 个会话") === " Sitzung", "German plural (one) mismatch");
  assert(deTranslator.tn(3, " 个会话") === " Sitzungen", "German plural (other) mismatch");
  assert(deTranslator.t("余额") === "Balance", "custom pack should fall back to English for a missing key");
  assert(
    ruTranslator.t("余额（{currency}）：{total}\n  充值余额：{topped}\n  赠送余额：{granted}", {
      currency: "CNY",
      total: "10.00",
      topped: "8.00",
      granted: "2.00",
    }).startsWith("Баланс (CNY): 10.00\n  Пополненный баланс: 8.00\n  Бонусный баланс: 2.00"),
    "Host translator must interpolate placeholders",
  );
  assert(
    createTranslator({ packs: discovered, language: "zh" }).t("余额（{currency}）：{total}", {
      currency: "CNY",
      total: "10.00",
    }) === "余额（CNY）：10.00",
    "source-language templates must also interpolate placeholders",
  );

  const zhTranslator = createTranslator({ packs: discovered, language: "zh", systemLocale: "ru-RU" });
  assert(zhTranslator.t("界面语言") === "界面语言", "zh must stay the source language");
  const autoRu = createTranslator({ packs: discovered, language: "auto", systemLocale: ["ru-RU", "en-US"] });
  assert(autoRu.language === "ru", "auto should match ru-RU");
  const autoDe = createTranslator({ packs: discovered, language: "auto", systemLocale: ["de-DE", "en-US"] });
  assert(autoDe.language === "de", "auto should match a custom locale");
  const autoFallback = createTranslator({ packs: discovered, language: "auto", systemLocale: ["fr-FR"] });
  assert(autoFallback.language === "en", "auto should fall back to English");

  assert(normalizeLanguageSetting("ru", "auto") === "ru", "language setting ru");
  assert(normalizeLanguageSetting("zh", "auto") === "zh", "language setting zh");
  assert(normalizeLanguageSetting("pt-BR", "auto") === "pt-br", "language setting pt-BR");
  assert(normalizeLanguageSetting("de_DE", "auto") === "de-de", "language setting de_DE");
  assert(normalizeLanguageSetting("auto", "ru") === "auto", "language setting auto");
  assert(normalizeLanguageSetting("<script>", "auto") === "auto", "unsafe language setting must be rejected");
  assert(resolveLanguageCode("auto", ["en", "ru"], ["ru-RU", "en-US"]) === "ru", "resolveLanguageCode ru-RU");
  assert(resolveLanguageCode("auto", ["en", "ru"], ["fr-FR"]) === "en", "resolveLanguageCode fallback");
  assert(resolveLanguageCode("unknown", ["en", "ru"], ["ru-RU"]) === "en", "unknown forced code fallback");
  assert(hostMessages.size === 3, "host message map should contain three packs");
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

// 7. Browser-side i18n runtime (evaluated without a DOM or React).
{
  const runtimeStart = source.indexOf("    const I18N_BUILTIN = Object.freeze({");
  const runtimeEnd = source.indexOf("    // ⚠️ 顶层 require", runtimeStart);
  assert(runtimeStart !== -1 && runtimeEnd > runtimeStart, "cannot locate client i18n runtime for tests");
  if (runtimeStart !== -1 && runtimeEnd > runtimeStart) {
    const runtimeSource =
      source.slice(runtimeStart, runtimeEnd) +
      "\n;globalThis.__i18n = { t, tCount, registerLocalePack, resolveLang, listLanguageOptions };";
    const sandbox = {
      settingsCache: { value: { language: "ru" } },
      navigator: { language: "en-US", languages: ["en-US"] },
      emitSettings() {},
    };
    vm.createContext(sandbox);
    vm.runInContext(runtimeSource, sandbox, { filename: "client-i18n-runtime.js" });
    const i18n = sandbox.__i18n;
    assert(i18n, "client i18n test hooks were not created");
    assert(i18n.t("界面语言") === "Язык интерфейса", "client ru translation mismatch");
    assert(i18n.tCount(1, " 个会话") === " сессия", "client ru plural (1) mismatch");
    assert(i18n.tCount(2, " 个会话") === " сессии", "client ru plural (2) mismatch");
    assert(i18n.tCount(5, " 个会话") === " сессий", "client ru plural (5) mismatch");
    assert(i18n.tCount(21, " 个会话") === " сессия", "client ru plural (21) mismatch");
    assert(i18n.t("nonexistent key") === "nonexistent key", "client missing-key fallback mismatch");

    sandbox.settingsCache.value.language = "en";
    assert(i18n.t("界面语言") === "Language", "client en translation mismatch");
    assert(i18n.tCount(1, " 个会话") === " session", "client en plural (1) mismatch");
    assert(i18n.tCount(3, " 个会话") === " sessions", "client en plural (3) mismatch");
    sandbox.settingsCache.value.language = "zh";
    assert(i18n.t("界面语言") === "界面语言", "client zh must stay the source language");
    assert(i18n.t("余额") === "余额", "client zh must not fall back to English");
    assert(i18n.tCount(2, " 个会话") === " 个会话", "client zh count must stay Chinese");

    sandbox.settingsCache.value.language = "auto";
    sandbox.navigator.languages = ["ru-RU", "en-US"];
    sandbox.navigator.language = "ru-RU";
    assert(i18n.t("界面语言") === "Язык интерфейса", "client auto should select ru-RU → ru");
    sandbox.navigator.languages = ["fr-FR"];
    sandbox.navigator.language = "fr-FR";
    assert(i18n.resolveLang("auto") === "en", "client auto should fall back to English");
    sandbox.settingsCache.value.language = "en";
    assert(i18n.t("界面语言") === "Language", "client en translation mismatch after auto fallback");

    sandbox.settingsCache.value.language = "de";
    assert(i18n.t("界面语言") === "Language", "unknown forced language should fall back to English");
    assert(i18n.resolveLang("ru-RU") === "ru", "client resolveLang should map ru-RU to ru");
    assert(
      i18n.registerLocalePack({
        code: "de",
        label: "Deutsch",
        messages: {
          "界面语言": "Sprache",
          " 个会话": { one: " Sitzung", other: " Sitzungen" },
        },
      }) === true,
      "client should register a valid runtime pack",
    );
    assert(i18n.t("界面语言") === "Sprache", "runtime pack should take effect for the active setting");
    assert(i18n.t("余额") === "Balance", "runtime pack should fall back to English for missing keys");
    assert(i18n.tCount(3, " 个会话") === " Sitzungen", "runtime pack plural fallback mismatch");
    assert(
      i18n.registerLocalePack({ code: "ru", label: "Override", messages: { "界面语言": "Nope" } }) === false,
      "runtime pack must not override a built-in locale",
    );
    assert(
      i18n.registerLocalePack({ code: "auto", label: "Bad", messages: { x: "y" } }) === false,
      "runtime pack must reject reserved codes",
    );
    assert(
      i18n.registerLocalePack({ code: "xx", label: "Bad", messages: { x: 42 } }) === false,
      "runtime pack must reject invalid message values",
    );
    sandbox.settingsCache.value.language = "ru";
    assert(i18n.t("界面语言") === "Язык интерфейса", "built-in ru should still win after rejected override");
    const optionValues = i18n.listLanguageOptions().map((option) => option.value);
    assert(
      optionValues.join(",") === "auto,zh,en,ru,de",
      `language selector options mismatch: ${optionValues.join(",")}`,
    );
    const labels = i18n.listLanguageOptions().map((option) => option.label);
    assert(labels.includes("Deutsch") && labels.includes("Русский") && labels.includes("简体中文"), "language labels missing");
  }
}

if (failures.length > 0) {
  console.error(`Localization checks failed (${failures.length}):`);
  for (const message of failures) console.error(" - " + message);
  process.exit(1);
}
console.log(
  `Localization checks passed: ${packs.length} locale packs, ${literalKeys.size} literal UI keys, ${countKeys.size} plural-aware keys.`,
);
