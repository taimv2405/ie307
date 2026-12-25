import type { ExamQuestion } from "@ie307/contracts";

export const QUESTIONS_N5: ExamQuestion[] = [
  // ── 文字・語彙 (Vocab & Kanji) ──────────────────────────────────────────
  {
    id: "n5-v-01",
    level: "N5",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "あしたは テストですから、きょうは はやく【休みます】。",
    furigana: "あしたは てすとですから、きょうは はやく やすみます。",
    options: ["やすみます", "たのしみます", "すみます", "のみます"],
    correctIndex: 0,
    explanationVi:
      "「休みます」(やすみます) nghĩa là nghỉ ngơi / đi ngủ sớm. Câu dịch: Vì ngày mai có bài kiểm tra nên hôm nay tôi nghỉ sớm.",
    explanationEn:
      "「休みます」(やすみます) means to rest or turn in early. Meaning: Because there is a test tomorrow, I will rest early today.",
  },
  {
    id: "n5-v-02",
    level: "N5",
    section: "vocab",
    paperLabel: "JLPT 07/2023",
    prompt: "えきの まえに 【新しい】 ホテルが できました。",
    furigana: "えきの まえに あたらしい ほてるが できました。",
    options: ["ちいさい", "あたらしい", "ただしい", "たのしい"],
    correctIndex: 1,
    explanationVi:
      "「新しい」(あたらしい) là tính từ đuôi い nghĩa là 'mới'. Đáp án đúng là あたらしい.",
    explanationEn:
      "「新しい」(あたらしい) is an i-adjective meaning 'new'. A new hotel was built in front of the station.",
  },
  {
    id: "n5-v-03",
    level: "N5",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt: "まいにち 【電車】で かいしゃへ いきます。",
    furigana: "まいにち でんしゃで かいしゃへ いきます。",
    options: ["じどうしゃ", "じてんしゃ", "でんしゃ", "でんわ"],
    correctIndex: 2,
    explanationVi:
      "「電車」(でんしゃ) là tàu điện. Tránh nhầm với 自転車 (じてんしゃ: xe đạp) và 自動車 (じどうしゃ: ô tô).",
    explanationEn:
      "「電車」(でんしゃ) means electric train. Do not confuse with 自転車 (bicycle) or 自動車 (car).",
  },
  {
    id: "n5-v-04",
    level: "N5",
    section: "vocab",
    paperLabel: "JLPT 12/2023",
    prompt: "へやが くらいですから、でんきを（　）ください。",
    furigana: "へやが くらいですから、でんきを つけて ください。",
    options: ["けして", "つけて", "あけて", "しめて"],
    correctIndex: 1,
    explanationVi:
      "Phòng tối (くらい) nên cần bật đèn: でんきを つける. 「けす」là tắt đèn, 「あける/しめる」dùng cho cửa.",
    explanationEn:
      "Because the room is dark (くらい), you turn on the light: でんきをつける. けす means turn off.",
  },
  {
    id: "n5-v-05",
    level: "N5",
    section: "vocab",
    paperLabel: "JLPT 07/2024",
    prompt: "この かばんは とても 【重い】ですね。",
    furigana: "この かばんは とても おもいですね。",
    options: ["おもい", "かるい", "ひろい", "ながい"],
    correctIndex: 0,
    explanationVi:
      "「重い」(おもい) nghĩa là nặng. Trái nghĩa là 「軽い」(かるい: nhẹ).",
    explanationEn:
      "「重い」(おもい) means heavy. Its opposite is 「軽い」(かるい: light).",
  },

  // ── 文法 (Grammar) ─────────────────────────────────────────────────────
  {
    id: "n5-g-01",
    level: "N5",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "にちようびに ともだち（　） えいがを みました。",
    furigana: "にちようびに ともだちと えいがを みました。",
    options: ["を", "で", "と", "へ"],
    correctIndex: 2,
    explanationVi:
      "Trợ từ 「と」 chỉ đối tượng cùng làm hành động (xem phim cùng với bạn).",
    explanationEn:
      "The particle 「と」 indicates doing an action together with someone (watched a movie with a friend).",
  },
  {
    id: "n5-g-02",
    level: "N5",
    section: "grammar",
    paperLabel: "JLPT 07/2023",
    prompt: "ここに くるまを（　）はいけません。",
    furigana: "ここに くるまを とめてはいけません。",
    options: ["とめる", "とめて", "とめた", "とめない"],
    correctIndex: 1,
    explanationVi:
      "Mẫu câu cấm đoán 「V-てはいけません」nghĩa là 'không được làm V'. とめる → とめてはいけません (không được đỗ xe ở đây).",
    explanationEn:
      "The prohibition pattern 「V-てはいけません」 means 'must not do V' (You must not park your car here).",
  },
  {
    id: "n5-g-03",
    level: "N5",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "にほんごの べんきょうは（　）まえに、しゅくだいを します。",
    furigana: "にほんごの べんきょうは ねる まえに、しゅくだいを します。",
    options: ["ねる", "ねて", "ねた", "ねます"],
    correctIndex: 0,
    explanationVi:
      "Mẫu câu 「V-る まえに」 nghĩa là 'trước khi làm V'. Động từ luôn chia về thể từ điển (辞書形) trước まえに.",
    explanationEn:
      "「V-る まえに」 means 'before doing V' and always takes the dictionary form (ねる) before まえに.",
  },
  {
    id: "n5-g-04",
    level: "N5",
    section: "grammar",
    paperLabel: "JLPT 12/2023",
    prompt: "わたしは おんがくを（　）ながら、そうじを します。",
    furigana: "わたしは おんがくを ききながら、そうじを します。",
    options: ["きく", "きいて", "きき", "きいた"],
    correctIndex: 2,
    explanationVi:
      "Mẫu câu 「V-ます (bỏ ます) + ながら」 diễn tả hai hành động làm đồng thời: vừa nghe nhạc (ききます → ききながら) vừa dọn dẹp.",
    explanationEn:
      "「V-stem + ながら」 expresses doing two actions simultaneously: listening to music (ききながら) while cleaning.",
  },
  {
    id: "n5-g-05",
    level: "N5",
    section: "grammar",
    paperLabel: "JLPT 07/2024",
    prompt: "コーヒーと おちゃと、どちら（　）すきですか。",
    furigana: "こーひーと おちゃと、どちらが すきですか。",
    options: ["を", "に", "が", "で"],
    correctIndex: 2,
    explanationVi:
      "Khi so sánh 2 lựa chọn với 「どちら」 cùng tính từ 「すき」 luôn dùng trợ từ 「が」: どちらが好きですか.",
    explanationEn:
      "When comparing two options with 「どちら」 and 「すき」, use the subject particle 「が」.",
  },

  // ── 読解 (Reading) ─────────────────────────────────────────────────────
  {
    id: "n5-r-01",
    level: "N5",
    section: "reading",
    paperLabel: "JLPT 07/2023",
    passage:
      "【としょかんの おしらせ】\nあしたは げつようびですから、としょかんは やすみです。\nかようびから にちようびまで、あさ 9じから よる 7じまで あいています。\nほんは ひとり 5さつまで 2しゅうかん かりられます。",
    prompt: "としょかんは いつ やすみですか。",
    furigana: "としょかんは いつ やすみですか。",
    options: ["げつようび", "かようび", "どようび", "にちようび"],
    correctIndex: 0,
    explanationVi:
      "Dòng đầu ghi rõ: 「あしたは げつようびですから、としょかんは やすみです」(Vì mai là thứ Hai nên thư viện đóng cửa).",
    explanationEn:
      "The notice states that the library is closed on Mondays (げつようび) and open Tuesday through Sunday.",
  },
  {
    id: "n5-r-02",
    level: "N5",
    section: "reading",
    paperLabel: "JLPT 12/2023",
    passage:
      "たなかさんへ\nきょうは ともだちと ばんごはんを たべますから、うちへ かえるのが おそくなります。\nテーブルの うえに カレーが あります。あたたかく して たべて ください。\nはは より",
    prompt: "ははは きょう どうしますか。",
    furigana: "ははは きょう どうしますか。",
    options: [
      "たなかさんと ばんごはんを たべます",
      "ともだちと ばんごはんを たべます",
      "はやく うちへ かえります",
      "これから カレーを つくります",
    ],
    correctIndex: 1,
    explanationVi:
      "Mẹ viết: 「きょうは ともだちと ばんごはんを たべますから、うちへ かえるのが おそくなります」→ Hôm nay mẹ ăn tối với bạn và sẽ về muộn.",
    explanationEn:
      "The mother writes that she is having dinner with a friend today and will come home late.",
  },
  {
    id: "n5-r-03",
    level: "N5",
    section: "reading",
    paperLabel: "JLPT 07/2024",
    passage:
      "わたしは まいしゅう どようびに こうえんで テニスを します。\nでも、こんしゅうの どようびは あめが ふりそうですから、うちの ちかくの スポーツセンターで およぎます。",
    prompt: "こんしゅうの どようびに なにを しますか。",
    furigana: "こんしゅうの どようびに なにを しますか。",
    options: [
      "こうえんで テニスを します",
      "うちで やすみます",
      "スポーツセンターで およぎます",
      "こうえんで およぎます",
    ],
    correctIndex: 2,
    explanationVi:
      "Thứ Bảy tuần này trời có vẻ mưa nên sẽ đi bơi ở trung tâm thể thao gần nhà (スポーツセンターで およぎます).",
    explanationEn:
      "Because it looks like rain this Saturday, the writer will swim at the nearby sports center instead of playing tennis.",
  },

  // ── 聴解 (Listening — TTS ja-JP) ───────────────────────────────────────
  {
    id: "n5-l-01",
    level: "N5",
    section: "listening",
    paperLabel: "JLPT 07/2023",
    audioText:
      "おんなの ひと：すみません、りんごを みっつと、みかんを いつつ ください。\nおとこの ひと：はい、りんごが みっつと、みかんが いつつですね。ぜんぶで 800えんです。",
    passage:
      "女：すみません、りんごを みっつと、みかんを いつつ ください。\n男：はい、りんごが みっつと、みかんが いつつですね。ぜんぶで 800えんです。",
    prompt: "おんなの ひとは みかんを いくつ かいましたか。",
    furigana: "おんなの ひとは みかんを いくつ かいましたか。",
    options: ["みっつ (3)", "よっつ (4)", "いつつ (5)", "むっつ (6)"],
    correctIndex: 2,
    explanationVi:
      "Người phụ nữ mua 3 quả táo (みっつ) và 5 quả quýt (みかんを いつつ). Câu hỏi hỏi số quả quýt nên đáp án là いつつ (5).",
    explanationEn:
      "The woman bought three apples (みっつ) and five tangerines (みかんを いつつ). The question asks for tangerines: 5.",
  },
  {
    id: "n5-l-02",
    level: "N5",
    section: "listening",
    paperLabel: "JLPT 12/2023",
    audioText:
      "おとこの ひと：やまださん、あしたの パーティーは なんじからですか。\nおんなの ひと：6じからです。でも、じゅんびが ありますから、5じはんに きて ください。",
    passage:
      "男：やまださん、あしたの パーティーは なんじからですか。\n女：6じからです。でも、じゅんびが ありますから、5じはんに きて ください。",
    prompt: "おとこの ひとは あした なんじに いきますか。",
    furigana: "おとこの ひとは あした なんじに いきますか。",
    options: ["5じ", "5じはん", "6じ", "6じはん"],
    correctIndex: 1,
    explanationVi:
      "Tiệc bắt đầu lúc 6 giờ nhưng cần chuẩn bị nên chị Yamada bảo hãy đến lúc 5 giờ rưỡi (5じはん).",
    explanationEn:
      "The party starts at 6:00, but Yamada asks him to come at 5:30 (5じはん) to help prepare.",
  },
  {
    id: "n5-l-03",
    level: "N5",
    section: "listening",
    paperLabel: "JLPT 07/2024",
    audioText:
      "おんなの ひと：すみません、ゆうびんきょくは どこですか。\nおとこの ひと：まっすぐ いって、ぎんこうの かどを みぎへ まがって ください。ひだりがわに あります。",
    passage:
      "女：すみません、ゆうびんきょくは どこですか。\n男：まっすぐ いって、ぎんこうの かどを みぎへ まがって ください。ひだりがわに あります。",
    prompt: "ぎんこうの かどを どちらへ まがりますか。",
    furigana: "ぎんこうの かどを どちらへ まがりますか。",
    options: ["みぎ", "ひだり", "まっすぐ", "うしろ"],
    correctIndex: 0,
    explanationVi:
      "Người đàn ông chỉ đường: đi thẳng rồi rẽ phải ở góc ngân hàng (ぎんこうの かどを みぎへ まがって ください).",
    explanationEn:
      "The man directs her to go straight and turn right (みぎ) at the bank corner.",
  },
];
