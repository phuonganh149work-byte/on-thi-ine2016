// =========================================================
// data.js – Tải ngân hàng câu hỏi từ thư mục data/
// Thêm câu mới: chỉ cần thêm một mục vào file JSON tương ứng.
// =========================================================

export const DB = {
  meta: null,
  mcq: [],
  tf: [],
  essays: [],
  flashcards: [],
  handbook: null,
  essayExtra: new Map(), // case study + giải thích dễ hiểu cho từng câu tự luận
  byId: new Map(),   // tra cứu nhanh mọi câu theo id
};

async function getJSON(path, optional = false) {
  try {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    if (optional) return null;
    throw e;
  }
}

export async function loadAll() {
  const [meta, mcq, tf, essays, flash, handbook, extra] = await Promise.all([
    getJSON('data/meta.json'),
    getJSON('data/mcq.json'),
    getJSON('data/truefalse.json'),
    getJSON('data/essays.json'),
    getJSON('data/flashcards.json', true),
    getJSON('data/handbook.json', true),
    getJSON('data/essay_extra.json', true),
  ]);
  DB.essayExtra = new Map((extra || []).map(x => [x.id, x]));
  DB.meta = meta;
  DB.mcq = mcq.sort((a, b) => a.number - b.number);
  DB.tf = tf.sort((a, b) => a.number - b.number);
  DB.essays = essays.sort((a, b) => a.number - b.number);
  DB.flashcards = flash || [];
  DB.handbook = handbook;
  DB.byId.clear();
  for (const q of DB.mcq) DB.byId.set(q.id, { ...q, kind: 'mcq' });
  for (const q of DB.tf) DB.byId.set(q.id, { ...q, kind: 'tf' });
  for (const q of DB.essays) DB.byId.set(q.id, { ...q, kind: 'essay' });
}

// Tên chương theo số
export function chapterName(n) {
  const c = DB.meta.chapters.find(c => c.id === n);
  return c ? c.name : `Chương ${n}`;
}
export function chapterShort(n) {
  const c = DB.meta.chapters.find(c => c.id === n);
  return c ? c.short : `Ch.${n}`;
}

// Nhãn hiển thị cho một câu, ví dụ "TN 22", "Đ/S 5", "TL 3"
export function label(q) {
  const kind = q.kind || (q.id.startsWith('mcq') ? 'mcq' : q.id.startsWith('tf') ? 'tf' : 'essay');
  return { mcq: 'TN', tf: 'Đ/S', essay: 'TL' }[kind] + ' ' + q.number;
}

// Lấy danh sách tag (đã sắp xếp) có trong một tập câu hỏi
export function tagsOf(list) {
  const s = new Set();
  list.forEach(q => (q.tags || []).forEach(t => s.add(t)));
  return [...s].sort((a, b) => a.localeCompare(b, 'vi'));
}
