// The languages turborel.com is translated into, in order of priority: the
// first are the biggest database markets. A language goes live on the site
// only once its home page and the pages it links to are translated (see
// scripts/translate.mjs), so adding one here is safe at any time.
//
//   code     the folder it lives under (/de/, /zh-hans/), lower case
//   hreflang the BCP 47 tag search engines and <html lang> get
//   name     its own name for itself, as the switcher lists it
//   english  its name in English, for the translator's instructions
//   dir      "rtl" for languages written right to left

export const SOURCE = { code: "en", hreflang: "en", name: "English", english: "English" };

export const LANGUAGES = [
  { code: "zh-hans", hreflang: "zh-Hans", name: "简体中文", english: "Simplified Chinese" },
  { code: "ja", hreflang: "ja", name: "日本語", english: "Japanese" },
  { code: "de", hreflang: "de", name: "Deutsch", english: "German" },
  { code: "fr", hreflang: "fr", name: "Français", english: "French" },
  { code: "es", hreflang: "es", name: "Español", english: "Spanish" },
  { code: "pt-br", hreflang: "pt-BR", name: "Português (Brasil)", english: "Brazilian Portuguese" },
  { code: "ko", hreflang: "ko", name: "한국어", english: "Korean" },
  { code: "zh-hant", hreflang: "zh-Hant", name: "繁體中文", english: "Traditional Chinese" },
  { code: "it", hreflang: "it", name: "Italiano", english: "Italian" },
  { code: "nl", hreflang: "nl", name: "Nederlands", english: "Dutch" },
  { code: "pl", hreflang: "pl", name: "Polski", english: "Polish" },
  { code: "tr", hreflang: "tr", name: "Türkçe", english: "Turkish" },
  { code: "id", hreflang: "id", name: "Bahasa Indonesia", english: "Indonesian" },
  { code: "vi", hreflang: "vi", name: "Tiếng Việt", english: "Vietnamese" },
  { code: "ru", hreflang: "ru", name: "Русский", english: "Russian" },
  { code: "uk", hreflang: "uk", name: "Українська", english: "Ukrainian" },
  { code: "cs", hreflang: "cs", name: "Čeština", english: "Czech" },
  { code: "sv", hreflang: "sv", name: "Svenska", english: "Swedish" },
  { code: "ro", hreflang: "ro", name: "Română", english: "Romanian" },
  { code: "hu", hreflang: "hu", name: "Magyar", english: "Hungarian" },
  { code: "el", hreflang: "el", name: "Ελληνικά", english: "Greek" },
  { code: "hi", hreflang: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "th", hreflang: "th", name: "ไทย", english: "Thai" },
  { code: "ar", hreflang: "ar", name: "العربية", english: "Arabic", dir: "rtl" },
  { code: "he", hreflang: "he", name: "עברית", english: "Hebrew", dir: "rtl" },
];
