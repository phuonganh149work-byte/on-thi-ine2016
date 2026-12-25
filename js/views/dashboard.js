// =========================================================
// dashboard.js – Bảng điều khiển: tiến độ theo phần, theo chương,
// hàng đợi ôn lại, chủ đề yếu nhất, nút "Học tiếp" và "Luyện đề"
// =========================================================
import { DB } from '../data.js';
import * as store from '../store.js';
import { esc, pct, vn } from '../lib/util.js';
import { setKeyHandler } from '../lib/keys.js';

// Thống kê một tập câu: đã làm, đúng ở lần gần nhất
function statOf(list, s) {
  const done = list.filter(q => s.answers[q.id]);
  const right = done.filter(q => s.answers[q.id].last);
  return { total: list.length, done: done.length, right: right.length };
}

function barHTML(st) {
  return `<div class="bar" title="Đã làm ${st.done}/${st.total}, đúng ${st.right}">
    <span class="done" style="width:${pct(st.done, st.total)}%"></span>
    <span class="right" style="width:${pct(st.right, st.total)}%"></span></div>`;
}

// Câu tiếp theo để "Học tiếp": ưu tiên câu chưa làm theo thứ tự đề cương
function nextTarget(s) {
  const q = DB.mcq.find(x => !s.answers[x.id]);
  if (q) return { href: '#/mcq?status=new', text: `Học tiếp: trắc nghiệm (còn ${DB.mcq.filter(x => !s.answers[x.id]).length} câu chưa làm)` };
  const t = DB.tf.find(x => !s.answers[x.id]);
  if (t) return { href: '#/tf?status=new', text: 'Học tiếp: đúng/sai' };
  const e = DB.essays.find(x => !s.essays[x.id]);
  if (e) return { href: `#/essay/${e.id}`, text: `Học tiếp: tự luận câu ${e.number}` };
  return { href: '#/review', text: 'Ôn lại câu sai' };
}

export function render(root) {
  const s = store.get();
  const all = [...DB.mcq, ...DB.tf];
  const mcq = statOf(DB.mcq, s), tf = statOf(DB.tf, s);
  const essDone = DB.essays.filter(q => s.essays[q.id]);
  const essAvg = essDone.length ? essDone.reduce((a, q) => a + s.essays[q.id].best, 0) / essDone.length : 0;
  const queueN = Object.keys(s.queue).filter(id => DB.byId.has(id)).length;

  // Chủ đề yếu nhất: tỷ lệ đúng thấp nhất trong các tag đã làm ít nhất 3 câu
  const tagStat = {};
  all.forEach(q => (q.tags || []).forEach(t => {
    const a = s.answers[q.id];
    if (!a) return;
    tagStat[t] = tagStat[t] || { n: 0, r: 0 };
    tagStat[t].n++; if (a.last) tagStat[t].r++;
  }));
  const weak = Object.entries(tagStat).filter(([, v]) => v.n >= 3)
    .sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n).slice(0, 3);

  const lastExam = s.exams[s.exams.length - 1];
  const next = nextTarget(s);

  root.innerHTML = `<div class="page wide">
    <div class="page-head"><div><h1>Bảng điều khiển</h1>
      <p class="muted">Tiến độ được lưu riêng trên trình duyệt của bạn. Muốn chuyển máy, vào Cài đặt để xuất tiến độ.</p></div>
      <div class="btn-row"><a class="btn" href="${next.href}" id="go-next">▶ ${esc(next.text)}</a><a class="btn ghost" href="#/exam">Luyện đề</a></div></div>

    <div class="grid cols-4">
      <a class="card stat" href="#/mcq" style="text-decoration:none;color:inherit">
        <div class="lbl">Trắc nghiệm</div><div class="num">${mcq.done}/${mcq.total}</div>
        <div class="lbl">đúng ${pct(mcq.right, mcq.done)}% câu đã làm</div>${barHTML(mcq)}</a>
      <a class="card stat" href="#/tf" style="text-decoration:none;color:inherit">
        <div class="lbl">Đúng / Sai</div><div class="num">${tf.done}/${tf.total}</div>
        <div class="lbl">đúng ${pct(tf.right, tf.done)}% câu đã làm</div>${barHTML(tf)}</a>
      <a class="card stat" href="#/essay" style="text-decoration:none;color:inherit">
        <div class="lbl">Tự luận đã tự chấm</div><div class="num">${essDone.length}/${DB.essays.length}</div>
        <div class="lbl">${essDone.length ? `điểm tốt nhất TB ${vn(essAvg, 1)}/10` : 'chưa có'}</div>
        ${barHTML({ total: DB.essays.length, done: essDone.length, right: essDone.filter(q => s.essays[q.id].best >= 7).length })}</a>
      <a class="card stat" href="#/review" style="text-decoration:none;color:inherit">
        <div class="lbl">Chờ ôn lại</div><div class="num" style="color:${queueN ? 'var(--warn)' : 'var(--ok)'}">${queueN}</div>
        <div class="lbl">${queueN ? 'câu sai trong hàng đợi' : 'không có câu nào'}</div></a>
    </div>

    <div class="grid cols-2" style="margin-top:1rem;grid-template-columns:2fr 1fr">
      <div class="card">
        <div class="btn-row" style="justify-content:space-between"><h2 style="margin:0">Tiến độ theo chương</h2>
          <div class="legend"><span><i style="background:var(--primary-2);opacity:.35"></i>đã làm</span><span><i style="background:var(--ok)"></i>đúng</span></div></div>
        <table class="tbl tbl-chapters" style="margin-top:.5rem"><thead><tr><th>Chương</th><th>Số câu</th><th style="width:34%">Tiến độ</th><th>Đã làm</th><th>Đúng</th></tr></thead><tbody>
        ${DB.meta.chapters.map(c => {
          const st = statOf(all.filter(q => q.chapter === c.id), s);
          return `<tr><td><a href="#/mcq?chapter=${c.id}">${esc(c.short)}</a> <span class="muted small">${esc(c.name)}</span></td>
            <td>${st.total}</td><td>${barHTML(st)}</td><td>${pct(st.done, st.total)}%</td><td>${st.done ? pct(st.right, st.done) + '%' : '–'}</td></tr>`;
        }).join('')}</tbody></table>
        <p class="small muted">Tính trên trắc nghiệm và đúng/sai. "Đúng" = tỷ lệ câu trả lời đúng ở lần làm gần nhất trên số câu đã làm.</p>
      </div>
      <div>
        <div class="card"><h3 style="margin-top:0">Chủ đề yếu nhất</h3>
          ${weak.length ? weak.map(([t, v]) => `<p style="margin:.4rem 0"><a href="#/mcq?tag=${encodeURIComponent(t)}">${esc(t)}</a>
            <span class="badge bad">${pct(v.r, v.n)}% đúng</span> <span class="muted small">(${v.n} câu)</span></p>`).join('')
            : '<p class="muted small">Cần làm ít nhất 3 câu trong một chủ đề để thống kê.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">Luyện đề</h3>
          ${s.activeExam ? '<p><span class="badge warn">Đang làm dở một đề</span></p>' : ''}
          ${lastExam ? `<p>Lần gần nhất: <b>${lastExam.score}/${lastExam.total}</b> câu TN + Đ/S đúng · tự luận TB <b>${vn(lastExam.essayAvg || 0, 2)}</b>/10</p><p class="small muted">Đã làm ${s.exams.length} đề</p>`
            : '<p class="muted small">Chưa làm đề nào.</p>'}
          <a class="btn ghost small" href="#/exam">Vào luyện đề</a></div>
      </div>
    </div>
  </div>`;

  setKeyHandler(e => { if (e.key === 'Enter') { location.hash = next.href; return true; } return false; });
}
