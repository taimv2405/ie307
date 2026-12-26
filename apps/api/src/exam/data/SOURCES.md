# Nguồn đề thi

API nạp mọi file `n1.json` đến `n5.json` trong thư mục này vào database mỗi lần khởi động.

| Đề                                             | Nguồn                                                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| N5                                             | Nhập bằng `apps/api/scripts/import-jlpt-level.mjs`, nguồn ghi ở đầu script                                            |
| N4, N3, N2, N1: "Đề luyện tập 1" và "2"        | AI (Claude) soạn riêng cho app theo dạng câu của JLPT, không chép đề thật                                             |
| N2: "Đề luyện tập 3" (`n2-practice-3`, 50 câu) | Chọn từ [N2 Daily](https://github.com/kylevirtuous1211/N2-daily), Apache 2.0, giấy phép ở [đây](N2-DAILY-LICENSE.txt) |

Với các câu của N2 Daily, nhóm đã bỏ furigana, đổi thứ tự đáp án và viết lại phần giải thích.

## Khi sửa hoặc thêm đề

- Đừng chạy `import-jlpt-level.mjs` cho N4 đến N1: script ghi đè cả file và làm mất các đề luyện tập.
- Chạy lại script cho N5 thì sửa lại ba câu `n5-2010:q007`, `q015`, `q018`: nguồn có hai đáp án giống nhau.
- Đề JLPT chính thức có bản quyền. Repo này công khai nên đừng chép vào.
- Sửa một câu thì giữ nguyên `id`, vì lịch sử làm bài lưu theo `id`.
- Chạy `pnpm -F api test exam` để kiểm tra cấu trúc.
