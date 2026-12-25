import type { ExamQuestion } from "@ie307/contracts";

export const QUESTIONS_N2: ExamQuestion[] = [
  // ── 文字・語彙 ────────────────────────────────────────────────────────
  {
    id: "n2-v-01",
    level: "N2",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt:
      "プロジェクトの 全体の 状況を 正確に 【把握】しておく 必要が ある。",
    furigana:
      "ぷろじぇくとの ぜんたいの じょうきょうを せいかくに はあくしておく ひつようが ある。",
    options: ["はあく", "はいち", "はっき", "はんだん"],
    correctIndex: 0,
    explanationVi:
      "「把握」(はあく) nghĩa là nắm bắt chính xác (tình hình, thực trạng). Từ vựng tần suất cực cao ở JLPT N2.",
    explanationEn:
      "「把握」(はあく) means to grasp or understand thoroughly — a high-frequency JLPT N2 vocabulary item.",
  },
  {
    id: "n2-v-02",
    level: "N2",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt:
      "ご提案いただいた 内容に ついて、社内で 慎重に 【検討】いたします。",
    furigana:
      "ごていあんいただいた ないように ついて、しゃないで しんちょうに けんとういたします。",
    options: ["けんとう", "けんさく", "けんさ", "けんせつ"],
    correctIndex: 0,
    explanationVi:
      "「検討」(けんとう) nghĩa là xem xét, cân nhắc kỹ lưỡng (đề xuất, phương án).",
    explanationEn:
      "「検討」(けんとう) means to examine/consider carefully, commonly used in Japanese business communication.",
  },
  {
    id: "n2-v-03",
    level: "N2",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt: "周囲の 住民への 【配慮】を 忘れずに 工事を 進めて ほしい。",
    furigana:
      "しゅういの じゅうみんへの はいりょを わすれずに こうじを すすめて ほしい。",
    options: ["はいりょ", "はいふ", "はいけい", "はいし"],
    correctIndex: 0,
    explanationVi:
      "「配慮」(はいりょ) nghĩa là sự quan tâm, để ý chu đáo tới người khác (cư dân xung quanh).",
    explanationEn:
      "「配慮」(はいりょ) means consideration/thoughtfulness toward others (such as nearby residents).",
  },
  {
    id: "n2-v-04",
    level: "N2",
    section: "vocab",
    paperLabel: "JLPT 07/2024",
    prompt:
      "安全管理を（　）ことで、工場での 事故を ゼロに することが できた。",
    furigana:
      "あんぜんかんりを てっていする ことで、こうじょうでの じこを ぜろに することが できた。",
    options: ["徹底する", "強調する", "延長する", "維持する"],
    correctIndex: 0,
    explanationVi:
      "「徹底する」(てっていする: thực hiện triệt để) rất hay đi với 「安全管理」「衛生管理」trong đề JLPT N2.",
    explanationEn:
      "「徹底する」 (to enforce thoroughly) naturally collocates with 安全管理 (safety management).",
  },

  // ── 文法 ──────────────────────────────────────────────────────────────
  {
    id: "n2-g-01",
    level: "N2",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "激しい 雨が 降っていた（　）、試合は 予定どおり 行われた。",
    furigana:
      "はげしい あめが ふっていた にもかかわらず、しあいは よていどおり おこなわれた。",
    options: ["にもかかわらず", "にしたがって", "をはじめとして", "をもとに"],
    correctIndex: 0,
    explanationVi:
      "「〜にもかかわらず」 nghĩa là 'mặc dù / bất chấp...': Mặc dù mưa rất to nhưng trận đấu vẫn diễn ra đúng kế hoạch.",
    explanationEn:
      "「〜にもかかわらず」 means 'despite / in spite of': despite the heavy rain, the match took place as scheduled.",
  },
  {
    id: "n2-g-02",
    level: "N2",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "料理の 腕（　）、彼に かなう 人は この 店には いない。",
    furigana:
      "りょうりの うでに かけては、かれに かなう ひとは この みせには いない。",
    options: ["にかけては", "に際して", "に反して", "に先立って"],
    correctIndex: 0,
    explanationVi:
      "「N + にかけては」 nghĩa là 'nói về lĩnh vực/năng lực N thì (không ai sánh bằng)', luôn đi kèm vế sau mang nghĩa khen ngợi vượt trội.",
    explanationEn:
      "「N にかけては」 means 'when it comes to N (no one beats them)', paired with strong praise.",
  },
  {
    id: "n2-g-03",
    level: "N2",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "お客様の アンケート結果（　）、新しい サービスを 開発しました。",
    furigana:
      "おきゃくさまの あんけーとけっかを もとに、あたらしい さーびすを かいはつしました。",
    options: ["をもとに", "をめぐって", "をよそに", "を皮切りに"],
    correctIndex: 0,
    explanationVi:
      "「N + をもとに」 nghĩa là 'dựa trên nền tảng/tư liệu N': Dựa trên kết quả khảo sát khách hàng, chúng tôi đã phát triển dịch vụ mới.",
    explanationEn:
      "「N をもとに」 means 'based on N': we developed the new service based on customer survey results.",
  },
  {
    id: "n2-g-04",
    level: "N2",
    section: "grammar",
    paperLabel: "JLPT 07/2024",
    prompt: "急な 台風のため、野外イベントは 中止（　）。",
    furigana:
      "きゅうな たいふうのため、やがいいべんとは ちゅうし せざるを えなかった。",
    options: [
      "せざるを得なかった",
      "しかねなかった",
      "するわけがない",
      "するどころではない",
    ],
    correctIndex: 0,
    explanationVi:
      "「V-ざるを得ない」(する → せざるを得ない) nghĩa là 'đành phải / buộc phải làm dù không muốn': Do bão bất ngờ nên đành phải hủy sự kiện ngoài trời.",
    explanationEn:
      "「V-ざるを得ない」 (する → せざるを得ない) means 'had no choice but to': we had no choice but to cancel.",
  },

  // ── 読解 ──────────────────────────────────────────────────────────────
  {
    id: "n2-r-01",
    level: "N2",
    section: "reading",
    paperLabel: "JLPT 07/2023",
    passage:
      "近年、在宅勤務が 広がったことで、通勤時間の 削減や 仕事と 家庭の 両立が しやすくなったという 利点が 挙げられる。一方で、同僚との 何気ない 雑談が 減り、新しい アイデアが 生まれにくくなったと 指摘する 声も 少なくない。効率だけを 追求するのではなく、対面での 交流の 価値も 見直す 時期に 来ているのではないか。",
    prompt: "この 文章で 筆者が 述べている ことに 合っている ものは どれか。",
    furigana:
      "この ぶんしょうで ひっしゃが のべている ことに あっている ものは どれか。",
    options: [
      "在宅勤務は 利点より 欠点の ほうが 大きいので やめるべきだ",
      "効率だけでなく、対面コミュニケーションの 価値も 見直す 必要がある",
      "在宅勤務を すると 同僚との 雑談が 増えて 集中できない",
      "通勤時間を 増やすことが アイデアを 生む 唯一の 方法だ",
    ],
    correctIndex: 1,
    explanationVi:
      "Câu kết bài nêu rõ quan điểm: Không chỉ chạy theo hiệu suất mà đã đến lúc xem xét lại giá trị của giao tiếp trực tiếp (対面での 交流の 価値も 見直す).",
    explanationEn:
      "The author concludes that rather than chasing efficiency alone, it is time to re-evaluate the value of face-to-face interaction.",
  },
  {
    id: "n2-r-02",
    level: "N2",
    section: "reading",
    paperLabel: "JLPT 12/2023",
    passage:
      "件名：サーバーメンテナンスに伴う サービス一時停止の ご案内\n平素は 当社サービスを ご利用いただき 誠に ありがとうございます。\nシステム更新のため、11月20日（水）午前1時〜午前4時の 間、全機能を 停止いたします。メンテナンス開始前に 作業中の データは 必ず 保存して おいて ください。なお、作業状況により 終了時刻が 前後する 場合が ございます。",
    prompt: "この 案内で 利用者に 注意して いる ことは 何ですか。",
    furigana:
      "この あんないで りようしゃに ちゅういして いる ことは なんですか。",
    options: [
      "11月20日は 終日 サービスが 使えない",
      "メンテナンス開始前に 作業中の データを 保存すること",
      "午前4時ちょうどに 必ず メンテナンスが 終わること",
      "メンテナンス中も 一部の 機能は 利用できること",
    ],
    correctIndex: 1,
    explanationVi:
      "Thông báo nhắc người dùng nhất định phải lưu dữ liệu đang làm việc trước khi bảo trì bắt đầu (作業中の データは 必ず 保存して おいて ください).",
    explanationEn:
      "Users are reminded to save any in-progress data before the 1:00–4:00 AM maintenance window starts.",
  },

  // ── 聴解 ──────────────────────────────────────────────────────────────
  {
    id: "n2-l-01",
    level: "N2",
    section: "listening",
    paperLabel: "JLPT 07/2023",
    audioText:
      "おんなの ひと：あたらしい パンフレットの デザイン案、3つ できました。\nおとこの ひと：どれどれ。A案は しゃしんが 大きくて 目を ひくけど、文字が ちょっと 小さくて 読みにくいね。B案は 見やすいけど、少し 地味かな。C案は 色づかいも 明るくて、情報も すっきり まとまってるね。これで いこうか。\nおんなの ひと：はい、では C案で 印刷の 準備を 進めます。",
    passage:
      "女：新しいパンフレットのデザイン案、3つできました。\n男：どれどれ。A案は写真が大きくて目をひくけど、文字がちょっと小さくて読みにくいね。B案は読みやすいけど、少し地味かな。C案は色づかいも明るくて、情報もすっきりまとまってるね。これでいこうか。\n女：はい、ではC案で印刷の準備を進めます。",
    prompt: "どの デザイン案に 決まりましたか。",
    furigana: "どの でざいんあんに きまりましたか。",
    options: [
      "写真が 大きい A案",
      "シンプルな B案",
      "明るくて すっきりした C案",
      "もう一度 作り直す",
    ],
    correctIndex: 2,
    explanationVi:
      "A chữ hơi nhỏ, B hơi đơn điệu, còn C màu sắc tươi sáng và bố cục thông tin gọn gàng → chốt chọn phương án C (C案).",
    explanationEn:
      "Design A has small text and B is too plain; they choose Design C for its bright colors and clean layout.",
  },
  {
    id: "n2-l-02",
    level: "N2",
    section: "listening",
    paperLabel: "JLPT 12/2023",
    audioText:
      "アナウンス：本日 ご来場の みなさまに ご案内 申し上げます。講演会の 開始時刻は 2時と なっておりますが、講師の 交通機関の 遅れに より、開始を 15分 遅らせて 2時15分より 開始いたします。なお、終了予定時刻は 変更 ございません。",
    passage:
      "アナウンス：本日ご来場のみなさまにご案内申し上げます。講演会の開始時刻は2時となっておりますが、講師の交通機関の遅れにより、開始を15分遅らせて2時15分より開始いたします。なお、終了予定時刻は変更ございません。",
    prompt: "講演会は 何時に 始まりますか。",
    furigana: "こうえんかいは なんじに はじまりますか。",
    options: ["1時45分", "2時", "2時15分", "2時30分"],
    correctIndex: 2,
    explanationVi:
      "Do diễn giả bị trễ phương tiện giao thông nên buổi thuyết trình lùi 15 phút, bắt đầu lúc 2 giờ 15 phút (2時15分).",
    explanationEn:
      "Due to the speaker's transit delay, the lecture is postponed by 15 minutes and will start at 2:15.",
  },
];
