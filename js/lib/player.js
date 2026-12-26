// =========================================================
// player.js – Bộ làm bài từng câu, dùng chung cho:
//   • luyện trắc nghiệm / đúng-sai (mode "practice")
//   • luyện lại câu sai theo lặp lại ngắt quãng (mode "review")
// Trắc nghiệm: chọn xong là chấm ngay và hiện giải thích.
// Đúng/sai: phải chọn VÀ viết giải thích, bấm "Kiểm tra" mới chấm (xem why.js).
// =========================================================
import { DB, label } from '../data.js';
import * as store from '../store.js';
import { esc, pct, toast } from './util.js';
import { setKeyHandler } from './keys.js';
import * as card from './card.js';
import * as why from './why.js';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * @param {HTMLElement} root  vùng hiển thị
 * @param {object} opt
 *   ids        danh sách id câu hỏi
 *   mode       "practice" | "review"
 *   shuffle    đảo thứ tự phương án
 *   title      tiêu đề phiên
 *   onExit     hàm gọi khi bấm "Kết thúc"
 */
export function startPlayer(root, opt) {
  // Mỗi lượt trong phiên là một "occurrence" riêng, vì ở chế độ ôn lại
  // một câu có thể quay lại nhiều lần.
  const seq = opt.ids.map(id => ({ id, choice: null, order: null }));
  let idx = 0;
  const stats = { right: 0, wrong: 0, wrongIds: new Set(), graduated: [] };

  function current() { return seq[idx]; }

  function draw() {
    if (idx >= seq.length) return drawSummary();
    const occ = current();
    const q = DB.byId.get(occ.id);
    if (!q) { idx++; return draw(); }
    if (q.kind === 'mcq' && !occ.order) occ.order = card.optionOrder(q, opt.shuffle);
    const answered = occ.choice !== null;

    root.innerHTML = `<div class="page">
      <div class="q-top no-print">
        <div><h1 style="font-size:1.2rem">${esc(opt.title)}</h1></div>
        <div class="q-progress">Câu ${idx + 1}/${seq.length} · ✓ ${stats.right} · ✗ ${stats.wrong}</div>
      </div>
      <div class="q-bar"><div style="width:${pct(idx + (answered ? 1 : 0), seq.length)}%"></div></div>
      <div class="card">
        ${card.headerHTML(q, { showHistory: !answered })}
        ${q.kind === 'tf' ? card.statementHTML(q, answered) : `<div class="q-text">${esc(q.question)}</div>`}
        ${q.kind === 'tf' ? card.tfOptionsHTML(q, answered ? occ.choice : occ.pick, answered) : card.mcqOptionsHTML(q, occ.order, occ.choice, answered)}
        ${q.kind === 'tf' && !answered ? `${why.whyInputHTML(q, occ.why)}
          <div class="why-actions"><button class="btn" id="check">Kiểm tra đáp án</button><span class="why-msg" id="why-msg" role="status"></span>
          <span class="muted small kbd-only">hoặc <kbd>Ctrl</kbd> + <kbd>Enter</kbd></span></div>` : ''}
        ${q.kind === 'tf' && answered ? why.whyShownHTML(occ.why) : ''}
        <div id="fb">${answered ? card.feedbackHTML(q, occ.choice, occ.order) : ''}</div>
        ${q.kind === 'tf' && answered && card.isCorrect(q, occ.choice) ? why.selfCheckHTML(occ.self) : ''}
        ${q.kind === 'tf' && answered && occ.prevWhy ? `<details class="tier no-print"><summary>Lần trước bạn viết</summary><div class="tier-body">${esc(occ.prevWhy)}</div></details>` : ''}
        ${answered ? card.personalHTML(q) : ''}
        <div class="q-nav q-nav-sticky no-print">
          <button class="btn ghost" id="prev" ${idx === 0 ? 'disabled' : ''}>← Câu trước</button>
          <span class="muted small kbd-only">${answered ? 'Nhấn <kbd>Enter</kbd> để sang câu tiếp' : (q.kind === 'tf' ? 'Phím <kbd>Đ</kbd>/<kbd>S</kbd> hoặc <kbd>1</kbd>/<kbd>2</kbd>' : 'Phím <kbd>1</kbd>–<kbd>4</kbd> hoặc <kbd>A</kbd>–<kbd>D</kbd>')}</span>
          <button class="btn ${q.kind === 'tf' && !answered ? 'ghost' : ''}" id="next">${answered ? (idx + 1 >= seq.length ? 'Xem kết quả' : 'Câu tiếp →') : 'Bỏ qua →'}</button>
        </div>
      </div>
      <div class="btn-row no-print" style="margin-top:1rem;justify-content:flex-end">
        <button class="btn ghost small" id="exit">Kết thúc phiên</button>
      </div>
    </div>`;

    root.querySelectorAll('.opt[data-key]').forEach(b => b.addEventListener('click', () => (q.kind === 'tf' ? pick(b.dataset.key) : answer(b.dataset.key))));
    const ta = root.querySelector('.why-in');
    if (ta) {
      ta.addEventListener('input', () => { occ.why = ta.value; if (occ.pick && why.enough(ta.value)) setMsg(''); });
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); check(); } });
      root.querySelector('#check').addEventListener('click', check);
    }
    root.querySelectorAll('[data-self]').forEach(b => b.addEventListener('click', () => selfCheck(b.dataset.self)));
    root.querySelector('#prev').addEventListener('click', () => { if (idx > 0) { idx--; draw(); window.scrollTo(0, 0); } });
    root.querySelector('#next').addEventListener('click', next);
    root.querySelector('#exit').addEventListener('click', () => { idx = seq.length; draw(); });
    card.bindPersonal(root);
  }

  const setMsg = t => { const el = root.querySelector('#why-msg'); if (el) el.textContent = t; };

  // Đúng/sai, bước 1: chọn (đổi được cho tới khi bấm "Kiểm tra")
  function pick(key) {
    const occ = current();
    occ.pick = key;
    root.querySelectorAll('.opt[data-key]').forEach(b => b.classList.toggle('picked', b.dataset.key === key));
    setMsg('');
    // Máy tính: chuyển con trỏ sang ô giải thích. Điện thoại: không tự bật bàn phím.
    if (!matchMedia('(pointer: coarse)').matches) root.querySelector('.why-in')?.focus();
  }

  // Đúng/sai, bước 2: đủ cả lựa chọn lẫn giải thích thì mới chấm
  function check() {
    const occ = current();
    if (occ.choice !== null) return;
    if (!occ.pick) { setMsg('Hãy chọn Đúng hoặc Sai trước.'); return; }
    if (!why.enough(occ.why)) {
      setMsg(`Hãy viết giải thích, ít nhất ${why.MIN_WORDS} chữ.`);
      root.querySelector('.why-in').focus();
      return;
    }
    occ.prevWhy = why.lastWhy(occ.id);
    why.saveWhy(occ.id, occ.why);
    answer(occ.pick);
  }

  // Đúng/sai, bước 3: tự đối chiếu lời giải thích với lời giải mẫu
  function selfCheck(v) {
    const occ = current();
    if (occ.self) return;
    occ.self = v;
    if (v === 'no') {
      why.requeue(occ.id);
      stats.graduated = stats.graduated.filter(id => id !== occ.id);
      if (opt.mode === 'review' && !seq.slice(idx + 1).some(o => o.id === occ.id)) insertLater(occ.id, 2 + Math.floor(Math.random() * 2));
    }
    draw();
  }

  function answer(key) {
    const occ = current();
    if (occ.choice !== null) return;
    const q = DB.byId.get(occ.id);
    occ.choice = key;
    const ok = card.isCorrect(q, key);
    const res = store.recordAnswer(q.id, ok, key);
    if (ok) stats.right++; else { stats.wrong++; stats.wrongIds.add(q.id); }

    if (opt.mode === 'review') {
      if (!ok) {
        // Sai: câu quay lại sau 2–3 câu nữa
        insertLater(q.id, 2 + Math.floor(Math.random() * 2));
      } else if (res.leftQueue) {
        stats.graduated.push(q.id);
        toast(`${label(q)}: đúng 2 lần liên tiếp – đã rời hàng đợi`);
      } else if (store.get().queue[q.id]) {
        // Đúng lần 1: cần thêm một lần đúng nữa, cho quay lại muộn hơn
        insertLater(q.id, 4 + Math.floor(Math.random() * 3));
      }
    }
    draw();
  }

  // Chèn lại câu vào phiên sau n câu (đảo phương án lần nữa để tránh nhớ vị trí)
  function insertLater(id, n) {
    const pos = Math.min(idx + 1 + n, seq.length);
    seq.splice(pos, 0, { id, choice: null, order: null });
  }

  function next() {
    if (idx < seq.length) idx++;
    draw();
    window.scrollTo(0, 0);
  }

  function drawSummary() {
    setKeyHandler(null);
    const total = stats.right + stats.wrong;
    const wrongList = [...stats.wrongIds].map(id => DB.byId.get(id)).filter(Boolean);
    const qLeft = Object.keys(store.get().queue).length;
    root.innerHTML = `<div class="page"><div class="card">
      <h1>Kết thúc phiên</h1>
      <p class="muted">${esc(opt.title)}</p>
      <div class="grid cols-3" style="margin:1rem 0">
        <div class="stat"><div class="num">${total}</div><div class="lbl">câu đã trả lời</div></div>
        <div class="stat"><div class="num" style="color:var(--ok)">${pct(stats.right, total)}%</div><div class="lbl">đúng (${stats.right}/${total})</div></div>
        <div class="stat"><div class="num" style="color:var(--warn)">${qLeft}</div><div class="lbl">câu còn trong hàng đợi ôn lại</div></div>
      </div>
      ${opt.mode === 'review' && stats.graduated.length ? `<p>Đã rời hàng đợi: ${stats.graduated.map(id => label(DB.byId.get(id))).join(', ')}</p>` : ''}
      ${wrongList.length ? `<h3>Các câu làm sai trong phiên</h3><div class="list">${wrongList.map(q => `
        <a class="list-item" href="#/q/${q.id}"><span class="n">${label(q)}</span><span class="t">${esc(q.question || q.statement)}</span><span></span></a>`).join('')}</div>` : ''}
      <div class="btn-row" style="margin-top:1.2rem">
        ${qLeft ? '<a class="btn" href="#/review">Luyện lại câu sai</a>' : ''}
        <button class="btn ghost" id="back">Quay lại chọn câu</button>
        <a class="btn ghost" href="#/">Bảng điều khiển</a>
      </div></div></div>`;
    root.querySelector('#back').addEventListener('click', () => opt.onExit && opt.onExit());
  }

  // Phím tắt trong lúc làm bài
  setKeyHandler(e => {
    if (idx >= seq.length) return false;
    const occ = current();
    const q = DB.byId.get(occ.id);
    const k = e.key.toLowerCase();
    if (k === 'enter') { if (q.kind === 'tf' && occ.choice === null && occ.pick) check(); else next(); return true; }
    if (k === 'arrowleft' && idx > 0) { idx--; draw(); return true; }
    if (k === 'arrowright') { next(); return true; }
    if (k === 'b' && occ.choice !== null) { root.querySelector('.js-bm')?.click(); return true; }
    if (occ.choice !== null) return false;
    if (q.kind === 'tf') {
      if (k === 'd' || k === 'đ' || k === 't' || k === '1') { pick('T'); return true; }
      if (k === 's' || k === 'f' || k === '2') { pick('F'); return true; }
    } else {
      let i = ['1', '2', '3', '4'].indexOf(k);
      if (i < 0) i = ['a', 'b', 'c', 'd'].indexOf(k);
      if (i >= 0 && occ.order[i]) { answer(occ.order[i]); return true; }
    }
    return false;
  });

  draw();
}

export { LETTERS };
