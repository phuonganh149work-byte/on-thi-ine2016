// =========================================================
// essay.js – Tự luận: danh sách 16 câu và trang chi tiết 4 tầng
//   1. Dàn ý cấu trúc chuẩn   2. Keywords học thuộc
//   3. Đáp án hoàn chỉnh (có chế độ Học thuộc: che keyword)   4. Tự chấm
// =========================================================
import { DB, chapterShort } from '../data.js';
import * as store from '../store.js';
import { esc, vn, fmtDate } from '../lib/util.js';
import { setKeyHandler } from '../lib/keys.js';
import { grade } from '../lib/grader.js';
import { calcHTML, personalHTML, bindPersonal } from '../lib/card.js';

export const TYPE = { 'ly-thuyet': 'Lý thuyết', 'so-sanh': 'So sánh', 'bai-tinh': 'Bài tính' };

export function render(root, { args }) {
  if (args[0]) return renderDetail(root, args[0]);
  const s = store.get();
  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Tự luận (${DB.essays.length} câu)</h1>
      <p class="muted">Cấu trúc trả lời: khái niệm/cơ sở lý thuyết → phân tích cơ chế → ví dụ/liên hệ Việt Nam → nhận xét/giải pháp.</p></div>
      <div class="btn-row"><button class="btn" id="rand-essay">🔀 Câu ngẫu nhiên</button>
        <label class="check small"><input type="checkbox" id="rand-unscored"> chỉ câu chưa tự chấm</label></div></div>
    <div class="card"><div class="list">
      ${DB.essays.map(q => {
        const e = s.essays[q.id];
        return `<a class="list-item" href="#/essay/${q.id}"><span class="n">${q.number}</span>
          <span class="t">${esc(q.question)}<br><span class="badges" style="margin-top:.3rem">
            <span class="badge">${esc(chapterShort(q.chapter))}</span><span class="badge tag">${TYPE[q.type]}</span>
            ${q.needsReview ? '<span class="badge warn">⚠ Có số liệu cần kiểm tra</span>' : ''}</span></span>
          ${e ? `<span class="badge ${e.best >= 7 ? 'ok' : e.best >= 5 ? 'warn' : 'bad'}">Tốt nhất ${vn(e.best, 2)}/10</span>` : '<span class="badge tag">Chưa tự chấm</span>'}</a>`;
      }).join('')}
    </div></div></div>`;
  root.querySelector('#rand-essay').addEventListener('click', () => {
    goRandom(null, root.querySelector('#rand-unscored').checked);
  });
}

// Mở một câu tự luận ngẫu nhiên (khác câu đang xem). onlyUnscored: ưu tiên câu chưa tự chấm.
function goRandom(currentId, onlyUnscored) {
  const s = store.get();
  let pool = DB.essays.filter(q => q.id !== currentId);
  if (onlyUnscored) {
    const un = pool.filter(q => !s.essays[q.id]);
    if (un.length) pool = un;
  }
  const q = pool[Math.floor(Math.random() * pool.length)];
  if (q) location.hash = `#/essay/${q.id}`;
}

// ---------- Các khối dùng lại được (luyện đề cũng dùng) ----------
export function outlineHTML(q) {
  let h = q.outline.map(o => `<div class="outline-step"><span class="no">${o.point}</span>
    <div><b>${esc(o.title)}</b><ul>${o.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div></div>`).join('');
  if (q.compareCriteria && q.compareCriteria.length) {
    h += `<h3>Khung tiêu chí so sánh</h3><ul>${q.compareCriteria.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;
  }
  if (q.calc && q.calc.length) {
    h += `<h3>Bài tính: công thức → thay số → kết quả → ý nghĩa</h3>` + q.calc.map(c => `<p style="margin:.6rem 0 .2rem"><b>${esc(c.label)}</b></p>${calcHTML(c)}`).join('');
  }
  return h;
}

export function keywordsHTML(q, result) {
  const groups = q.outline.map(o => {
    const ks = q.keywords.filter(k => k.point === o.point);
    const chips = ks.map(k => {
      let cls = 'chip';
      if (result) cls += result.keywords.find(r => r.term === k.term)?.found ? ' found' : ' miss';
      return `<span class="${cls}">${esc(k.term)}</span>`;
    }).join('');
    return `<div class="kw-group"><div class="kw-title">Ý ${o.point}. ${esc(o.title)}</div>${chips}</div>`;
  }).join('');
  const mn = !result && q.mnemonics && q.mnemonics.length
    ? q.mnemonics.map(m => `<div class="mnemo">💡 ${esc(m)}</div>`).join('') : '';
  return groups + mn;
}

// Đáp án: đoạn văn có đánh dấu keyword dạng [[cụm từ]]
export function answerHTML(q, cloze) {
  return `<div class="essay-text">${q.answer.map(p => `<p>${esc(p).replace(/\[\[(.+?)\]\]/g,
    (_, w) => cloze ? `<span class="cloze" title="Bấm để hiện">${w}</span>` : `<span class="kw">${w}</span>`)}</p>`).join('')}</div>`;
}

export function wordCount(q) {
  return q.answer.join(' ').replace(/\[\[|\]\]/g, '').trim().split(/\s+/).length;
}

// ---------- Trang chi tiết ----------
function renderDetail(root, id) {
  const q = DB.essays.find(e => e.id === id);
  if (!q) { root.innerHTML = '<div class="page"><div class="card empty">Không tìm thấy câu tự luận.</div></div>'; return; }
  const i = DB.essays.indexOf(q);
  const prev = DB.essays[i - 1], next = DB.essays[i + 1];
  const best = store.get().essays[q.id];

  root.innerHTML = `<div class="page">
    <div class="q-top"><a href="#/essay" class="btn ghost small">← Danh sách tự luận</a>
      <div class="btn-row"><span class="q-progress">Câu ${q.number}/${DB.essays.length}</span>
        <button class="btn ghost small" id="rand-essay" title="Phím R">🔀 Câu ngẫu nhiên</button></div></div>
    <div class="card">
      <div class="badges"><span class="q-num">Tự luận · Câu ${q.number}</span>
        <span class="badge">${esc(chapterShort(q.chapter))}</span><span class="badge tag">${TYPE[q.type]}</span>
        ${(q.tags || []).map(t => `<span class="badge tag">${esc(t)}</span>`).join('')}
        ${q.needsReview ? `<span class="badge warn">⚠ Có số liệu cần kiểm tra</span>` : ''}</div>
      <div class="q-text">${esc(q.question)}</div>
      ${q.needsReview && q.reviewNote ? `<div class="warn-box"><b>⚠ Cần kiểm tra:</b> ${esc(q.reviewNote)}</div>` : ''}

      <details class="tier"><summary>1. Dàn ý cấu trúc chuẩn</summary><div class="tier-body">${outlineHTML(q)}</div></details>
      <details class="tier"><summary>2. Keywords học thuộc (${q.keywords.length})</summary><div class="tier-body">${keywordsHTML(q)}</div></details>
      <details class="tier" id="t3"><summary>3. Đáp án hoàn chỉnh (~${wordCount(q)} chữ)</summary><div class="tier-body">
        <div class="btn-row" style="margin-bottom:1rem">
          <label class="check"><input type="checkbox" id="cloze"> Chế độ Học thuộc (che keyword, bấm để hiện)</label>
          <button class="btn ghost small" id="reveal-all" hidden>Hiện tất cả</button>
        </div>
        <div id="ans">${answerHTML(q, false)}</div>
        ${q.sources && q.sources.length ? `<p class="small muted">Căn cứ: ${q.sources.map(esc).join(' · ')}</p>` : ''}
      </div></details>
      <details class="tier" id="t4"><summary>4. Tự chấm ${best ? `· tốt nhất ${vn(best.best, 2)}/10` : ''}</summary><div class="tier-body">
        <p class="muted small">Gõ hoặc dán bài làm. Website đánh dấu keyword đã có (xanh) và còn thiếu (đỏ), chấm ước lượng theo 4 ý (mỗi ý 2,5 điểm).
          Đây chỉ là điểm tham khảo theo keyword, không đánh giá được lập luận.</p>
        <textarea id="mine" style="min-height:220px" placeholder="Bài làm của bạn…"></textarea>
        <div class="btn-row" style="margin-top:.7rem">
          <button class="btn" id="grade">Chấm điểm</button>
          ${best && best.text ? '<button class="btn ghost" id="load-best">Nạp lại bài tốt nhất</button>' : ''}
          <span class="muted small" id="wc"></span>
        </div>
        <div id="result"></div>
        ${best ? `<p class="small muted">Đã tự chấm ${best.tries} lần · tốt nhất ${vn(best.best, 2)}/10 (${fmtDate(best.t)})</p>` : ''}
      </div></details>
      ${personalHTML(q)}
    </div>
    <div class="q-nav">
      ${prev ? `<a class="btn ghost" href="#/essay/${prev.id}">← Câu ${prev.number}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="#/essay/${next.id}">Câu ${next.number} →</a>` : '<span></span>'}
    </div>
  </div>`;

  const $ = s => root.querySelector(s);
  bindPersonal(root);
  $('#rand-essay').addEventListener('click', () => goRandom(q.id, false));

  // Chế độ học thuộc: che keyword, bấm để hiện từng cái
  $('#cloze').addEventListener('change', e => {
    $('#ans').innerHTML = answerHTML(q, e.target.checked);
    $('#reveal-all').hidden = !e.target.checked;
  });
  $('#ans').addEventListener('click', e => { if (e.target.classList.contains('cloze')) e.target.classList.add('shown'); });
  $('#reveal-all').addEventListener('click', () => root.querySelectorAll('.cloze').forEach(c => c.classList.add('shown')));

  const mine = $('#mine');
  const wc = () => { $('#wc').textContent = mine.value.trim() ? `${mine.value.trim().split(/\s+/).length} chữ` : ''; };
  mine.addEventListener('input', wc);
  $('#load-best')?.addEventListener('click', () => { mine.value = best.text; wc(); });
  $('#grade').addEventListener('click', () => {
    if (!mine.value.trim()) { $('#result').innerHTML = '<p class="muted">Hãy nhập bài làm trước.</p>'; return; }
    const r = grade(mine.value, q);
    const improved = store.saveEssay(q.id, r.total, mine.value);
    $('#result').innerHTML = gradeResultHTML(q, r, improved);
  });

  setKeyHandler(e => {
    if (e.key === 'ArrowRight' && next) { location.hash = `#/essay/${next.id}`; return true; }
    if (e.key === 'ArrowLeft' && prev) { location.hash = `#/essay/${prev.id}`; return true; }
    if (e.key === 'r' || e.key === 'R') { goRandom(q.id, false); return true; }
    return false;
  });
}

export function gradeResultHTML(q, r, improved) {
  return `<div class="card" style="margin-top:1rem;background:var(--bg)">
    <div class="btn-row" style="justify-content:space-between">
      <div><span class="score-big">${vn(r.total, 2)}</span><span class="muted">/10 (ước lượng)</span></div>
      <span class="muted small">${r.words} chữ · ${r.keywords.filter(k => k.found).length}/${r.keywords.length} keyword
        ${improved ? ' · <b style="color:var(--ok)">Kỷ lục mới, đã lưu</b>' : ''}</span>
    </div>
    <div class="point-scores">${r.points.map(p => `<div class="card"><div class="small muted">Ý ${p.point}</div>
      <div><b>${vn(p.score, 2)}</b>/2,5</div><div class="small muted">${p.found}/${p.total} keyword</div></div>`).join('')}</div>
    ${keywordsHTML(q, r)}
    ${r.keywords.some(k => k.loose) ? '<p class="small muted">Một số keyword được nhận khi bỏ qua dấu tiếng Việt, nên khi thi hãy viết đủ dấu.</p>' : ''}
  </div>`;
}
