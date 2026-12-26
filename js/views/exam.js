// =========================================================
// exam.js – Luyện đề: 7 trắc nghiệm + 3 đúng/sai + 2 tự luận, 60 phút
//   #/exam            trang chính: tạo đề, đề đang làm dở, lịch sử + biểu đồ
//   #/exam/run        làm bài (đồng hồ đếm ngược, tự nộp khi hết giờ)
//   #/exam/result/N   xem lại đề thứ N trong lịch sử
//   #/exam/print      đề ngẫu nhiên để in, kèm đáp án ở trang sau
// Tùy chọn (mặc định bật): đảo thứ tự câu trong mỗi phần và đảo phương án A–D.
// Dữ liệu gốc không đổi: thứ tự đảo được lưu kèm đề để chấm và xem lại đúng.
// =========================================================
import { DB, chapterShort } from '../data.js';
import * as store from '../store.js';
import { esc, shuffle, vn, fmtDate, toast } from '../lib/util.js';
import { mcqOptionsHTML, tfOptionsHTML, statementHTML, feedbackHTML, isCorrect, headerHTML } from '../lib/card.js';
import { whyInputHTML, whyShownHTML, enough, saveWhy, MIN_WORDS } from '../lib/why.js';
import { grade } from '../lib/grader.js';
import { outlineHTML, gradeResultHTML, answerHTML, TYPE } from './essay.js';

const SPEC = { mcq: 7, tf: 3, essay: 2 };
const LETTERS = ['A', 'B', 'C', 'D'];
let timer = null;

export function leave() { clearInterval(timer); timer = null; }

export function render(root, { args }) {
  if (args[0] === 'run') return renderRun(root);
  if (args[0] === 'result') return renderResult(root, Number(args[1]));
  if (args[0] === 'print') return renderPrint(root);
  return renderHome(root);
}

// ---------- Tạo đề ----------
// Chọn n câu: ưu tiên trải đều các chương, không lấy hai câu trùng/gần trùng nhau.
function pick(list, n, preferWeak) {
  const s = store.get();
  let pool = shuffle(list);
  if (preferWeak) {
    // Câu chưa làm hoặc lần gần nhất làm sai được xếp lên trước (vẫn ngẫu nhiên trong từng nhóm)
    const weak = q => !s.answers[q.id] || !s.answers[q.id].last || (s.essays[q.id] && s.essays[q.id].best < 5);
    pool = [...pool.filter(weak), ...pool.filter(q => !weak(q))];
  }
  const chosen = [];
  const clash = q => chosen.some(c => c.id === q.id || (c.duplicates || []).includes(q.id) || (q.duplicates || []).includes(c.id));
  // Vòng 1: mỗi chương một câu; vòng 2: lấp đủ số câu còn thiếu
  for (const q of pool) {
    if (chosen.length >= n) break;
    if (!clash(q) && !chosen.some(c => c.chapter === q.chapter)) chosen.push(q);
  }
  for (const q of pool) {
    if (chosen.length >= n) break;
    if (!clash(q)) chosen.push(q);
  }
  return chosen.sort((a, b) => a.number - b.number).map(q => q.id);
}

function buildPaper(preferWeak, shufQ) {
  const ids = {
    mcq: pick(DB.mcq, SPEC.mcq, preferWeak),
    tf: pick(DB.tf, SPEC.tf, preferWeak),
    essay: pick(DB.essays, SPEC.essay, preferWeak),
  };
  // Đảo thứ tự câu trong từng phần (mặc định câu xếp theo số câu đề cương)
  if (shufQ) for (const k of Object.keys(ids)) ids[k] = shuffle(ids[k]);
  return ids;
}

// Thứ tự phương án cho từng câu trắc nghiệm: { "mcq-022": ["C","A","D","B"] }
function buildOrders(mcqIds, shufO) {
  const o = {};
  for (const id of mcqIds) { const q = byId(id); o[id] = shufO ? shuffle(LETTERS.filter(l => q.options[l] !== undefined)) : LETTERS.slice(); }
  return o;
}

// Tùy chọn đảo (lưu trong cài đặt; chưa có thì mặc định bật)
function shufPrefs() {
  const s = store.get().settings;
  return { q: s.examShuffleQ !== false, o: s.examShuffleO !== false };
}

const byId = id => DB.byId.get(id);
const orderOf = (holder, id) => (holder && holder.orders && holder.orders[id]) || LETTERS;

// ---------- Trang chính ----------
function renderHome(root) {
  const s = store.get();
  const act = s.activeExam;
  const minutes = s.settings.examMinutes || 60;
  const left = act ? act.start + act.limit * 60000 - Date.now() : 0;

  root.innerHTML = `<div class="page wide">
    <div class="page-head"><div><h1>Luyện đề</h1>
      <p class="muted">Mỗi đề gồm ${SPEC.mcq} câu trắc nghiệm, ${SPEC.tf} câu đúng/sai và ${SPEC.essay} câu tự luận, lấy ngẫu nhiên từ đề cương, trải đều các chương.</p></div></div>

    ${act ? `<div class="card warn-card"><h2 style="margin-top:0">Bạn đang làm dở một đề</h2>
      <p>${left > 0 ? `Còn <b>${fmtClock(left)}</b>.` : 'Đã hết giờ – vào để nộp bài.'} Bắt đầu lúc ${fmtDate(act.start)}.</p>
      <div class="btn-row"><a class="btn" href="#/exam/run">Làm tiếp</a><button class="btn ghost" id="abandon">Bỏ đề này</button></div></div>` : ''}

    <div class="grid cols-2" style="grid-template-columns:minmax(260px,1fr) 1.5fr;margin-top:1rem">
      <div class="card"><h2 style="margin-top:0">Tạo đề mới</h2>
        <div class="filters" style="grid-template-columns:1fr">
          <label>Thời gian làm bài (phút)<input type="number" id="minutes" min="10" max="180" step="5" value="${minutes}"></label>
          <label class="check"><input type="checkbox" id="weak"> Ưu tiên câu chưa làm hoặc làm sai</label>
          <label class="check"><input type="checkbox" id="shufQ" ${shufPrefs().q ? 'checked' : ''}> 🔀 Đảo thứ tự câu trong mỗi phần</label>
          <label class="check"><input type="checkbox" id="shufO" ${shufPrefs().o ? 'checked' : ''}> 🔀 Đảo thứ tự phương án A–D</label>
        </div>
        <div class="btn-row" style="margin-top:1rem">
          <button class="btn" id="start" ${act ? 'disabled title="Hãy nộp hoặc bỏ đề đang làm dở trước"' : ''}>▶ Bắt đầu làm bài</button>
          <a class="btn ghost" href="#/exam/print">🖨 In đề ngẫu nhiên</a>
        </div>
        <p class="small muted">Hết giờ, bài được nộp tự động. Câu đúng/sai phải kèm giải thích (ít nhất ${MIN_WORDS} chữ), thiếu giải thích thì không được tính điểm. Câu trắc nghiệm và đúng/sai làm sai sẽ vào hàng đợi “Luyện lại câu sai”.
          Tự luận được chấm ước lượng theo keyword (mỗi câu /10).</p>
      </div>
      <div class="card"><h2 style="margin-top:0">Kết quả các lần làm</h2>${chartHTML(s.exams)}</div>
    </div>

    ${s.exams.length ? `<div class="card" style="margin-top:1rem"><h2 style="margin-top:0">Lịch sử (${s.exams.length} đề)</h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Thời điểm</th><th>TN + Đ/S</th><th>Tự luận (TB)</th><th>Thời gian</th><th></th></tr></thead><tbody>
      ${s.exams.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => `<tr><td>${i + 1}</td><td>${fmtDate(e.t)}</td>
        <td><b>${e.score}</b>/${e.total}</td><td>${vn(e.essayAvg, 2)}/10</td><td>${e.minutes} / ${e.limit} phút</td>
        <td><a href="#/exam/result/${i}">Xem lại</a></td></tr>`).join('')}
      </tbody></table></div></div>` : ''}
  </div>`;

  const $ = q => root.querySelector(q);
  $('#abandon')?.addEventListener('click', () => {
    if (!confirm('Bỏ đề đang làm dở? Bài làm của đề này sẽ không được lưu.')) return;
    store.setActiveExam(null);
    renderHome(root);
  });
  $('#start').addEventListener('click', () => {
    const m = Math.min(180, Math.max(10, Number($('#minutes').value) || 60));
    const shufQ = $('#shufQ').checked, shufO = $('#shufO').checked;
    store.setSetting('examMinutes', m);
    store.setSetting('examShuffleQ', shufQ);
    store.setSetting('examShuffleO', shufO);
    const ids = buildPaper($('#weak').checked, shufQ);
    store.setActiveExam({ start: Date.now(), limit: m, ids, orders: buildOrders(ids.mcq, shufO), answers: {}, essayText: {} });
    location.hash = '#/exam/run';
  });
}

function fmtClock(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---------- Biểu đồ lịch sử: hai chuỗi cùng thang 0–10 (một trục) ----------
function chartHTML(exams) {
  if (!exams.length) return '<p class="muted">Chưa có lần làm nào. Làm đề đầu tiên để xem biểu đồ tiến bộ.</p>';
  const data = exams.slice(-15);               // 15 lần gần nhất
  const offset = exams.length - data.length;
  const W = 400, H = 230, L = 30, R = 56, T = 12, B = 28;
  const x = i => data.length === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (data.length - 1);
  const y = v => T + (10 - v) * (H - T - B) / 10;
  const obj = data.map(e => e.total ? e.score * 10 / e.total : 0);
  const ess = data.map(e => e.essayAvg);
  const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const grid = [0, 2.5, 5, 7.5, 10].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="ch-grid"/>
    <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="ch-axis">${vn(v, 1)}</text>`).join('');
  const xl = data.map((e, i) => (data.length <= 8 || i % 2 === 0 || i === data.length - 1)
    ? `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" class="ch-axis">#${offset + i + 1}</text>` : '').join('');
  const dots = (arr, cls, shape) => arr.map((v, i) => {
    const tip = `Đề #${offset + i + 1} (${fmtDate(data[i].t)}): TN+Đ/S ${data[i].score}/${data[i].total} · Tự luận TB ${vn(data[i].essayAvg, 2)}/10`;
    const mark = shape === 'sq'
      ? `<rect x="${x(i) - 4.5}" y="${y(v) - 4.5}" width="9" height="9" rx="1.5" class="${cls}"/>`
      : `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" class="${cls}"/>`;
    return `<g class="ch-pt"><title>${esc(tip)}</title><circle cx="${x(i)}" cy="${y(v)}" r="12" fill="transparent"/>${mark}</g>`;
  }).join('');
  const last = data.length - 1;
  return `<div class="legend" style="margin-bottom:.3rem"><span><i style="background:var(--s1)"></i>TN + Đ/S (quy về thang 10)</span>
      <span><i style="background:var(--s2)"></i>Tự luận – điểm TB (nét đứt)</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Biểu đồ điểm các lần luyện đề">
      ${grid}${xl}
      <path d="${path(obj)}" class="ch-line s1"/><path d="${path(ess)}" class="ch-line s2"/>
      ${dots(obj, 'ch-dot s1', 'c')}${dots(ess, 'ch-dot s2', 'sq')}
      <text x="${x(last) + 9}" y="${y(obj[last]) + 4}" class="ch-lbl">${vn(obj[last], 1)} TN</text>
      <text x="${x(last) + 9}" y="${y(ess[last]) + (Math.abs(obj[last] - ess[last]) < 1.6 ? (ess[last] < obj[last] ? 14 : -6) : 4)}" class="ch-lbl">${vn(ess[last], 1)} TL</text>
    </svg>
    <p class="small muted" style="margin:.2rem 0 0"><span class="kbd-only">Rê chuột lên từng điểm để xem chi tiết. </span>Bảng lịch sử bên dưới có đủ số liệu.</p>`;
}

// ---------- Làm bài ----------
function renderRun(root) {
  const act = store.get().activeExam;
  if (!act) { location.hash = '#/exam'; return; }
  const mcqs = act.ids.mcq.map(byId), tfs = act.ids.tf.map(byId), essays = act.ids.essay.map(byId);
  const all = [...mcqs, ...tfs];
  if (!act.tfWhy) act.tfWhy = {};          // đề tạo từ bản cũ chưa có phần giải thích
  let n = 0;

  root.innerHTML = `<div class="page">
    <div class="exam-bar no-print">
      <div class="exam-bar-title"><b>Đề luyện tập</b> <span class="muted small">· ${act.limit} phút</span></div>
      <div class="qchips">${[...all, ...essays].map((q, i) => `<a href="#" data-go="x-${q.id}" class="qchip" id="chip-${q.id}">${i + 1}</a>`).join('')}</div>
      <div class="btn-row"><span class="timer" id="timer">--:--</span><button class="btn" id="submit">Nộp bài</button></div>
    </div>

    <div class="card"><h2 style="margin-top:0">Phần I. Trắc nghiệm (${mcqs.length} câu)</h2>
      ${mcqs.map(q => `<div class="exam-q" id="x-${q.id}"><div class="q-num">Câu ${++n} <span class="muted small">(TN ${q.number} · ${esc(chapterShort(q.chapter))})</span></div>
        <div class="q-text">${esc(q.question)}</div><div data-q="${q.id}">${mcqOptionsHTML(q, orderOf(act, q.id), act.answers[q.id] ?? null, false)}</div></div>`).join('')}
    </div>
    <div class="card"><h2 style="margin-top:0">Phần II. Đúng/Sai (${tfs.length} câu)</h2>
      ${tfs.map(q => `<div class="exam-q" id="x-${q.id}"><div class="q-num">Câu ${++n} <span class="muted small">(Đ/S ${q.number} · ${esc(chapterShort(q.chapter))})</span></div>
        ${statementHTML(q, false)}<div data-q="${q.id}">${tfOptionsHTML(q, act.answers[q.id] ?? null, false)}</div>${whyInputHTML(q, act.tfWhy[q.id])}</div>`).join('')}
    </div>
    <div class="card"><h2 style="margin-top:0">Phần III. Tự luận (${essays.length} câu)</h2>
      ${essays.map(q => `<div class="exam-q" id="x-${q.id}"><div class="q-num">Câu ${++n} <span class="muted small">(TL ${q.number} · ${esc(chapterShort(q.chapter))} · ${TYPE[q.type]})</span></div>
        <div class="q-text">${esc(q.question)}</div>
        <textarea class="essay-in" data-q="${q.id}" style="min-height:260px" placeholder="Bài làm…">${esc(act.essayText[q.id] || '')}</textarea>
        <div class="small muted" id="wc-${q.id}"></div></div>`).join('')}
    </div>
    <div class="q-nav no-print"><a class="btn ghost" href="#/exam">← Để sau (bài làm được lưu)</a><button class="btn" id="submit2">Nộp bài</button></div>
  </div>`;

  const save = () => store.setActiveExam(act);
  const refreshChip = id => {
    const done = id.startsWith('essay') ? !!(act.essayText[id] || '').trim()
      : act.answers[id] != null && (!id.startsWith('tf') || enough(act.tfWhy[id]));
    root.querySelector(`#chip-${id}`).classList.toggle('done', done);
  };
  [...all, ...essays].forEach(q => refreshChip(q.id));

  // Chọn đáp án trắc nghiệm / đúng-sai: chỉ đánh dấu, chưa hiện đúng sai
  root.querySelectorAll('[data-q]').forEach(box => {
    if (box.tagName === 'TEXTAREA') return;
    box.addEventListener('click', e => {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      const q = byId(box.dataset.q);
      act.answers[q.id] = btn.dataset.key;
      box.innerHTML = q.kind === 'tf' ? tfOptionsHTML(q, btn.dataset.key, false) : mcqOptionsHTML(q, orderOf(act, q.id), btn.dataset.key, false);
      refreshChip(q.id); save();
    });
  });
  root.querySelectorAll('textarea.essay-in').forEach(ta => {
    const id = ta.dataset.q;
    const wc = () => { const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; root.querySelector(`#wc-${id}`).textContent = w ? `${w} chữ` : ''; };
    wc();
    let t;
    ta.addEventListener('input', () => { wc(); clearTimeout(t); t = setTimeout(() => { act.essayText[id] = ta.value; refreshChip(id); save(); }, 400); });
    ta.addEventListener('blur', () => { act.essayText[id] = ta.value; refreshChip(id); save(); });
  });
  // Giải thích câu đúng/sai
  root.querySelectorAll('.why-in').forEach(ta => {
    const id = ta.dataset.why;
    const keep = () => { act.tfWhy[id] = ta.value; refreshChip(id); save(); };
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { if (ta.isConnected) keep(); }, 400); });
    ta.addEventListener('blur', () => { if (store.get().activeExam === act) keep(); });
  });
  root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    root.querySelector('#' + CSS.escape(a.dataset.go)).scrollIntoView({ behavior: 'smooth', block: matchMedia('(max-width: 900px)').matches ? 'start' : 'center' });
  }));

  const submit = (auto) => {
    // Lấy nốt chữ đang gõ dở (chưa kịp lưu do debounce)
    root.querySelectorAll('textarea.essay-in').forEach(ta => { act.essayText[ta.dataset.q] = ta.value; });
    root.querySelectorAll('.why-in').forEach(ta => { act.tfWhy[ta.dataset.why] = ta.value; });
    if (!auto) {
      const noWhy = tfs.filter(q => act.answers[q.id] != null && !enough(act.tfWhy[q.id]));
      if (noWhy.length && !confirm(`Có ${noWhy.length} câu đúng/sai chưa viết đủ giải thích (ít nhất ${MIN_WORDS} chữ) nên sẽ không được tính điểm. Vẫn nộp bài?`)) {
        root.querySelector(`#why-${noWhy[0].id}`).focus();
        return;
      }
      const blank = all.filter(q => act.answers[q.id] == null).length + essays.filter(q => !(act.essayText[q.id] || '').trim()).length;
      if (!confirm(blank ? `Còn ${blank} câu chưa làm. Vẫn nộp bài?` : 'Nộp bài và chấm điểm?')) return;
    }
    leave();
    const idx = finish(act, mcqs, tfs, essays);
    if (auto) toast('Hết giờ – bài đã được nộp tự động.');
    location.hash = `#/exam/result/${idx}`;
  };
  root.querySelector('#submit').addEventListener('click', () => submit(false));
  root.querySelector('#submit2').addEventListener('click', () => submit(false));

  // Đồng hồ tính theo thời điểm bắt đầu nên tải lại trang vẫn đúng
  const tick = () => {
    const left = act.start + act.limit * 60000 - Date.now();
    const el = root.querySelector('#timer');
    if (!el) { leave(); return; }
    el.textContent = fmtClock(left);
    el.classList.toggle('low', left < 5 * 60000);
    if (left <= 0) submit(true);
  };
  leave();
  tick();
  if (store.get().activeExam) timer = setInterval(tick, 1000);
}

// Chấm bài, ghi vào tiến độ và lịch sử. Trả về chỉ số đề trong lịch sử.
function finish(act, mcqs, tfs, essays) {
  let score = 0;
  for (const q of [...mcqs, ...tfs]) {
    const c = act.answers[q.id];
    if (c == null) continue;               // câu bỏ trống: tính sai, không đưa vào hàng đợi
    // Đúng/sai: phải có cả lựa chọn đúng và lời giải thích
    const explained = q.kind !== 'tf' || enough(act.tfWhy && act.tfWhy[q.id]);
    const ok = isCorrect(q, c) && explained;
    if (q.kind === 'tf' && explained) saveWhy(q.id, act.tfWhy[q.id]);
    if (ok) score++;
    store.recordAnswer(q.id, ok, c);
  }
  const essayScores = {};
  for (const q of essays) {
    const text = (act.essayText[q.id] || '').trim();
    essayScores[q.id] = text ? grade(text, q).total : 0;
    if (text) store.saveEssay(q.id, essayScores[q.id], text);
  }
  const vals = Object.values(essayScores);
  const used = Math.min(act.limit, Math.max(1, Math.round((Date.now() - act.start) / 60000)));
  store.addExam({
    t: Date.now(), ids: act.ids, orders: act.orders || null, answers: act.answers, essayText: act.essayText, tfWhy: act.tfWhy || {},
    score, total: mcqs.length + tfs.length, essayScores,
    essayAvg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100 : 0,
    minutes: used, limit: act.limit,
  });
  store.setActiveExam(null);
  return store.get().exams.length - 1;
}

// ---------- Xem lại kết quả ----------
function renderResult(root, idx) {
  const e = store.get().exams[idx];
  if (!e) { root.innerHTML = '<div class="page"><div class="card empty">Không tìm thấy đề này trong lịch sử.</div></div>'; return; }
  const mcqs = e.ids.mcq.map(byId).filter(Boolean), tfs = e.ids.tf.map(byId).filter(Boolean), essays = e.ids.essay.map(byId).filter(Boolean);
  let n = 0;
  const objCard = q => {
    const c = e.answers[q.id] ?? null;
    const ord = q.kind === 'tf' ? null : orderOf(e, q.id);
    const opts = q.kind === 'tf' ? statementHTML(q, true) + tfOptionsHTML(q, c, true) : `<div class="q-text">${esc(q.question)}</div>` + mcqOptionsHTML(q, ord, c, true);
    // Đề làm từ trước khi có phần giải thích (không có tfWhy) giữ cách tính cũ
    const noWhy = q.kind === 'tf' && e.tfWhy && c != null && !enough(e.tfWhy[q.id]);
    return `<div class="exam-q"><div class="q-num">Câu ${++n} ${noWhy ? '<span class="badge bad">Thiếu giải thích – không tính điểm</span>' : c == null ? '<span class="badge bad">Bỏ trống</span>' : isCorrect(q, c) ? '<span class="badge ok">Đúng</span>' : '<span class="badge bad">Sai</span>'}</div>
      ${headerHTML(q, { showHistory: false })}${opts}${q.kind === 'tf' && e.tfWhy ? whyShownHTML(e.tfWhy[q.id]) : ''}${feedbackHTML(q, c, ord)}</div>`;
  };

  root.innerHTML = `<div class="page">
    <div class="q-top no-print"><a href="#/exam" class="btn ghost small">← Luyện đề</a>
      <div class="btn-row"><button class="btn ghost small" onclick="window.print()">🖨 In kết quả</button></div></div>
    <div class="card">
      <h1>Kết quả đề #${idx + 1}</h1><p class="muted">${fmtDate(e.t)} · làm trong ${e.minutes}/${e.limit} phút</p>
      <div class="grid cols-3" style="margin-top:.8rem">
        <div class="card stat"><div class="lbl">Trắc nghiệm + Đúng/Sai</div><div class="num">${e.score}/${e.total}</div><div class="lbl">câu đúng</div></div>
        ${essays.map(q => `<div class="card stat"><div class="lbl">Tự luận TL ${q.number}</div><div class="num">${vn(e.essayScores[q.id] || 0, 2)}</div><div class="lbl">/10 (ước lượng theo keyword)</div></div>`).join('')}
      </div>
    </div>
    <div class="card"><h2 style="margin-top:0">Phần I – II. Trắc nghiệm và Đúng/Sai</h2>${[...mcqs, ...tfs].map(objCard).join('')}</div>
    <div class="card"><h2 style="margin-top:0">Phần III. Tự luận</h2>
      ${essays.map(q => {
        const text = (e.essayText[q.id] || '').trim();
        return `<div class="exam-q"><div class="q-num">Câu ${++n} · TL ${q.number}</div><div class="q-text">${esc(q.question)}</div>
          ${text ? gradeResultHTML(q, grade(text, q), false) : '<p class="badge bad">Bỏ trống</p>'}
          ${text ? `<details class="tier"><summary>Bài làm của bạn</summary><div class="tier-body essay-text">${text.split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div></details>` : ''}
          <details class="tier"><summary>Dàn ý chuẩn</summary><div class="tier-body">${outlineHTML(q)}</div></details>
          <details class="tier"><summary>Đáp án tham khảo</summary><div class="tier-body">${answerHTML(q, false)}</div></details>
          <p class="no-print"><a href="#/essay/${q.id}">Mở trang ôn câu tự luận này →</a></p></div>`;
      }).join('')}
    </div>
    <div class="q-nav no-print"><a class="btn ghost" href="#/exam">← Luyện đề</a><a class="btn" href="#/review">Luyện lại câu sai</a></div>
  </div>`;
}

// ---------- Đề in ----------
function renderPrint(root) {
  const pref = shufPrefs();
  const ids = buildPaper(false, pref.q);
  const paper = { orders: buildOrders(ids.mcq, pref.o) };
  const mcqs = ids.mcq.map(byId), tfs = ids.tf.map(byId), essays = ids.essay.map(byId);
  // Chữ cái hiển thị của đáp án đúng sau khi đảo phương án
  const shownAns = q => LETTERS[orderOf(paper, q.id).indexOf(q.answer)];
  const minutes = store.get().settings.examMinutes || 60;
  let n = 0, k = 0;
  root.innerHTML = `<div class="page print-sheet">
    <div class="q-top no-print"><a href="#/exam" class="btn ghost small">← Luyện đề</a>
      <div class="btn-row"><button class="btn ghost small" id="again">↻ Đổi đề khác</button>
        <label class="check small"><input type="checkbox" id="pq" ${pref.q ? 'checked' : ''}> Đảo câu</label>
        <label class="check small"><input type="checkbox" id="po" ${pref.o ? 'checked' : ''}> Đảo phương án</label>
        <label class="check small"><input type="checkbox" id="key" checked> In kèm đáp án</label>
        <button class="btn small" onclick="window.print()">🖨 In</button></div></div>
    <div class="card">
      <div class="paper-head"><div><b>${esc(DB.meta.course)}</b><br>Đề luyện tập · Thời gian: ${minutes} phút</div>
        <div class="small">Họ tên: ………………………………<br>Ngày làm: ……………………</div></div>
      <h3>Phần I. Trắc nghiệm – chọn một phương án đúng</h3>
      ${mcqs.map(q => `<div class="paper-q"><b>Câu ${++n}.</b> ${esc(q.question)}
        <div class="paper-opts">${orderOf(paper, q.id).map((key, i) => `<div>${LETTERS[i]}. ${esc(q.options[key])}</div>`).join('')}</div></div>`).join('')}
      <h3>Phần II. Đúng/Sai – nhận định sau đúng hay sai? Giải thích ngắn gọn</h3>
      ${tfs.map(q => `<div class="paper-q"><b>Câu ${++n}.</b> ${esc(q.statement)}<div class="paper-opts">☐ Đúng &nbsp;&nbsp; ☐ Sai</div><div class="paper-lines">Giải thích:<i></i><i></i><i></i></div></div>`).join('')}
      <h3>Phần III. Tự luận</h3>
      ${essays.map(q => `<div class="paper-q"><b>Câu ${++n}.</b> ${esc(q.question)}</div>`).join('')}
    </div>
    <div class="card answer-key" id="answer-key">
      <h2>Đáp án và gợi ý chấm</h2>
      <table class="tbl"><thead><tr><th>Câu</th><th>Đáp án</th><th>Câu gốc trong đề cương</th></tr></thead><tbody>
        ${mcqs.map(q => `<tr><td>${++k}</td><td><b>${shownAns(q)}</b>${q.needsReview ? ' ⚠' : ''}</td><td>TN ${q.number}${shownAns(q) !== q.answer ? ` (đáp án gốc ${q.answer})` : ''}</td></tr>`).join('')}
        ${tfs.map(q => `<tr><td>${++k}</td><td><b>${q.answer ? 'Đúng' : 'Sai'}</b>${!q.answer && q.correction ? ` – Sửa: ${esc(q.correction)}` : ''}<br><span class="small">${esc(q.explanation)}</span></td><td>Đ/S ${q.number}</td></tr>`).join('')}
      </tbody></table>
      ${mcqs.some(q => q.needsReview) ? '<p class="small">⚠ = câu cần đối chiếu giáo trình.</p>' : ''}
      ${essays.map(q => `<h3>Câu ${++k} (TL ${q.number}) – dàn ý chấm, mỗi ý 2,5 điểm</h3>${outlineHTML(q)}`).join('')}
    </div>
  </div>`;
  root.querySelector('#again').addEventListener('click', () => renderPrint(root));
  // Đổi tùy chọn đảo: lưu lại và tạo đề mới theo tùy chọn đó
  root.querySelector('#pq').addEventListener('change', e => { store.setSetting('examShuffleQ', e.target.checked); renderPrint(root); });
  root.querySelector('#po').addEventListener('change', e => { store.setSetting('examShuffleO', e.target.checked); renderPrint(root); });
  root.querySelector('#key').addEventListener('change', e => root.querySelector('#answer-key').classList.toggle('no-print', !e.target.checked));
}
