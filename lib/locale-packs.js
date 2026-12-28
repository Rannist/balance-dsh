// Locale-pack discovery and translation helpers shared by the Host side and tests.
// This module is Node-only; the browser client has its own embedded registry.
import { lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SOURCE_LOCALE = "zh";
export const FALLBACK_LOCALE = "en";
export const BUILTIN_LOCALE_CODES = Object.freeze([SOURCE_LOCALE, "en", "ru"]);
export const LOCALE_CODE_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
export const PLURAL_CATEGORIES = Object.freeze(["zero", "one", "two", "few", "many", "other"]);

const LOCALE_PACK_DIRNAME = "locales";
const LOCALE_PACK_MAX_BYTES = 512 * 1024;
const LOCALE_PACK_MAX_FILES = 100;
const PLURAL_CATEGORY_SET = new Set(PLURAL_CATEGORIES);

/** Validate a translation value (string or plural-forms object); return a clean copy or null. */
export function normalizeLocaleMessageValue(raw) {
  if (typeof raw === "string") return raw;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const [category, value] of Object.entries(raw)) {
    if (PLURAL_CATEGORY_SET.has(category) && typeof value === "string") out[category] = value;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Validate one locale pack; an invalid pack is rejected as a whole.
 * Built-in/reserved codes are rejected for user packs; only the bundled-package
 * scan passes `allowBuiltinCodes: true`.
 */
export function normalizeLocalePack(raw, options = {}) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const code = normalizeLocaleCode(raw.code);
  if (!LOCALE_CODE_RE.test(code)) return null;
  if (options.allowBuiltinCodes !== true && BUILTIN_LOCALE_CODES.includes(code)) return null;
  const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 64) : "";
  if (label === "") return null;
  if (raw.messages === null || typeof raw.messages !== "object" || Array.isArray(raw.messages)) return null;
  const messages = Object.create(null);
  let count = 0;
  for (const key of Object.keys(raw.messages)) {
    if (key === "" || key.length > 4000) continue;
    if (key === "__proto__" || key === "prototype" || key === "constructor") continue;
    const normalized = normalizeLocaleMessageValue(raw.messages[key]);
    if (normalized === null) continue;
    messages[key] = normalized;
    count += 1;
    if (count > 6000) return null;
  }
  return count === 0 ? null : { code, label, messages };
}

export function normalizeLocaleCode(value) {
  return typeof value === "string" ? value.trim().replace(/_/g, "-").toLowerCase() : "";
}

/**
 * Read suitable *.json files from one directory (no recursion, no symlinks).
 * Later packs with the same code replace earlier ones in `into`.
 */
export function readLocalePacksFromDir(dir, into = new Map(), options = {}) {
  try {
    const root = lstatSync(dir);
    // Do not follow a symlinked/junctioned locale root: packs must live in the
    // expected package or profile directory. (A symlinked parent, such as a
    // linked plugin installation, is fine — only the leaf directory matters.)
    if (!root.isDirectory() || root.isSymbolicLink()) return into;
  } catch {
    return into;
  }
  try {
    // Windows junctions: lstatSync().isSymbolicLink() is false on some Node
    // versions, but the parent directory's Dirent still marks the reparse point.
    const parent = path.dirname(path.resolve(dir));
    const base = path.basename(path.resolve(dir));
    const self = readdirSync(parent, { withFileTypes: true }).find((entry) => entry.name === base);
    if (self && self.isSymbolicLink()) return into;
  } catch {
    return into;
  }
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return into;
  }
  const files = entries
    .filter(
      (entry) =>
        entry &&
        entry.isFile() &&
        typeof entry.name === "string" &&
        entry.name.toLowerCase().endsWith(".json") &&
        !entry.name.startsWith(".") &&
        !entry.name.startsWith("_"),
    )
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "en"))
    .slice(0, LOCALE_PACK_MAX_FILES);
  for (const name of files) {
    try {
      const file = path.join(dir, name);
      const stat = statSync(file);
      if (!stat.isFile() || stat.size > LOCALE_PACK_MAX_BYTES) continue;
      const pack = normalizeLocalePack(JSON.parse(readFileSync(file, "utf8")), options);
      if (pack !== null && (options.keepExisting !== true || !into.has(pack.code))) into.set(pack.code, pack);
    } catch {
      // One broken or unreadable file must not hide the remaining languages.
    }
  }
  return into;
}

/**
 * Bundled packs from <package>/locales plus user packs from
 * <DSH_HOME>/balance-dsh/locales. User packs never override a bundled or
 * built-in locale: built-in codes are reserved and the first pack with a given
 * custom code wins (same policy as the browser).
 */
export function discoverLocalePacks(options = {}) {
  const byCode = new Map();
  const bundledDir =
    typeof options.bundledDir === "string" && options.bundledDir !== ""
      ? options.bundledDir
      : fileURLToPath(new URL("../" + LOCALE_PACK_DIRNAME + "/", import.meta.url));
  readLocalePacksFromDir(bundledDir, byCode, { allowBuiltinCodes: true, keepExisting: true });
  if (typeof options.dataDir === "string" && options.dataDir !== "") {
    readLocalePacksFromDir(path.join(options.dataDir, LOCALE_PACK_DIRNAME), byCode, { keepExisting: true });
  }
  return [...byCode.values()];
}

/** Language setting: "auto" or a safe BCP-47-like tag; malformed values fall back. */
export function normalizeLanguageSetting(raw, fallback) {
  if (raw === "auto") return raw;
  const code = normalizeLocaleCode(raw);
  return LOCALE_CODE_RE.test(code) ? code : fallback;
}

function matchLocale(candidate, codes) {
  const code = normalizeLocaleCode(candidate);
  if (code === "") return "";
  if (codes.includes(code)) return code;
  const base = code.split("-")[0];
  return codes.find((known) => known.split("-")[0] === base) || "";
}

/**
 * Resolve "auto" against browser/OS preferences. Forced unknown codes safely
 * fall back to English so the UI never ends up with an empty dictionary.
 */
export function resolveLanguageCode(requested, availableCodes = [], systemLocales = []) {
  const codes = [SOURCE_LOCALE];
  for (const raw of availableCodes) {
    const code = normalizeLocaleCode(raw);
    if (LOCALE_CODE_RE.test(code) && !codes.includes(code)) codes.push(code);
  }
  const raw = typeof requested === "string" ? requested.trim().toLowerCase() : "auto";
  if (raw !== "" && raw !== "auto") return matchLocale(raw, codes) || FALLBACK_LOCALE;
  const candidates = Array.isArray(systemLocales) ? systemLocales : [systemLocales];
  for (const candidate of candidates) {
    const match = matchLocale(candidate, codes);
    if (match !== "") return match;
  }
  return codes.includes(FALLBACK_LOCALE) ? FALLBACK_LOCALE : SOURCE_LOCALE;
}

/**
 * Create a Node-side translator over a set of packs (used by command output and
 * available for tests). Browser UI uses the equivalent embedded implementation.
 */
export function createTranslator(options = {}) {
  const packs = Array.isArray(options.packs) ? options.packs : [];
  const available = new Map();
  for (const pack of packs) {
    if (pack && LOCALE_CODE_RE.test(pack.code) && pack.code !== SOURCE_LOCALE) {
      available.set(pack.code, pack.messages || {});
    }
  }
  const language = resolveLanguageCode(
    options.language ?? "auto",
    [...available.keys()],
    options.systemLocale ?? [],
  );
  const fallbackMessages = available.get(FALLBACK_LOCALE) || {};
  const currentMessages = available.get(language) || {};
  const cache = new Map();

  function interpolate(text, vars) {
    if (vars === null || typeof vars !== "object") return text;
    return text.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (whole, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole,
    );
  }

  function pick(key, count, vars) {
    const own = (dict) => (Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : undefined);
    if (language === SOURCE_LOCALE) return interpolate(key, vars);
    const value = own(currentMessages) ?? own(fallbackMessages) ?? key;
    if (typeof value === "string") return interpolate(value, vars);
    if (value === null || typeof value !== "object") return key;
    let category = "other";
    try {
      let rules = cache.get(language);
      if (!rules && typeof Intl !== "undefined" && typeof Intl.PluralRules === "function") {
        rules = new Intl.PluralRules(language);
        cache.set(language, rules);
      }
      if (rules) category = rules.select(Number(count) || 0);
    } catch {
      category = Math.abs(Number(count) || 0) === 1 ? "one" : "other";
    }
    const picked =
      value[category] ?? value.other ?? value.many ?? value.few ?? value.one ?? value.zero ?? value.two;
    return typeof picked === "string" ? interpolate(picked, vars) : key;
  }

  return {
    language,
    /** Translate a source string. */
    t(key, vars) {
      return pick(key, 1, vars);
    },
    /** Translate a source string that may contain plural forms. */
    tn(count, key, vars) {
      return pick(key, Number(count) || 0, vars);
    },
  };
}
