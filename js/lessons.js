// שיעורים מדורגים: כל שיעור מוסיף מקשים חדשים על כל מה שנלמד לפניו
const LESSONS = [
  { title: "מורות: כ ח", keys: "כח", desc: "הנח את האצבעות המורות על כ (שמאל) ו-ח (ימין). מרגישים את הבליטות?" },
  { title: "אמות: ג ל", keys: "גל", desc: "האמה השמאלית על ג, האמה הימנית על ל." },
  { title: "קמיצות: ד ך", keys: "דך", desc: "הקמיצה השמאלית על ד, הקמיצה הימנית על ך." },
  { title: "זרתות: ש ף", keys: "שף", desc: "הזרת השמאלית על ש, הזרת הימנית על ף. זו כל השורה האמצעית!" },
  { title: "אמצע: ע י", keys: "עי", desc: "המורה השמאלית זזה ימינה ל-ע, המורה הימנית זזה שמאלה ל-י." },
  { title: "שורה עליונה: ר א ו ט", keys: "ראוט", desc: "מורות עולות: ר ו-א (שמאל), ט ו-ו (ימין)." },
  { title: "שורה עליונה: ק ן ם פ", keys: "קןםפ", desc: "ק – אמה שמאל, ן – אמה ימין, ם – קמיצה ימין, פ – זרת ימין." },
  { title: "שורה תחתונה: ה נ מ צ", keys: "המנצ", desc: "מורות יורדות: ה ו-נ (שמאל), מ ו-צ (ימין)." },
  { title: "שורה תחתונה: ב ס ז", keys: "בסז", desc: "ב – אמה שמאל, ס – קמיצה שמאל, ז – זרת שמאל." },
  { title: "שורה תחתונה: ת ץ", keys: "תץ", desc: "ת – אמה ימין, ץ – קמיצה ימין. עכשיו יש לך את כל האותיות!" },
  { title: "מילים נפוצות", type: "words", desc: "מילים אמיתיות עם כל האותיות." },
  { title: "משפטים", type: "sentences", desc: "משפטים מלאים עם פיסוק: נקודה (/) ופסיק (')." },
  { title: "תרגול מקשים חלשים", type: "weak", desc: "תרגול ממוקד במקשים שבהם טעית הכי הרבה." },
];

const FINAL_LETTERS = new Set("ךםןףץ");

function allowedKeysUpTo(index) {
  let s = "";
  for (let i = 0; i <= index && i < LESSONS.length; i++) s += LESSONS[i].keys || "";
  return s;
}

const ALL_LETTERS = allowedKeysUpTo(9);

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// מילה "מלאכותית" מתוך אותיות מותרות; אותיות סופיות רק בסוף מילה
function pseudoWord(allowed, focus) {
  const regular = [...allowed].filter(c => !FINAL_LETTERS.has(c));
  const finals = [...allowed].filter(c => FINAL_LETTERS.has(c));
  const focusRegular = [...focus].filter(c => !FINAL_LETTERS.has(c));
  const len = 2 + Math.floor(Math.random() * 4);
  let w = "";
  for (let i = 0; i < len; i++) {
    const last = i === len - 1;
    if (last && finals.length && Math.random() < 0.35) {
      const focusFinals = [...focus].filter(c => FINAL_LETTERS.has(c));
      w += focusFinals.length && Math.random() < 0.6 ? rand(focusFinals) : rand(finals);
    } else if (regular.length) {
      w += focusRegular.length && Math.random() < 0.5 ? rand(focusRegular) : rand(regular);
    } else {
      w += rand(finals);
    }
  }
  return w;
}

function wordsFrom(allowed) {
  const set = new Set(allowed);
  return WORDS.filter(w => [...w].every(c => set.has(c)));
}

function generateText(lessonIndex, weakKeys) {
  const lesson = LESSONS[lessonIndex];
  const WORD_COUNT = 25;

  if (lesson.type === "sentences") {
    return shuffle(SENTENCES).slice(0, 3).join(" ");
  }

  if (lesson.type === "words") {
    return shuffle(WORDS).slice(0, WORD_COUNT).join(" ");
  }

  if (lesson.type === "weak") {
    const weak = (weakKeys && weakKeys.length ? weakKeys : ["ע", "י", "ץ", "ז"]).filter(k => k.trim());
    const pool = WORDS.filter(w => weak.some(k => w.includes(k)));
    const out = [];
    for (let i = 0; i < WORD_COUNT; i++) {
      out.push(pool.length && Math.random() < 0.6 ? rand(pool) : pseudoWord(ALL_LETTERS, weak.join("")));
    }
    return out.join(" ");
  }

  const allowed = allowedKeysUpTo(lessonIndex);
  const focus = lesson.keys;
  const real = wordsFrom(allowed);
  const realFocus = real.filter(w => [...focus].some(c => w.includes(c)));
  const out = [];
  for (let i = 0; i < WORD_COUNT; i++) {
    if (real.length >= 4 && Math.random() < 0.5) {
      out.push(realFocus.length && Math.random() < 0.7 ? rand(realFocus) : rand(real));
    } else {
      out.push(pseudoWord(allowed, focus));
    }
  }
  return out.join(" ");
}
