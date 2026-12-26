// =========================================================
// why.js – Phần giải thích bắt buộc của câu đúng/sai
// Người học phải chọn Đúng/Sai VÀ viết lý do thì mới xem được đáp án.
// Website không chấm được lập luận: người học tự đối chiếu với lời giải mẫu.
// =========================================================
import * as store from '../store.js';
import { esc } from './util.js';

export const MIN_WORDS = 5;

export function countWords(text) {
  const t = (text || '').trim();
  return t ? t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length : 0;
}
export const enough = text => countWords(text) >= MIN_WORDS;

// Ô nhập giải thích
export function whyInputHTML(q, text) {
  return `<div class="why"><label for="why-${q.id}">Vì sao bạn chọn như vậy? <span class="muted small">(bắt buộc, ít nhất ${MIN_WORDS} chữ)</span></label>
    <textarea class="why-in" id="why-${q.id}" data-why="${q.id}" placeholder="Viết lý do ngắn gọn. Nếu chọn Sai, chỉ ra chỗ sai và sửa lại cho đúng…">${esc(text || '')}</textarea></div>`;
}

// Lời giải thích đã viết, hiện cạnh lời giải mẫu
export function whyShownHTML(text, title = 'Giải thích của bạn') {
  const t = (text || '').trim();
  return `<div class="why-shown"><h4>${title}</h4>${t ? `<p>${esc(t)}</p>` : '<p class="muted">Chưa viết giải thích.</p>'}</div>`;
}

// Tự đối chiếu (chỉ hỏi khi đã chọn đúng; chọn sai thì câu đã vào hàng đợi rồi)
export function selfCheckHTML(self) {
  if (self) {
    return `<div class="why-check"><b>${self === 'ok' ? '✓ Bạn tự đánh giá: giải thích đúng ý.' : '↻ Giải thích chưa đúng ý: câu này đã vào “Luyện lại câu sai”.'}</b></div>`;
  }
  return `<div class="why-check no-print"><span>So với lời giải mẫu, bạn giải thích đúng ý chưa?</span>
    <div class="btn-row"><button class="btn small ok-btn" data-self="ok">✓ Đúng ý</button><button class="btn small danger" data-self="no">✗ Chưa đúng ý</button></div></div>`;
}

// Lưu lời giải thích gần nhất của từng câu: { "tf-001": { text, t } }
export function lastWhy(id) { const e = store.get().explains; return (e && e[id] && e[id].text) || ''; }
export function saveWhy(id, text) {
  const s = store.get();
  if (!s.explains) s.explains = {};
  s.explains[id] = { text: text.trim(), t: Date.now() };
  store.save();
}

// Chọn đúng nhưng hiểu chưa đúng lý do: đưa câu (trở lại) vào hàng đợi ôn
export function requeue(id) {
  const s = store.get();
  s.queue[id] = { streak: 0, added: (s.queue[id] && s.queue[id].added) || Date.now() };
  store.save();
}
