// =========================================================
// card.js – Dựng HTML cho thẻ câu hỏi và khối giải thích
// Dùng chung cho luyện tập, luyện lại câu sai, luyện đề, tìm kiếm, bản in.
// =========================================================
import { DB, chapterShort, label } from '../data.js';
import * as store from '../store.js';
import { esc, markTraps } from './util.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const DIFF = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó' };

// Dòng nhãn đầu thẻ: số câu, chương, độ khó, tag, cảnh báo
export function headerHTML(q, { showHistory = true } = {}) {
  const s = store.get();
  const a = s.answers[q.id];
  const b = [];
  b.push(`<span class="q-num">${q.kind === 'tf' ? 'Đúng/Sai' : 'Trắc nghiệm'} · Câu ${q.number}</span>`);
  b.push(`<span class="badge" title="Chương">${esc(chapterShort(q.chapter))}</span>`);
  if (q.difficulty) b.push(`<span class="badge tag">${DIFF[q.difficulty]}</span>`);
  if (q.calc) b.push(`<span class="badge tag">Bài tính</span>`);
  (q.tags || []).filter(t => t !== 'bài tính').forEach(t => b.push(`<span class="badge tag">${esc(t)}</span>`));
  if (q.needsReview) b.push(`<span class="badge warn" title="${esc(q.reviewNote || '')}">⚠ Cần đối chiếu giáo trình</span>`);
  if (showHistory && a) b.push(`<span class="badge ${a.last ? 'ok' : 'bad'}">Lần trước: ${a.last ? 'đúng' : 'sai'} (${a.c}/${a.n})</span>`);
  if (s.queue[q.id]) b.push(`<span class="badge warn">Trong hàng đợi ôn lại</span>`);
  return `<div class="badges">${b.join('')}</div>`;
}

// Thứ tự phương án hiển thị: mảng các khóa gốc, ví dụ ["C","A","D","B"]
export function optionOrder(q, shuffle) {
  const keys = LETTERS.filter(k => q.options[k] !== undefined);
  if (!shuffle) return keys;
  const a = keys.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Nút phương án trắc nghiệm. choice = khóa gốc đã chọn (hoặc null). reveal = hiện đúng/sai.
export function mcqOptionsHTML(q, order, choice, reveal) {
  return `<div class="options">${order.map((key, i) => {
    let cls = 'opt';
    if (choice === key) cls += ' picked';
    if (reveal) {
      if (key === q.answer) cls += ' correct';
      else if (key === choice) cls += ' wrong';
    }
    return `<button class="${cls}" data-key="${key}" ${reveal ? 'disabled' : ''}>
      <span class="letter">${LETTERS[i]}</span><span>${esc(q.options[key])}</span></button>`;
  }).join('')}</div>`;
}

// Nút Đúng / Sai. Lựa chọn lưu dưới dạng "T" (Đúng) hoặc "F" (Sai).
export function tfOptionsHTML(q, choice, reveal) {
  const btn = (val, text, hint) => {
    let cls = 'opt';
    const right = (val === 'T') === q.answer;
    if (choice === val) cls += ' picked';
    if (reveal) { if (right) cls += ' correct'; else if (choice === val) cls += ' wrong'; }
    return `<button class="${cls}" data-key="${val}" ${reveal ? 'disabled' : ''}>${text} <span class="muted small kbd-only">(${hint})</span></button>`;
  };
  return `<div class="tf-options">${btn('T', 'Đúng', 'phím Đ / 1')}${btn('F', 'Sai', 'phím S / 2')}</div>`;
}

export function statementHTML(q, revealed) {
  const showTraps = revealed || store.get().settings.trapBefore;
  return `<div class="q-text statement">${showTraps ? markTraps(q.statement, q.trapWords) : esc(q.statement)}</div>`;
}

export function isCorrect(q, choice) {
  return q.kind === 'tf' ? (choice === 'T') === q.answer : choice === q.answer;
}

// Khối tính toán: công thức → thay số → kết quả
export function calcHTML(c) {
  if (!c) return '';
  return `<div class="calc">
    <span class="k">Công thức</span><span>${esc(c.formula)}</span>
    <span class="k">Thay số</span><span>${esc(c.substitution)}</span>
    <span class="k">Kết quả</span><span class="result">${esc(c.resultText || c.result)}</span>
    ${c.meaning ? `<span class="k">Ý nghĩa</span><span>${esc(c.meaning)}</span>` : ''}
  </div>`;
}

function dupHTML(q) {
  if (!q.duplicates || !q.duplicates.length) return '';
  const links = q.duplicates.map(id => DB.byId.get(id)).filter(Boolean)
    .map(d => `<a href="#/q/${d.id}">${label(d)}</a>`).join(', ');
  return links ? `<p class="small muted">Câu trùng/gần trùng: ${links}</p>` : '';
}

function warnHTML(q) {
  if (!q.needsReview) return '';
  return `<div class="warn-box"><b>⚠ Cần đối chiếu giáo trình.</b> ${esc(q.reviewNote || '')}</div>`;
}

// Khối phản hồi đầy đủ sau khi trả lời (hoặc khi xem đáp án)
export function feedbackHTML(q, choice, order) {
  const answered = choice !== null && choice !== undefined;
  const ok = answered && isCorrect(q, choice);
  let verdict;
  if (q.kind === 'tf') {
    const ans = q.answer ? 'ĐÚNG' : 'SAI';
    verdict = !answered ? `Đáp án: ${ans}` : ok ? `✓ Chính xác – nhận định ${ans}` : `✗ Chưa đúng – nhận định này ${ans}`;
  } else {
    const shown = order ? LETTERS[order.indexOf(q.answer)] : q.answer;
    verdict = !answered ? `Đáp án: ${shown}` : ok ? '✓ Chính xác' : `✗ Chưa đúng – đáp án đúng là ${shown}`;
  }
  const cls = !answered ? 'ok' : ok ? 'ok' : 'bad';

  let body = `<p>${esc(q.explanation)}</p>`;
  if (q.calc) body += `<h4>Bài tính</h4>${calcHTML(q.calc)}`;
  if (q.kind === 'tf' && !q.answer && q.correction) {
    body += `<div class="fix-line"><b>Sửa lại cho đúng:</b> ${esc(q.correction)}</div>`;
  }
  if (q.kind !== 'tf' && q.distractors) {
    const ord = order || LETTERS;
    const items = ord.filter(k => k !== q.answer && q.distractors[k])
      .map(k => `<li><b>${LETTERS[ord.indexOf(k)]}.</b> ${esc(q.options[k])} – <span class="muted">${esc(q.distractors[k])}</span></li>`).join('');
    if (items) body += `<h4>Vì sao các phương án khác sai</h4><ul>${items}</ul>`;
  }
  if (q.sources && q.sources.length) body += `<h4>Căn cứ</h4><p class="small">${q.sources.map(esc).join(' · ')}</p>`;

  return `<div class="feedback ${cls}"><div class="verdict">${verdict}</div>
    <div class="explain">${body}</div>${warnHTML(q)}${dupHTML(q)}</div>`;
}

// Bookmark + ghi chú cá nhân
export function personalHTML(q) {
  const s = store.get();
  const bm = !!s.bookmarks[q.id];
  return `<div class="personal no-print">
    <div class="btn-row" style="margin-bottom:.5rem">
      <button class="btn ghost small js-bm" data-id="${q.id}">${bm ? '★ Đã bookmark' : '☆ Bookmark'}</button>
      <span class="muted small kbd-only">Phím <kbd>B</kbd></span>
    </div>
    <textarea class="js-note" data-id="${q.id}" placeholder="Ghi chú riêng cho câu này (tự lưu trên máy bạn)…">${esc(s.notes[q.id] || '')}</textarea>
  </div>`;
}

// Gắn sự kiện cho khối bookmark/ghi chú trong một vùng
export function bindPersonal(root) {
  root.querySelectorAll('.js-bm').forEach(btn => btn.addEventListener('click', () => {
    const on = store.toggleBookmark(btn.dataset.id);
    btn.textContent = on ? '★ Đã bookmark' : '☆ Bookmark';
  }));
  root.querySelectorAll('.js-note').forEach(ta => {
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => store.setNote(ta.dataset.id, ta.value), 400); });
  });
}
