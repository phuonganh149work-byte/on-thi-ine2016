// =========================================================
// single.js – Mở một câu bất kỳ theo id (#/q/mcq-022), dùng cho link từ tìm kiếm, danh sách
// =========================================================
import { DB, label } from '../data.js';
import { startPlayer } from '../lib/player.js';

export function render(root, { args }) {
  const id = args[0];
  const q = DB.byId.get(id);
  if (!q) { root.innerHTML = '<div class="page"><div class="card empty">Không tìm thấy câu hỏi.</div></div>'; return; }
  if (q.kind === 'essay') { location.replace(`#/essay/${id}`); return; }
  startPlayer(root, {
    ids: [id], mode: 'practice', shuffle: false,
    title: `${label(q)} · ${q.kind === 'tf' ? 'Đúng/Sai' : 'Trắc nghiệm'}`,
    onExit: () => history.back(),
  });
}
