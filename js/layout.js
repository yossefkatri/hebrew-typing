// פריסת המקלדת העברית התקנית (SI-1452) לפי מיקום פיזי של המקש (KeyboardEvent.code)

const KEY_ROWS = [
  [
    { code: "KeyQ", he: "/", en: "q" }, { code: "KeyW", he: "'", en: "w" },
    { code: "KeyE", he: "ק", en: "e" }, { code: "KeyR", he: "ר", en: "r" },
    { code: "KeyT", he: "א", en: "t" }, { code: "KeyY", he: "ט", en: "y" },
    { code: "KeyU", he: "ו", en: "u" }, { code: "KeyI", he: "ן", en: "i" },
    { code: "KeyO", he: "ם", en: "o" }, { code: "KeyP", he: "פ", en: "p" },
  ],
  [
    { code: "KeyA", he: "ש", en: "a" }, { code: "KeyS", he: "ד", en: "s" },
    { code: "KeyD", he: "ג", en: "d" }, { code: "KeyF", he: "כ", en: "f", bump: true },
    { code: "KeyG", he: "ע", en: "g" }, { code: "KeyH", he: "י", en: "h" },
    { code: "KeyJ", he: "ח", en: "j", bump: true }, { code: "KeyK", he: "ל", en: "k" },
    { code: "KeyL", he: "ך", en: "l" }, { code: "Semicolon", he: "ף", en: ";" },
    { code: "Quote", he: ",", en: "'" },
  ],
  [
    { code: "KeyZ", he: "ז", en: "z" }, { code: "KeyX", he: "ס", en: "x" },
    { code: "KeyC", he: "ב", en: "c" }, { code: "KeyV", he: "ה", en: "v" },
    { code: "KeyB", he: "נ", en: "b" }, { code: "KeyN", he: "מ", en: "n" },
    { code: "KeyM", he: "צ", en: "m" }, { code: "Comma", he: "ת", en: "," },
    { code: "Period", he: "ץ", en: "." }, { code: "Slash", he: ".", en: "/" },
  ],
];

// אצבע לכל מקש: lp/lr/lm/li = שמאל זרת/קמיצה/אמה/מורה, ri/rm/rr/rp = ימין
const FINGER_OF_CODE = {
  KeyQ: "lp", KeyA: "lp", KeyZ: "lp",
  KeyW: "lr", KeyS: "lr", KeyX: "lr",
  KeyE: "lm", KeyD: "lm", KeyC: "lm",
  KeyR: "li", KeyF: "li", KeyV: "li", KeyT: "li", KeyG: "li", KeyB: "li",
  KeyY: "ri", KeyH: "ri", KeyN: "ri", KeyU: "ri", KeyJ: "ri", KeyM: "ri",
  KeyI: "rm", KeyK: "rm", Comma: "rm",
  KeyO: "rr", KeyL: "rr", Period: "rr",
  KeyP: "rp", Semicolon: "rp", Slash: "rp", Quote: "rp",
  Space: "th",
};

const FINGER_NAMES = {
  lp: "זרת שמאל", lr: "קמיצה שמאל", lm: "אמה שמאל", li: "מורה שמאל",
  ri: "מורה ימין", rm: "אמה ימין", rr: "קמיצה ימין", rp: "זרת ימין",
  th: "אגודל",
};

const CODE_TO_HE = {};
const HE_TO_CODE = {};
KEY_ROWS.flat().forEach(k => { CODE_TO_HE[k.code] = k.he; HE_TO_CODE[k.he] = k.code; });
CODE_TO_HE.Space = " ";
HE_TO_CODE[" "] = "Space";
