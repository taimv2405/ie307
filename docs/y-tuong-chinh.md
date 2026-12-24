# Ý tưởng chính của app

App ghép ngẫu nhiên hai người đang học tiếng Nhật để họ trò chuyện và học cùng nhau. Người dùng tự chỉnh điều kiện lọc (trình độ, vị trí, ...), app chọn ngẫu nhiên một người trong số những người hợp điều kiện.

Các phần khác phục vụ việc này: Exam và Study giúp biết mình đang ở trình độ nào, hồ sơ cá nhân giúp người kia biết mình là ai.

## Luồng chính

1. Người dùng đặt trình độ và thành phố trong hồ sơ.
2. Ở tab Match, họ chọn điều kiện lọc rồi bấm ghép.
3. App chọn ngẫu nhiên một người hợp điều kiện của **cả hai bên**.
4. Hai người thấy tên, trình độ và thành phố của nhau, rồi vào phòng chat có sẵn câu gợi ý để mở lời.
5. Cuộc chat được giữ trong Your chats để nói tiếp sau.

## Điều kiện lọc

| Điều kiện     | Người dùng chọn được                                                     | Hợp khi                                                 |
| ------------- | ------------------------------------------------------------------------ | ------------------------------------------------------- |
| Trình độ JLPT | Nhiều cấp cùng lúc từ N5 đến N1, bỏ trống là cấp nào cũng được           | Người kia ở một trong các cấp đã chọn                   |
| Nơi ở         | Mọi nơi, cùng quốc gia, cùng thành phố, hoặc đang ở Nhật                 | Thành phố trong hồ sơ của người kia khớp                |
| Mục đích      | Gì cũng được, trò chuyện, luyện thi, hoặc nhờ sửa bài                    | Hai bên chọn giống nhau, hoặc một bên chọn gì cũng được |
| Sở thích      | Bao nhiêu mục cũng được trong 16 mục, bỏ trống là sở thích nào cũng được | Hồ sơ người kia có **ít nhất một** mục trong số đã chọn |

Bộ lọc được lưu trên máy, lần sau mở app vẫn còn.

Trình độ và vị trí là hai điều kiện nhóm đã chốt. Mục đích, sở thích và cách lọc vị trí là đề xuất đã làm để dùng thử, nhóm chưa chốt.

Ba nguyên tắc của bộ lọc:

- **Lọc hai chiều.** A chỉ gặp B khi B cũng chấp nhận A.
- **Không tự ý bỏ qua lựa chọn của người dùng.** Khi chưa có ai hợp, màn Match nói rõ và gợi ý bỏ điều kiện nào thì có bao nhiêu người. Người dùng tự bấm, hoặc cứ chờ.
- **Chỉ dùng thành phố, không dùng tọa độ.** Máy tự đổi tọa độ thành tên thành phố, server chỉ lưu tên đó. Ai ẩn thành phố thì không xuất hiện khi người khác lọc theo nơi ở.

Phần kiểm tra hợp hay không nằm ở `apps/api/src/social/matching.ts`. Thêm điều kiện mới thì bắt đầu từ `matchFiltersSchema` trong `packages/contracts/src/social.ts`.

Khi không có người thật đang chờ, app ghép với một trong 10 người học giả lập để vẫn thử và demo được: 5 người ở Nhật, 4 ở Việt Nam, 1 ở Đài Loan. Người giả lập cũng phải hợp bộ lọc.

## Tùy chỉnh hồ sơ cá nhân

Mỗi người tự tạo hồ sơ có nét riêng, và người khác thấy đúng như vậy khi bấm vào avatar của họ.

| Phần      | Người dùng chọn được                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| Avatar    | **Ảnh thật** hoặc **avatar vẽ**. Avatar vẽ có 69 kiểu của DiceBear, đổi được từng bộ phận và màu sắc nếu kiểu đó có hỗ trợ |
| Khung     | 46 khung, dùng tự do, chưa có khung nào phải mở khóa                                                                       |
| Ảnh bìa   | 16 mẫu phong cảnh và họa tiết, bấm để đổi sang hình khác cùng mẫu                                                          |
| Thông tin | Tên, giới thiệu, trình độ, thành phố, tối đa 5 sở thích                                                                    |

Bấm avatar của mình ở Today để mở hồ sơ và sửa từng mục ngay tại đó, hoặc vào Settings, nút "Diện mạo". Avatar và khung hiện ở bảng xếp hạng, lúc ghép đôi, danh sách chat và phòng chat. Ảnh bìa hiện khi mở hồ sơ.

### Cách làm

- **Chỉ lưu lựa chọn, không lưu hình vẽ.** Server giữ kiểu vẽ, bộ phận và màu; mỗi máy tự vẽ lại bằng [DiceBear](https://www.dicebear.com). Không gọi server của họ.
- **Mỗi kiểu vẽ chỉ được đọc khi cần.** Cả 69 kiểu nặng khoảng 3,4 MB nên không nạp cùng lúc.
- **Người khác chỉ nhận thứ đang hiện.** Ai đang dùng avatar vẽ thì server không gửi ảnh thật của họ cho người khác.
- **Khung do nhóm tự làm:** viền vẽ bằng `react-native-svg`, hình trang trí lấy từ [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) của Microsoft (giấy phép MIT).
- **Thêm khung mới:** thêm tên vào `AVATAR_FRAMES` trong `packages/contracts/src/look.ts`, hình vào `apps/mobile/src/components/look/frames.ts`, và tên hiển thị vào hai file dịch. Test sẽ báo nếu thiếu.

### Giấy phép hình vẽ

Code DiceBear là MIT, nhưng mỗi kiểu vẽ có [giấy phép riêng](https://www.dicebear.com/licenses/). Một số kiểu bắt buộc ghi tên tác giả, nên màn chỉnh sửa có mục "Nguồn hình". Khi thêm hình của người khác, phải thêm vào `apps/mobile/src/features/look/credits.ts`.

### Đã xem và không chọn

- **Các bộ khung "Discord decoration" trên GitHub và npm (gồm decoprofile):** hình là của Discord. Người đăng ghi MIT hoặc CC0 không có nghĩa là họ có quyền cho dùng.
- **rn-customize-avatar:** không có bản mới từ tháng 4/2024 và phụ thuộc bản Skia rất cũ (0.1).
- **react-native-bigheads, react-native-peeps:** không có bản mới từ 2022.

### Có thể làm tiếp

- Khung chỉ mở khi đạt thành tích, ví dụ chuỗi ngày học hoặc cấp JLPT đã đậu.

## Cần nhóm quyết định

1. Giữ cả bốn điều kiện lọc hiện có, hay bỏ bớt hoặc thêm điều kiện khác?
2. Lọc vị trí theo thành phố và theo nước như hiện tại, hay thêm lọc theo khoảng cách?
3. Tất cả khung đều dùng tự do như hiện tại, hay một số khung phải mở khóa bằng thành tích?
