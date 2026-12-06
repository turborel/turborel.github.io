// Splits a built page into the pieces of text a translator sees, and puts
// translations back. A piece ("segment") is a run of text and inline markup,
// a paragraph, a list item, a heading, a link's words, with the markup
// replaced by numbered tags the translator keeps:
//
//   Run <x0/> to start <g1>the server</g1>.
//
// <xN/> stands for something that's never translated (inline code, an icon,
// an image, a line break); <gN>...</gN> for inline markup around words that
// are (a link, bold, a span). The original markup goes back in by number, so
// the translator can move words around but can't change a link, a class or
// a line of code. Code blocks, scripts, styles and anything marked
// translate="no" are left alone.
//
// Attributes people read (alt, title, aria-label, placeholder) and the
// head's title and descriptions are segments of plain text.

import crypto from "node:crypto";
import * as cheerio from "cheerio";

// Never translated, never looked into.
const SKIP = new Set(["script", "style", "pre", "textarea", "template", "noscript", "svg", "math", "iframe", "object", "video", "audio", "canvas", "head", "select"]);
// Inline elements kept whole as <xN/>: their content isn't prose.
const ATOM = new Set(["code", "kbd", "samp", "var", "svg", "math", "img", "picture", "br", "wbr", "input", "select", "textarea", "iframe", "video", "audio", "canvas", "script", "style", "noscript", "object"]);
// Inline elements whose words are translated, wrapped as <gN>...</gN>.
const INLINE = new Set(["a", "abbr", "b", "bdi", "bdo", "cite", "data", "del", "dfn", "em", "i", "ins", "label", "mark", "q", "s", "small", "span", "strong", "sub", "sup", "time", "u", "button", "font"]);
const ATTRS = ["alt", "title", "aria-label", "placeholder"];
const HEAD = [
  'meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]',
  'meta[property="og:image:alt"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]',
];
const LETTER = /\p{L}/u;

export function key(src) {
  return crypto.createHash("sha256").update(src).digest("hex").slice(0, 16);
}

const noTranslate = (n) => n.attribs && (n.attribs.translate === "no" || "data-i18n-skip" in n.attribs);
const isTag = (n) => n.type === "tag" || n.type === "script" || n.type === "style";
const isAtom = (n) => isTag(n) && (ATOM.has(n.name) || noTranslate(n));

// Is this node text, or inline markup holding only text and inline markup?
function inlineOnly(n) {
  if (n.type === "text" || n.type === "comment") return true;
  if (!isTag(n)) return false;
  if (isAtom(n)) return true;
  if (!INLINE.has(n.name)) return false;
  return (n.children || []).every(inlineOnly);
}

function hasLetters(nodes) {
  for (const n of nodes) {
    if (n.type === "text" && LETTER.test(n.data)) return true;
    if (isTag(n) && !isAtom(n) && hasLetters(n.children || [])) return true;
  }
  return false;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const unesc = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

// nodes -> the tagged string a translator sees, remembering what each tag
// stands for in ctx.
function encode($, nodes, ctx) {
  let out = "";
  for (const n of nodes) {
    if (n.type === "text") out += esc(n.data);
    else if (n.type === "comment") continue;
    else if (isAtom(n)) {
      const id = ctx.n++;
      ctx.atoms[id] = n;
      out += `<x${id}/>`;
    } else if (isTag(n)) {
      const id = ctx.n++;
      ctx.tags[id] = n;
      out += `<g${id}>` + encode($, n.children || [], ctx) + `</g${id}>`;
    }
  }
  return out;
}

function openTag(n) {
  let s = "<" + n.name;
  for (const [k, v] of Object.entries(n.attribs || {})) s += v === "" ? ` ${k}` : ` ${k}="${escAttr(v)}"`;
  return s + ">";
}

// The tags a tagged string uses, in order: [{kind: "x"|"open"|"close", id}].
function tagsOf(s) {
  return [...s.matchAll(/<x(\d+)\/>|<g(\d+)>|<\/g(\d+)>/g)].map((m) =>
    m[1] != null ? { kind: "x", id: +m[1] } : m[2] != null ? { kind: "open", id: +m[2] } : { kind: "close", id: +m[3] });
}

// Does a translation keep every tag of its source, once each, properly
// nested? (The words around them may move.) Returns an error or null.
export function check(src, out) {
  if (typeof out !== "string" || !out.trim()) return "empty";
  const a = tagsOf(src), b = tagsOf(out);
  const sig = (t) => t.map((x) => x.kind + x.id).sort().join(",");
  if (sig(a) !== sig(b)) return "tags differ";
  const stack = [];
  for (const t of b) {
    if (t.kind === "open") stack.push(t.id);
    else if (t.kind === "close" && stack.pop() !== t.id) return "tags misnested";
  }
  if (stack.length) return "tags unclosed";
  const bare = (s) => s.replace(/<\/?[xg]\d+\/?>/g, "");
  if (LETTER.test(bare(src)) && !/[\p{L}\p{N}]/u.test(bare(out))) return "no words";
  if (/<(?![xg]\d+\/?>|\/g\d+>)[a-z!/]/i.test(out)) return "stray markup";
  return null;
}

// A translation (tagged string) -> HTML, putting the original markup back.
function decode($, out, ctx) {
  let html = "", last = 0;
  for (const m of out.matchAll(/<x(\d+)\/>|<g(\d+)>|<\/g(\d+)>/g)) {
    html += esc(unesc(out.slice(last, m.index)));
    if (m[1] != null) html += $.html(ctx.atoms[+m[1]]);
    else if (m[2] != null) html += openTag(ctx.tags[+m[2]]);
    else html += `</${ctx.tags[+m[3]].name}>`;
    last = m.index + m[0].length;
  }
  return html + esc(unesc(out.slice(last)));
}

// Puts the nodes parsed from html where a run of sibling nodes was.
function replace(nodes, html) {
  const parent = nodes[0].parent;
  const kids = parent.children;
  const at = kids.indexOf(nodes[0]);
  const fresh = cheerio.load(html, null, false).root()[0].children;
  for (const n of fresh) n.parent = parent;
  kids.splice(at, nodes.length, ...fresh);
  for (let i = Math.max(0, at - 1); i < Math.min(kids.length, at + fresh.length + 1); i++) {
    kids[i].prev = kids[i - 1] || null;
    kids[i].next = kids[i + 1] || null;
  }
}

function split(src) {
  const lead = src.match(/^\s*/)[0], trail = src.slice(lead.length).match(/\s*$/)[0];
  return { lead, core: src.slice(lead.length, src.length - trail.length), trail };
}

// Every segment of a parsed page. Each has its tagged source (src), its key
// and apply(translation) to put a translation in its place. Apply the "attr"
// ones before the "text" ones: a run of text puts its markup back as it is
// then, translated titles and alt text included.
export function segments($) {
  const found = [];

  const addRun = (nodes) => {
    if (!hasLetters(nodes)) return;
    // Only markup, no words of its own between (a row of links, a link
    // around an icon and a label)? Then each piece is its own segment, so
    // "Docs" is translated once for every page it's on.
    if (nodes.every((n) => n.type !== "text" || !n.data.trim())) {
      for (const n of nodes) if (isTag(n) && !isAtom(n)) addRun(n.children || []);
      return;
    }
    const ctx = { n: 0, atoms: {}, tags: {} };
    const raw = encode($, nodes, ctx).replace(/\s+/g, " ");
    const { lead, core, trail } = split(raw);
    if (!core) return;
    found.push({
      kind: "text",
      src: core,
      apply(out) {
        const html = (lead ? " " : "") + decode($, out, ctx) + (trail ? " " : "");
        replace(nodes, html);
      },
    });
  };

  const walk = (el) => {
    const kids = el.children || [];
    let run = [];
    const flush = () => { if (run.length) addRun(run); run = []; };
    for (const n of kids) {
      if (n.type === "text" || n.type === "comment" || (isTag(n) && inlineOnly(n))) {
        run.push(n);
      } else {
        flush();
        if (isTag(n) && !SKIP.has(n.name) && !noTranslate(n)) walk(n);
      }
    }
    flush();
  };
  const body = $("body")[0];
  if (body) walk(body);

  // the head: the title, then descriptions and the like
  const title = $("head > title");
  if (title.length && LETTER.test(title.text())) {
    const src = esc(title.text().replace(/\s+/g, " ").trim());
    found.push({ kind: "head", src, apply: (out) => title.text(unesc(out)) });
  }
  for (const sel of HEAD) {
    $(sel).each((_, m) => {
      const v = (m.attribs.content || "").replace(/\s+/g, " ").trim();
      if (LETTER.test(v)) found.push({ kind: "head", src: esc(v), apply: (out) => { m.attribs.content = unesc(out); } });
    });
  }

  // attributes people read, outside what's skipped
  const visit = (el) => {
    for (const n of el.children || []) {
      if (!isTag(n) || noTranslate(n)) continue;
      for (const a of ATTRS) {
        const v = n.attribs[a];
        if (v && LETTER.test(v)) {
          const src = esc(v.replace(/\s+/g, " ").trim());
          found.push({ kind: "attr", src, apply: (out) => { n.attribs[a] = unesc(out); } });
        }
      }
      if (n.name === "input" && /^(submit|button)$/.test(n.attribs.type || "") && LETTER.test(n.attribs.value || "")) {
        const src = esc(n.attribs.value.trim());
        found.push({ kind: "attr", src, apply: (out) => { n.attribs.value = unesc(out); } });
      }
      if (n.name !== "svg" && !SKIP.has(n.name)) visit(n);
    }
  };
  if (body) visit(body);

  for (const s of found) s.key = key(s.src);
  return found;
}

export const load = (html) => cheerio.load(html);
