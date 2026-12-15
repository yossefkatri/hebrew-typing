// מנוע האימון: הצגת טקסט, קליטת הקשות, סטטיסטיקה ושמירה ב-localStorage

const STORAGE_KEY = "hebrewTyping.v1";
const PASS_ACCURACY = 95;

const $ = id => document.getElementById(id);

const store = loadStore();

const state = {
  lessonIndex: store.lastLesson || 0,
  text: "",
  pos: 0,
  errors: 0,
  typed: 0,
  startTime: null,
  endTime: null,
  hadErrorAt: new Set(),
  sessionMisses: {},
  englishLayout: false,
  timer: null,
};

// ---------- אחסון ----------
function loadStore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (s) return { keyStats: {}, best: {}, history: [], ...s };
  } catch (e) { /* ignore */ }
  return { keyStats: {}, best: {}, history: [], lastLesson: 0 };
}

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function recordKey(ch, ok) {
  if (ch === " ") return;
  const s = store.keyStats[ch] || (store.keyStats[ch] = { hits: 0, misses: 0 });
  ok ? s.hits++ : s.misses++;
}

function weakKeys(limit = 6) {
  return Object.entries(store.keyStats)
    .filter(([, s]) => s.hits + s.misses >= 5 && s.misses > 0)
    .map(([k, s]) => [k, s.misses / (s.hits + s.misses)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

// ---------- מקלדת ----------
function buildKeyboard() {
  const kb = $("keyboard");
  kb.innerHTML = "";
  KEY_ROWS.forEach((row, ri) => {
    const r = document.createElement("div");
    r.className = "kb-row row-" + ri;
    row.forEach(k => {
      const el = document.createElement("div");
      el.className = "key f-" + FINGER_OF_CODE[k.code] + (k.bump ? " bump" : "");
      el.dataset.code = k.code;
      el.innerHTML = `<span class="he">${k.he}</span><span class="en">${k.en}</span>`;
      r.appendChild(el);
    });
    kb.appendChild(r);
  });
  const sr = document.createElement("div");
  sr.className = "kb-row";
  sr.innerHTML = `<div class="key space f-th" data-code="Space"><span class="he">רווח</span></div>`;
  kb.appendChild(sr);
}

function keyEl(code) {
  return document.querySelector(`.key[data-code="${code}"]`);
}

function highlightNextKey() {
  document.querySelectorAll(".key.target").forEach(k => k.classList.remove("target"));
  const ch = state.text[state.pos];
  const hint = $("fingerHint");
  if (ch === undefined) { hint.textContent = ""; return; }
  const code = HE_TO_CODE[ch];
  if (code) keyEl(code)?.classList.add("target");
  if ($("optFingerHint").checked && code) {
    const label = ch === " " ? "רווח" : ch;
    hint.textContent = `${label} ← ${FINGER_NAMES[FINGER_OF_CODE[code]]}`;
  } else {
    hint.textContent = ch && !code ? "(Shift + המקש)" : "";
  }
}

function flashKey(code, cls) {
  const el = keyEl(code);
  if (!el) return;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 180);
}

function renderHeatmap() {
  const on = $("optHeatmap").checked;
  document.querySelectorAll(".key").forEach(el => {
    const he = CODE_TO_HE[el.dataset.code];
    const s = store.keyStats[he];
    if (on && s && s.hits + s.misses > 0) {
      const rate = s.misses / (s.hits + s.misses);
      el.style.setProperty("--heat", Math.min(1, rate * 4).toFixed(2));
      el.classList.add("heat");
    } else {
      el.classList.remove("heat");
      el.style.removeProperty("--heat");
    }
  });
}

// ---------- שיעורים ----------
function renderLessonList() {
  const ol = $("lessonList");
  ol.innerHTML = "";
  LESSONS.forEach((l, i) => {
    const li = document.createElement("li");
    const best = store.best[i];
    li.className = (i === state.lessonIndex ? "active " : "") + (best && best.acc >= PASS_ACCURACY ? "passed" : "");
    li.innerHTML = `<span>${l.title}</span>` +
      (best ? `<small>${best.wpm} מל"ד · ${best.acc}%</small>` : "");
    li.onclick = () => selectLesson(i);
    ol.appendChild(li);
  });
}

function renderWeakKeys() {
  const box = $("weakKeys");
  const list = weakKeys();
  box.innerHTML = list.length
    ? list.map(([k, r]) => `<span class="chip">${k} <small>${Math.round(r * 100)}%</small></span>`).join("")
    : "<small>עוד אין מספיק נתונים</small>";
}

function selectLesson(i) {
  state.lessonIndex = i;
  store.lastLesson = i;
  saveStore();
  startLesson();
}

function startLesson() {
  const lesson = LESSONS[state.lessonIndex];
  $("lessonTitle").textContent = `שיעור ${state.lessonIndex + 1}: ${lesson.title}`;
  $("lessonDesc").textContent = lesson.desc;
  state.text = generateText(state.lessonIndex, weakKeys().map(([k]) => k));
  state.pos = 0;
  state.errors = 0;
  state.typed = 0;
  state.startTime = null;
  state.endTime = null;
  state.hadErrorAt = new Set();
  state.sessionMisses = {};
  clearInterval(state.timer);
  $("resultModal").classList.add("hidden");
  renderText();
  renderLessonList();
  renderWeakKeys();
  renderHeatmap();
  updateStats();
  $("textBox").focus();
}

// ---------- טקסט ----------
function renderText() {
  const box = $("textBox");
  box.innerHTML = "";
  // עוטפים כל מילה כדי שלא תישבר באמצע שורה
  let word = document.createElement("span");
  word.className = "word";
  [...state.text].forEach((ch, i) => {
    const s = document.createElement("span");
    s.className = "ch" + (ch === " " ? " sp" : "");
    s.textContent = ch === " " ? " " : ch;
    s.dataset.i = i;
    word.appendChild(s);
    if (ch === " ") {
      box.appendChild(word);
      word = document.createElement("span");
      word.className = "word";
    }
  });
  box.appendChild(word);
  updateCursor();
}

function charEl(i) {
  return $("textBox").querySelector(`.ch[data-i="${i}"]`);
}

function updateCursor() {
  document.querySelectorAll(".ch.current").forEach(e => e.classList.remove("current"));
  const el = charEl(state.pos);
  if (el) {
    el.classList.add("current");
    el.scrollIntoView({ block: "nearest" });
  }
  highlightNextKey();
}

// ---------- קלט ----------
function resolveChar(e) {
  const k = e.key;
  if (/^[א-ת]$/.test(k)) {
    state.englishLayout = false;
  } else if (/^[a-zA-Z]$/.test(k)) {
    state.englishLayout = true;
  }
  $("layoutWarning").classList.toggle("hidden", !state.englishLayout);
  if (state.englishLayout && !e.shiftKey && CODE_TO_HE[e.code] !== undefined) {
    return CODE_TO_HE[e.code];
  }
  return k;
}

function onKeyDown(e) {
  if (!$("resultModal").classList.contains("hidden")) {
    if (e.key === "Enter") { e.preventDefault(); startLesson(); }
    return;
  }
  if (e.key === "Escape") { e.preventDefault(); startLesson(); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key.length !== 1) return;
  e.preventDefault();

  if (state.pos >= state.text.length) return;
  const typed = resolveChar(e);
  const expected = state.text[state.pos];

  if (!state.startTime) {
    state.startTime = Date.now();
    state.timer = setInterval(updateStats, 500);
  }
  state.typed++;

  const el = charEl(state.pos);
  if (typed === expected) {
    if (!state.hadErrorAt.has(state.pos)) recordKey(expected, true);
    el.classList.add(state.hadErrorAt.has(state.pos) ? "fixed" : "ok");
    el.classList.remove("wrong");
    flashKey(e.code, "pressed");
    state.pos++;
    if (state.pos >= state.text.length) finish();
    else updateCursor();
  } else {
    state.errors++;
    if (!state.hadErrorAt.has(state.pos)) {
      state.hadErrorAt.add(state.pos);
      recordKey(expected, false);
      if (expected !== " ") state.sessionMisses[expected] = (state.sessionMisses[expected] || 0) + 1;
    }
    el.classList.add("wrong");
    flashKey(e.code, "miss");
  }
  updateStats();
}

// ---------- סטטיסטיקה ----------
function calc() {
  const end = state.endTime || Date.now();
  const ms = state.startTime ? end - state.startTime : 0;
  const minutes = ms / 60000;
  const wpm = minutes > 0 ? Math.round((state.pos / 5) / minutes) : 0;
  const acc = state.typed ? Math.round(((state.typed - state.errors) / state.typed) * 100) : 100;
  return { ms, wpm, acc };
}

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function updateStats() {
  const { ms, wpm, acc } = calc();
  $("statWpm").textContent = wpm;
  $("statAcc").textContent = acc + "%";
  $("statTime").textContent = fmtTime(ms);
  $("statProgress").textContent = Math.round((state.pos / state.text.length) * 100) + "%";
}

function finish() {
  state.endTime = Date.now();
  clearInterval(state.timer);
  updateCursor();
  const { ms, wpm, acc } = calc();
  const i = state.lessonIndex;

  const prev = store.best[i];
  // שיא = הכי מהיר מבין הסבבים שעברו את סף הדיוק; עד שעוברים – הסבב המדויק ביותר
  const passed = acc >= PASS_ACCURACY;
  const prevPassed = prev && prev.acc >= PASS_ACCURACY;
  if (!prev || (passed && (!prevPassed || wpm > prev.wpm)) || (!prevPassed && acc > prev.acc)) {
    store.best[i] = { wpm, acc };
  }
  store.history.push({ lesson: i, wpm, acc, date: new Date().toISOString() });
  if (store.history.length > 500) store.history.shift();
  saveStore();

  $("resWpm").textContent = wpm;
  $("resAcc").textContent = acc + "%";
  $("resTime").textContent = fmtTime(ms);
  $("resultTitle").textContent = acc >= PASS_ACCURACY ? "כל הכבוד! 🎉" : "כמעט! נסה שוב 💪";
  $("resMsg").textContent = acc >= PASS_ACCURACY
    ? "עברת את השיעור. אפשר להמשיך לשיעור הבא, או לחזור כדי לשפר מהירות."
    : `כדי לעבור צריך דיוק של ${PASS_ACCURACY}% לפחות. האט קצת והתרכז בדיוק.`;
  const misses = Object.entries(state.sessionMisses).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("resWeak").textContent = misses.length
    ? "טעויות בסבב הזה: " + misses.map(([k, n]) => `${k} (${n})`).join(", ")
    : "בלי אף טעות!";
  $("resultModal").classList.remove("hidden");
  renderLessonList();
  renderWeakKeys();
  renderHeatmap();
}

function nextLesson() {
  selectLesson(Math.min(state.lessonIndex + 1, LESSONS.length - 1));
}

// ---------- אפשרויות ----------
function loadOptions() {
  const o = store.options || {};
  if (o.hideKeyboard !== undefined) $("optHideKeyboard").checked = o.hideKeyboard;
  if (o.fingerHint !== undefined) $("optFingerHint").checked = o.fingerHint;
  applyOptions();
}

function applyOptions() {
  $("keyboard").classList.toggle("hidden-kb", $("optHideKeyboard").checked);
  store.options = {
    hideKeyboard: $("optHideKeyboard").checked,
    fingerHint: $("optFingerHint").checked,
  };
  saveStore();
  highlightNextKey();
  renderHeatmap();
}

// ---------- אתחול ----------
function init() {
  buildKeyboard();
  loadOptions();
  ["optHideKeyboard", "optFingerHint", "optHeatmap"].forEach(id => {
    $(id).addEventListener("change", () => { applyOptions(); $("textBox").focus(); });
  });
  $("btnRestart").onclick = startLesson;
  $("btnNext").onclick = nextLesson;
  $("resAgain").onclick = startLesson;
  $("resNext").onclick = nextLesson;
  $("resetStats").onclick = () => {
    if (!confirm("למחוק את כל הסטטיסטיקה וההתקדמות?")) return;
    store.keyStats = {}; store.best = {}; store.history = [];
    saveStore();
    startLesson();
  };
  document.addEventListener("keydown", onKeyDown);
  startLesson();
}

init();
