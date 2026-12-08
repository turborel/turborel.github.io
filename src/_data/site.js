export default {
  name: "turborel",
  url: "https://turborel.com",
  description:
    "Turborel is an open-source, extensible relational database system written in Rust.",
  repo: "turborel/turborel",
  github: "https://github.com/turborel/turborel",
  newsletter: "https://forms.gle/YNJ5YGpBTFW9vvTj8",
  // The newsletter's sign-up forms (in every footer, and in the Cloud card)
  // post straight into that Google Form: its formResponse address, and the
  // name of its email field ("emailAddress" while the form collects email
  // addresses itself, set to "Responder input").
  newsletterPost:
    "https://docs.google.com/forms/d/e/1FAIpQLSdmwj_8NXL_K9LCGvJJmfEEBO2s84njMOE0PVrlB5Hpn2cwrw/formResponse",
  newsletterField: "emailAddress",
  // The Cloud button in the header (src/_includes/cloud.njk). While live is
  // false it opens a card about Cloud with the newsletter sign-up; set it to
  // true when cloud.turborel.com opens and it becomes a plain link there.
  cloud: {
    url: "https://cloud.turborel.com",
    live: false,
    // early access, a call booked with the founder, offered under the sign-up
    call: "https://calendar.app.google/XgXqU3BeGzZXKTN5A",
  },
  // The project's accounts, shown as icons in every page's footer next to
  // GitHub. Leave "" to hide one.
  social: {
    x: "https://x.com/turborel",
    bluesky: "", // https://bsky.app/profile/…
    mastodon: "", // https://…/@… (linked with rel="me", for verification)
    linkedin: "https://www.linkedin.com/company/turborel",
    reddit: "https://www.reddit.com/r/turborel",
    discord: "https://discord.gg/Fkf3ST2YPP",
    youtube: "https://www.youtube.com/@turborel",
    threads: "",
    instagram: "",
    facebook: "https://www.facebook.com/turborel",
  },
  // The bar across the top of the home page. Readers can close it; give a
  // new notice a new id and it shows again, even to those who closed the
  // last one. text: "" hides it. url: the whole bar links there, and
  // hover / hoverDark colour it while the pointer is on it (light and dark
  // themes; "" keeps it as it is). Without a url there's no hover colour.
  notice: {
    id: "cloud-early",
    text: "Turborel Cloud early access is open to a few teams. Talk to the founder →",
    url: "https://calendar.app.google/XgXqU3BeGzZXKTN5A",
    hover: "#FBE3DA", // pale ember
    hoverDark: "#3A1A17",
  },
  // Google Analytics: loaded only after a reader accepts it in the consent
  // bar (src/_includes/consent.njk). "" drops it, and the bar with it.
  analytics: "G-XDW3XF90B8",
  // For the privacy policy and terms (src/legal/). Fill these in before
  // publishing: an empty one shows as a highlighted gap on the page and
  // warns in the build.
  legal: {
    entity: "Turborel Inc.", // the legal name of the company, a Canadian federal corporation
    email: "hello@turborel.com", // where privacy and legal requests go
    address: "1163 Mathews Ave, Sarnia, ON N7V 3T7, Canada", // the company's postal address
    governingLaw: "the Province of Ontario and the federal laws of Canada that apply there", // a federal (CBCA) corporation, under Ontario law
    updated: "2026-11-29", // the policies' "Last updated" date; change it with them
  },
  author: "Turborel contributors",
  // The copyright holder (as in the Turborel repo's LICENSE) and owner of
  // the name and logos; shown in every page's footer.
  company: "Turborel Inc.",
  homePosts: 3, // newest blog posts listed on the home page
  homeReleases: 5, // newest releases listed on the home page
  year: new Date().getFullYear(),
};
