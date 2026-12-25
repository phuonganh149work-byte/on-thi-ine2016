// =========================================================
// handbook.js – Sổ tay công thức và ngưỡng (data/handbook.json)
// Mỗi công thức có ví dụ lấy từ câu trong đề cương và link tới các câu liên quan.
// =========================================================
import { DB, chapterShort, label } from '../data.js';
import { esc } from '../lib/util.js';
import { calcHTML } from '../lib/card.js';

function links(ids) {
  const qs = (ids || []).map(id => DB.byId.get(id)).filter(Boolean);
  if (!qs.length) return '';
  return `<div class="small muted">Câu liên quan: ${qs.map(q =>
    `<a href="${q.kind === 'essay' ? '#/essay/' + q.id : '#/q/' + q.id}">${label(q)}</a>`).join(', ')}</div>`;
}

export function render(root) {
  const hb = DB.handbook;
  if (!hb || !hb.sections) { root.innerHTML = '<div class="page"><div class="card empty">Chưa có dữ liệu sổ tay.</div></div>'; return; }

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Sổ tay công thức</h1><p class="muted">${esc(hb.intro)}</p></div>
      <div class="btn-row no-print"><button class="btn ghost" onclick="window.print()">🖨 In sổ tay</button></div></div>
    <div class="card no-print"><b>Mục lục:</b> ${hb.sections.map(s => `<a href="#" data-go="${s.id}">${esc(s.title)}</a>`).join(' · ')} · <a href="#" data-go="hb-nguong">Ngưỡng hay gặp</a></div>

    ${hb.sections.map(s => `<div class="card hb-section" id="${s.id}">
      <h2 style="margin-top:0">${esc(s.title)} <span class="badge">${esc(chapterShort(s.chapter))}</span></h2>
      ${s.items.map(f => {
        const ex = f.example ? DB.byId.get(f.example.from) : null;
        return `<div class="hb-item">
          <h3>${esc(f.name)}</h3>
          <div class="formula">${esc(f.formula)}</div>
          ${f.vars && f.vars.length ? `<div class="small">Trong đó: ${f.vars.map(([k, v]) => `<b>${esc(k)}</b> – ${esc(v)}`).join('; ')}.</div>` : ''}
          <p>${esc(f.meaning)}</p>
          ${f.example ? `<div class="small muted">Ví dụ${ex ? ` (${label(ex)})` : ''}:</div>${calcHTML({ formula: f.formula, substitution: f.example.substitution, resultText: f.example.result })}` : ''}
          ${f.warn ? `<div class="warn-box"><b>⚠ Cần kiểm tra:</b> ${esc(f.warn)}</div>` : ''}
          ${links(f.related)}
        </div>`;
      }).join('')}
    </div>`).join('')}

    <div class="card" id="hb-nguong"><h2 style="margin-top:0">Ngưỡng hay gặp</h2>
      <table class="tbl tbl-stack"><thead><tr><th>Chỉ tiêu</th><th>Ngưỡng</th><th>Căn cứ</th></tr></thead><tbody>
      ${(hb.thresholds || []).map(t => `<tr><td><b>${esc(t.name)}</b>${links(t.related)}</td><td>${esc(t.value)}</td>
        <td class="small">${esc(t.basis)}${t.warn ? `<div class="warn-box" style="margin-top:.4rem">⚠ ${esc(t.warn)}</div>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
  </div>`;

  root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById(a.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
