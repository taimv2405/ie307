# Danh từ cho game nối từ

`nouns.txt.br` lấy từ [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) của EDRDG, giấy phép [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), qua bản JSON của [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) 3.6.2 (21/12/2026). Giấy phép bắt buộc ghi nguồn, nên đừng xoá dòng ghi nguồn trong bảng chọn game của app.

Muốn cập nhật thì tải `jmdict-eng-*.json.zip` ở trang release của jmdict-simplified, giải nén rồi chạy:

```bash
node apps/api/src/games/data/build-nouns.mjs duong-dan/jmdict-eng-3.6.2.json
```

Mỗi dòng là một từ, các cột cách nhau bằng tab: cách đọc bằng hiragana, cách đọc gốc nếu là katakana, cách viết thường gặp, `1` nếu là từ thông dụng, nghĩa tiếng Anh, các cách viết khác.
