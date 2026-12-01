// The homepage's accent words ("Back", "inside", "your") each get a few of
// the still life's shapes around them, which burst out of the word when it
// first comes into view (src/home.html draws them, styles and runs them).
//
// Each piece: shape, colour, size (w, h), place against the word (l/r/t/b),
// rotation, where it bursts from (fx, fy: towards the middle of the word)
// and how far it drifts on hover (hx, hy). In em of the heading, times k:
// the section headings are smaller than the tagline, so their shapes are
// drawn larger relative to the type.

const C = { white: "#FFFFFF", cream: "#F1DDD2", peach: "#F4B08A", orange: "#E58A5C" };

const SHAPES = {
  tri: (c) => `<svg viewBox="0 0 24 21"><path d="M2 19 12 2l10 17z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
  dot: (c) => `<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="6" fill="${c}"/></svg>`,
  zig: (c) => `<svg viewBox="0 0 40 14"><path d="M2 11 8 3l6 8 6-8 6 8 6-8 6 8" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  dash: (c) => `<svg viewBox="0 0 20 6"><rect width="20" height="6" rx="3" fill="${c}"/></svg>`,
  plus: (c) => `<svg viewBox="0 0 16 16"><path d="M8 2v12M2 8h12" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`,
};

const SETS = {
  // The cover: triangle, dot, zigzag, dash. A comma follows the word, so its
  // shapes sit above and below the line rather than beside it, and the
  // tagline wraps as it did without them.
  back: { k: 1.25, before: 0.08, after: 0, pieces: [
    { s: "tri", c: "white", w: .32, h: .28, l: -.3, t: -.26, rot: -12, fx: .6, fy: .3, hx: -.08, hy: -.08 },
    { s: "dot", c: "peach", w: .14, h: .14, r: -.2, b: -.16, fx: -.6, fy: .3, hx: .08, hy: -.1 },
    { s: "zig", c: "peach", w: .5, h: .18, r: -.5, t: -.24, fx: -.7, fy: -.1, hx: .1, hy: .04 },
    { s: "dash", c: "orange", w: .3, h: .09, l: .02, b: -.12, rot: -24, fx: .4, fy: -.4, hx: -.06, hy: .07 },
  ] },
  // Features: dots rising out of the word, a triangle and a dash.
  inside: { k: 1.6, after: 0.24, pieces: [
    { s: "dot", c: "peach", w: .1, h: .1, r: -.2, b: .1, fx: -.4, fy: -.2, hx: .04, hy: .02 },
    { s: "dot", c: "peach", w: .13, h: .13, r: -.36, b: .34, fx: -.5, fy: 0, hx: .08, hy: -.02 },
    { s: "dot", c: "white", w: .16, h: .16, r: -.5, b: .62, fx: -.6, fy: .3, hx: .12, hy: -.06 },
    { s: "tri", c: "white", w: .3, h: .27, l: -.4, b: -.04, rot: 16, fx: .6, fy: -.2, hx: -.08, hy: .06 },
    { s: "dash", c: "orange", w: .3, h: .09, l: .1, t: -.14, rot: 8, fx: .3, fy: .5, hx: -.04, hy: -.08 },
  ] },
  // Connect: a plus, a zigzag and a dot.
  your: { k: 1.6, after: 0.24, pieces: [
    { s: "plus", c: "white", w: .26, h: .26, l: -.36, t: -.02, rot: 12, fx: .5, fy: .3, hx: -.08, hy: -.06 },
    { s: "zig", c: "orange", w: .46, h: .16, r: -.56, t: -.04, rot: -8, fx: -.6, fy: .4, hx: .1, hy: -.06 },
    { s: "dot", c: "peach", w: .13, h: .13, r: -.24, b: .02, fx: -.4, fy: -.2, hx: .08, hy: .06 },
  ] },
};

const em = (v, k) => `${Math.round(v * k * 1000) / 1000}em`;

export default Object.fromEntries(
  Object.entries(SETS).map(([name, { k, before = 0.3, after, pieces }]) => [
    name,
    {
      style: `margin-left:${em(before, k)};margin-right:${em(after, k)}`,
      pieces: pieces.map((p, n) => {
        let style = `--n:${n};--w:${em(p.w, k)};--h:${em(p.h, k)};--fx:${em(p.fx, k)};--fy:${em(p.fy, k)};--hx:${em(p.hx, k)};--hy:${em(p.hy, k)};--rot:${p.rot || 0}deg`;
        for (const side of ["l", "r", "t", "b"]) if (p[side] !== undefined) style += `;--${side}:${em(p[side], k)}`;
        return { style, svg: SHAPES[p.s](C[p.c]) };
      }),
    },
  ])
);
