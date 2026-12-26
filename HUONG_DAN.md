# Hướng dẫn sử dụng và bảo trì website ôn thi INE2016

Website ôn thi môn **Tài chính cho phát triển (INE2016)**, HK I 2026–2027. Đây là website tĩnh (HTML/CSS/JS), không cần cài đặt, không có máy chủ, không đăng nhập. Tiến độ học lưu ngay trên trình duyệt của từng người.

---

## 1. Dùng website

| Mục | Làm gì |
|---|---|
| **Bảng điều khiển** | Tiến độ theo chương, chủ đề yếu nhất, nút “học tiếp” (phím `Enter`). |
| **Trắc nghiệm / Đúng–Sai** | Lọc theo chương, tag, trạng thái; nút **🔀 Bắt đầu ngẫu nhiên** trộn thứ tự câu; tùy chọn đảo phương án A–D. Trả lời xong hiện giải thích, lý do các phương án sai, bài tính, câu trùng. **Câu đúng/sai phải viết giải thích** (ít nhất 5 chữ) rồi bấm *Kiểm tra đáp án* mới xem được đáp án; sau đó tự đối chiếu với lời giải mẫu, chọn *Chưa đúng ý* thì câu vào “Luyện lại câu sai”. |
| **Luyện lại câu sai** | Câu làm sai tự vào hàng đợi, quay lại sau 2–3 câu; đúng 2 lần liên tiếp thì rời hàng đợi. |
| **Tự luận** | Mục **💡 Hiểu nhanh** (giải thích siêu dễ hiểu: nói gọn 1 câu, ví dụ đời thường, bảng “từ khó → nói kiểu đời thường”, mẹo nhớ), rồi 4 tầng: dàn ý → keywords + mẹo nhớ → đáp án hoàn chỉnh **kèm 1 case study thực tế** (ghi rõ nên chèn vào ý mấy; chế độ *Học thuộc* che keyword) → tự chấm theo keyword. Nút **🔀 Câu ngẫu nhiên** (phím `R`). |
| **Luyện đề** | 7 trắc nghiệm + 3 đúng/sai (kèm giải thích, thiếu thì không tính điểm) + 2 tự luận, đồng hồ 60 phút (chỉnh được), tự nộp khi hết giờ, biểu đồ lịch sử, in đề kèm đáp án. Mặc định đảo thứ tự câu trong mỗi phần và đảo phương án A–D (tắt được); đáp án trên đề in ghi theo chữ cái sau khi đảo. |
| **Flashcard** | 46 khái niệm; `Space` lật, `1` đã thuộc, `2` chưa thuộc, `←` `→` chuyển thẻ. |
| **Sổ tay công thức** | Công thức + ví dụ lấy từ đề cương + ngưỡng hay gặp; in được. |
| **Tìm kiếm · Bookmark** | Gõ có dấu hoặc không dấu; phím `/` mở nhanh. |
| **Cài đặt · Tiến độ** | Sáng/tối, đảo phương án, xuất / nhập / xóa tiến độ. |

**Phím tắt khi làm câu:** `1`–`4` hoặc `A`–`D` chọn phương án · `Đ`/`S` (hoặc `1`/`2`) đúng/sai · `Ctrl` + `Enter` kiểm tra đáp án đúng/sai · `Enter` câu tiếp · `B` bookmark (sau khi đã trả lời; trước đó `B` là chọn phương án B).

**Trên điện thoại:** mở cùng đường link. Bấm **☰** ở góc trái để mở menu, **⌕** ở góc phải để tìm kiếm; khi làm bài, nút *Câu trước / Câu tiếp* luôn nằm cuối màn hình. Tiến độ trên điện thoại và máy tính lưu riêng, muốn chuyển thì dùng *Xuất / Nhập tiến độ*.

**Nhãn cần chú ý**

- **⚠ Cần đối chiếu giáo trình**: đáp án theo file đáp án đã soát, nhưng có điểm chưa thống nhất giữa tài liệu. Xem [CAN_KIEM_TRA.md](CAN_KIEM_TRA.md).
- **[CẦN KIỂM TRA]** trong bài tự luận: số liệu/dữ kiện chưa xác minh được nguồn.
- **Điểm tự chấm tự luận chỉ là ước lượng**: chỉ đếm keyword (mỗi ý 2,5 điểm), không đánh giá lập luận.

**Chuyển máy / trình duyệt:** vào *Cài đặt · Tiến độ* → *Xuất tiến độ* (file `.json`) → sang máy kia chọn *Nhập tiến độ*. Xóa dữ liệu trình duyệt hoặc dùng tab ẩn danh sẽ mất tiến độ chưa xuất.

---

## 2. Cấu trúc thư mục

```
index.html            trang duy nhất (ứng dụng một trang, điều hướng bằng #/...)
css/style.css         giao diện (màu, sáng/tối, bản in)
js/app.js             khởi động, menu điện thoại, điều hướng, sáng/tối
js/data.js            tải data/*.json
js/store.js           lưu tiến độ (localStorage, khóa 'ine2016:v1')
js/lib/               dùng chung: thẻ câu hỏi, chấm tự luận, phím tắt, tiện ích
js/views/             từng trang: dashboard, mcq, tf, review, essay, exam, flash, handbook, search, settings
data/meta.json        tên 7 chương
data/mcq.json         96 câu trắc nghiệm
data/truefalse.json   32 câu đúng/sai
data/essays.json      16 câu tự luận
data/essay_extra.json case study + giải thích siêu dễ hiểu cho từng câu tự luận
data/flashcards.json  flashcard
data/handbook.json    sổ tay công thức
tools/serve.ps1       máy chủ chạy thử trên máy
tools/kiem_tra.ps1    kiểm tra tự động dữ liệu
CAN_KIEM_TRA.md       danh sách điểm cần đối chiếu
tai-lieu/             tài liệu gốc – KHÔNG đưa lên mạng (đã nằm trong .gitignore)
```

---

## 3. Chạy thử trên máy (Windows)

Mở `index.html` trực tiếp bằng trình duyệt sẽ **không** chạy được, vì trình duyệt chặn đọc file JSON. Hãy chạy máy chủ nhỏ có sẵn (không cần cài Node/Python). Mở PowerShell tại thư mục gốc website:

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Rồi mở <http://localhost:8080>. Muốn dùng cổng khác: thêm `-Port 8090`. Dừng máy chủ: `Ctrl+C`.

Sau khi sửa file, nhấn `Ctrl+F5` để trình duyệt tải lại bản mới.

---

## 4. Sửa và thêm nội dung

Tất cả nội dung nằm trong `data/*.json`. **Sau mỗi lần sửa, chạy kiểm tra tự động (mục 5).** Lưu file ở mã hóa **UTF-8** (VS Code mặc định là UTF-8).

### 4.1. Nguyên tắc bắt buộc

1. **Đề giữ nguyên văn**: câu hỏi, số câu, thứ tự A–D phải khớp `tai-lieu/de_cuong.md`.
2. **Đáp án lấy từ `tai-lieu/dap_an_da_soat.md`, không tự sửa trong JSON.** Nếu thấy đáp án sai, ghi vào `CAN_KIEM_TRA.md`. Chỉ khi đã đối chiếu và quyết định đổi, sửa **cả hai nơi**: file đáp án và JSON. Script kiểm tra báo lỗi nếu hai nơi lệch nhau.
3. **Không tự bịa số liệu.** Số liệu Việt Nam phải có năm và nguồn; chưa chắc thì ghi `[CẦN KIỂM TRA]`, đặt `needsReview: true` và ghi vào `CAN_KIEM_TRA.md`.

### 4.2. Câu trắc nghiệm (`data/mcq.json`)

```json
{
  "id": "mcq-022",                 // mcq-<số câu 3 chữ số>, không trùng
  "number": 22,                    // số câu trong đề cương
  "chapter": 5,                    // 1–7, xem data/meta.json
  "tags": ["ODA", "tỷ lệ giải ngân", "bài tính"],
  "difficulty": 1,                 // 1 dễ, 2 trung bình, 3 khó
  "needsReview": false,            // true → hiện nhãn ⚠ Cần đối chiếu giáo trình
  "reviewNote": "",                // lý do cần đối chiếu (hiện trong khung vàng)
  "duplicates": ["mcq-023", "tf-014"],   // câu trùng/gần trùng – ghi ở CẢ HAI phía
  "question": "…nguyên văn…",
  "options": { "A": "…", "B": "…", "C": "…", "D": "…" },
  "answer": "B",
  "explanation": "Vì sao đáp án đúng.",
  "distractors": { "A": "Vì sao A sai", "C": "…", "D": "…" },   // đủ 3 phương án sai
  "sources": ["Slide Chương 5 (ODA)"],
  "calc": {                        // chỉ có ở câu bài tính
    "formula": "Tỷ lệ giải ngân = Vốn giải ngân / Vốn cam kết × 100%",
    "substitution": "180 / 240 × 100%",
    "expr": "180/240*100",         // biểu thức để máy tính lại; chỉ dùng số + - * / ( ) và Math.max/Math.min
    "result": 75,
    "resultText": "75%",
    "meaning": "Ý nghĩa của kết quả."
  }
}
```

*(Các dòng `// …` chỉ để giải thích. JSON thật không được có chú thích.)*

### 4.3. Câu đúng/sai (`data/truefalse.json`)

Giống trắc nghiệm, nhưng thay `question/options/distractors` bằng:

```json
"statement": "…nguyên văn nhận định…",
"answer": false,                       // true = Đúng, false = Sai
"trapWords": ["luôn", "chỉ cần"],      // từ bẫy, phải xuất hiện nguyên văn trong nhận định
"correction": "Câu đã sửa cho đúng."   // bắt buộc khi answer = false
```

### 4.4. Câu tự luận (`data/essays.json`)

```json
{
  "id": "essay-05", "number": 5, "chapter": 6,
  "type": "bai-tinh",                 // "ly-thuyet" | "so-sanh" | "bai-tinh"
  "tags": [], "difficulty": 2, "needsReview": false, "reviewNote": "",
  "question": "…nguyên văn…",
  "outline": [                        // đúng 4 ý
    { "point": 1, "title": "Cơ sở lý thuyết", "bullets": ["…", "…"] }
  ],
  "compareCriteria": ["Tiêu chí 1", "…"],      // chỉ câu so sánh
  "calc": [ { "label": "…", "formula": "…", "substitution": "…", "expr": "…", "result": 0, "resultText": "…", "meaning": "…" } ],  // chỉ câu bài tính
  "keywords": [                       // 6–12 keyword
    { "term": "Chenery & Strout", "aliases": ["chenery"], "point": 1 }
  ],
  "mnemonics": ["Mẹo nhớ …"],
  "answer": ["Đoạn 1 …", "Đoạn 2 …", "Đoạn 3 …", "Đoạn 4 …"],   // ≥ 4 đoạn, tổng 450–650 chữ
  "sources": ["Tác giả (năm)", "Slide Chương …"]
}
```

**Quy ước `[[keyword]]`:** trong `answer`, mỗi keyword phải được bọc đúng một lần dạng `[[term]]`, **viết y hệt `term`, kể cả chữ hoa/thường**. Ví dụ: `"… do [[Chenery & Strout]] đề xuất …"`.

- Chế độ thường: phần trong `[[…]]` được in đậm.
- Chế độ *Học thuộc*: phần đó bị che, bấm để hiện.
- Tự chấm: bài làm chứa `term` hoặc một trong `aliases` (không phân biệt hoa/thường, chấp nhận gõ thiếu dấu) thì keyword được tính. `point` cho biết keyword thuộc ý nào trong dàn ý.
- Nếu keyword đứng đầu câu và phải viết hoa, hãy đổi câu (ví dụ “Cơ chế [[tài chính kết hợp]] …”) thay vì sửa `term`.

**Case study và giải thích dễ hiểu** (`data/essay_extra.json`, mỗi câu tự luận một mục cùng `id`):

```json
{
  "id": "essay-17",
  "caseStudy": { "title": "…", "place": "Việt Nam · 2022", "point": 3,
    "paragraph": "Đoạn 100–260 chữ, viết sẵn để chèn vào bài.", "lesson": "…", "sources": ["…"] },
  "simple": { "oneLine": "Nói gọn 1 câu", "story": ["đoạn 1", "đoạn 2"],
    "glossary": [{ "term": "Từ khó", "like": "nói kiểu đời thường" }], "remember": "Mẹo nhớ" }
}
```

`point` là ý (1–4) nên chèn case study vào. Số liệu chưa chắc chắn thì viết thêm `[CẦN KIỂM TRA]`; web sẽ hiện thành nhãn vàng.

### 4.5. Flashcard (`data/flashcards.json`)

```json
{ "id": "fc-047", "chapter": 3, "front": "Thuật ngữ", "back": "Định nghĩa ngắn gọn.", "related": ["mcq-029", "essay-13"] }
```

`id` dạng `fc-` + 3 chữ số; `related` phải là id có thật.

### 4.6. Sổ tay công thức (`data/handbook.json`)

Mỗi mục trong `sections[].items[]`:

```json
{
  "id": "f-giai-ngan", "name": "Tỷ lệ giải ngân",
  "formula": "Vốn giải ngân / Vốn cam kết × 100%",
  "vars": [["I", "nhu cầu đầu tư"]],
  "meaning": "Ý nghĩa.",
  "example": { "from": "mcq-022", "substitution": "180 / 240 × 100%", "result": "75%" },
  "related": ["mcq-022", "mcq-023"],
  "warn": "(không bắt buộc) ghi chú cần kiểm tra"
}
```

`example` phải lấy từ một câu có sẵn: `substitution` trùng nguyên văn với `calc.substitution` của câu `from`, và `result` bắt đầu bằng kết quả của câu đó. Script kiểm tra sẽ đối chiếu. Không có ví dụ thì để `"example": null`. Bảng `thresholds` gồm `name`, `value`, `basis`, `related`, `warn`.

### 4.7. Thêm chương hoặc tag

- Chương: sửa `data/meta.json` (`id`, `short`, `name`).
- Tag: chỉ cần ghi vào mảng `tags` của câu. Bộ lọc tự cập nhật.

---

## 5. Kiểm tra tự động

```powershell
powershell -ExecutionPolicy Bypass -File tools\kiem_tra.ps1
```

Script cần thư mục `tai-lieu/` (có `de_cuong.md` và `dap_an_da_soat.md`) nên chỉ chạy được trên máy có tài liệu gốc. Script kiểm tra:

- Đủ 96 / 32 / 16 câu; id không trùng; chương, độ khó hợp lệ.
- Đề và phương án **khớp nguyên văn** đề cương; đáp án **khớp** file đáp án đã soát; câu có ⚠ trong file đáp án phải có `needsReview: true`.
- Không thiếu giải thích, lý do phương án nhiễu, căn cứ; câu Sai có dòng sửa; từ bẫy có trong nhận định.
- **Tính lại mọi bài tính** bằng code và so với `result`.
- Tự luận: 4 ý, ≥ 4 đoạn, 6–12 keyword đã đánh dấu `[[…]]`, 450–650 chữ.
- Liên kết câu trùng, flashcard, sổ tay trỏ tới câu có thật; ví dụ trong sổ tay trùng câu gốc.
- Đủ câu để tạo đề luyện tập; mọi `import` trong `js/` trỏ tới file có thật.
- **Riêng tư:** `.gitignore` có `tai-lieu/`; không file nào sẽ đưa lên web chứa địa chỉ email hay số điện thoại.
- In thống kê: số câu theo chương, phân bố đáp án, danh sách câu cần kiểm tra.

Kết quả cuối là `KET QUA: KHONG CO LOI` (mã thoát 0) hoặc danh sách `[LOI]` (mã thoát 1). Hãy sửa hết lỗi trước khi đưa lên mạng. Script viết thông báo không dấu để tránh lỗi mã hóa trên PowerShell 5.1.

Muốn thử script trên một bản sao dữ liệu: `-DataDir D:\ban-sao\data`.

---

## 6. Đưa lên GitHub Pages

> **Trước khi đưa lên:** GitHub Pages miễn phí yêu cầu kho (repository) **công khai**, nên ai có link đều xem được mọi file trong kho. Thư mục `tai-lieu/` (slide có thông tin liên hệ của giảng viên và có bản quyền) đã được loại bằng `.gitignore`, **không xóa dòng đó**. Chạy `tools\kiem_tra.ps1` trước mỗi lần đưa lên.

**Lần đầu** (cần cài [Git](https://git-scm.com) và có tài khoản GitHub):

1. Trên GitHub, tạo repository mới (ví dụ `on-thi-ine2016`), **không** tích tạo README.
2. Mở PowerShell tại thư mục gốc website và chạy lần lượt:

```powershell
git init
```

```powershell
git add .
```

```powershell
git status
```

Kiểm tra trong danh sách `git status` **không có** `tai-lieu/`. Sau đó:

```powershell
git commit -m "Website on thi INE2016"
```

```powershell
git branch -M main
```

```powershell
git remote add origin https://github.com/<ten-tai-khoan>/on-thi-ine2016.git
```

```powershell
git push -u origin main
```

3. Trên GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, thư mục `/ (root)` → Save**.
4. Sau 1–2 phút, website có tại `https://<ten-tai-khoan>.github.io/on-thi-ine2016/`.

File `.nojekyll` (rỗng) đã có sẵn để GitHub phục vụ nguyên trạng các file, không xử lý qua Jekyll.

**Cập nhật về sau:**

```powershell
powershell -ExecutionPolicy Bypass -File tools\kiem_tra.ps1
```

```powershell
git add .
```

```powershell
git commit -m "Cap nhat noi dung"
```

```powershell
git push
```

Tiến độ của người học lưu trên trình duyệt của họ nên **không mất** khi cập nhật website, miễn là địa chỉ website giữ nguyên.

---

## 7. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| “Không tải được dữ liệu câu hỏi” | Đang mở file trực tiếp: dùng `tools\serve.ps1` hoặc link GitHub Pages. Nếu đã dùng máy chủ: JSON có lỗi cú pháp; chạy `kiem_tra.ps1` để xem file nào. |
| Sửa rồi mà web không đổi | Mỗi lần sửa file trong `css/` hoặc `js/`, tăng số `V` trong `index.html` (thêm file JS mới thì thêm tên vào `FILES` ngay dưới đó). Đưa lên xong chờ 1–5 phút rồi tải lại trang. |
| Chữ tiếng Việt bị lỗi | File chưa lưu UTF-8: lưu lại bằng VS Code (góc dưới phải chọn *UTF-8*). |
| `serve.ps1` báo cổng đang dùng | Thêm `-Port 8090` rồi mở `http://localhost:8090`. |
| PowerShell báo “running scripts is disabled” | Dùng đúng lệnh có `-ExecutionPolicy Bypass` như trên. |
| Không lưu được tiến độ | Trình duyệt chặn bộ nhớ (tab ẩn danh, chế độ riêng tư): dùng tab thường, hoặc xuất tiến độ trước khi đóng. |
| Muốn làm lại từ đầu | *Cài đặt · Tiến độ → Xóa toàn bộ tiến độ*. |
