// Who translates: Anthropic's Claude, OpenAI, or a mock for trying the site
// locally. Each takes a language and a list of { id, src } segments and
// returns a Map of id -> translation; checking them is the caller's job.
//
//   TRANSLATE_PROVIDER  anthropic | openai | mock (default: whichever key
//                       is set, Anthropic first)
//   TRANSLATE_MODEL     the model (Anthropic: claude-opus-5-5 by default;
//                       OpenAI: required)
//   TRANSLATE_EFFORT    Anthropic's effort, low | medium | high (default low)
//   ANTHROPIC_API_KEY / OPENAI_API_KEY

export const SYSTEM = `You translate turborel.com, the website and documentation of Turborel, a relational database written in Rust, from English into the language the user names.

You get JSON: {"language": "...", "page": "...", "items": [{"id": "...", "text": "..."}]}. Translate every item's text and answer with {"items": [{"id": "...", "text": "..."}]}, one entry per item, same ids.

Markup. The text holds numbered tags standing for markup: <x0/> is something never translated (inline code, an icon, an image, a line break); <g1>...</g1> wraps words that are (a link, emphasis). Keep every tag exactly once, unchanged, with the words that belong inside it inside it. You may move tags to where the translated words go. Add no other markup. Write characters as they are: no HTML entities.

Keep in English, exactly as written:
- the names Turborel, Turborel Cloud, Turborel Studio, and other products, companies and projects (PostgreSQL, ClickHouse, MariaDB, SQLite, Rust, Kubernetes, GitHub, Linux, and so on)
- SQL keywords and statements (SELECT, CREATE TABLE, USING, ALTER TABLE ... USING), function, type, setting and system names (STORAGE.ENCODINGS, SERVER.TLS, TABLES.ENGINE), identifiers, file names, paths, commands, flags, URLs, version numbers and numbers with their units
- the row store and column store keep their meaning; translate the words "row store" and "column store" as a database engineer in that language would

Style. Write as the documentation of a serious database would read if first written in that language: plain, precise, concise, in the terms that language's database engineers use. Translate meaning, not word by word. Keep each item's length and tone; add nothing and leave nothing out. Short items are interface labels (Docs, Search, Notify me): translate them as the labels a well-made site in that language would use. Headings stay headings. Don't use colons or dashes where the English has none. If an item has nothing to translate (a name, code, a number), return it unchanged.`;

const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { id: { type: "string" }, text: { type: "string" } },
        required: ["id", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

export class TooLong extends Error {}

function request(lang, items, page) {
  return JSON.stringify({ language: lang.english, page, items: items.map((i) => ({ id: i.id, text: i.src })) });
}

function toMap(json) {
  const data = typeof json === "string" ? JSON.parse(json) : json;
  return new Map((data.items || []).map((i) => [String(i.id), i.text]));
}

async function anthropic() {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ maxRetries: 6 });
  const model = process.env.TRANSLATE_MODEL || "claude-opus-5-5";
  const effort = process.env.TRANSLATE_EFFORT || "low";
  return {
    name: `anthropic ${model}`,
    async translate(lang, items, page) {
      // Server-side fallbacks: should the model decline an item (a page on
      // encryption can trip a safety check), the request is re-run on a
      // fallback model rather than failing.
      const res = await client.beta.messages.create({
        model,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        output_config: { effort, format: { type: "json_schema", schema: SCHEMA } },
        messages: [{ role: "user", content: request(lang, items, page) }],
      });
      if (res.stop_reason === "max_tokens") throw new TooLong("max_tokens");
      if (res.stop_reason === "refusal") throw new Error(`refused (${res.stop_details?.category ?? "no category"})`);
      const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      return toMap(text);
    },
  };
}

async function openai() {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.TRANSLATE_MODEL;
  if (!model) throw new Error("TRANSLATE_MODEL must name an OpenAI model");
  const post = async (body, attempt = 0) => {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 6) {
      const wait = Number(res.headers.get("retry-after")) * 1000 || 2 ** attempt * 2000;
      await new Promise((r) => setTimeout(r, wait));
      return post(body, attempt + 1);
    }
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.json();
  };
  return {
    name: `openai ${model}`,
    async translate(lang, items, page) {
      const data = await post({
        model,
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: request(lang, items, page) }],
        response_format: { type: "json_schema", json_schema: { name: "translations", strict: true, schema: SCHEMA } },
      });
      const choice = data.choices?.[0];
      if (choice?.finish_reason === "length") throw new TooLong("length");
      if (choice?.message?.refusal) throw new Error(`refused: ${choice.message.refusal}`);
      return toMap(choice?.message?.content || "{}");
    },
  };
}

// Pseudo-translation, for seeing the switcher and the layouts without a key:
// accents on every letter and a third longer, tags kept. Never deployed: it
// writes to its own store (see translate.mjs).
function mock() {
  const map = { a: "á", e: "é", i: "í", o: "ó", u: "ü", c: "ç", n: "ñ", y: "ý", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ü", C: "Ç", N: "Ñ" };
  const pseudo = (s) => s.split(/(<\/?[xg]\d+\/?>)/).map((p, i) => (i % 2 ? p : p.replace(/[aeiouycnAEIOUCN]/g, (c) => map[c]))).join("");
  return {
    name: "mock",
    async translate(lang, items) {
      return new Map(items.map((i) => {
        const words = i.src.replace(/<\/?[xg]\d+\/?>/g, "").trim();
        const pad = words.length > 3 ? " " + "·".repeat(Math.ceil(words.length / 3)) : "";
        return [i.id, `${pseudo(i.src)}${pad}`];
      }));
    },
  };
}

export async function provider() {
  const want = process.env.TRANSLATE_PROVIDER || (process.env.ANTHROPIC_API_KEY ? "anthropic" : process.env.OPENAI_API_KEY ? "openai" : "");
  if (want === "anthropic") return anthropic();
  if (want === "openai") return openai();
  if (want === "mock") return mock();
  if (want) throw new Error(`unknown TRANSLATE_PROVIDER ${want}`);
  return null;
}
