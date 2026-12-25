import type { ExamQuestion } from "@ie307/contracts";

export const QUESTIONS_N1: ExamQuestion[] = [
  // ── 文字・語彙 ────────────────────────────────────────────────────────
  {
    id: "n1-v-01",
    level: "N1",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "この 報告書は、国内外の 最新の 研究事例を ほぼ 【網羅】している。",
    furigana:
      "この ほうこくしょは、こくないがいの さいしんの けんきゅうじれいを ほぼ もうらしている。",
    options: ["もうら", "あみら", "もうらく", "もうり"],
    correctIndex: 0,
    explanationVi:
      "「網羅」(もうら) nghĩa là bao quát đầy đủ, không bỏ sót (toàn bộ các nghiên cứu trong và ngoài nước).",
    explanationEn:
      "「網羅」(もうら) means to cover comprehensively without omission.",
  },
  {
    id: "n1-v-02",
    level: "N1",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "度重なる 説明会に より、住民の 不安は ようやく 【払拭】された。",
    furigana:
      "たびかさなる せつめいかいに より、じゅうみんの ふあんは ようやく ふっしょくされた。",
    options: ["ふっしょく", "はいしょく", "ふしょく", "はっしょく"],
    correctIndex: 0,
    explanationVi:
      "「払拭」(ふっしょく) nghĩa là xóa tan hoàn toàn (nỗi lo âu, nghi ngờ, ấn tượng xấu).",
    explanationEn:
      "「払拭」(ふっしょく) means to wipe out or dispel completely (anxiety, doubts, stigma).",
  },
  {
    id: "n1-v-03",
    level: "N1",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt: "品質に 関しては 一切 【妥協】しないのが、わが社の 方針だ。",
    furigana:
      "ひんしつに かんしては いっさい だきょうしないのが、わがしゃの ほうしんだ。",
    options: ["だきょう", "たきょう", "だこう", "じゅきょう"],
    correctIndex: 0,
    explanationVi:
      "「妥協」(だきょう) nghĩa là thỏa hiệp, nhân nhượng. 「一切妥協しない」= hoàn toàn không thỏa hiệp về chất lượng.",
    explanationEn:
      "「妥協」(だきょう) means compromise. 「一切妥協しない」 = never compromise on quality.",
  },
  {
    id: "n1-v-04",
    level: "N1",
    section: "vocab",
    paperLabel: "JLPT 07/2024",
    prompt: "対策を 講じた 結果、二酸化炭素の 排出量に（　）減少が 見られた。",
    furigana:
      "たいさくを こうじた けっか、にさんかたんその はいしゅつりょうに けんちょな げんしょうが みられた。",
    options: ["顕著な", "曖昧な", "安易な", "些細な"],
    correctIndex: 0,
    explanationVi:
      "「顕著な」(けんちょな: rõ rệt, nổi bật) kết hợp chuẩn với 「減少/増加/傾向」trong văn viết N1.",
    explanationEn:
      "「顕著な」 (remarkable/marked) collocates naturally with 減少 (a marked decrease).",
  },

  // ── 文法 ──────────────────────────────────────────────────────────────
  {
    id: "n1-g-01",
    level: "N1",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "原材料費の 高騰により、製品の 値上げ（　）。",
    furigana:
      "げんざいりょうひの こうとうにより、せいひんの ねあげを よぎなくされた。",
    options: [
      "を余儀なくされた",
      "にかたくない",
      "にたえない",
      "をものともせず",
    ],
    correctIndex: 0,
    explanationVi:
      "「N + を余儀なくされる」 (buộc phải làm N do hoàn cảnh bất khả kháng) là ngữ pháp đặc trưng kinh điển của JLPT N1.",
    explanationEn:
      "「N を余儀なくされる」 means 'to be forced to do N due to unavoidable circumstances'.",
  },
  {
    id: "n1-g-02",
    level: "N1",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "長い 歴史を 持つ この 町（　）の 落ち着いた 雰囲気が 魅力だ。",
    furigana:
      "ながい れきしを もつ この まち ならではの おちついた ふんいきが みりょくだ。",
    options: ["ならでは", "なりとも", "ごとき", "ずくめ"],
    correctIndex: 0,
    explanationVi:
      "「N + ならではの」 nghĩa là 'đặc trưng chỉ riêng N mới có': bầu không khí trầm lắng chỉ thị trấn cổ này mới có.",
    explanationEn:
      "「N ならではの」 means 'unique to N / possible only with N'.",
  },
  {
    id: "n1-g-03",
    level: "N1",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt:
      "どれほど 優秀な 専門家（　）、未来を 完全に 予測することは できない。",
    furigana:
      "どれほど ゆうしゅうな せんもんか といえども、みらいを かんぜんに よそくすることは できない。",
    options: ["といえども", "とあって", "ときたら", "とばかりに"],
    correctIndex: 0,
    explanationVi:
      "「N + といえども」 nghĩa là 'dù là N đi chăng nữa cũng...': Dù là chuyên gia xuất sắc đến đâu cũng không thể dự đoán hoàn toàn tương lai.",
    explanationEn:
      "「N といえども」 means 'even if / even though (one is N)': even the most brilliant expert cannot fully predict the future.",
  },
  {
    id: "n1-g-04",
    level: "N1",
    section: "grammar",
    paperLabel: "JLPT 07/2024",
    prompt:
      "その 美術館は 建築の 外観から 照明の 細部（　）、徹底的に 計算されている。",
    furigana:
      "その びじゅつかんは けんちくの がいかんから しょうめいの さいぶに いたるまで、てっていてきに けいさんされている。",
    options: ["に至るまで", "を皮切りに", "にかこつけて", "をよそに"],
    correctIndex: 0,
    explanationVi:
      "「Aから Bに至るまで」 nghĩa là 'từ A cho đến tận chi tiết nhỏ như B': Từ ngoại thất kiến trúc cho đến từng chi tiết ánh sáng đều được tính toán kỹ lưỡng.",
    explanationEn:
      "「Aから Bに至るまで」 means 'from A all the way down to B', emphasizing thoroughness.",
  },

  // ── 読解 ──────────────────────────────────────────────────────────────
  {
    id: "n1-r-01",
    level: "N1",
    section: "reading",
    paperLabel: "JLPT 07/2023",
    passage:
      "翻訳とは、単に ある 言語の 単語を 別の 言語に 置き換える 作業ではない。言葉の 背後には、その 社会が 培ってきた 歴史や 価値観が 息づいている。したがって、直訳が どれほど 文法的に 正確であっても、読み手の 文化的文脈に 響かなければ、本来の 意味を 伝えたとは 言いがたい。",
    prompt: "筆者の 考えに 最も 近い ものは どれか。",
    furigana: "ひっしゃの かんがえに もっとも ちかい ものは どれか。",
    options: [
      "文法的に 正確な 直訳こそが 最も 優れた 翻訳である",
      "翻訳では 言葉の 背景にある 文化や 読み手の 文脈も 踏まえる 必要が ある",
      "異なる 文化の 間では 翻訳によって 意味を 伝えることは 不可能だ",
      "翻訳者は 歴史や 価値観を 無視して 単語だけを 置き換えるべきだ",
    ],
    correctIndex: 1,
    explanationVi:
      "Tác giả nhấn mạnh dịch thuật không chỉ đổi từng từ hay dịch sát nghĩa đúng ngữ pháp, mà phải truyền tải được bối cảnh văn hóa và giá trị đằng sau ngôn ngữ tới người đọc.",
    explanationEn:
      "The author argues that true translation goes beyond grammatically accurate literal rendering and must resonate with cultural context.",
  },
  {
    id: "n1-r-02",
    level: "N1",
    section: "reading",
    paperLabel: "JLPT 12/2023",
    passage:
      "科学技術の 進歩は、かつて 予測不能だった 自然現象の 解明を 可能にした。しかし、情報が 精緻化すれば するほど、私たちは 「確実な 答え」を 過度に 求める 傾向が 強まる。本来、不確実性を 受け入れ、状況に 応じて 柔軟に 判断を 修正する 姿勢こそが、現代社会に おける 知的成熟では ないだろうか。",
    prompt: "筆者が 現代社会に 必要だと 考える 姿勢は どれか。",
    furigana:
      "ひっしゃが げんだいしゃかいに ひつようだと かんがえる しせいは どれか。",
    options: [
      "常に 100% 確実な 答えだけを 追い求めること",
      "不確実性を 受け入れ、状況に 応じて 柔軟に 判断を 見直すこと",
      "科学技術による 情報収集を やめること",
      "一度 下した 判断を 決して 変えないこと",
    ],
    correctIndex: 1,
    explanationVi:
      "Câu cuối dùng cấu trúc nhấn mạnh 「〜こそが〜ではないだろうか」: Chấp nhận sự bất định và linh hoạt điều chỉnh phán đoán theo tình huống mới là sự trưởng thành trí tuệ cần thiết.",
    explanationEn:
      "The author highlights accepting uncertainty and flexibly revising one's judgment according to the situation.",
  },

  // ── 聴解 ──────────────────────────────────────────────────────────────
  {
    id: "n1-l-01",
    level: "N1",
    section: "listening",
    paperLabel: "JLPT 07/2023",
    audioText:
      "司会者：本日は 地域経済の 活性化に ついて 専門家の 佐藤先生に お話を 伺います。先生、観光客を 増やす だけでは 十分では ないのでしょうか。\n佐藤：ええ、一過性の ブームで 観光客が 急増しても、地域の 負担が 増えるだけで 持続しません。大切なのは、住民の 暮らしの 質を 守りながら、何度も 訪れたくなる 独自の 魅力を 育てることです。",
    passage:
      "司会者：本日は地域経済の活性化について専門家の佐藤先生にお話を伺います。先生、観光客を増やすだけでは十分ではないのでしょうか。\n佐藤：ええ、一過性のブームで観光客が急増しても、地域の負担が増えるだけで持続しません。大切なのは、住民の暮らしの質を守りながら、何度も訪れたくなる独自の魅力を育てることです。",
    prompt: "佐藤先生が 最も 大切だと 述べている ことは 何ですか。",
    furigana:
      "さとうせんせいが もっとも たいせつだと のべている ことは なんですか。",
    options: [
      "短期間で 観光客を 最大限に 増やすこと",
      "住民の 暮らしを 守りつつ、リピーターを 生む 独自の 魅力を 育てること",
      "観光業を やめて 別の 産業に 転換すること",
      "一過性の ブームを 次々と 作り出すこと",
    ],
    correctIndex: 1,
    explanationVi:
      "Chuyên gia Sato cho rằng cơn sốt nhất thời không bền vững; điều quan trọng là vừa bảo vệ chất lượng sống của cư dân vừa nuôi dưỡng nét hấp dẫn riêng để khách muốn quay lại nhiều lần.",
    explanationEn:
      "Sato stresses protecting residents' quality of life while cultivating unique appeal that makes visitors want to return.",
  },
  {
    id: "n1-l-02",
    level: "N1",
    section: "listening",
    paperLabel: "JLPT 12/2023",
    audioText:
      "おとこの ひと：今回の 新規事業、初期投資が かさむ うえに 回収まで 3年は かかる 見込みです。取締役会では 慎重論が 大勢を 占めました。\nおんなの ひと：なるほど。ただ、競合他社が まだ 参入していない 今こそ 商機でもあります。まずは 規模を 縮小して 試験的に 導入する 案に 練り直して みましょう。",
    passage:
      "男：今回の新規事業、初期投資がかさむうえに回収まで3年はかかる見込みです。取締役会では慎重論が大勢を占めました。\n女：なるほど。ただ、競合他社がまだ参入していない今こそ商機でもあります。まずは規模を縮小して試験的に導入する案に練り直してみましょう。",
    prompt: "二人は 今後 どうする ことにしましたか。",
    furigana: "ふたりは こんご どうする ことにしましたか。",
    options: [
      "新規事業を 完全に 中止する",
      "当初の 計画どおり 大規模に 投資する",
      "規模を 縮小した 試験導入案を 作り直す",
      "競合他社が 参入するまで 待つ",
    ],
    correctIndex: 2,
    explanationVi:
      "Hội đồng quản trị thận trọng vì vốn lớn, nhưng đây lại là cơ hội khi đối thủ chưa vào, nên họ quyết định sửa lại phương án theo hướng thu nhỏ quy mô để triển khai thử nghiệm (規模を 縮小して 試験的に 導入する 案).",
    explanationEn:
      "Rather than canceling or going full scale, they decide to revise the proposal into a smaller pilot launch.",
  },
];
