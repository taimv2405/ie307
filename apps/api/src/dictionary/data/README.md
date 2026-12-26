# Từ điển cho phần tra từ trong chat

`words.txt.br` gộp các nguồn sau:

- **Từ, cách đọc, nghĩa tiếng Anh:** [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) của EDRDG, giấy phép [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), qua bản JSON của [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) 3.6.2 (21/12/2026).
- **Cấp JLPT:** [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks), giấy phép MIT, © 2020 Jamie Sinclair, dữ liệu gốc của [tanos.co.uk](http://www.tanos.co.uk/jlpt/).
- **Nghĩa tiếng Việt:** `meanings-vi.tsv` do nhóm viết, mỗi dòng là từ, cách đọc và nghĩa, cách nhau bằng tab. Thêm nghĩa tiếng Anh ở cột thứ tư khi JMdict không có từ đó, hoặc khi có hai từ viết và đọc giống nhau (まく là rải hoặc gieo). Toàn bộ từ N5 đến N3 đã có nghĩa tiếng Việt.
- **Họ người Nhật:** `surnames.txt` do nhóm viết, mỗi dòng là họ, cách đọc và cách viết Latin. JMdict không có tên người.

Giấy phép bắt buộc ghi nguồn, nên đừng xoá dòng ghi nguồn trong bảng tra từ và mục "Nguồn hình" của app.

Sửa nghĩa tiếng Việt xong, hoặc muốn cập nhật từ điển, thì tải `jmdict-eng-*.json.zip` ở trang release của jmdict-simplified và năm file `n1.csv` đến `n5.csv` trong thư mục `src` của open-anki-jlpt-decks, giải nén rồi chạy (mất khoảng 1 phút):

```bash
node apps/api/src/dictionary/data/build-words.mjs duong-dan/jmdict-eng-3.6.2.json thu-muc-chua-csv
```
