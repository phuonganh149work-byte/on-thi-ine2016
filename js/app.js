// =========================================================
// app.js – Điểm khởi động: tải dữ liệu, điều hướng (#hash), phím tắt, giao diện sáng/tối
// =========================================================
import { loadAll, DB } from './data.js';
import * as store from './store.js';
import { esc } from './lib/util.js';
import { clearKeyHandler } from './lib/keys.js';

import * as dashboard from './views/dashboard.js';
import * as mcq from './views/mcq.js';
import * as tf from './views/tf.js';
import * as review from './views/review.js';
import * as essay from './views/essay.js';
import * as exam from './views/exam.js';
import * as flash from './views/flash.js';
import * as handbook from './views/handbook.js';
import * as search from './views/search.js';
import * as settings from './views/settings.js';
import * as single from './views/single.js';

// Bảng định tuyến: phần đầu của hash -> module giao diện
const ROUTES = { '': dashboard, mcq, tf, review, essay, exam, flash, handbook, search, settings, q: single };

const app = document.getElementById('app');

// ---------- Định tuyến ----------
// Hash dạng "#/mcq", "#/essay/essay-05", "#/q/mcq-022"
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  return { route: parts[0] || '', args: parts.slice(1), params: new URLSearchParams(query) };
}

async function render() {
  const { route, args, params } = parseHash();
  const view = ROUTES[route] || dashboard;
  clearKeyHandler();
  // Đánh dấu mục đang mở trên thanh bên
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  // Tên mục đang mở trên thanh trên cùng (điện thoại)
  const link = document.querySelector('#nav a.active');
  const title = document.getElementById('topbar-page');
  if (title) title.textContent = link ? link.firstChild.textContent.trim() : 'Ôn thi';
  setMenu(false);
  try {
    if (view.leave) view.leave();
    app.innerHTML = '';
    await view.render(app, { args, params });
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="page"><div class="card"><h2>Có lỗi khi hiển thị trang</h2><p class="muted">${esc(err.message)}</p></div></div>`;
  }
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// Số liệu nhỏ cạnh mục trên thanh bên
function updateNavCounts() {
  const s = store.get();
  const done = list => list.filter(q => s.answers[q.id]).length;
  const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  set('nc-mcq', `${done(DB.mcq)}/${DB.mcq.length}`);
  set('nc-tf', `${done(DB.tf)}/${DB.tf.length}`);
  set('nc-essay', `${DB.essays.filter(q => s.essays[q.id]).length}/${DB.essays.length}`);
  const qn = Object.keys(s.queue).filter(id => DB.byId.has(id)).length;
  set('nc-review', qn ? String(qn) : '');
}

// ---------- Giao diện sáng/tối ----------
function applyTheme(t) { document.documentElement.dataset.theme = t; }
document.getElementById('theme-toggle').addEventListener('click', () => {
  const t = store.get().settings.theme === 'dark' ? 'light' : 'dark';
  store.setSetting('theme', t);
  applyTheme(t);
});

// ---------- Menu trượt trên điện thoại ----------
const menuBtn = document.getElementById('menu-btn');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuBtn?.setAttribute('aria-expanded', String(open));
}
menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
document.getElementById('backdrop')?.addEventListener('click', () => setMenu(false));
document.getElementById('nav').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// Khi in: mở mọi phần đang thu gọn (dàn ý, đáp án…) để bản in đầy đủ
window.addEventListener('beforeprint', () => document.querySelectorAll('#app details').forEach(d => { d.open = true; }));

// ---------- Khởi động ----------
(async function start() {
  applyTheme(store.get().settings.theme);
  try {
    await loadAll();
  } catch (err) {
    app.innerHTML = `<div class="page"><div class="card"><h2>Không tải được dữ liệu câu hỏi</h2>
      <p>${esc(err.message)}</p>
      <p class="muted">Nếu bạn mở trực tiếp file <code>index.html</code> trên máy, trình duyệt sẽ chặn việc đọc file JSON.
      Hãy chạy máy chủ cục bộ (xem HUONG_DAN.md) hoặc dùng link GitHub Pages.</p></div></div>`;
    return;
  }
  updateNavCounts();
  window.addEventListener('progress-changed', updateNavCounts);
  window.addEventListener('hashchange', render);
  render();
})();
