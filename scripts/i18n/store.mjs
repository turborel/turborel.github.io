// The translations, kept between builds so nothing is translated twice:
//
//   <dir>/_source/<ab>.json   key -> the English segment
//   <dir>/<lang>/<ab>.json    key -> its translation
//
// Keys are hashes of the English (see segment.mjs), split by their first two
// characters into files small enough to review. A translation stays until
// its English changes, so a fix made by hand here is kept. In CI the
// directory is a worktree of the i18n branch (see .github/workflows/deploy.yml).

import fs from "node:fs";
import path from "node:path";

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.langs = new Map();
    this.dirty = new Set();
  }

  file(lang, shard) {
    return path.join(this.dir, lang, `${shard}.json`);
  }

  load(lang) {
    if (this.langs.has(lang)) return this.langs.get(lang);
    const map = new Map();
    const d = path.join(this.dir, lang);
    if (fs.existsSync(d)) {
      for (const f of fs.readdirSync(d)) {
        if (!f.endsWith(".json")) continue;
        for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(d, f), "utf8")))) map.set(k, v);
      }
    }
    this.langs.set(lang, map);
    return map;
  }

  get(lang, key) {
    return this.load(lang).get(key);
  }

  set(lang, key, value) {
    this.load(lang).set(key, value);
    this.dirty.add(`${lang}/${key.slice(0, 2)}`);
  }

  // Drops keys no longer on the site.
  prune(lang, keep) {
    const map = this.load(lang);
    for (const k of [...map.keys()]) if (!keep.has(k)) { map.delete(k); this.dirty.add(`${lang}/${k.slice(0, 2)}`); }
  }

  save() {
    for (const d of this.dirty) {
      const [lang, shard] = d.split("/");
      const entries = [...this.load(lang)].filter(([k]) => k.startsWith(shard)).sort(([a], [b]) => (a < b ? -1 : 1));
      const f = this.file(lang, shard);
      if (!entries.length) { fs.rmSync(f, { force: true }); continue; }
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, JSON.stringify(Object.fromEntries(entries), null, 1) + "\n");
    }
    this.dirty.clear();
  }
}
