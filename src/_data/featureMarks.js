// The small shapes between the feature names on the home page ("What's
// inside"), one after each name but the last, each a different shape: none
// repeats. src/home.html draws them in order as each name's ::after. Add a
// shape here when a feature is added (src/_data/features.js); the list
// warns in the build when it runs short.
//
// Each: the shape's SVG (its viewBox in its own units) and its size in px.

const peach = "#F4B08A", orange = "#E58A5C", white = "#FFFFFF", cream = "#F1DDD2";

const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;

export default [
  { name: "dot", w: 9, h: 9, svg: svg("0 0 10 10", `<circle cx="5" cy="5" r="5" fill="${peach}"/>`) },
  { name: "triangle", w: 11, h: 10, svg: svg("0 0 22 20", `<path d="M11 0 22 20H0z" fill="${orange}"/>`) },
  { name: "diamond", w: 9, h: 9, svg: svg("0 0 10 10", `<path d="M5 0 10 5 5 10 0 5z" fill="${white}"/>`) },
  { name: "bar", w: 7, h: 13, svg: svg("0 0 14 26", `<rect x="4" y="1" width="6" height="24" rx="3" fill="${cream}" transform="rotate(25 7 13)"/>`) },
  { name: "ring", w: 10, h: 10, svg: svg("0 0 20 20", `<circle cx="10" cy="10" r="7.5" fill="none" stroke="${peach}" stroke-width="3.5"/>`) },
  { name: "open triangle", w: 12, h: 11, svg: svg("0 0 24 22", `<path d="M12 3 21.5 19.5h-19z" fill="none" stroke="${white}" stroke-width="3" stroke-linejoin="round"/>`) },
  { name: "plus", w: 10, h: 10, svg: svg("0 0 20 20", `<path d="M10 2v16M2 10h16" stroke="${orange}" stroke-width="4" stroke-linecap="round"/>`) },
  { name: "zigzag", w: 15, h: 7, svg: svg("0 0 30 14", `<path d="M2 11 8 3l6 8 6-8 6 8" fill="none" stroke="${cream}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`) },
  { name: "half-sun", w: 12, h: 6, svg: svg("0 0 24 12", `<path d="M0 12a12 12 0 0 1 24 0z" fill="${orange}"/>`) },
  { name: "square", w: 8, h: 8, svg: svg("0 0 10 10", `<rect width="10" height="10" fill="${peach}"/>`) },
  { name: "wave", w: 15, h: 6, svg: svg("0 0 30 12", `<path d="M2 6c4-6 9-6 13 0s9 6 13 0" fill="none" stroke="${white}" stroke-width="3" stroke-linecap="round"/>`) },
  { name: "cross", w: 9, h: 9, svg: svg("0 0 20 20", `<path d="M4 4l12 12M16 4 4 16" stroke="${peach}" stroke-width="4" stroke-linecap="round"/>`) },
  { name: "open diamond", w: 10, h: 10, svg: svg("0 0 20 20", `<path d="M10 2.5 17.5 10 10 17.5 2.5 10z" fill="none" stroke="${cream}" stroke-width="3" stroke-linejoin="round"/>`) },
  { name: "dots", w: 13, h: 5, svg: svg("0 0 26 10", `<circle cx="4" cy="5" r="3.5" fill="${orange}"/><circle cx="13" cy="5" r="3.5" fill="${orange}"/><circle cx="22" cy="5" r="3.5" fill="${orange}"/>`) },
  { name: "chevron", w: 11, h: 8, svg: svg("0 0 22 16", `<path d="M3 3l8 10 8-10" fill="none" stroke="${peach}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`) },
  { name: "sparkle", w: 11, h: 11, svg: svg("0 0 20 20", `<path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" fill="${white}"/>`) },
].map((m) => ({ ...m, url: `url("data:image/svg+xml,${encodeURIComponent(m.svg)}")` }));
