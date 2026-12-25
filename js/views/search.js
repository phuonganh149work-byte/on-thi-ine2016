// =========================================================
// search.js – Tìm kiếm toàn trang (đề, phương án, đáp án, giải thích),
// kèm danh sách câu đã bookmark và câu có ghi chú.
// Gõ không dấu vẫn tìm được.
// =========================================================
import { DB, label, chapterShort } from '../data.js';
import * as store from '../store.js';
import { esc, norm, noAccent } from '../lib/util.js';

let lastQuery = '';

// Gộp toàn bộ chữ của một câu để tìm kiếm
function haystack(q) {
  const parts = [q.question, q.statement, q.explanation, q.correction,
    ...(q.options ? Object.values(q.options) : []),
    ...(q.distractors ? Object.values(q.distractors) : []),
    ...(q.tags || []), ...(q.sources || []),
    ...(q.answer && Array.isArray(q.answer) ? q.answer : []),
    ...(q.keywords ? q.keywords.map(k => k.term) : []),
    store.get().notes[q.id] || ''];
  return parts.filter(Boolean).join(' \n ').replace(/\[\[|\]\]/g, '');
}

// Đoạn trích quanh vị trí khớp, tô vàng từ khóa
function snippet(text, term) {
  const t = noAccent(text);
  const pos = t.indexOf(noAccent(term));
  if (pos < 0) return esc(text.slice(0, 160));
  const start = Math.max(0, pos - 60);
  const raw = text.slice(start, pos + term.length + 100);
  const off = pos - start;
  return (start ? '…' : '') + esc(raw.slice(0, off)) + '<mark>' + esc(raw.slice(off, off + term.length)) + '</mark>' + esc(raw.slice(off + term.length)) + '…';
}

function itemHTML(q, term) {
  const href = q.kind === 'essay' ? `#/essay/${q.id}` : `#/q/${q.id}`;
  const title = q.question || q.statement;
  const body = term ? snippet(haystack(q), term) : esc(store.get().notes[q.id] || '');
  return `<a class="list-item" href="${href}"><span class="n">${label(q)}</span>
    <span class="t"><b>${esc(title)}</b><br><span class="small muted">${body}</span></span>
    <span class="badge">${esc(chapterShort(q.chapter))}</span></a>`;
}

export function render(root) {
  const s = store.get();
  const all = [...DB.byId.values()];
  const bms = all.filter(q => s.bookmarks[q.id]);
  const notes = all.filter(q => s.notes[q.id]);

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Tìm kiếm · Bookmark · Ghi chú</h1>
      <p class="muted">Tìm trong đề, phương án, đáp án, giải thích, đáp án tự luận và ghi chú của bạn. Gõ không dấu vẫn tìm được.</p></div></div>
    <div class="card">
      <input type="search" id="q" placeholder="Ví dụ: vốn đối ứng, OLI, greenwashing, 0,7%…" style="width:100%;font-size:1.05rem" value="${esc(lastQuery)}">
      <p class="small muted" id="count" style="margin-bottom:0"></p>
      <div class="list" id="results"></div>
    </div>
    <div class="grid cols-2" style="margin-top:1rem">
      <div class="card"><h3 style="margin-top:0">★ Đã bookmark (${bms.length})</h3>
        <div class="list">${bms.length ? bms.map(q => itemHTML(q, '')).join('') : '<p class="muted small">Chưa có câu nào.</p>'}</div></div>
      <div class="card"><h3 style="margin-top:0">✎ Có ghi chú (${notes.length})</h3>
        <div class="list">${notes.length ? notes.map(q => itemHTML(q, '')).join('') : '<p class="muted small">Chưa có ghi chú.</p>'}</div></div>
    </div>
  </div>`;

  const input = root.querySelector('#q');
  const run = () => {
    lastQuery = input.value;
    const term = norm(input.value);
    const out = root.querySelector('#results');
    if (term.length < 2) { out.innerHTML = ''; root.querySelector('#count').textContent = 'Nhập ít nhất 2 ký tự.'; return; }
    const key = noAccent(term);
    const hits = all.filter(q => noAccent(haystack(q)).includes(key));
    root.querySelector('#count').textContent = `${hits.length} kết quả`;
    out.innerHTML = hits.slice(0, 80).map(q => itemHTML(q, term)).join('');
  };
  input.addEventListener('input', run);
  // Điện thoại: không tự bật bàn phím che mất trang
  if (!matchMedia('(pointer: coarse)').matches) input.focus();
  run();
}
