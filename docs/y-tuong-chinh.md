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

| Điều kiện     | Hiện tại                                                                             | Cần làm                                                |
| ------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Trình độ JLPT | Đã lọc được: một cấp từ N5 đến N1, hoặc bất kỳ                                       | Cho chọn nhiều cấp cùng lúc                            |
| Vị trí        | Có trong hồ sơ và hiện sau khi ghép, **chưa lọc được**                               | Lọc theo cùng thành phố, cùng nước, hoặc bất kỳ        |
| Sở thích      | Chỉ người học giả lập có sở thích riêng, người dùng thật đang hiện nội dung mặc định | Cho người dùng tự chọn, rồi mới lọc theo sở thích được |
| Mục đích học  | Chưa có                                                                              | Luyện thi, trò chuyện, hoặc sửa câu cho nhau           |

Trình độ và vị trí là hai điều kiện đã chốt. Sở thích, mục đích học và cách làm ở cột "Cần làm" là đề xuất, nhóm chưa chốt.

Khi làm bộ lọc cần giữ ba điều:

- **Lọc hai chiều.** A chỉ gặp B khi B cũng chấp nhận A. Phần trình độ đang chạy đúng như vậy.
- **Không để người dùng chờ mãi.** Càng nhiều điều kiện thì càng ít người hợp. Nên báo là chưa có ai và hỏi có muốn nới điều kiện không, thay vì tự ý bỏ qua lựa chọn của họ.
- **Chỉ dùng thành phố, không dùng tọa độ.** Máy tự đổi tọa độ thành tên thành phố, server chỉ lưu tên đó.

Khi không có người thật đang chờ, app ghép với một trong 5 người học giả lập để vẫn thử và demo được. Cả 5 đều ở Nhật, nên khi thêm bộ lọc vị trí cần thêm người giả lập ở Việt Nam.

## Tùy chỉnh hồ sơ cá nhân

Mục tiêu: mỗi người tự tạo được hồ sơ có nét riêng. Hiện sửa được tên, ảnh, giới thiệu, trình độ và thành phố. Trên điện thoại, ảnh chỉ đổi được bằng cách dán link.

### Công cụ đề xuất: DiceBear

[DiceBear](https://www.dicebear.com) là thư viện mã nguồn mở để ghép avatar từ các bộ phận như tóc, mắt, miệng, quần áo và màu sắc.

- **Hợp với project:** tài liệu của họ hướng dẫn dùng trên [React Native](https://www.dicebear.com/integrations/javascript/react-native/) qua `react-native-svg`, thư viện app đã có. Không cần build lại app và không cần gọi server của họ.
- **Dễ làm màn chỉnh sửa:** [`OptionsDescriptor`](https://www.dicebear.com/customize/style-options/) liệt kê sẵn mọi lựa chọn của từng kiểu, nên màn hình có thể dựng từ danh sách đó.
- **Lưu rất nhẹ:** chỉ cần lưu các lựa chọn (kiểu tóc, màu, ...), mỗi máy tự vẽ lại hình. Không cần chỗ chứa ảnh.
- **Giấy phép:** code là MIT, còn mỗi kiểu vẽ có [giấy phép riêng](https://www.dicebear.com/licenses/). Các kiểu đề xuất dưới đây đều là CC0, dùng tự do.

| Dùng cho      | Kiểu đề xuất                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| Avatar người  | [Jonna](https://www.dicebear.com/styles/jonna/): 47 kiểu tóc và mũ, 29 kiểu áo, đổi được màu da, tóc, áo |
| Avatar thú    | [Bears](https://www.dicebear.com/styles/bears/), [Cats](https://www.dicebear.com/styles/cats/)           |
| Ảnh bìa hồ sơ | [Landscape](https://www.dicebear.com/styles/landscape/), [Waves](https://www.dicebear.com/styles/waves/) |

Đã vẽ thử các kiểu này bằng DiceBear 11.2.1 trên máy tính, chưa chạy thử trong app.

### Đã xem và không chọn

- **rn-customize-avatar:** làm cho React Native nhưng không có bản mới từ tháng 4/2024 và phụ thuộc bản Skia rất cũ (0.1).
- **react-native-bigheads, react-native-peeps:** không có bản mới từ 2022.
- **decoprofile** (khung avatar kiểu Discord): chỉ chạy trên web. Hình có vẻ lấy từ bộ trang trí của chính Discord, nên giấy phép MIT của gói này chưa chắc áp dụng cho phần hình.

Chưa tìm được thư viện khung avatar nào dùng tốt trên React Native. Khung nên tự vẽ bằng `react-native-svg`, và có thể mở khóa theo chuỗi ngày học hoặc cấp JLPT đã đậu.

### Thứ tự làm đề xuất

1. Tạo avatar bằng DiceBear, hiện ở mọi nơi đang dùng ảnh đại diện.
2. Ảnh bìa, màu chủ đạo và sở thích. Sở thích dùng luôn cho bộ lọc ghép đôi.
3. Khung avatar mở khóa theo thành tích.
4. Chọn ảnh từ thư viện của điện thoại. Cần thêm `expo-image-picker` và build lại app.

## Cần nhóm quyết định

1. Ngoài trình độ và vị trí, có thêm điều kiện lọc nào nữa?
2. Lọc vị trí theo thành phố, theo nước, hay theo khoảng cách?
3. Avatar tự tạo thay hẳn ảnh thật, hay cho dùng cả hai?
