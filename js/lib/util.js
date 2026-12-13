// =========================================================
// util.js – Hàm tiện ích dùng chung
// =========================================================

// Thoát ký tự HTML để chèn văn bản an toàn
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Chuẩn hóa tiếng Việt: dạng NFC, chữ thường, gộp khoảng trắng
export function norm(s) {
  return String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Bỏ dấu tiếng Việt (để tìm kiếm khi người dùng gõ không dấu)
export function noAccent(s) {
  return norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

// Xáo trộn mảng (Fisher–Yates), trả về mảng mới
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }

// Thông báo ngắn ở cuối màn hình
let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
window.addEventListener('toast', e => toast(e.detail));

// Định dạng số kiểu Việt Nam (dấu phẩy thập phân)
export function vn(n, digits = 1) {
  return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: digits });
}

export function fmtDate(t) {
  return new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// Tô đậm "từ bẫy" trong nhận định đúng/sai. Chỉ khớp nguyên từ.
export function markTraps(text, traps) {
  let html = esc(text);
  if (!traps || !traps.length) return html;
  // Sắp xếp từ dài trước để "không cần" được khớp trước "cần"
  const sorted = traps.slice().sort((a, b) => b.length - a.length);
  const pattern = sorted.map(t => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  // Ranh giới từ tự định nghĩa vì \b của JS không hiểu chữ có dấu
  const re = new RegExp(`(^|[^\\p{L}])(${pattern})(?=[^\\p{L}]|$)`, 'giu');
  return html.replace(re, '$1<mark class="trap">$2</mark>');
}

// Tải file văn bản cho người dùng (dùng cho xuất tiến độ)
export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
