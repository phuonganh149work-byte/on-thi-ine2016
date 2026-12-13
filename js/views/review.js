// =========================================================
// review.js – Luyện lại câu sai (hàng đợi lặp lại ngắt quãng)
// Quy tắc: sai -> câu quay lại sau 2–3 câu; đúng 2 lần liên tiếp -> rời hàng đợi.
// =========================================================
import { DB, label, chapterShort } from '../data.js';
import * as store from '../store.js';
import { esc, shuffle, fmtDate } from '../lib/util.js';
import { startPlayer } from '../lib/player.js';

export function render(root) {
  const s = store.get();
  const items = Object.entries(s.queue)
    .filter(([id]) => DB.byId.has(id))
    .sort((a, b) => a[1].added - b[1].added)
    .map(([id, v]) => ({ q: DB.byId.get(id), ...v }));

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Luyện lại câu sai</h1>
      <p class="muted">Câu trắc nghiệm và đúng/sai làm sai sẽ tự vào đây. Làm sai thì câu quay lại sau 2–3 câu; đúng 2 lần liên tiếp thì câu rời hàng đợi.</p></div></div>
    ${items.length ? `
    <div class="card">
      <div class="grid cols-3">
        <div class="stat"><div class="num" style="color:var(--warn)">${items.length}</div><div class="lbl">câu đang chờ ôn</div></div>
        <div class="stat"><div class="num">${items.filter(i => i.q.kind === 'mcq').length}</div><div class="lbl">trắc nghiệm</div></div>
        <div class="stat"><div class="num">${items.filter(i => i.q.kind === 'tf').length}</div><div class="lbl">đúng / sai</div></div>
      </div>
      <div class="btn-row" style="margin-top:1.2rem">
        <button class="btn" id="go-plain">Chỉ làm câu sai</button>
        <button class="btn ghost" id="go-shuffle">Làm lại câu sai với phương án đã đảo</button>
      </div>
    </div>
    <div class="card"><h3 style="margin-top:0">Hàng đợi</h3><div class="list">
      ${items.map(i => `<a class="list-item" href="#/q/${i.q.id}"><span class="n">${label(i.q)}</span>
        <span class="t">${esc(i.q.question || i.q.statement)} <span class="muted small">· ${esc(chapterShort(i.q.chapter))} · vào hàng đợi ${fmtDate(i.added)}</span></span>
        <span class="badge ${i.streak ? 'ok' : 'warn'}">${i.streak}/2 lần đúng</span></a>`).join('')}
    </div></div>`
    : `<div class="card empty"><p><b>Chưa có câu nào trong hàng đợi.</b></p><p>Làm trắc nghiệm hoặc đúng/sai, câu nào sai sẽ được gom vào đây.</p>
      <div class="btn-row" style="justify-content:center"><a class="btn" href="#/mcq">Làm trắc nghiệm</a><a class="btn ghost" href="#/tf">Làm đúng/sai</a></div></div>`}
  </div>`;

  const go = shuf => startPlayer(root, {
    ids: shuffle(items.map(i => i.q.id)), mode: 'review', shuffle: shuf,
    title: shuf ? 'Luyện lại câu sai (đã đảo phương án)' : 'Luyện lại câu sai',
    onExit: () => render(root),
  });
  root.querySelector('#go-plain')?.addEventListener('click', () => go(false));
  root.querySelector('#go-shuffle')?.addEventListener('click', () => go(true));
}
