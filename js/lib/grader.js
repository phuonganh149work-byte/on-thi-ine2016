// =========================================================
// grader.js – Tự chấm bài tự luận theo keyword
// Điểm chỉ là ƯỚC LƯỢNG: kiểm tra bài có nhắc đến các ý then chốt hay không,
// không đánh giá được lập luận. Mỗi ý trong dàn ý 4 phần = 2,5 điểm.
// =========================================================
import { norm, noAccent } from './util.js';

// Tìm cụm từ như một "từ" hoàn chỉnh (tránh "fdi" khớp trong "fdis"...)
function contains(hay, needle) {
  if (!needle) return false;
  const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}(?=[^\\p{L}\\p{N}]|$)`, 'u').test(hay);
}

/**
 * @param {string} text   bài làm của người học
 * @param {object} essay  câu tự luận (có keywords, outline)
 * @returns {{ total, points:[{point,title,found,total,score}], keywords:[{term,point,found,loose}] , words }}
 */
export function grade(text, essay) {
  const t1 = norm(text);
  const t2 = noAccent(text);
  const keywords = essay.keywords.map(k => {
    const forms = [k.term, ...(k.aliases || [])];
    // Khớp có dấu trước; nếu không thấy thì thử khớp không dấu (người học gõ thiếu dấu)
    const exact = forms.some(f => contains(t1, norm(f)));
    const loose = !exact && forms.some(f => contains(t2, noAccent(f)));
    return { term: k.term, point: k.point, found: exact || loose, loose };
  });
  const points = essay.outline.map(o => {
    const ks = keywords.filter(k => k.point === o.point);
    const f = ks.filter(k => k.found).length;
    return { point: o.point, title: o.title, found: f, total: ks.length, score: ks.length ? 2.5 * f / ks.length : 0 };
  });
  const total = Math.round(points.reduce((s, p) => s + p.score, 0) * 4) / 4; // làm tròn 0,25
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { total, points, keywords, words };
}
