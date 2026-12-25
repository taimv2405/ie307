# Danh từ cho game nối từ

`nouns.txt.br` lấy từ [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) của EDRDG, giấy phép [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html), qua bản JSON của [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) 3.6.2 (21/12/2026). Giấy phép bắt buộc ghi nguồn, nên đừng xoá dòng ghi nguồn trong bảng chọn game của app.

Muốn cập nhật thì tải `jmdict-eng-*.json.zip` ở trang release của jmdict-simplified, giải nén rồi chạy:

```bash
node apps/api/src/games/data/build-nouns.mjs duong-dan/jmdict-eng-3.6.2.json
```

Mỗi dòng là một từ, các cột cách nhau bằng tab: cách đọc bằng hiragana, cách đọc gốc nếu là katakana, cách viết thường gặp, `1` nếu là từ thông dụng, nghĩa tiếng Anh, các cách viết khác.

# Từ và chữ cho game Phiến đá hai thứ tiếng

- `stones-words.tsv`: từ hai chữ Hán được chọn và dịch bằng tay. Các cột cách nhau bằng tab: từ, âm Hán Việt, cách đọc của từng chữ, nghĩa tiếng Việt, nghĩa tiếng Anh, ghi chú nếu nghĩa tiếng Nhật khác từ Hán Việt.
- `stones-kanji.tsv`: chữ được khắc trên các viên đá, chỉ lấy chữ học ở tiểu học và có một âm on rõ ràng. Các cột: chữ, âm Hán Việt, âm on, `*` nếu KANJIDIC2 còn ghi âm Hán Việt khác nhưng hiếm hoặc là âm Nôm.
- `stones.json.br`: file mà API đọc, do script tạo ra từ hai file trên và [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) của EDRDG, giấy phép [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html). Đừng xoá tên KANJIDIC2 trong dòng ghi nguồn của app.

Sửa một trong hai file `.tsv` xong thì tải [`kanjidic2.xml.gz`](https://www.edrdg.org/kanjidic/kanjidic2.xml.gz) rồi chạy:

```bash
node apps/api/src/games/data/build-stones.mjs duong-dan/kanjidic2.xml.gz
```

Script kiểm tra âm Hán Việt, âm on, độ chính xác của từng quy luật, rồi ghép sẵn các ván: 3 từ khoá, mỗi từ 5 viên đá và ít nhất 6 từ cho vòng cuối. `stones-data.spec.ts` kiểm tra lại từng ván.
