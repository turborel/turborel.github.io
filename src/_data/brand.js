// The press kit on /brand/ (src/brand.njk): the artwork in
// src/assets/brand/, as SVG and as PNGs that scripts/brand.mjs draws from
// them (npm run brand), and the zip of it all.
//
// Each item: file (the SVG's name, without .svg), a label, the tile behind
// its preview (light, for the dark artwork; dark, for the white; round, cropped
// to a circle as profile pictures are, on light, or round-dark, on dark), the
// PNGs to draw, each by width or height in pixels, and any other files
// offered with it (extra, already in src/assets/brand/).

import { readFileSync } from "node:fs";

// The colours, read from the site's stylesheet on every build, so the page
// always shows the palette as it is, in the light theme and the dark. Each
// role is a CSS variable (the dark theme's override, else the same) or a
// rule's background in each theme. A role that can't be found stops the
// build rather than showing a stale colour.
const ROLES = [
  { name: "Page", light: { rule: ["body", "background"] }, dark: { rule: ["body", "background"] } },
  { name: "Bar", light: { v: "--maroon-deep" }, dark: { rule: [".relbar", "background"] } },
  { name: "Sheet", light: { rule: [".sheet", "background"] }, dark: { rule: [".sheet", "background"] } },
  { name: "Headings", v: "--maroon-ink" },
  { name: "Text", v: "--ink" },
  { name: "Muted text", v: "--muted" },
  { name: "Links", v: "--rust" },
  { name: "Accent", v: "--accent" },
  { name: "Band", v: "--band" },
  { name: "Rules", v: "--rule" },
];

function palette() {
  const css = readFileSync(new URL("../assets/css/site.css", import.meta.url), "utf8");
  const at = css.indexOf("/* ---- dark mode");
  const [lightCss, darkCss] = [css.slice(0, at), css.slice(at)];
  const vars = (block) => Object.fromEntries([...(block || "").matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const light = vars(lightCss.match(/:root\s*\{([^}]*)\}/)?.[1]);
  const dark = { ...light, ...vars(darkCss.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1]) };
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // A rule's value: in the light theme the first plain `sel {`; in the dark,
  // the `:where(:root[data-theme="dark"]) … sel …` rule that sets it.
  const rule = (theme, [sel, prop]) => {
    const re = theme === "dark"
      ? new RegExp(`:where\\(:root\\[data-theme="dark"\\]\\)[^{]*\\s${esc(sel)}[,\\s{][^{]*\\{[^}]*?${prop}:\\s*(#[0-9A-Fa-f]{3,6})`)
      : new RegExp(`(?:^|\\n)${esc(sel)}\\s*\\{[^}]*?${prop}:\\s*([^;]+);`);
    return (theme === "dark" ? darkCss : lightCss).match(re)?.[1].trim();
  };
  const value = (theme, spec, table) => {
    let out = spec.v ? table[spec.v] : rule(theme, spec.rule);
    const m = out?.match(/^var\((--[\w-]+)\)$/);
    if (m) out = table[m[1]];
    return out;
  };
  return ROLES.map((r) => {
    const row = { name: r.name, light: value("light", r.light || r, light), dark: value("dark", r.dark || r, dark) };
    for (const t of ["light", "dark"]) {
      if (!/^#[0-9A-Fa-f]{3,8}$/.test(row[t] || "")) throw new Error(`brand.js: no ${t} colour for "${r.name}" in site.css (got ${row[t]})`);
      row[t] = row[t].toUpperCase().replace(/^#([0-9A-F])([0-9A-F])([0-9A-F])$/, "#$1$1$2$2$3$3");
    }
    return row;
  });
}

const px = (file, ...sizes) =>
  sizes.map((s) => (s.w ? { name: `${file}-${s.w}w.png`, width: s.w } : { name: `${file}-${s.h}h.png`, height: s.h }));

export default {
  zip: "turborel-brand.zip",
  // README.txt in the zip.
  readme: [
    "Turborel brand assets",
    "https://turborel.com/brand/",
    "",
    "\"Turborel\", \"Turborel Studio\", their logos, the icon, the mascots and the",
    "product icons are trademarks of Turborel Inc. You may use these files,",
    "unaltered, to refer to or link to Turborel, as described at",
    "https://turborel.com/brand/ and in the trademark policy:",
    "https://github.com/turborel/turborel/blob/main/TRADEMARK.md",
    "For anything else, ask first: hello@turborel.com",
  ].join("\n"),
  groups: [
    {
      id: "logo",
      title: "Logo",
      note: "The wordmark. Use the maroon one on light backgrounds and the white one on dark.",
      items: [
        { file: "turborel-logo", label: "Logo", tile: "light", pngs: px("turborel-logo", { w: 1414 }, { w: 2828 }) },
        { file: "turborel-logo-white", label: "Logo, white", tile: "dark", pngs: px("turborel-logo-white", { w: 1414 }, { w: 2828 }) },
      ],
    },
    {
      id: "icon",
      title: "Icon",
      note: "The mark on its own, for where the full logo won’t fit.",
      items: [
        { file: "turborel-icon", label: "Icon", tile: "light", pngs: px("turborel-icon", { h: 512 }, { h: 1024 }, { h: 2048 }) },
        { file: "turborel-icon-white", label: "Icon, white", tile: "dark", pngs: px("turborel-icon-white", { h: 512 }, { h: 1024 }, { h: 2048 }) },
      ],
    },
    {
      id: "avatar",
      title: "Avatar",
      note: "Turborel’s profile picture on GitHub, LinkedIn, X and elsewhere. Square, with the spiral inside the circle most sites crop it to. Upload the largest PNG; the site makes the smaller ones.",
      items: [
        { file: "turborel-avatar-dark", label: "Avatar, dark", tile: "round", pngs: px("turborel-avatar-dark", { w: 400 }, { w: 1024 }, { w: 2048 }, { w: 4096 }) },
        { file: "turborel-avatar-light", label: "Avatar, light", tile: "round-dark", pngs: px("turborel-avatar-light", { w: 400 }, { w: 1024 }, { w: 2048 }, { w: 4096 }) },
      ],
    },
    {
      id: "mascot",
      title: "Mascot",
      note: "The spiral in cream on maroon, for stickers, slides and merch.",
      items: [
        { file: "turborel-mascot", label: "Mascot", tile: "light", pngs: px("turborel-mascot", { h: 600 }, { h: 1200 }) },
      ],
    },
    {
      id: "studio-logo",
      title: "Studio logo",
      note: "Turborel Studio’s wordmark, with its ribbon. Black on light backgrounds, white on dark.",
      items: [
        { file: "turborel-studio-logo", label: "Studio logo", tile: "light", pngs: px("turborel-studio-logo", { w: 1150 }, { w: 2300 }) },
        { file: "turborel-studio-logo-white", label: "Studio logo, white", tile: "dark", pngs: px("turborel-studio-logo-white", { w: 1150 }, { w: 2300 }) },
      ],
    },
    {
      id: "icons",
      title: "Product icons",
      note: "The Turborel server (turboreld), the command-line client and Turborel Studio, each with the Windows (.ico) and macOS (.icns) icons they ship with.",
      items: [
        { file: "turboreld", label: "Server", tile: "dark", pngs: px("turboreld", { w: 256 }, { w: 1024 }), extra: ["turboreld.ico", "turboreld.icns"] },
        { file: "turborel-cli", label: "CLI", tile: "dark", pngs: px("turborel-cli", { w: 256 }, { w: 1024 }), extra: ["turborel-cli.ico", "turborel-cli.icns"] },
        { file: "turborel-studio", label: "Studio", tile: "dark", pngs: px("turborel-studio", { w: 256 }, { w: 1024 }), extra: ["turborel-studio.ico", "turborel-studio.icns"] },
      ],
    },
    {
      id: "product-mascots",
      title: "Product mascots",
      note: "The artwork inside each product icon, on its own and on a transparent background: the server’s helix, the CLI’s prompt and Studio’s ribbon.",
      items: [
        { file: "turboreld-mascot", label: "Server helix", tile: "light", pngs: px("turboreld-mascot", { h: 512 }, { h: 1024 }, { h: 2048 }) },
        { file: "turborel-cli-mascot", label: "CLI prompt", tile: "light", pngs: px("turborel-cli-mascot", { w: 512 }, { w: 1024 }, { w: 2048 }) },
        { file: "turborel-studio-mascot", label: "Studio ribbon", tile: "light", pngs: px("turborel-studio-mascot", { h: 512 }, { h: 1024 }, { h: 2048 }) },
      ],
    },
  ],
  colors: palette(),

  // The typefaces, as site.css sets them (--serif, --sans, --mono). All
  // three are free under the SIL Open Font License, from Google Fonts.
  fonts: [
    { name: "EB Garamond", css: "var(--serif)", role: "Headings, the Turborel wordmark in the site header, and the homepage's large type.", weights: "Regular to ExtraBold, with italics", sample: "Relational Is <em>Back</em>", url: "https://fonts.google.com/specimen/EB+Garamond" },
    { name: "Work Sans", css: "var(--sans)", role: "Body text, navigation, buttons and labels.", weights: "Regular to Bold, with italics", sample: "One database, embedded or distributed.", url: "https://fonts.google.com/specimen/Work+Sans" },
    { name: "IBM Plex Mono", css: "var(--mono)", role: "Code, commands and query output.", weights: "Regular and SemiBold", sample: "SELECT * FROM turborel;", url: "https://fonts.google.com/specimen/IBM+Plex+Mono" },
  ],
};
