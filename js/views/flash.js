// =========================================================
// flash.js – Flashcard khái niệm (data/flashcards.json)
// Bấm thẻ hoặc phím Space để lật; 1 = Đã thuộc, 2 = Chưa thuộc; ← → chuyển thẻ.
// =========================================================
import { DB, chapterShort, label } from '../data.js';
import * as store from '../store.js';
import { esc, shuffle } from '../lib/util.js';
import { setKeyHandler } from '../lib/keys.js';

// Trạng thái phiên học (giữ khi chuyển trang trong cùng tab)
const sess = { chapter: 0, mode: 'all', order: null, i: 0, flipped: false };

function deck() {
  const s = store.get();
  return DB.flashcards.filter(c =>
    (!sess.chapter || c.chapter === sess.chapter) &&
    (sess.mode === 'all' || (sess.mode === 'unknown' ? s.flash[c.id] !== 'known' : s.flash[c.id] === 'known')));
}

export function render(root) {
  if (!DB.flashcards.length) { root.innerHTML = '<div class="page"><div class="card empty">Chưa có flashcard.</div></div>'; return; }
  const s = store.get();
  const known = DB.flashcards.filter(c => s.flash[c.id] === 'known').length;
  let cards = deck();
  // Giữ thứ tự đã xáo nếu bộ thẻ không đổi
  if (!sess.order || sess.order.length !== cards.length || !sess.order.every(id => cards.some(c => c.id === id))) {
    sess.order = cards.map(c => c.id); sess.i = 0;
  }
  cards = sess.order.map(id => DB.flashcards.find(c => c.id === id));
  if (sess.i >= cards.length) sess.i = 0;
  const c = cards[sess.i];

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Flashcard</h1>
      <p class="muted">${DB.flashcards.length} khái niệm then chốt · đã thuộc <b>${known}</b>/${DB.flashcards.length}</p></div></div>
    <div class="card"><div class="filters">
      <label>Chương<select id="ch"><option value="0">Tất cả</option>
        ${DB.meta.chapters.map(ch => `<option value="${ch.id}" ${sess.chapter === ch.id ? 'selected' : ''}>${esc(ch.short)} – ${esc(ch.name)}</option>`).join('')}</select></label>
      <label>Hiển thị<select id="mode">
        <option value="all" ${sess.mode === 'all' ? 'selected' : ''}>Tất cả thẻ</option>
        <option value="unknown" ${sess.mode === 'unknown' ? 'selected' : ''}>Chỉ thẻ chưa thuộc</option>
        <option value="known" ${sess.mode === 'known' ? 'selected' : ''}>Chỉ thẻ đã thuộc</option></select></label>
      <label>&nbsp;<button class="btn ghost" id="shuf">⤨ Xáo thẻ</button></label>
    </div></div>

    ${!c ? `<div class="card empty" style="margin-top:1rem">Không còn thẻ nào trong bộ lọc này${sess.mode === 'unknown' ? ' – bạn đã thuộc hết! 🎉' : ''}.</div>` : `
    <div class="q-top" style="margin-top:1rem"><span class="q-progress">Thẻ ${sess.i + 1}/${cards.length}</span>
      ${s.flash[c.id] ? `<span class="badge ${s.flash[c.id] === 'known' ? 'ok' : 'warn'}">${s.flash[c.id] === 'known' ? 'Đã thuộc' : 'Chưa thuộc'}</span>` : ''}</div>
    <div class="flashcard ${sess.flipped ? 'flipped' : ''}" id="fc" tabindex="0" role="button" aria-label="Lật thẻ">
      <div class="fc-face fc-front"><span class="badge">${esc(chapterShort(c.chapter))}</span>
        <div class="fc-term">${esc(c.front)}</div><div class="muted small">Bấm để lật<span class="kbd-only"> · phím <kbd>Space</kbd></span></div></div>
      <div class="fc-face fc-back"><span class="badge">${esc(chapterShort(c.chapter))}</span>
        <div class="fc-term small-term">${esc(c.front)}</div><div class="fc-def">${esc(c.back)}</div>
        ${c.related && c.related.length ? `<div class="small muted">Câu liên quan: ${c.related.map(id => DB.byId.get(id)).filter(Boolean)
          .map(q => `<a href="${q.kind === 'essay' ? '#/essay/' + q.id : '#/q/' + q.id}">${label(q)}</a>`).join(', ')}</div>` : ''}</div>
    </div>
    <div class="q-nav fc-nav">
      <button class="btn ghost" id="prev" ${sess.i ? '' : 'disabled'}>← Trước</button>
      <div class="btn-row"><button class="btn danger" id="no">✗ Chưa thuộc <kbd class="kbd-only">2</kbd></button><button class="btn ok-btn" id="yes">✓ Đã thuộc <kbd class="kbd-only">1</kbd></button></div>
      <button class="btn ghost" id="next" ${sess.i < cards.length - 1 ? '' : 'disabled'}>Sau →</button>
    </div>`}
  </div>`;

  const $ = q => root.querySelector(q);
  const rerender = () => render(root);
  $('#ch').addEventListener('change', e => { sess.chapter = Number(e.target.value); sess.order = null; sess.flipped = false; rerender(); });
  $('#mode').addEventListener('change', e => { sess.mode = e.target.value; sess.order = null; sess.flipped = false; rerender(); });
  $('#shuf').addEventListener('click', () => { sess.order = shuffle(deck().map(x => x.id)); sess.i = 0; sess.flipped = false; rerender(); });
  if (!c) { setKeyHandler(() => false); return; }

  const flip = () => { sess.flipped = !sess.flipped; $('#fc').classList.toggle('flipped', sess.flipped); };
  const go = d => { const j = sess.i + d; if (j < 0 || j >= cards.length) return; sess.i = j; sess.flipped = false; rerender(); };
  const mark = v => {
    store.setFlash(c.id, v);
    // Ở chế độ lọc, thẻ vừa đánh dấu có thể rời bộ thẻ: giữ nguyên vị trí để sang thẻ kế tiếp
    const leaves = sess.mode !== 'all' && ((sess.mode === 'unknown') === (v === 'known'));
    if (leaves) { sess.order = sess.order.filter(id => id !== c.id); sess.flipped = false; rerender(); }
    else if (sess.i < cards.length - 1) go(1);
    else rerender();
  };
  $('#fc').addEventListener('click', e => { if (!e.target.closest('a')) flip(); });
  $('#prev').addEventListener('click', () => go(-1));
  $('#next').addEventListener('click', () => go(1));
  $('#yes').addEventListener('click', () => mark('known'));
  $('#no').addEventListener('click', () => mark('unknown'));
  setKeyHandler(e => {
    if (e.key === ' ' || e.key === 'Enter') { flip(); return true; }
    if (e.key === 'ArrowRight') { go(1); return true; }
    if (e.key === 'ArrowLeft') { go(-1); return true; }
    if (e.key === '1') { mark('known'); return true; }
    if (e.key === '2') { mark('unknown'); return true; }
    return false;
  });
}
