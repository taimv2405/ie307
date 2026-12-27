import type { LegalDocument, LegalText } from "./types";

// Keep the privacy policy in step with what the app does: every service it
// sends something to has to be named here, in both languages.
export const VI: Record<LegalDocument, LegalText> = {
  terms: {
    title: "Điều khoản sử dụng",
    updated: "Cập nhật ngày 27/12/2026",
    intro:
      "Mizuchi là app ghép đôi để cùng học tiếng Nhật, do một nhóm sinh viên làm cho môn học. Khi tạo tài khoản, bạn đồng ý với các điều dưới đây.",
    sections: [
      {
        title: "Ai dùng được app",
        points: [
          "Bạn cần từ 13 tuổi trở lên. Nếu dưới 16 tuổi, bạn cần cha mẹ hoặc người giám hộ đồng ý.",
          "Bạn chịu trách nhiệm giữ mật khẩu và những gì diễn ra trong tài khoản của mình.",
        ],
      },
      {
        title: "Cư xử với nhau",
        points: [
          "Không quấy rối, xúc phạm, đe doạ hay phân biệt đối xử.",
          "Không gửi nội dung khiêu dâm, bạo lực hoặc trái pháp luật, dù bằng chữ, giọng nói hay hình ảnh.",
          "Không lừa đảo, quảng cáo hàng loạt hoặc giả làm người khác.",
          "Không hỏi hay phát tán thông tin riêng của người khác, gồm cả ảnh và tin nhắn trong phòng chat.",
          "Không dùng công cụ tự động hay tài khoản phụ để cày điểm xếp hạng.",
        ],
      },
      {
        title: "Nội dung bạn gửi",
        points: [
          "Tin nhắn, ảnh, giọng nói, hồ sơ và điều ước vẫn là của bạn. Bạn cho phép app lưu và hiện chúng cho đúng người cần thấy.",
          "Chỉ gửi những gì bạn có quyền chia sẻ.",
        ],
      },
      {
        title: "Chặn, báo cáo và xử lý",
        points: [
          "Bạn chặn hoặc báo cáo một người ngay trong hồ sơ hay phòng chat của họ. Người đó không được báo.",
          "Nhóm quản trị có thể gỡ nội dung hoặc khoá tài khoản vi phạm.",
        ],
      },
      {
        title: "Giới hạn của app",
        points: [
          "Đề thi, nghĩa của từ, câu trả lời của bạn tập AI và phần chấm tự động có thể sai. Đừng xem kết quả trong app là kết quả JLPT chính thức.",
          "App đang được phát triển nên có thể gián đoạn, thay đổi hoặc ngừng hoạt động.",
          "Hãy cẩn thận khi gặp người quen qua app ở ngoài đời.",
        ],
      },
      {
        title: "Ngừng sử dụng và liên hệ",
        points: [
          "Bạn xoá tài khoản bất cứ lúc nào ở cuối trang Cài đặt.",
          "Khi điều khoản đổi, ngày cập nhật ở đầu trang sẽ đổi theo.",
          "Có câu hỏi thì gửi cho nhóm ở Cài đặt → Góp ý, báo lỗi.",
        ],
      },
    ],
  },
  privacy: {
    title: "Chính sách bảo mật",
    updated: "Cập nhật ngày 27/12/2026",
    intro:
      "Trang này nói app lưu gì về bạn, ai thấy được, và bạn xoá bằng cách nào. App không có quảng cáo và không bán dữ liệu của bạn.",
    sections: [
      {
        title: "App lưu những gì",
        points: [
          "Tài khoản: tên, email và mật khẩu đã mã hoá một chiều. Nếu đăng nhập bằng Google, app nhận tên, email và ảnh đại diện từ Google.",
          "Hồ sơ: trình độ, giới thiệu, sở thích, thành phố, avatar và danh thiếp.",
          "Trò chuyện: tin nhắn, ảnh, tin nhắn thoại, cảm xúc và kết quả game.",
          "Hoạt động: bạn bè, lượt thích, kết quả thi, điểm, con dấu, điều ước, người bạn đã chặn, báo cáo và góp ý bạn gửi.",
          "Mã thiết bị để gửi thông báo, nếu bạn cho phép.",
        ],
      },
      {
        title: "Vị trí, micro và camera",
        points: [
          "Vị trí chỉ dùng để tìm thành phố gần nhất, ngay trên máy bạn. App chỉ gửi đi tên thành phố, không gửi toạ độ.",
          "Micro chỉ bật khi bạn ghi tin nhắn thoại, nói từ trong game, nói theo câu khi ôn thẻ hoặc luyện nói. Bản ghi luyện nói được máy chủ chấm rồi bỏ, chỉ điểm số được lưu. Bản ghi nói theo được so với giọng mẫu rồi bỏ, không lưu gì.",
          "Camera chỉ bật khi bạn chụp ảnh gửi đi hoặc chơi săn đồ vật. Ảnh săn đồ vật được máy chủ nhận diện rồi bỏ ngay, không lưu lại.",
          "Vị trí và thông tin máy ghi trong ảnh bị xoá trước khi ảnh được lưu.",
        ],
      },
      {
        title: "Ai thấy được",
        points: [
          "Người dùng khác thấy tên, avatar, danh thiếp, trình độ, giới thiệu, sở thích, điểm, lượt thích và con dấu của bạn.",
          "Họ cũng thấy thành phố và trạng thái online, trừ khi bạn ẩn trong Cài đặt → Quyền riêng tư.",
          "Chỉ hai người trong phòng chat thấy tin nhắn, ảnh và giọng nói. Tin nhắn không được mã hoá đầu cuối, nên nhóm quản trị có thể xem khi xử lý báo cáo.",
          "Điều ước ở Sông Ngân thì ai leo tới đó cũng đọc được.",
          "Người bạn đã chặn không thấy bạn ở đâu trong app.",
        ],
      },
      {
        title: "Dịch vụ bên ngoài",
        points: [
          "Microsoft Azure: nơi đặt máy chủ và dữ liệu.",
          "Azure AI Speech của Microsoft: nhận câu trên thẻ để đọc mẫu, và giọng nói của bạn khi bạn nói theo câu đó.",
          "Google: đăng nhập bằng Google, và gửi email có mã đặt lại mật khẩu.",
          "Google Gemini: nhận đoạn chữ khi bạn tra từ trong bài đọc hoặc nhờ app viết câu theo việc bạn làm trong ngày, và những tin nhắn gần nhất khi bạn trò chuyện với bạn tập AI.",
          "GIPHY và OtakuGIFs: nhận từ khoá khi bạn tìm GIF, và địa chỉ mạng của máy bạn khi tải GIF.",
          "Expo, Google và Apple: chuyển thông báo tới điện thoại, gồm tên người gửi và nội dung xem trước.",
          "Dịch vụ nhận dạng giọng nói của điện thoại hoặc trình duyệt: nhận giọng nói khi bạn nói từ trong game.",
        ],
      },
      {
        title: "Giữ bao lâu và cách xoá",
        points: [
          "Dữ liệu được giữ tới khi bạn xoá tài khoản ở cuối trang Cài đặt.",
          "Khi đó hồ sơ, tin nhắn, ảnh, giọng nói, bạn bè và điểm bị xoá khỏi máy chủ, kể cả ở phía người bạn từng trò chuyện.",
          "Báo cáo và góp ý bạn đã gửi được giữ lại nhưng không còn gắn với tên bạn.",
          "Thẻ ôn và bản ghi luyện nói chỉ nằm trên máy, và mất khi bạn gỡ app.",
        ],
      },
      {
        title: "Quyền của bạn và liên hệ",
        points: [
          "Bạn xem và sửa thông tin của mình trong hồ sơ, và tắt từng loại thông báo trong Cài đặt.",
          "App không dành cho trẻ dưới 13 tuổi. Nếu bạn biết có tài khoản như vậy, hãy báo cáo để nhóm xoá.",
          "Có câu hỏi về dữ liệu của mình thì gửi cho nhóm ở Cài đặt → Góp ý, báo lỗi.",
        ],
      },
    ],
  },
};
