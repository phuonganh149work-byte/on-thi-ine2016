// =========================================================
// practice.js – Màn hình chọn câu (bộ lọc) cho Trắc nghiệm và Đúng/Sai
// =========================================================
import { DB, tagsOf, chapterShort } from '../data.js';
import * as store from '../store.js';
import { esc, shuffle } from '../lib/util.js';
import { startPlayer } from '../lib/player.js';

// Bộ lọc được nhớ trong phiên (không lưu vào máy)
const memo = {
  mcq: { chapter: '', tag: '', status: '', order: 'seq', limit: '0' },
  tf: { chapter: '', tag: '', status: '', order: 'seq', limit: '0' },
};

const TITLES = { mcq: 'Trắc nghiệm nhiều lựa chọn', tf: 'Trắc nghiệm Đúng / Sai' };

function applyFilter(list, f) {
  const s = store.get();
  return list.filter(q => {
    if (f.chapter && q.chapter !== Number(f.chapter)) return false;
    if (f.tag && !(q.tags || []).includes(f.tag)) return false;
    const a = s.answers[q.id];
    switch (f.status) {
      case 'new': return !a;
      case 'wrong': return a && !a.last;
      case 'bookmark': return !!s.bookmarks[q.id];
      case 'calc': return !!q.calc;
      case 'review': return !!q.needsReview;
      case 'note': return !!s.notes[q.id];
      default: return true;
    }
  });
}

export function renderPractice(root, kind, params) {
  const list = kind === 'mcq' ? DB.mcq : DB.tf;
  const f = memo[kind];
  // Cho phép mở sẵn bộ lọc qua đường dẫn, ví dụ #/mcq?chapter=2&status=wrong
  for (const k of ['chapter', 'tag', 'status']) if (params && params.get(k) !== null) f[k] = params.get(k);
  if (kind === 'mcq') f.shuffle = store.get().settings.shuffleOptions;

  const chapters = DB.meta.chapters.map(c => {
    const n = list.filter(q => q.chapter === c.id).length;
    return `<option value="${c.id}" ${String(c.id) === f.chapter ? 'selected' : ''} ${n ? '' : 'disabled'}>${esc(c.short)} – ${esc(c.name)} (${n})</option>`;
  }).join('');
  const tags = tagsOf(list).map(t => `<option ${t === f.tag ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const opt = (v, t) => `<option value="${v}" ${f.status === v ? 'selected' : ''}>${t}</option>`;

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>${TITLES[kind]}</h1>
      <p class="muted">${list.length} câu trong đề cương. Chọn bộ lọc rồi bấm Bắt đầu.${kind === 'tf' ? ' Mỗi câu phải chọn Đúng/Sai và viết giải thích thì mới xem được đáp án.' : ''}</p></div></div>
    <div class="card">
      <div class="filters">
        <label>Chương<select id="f-chapter"><option value="">Tất cả chương</option>${chapters}</select></label>
        <label>Chủ đề (tag)<select id="f-tag"><option value="">Tất cả chủ đề</option>${tags}</select></label>
        <label>Trạng thái<select id="f-status">
          ${opt('', 'Tất cả câu')}${opt('new', 'Câu chưa làm')}${opt('wrong', 'Câu làm sai (lần gần nhất)')}
          ${opt('bookmark', 'Câu đã bookmark')}${opt('note', 'Câu có ghi chú')}
          ${kind === 'mcq' ? opt('calc', 'Câu tính toán') : ''}${opt('review', '⚠ Câu cần đối chiếu')}
        </select></label>
        <label>Thứ tự<select id="f-order">
          <option value="seq" ${f.order === 'seq' ? 'selected' : ''}>Tuần tự theo số câu</option>
          <option value="rand" ${f.order === 'rand' ? 'selected' : ''}>Ngẫu nhiên</option></select></label>
        <label>Số câu<select id="f-limit">
          ${['0', '10', '20', '30'].map(v => `<option value="${v}" ${f.limit === v ? 'selected' : ''}>${v === '0' ? 'Tất cả câu phù hợp' : v + ' câu'}</option>`).join('')}
        </select></label>
        ${kind === 'mcq' ? `<label class="check" style="align-self:end;min-height:42px"><input type="checkbox" id="f-shuffle" ${f.shuffle ? 'checked' : ''}> Đảo thứ tự phương án A–D</label>` : '<span></span>'}
      </div>
      <div class="btn-row" style="margin-top:1.2rem;justify-content:space-between">
        <span id="f-count" class="muted"></span>
        <div class="btn-row">
          <button class="btn ghost" id="start-rand" title="Trộn ngẫu nhiên thứ tự các câu phù hợp rồi bắt đầu">🔀 Bắt đầu ngẫu nhiên</button>
          <button class="btn" id="start">Bắt đầu ▶</button>
        </div>
      </div>
    </div>
    <div class="card"><h3 style="margin-top:0">Danh sách câu phù hợp</h3><div class="list" id="f-list"></div></div>
  </div>`;

  const $ = s => root.querySelector(s);
  function read() {
    f.chapter = $('#f-chapter').value; f.tag = $('#f-tag').value; f.status = $('#f-status').value;
    f.order = $('#f-order').value; f.limit = $('#f-limit').value;
    if (kind === 'mcq') f.shuffle = $('#f-shuffle').checked;
  }
  function refresh() {
    read();
    const res = applyFilter(list, f);
    $('#f-count').textContent = `${res.length} câu phù hợp`;
    $('#start').disabled = !res.length;
    $('#start-rand').disabled = !res.length;
    const s = store.get();
    $('#f-list').innerHTML = res.length ? res.map(q => {
      const a = s.answers[q.id];
      const st = a ? `<span class="badge ${a.last ? 'ok' : 'bad'}">${a.last ? 'Đúng' : 'Sai'}</span>` : '<span class="badge tag">Chưa làm</span>';
      return `<a class="list-item" href="#/q/${q.id}"><span class="n">${q.number}</span>
        <span class="t">${esc(q.question || q.statement)} <span class="muted small">· ${esc(chapterShort(q.chapter))}${q.needsReview ? ' · ⚠' : ''}${s.bookmarks[q.id] ? ' · ★' : ''}</span></span>${st}</a>`;
    }).join('') : '<div class="empty">Không có câu nào khớp bộ lọc.</div>';
  }
  root.querySelectorAll('select, input').forEach(el => el.addEventListener('change', refresh));
  const begin = forceRand => {
    read();
    if (forceRand) { f.order = 'rand'; $('#f-order').value = 'rand'; }
    if (kind === 'mcq') store.setSetting('shuffleOptions', f.shuffle);
    let ids = applyFilter(list, f).map(q => q.id);
    if (f.order === 'rand') ids = shuffle(ids);
    if (Number(f.limit)) ids = ids.slice(0, Number(f.limit));
    startPlayer(root, {
      ids, mode: 'practice', shuffle: kind === 'mcq' && f.shuffle,
      title: TITLES[kind],
      onExit: () => renderPractice(root, kind),
    });
  };
  $('#start').addEventListener('click', () => begin(false));
  $('#start-rand').addEventListener('click', () => begin(true));
  refresh();
}
