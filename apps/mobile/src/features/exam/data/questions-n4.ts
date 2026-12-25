import type { ExamQuestion } from "@ie307/contracts";

export const QUESTIONS_N4: ExamQuestion[] = [
  // ── 文字・語彙 ────────────────────────────────────────────────────────
  {
    id: "n4-v-01",
    level: "N4",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "りょこうの 【準備】は もう おわりましたか。",
    furigana: "りょこうの じゅんびは もう おわりましたか。",
    options: ["じゅんび", "しゅみ", "あんない", "けいけん"],
    correctIndex: 0,
    explanationVi:
      "「準備」(じゅんび) nghĩa là chuẩn bị. Câu dịch: Bạn đã chuẩn bị xong cho chuyến du lịch chưa?",
    explanationEn:
      "「準備」(じゅんび) means preparation. Meaning: Have you finished preparing for the trip?",
  },
  {
    id: "n4-v-02",
    level: "N4",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "きのう インターネットで ちゅうもんした くつが きょう（　）。",
    furigana:
      "きのう いんたーねっとで ちゅうもんした くつが きょう とどきました。",
    options: ["おくれました", "とどきました", "みつかりました", "なおしました"],
    correctIndex: 1,
    explanationVi:
      "「届く」(とどく) là tự động từ nghĩa là hàng/thư được giao tới. Đôi giày đặt hôm qua hôm nay đã giao đến.",
    explanationEn:
      "「届く」(とどく) means to arrive / be delivered (for mail or packages).",
  },
  {
    id: "n4-v-03",
    level: "N4",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt: "にほんへ きたら、わたしが まちを 【案内】しますよ。",
    furigana: "にほんへ きたら、わたしが まちを あんないしますよ。",
    options: ["あんぜん", "あんしん", "あんない", "あんなに"],
    correctIndex: 2,
    explanationVi:
      "「案内する」(あんないする) nghĩa là hướng dẫn / dẫn đi tham quan. Tránh nhầm với 安全 (あんぜん: an toàn) và 安心 (あんしん: yên tâm).",
    explanationEn:
      "「案内」(あんない) means to guide or show someone around. Distinct from 安全 (safety) and 安心 (relief).",
  },
  {
    id: "n4-v-04",
    level: "N4",
    section: "vocab",
    paperLabel: "JLPT 07/2024",
    prompt: "アルバイトの 【経験】が ありますから、だいじょうぶです。",
    furigana: "あるばいとの けいけんが ありますから、だいじょうぶです。",
    options: ["けいかく", "けいさつ", "けいけん", "けしき"],
    correctIndex: 2,
    explanationVi:
      "「経験」(けいけん) nghĩa là kinh nghiệm. 「計画」(けいかく) là kế hoạch, 「景色」(けしき) là phong cảnh.",
    explanationEn:
      "「経験」(けいけん) means experience. 「計画」 is plan and 「景色」 is scenery.",
  },

  // ── 文法 ──────────────────────────────────────────────────────────────
  {
    id: "n4-g-01",
    level: "N4",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "でんしゃの なかに かさを わすれて（　）。",
    furigana: "でんしゃの なかに かさを わすれて しまいました。",
    options: ["おきました", "みました", "しまいました", "ありました"],
    correctIndex: 2,
    explanationVi:
      "「〜てしまう」 diễn tả sự tiếc nuối hoặc hành động lỡ xảy ra ngoài ý muốn: Tôi lỡ quên ô trên tàu mất rồi.",
    explanationEn:
      "「〜てしまう」 expresses regret or an unintended mishap: I accidentally left my umbrella on the train.",
  },
  {
    id: "n4-g-02",
    level: "N4",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "けんこうの ために、まいにち やさいを たべる（　）しています。",
    furigana: "けんこうの ために、まいにち やさいを たべる ように しています。",
    options: ["ことに", "ように", "ために", "そうに"],
    correctIndex: 1,
    explanationVi:
      "「V-る ようにする」 diễn tả sự cố gắng duy trì một thói quen tốt: Vì sức khỏe nên tôi cố gắng ăn rau mỗi ngày.",
    explanationEn:
      "「V-る ようにする」 expresses making a conscious effort to keep up a habit.",
  },
  {
    id: "n4-g-03",
    level: "N4",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "あさから くもが おおいですね。ごごは あめが ふる（　）。",
    furigana:
      "あさから くもが おおいですね。ごごは あめが ふる かもしれません。",
    options: ["かもしれません", "はずです", "ようです", "そうです"],
    correctIndex: 0,
    explanationVi:
      "「〜かもしれません」 diễn tả phỏng đoán có khả năng xảy ra (~50%): 'có lẽ buổi chiều sẽ mưa'. 「はずです」 chắc chắn hơn, 「そうです」 dùng với bỏ ます (ふりそうです).",
    explanationEn:
      "「〜かもしれません」 indicates possibility ('it might rain this afternoon'). 「そうです」 would require stem form ふりそうです.",
  },
  {
    id: "n4-g-04",
    level: "N4",
    section: "grammar",
    paperLabel: "JLPT 07/2024",
    prompt: "せんせいに さくぶんの まちがいを なおして（　）。",
    furigana: "せんせいに さくぶんの まちがいを なおして もらいました。",
    options: ["あげました", "もらいました", "やりました", "くれました"],
    correctIndex: 1,
    explanationVi:
      "Chủ ngữ là người nói (tôi) nhận được hành động từ thầy cô (せんせいに) → dùng 「〜てもらいました」. Nếu dùng 「くれました」 thì thầy cô phải đi với は/が.",
    explanationEn:
      "The speaker receives a favor from the teacher marked by 「に」, so 「〜てもらいました」 is required.",
  },

  // ── 読解 ──────────────────────────────────────────────────────────────
  {
    id: "n4-r-01",
    level: "N4",
    section: "reading",
    paperLabel: "JLPT 07/2023",
    passage:
      "【さくらクリニック お知らせ】\n8月13日（水）から 8月16日（土）まで 夏休みです。\n8月17日（日）は いつもどおり 休みです。\n8月18日（月）午前9時から また あきます。お薬が 必要な 方は、8月12日までに 来て ください。",
    prompt: "夏休みの あと、いつから クリニックへ 行けますか。",
    furigana: "なつやすみの あと、いつから くりにっくへ いけますか。",
    options: ["8月16日", "8月17日", "8月18日", "8月19日"],
    correctIndex: 2,
    explanationVi:
      "Phòng khám nghỉ hè từ 13–16/8, ngày 17/8 là Chủ Nhật nghỉ như thường lệ, mở cửa lại từ 9h sáng ngày 18/8.",
    explanationEn:
      "Summer holiday runs Aug 13–16, Aug 17 is a regular Sunday closing, and the clinic reopens on Monday, Aug 18 at 9:00 AM.",
  },
  {
    id: "n4-r-02",
    level: "N4",
    section: "reading",
    paperLabel: "JLPT 12/2023",
    passage:
      "先週、初めて 一人で 京都へ 旅行に 行きました。ガイドブックを 見て 計画を 立てましたが、思ったより 人が 多くて、予定していた お寺に 全部 行けませんでした。でも、小さい 喫茶店で おいしい 抹茶を 飲めたので、とても いい 思い出に なりました。",
    prompt: "この 人は 京都旅行に ついて どう 思っていますか。",
    furigana: "この ひとは きょうとりょこうに ついて どう おもっていますか。",
    options: [
      "予定どおりに 行けなかったので ざんねんだった",
      "全部は 行けなかったが、いい 思い出に なった",
      "人が 少なかったので ゆっくり できた",
      "ガイドブックを 忘れて こまった",
    ],
    correctIndex: 1,
    explanationVi:
      "Dù đông người và không đi hết mọi ngôi chùa như dự định, nhưng được uống trà xanh ngon nên đã trở thành kỷ niệm rất đẹp (とても いい 思い出に なりました).",
    explanationEn:
      "Although they couldn't visit all planned temples due to crowds, enjoying matcha at a small café made it a great memory.",
  },
  {
    id: "n4-r-03",
    level: "N4",
    section: "reading",
    paperLabel: "JLPT 07/2024",
    passage:
      "メール：佐藤さんへ\n明日の 会議ですが、会議室Aの エアコンが こわれて しまいました。\nそれで、場所を 3階の 会議室Bに 変えます。時間は 変わらず 午後2時からです。資料は 私が 持って 行きますので、佐藤さんは ノートパソコンだけ 持って 来て ください。",
    prompt: "佐藤さんは 明日 どこへ 何を 持って 行きますか。",
    furigana: "さとうさんは あした どこへ なにを もって いきますか。",
    options: [
      "会議室Aへ 資料と パソコン",
      "会議室Bへ 資料だけ",
      "会議室Bへ パソコンだけ",
      "会議室Aへ パソコンだけ",
    ],
    correctIndex: 2,
    explanationVi:
      "Địa điểm đổi sang 会議室B (phòng họp B tầng 3), tài liệu người gửi sẽ mang nên Sato chỉ cần mang laptop (ノートパソコンだけ).",
    explanationEn:
      "The venue changed to Room B on the 3rd floor, and Sato only needs to bring a laptop.",
  },

  // ── 聴解 ──────────────────────────────────────────────────────────────
  {
    id: "n4-l-01",
    level: "N4",
    section: "listening",
    paperLabel: "JLPT 07/2023",
    audioText:
      "おとこの ひと：すみません、この ステーキセットを おねがいします。のみものは ホットコーヒーで。\nおんなの ひと：かしこまりました。パンと ごはんは どちらに なさいますか。\nおとこの ひと：パンに します。あ、やっぱり ごはんに して ください。",
    passage:
      "男：すみません、この ステーキセットを おねがいします。のみものは ホットコーヒーで。\n女：かしこまりました。パンと ごはんは どちらに なさいますか。\n男：パンに します。あ、やっぱり ごはんに して ください。",
    prompt: "おとこの ひとは ステーキと いっしょに なにを たべますか。",
    furigana: "おとこの ひとは すてーきと いっしょに なにを たべますか。",
    options: ["パン", "ごはん", "サラダ", "スープ"],
    correctIndex: 1,
    explanationVi:
      "Lúc đầu anh ấy chọn bánh mì (パンにします) nhưng ngay sau đó đổi ý: 「あ、やっぱり ごはんに して ください」→ chọn cơm (ごはん).",
    explanationEn:
      "He first chooses bread, then changes his mind with 「やっぱり ごはんに して ください」 (rice).",
  },
  {
    id: "n4-l-02",
    level: "N4",
    section: "listening",
    paperLabel: "JLPT 12/2023",
    audioText:
      "おんなの ひと：てんきよほうに よると、あしたの あさは はれますが、ゆうがたから つよい かぜが ふいて あめに なる そうですよ。\nおとこの ひと：そうですか。じゃあ、あさ でかける とき、おりたたみがさを かばんに いれて おいた ほうが いいですね。",
    passage:
      "女：天気予報によると、明日の朝は晴れますが、夕方から強い風が吹いて雨になるそうですよ。\n男：そうですか。じゃあ、朝出かけるとき、折りたたみ傘をかばんに入れておいたほうがいいですね。",
    prompt: "あしたの てんきは どう かわりますか。",
    furigana: "あしたの てんきは どう かわりますか。",
    options: [
      "あさから ずっと あめ",
      "あさは はれで、ゆうがたから あめ",
      "あさは あめで、ゆうがたから はれ",
      "いちにちじゅう はれ",
    ],
    correctIndex: 1,
    explanationVi:
      "Dự báo thời tiết nói sáng mai nắng (あさは はれます), nhưng từ chiều tối sẽ có gió mạnh và mưa (ゆうがたから あめに なる).",
    explanationEn:
      "It will be sunny in the morning, then windy and rainy starting in the evening.",
  },
  {
    id: "n4-l-03",
    level: "N4",
    section: "listening",
    paperLabel: "JLPT 07/2024",
    audioText:
      "おとこの ひと：もりさん、さっき たなかさんから でんわが ありましたよ。\nおんなの ひと：そうですか。なにか いって いましたか。\nおとこの ひと：きょうの 3じの やくそくですが、でんしゃが おくれて いるので、30ぷん おそく なる そうです。",
    passage:
      "男：森さん、さっき田中さんから電話がありましたよ。\n女：そうですか。何か言っていましたか。\n男：今日の3時の約束ですが、電車が遅れているので、30分遅くなるそうです。",
    prompt: "たなかさんは なんじごろ つきますか。",
    furigana: "たなかさんは なんじごろ つきますか。",
    options: ["2じ30ぷん", "3じ", "3じ30ぷん", "4じ"],
    correctIndex: 2,
    explanationVi:
      "Cuộc hẹn lúc 3 giờ (3じの やくそく), nhưng tàu trễ nên đến muộn 30 phút → 3 giờ 30 phút (3じ30ぷん).",
    explanationEn:
      "The appointment was at 3:00, and Tanaka will be 30 minutes late due to a train delay → 3:30.",
  },
];
