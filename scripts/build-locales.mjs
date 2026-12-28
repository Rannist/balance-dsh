#!/usr/bin/env node
/**
 * Build the client-side built-in locale registry from `locales/*.json`.
 *
 * Each locale pack is a self-contained JSON document:
 *
 *   {
 *     "code": "ru",
 *     "label": "Русский",
 *     "messages": { "<Chinese source string>": "<translation>" }
 *   }
 *
 * A translated message may also be a plural-forms object:
 *
 *   " 个会话": { "one": " сессия", "few": " сессии", "many": " сессий", "other": " сессии" }
 *
 * The generated block is embedded in `lib/client.js` because the client bundle is
 * loaded as a single browser script. Runtime-only language packs do not need this
 * build step: they are discovered from `<DSH_HOME>/balance-dsh/locales/*.json`.
 *
 * Usage: node scripts/build-locales.mjs
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LOCALES_DIR = path.join(ROOT, "locales");
export const CLIENT_FILE = path.join(ROOT, "lib", "client.js");
export const START_MARKER = "    // @balance-dsh-locales-start";
export const END_MARKER = "    // @balance-dsh-locales-end";

const LOCALE_CODE_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const PLURAL_CATEGORIES = new Set(["zero", "one", "two", "few", "many", "other"]);
const SOURCE_LOCALE = "zh";
const SOURCE_LABEL = "简体中文";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Accept a string or a plural-forms object; return a clean copy, or null when invalid. */
export function normalizeMessageValue(value) {
  if (typeof value === "string") return value;
  if (!isPlainObject(value)) return null;
  const out = {};
  for (const [category, text] of Object.entries(value)) {
    if (!PLURAL_CATEGORIES.has(category) || typeof text !== "string") return null;
    out[category] = text;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** Validate one locale pack and return a normalized copy, or throw with a useful message. */
export function normalizeLocalePack(raw, fileName = "locale pack") {
  if (!isPlainObject(raw)) throw new Error(`${fileName}: expected a JSON object`);
  const code = typeof raw.code === "string" ? raw.code.trim().toLowerCase() : "";
  if (!LOCALE_CODE_RE.test(code) || code === "auto" || code === SOURCE_LOCALE) {
    throw new Error(`${fileName}: invalid locale code ${JSON.stringify(raw.code)} (expected e.g. "de" or "pt-BR")`);
  }
  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  if (label === "" || label.length > 64) {
    throw new Error(`${fileName}: "label" must be a non-empty string of at most 64 characters`);
  }
  if (!isPlainObject(raw.messages)) throw new Error(`${fileName}: "messages" must be an object`);
  const messages = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw.messages)) {
    if (key === "") throw new Error(`${fileName}: message keys must not be empty`);
    if (key === "__proto__" || key === "prototype" || key === "constructor") {
      throw new Error(`${fileName}: reserved message key ${JSON.stringify(key)}`);
    }
    const normalized = normalizeMessageValue(value);
    if (normalized === null) {
      throw new Error(`${fileName}: message ${JSON.stringify(key)} must be a string or a plural-forms object`);
    }
    messages[key] = normalized;
    count += 1;
    if (count > 6000) throw new Error(`${fileName}: too many messages (limit 6000)`);
  }
  if (count === 0) throw new Error(`${fileName}: "messages" must not be empty`);
  return { code, label, messages };
}

/** Load and validate every JSON locale pack from the repository's `locales/` directory. */
export function loadLocalePacks(dir = LOCALES_DIR) {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "en"));
  const packs = [];
  const seen = new Map();
  for (const name of files) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(path.join(dir, name), "utf8"));
    } catch (error) {
      throw new Error(`${name}: invalid JSON (${error instanceof Error ? error.message : String(error)})`);
    }
    const pack = normalizeLocalePack(parsed, name);
    if (seen.has(pack.code)) {
      // Two file names may point at the same language (`en.json`, `en-US.json`).
      // Keep the first (alphabetically) instead of silently shipping a duplicate.
      if (seen.get(pack.code) !== name) {
        throw new Error(`${name}: duplicate locale code ${JSON.stringify(pack.code)} (already defined in ${seen.get(pack.code)})`);
      }
      continue;
    }
    seen.set(pack.code, name);
    packs.push(pack);
  }
  if (packs.length === 0) throw new Error("locales/: at least one non-source locale pack is required");
  return packs;
}

function formatMessage(value) {
  if (typeof value === "string") return JSON.stringify(value);
  return "{ " + Object.entries(value).map(([category, text]) => `${JSON.stringify(category)}: ${JSON.stringify(text)}`).join(", ") + " }";
}

function formatMessages(messages) {
  const lines = Object.entries(messages).map(([key, value]) => `      ${JSON.stringify(key)}: ${formatMessage(value)},`);
  return "Object.freeze({\n" + lines.join("\n") + "\n    })";
}

/** Render the generated JavaScript block embedded at the top of `lib/client.js`. */
export function renderLocaleBlock(packs) {
  const lines = [
    START_MARKER,
    "    const I18N_BUILTIN = Object.freeze({",
    `      ${JSON.stringify(SOURCE_LOCALE)}: Object.freeze({ label: ${JSON.stringify(SOURCE_LABEL)}, messages: null }),`,
  ];
  for (const pack of packs) {
    lines.push(
      `      ${JSON.stringify(pack.code)}: Object.freeze({ label: ${JSON.stringify(pack.label)}, messages: ${formatMessages(pack.messages)} }),`,
    );
  }
  lines.push("    });");
  lines.push(`    const I18N_BUILTIN_ORDER = Object.freeze([${[SOURCE_LOCALE, ...packs.map((pack) => pack.code)].map((code) => JSON.stringify(code)).join(", ")}]);`);
  lines.push(END_MARKER);
  return lines.join("\n");
}

/** Replace the generated block in `lib/client.js` and return whether the file changed. */
export function buildLocales() {
  const packs = loadLocalePacks();
  const source = readFileSync(CLIENT_FILE, "utf8");
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const start = source.indexOf(START_MARKER);
  // Markers follow the file's existing line endings (the published client uses CRLF).
  const end = source.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start) {
    throw new Error("lib/client.js: locale markers not found (expected @balance-dsh-locales-start/end)");
  }
  const block = renderLocaleBlock(packs).split("\n").join(eol);
  const next = source.slice(0, start) + block + source.slice(end + END_MARKER.length);
  const changed = next !== source;
  if (changed) writeFileSync(CLIENT_FILE, next, "utf8");
  return { changed, packs };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { changed, packs } = buildLocales();
  console.log(
    `Locale build ${changed ? "updated" : "is up to date"}: ${packs.map((pack) => `${pack.code} (${Object.keys(pack.messages).length})`).join(", ")}`,
  );
}
