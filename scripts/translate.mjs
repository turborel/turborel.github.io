#!/usr/bin/env node
// Translates the built site (_site) into the languages in
// scripts/i18n/languages.mjs, after Eleventy and before Pagefind:
//
//   1. Reads every page search engines index (its canonical is itself) and
//      splits it into segments (scripts/i18n/segment.mjs).
//   2. Sends the segments it has no translation for yet to the translator
//      (scripts/i18n/providers.mjs), checks each answer keeps its markup,
//      and keeps them in the store (scripts/i18n/store.mjs). Unchanged text
//      is never sent twice. With no API key it translates nothing new and
//      publishes what the store already has.
//   3. Writes each page to /<lang>/<path> once every one of its segments is
//      translated. A language goes live once its home page is; until then
//      it isn't linked from anywhere.
//   4. Links every page to its translations (hreflang, the language
//      switcher in the header), points translated pages' links at pages in
//      the same language, and adds them to the sitemap.
//
// Environment (and see providers.mjs):
//   TRANSLATE_LANGS        codes to build, comma separated (default: all)
//   TRANSLATE_MAX_MINUTES  stop sending new work after this (default 240)
//   TRANSLATE_CONCURRENCY  requests at once (default 12)
//   TRANSLATE_PRUNE        "1" drops stored translations no page uses
//   I18N_STORE             the store's folder (default .cache/i18n;
//                          .cache/i18n-mock for the mock translator)
//   I18N_MAX_MB            GitHub Pages' size limit, less room (default 950):
//                          languages past it are left out, last ones first

import fs from "node:fs";
import path from "node:path";
import { LANGUAGES, SOURCE } from "./i18n/languages.mjs";
import { load, segments, check } from "./i18n/segment.mjs";
import { provider as getProvider, TooLong } from "./i18n/providers.mjs";
import { Store } from "./i18n/store.mjs";

const SITE = path.resolve("_site");
const ORIGIN = "https://turborel.com";
const started = Date.now();
const MAX_MS = Number(process.env.TRANSLATE_MAX_MINUTES || 240) * 60_000;
const CONCURRENCY = Number(process.env.TRANSLATE_CONCURRENCY || 12);
const MAX_BYTES = Number(process.env.I18N_MAX_MB || 950) * 1e6;
const log = (...a) => console.log("[translate]", ...a);

const want = (process.env.TRANSLATE_LANGS || "").split(",").map((s) => s.trim()).filter(Boolean);
const langs = want.length ? LANGUAGES.filter((l) => want.includes(l.code)) : LANGUAGES;

const provider = await getProvider();
const storeDir = path.resolve(process.env.I18N_STORE || (provider?.name === "mock" ? ".cache/i18n-mock" : ".cache/i18n"));
const store = new Store(storeDir);

// ---- 0. a clean slate: last build's translated pages go ----
for (const l of LANGUAGES) fs.rmSync(path.join(SITE, l.code), { recursive: true, force: true });

// ---- 1. the pages, and their segments ----
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (p !== path.join(SITE, "pagefind")) walk(p, out); }
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}
const urlOf = (file) => "/" + path.relative(SITE, file).split(path.sep).join("/").replace(/(^|\/)index\.html$/, "$1");

const pages = [];
for (const file of walk(SITE)) {
  const url = urlOf(file);
  // as Eleventy wrote it, should this run twice on one build
  const html = fs.readFileSync(file, "utf8")
    .replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+">\n/g, "")
    .replace(/<details class="lang([^"]*)" data-i18n-switch>/g, '<details class="lang$1" data-i18n-switch hidden>')
    .replace(/<ul class="lang-list" translate="no">[\s\S]*?<\/ul>/g, '<ul class="lang-list" translate="no"></ul>');
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]?.replace(ORIGIN, "");
  const indexable = url !== "/404.html" && !/http-equiv="refresh"/i.test(html) && !/<meta name="robots" content="noindex/.test(html) && canon === url;
  pages.push({ file, url, html, canon, indexable, bytes: Buffer.byteLength(html) });
}
// the home page first, then by depth, so a run cut short still has whole sections
const translatable = pages.filter((p) => p.indexable).sort((a, b) => a.url.split("/").length - b.url.split("/").length || (a.url < b.url ? -1 : 1));
const sources = new Map(); // key -> src
const firstPage = new Map(); // key -> the page it's first on, as context
for (const p of translatable) {
  p.keys = new Set();
  for (const s of segments(load(p.html))) {
    p.keys.add(s.key);
    if (!sources.has(s.key)) { sources.set(s.key, s.src); firstPage.set(s.key, p.url); }
  }
}
const chars = [...sources.values()].reduce((a, s) => a + s.length, 0);
log(`${translatable.length} pages to translate, ${sources.size} distinct segments, ${(chars / 1e6).toFixed(2)}M characters`);
// the English beside the translations, for anyone reviewing them
if (provider) for (const [k, s] of sources) if (store.get("_source", k) !== s) store.set("_source", k, s);

// ---- 2. translate what's missing ----
let stopping = false;
const save = () => { try { store.save(); } catch (e) { console.error(e); } };
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { log(`${sig}: saving and stopping`); save(); process.exit(130); });

if (provider) {
  log(`translator: ${provider.name}`);
  const jobs = [];
  for (const lang of langs) {
    const missing = [...sources.keys()].filter((k) => store.get(lang.code, k) == null);
    if (!missing.length) continue;
    log(`${lang.code}: ${missing.length} segments to translate`);
    let chunk = [], size = 0;
    for (const k of missing) {
      const src = sources.get(k);
      if (chunk.length && (chunk.length >= 40 || size + src.length > 6000)) { jobs.push({ lang, keys: chunk }); chunk = []; size = 0; }
      chunk.push(k); size += src.length;
    }
    if (chunk.length) jobs.push({ lang, keys: chunk });
  }

  let done = 0, failed = 0, errorsInARow = 0;
  const run = async ({ lang, keys }, single = false) => {
    const items = keys.map((k) => ({ id: k, src: sources.get(k) }));
    let got;
    try {
      got = await provider.translate(lang, items, firstPage.get(keys[0]));
      errorsInARow = 0;
    } catch (e) {
      if (keys.length > 1 && (e instanceof TooLong || !single)) {
        const half = Math.ceil(keys.length / 2);
        await run({ lang, keys: keys.slice(0, half) }, true);
        await run({ lang, keys: keys.slice(half) }, true);
        return;
      }
      failed += keys.length;
      if (++errorsInARow >= 20) { stopping = true; console.error("[translate] 20 failures in a row; stopping:", e.message); }
      else console.error(`[translate] ${lang.code}: ${e.message}`);
      return;
    }
    const retry = [];
    for (const k of keys) {
      const out = got.get(k), err = check(sources.get(k), out);
      if (!err) store.set(lang.code, k, out.trim());
      else if (!single) retry.push(k);
      else { failed++; console.error(`[translate] ${lang.code} ${k}: ${err}`); }
    }
    for (const k of retry) await run({ lang, keys: [k] }, true);
  };

  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (!stopping && next < jobs.length) {
      if (Date.now() - started > MAX_MS) { if (!stopping) log("time's up; the rest waits for the next build"); stopping = true; break; }
      const job = jobs[next++];
      await run(job);
      if (++done % 25 === 0) { save(); log(`${done}/${jobs.length} requests`); }
    }
  }));
  log(`${done} requests, ${failed} segments failed`);
} else {
  log("no translator (no API key): publishing the translations already stored");
}

if (process.env.TRANSLATE_PRUNE === "1") {
  const keep = new Set(sources.keys());
  for (const l of [...langs, { code: "_source" }]) store.prune(l.code, keep);
}
save();

// ---- 3. what's ready to publish ----
const published = new Map(); // code -> Set of urls
for (const lang of langs) {
  const map = store.load(lang.code);
  published.set(lang.code, new Set(translatable.filter((p) => [...p.keys].every((k) => map.has(k))).map((p) => p.url)));
}
let live = langs.filter((l) => published.get(l.code).has("/"));

// GitHub Pages serves a site of up to 1 GB. Pagefind adds an index per
// language about two fifths the size of its pages.
const siteBytes = (() => { let b = 0; const du = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) du(p); else b += fs.statSync(p).size; } }; du(SITE); return b; })();
const sourceBytes = translatable.reduce((a, p) => a + p.bytes, 0);
let total = siteBytes + sourceBytes * 0.4;
const fits = [];
for (const l of live) {
  const add = translatable.filter((p) => published.get(l.code).has(p.url)).reduce((a, p) => a + p.bytes, 0) * 1.15 * 1.4;
  if (total + add > MAX_BYTES) { log(`${l.code} left out: the site would pass ${MAX_BYTES / 1e6} MB`); continue; }
  total += add; fits.push(l);
}
live = fits;
for (const lang of langs) if (!live.includes(lang)) published.set(lang.code, new Set());
log(live.length ? `live: ${live.map((l) => `${l.code} (${published.get(l.code).size} pages)`).join(", ")}; about ${(total / 1e6).toFixed(0)} MB with search` : "no language is ready yet; the switcher stays hidden");

// ---- 4. write the pages ----
const abs = (u) => ORIGIN + u;
const inLang = (code, url) => (code === "en" ? url : `/${code}${url}`);

// The versions of a page: [{lang, url}], English first.
function versions(url) {
  const out = [{ lang: SOURCE, url }];
  for (const l of live) if (published.get(l.code).has(url)) out.push({ lang: l, url: inLang(l.code, url) });
  return out;
}

const alternates = (vs) =>
  vs.length < 2 ? "" : vs.map((v) => `<link rel="alternate" hreflang="${v.lang.hreflang}" href="${abs(v.url)}">\n`).join("") + `<link rel="alternate" hreflang="x-default" href="${abs(vs[0].url)}">\n`;

// The switcher's list: every live language, to this page in it or, where
// it isn't translated, to that language's home page.
function switchList(canon, current) {
  const vs = new Map(versions(canon).map((v) => [v.lang.code, v.url]));
  const all = [SOURCE, ...live];
  return `<ul class="lang-list" translate="no">${all.map((l) => {
    const href = vs.get(l.code) || inLang(l.code, "/");
    const dir = l.dir ? ` dir="${l.dir}"` : "";
    return `<li><a href="${href}" hreflang="${l.hreflang}" lang="${l.hreflang}"${dir}${l.code === current ? ' aria-current="true"' : ""}>${l.name}</a></li>`;
  }).join("")}</ul>`;
}
const SWITCH_EMPTY = '<ul class="lang-list" translate="no"></ul>';
const SWITCH_HIDDEN = /<details class="lang([^"]*)" data-i18n-switch hidden(="")?>/g;

function localize(href, code) {
  const m = href.match(/^(?:https:\/\/turborel\.com)?(\/(?!\/)[^?#]*)([?#].*)?$/);
  if (!m) return href;
  let p = m[1];
  if (!/\.[a-z0-9]+$/i.test(p) && !p.endsWith("/")) p += "/";
  return published.get(code).has(p) ? `/${code}${p}${m[2] || ""}` : href;
}

let written = 0;
for (const lang of live) {
  const map = store.load(lang.code);
  for (const p of translatable) {
    if (!published.get(lang.code).has(p.url)) continue;
    const $ = load(p.html);
    const segs = segments($);
    for (const kind of ["attr", "head", "text"]) for (const s of segs) if (s.kind === kind) s.apply(map.get(s.key));
    $("html").attr("lang", lang.hreflang);
    if (lang.dir) $("html").attr("dir", lang.dir);
    $("a[href]").each((_, a) => { a.attribs.href = localize(a.attribs.href, lang.code); });
    $("form[action]").each((_, f) => { f.attribs.action = localize(f.attribs.action, lang.code); });
    const own = abs(inLang(lang.code, p.url));
    $('link[rel="canonical"]').attr("href", own);
    $('meta[property="og:url"]').attr("content", own);
    $("head").append(alternates(versions(p.url)));
    const sw = $("details[data-i18n-switch]");
    sw.removeAttr("hidden");
    sw.find("ul.lang-list").replaceWith(switchList(p.url, lang.code));
    const out = path.join(SITE, lang.code, p.url.endsWith("/") ? p.url + "index.html" : p.url);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, $.html());
    written++;
  }
}

// English pages: the switchers (the header's and the footer's) and, on indexed pages, the alternates. Edited
// as text, so their markup stays byte for byte as Eleventy wrote it.
let touched = 0;
if (live.length) {
  for (const p of pages) {
    let html = p.html;
    const canon = p.canon && pages.some((q) => q.url === p.canon && q.indexable) ? p.canon : null;
    if (html.includes(SWITCH_EMPTY)) {
      html = html.replace(SWITCH_HIDDEN, '<details class="lang$1" data-i18n-switch>').replaceAll(SWITCH_EMPTY, switchList(canon || "/", "en"));
    }
    if (p.indexable) html = html.replace("</head>", alternates(versions(p.url)) + "</head>");
    if (html !== p.html) { fs.writeFileSync(p.file, html); touched++; }
  }
} else {
  for (const p of pages) if (p.html !== fs.readFileSync(p.file, "utf8")) fs.writeFileSync(p.file, p.html);
}

// The sitemap: each translated page beside its English one.
const sm = path.join(SITE, "sitemap.xml");
if (live.length && fs.existsSync(sm)) {
  const xml = fs.readFileSync(sm, "utf8");
  const extra = [];
  for (const m of xml.matchAll(/<url><loc>https:\/\/turborel\.com([^<]*)<\/loc>(<lastmod>[^<]*<\/lastmod>)?<\/url>/g)) {
    for (const l of live) if (published.get(l.code).has(m[1])) extra.push(`  <url><loc>${abs(inLang(l.code, m[1]))}</loc>${m[2] || ""}</url>`);
  }
  fs.writeFileSync(sm, xml.replace("</urlset>", extra.join("\n") + (extra.length ? "\n" : "") + "</urlset>"));
}

log(`wrote ${written} translated pages, linked ${touched} English pages, in ${((Date.now() - started) / 1000).toFixed(0)}s`);
