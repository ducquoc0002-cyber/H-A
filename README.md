# Hóa học 12 – Tra cứu Flip-book

Trang web tĩnh mô phỏng **cuốn sách mở** (digital flip-book) để tra cứu kiến thức Hóa học lớp 12: mục lục theo chương, tìm kiếm realtime, hiển thị nội dung chi tiết (trọng tâm – công thức – mở rộng), bookmark và khôi phục bài đang xem dở bằng LocalStorage.

## Chạy dự án

Khuyến nghị mở bằng **server tĩnh** để tải `assets/data/chem12.json` bằng `fetch()`. Nếu bạn mở trực tiếp file `index.html`, hệ thống sẽ tự dùng **fallback JSON** nhúng sẵn.

### Cách 1: Python

```bash
python -m http.server 5173
```

Mở `http://localhost:5173`.

### Cách 2: Node (nếu có)

```bash
npx serve .
```

## Mở rộng dữ liệu

Chỉnh sửa file `assets/data/chem12.json` theo **schema chuẩn hóa (mảng object)**:

- Mỗi phần tử:
  - `id`: string (unique, dùng để mở bài + lưu LocalStorage)
  - `chapter`: string (tên chương, ví dụ: "Este – Lipit")
  - `topic`: string (tên bài/chủ đề)
  - `core_content`: string[]
  - `formulas`: string[]
  - `extended_knowledge`: string[]
  - `keywords`: string[] (tùy chọn)

Hệ thống sẽ tự **group** theo `chapter` để tạo mục lục trái, và dùng `topic` làm tiêu đề bài.

