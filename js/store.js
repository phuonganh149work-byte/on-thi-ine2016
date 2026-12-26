// =========================================================
// store.js – Lưu tiến độ của từng người trên máy của họ (localStorage)
// Mọi thao tác đọc/ghi đều bọc try/catch: trình duyệt ẩn danh hoặc bị chặn
// bộ nhớ vẫn dùng được, chỉ là không lưu lại sau khi đóng tab.
// =========================================================

const KEY = 'ine2016:v1';
const VERSION = 1;

// Cấu trúc mặc định của tiến độ
function defaults() {
  return {
    version: VERSION,
    answers: {},    // { "mcq-001": { n: số lần làm, c: số lần đúng, last: true/false, choice: "B", t: thời điểm } }
    queue: {},      // hàng đợi câu sai: { "mcq-001": { streak: số lần đúng liên tiếp, added: thời điểm } }
    bookmarks: {},  // { "mcq-001": true }
    notes: {},      // { "mcq-001": "ghi chú" }
    explains: {},   // giải thích gần nhất của câu đúng/sai: { "tf-001": { text, t } }
    essays: {},     // { "essay-05": { best: điểm/10, text: bài làm tốt nhất, t, tries } }
    exams: [],      // lịch sử luyện đề: [{ t, ids, answers, essayText, score, total, essayScores, essayAvg, minutes, limit }]
    activeExam: null, // đề đang làm dở: { start, limit, ids, answers, essayText } – tải lại trang vẫn làm tiếp được
    flash: {},      // { "fc-001": "known" | "unknown" }
    settings: {
      theme: 'light',
      shuffleOptions: false,   // đảo thứ tự phương án trắc nghiệm
      trapBefore: false,       // tô từ bẫy ngay trước khi trả lời (mặc định: chỉ sau khi trả lời)
      examMinutes: 60,
    },
  };
}

let state = load();
let saveWarned = false;

function load() {
  const base = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    return merge(base, data);
  } catch (e) {
    console.warn('Không đọc được tiến độ, dùng dữ liệu trống.', e);
    return base;
  }
}

// Gộp dữ liệu đã lưu vào cấu trúc mặc định (để bản cũ thiếu trường mới vẫn chạy)
function merge(base, data) {
  if (!data || typeof data !== 'object') return base;
  const out = { ...base };
  for (const k of Object.keys(base)) {
    if (data[k] === undefined) continue;
    if (k === 'settings') out.settings = { ...base.settings, ...data.settings };
    else if (Array.isArray(base[k])) out[k] = Array.isArray(data[k]) ? data[k] : base[k];
    else if (typeof base[k] === 'object') out[k] = (data[k] && typeof data[k] === 'object') ? data[k] : base[k];
    else out[k] = data[k];
  }
  out.version = VERSION;
  return out;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    if (!saveWarned) {
      saveWarned = true;
      window.dispatchEvent(new CustomEvent('toast', { detail: 'Không lưu được tiến độ trên trình duyệt này (bộ nhớ bị chặn hoặc đầy).' }));
    }
  }
  window.dispatchEvent(new Event('progress-changed'));
}

export function get() { return state; }

// ---------- Ghi nhận kết quả trả lời ----------
// Mọi chế độ (luyện tập, câu sai, luyện đề) đều gọi hàm này.
export function recordAnswer(id, correct, choice) {
  const a = state.answers[id] || { n: 0, c: 0 };
  a.n += 1;
  if (correct) a.c += 1;
  a.last = !!correct;
  a.choice = choice;
  a.t = Date.now();
  state.answers[id] = a;

  // Cập nhật hàng đợi câu sai: sai -> vào hàng đợi (reset chuỗi đúng);
  // đúng khi đang trong hàng đợi -> tăng chuỗi, đủ 2 lần liên tiếp thì rời hàng đợi.
  let leftQueue = false;
  if (!correct) {
    state.queue[id] = { streak: 0, added: (state.queue[id] && state.queue[id].added) || Date.now() };
  } else if (state.queue[id]) {
    state.queue[id].streak += 1;
    if (state.queue[id].streak >= 2) { delete state.queue[id]; leftQueue = true; }
  }
  save();
  return { leftQueue, streak: state.queue[id] ? state.queue[id].streak : null };
}

export function toggleBookmark(id) {
  if (state.bookmarks[id]) delete state.bookmarks[id];
  else state.bookmarks[id] = true;
  save();
  return !!state.bookmarks[id];
}

export function setNote(id, text) {
  if (text && text.trim()) state.notes[id] = text;
  else delete state.notes[id];
  save();
}

export function setSetting(k, v) { state.settings[k] = v; save(); }

export function saveEssay(id, score, text) {
  const cur = state.essays[id] || { best: -1, tries: 0 };
  cur.tries += 1;
  let improved = false;
  if (score > cur.best) { cur.best = score; cur.text = text; cur.t = Date.now(); improved = true; }
  state.essays[id] = cur;
  save();
  return improved;
}

export function addExam(rec) { state.exams.push(rec); save(); }
// Đề đang làm: lưu thường xuyên (mỗi lần chọn đáp án / gõ bài) nên không phát sự kiện cập nhật thanh bên
export function setActiveExam(ex) {
  state.activeExam = ex;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* bộ nhớ bị chặn: vẫn làm bài được trong tab này */ }
}
export function setFlash(id, v) { state.flash[id] = v; save(); }

// ---------- Xuất / nhập / xóa tiến độ ----------
export function exportJSON() {
  return JSON.stringify({ app: 'ine2016', exported: new Date().toISOString(), data: state }, null, 2);
}

export function importJSON(text) {
  const obj = JSON.parse(text);               // lỗi cú pháp sẽ ném ra ngoài để giao diện báo
  const data = obj && obj.app === 'ine2016' ? obj.data : obj;
  if (!data || typeof data !== 'object' || !data.answers) throw new Error('File không phải tiến độ của website này.');
  state = merge(defaults(), data);
  save();
}

export function resetAll() {
  const theme = state.settings.theme;
  state = defaults();
  state.settings.theme = theme;
  save();
}
