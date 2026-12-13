// =========================================================
// settings.js – Cài đặt hiển thị và quản lý tiến độ (xuất / nhập / xóa)
// =========================================================
import * as store from '../store.js';
import { download, toast } from '../lib/util.js';

export function render(root) {
  const st = store.get();
  const s = st.settings;
  const counts = `${Object.keys(st.answers).length} câu đã làm · ${Object.keys(st.queue).length} câu chờ ôn · ${Object.keys(st.bookmarks).length} bookmark · ${Object.keys(st.notes).length} ghi chú · ${st.exams.length} đề`;

  root.innerHTML = `<div class="page">
    <div class="page-head"><div><h1>Cài đặt · Tiến độ</h1></div></div>
    <div class="card">
      <h2 style="margin-top:0">Hiển thị</h2>
      <label class="check"><input type="checkbox" id="dark" ${s.theme === 'dark' ? 'checked' : ''}> Giao diện tối</label>
      <label class="check"><input type="checkbox" id="shuffle" ${s.shuffleOptions ? 'checked' : ''}> Mặc định đảo thứ tự phương án trắc nghiệm</label>
      <label class="check"><input type="checkbox" id="trap" ${s.trapBefore ? 'checked' : ''}> Tô từ bẫy (luôn, chỉ, chắc chắn…) ngay khi hiện câu đúng/sai (mặc định: chỉ tô sau khi trả lời)</label>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Tiến độ của bạn</h2>
      <p class="muted">Tiến độ chỉ lưu trên trình duyệt này. ${counts}.</p>
      <div class="btn-row">
        <button class="btn" id="export">⇩ Xuất tiến độ (JSON)</button>
        <label class="btn ghost" style="cursor:pointer">⇧ Nhập tiến độ<input type="file" id="import" accept=".json,application/json" hidden></label>
        <button class="btn danger" id="reset">Xóa toàn bộ tiến độ</button>
      </div>
      <p class="small muted">Chuyển máy: xuất file ở máy cũ, mở website ở máy mới rồi bấm "Nhập tiến độ". Nhập sẽ thay thế tiến độ hiện có trên máy này.</p>
    </div>
  </div>`;

  const $ = q => root.querySelector(q);
  $('#dark').addEventListener('change', e => {
    const t = e.target.checked ? 'dark' : 'light';
    store.setSetting('theme', t);
    document.documentElement.dataset.theme = t;
  });
  $('#shuffle').addEventListener('change', e => store.setSetting('shuffleOptions', e.target.checked));
  $('#trap').addEventListener('change', e => store.setSetting('trapBefore', e.target.checked));

  $('#export').addEventListener('click', () => {
    const d = new Date().toISOString().slice(0, 10);
    download(`tien-do-ine2016-${d}.json`, store.exportJSON());
  });
  $('#import').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!confirm('Nhập file này sẽ thay thế tiến độ hiện có trên máy. Tiếp tục?')) return;
      store.importJSON(text);
      document.documentElement.dataset.theme = store.get().settings.theme;
      toast('Đã nhập tiến độ.');
      render(root);
    } catch (err) {
      toast('Không nhập được: ' + err.message);
    } finally { e.target.value = ''; }
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Xóa toàn bộ tiến độ (câu đã làm, câu sai, bookmark, ghi chú, lịch sử đề)? Không thể hoàn tác.')) return;
    store.resetAll();
    toast('Đã xóa tiến độ.');
    render(root);
  });
}
