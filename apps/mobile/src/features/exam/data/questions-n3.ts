import type { ExamQuestion } from "@ie307/contracts";

export const QUESTIONS_N3: ExamQuestion[] = [
  // ── 文字・語彙 ────────────────────────────────────────────────────────
  {
    id: "n3-v-01",
    level: "N3",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "みんなで 話し合って、やっと 問題が 【解決】した。",
    furigana: "みんなで はなしあって、やっと もんだいが かいけつした。",
    options: ["かいけつ", "かいせつ", "けってい", "けっか"],
    correctIndex: 0,
    explanationVi:
      "「解決」(かいけつ) nghĩa là giải quyết (vấn đề). 「解説」(かいせつ) là giải thích/bình luận.",
    explanationEn:
      "「解決」(かいけつ) means resolution/solving a problem. 「解説」(かいせつ) means commentary/explanation.",
  },
  {
    id: "n3-v-02",
    level: "N3",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "この ニュースは 多くの 人の 生活に 大きな 【影響】を 与えた。",
    furigana:
      "この にゅーすは おおくの ひとの せいかつに おおきな えいきょうを あたえた。",
    options: ["えいぎょう", "えいきょう", "けんきょう", "きょういく"],
    correctIndex: 1,
    explanationVi:
      "「影響」(えいきょう) nghĩa là ảnh hưởng. Tránh nhầm với 「営業」(えいぎょう: kinh doanh).",
    explanationEn:
      "「影響」(えいきょう) means influence/impact. Do not confuse with 「営業」(business operations).",
  },
  {
    id: "n3-v-03",
    level: "N3",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt:
      "出発する 前に、パスポートが あるか どうか もう一度（　）ください。",
    furigana:
      "しゅっぱつする まえに、ぱすぽーとが あるか どうか もういちど かくにんして ください。",
    options: ["確認して", "決定して", "連絡して", "説明して"],
    correctIndex: 0,
    explanationVi:
      "「確認する」(かくにんする: xác nhận, kiểm tra lại) là động từ tự nhiên nhất trước khi khởi hành để xem có hộ chiếu không.",
    explanationEn:
      "「確認する」 (to confirm/check) fits checking whether you have your passport before departing.",
  },
  {
    id: "n3-v-04",
    level: "N3",
    section: "vocab",
    paperLabel: "JLPT 07/2024",
    prompt: "かれは とても 【正直】な 人だから、うそを つかない。",
    furigana: "かれは とても しょうじきな ひとだから、うそを つかない。",
    options: ["せいじつ", "しょうじき", "しんせつ", "まじめ"],
    correctIndex: 1,
    explanationVi:
      "「正直」(しょうじき) là tính từ đuôi な nghĩa là trung thực, thật thà (không nói dối).",
    explanationEn:
      "「正直」(しょうじき) means honest/frank — someone who does not tell lies.",
  },

  // ── 文法 ──────────────────────────────────────────────────────────────
  {
    id: "n3-g-01",
    level: "N3",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "毎日 少しずつ 練習した（　）、日本語が 上手に なりました。",
    furigana:
      "まいにち すこしずつ れんしゅうした おかげで、にほんごが じょうずに なりました。",
    options: ["せいで", "おかげで", "くせに", "かわりに"],
    correctIndex: 1,
    explanationVi:
      "「〜おかげで」 (nhờ vào...) dùng cho nguyên nhân dẫn đến kết quả tích cực. 「〜せいで」 dùng cho kết quả tiêu cực (tại vì).",
    explanationEn:
      "「〜おかげで」 ('thanks to...') expresses a cause with a positive outcome, unlike 「〜せいで」 (negative blame).",
  },
  {
    id: "n3-g-02",
    level: "N3",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "高い 店なら、必ずしも おいしい（　）。",
    furigana: "たかい みせなら、かならずしも おいしい わけではない。",
    options: ["わけではない", "はずがない", "にちがいない", "しかない"],
    correctIndex: 0,
    explanationVi:
      "「必ずしも〜わけではない」 là cặp phủ định bộ phận kinh điển của N3: 'không hẳn cứ quán đắt là ngon'.",
    explanationEn:
      "「必ずしも〜わけではない」 means 'not necessarily': an expensive restaurant is not necessarily delicious.",
  },
  {
    id: "n3-g-03",
    level: "N3",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "熱い（　）、この ラーメンを 食べて ください。",
    furigana: "あつい うちに、この らーめんを たべて ください。",
    options: ["あいだ", "うちに", "とたんに", "まま"],
    correctIndex: 1,
    explanationVi:
      "「〜うちに」 nghĩa là 'tranh thủ lúc còn... (trước khi trạng thái thay đổi)': Hãy ăn bát ramen này khi nó còn nóng.",
    explanationEn:
      "「〜うちに」 means 'while a state still holds before it changes': please eat this ramen while it is still hot.",
  },
  {
    id: "n3-g-04",
    level: "N3",
    section: "grammar",
    paperLabel: "JLPT 07/2024",
    prompt: "国（　）、あいさつの 仕方や マナーが ちがいます。",
    furigana: "くにに よって、あいさつの しかたや まなーが ちがいます。",
    options: ["について", "に対して", "によって", "にとって"],
    correctIndex: 2,
    explanationVi:
      "「N + によって」 diễn tả sự khác biệt tùy theo từng đối tượng: 'Tùy theo mỗi quốc gia mà cách chào hỏi và phép lịch sự khác nhau'.",
    explanationEn:
      "「N によって」 means 'depending on N': greetings and manners differ depending on the country.",
  },

  // ── 読解 ──────────────────────────────────────────────────────────────
  {
    id: "n3-r-01",
    level: "N3",
    section: "reading",
    paperLabel: "JLPT 07/2023",
    passage:
      "【社員のみなさまへ】\n来週の 月曜日から、オフィスの ごみの 分別ルールが 変わります。これまで プラスチックごみと 燃えるごみは 一緒の 箱に 入れて いましたが、環境保護のため、今後は 別々の 箱に 捨てて ください。なお、ペットボトルは ふたと ラベルを はずし、中を 軽く 洗ってから 入れるように お願いします。",
    prompt: "ペットボトルを 捨てる とき、しなければ ならない ことは 何ですか。",
    furigana:
      "ぺっとぼとるを すてる とき、しなければ ならない ことは なんですか。",
    options: [
      "燃えるごみと 一緒に 入れる",
      "ふたと ラベルを つけたまま 捨てる",
      "ふたと ラベルを はずして 中を 洗う",
      "プラスチックごみと 同じ 箱に 入れる",
    ],
    correctIndex: 2,
    explanationVi:
      "Câu cuối thông báo ghi rõ: với chai nhựa (ペットボトル), cần tháo nắp và nhãn rồi rửa sơ bên trong (ふたと ラベルを はずし、中を 軽く 洗ってから).",
    explanationEn:
      "The memo instructs removing the cap and label and lightly rinsing PET bottles before discarding them.",
  },
  {
    id: "n3-r-02",
    level: "N3",
    section: "reading",
    paperLabel: "JLPT 12/2023",
    passage:
      "最近、スマートフォンで ニュースを 読む 人が 増えている。いつでも どこでも 最新の 情報を 知ることが できて 便利だが、短い 見出しだけを 見て 内容まで よく 読まない ことも 多いという。大切な ニュースに ついては、時間を かけて じっくり 記事を 読み、自分の 意見を 持つことが 重要だ。",
    prompt: "筆者が 一番 言いたい ことは 何ですか。",
    furigana: "ひっしゃが いちばん いいたい ことは なんですか。",
    options: [
      "スマートフォンで ニュースを 読まない ほうが いい",
      "見出しだけを 見るのは 時間が かからず よい",
      "大切な ニュースは 内容を よく 読んで 考えるべきだ",
      "新聞より スマートフォンの ほうが 正確だ",
    ],
    correctIndex: 2,
    explanationVi:
      "Câu cuối chốt luận điểm tác giả (重要だ): Với tin quan trọng, cần dành thời gian đọc kỹ nội dung và có quan điểm riêng.",
    explanationEn:
      "The author's main point is that for important news, we should read the full article carefully and form our own opinion.",
  },
  {
    id: "n3-r-03",
    level: "N3",
    section: "reading",
    paperLabel: "JLPT 07/2024",
    passage:
      "【返品・交換について】\nお買い上げから 7日以内であれば、未使用の 商品に 限り 返品または 交換を 承ります。その際、必ず レシートを お持ち ください。ただし、セール品および 食品の 返品は お受け できません。",
    prompt: "返品できる のは どれですか。",
    furigana: "へんぴんできる のは どれですか。",
    options: [
      "3日前に 買った 未使用の セール品の シャツ",
      "5日前に 買った 未使用の 通常価格の かばん（レシートあり）",
      "10日前に 買った 未使用の くつ（レシートあり）",
      "きのう 買った 未開封の お菓子（レシートあり）",
    ],
    correctIndex: 1,
    explanationVi:
      "Điều kiện đổi trả: trong vòng 7 ngày, chưa sử dụng, có hóa đơn, KHÔNG áp dụng cho hàng sale và thực phẩm. Chỉ phương án B thỏa mãn đủ.",
    explanationEn:
      "Returns require: within 7 days, unused, with receipt, and excluding sale items and food. Only option B meets all criteria.",
  },

  // ── 聴解 ──────────────────────────────────────────────────────────────
  {
    id: "n3-l-01",
    level: "N3",
    section: "listening",
    paperLabel: "JLPT 07/2023",
    audioText:
      "おとこの ひと：すみません、ぶちょう。あしたの プレゼンの しりょう、できたので チェックして いただけますか。\nおんなの ひと：ありがとう。いま すぐ 見たいんだけど、これから かいぎが あるの。4じごろ せきに もどるから、その ときに みて おくわね。つくえの うえに おいて おいて。",
    passage:
      "男：すみません、部長。明日のプレゼンの資料、できたのでチェックしていただけますか。\n女：ありがとう。今すぐ見たいんだけど、これから会議があるの。4時ごろ席に戻るから、そのときに見ておくわね。机の上に置いておいて。",
    prompt: "おとこの ひとは これから なにを しますか。",
    furigana: "おとこの ひとは これから なにを しますか。",
    options: [
      "ぶちょうの つくえに しりょうを おく",
      "4じまで ぶちょうの まえで まつ",
      "しりょうを なおしに いく",
      "いっしょに かいぎに でる",
    ],
    correctIndex: 0,
    explanationVi:
      "Trưởng phòng sắp họp nên dặn đặt tài liệu lên bàn (つくえの うえに おいて おいて), khoảng 4 giờ quay lại sẽ xem.",
    explanationEn:
      "The manager has a meeting now and asks him to leave the materials on her desk (机の上に置いておいて).",
  },
  {
    id: "n3-l-02",
    level: "N3",
    section: "listening",
    paperLabel: "JLPT 12/2023",
    audioText:
      "アナウンス：まもなく 2ばんせんに とうきょうゆき きゅうこうが まいります。この でんしゃは つぎの みなみえきには とまりませんので、ご注意 ください。みなみえきへ おいで の かたは、3ばんせんの ふつうでんしゃを ごりよう ください。",
    passage:
      "アナウンス：まもなく2番線に東京行き急行がまいります。この電車は次の南駅には止まりませんので、ご注意ください。南駅へおいでの方は、3番線の普通電車をご利用ください。",
    prompt: "みなみえきに いきたい ひとは どの でんしゃに のりますか。",
    furigana: "みなみえきに いきたい ひとは どの でんしゃに のりますか。",
    options: [
      "2ばんせんの きゅうこう",
      "2ばんせんの ふつうでんしゃ",
      "3ばんせんの ふつうでんしゃ",
      "3ばんせんの きゅうこう",
    ],
    correctIndex: 2,
    explanationVi:
      "Tàu tốc hành ở đường ray số 2 không dừng ở ga Minami; hành khách đi ga Minami được thông báo đi tàu thường ở đường ray số 3 (3ばんせんの ふつうでんしゃ).",
    explanationEn:
      "The express on Track 2 skips Minami Station; passengers for Minami should take the local train on Track 3.",
  },
  {
    id: "n3-l-03",
    level: "N3",
    section: "listening",
    paperLabel: "JLPT 07/2024",
    audioText:
      "おんなの ひと：こんしゅうまつの ハイキング、さんかしゃが おもったより ふえて、15にんに なったんだって。\nおとこの ひと：へえ、にぎやかに なりそうだね。じゃあ、よやくして あった レストラン、せきを ふやして もらわないと。ぼくが いまから でんわして みるよ。",
    passage:
      "女：今週末のハイキング、参加者が思ったより増えて、15人になったんだって。\n男：へえ、にぎやかになりそうだね。じゃあ、予約してあったレストラン、席を増やしてもらわないと。僕が今から電話してみるよ。",
    prompt: "おとこの ひとは いまから なにを しますか。",
    furigana: "おとこの ひとは いまから なにを しますか。",
    options: [
      "さんかしゃに れんらくする",
      "レストランに でんわして せきを ふやす",
      "ハイキングの コースを かえる",
      "べつの レストランを さがす",
    ],
    correctIndex: 1,
    explanationVi:
      "Số người tham gia tăng lên 15 nên anh ấy bảo sẽ gọi điện cho nhà hàng đã đặt để xin thêm chỗ (レストラン、せきを ふやして もらわないと。ぼくが いまから でんわして みるよ).",
    explanationEn:
      "Since participants grew to 15, the man says he will call the reserved restaurant to add more seats.",
  },
];
