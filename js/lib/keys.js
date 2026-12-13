// =========================================================
// keys.js – Phím tắt. Mỗi màn hình đăng ký một hàm xử lý phím;
// chuyển màn hình thì app.js gỡ hàm cũ. Hàm trả về true nếu đã xử lý phím.
// =========================================================
let handler = null;
export function setKeyHandler(fn) { handler = fn; }
export function clearKeyHandler() { handler = null; }

document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); location.hash = '#/search'; return; }
  if (handler && handler(e) === true) e.preventDefault();
});
