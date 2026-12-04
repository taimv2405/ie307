# Luồng ứng dụng và phân công

Schema: [`database.sql`](../database.sql)

## Luồng

1. Chụp ảnh → OCR → user sửa văn bản → tách câu → lưu.
2. Đọc văn bản, chạm vào một từ.
3. App nhận diện dạng gốc, phrasal verb / idiom (kể cả bị tách: "looked it up"), nghĩa đúng trong câu.
4. Hiện nghĩa và phát âm; user có thể chọn nghĩa khác.
5. Lưu: mỗi thẻ là một nghĩa. Lưu lại nghĩa đã có thẻ từ câu khác thì thẻ có thêm ngữ cảnh.
6. Ôn: mặt trước là một câu ngẫu nhiên của thẻ có highlight từ, mặt sau là dạng gốc, nghĩa, phát âm. Có nhắc ôn.

Điểm khác biệt: học từ trong văn bản thật user gặp, đúng nghĩa trong câu, ôn lại bằng chính các câu đó.

## Phân công

**Việc nền (làm trước):** kết nối API với DB, migration từ `database.sql`, seed dữ liệu mẫu.

**Người 1 — Nhập văn bản, đăng nhập:** bước 1–2, danh sách / xoá văn bản, đăng nhập.
Giao cho người 3: khi user chạm từ, truyền câu và vị trí từ.

**Người 2 — Ôn tập:** bước 6, danh sách thẻ, nhắc ôn, ôn offline.
Dùng mock data ghi thẳng vào các bảng thật để không phải sửa khi có dữ liệu thật.

**Người 3 — Nhận diện, lưu từ:** bước 3–5.

Mỗi người tự test và xử lý loading / lỗi / offline cho phần mình.

## Để sau

Release build, trạng thái từ trong văn bản (mới / đang học / đã biết), realtime (chưa có tính năng cần).
