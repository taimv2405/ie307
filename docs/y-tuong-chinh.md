# Ý tưởng chính của app

App ghép ngẫu nhiên hai người đang học tiếng Nhật để họ trò chuyện và học cùng nhau. Người dùng tự chỉnh điều kiện lọc (trình độ, vị trí, ...), app ghép hai người **cùng đang tìm** và hợp điều kiện của nhau.

Các phần khác phục vụ việc này: Exam và Study giúp biết mình đang ở trình độ nào, hồ sơ cá nhân giúp người kia biết mình là ai.

## Luồng chính

1. Sau khi đăng ký, người dùng trả lời bốn câu hỏi nhanh: trình độ, thành phố, sở thích và avatar.
2. Ở tab Match, họ chọn điều kiện lọc rồi bấm ghép.
3. Đồng hồ tìm trận bắt đầu chạy. Có người **cũng đang tìm** và hợp điều kiện của cả hai bên thì ghép ngay. Tìm lâu chưa có ai hợp thì app đề nghị người gần giống nhất và chờ xác nhận.
4. Hai người thấy tên, trình độ và thành phố của nhau, rồi vào phòng chat có sẵn câu gợi ý để mở lời.
5. Trong phòng chat, hai người nhắn tin, gửi ảnh, GIF và tin nhắn thoại, hoặc thách nhau chơi mini game bằng tiếng Nhật.
6. Cuộc chat được giữ trong Your chats để nói tiếp sau. **Mỗi cặp chỉ có một cuộc chat:** ghép lại đúng người cũ thì mở lại cuộc chat đó cùng tin nhắn cũ, kể cả khi nó đã kết thúc. Ai hợp thì **kết bạn** để lúc nào cũng nhắn được, không phải chờ ghép lại.

## Câu hỏi cho người mới

Tài khoản mới trả lời bốn câu rồi thấy danh thiếp đầu tiên của mình, từ đó bấm tìm người trò chuyện hoặc xem app trước. Câu nào cũng bỏ qua được, bỏ qua trình độ thì tính là N5. Mọi câu trả lời được lưu một lần ở bước cuối và sửa lại được trong hồ sơ. Tài khoản có từ trước không bị hỏi. Màn hình nằm ở `apps/mobile/src/features/setup/`.

## Điều kiện lọc

| Điều kiện     | Người dùng chọn được                                                      | Hợp khi                                                 |
| ------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| Trình độ JLPT | Nhiều cấp cùng lúc từ N5 đến N1, bỏ trống là cấp nào cũng được            | Người kia ở một trong các cấp đã chọn                   |
| Nơi ở         | Mọi nơi, cùng quốc gia, cùng thành phố, đang ở Nhật, hoặc một nước bất kỳ | Thành phố trong hồ sơ của người kia khớp                |
| Mục đích      | Gì cũng được, trò chuyện, luyện thi, hoặc nhờ sửa bài                     | Hai bên chọn giống nhau, hoặc một bên chọn gì cũng được |
| Sở thích      | Bao nhiêu mục cũng được trong 16 mục, bỏ trống là sở thích nào cũng được  | Hồ sơ người kia có **ít nhất một** mục trong số đã chọn |

Trình độ của mỗi người lấy từ hồ sơ trên server, không lấy từ "Target level" trong Settings. Mục đó chỉ là cấp đang học trên máy.

Bộ lọc được lưu trên máy, riêng cho từng tài khoản.

Trình độ và vị trí là hai điều kiện nhóm đã chốt. Mục đích, sở thích và cách lọc vị trí là đề xuất đã làm để dùng thử, nhóm chưa chốt.

Ba nguyên tắc của bộ lọc:

- **Lọc hai chiều.** A chỉ gặp B khi B cũng chấp nhận A.
- **Không tự ý bỏ qua lựa chọn của người dùng.** Khi chưa có ai hợp, app chỉ đề nghị và nói rõ người đó khác điều gì. Phòng chat chỉ mở sau khi người dùng xác nhận.
- **Chỉ dùng thành phố, không dùng tọa độ.** Máy tự đổi tọa độ thành tên thành phố, server chỉ lưu tên đó. Ai ẩn thành phố thì không xuất hiện khi người khác lọc theo nơi ở.

### Quả địa cầu và bản đồ

- **Chỉ có bạn bè trên quả địa cầu và bản đồ**, tối đa 40 người, ai đang online được ưu tiên. Số người online tăng bao nhiêu cũng không làm màn này nặng thêm. Chưa có bạn thì chỉ thấy mình.
- **Chưa chọn nơi ở:** kéo để xoay quả địa cầu, mỗi nước có bạn bè là một avatar kèm số bạn ở đó. Chấm xanh là đang online. Bạn không online hoặc không hợp bộ lọc thì mờ đi.
- **Chọn nơi ở**, bằng ô lọc hoặc chạm vào một nước bất kỳ trên quả địa cầu: camera tự bay tới bản đồ nước đó hoặc thành phố đó. Ô lọc gợi ý 6 nước có nhiều người học nhất lúc đó, tính cả bạn tập AI. Chạm ra ngoài bảng chọn nơi thì bảng đóng lại.
- **Đang tìm:** quả địa cầu quay về phía mình một lần rồi đứng yên, sóng lan ra từ avatar của mình. Trên bản đồ cũng vậy; nếu mình không ở nước đó thì sóng lan ra từ giữa bản đồ. Quả địa cầu không tự xoay lúc nào khác, vì mỗi lần xoay là phải vẽ lại toàn bộ đất liền, gây nóng máy.
- **Ghép được:** bản đồ hiện hai thành phố, đường nối và khoảng cách, kể cả khi hai người chưa kết bạn.
- **Riêng tư:** bạn bè thấy thành phố của nhau trên bản đồ. Người chưa kết bạn chỉ thấy trong hồ sơ, danh sách chat và lúc ghép đôi. Ai không muốn thì ẩn vị trí, vẫn ghép được. Màn chọn thành phố có ghi rõ điều này.
- **Dữ liệu bản đồ** lấy từ Natural Earth (dùng tự do), có thêm Hoàng Sa và Trường Sa thuộc Việt Nam. File `land-mask.ts` do `apps/mobile/scripts/build-land-mask.mjs` tạo ra, đừng sửa tay.

### Cách tìm trận

1. Bấm ghép đôi thì đồng hồ chạy từ 0:00. **Chỉ hai người cùng đang tìm mới được ghép.** Người chỉ mở app mà không tìm thì không bị ghép, bạn tập AI cũng không.
2. Trong 10 giây đầu, app chỉ ghép với người hợp hoàn toàn. Có nhiều người hợp thì ghép với **người đã chờ lâu nhất**.
3. Sau 10 giây, app đề nghị thêm người gần đúng cũng đang tìm: ưu tiên người **chỉ khác trình độ**, rồi tới cấp gần nhất với cấp đã chọn. Người khác cả nơi ở, mục đích hay sở thích chỉ được đề nghị khi không còn ai gần hơn.
4. Màn hình hiện cảnh báo, ví dụ "Trình độ N4, cao hơn mức bạn chọn (N5)". Người dùng bấm xác nhận để vào phòng, bấm "Người khác" để tìm tiếp, hoặc hủy tìm. Nếu bộ lọc của người kia không nhận mình, họ cũng phải xác nhận thì phòng mới mở.

Trong lúc chờ, có người hợp hoàn toàn thì app ghép với người đó luôn. Đã bấm "Người khác" thì hai người không gặp lại nhau trong lần tìm đó.

- **Đổi bộ lọc giữa chừng** không làm mất chỗ trong hàng, đồng hồ vẫn chạy tiếp.
- **Sang tab khác vẫn tìm tiếp.** Ghép được thì app hiện thanh báo, chạm vào mới mở phòng chat, nên không cắt ngang bài thi đang làm. App ở nền thì điện thoại nhận thông báo.
- **Đóng app là thôi tìm**, để không ai bị ghép với người đã đi. Mất mạng thì app tự tìm lại khi có mạng.
- Trước khi tìm, màn Ghép đôi cho biết có bao nhiêu người hợp đang tìm, hoặc đang online.

**Thử một mình:** chạy API trên máy rồi mở thêm một terminal:

```
node apps/api/scripts/simulate-learners.mjs
```

Ba tài khoản thật (tên có chữ "test") lần lượt vào tìm trận 40 giây mỗi người, ghép được thì chào và trả lời vài câu. Tài khoản thứ ba chỉ tìm người N1 nên dùng để thử phần đề nghị người gần đúng. Script chỉ chạy được với API trên máy mình. Thêm `--remove` để xoá ba tài khoản đó.

Phần kiểm tra hợp hay không nằm ở `apps/api/src/social/matching.ts`. Thêm điều kiện mới thì bắt đầu từ `matchFiltersSchema` trong `packages/contracts/src/social.ts`.

### Bạn tập AI

Có 10 bạn tập AI: 5 người ở Nhật, 4 ở Việt Nam, 1 ở Đài Loan. **Họ không tham gia tìm trận.** Muốn luyện với họ thì bấm avatar của họ trên bản đồ leo núi, kết bạn rồi nhắn tin.

- **Luôn ghi rõ là AI** ở danh sách chat, đầu phòng chat, hồ sơ và bản đồ leo núi. Số người online chỉ đếm người thật.
- **Trả lời bằng Gemini** theo nội dung cuộc chat và đúng trình độ của người học, có thể sửa câu sai. Mỗi người học được tối đa 12 câu trả lời mỗi phút và 80 câu mỗi ngày.
- **Cần `GEMINI_API_KEY` trong `apps/api/.env`** và trong cấu hình của API trên Azure. Không có key, hết lượt, hoặc Gemini bận thì họ dùng câu trả lời soạn sẵn.

Code ở `apps/api/src/social/ai-partner.service.ts`.

## Kết bạn

- **Gửi lời mời** ở hồ sơ của người khác, hoặc trong phòng chat (nút ở đầu cuộc chat và trong menu ⋮). Hai người cùng gửi cho nhau thì thành bạn luôn.
- **Trả lời lời mời** ở đầu danh sách Your chats, hoặc ngay trên hồ sơ của người gửi. Bạn bè chưa có cuộc chat nào nằm ở cuối danh sách đó. Nút Your chats ở tab Match đếm cả lời mời đang chờ.
- **Từ chối thì người gửi không được báo.** Họ vẫn thấy "Đã gửi lời mời", gửi lại cũng không làm phiền người kia nữa. Người đã từ chối đổi ý thì bấm Kết bạn là xong.
- **Là bạn bè thì** nhắn tin được bất cứ lúc nào (mở lại đúng cuộc chat cũ, kể cả khi đã kết thúc), thấy nhau trên quả địa cầu và trên bản đồ Hành trình, và xếp hạng cùng nhau ở bảng Bạn bè.
- **Hủy kết bạn** bằng nút "Bạn bè" trên hồ sơ. Cuộc chat vẫn còn.
- Bạn tập AI tự chấp nhận sau 1,5 giây để thử được một mình.

Code ở `apps/api/src/social/friends.service.ts` và `apps/mobile/src/lib/social/use-friends.ts`.

## Mini game trong phòng chat

Bấm nút tay cầm ở đầu phòng chat để thách người kia. Lời mời có hiệu lực 60 giây. Rời ván hoặc đóng cuộc chat giữa chừng là thua ván đó. Bạn tập AI cũng chơi được.

Nguyên tắc chung: **phải dùng tiếng Nhật mới thắng được.**

| Game                   | Cách chơi                                                                                                                                                      | Phần cứng dùng tới |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Nối từ (shiritori)     | Lần lượt nói hoặc gõ một danh từ bắt đầu bằng âm cuối của từ trước. Hết giờ, bỏ lượt, hoặc từ kết thúc bằng ん thì mất 1 mạng. Ai hết 3 mạng là thua           | Micro              |
| Săn đồ vật             | Hai người nhận cùng một từ, ai tìm và chụp được món đồ trước thì ghi điểm. Có 5 vòng, mỗi vòng 60 giây. Nghĩa của từ chỉ hiện sau 20 giây                      | Camera             |
| Karuta giọng đối thủ   | Nghe đọc vế trước của câu, chạm ngay thẻ ghi vế sau, trợ từ quyết định thẻ nào đúng. Có thể thu giọng mình để đọc cho đối thủ nghe. Ai hết thẻ trước thì thắng | Micro, loa         |
| Quần vợt câu           | Câu tiếng Nhật là quả bóng: nhìn trợ từ, kéo rối diễn lại cho đúng, gắn thêm một mảnh rồi đánh trả. Hiểu sai thì mất điểm                                      |                    |
| Phiến đá hai thứ tiếng | Lật đá để tìm quy luật giữa âm Hán Việt và âm Nhật, rồi đọc những từ chưa từng học. Cần đọc được tiếng Việt                                                    |                    |

- **Server chấm, không phải máy người chơi.** Luật nằm ở `apps/api/src/games/`.
- **Từ điển nối từ** có khoảng 202.000 danh từ từ [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html), giấy phép CC BY-SA 4.0. Dòng ghi nguồn trong bảng chọn game là bắt buộc, đừng xoá. Nghĩa của từ hiện chỉ có tiếng Anh.
- **Thời gian mỗi lượt nối từ** tùy trình độ: 45 giây cho N5, 25 giây cho N1.
- **Nhận diện đồ vật** chạy ngay trên server bằng [D-FINE](https://huggingface.co/onnx-community/dfine_s_obj365-ONNX) (Apache 2.0), không gọi dịch vụ bên ngoài. Server tải model 42 MB ở lần chơi đầu tiên và cần thêm khoảng 360 MB RAM. Ảnh chỉ được xem trong bộ nhớ, không lưu và không gửi cho người kia.
- **47 món đồ** nằm ở `packages/contracts/src/hunt-objects.ts`. Thêm món mới thì phải nối nó với lớp tương ứng của model trong `apps/api/src/games/hunt-classes.ts`.
- **Kết quả từng ván được lưu** và cộng điểm vào Hành trình (xem bên dưới). Game mới chỉ cần ghi kết quả vào bảng `game_results` là được tính. Ván đang chơi chỉ nằm trong bộ nhớ nên sẽ mất nếu server khởi động lại.

## Hành trình và bảng xếp hạng

Tab Today là một bản đồ. Người dùng kiếm điểm để leo, độ cao **giữ mãi**. Song song có bảng xếp hạng tuần tính lại từ đầu mỗi thứ Hai, nên người mới vẫn có thể đứng đầu.

### Các tầng

Lên tới đỉnh Phú Sĩ thì chọn lên trời hoặc xuống biển. Đổi đường lúc nào cũng được, chỗ đã leo vẫn giữ nguyên. Đường xuống biển còn đi tiếp chín tầng nữa dưới Long Cung (xem mục sau).

| Tầng                  | Đường      | Điểm | Đèn Đấu (ván thắng) | Đèn Học (đề đậu) | Đèn Kết nối (người mới) | Có gì ở đây                            | Quà cho danh thiếp |
| --------------------- | ---------- | ---- | ------------------- | ---------------- | ----------------------- | -------------------------------------- | ------------------ |
| Núi Phú Sĩ (富士山)   | Chung      | 120  | 3                   | 1                | 2                       | Chỗ bắt đầu của mọi người              | Giấy Biển mây      |
| Biển mây (雲海)       | Lên trời   | 240  | 5                   | 2                | 3                       | 10 từ về thời tiết, mỗi trạm một từ    | Hoa văn Sao trời   |
| Sông Ngân (天の川)    | Lên trời   | 400  | 7                   | 3                | Cầu 7 nhịp              | Cầu hai người xây và điều ước          | Giấy Sông Ngân     |
| Rạn san hô (珊瑚の海) | Xuống biển | 240  | 5                   | 2                | 3                       | 10 từ về biển, mỗi trạm một từ         | Hoa văn Bong bóng  |
| Long Cung (竜宮城)    | Xuống biển | 400  | 7                   | 3                | 4                       | Chuyện Urashima Tarō, mỗi trạm một câu | Giấy Long Cung     |

Cung trăng và tầng bí mật phía trên đã có trên bản đồ nhưng chưa mở.

- **Muốn qua tầng phải đủ điểm và thắp đủ ba đèn.** Chỉ chơi game mà không học thì không lên được. Đèn chỉ tính những gì làm từ lúc vào tầng đó.
- **Đi lại giữa các tầng:** nút **Đổi tầng** trên bản đồ liệt kê mọi tầng theo thứ tự từ trời xuống đáy biển. Tầng nào đã tới hoặc cổng đã mở thì chạm là tới, lên hay xuống đều được. Tầng chưa mở thì ghi phải qua cổng nào.
- **Điểm mới tính cho tầng đang đứng.** Đứng ở tầng đã qua thì điểm không mất: phần vượt mức đi theo sang tầng tiếp theo mình tới. Quay lại tầng cũ không làm ai bị báo "vừa vượt bạn".
- **Từ tìm được ở trạm** tự vào Sổ từ.
- **Trên bản đồ chỉ hiện** bạn bè và vài người gần nhất ở cùng tầng, để đông người cũng không nặng.
- **Quà** chỉ là món thêm. Những giấy, hoa văn và khung avatar có từ trước vẫn dùng tự do.

### Chín tầng dưới Long Cung

Không ai biết trước dưới đó có gì. Bản đồ chỉ hiện một khoảng tối có ổ khóa, qua cổng tầng này mới thấy tầng kế tiếp.

| Tầng                        | Điểm | Đèn Đấu / Học / Kết nối | Có gì ở đây                                                         | Quà                                                                        |
| --------------------------- | ---- | ----------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Tàu đắm (沈没船)            | 420  | 8 / 3 / 3               | 10 kho báu, mỗi món đếm bằng một từ đếm (一枚, 二本)                | Giấy Hải đồ, hoa văn Lưới cá                                               |
| Thành cổ chìm (海底遺跡)    | 450  | 8 / 4 / 3               | 10 chữ Hán ghép từ hình (休, 明, 森)                                | Giấy Bia đá, hoa văn Hồi văn                                               |
| Biển sâu (深海)             | 480  | 9 / 4 / 3               | 10 con vật viết bằng Katakana, chưa gặp thì chỉ thấy bóng           | Khung Sứa phát sáng, giấy Biển sâu                                         |
| Núi lửa đáy biển (海底火山) | 520  | 9 / 4 / 4               | 10 từ tượng thanh (ゴロゴロ, グラグラ)                              | Khung Núi lửa ngầm, giấy Dung nham                                         |
| Rãnh Nhật Bản (日本海溝)    | 560  | 10 / 5 / 4              | 10 từ để so sánh (より, ほど, 一番)                                 | Khung Thợ lặn, giấy Đáy vực                                                |
| Vực Long Thần (竜神の淵)    | 600  | 10 / 5 / 4              | Tranh cuộn 10 cảnh kể chuyện chiếc lưỡi câu bị mất (海幸彦・山幸彦) | Khung Long Thần, giấy Vảy rồng, hoa văn Vân long                           |
| Cá trê động đất (大鯰)      | 650  | 11 / 5 / 5              | 10 từ về động đất và cách giữ an toàn                               | Khung Cá trê động đất, giấy Đá trấn, hoa văn Địa chấn                      |
| Cõi Rễ (根の国)             | 700  | 11 / 6 / 5              | 10 bộ thủ (木, 水, 火)                                              | Khung Cõi Rễ, giấy Rêu, hoa văn Dây leo                                    |
| Ga đáy biển (海底駅)        | 800  | 12 / 6 / 6              | 10 từ ở nhà ga (駅, 切符, 電車)                                     | Hiệu ứng Tuyết biển, khung Chuyến tàu cuối, giấy Vé tàu, hoa văn Đường ray |

- **Quà theo công sức.** Với khoảng 100 điểm mỗi tuần, đi hết chín tầng mất khoảng một năm. Tầng mất một tháng cho giấy và hoa văn cùng bộ, tầng năm tuần cho khung avatar, từ sáu tuần trở lên thì khung có chuyển động. Tầng cuối thêm hiệu ứng cho cả trang hồ sơ.
- **Đèn Kết nối tính cả người quen cũ,** vì không ai có đủ người mới để gặp suốt một năm. Từ lúc vào tầng, hai người đều đã nhắn cho nhau thì tính một, mỗi người một lần.
- **Người khác cũng không làm lộ.** Ai đang ở một tầng mình chưa mở thì hồ sơ và bảng tuần chỉ ghi "Ở một tầng bạn chưa mở". Bộ chọn diện mạo cũng vậy: quà của tầng chưa mở không ghi tên tầng.
- **Điểm dư mang xuống tầng sau.** Ai đã qua Long Cung từ trước thì phần vượt 400 điểm được chuyển sang Tàu đắm.
- **Thêm tầng mới:** tên tầng và đường đi, luật và quà trong `packages/contracts/src/climb.ts`, cảnh trong `apps/mobile/src/features/climb/map/hidden/`, cổng trong `apps/mobile/src/features/climb/floor/gates/`. Thiếu chỗ nào thì typecheck hoặc test báo.

### Cách tính điểm

| Việc làm                   | Điểm       | Giới hạn                                       |
| -------------------------- | ---------- | ---------------------------------------------- |
| Thắng / hoà / thua một ván | 10 / 5 / 3 | 3 ván mỗi ngày với cùng một người, bỏ ngang: 0 |
| Trò chuyện với người mới   | 5          | 5 người mỗi ngày, cả hai đều phải nhắn         |
| Đậu một đề thi thử         | 15         | Mỗi đề một lần mỗi tuần                        |

- **Bảng tuần** có hai phạm vi, Bạn bè và Thế giới, kèm ba người đứng đầu tuần trước. Bạn tập AI không có trong bảng.
- Bấm match liên tục hay nhắn thật nhiều tin thì không được điểm.
- Trận, cuộc chat và đề thi có từ trước cũng được tính một lần khi server chạy bản mới.

### Cầu và điều ước ở Sông Ngân

- **Cầu Ô Thước:** chọn một người bạn, hai bên cùng xây 7 nhịp. Ngày nào có đấu hoặc đậu đề thì phía của người đó dài thêm một nhịp. Đổi người thì nhịp của mình vẫn giữ, phía bên kia tính lại.
- **Điều ước (短冊):** mỗi người treo một câu tiếng Nhật tối đa 24 chữ cho người đi sau đọc. Chỉ nhận chữ Nhật và phải có hiragana, nên không gửi được link hay số điện thoại. Người đọc nghe được, xem hồ sơ người viết, và báo cáo được.

### Báo khi bị vượt

Khi một người bạn vượt lên, app báo "Minh Anh: Vừa vượt bạn ở trạm 7". Cùng một người thì không báo lại liên tục.

### Tài khoản để thử

Muốn xem mọi tầng và mọi món quà mà không phải leo thì thêm `TEST_ACCOUNT_PASSWORD=...` vào `apps/api/.env` rồi chạy lại API. Khi đó `mokhoa@example.com` đăng nhập được bằng mật khẩu này, đã qua đủ 14 tầng, có mọi giấy, hoa văn, khung, hiệu ứng, từ ở các trạm và con dấu của mọi thành phố. Server trên Azure cũng tạo tài khoản này khi có `TEST_ACCOUNT_PASSWORD`, để dùng được trên bản release. Code ở `apps/api/src/climb/test-account.service.ts`.

Số điểm và số đèn của từng tầng nằm ở `packages/contracts/src/climb.ts`. Server ở `apps/api/src/climb/`, bản đồ ở `apps/mobile/src/features/climb/`.

## Tin nhắn thoại

Giữ nút micro để nói rồi thả ra để gửi, trượt sang trái để hủy. Hoặc bấm một lần để ghi rảnh tay. Mỗi tin dài tối đa 1 phút. File âm thanh nằm trong database và chỉ hai người trong phòng nghe được.

## Ảnh và GIF

- **Ảnh:** mỗi lần chọn tối đa 6 ảnh, xem trước rồi mới gửi. Có thể chụp ngay: điện thoại mở app camera của máy, web mở camera ngay trong trang (chỉ trên localhost hoặc HTTPS). Chữ gõ kèm được gửi thành tin riêng để người kia sửa câu được.
- **Riêng tư:** server vẽ lại ảnh trước khi lưu, nên vị trí và thông tin máy ghi trong ảnh bị bỏ. Chỉ hai người trong phòng xem được.
- **GIF:** khi có `EXPO_PUBLIC_GIPHY_API_KEY` thì tìm trên GIPHY. Không có key thì dùng GIF anime của OtakuGIFs theo 10 nhóm cảm xúc. Nguồn này chỉ cho tải khoảng 1 GIF mỗi giây, nên app tải lần lượt.
- **Key GIPHY trong APK do GitHub build:** thêm secret `EXPO_PUBLIC_GIPHY_API_KEY` trong Settings, Secrets and variables, Actions của repo, rồi chạy "Android dev APK" với bản `release`. Bản `debug` lấy code từ máy đang chạy Expo nên dùng key trong `apps/mobile/.env` của máy đó.
- **GIF có sẵn trong máy** thì gửi bằng nút ảnh, vẫn chuyển động.

## Chạm để tra từ

Chạm vào chữ tiếng Nhật trong tin nhắn để mở bảng tra: cả câu có furigana, từ được chọn có cách đọc, nghĩa, cấp JLPT và dạng của từ (ví dụ 食べました là thể lịch sự, quá khứ của 食べる). Chạm từ khác trong câu để đổi từ.

- **Lưu để ôn:** từ vào "Sổ từ" cùng câu chat làm ví dụ (xem mục Sổ từ).
- **Từ điển nằm trên server,** không gọi dịch vụ ngoài nên không tốn lượt AI. Khoảng 206.000 từ, trong đó khoảng 3.800 từ có nghĩa tiếng Việt, gồm toàn bộ N5 đến N3. Các từ còn lại hiện nghĩa tiếng Anh.
- **Sửa hoặc thêm nghĩa tiếng Việt** trong `apps/api/src/dictionary/data/meanings-vi.tsv`, rồi chạy lại lệnh trong `README.md` cùng thư mục.

## Sổ từ

Nơi giữ mọi từ người dùng đã lưu: từ chat, từ bài đọc và từ tìm được khi leo núi. Mở bằng nút cạnh ô tìm kiếm trong Your chats, số trên nút là số từ của hôm nay.

- **Lịch ôn:** nhớ được thì lần sau cách xa hơn, lần lượt 1, 3, 7, 14, 30 rồi 60 ngày. "Hơi khó" giữ nguyên mức, "Chưa nhớ" đưa về 1 ngày. Từ mới trả lời "Nhớ rồi" thì 3 ngày sau mới hỏi lại. Mỗi nút trả lời ghi sẵn bao lâu nữa từ đó quay lại.
- **Ba nhóm:** Mới (chưa ôn lần nào), Đang học, Đã thuộc (khoảng cách từ 14 ngày trở lên). Từ đã thuộc vẫn được hỏi lại khi tới hạn.
- **Từ cho hôm nay:** mọi từ tới hạn, cộng tối đa 10 từ mới mỗi ngày. Học xong mà còn từ mới thì bấm học thêm được.
- **Trong bảng chi tiết của một từ:** "Mình thuộc từ này rồi" thì 60 ngày sau mới hỏi lại, "Học lại từ đầu" thì đưa về từ mới.
- **Xoá:** vuốt từ sang trái, hoàn tác được trong 5 giây. Những lần đã ôn vẫn tính cho chuỗi ngày học. Lưu lại từ đã xoá thì học từ đầu.
- **Tìm:** theo chữ Hán, kana, romaji hoặc nghĩa, gõ tiếng Việt không dấu cũng được.
- **Đổi lịch ôn** trong `packages/contracts/src/review-schedule.ts` (server và app dùng chung), đổi số từ mới mỗi ngày trong `apps/mobile/src/lib/learning/cards.ts`.

## Tập viết Kanji

Viết các chữ Kanji của tab Học JLPT bằng ngón tay, đúng thứ tự nét. Mở bằng nút "Tập viết" dưới bộ thẻ Kanji, hoặc chạm vào ô chữ có hình bút chì ở mặt sau của thẻ.

- **Hai cách viết:** "Viết theo mẫu" hiện cả chữ mờ, nét tiếp theo có chấm tròn chỉ đường. "Tự viết" là ô trống, phải nhớ lại.
- **Chấm từng nét ngay khi nhấc tay:** đúng thì nét trượt vào đúng chỗ. Sai thì nét mờ đi và app nói sai gì: ngược chiều, nét đó viết sau, hay chưa đúng nét. Sai 2 lần ở cùng một nét thì app chỉ nét đó.
- **"Viết thuộc"** chỉ tính khi tự viết xong cả chữ mà không xem gợi ý, viết sai rồi sửa vẫn được. Số này lưu trên máy theo từng tài khoản, tách khỏi "Đã thuộc" của thẻ, và không cộng điểm leo núi.
- **Không cần mạng, không gọi AI.** Hình các nét lấy từ KanjiVG (CC BY-SA 3.0, có ghi trong mục Nguồn hình của app). File `stroke-data.ts` do `apps/mobile/scripts/build-kanji-strokes.mjs` tạo ra, đừng sửa tay.
- **Thêm chữ Kanji vào bộ thẻ** thì phải tạo lại file đó: tải [KanjiVG](https://github.com/KanjiVG/kanjivg) về, rồi trong `apps/mobile` chạy `node scripts/build-kanji-strokes.mjs <thư mục kanji của KanjiVG>`. Nếu quên, test sẽ báo chữ nào thiếu.
- **Chấm dễ hay khó** chỉnh bằng các số ở đầu `apps/mobile/src/lib/kanji/judge-stroke.ts`. Phần chấm nằm riêng trong `src/lib/kanji` để mini game viết tay sau này dùng lại được.

## Chuỗi ngày

Mỗi cuộc chat có một chuỗi ngày: ngày nào **cả hai** đều nhắn thì tính thêm một ngày, bỏ một ngày thì về 0. Ngày đổi lúc 0 giờ theo giờ Việt Nam, dù hai người ở đâu.

- **Ngọn lửa kèm số ngày** hiện ở danh sách chat và đầu phòng chat, màu xám khi hôm nay chưa đủ hai người nhắn. Trong phòng có thanh ghi rõ đang chờ ai.
- **Chỉ tính tin nhắn thật** (chữ, ảnh, GIF, giọng nói), không tính cảm xúc hay ván game.
- **Bạn tập AI cũng có chuỗi ngày,** nên một người vẫn thử được.
- Chuỗi ngày không cộng điểm leo núi. Cách tính nằm ở `packages/contracts/src/streak.ts`.

## Thông báo

Settings có một công tắc chung "Thông báo app", thay cho phần nhắc học trước đây. Bật lên thì chọn được từng loại: tin nhắn, lời thách đấu, kết bạn, bảng xếp hạng (bị bạn vượt, có người rủ xây cầu), chuỗi ngày. Riêng chuỗi ngày do điện thoại tự nhắc lúc 20 giờ nếu có chuỗi sắp mất, không cần server và không có trên web. Lựa chọn thuộc về máy, và được gửi kèm mã push để server không gửi loại đã tắt.

| Lúc nhận        | App làm gì                                                         |
| --------------- | ------------------------------------------------------------------ |
| Đang mở app     | Hiện thanh báo ở đầu màn hình, trừ khi đang ở đúng phòng chat đó   |
| App chạy nền    | Hiện thông báo của điện thoại, hoặc của trình duyệt khi ở tab khác |
| App đã đóng hẳn | Server gửi push qua Expo. **Chưa chạy được vì thiếu cấu hình**     |

Để push chạy, nhóm cần tạo project trên EAS rồi thêm `extra.eas.projectId` vào `apps/mobile/app.json`, và nối với Firebase (FCM) cho Android. Phần code đã có sẵn ở `apps/api/src/notifications/`.

## Chặn, báo cáo và quyền riêng tư

- **Chặn** ở cuối hồ sơ người khác hoặc trong menu phòng chat. Hai bên không còn thấy nhau ở đâu trong app: ghép đôi, chat, bạn bè, hồ sơ, bản đồ leo núi, bảng tuần và điều ước. Phòng chat đóng lại, tình bạn bị gỡ. Người bị chặn không được báo. Bỏ chặn trong Settings, "Người đã chặn"; tình bạn và phòng chat cũ không tự quay lại.
- **Báo cáo** ở cùng chỗ với chặn, có 6 lý do và phần kể thêm.
- **Ẩn thành phố, ẩn trạng thái online** trong Settings, "Quyền riêng tư". Áp dụng với mọi người, kể cả bạn bè. Ai ẩn thành phố thì người khác không nhận được con dấu của họ.
- **Xoá tài khoản** ở cuối trang Settings: nhập mật khẩu rồi giữ nút 1,2 giây. Hồ sơ, tin nhắn, ảnh và điểm bị xoá khỏi server, ở cả phía người từng trò chuyện. Tài khoản chỉ dùng Google thì không hỏi mật khẩu.
- **Chưa có màn quản trị.** Tài khoản có vai trò `admin` đọc báo cáo ở `GET /social/reports` và góp ý ở `GET /feedback`.
- **Điều khoản và chính sách bảo mật** nằm ở `apps/mobile/src/features/legal/content/`, có tiếng Việt và tiếng Anh. Khi app lưu thêm dữ liệu hoặc gọi thêm dịch vụ bên ngoài thì phải sửa cả hai file và ngày cập nhật.

## Tài khoản trên một máy

- Một máy lưu được nhiều tài khoản. Đổi tài khoản ở màn chào ("Dùng tài khoản khác") hoặc trong Settings ("Chuyển tài khoản").
- Tài khoản mới dùng gần đây mở được ngay. Quá **7 ngày** không dùng, hoặc đã đăng xuất, thì phải nhập lại mật khẩu (tài khoản Google thì đăng nhập Google lại). Số ngày nằm ở `STAY_SIGNED_IN_DAYS` trong `apps/mobile/src/lib/auth/index.ts`.
- App không lưu mật khẩu, chỉ lưu phiên đăng nhập.
- Kết quả thi, tiến độ Study và bộ lọc Match tách riêng cho từng tài khoản. Mục tiêu mỗi ngày, cấp đang học và tốc độ đọc vẫn dùng chung cho cả máy.

## Tùy chỉnh hồ sơ cá nhân

Mỗi người tự tạo hồ sơ có nét riêng, và người khác thấy đúng như vậy khi bấm vào avatar của họ.

| Phần       | Người dùng chọn được                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| Avatar     | **Ảnh thật** hoặc **avatar vẽ**. Avatar vẽ có 69 kiểu của DiceBear, đổi được từng bộ phận và màu sắc nếu kiểu đó có hỗ trợ |
| Khung      | 53 khung: 46 khung dùng tự do, 7 khung là quà của các tầng dưới Long Cung                                                  |
| Danh thiếp | Giấy, hoa văn, kiểu chữ, tên bằng Kana, con dấu tên, tranh in, 3 con dấu thành phố ở mặt sau                               |
| Mùa        | Hoa anh đào, đom đóm, lá đỏ, tuyết, hoặc tự đổi theo mùa ở Nhật. Tuyết biển là quà của Ga đáy biển                         |
| Thông tin  | Tên, giới thiệu, trình độ, thành phố, tối đa 5 sở thích                                                                    |

Bấm avatar của mình ở Today để mở hồ sơ và sửa từng mục ngay tại đó, hoặc vào Settings, nút "Diện mạo". Avatar và khung hiện ở bảng xếp hạng, lúc ghép đôi, danh sách chat và phòng chat. Danh thiếp và mùa hiện khi mở hồ sơ.

Hồ sơ hiện hạng tuần, tổng điểm, **lượt thích** và trạm đang leo tới ngay dưới thành phố. Ở hồ sơ người khác, bấm vào ô trái tim để thích, bấm lần nữa để bỏ. Mỗi người thích một hồ sơ được một lần, không tự thích mình được. Lượt thích không cộng vào điểm xếp hạng.

### Danh thiếp (名刺)

- **Hai mặt, chạm để lật.** Mặt trước có avatar, tên, trình độ, thành phố và con dấu tên. Mặt sau có con dấu thành phố và tháng tham gia.
- **Nghiêng theo điện thoại.** App đọc cảm biến trọng lực, thẻ nghiêng và ánh sáng chạy theo. Trên web thì theo con trỏ chuột. Máy bật "giảm chuyển động" thì thẻ đứng yên.
- **Tên Kana tự có sẵn:** app đọc tên tiếng Việt theo cách người Nhật viết, ví dụ Trần Thiên Phú thành チャン・ティエン・フー. Người dùng sửa được.
- **Con dấu tên:** app gợi ý chữ Hán hợp với tên Việt, ví dụ Phú là 富. Người dùng tự gõ được tối đa 3 chữ Kana hoặc Kanji.
- **Ai đã chọn ảnh bìa từ trước** thì ảnh đó thành tranh in trên thẻ.

### Sổ con dấu thành phố

- **Cách nhận:** hai người trong phòng chat đều đã nhắn thì mỗi người nhận con dấu thành phố của người kia. Gửi một chiều thì chưa có.
- **Mỗi người chỉ cho một con dấu,** kể cả khi sau này họ đổi thành phố. Mỗi thành phố chỉ có một con dấu trong sổ.
- **Ai ẩn vị trí** thì người kia không nhận được con dấu.
- **Các cuộc chat cũ cũng được tính** khi mở sổ lần đầu.
- Có 162 thành phố, xếp theo nước. Bấm vào con dấu còn thiếu thì có nút tìm người ở nước đó, mở màn Match với bộ lọc đã đặt sẵn.

### Cách làm

- **Chỉ lưu lựa chọn, không lưu hình vẽ.** Server giữ kiểu vẽ, bộ phận và màu; mỗi máy tự vẽ lại bằng [DiceBear](https://www.dicebear.com). Không gọi server của họ.
- **Mỗi kiểu vẽ chỉ được đọc khi cần.** Cả 69 kiểu nặng khoảng 3,4 MB nên không nạp cùng lúc.
- **Người khác chỉ nhận thứ đang hiện.** Ai đang dùng avatar vẽ thì server không gửi ảnh thật của họ cho người khác.
- **Khung do nhóm tự làm:** viền vẽ bằng `react-native-svg`, hình trang trí lấy từ [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) của Microsoft (giấy phép MIT).
- **Thêm khung mới:** thêm tên vào `AVATAR_FRAMES` trong `packages/contracts/src/look.ts`, hình vào `apps/mobile/src/components/look/frames.ts`, và tên hiển thị vào hai file dịch. Khung là quà leo núi thì thêm cả vào `rewards` của tầng trong `packages/contracts/src/climb.ts`. Test sẽ báo nếu thiếu.

- **Font chữ Nhật đã cắt bớt:** 5 font trong `apps/mobile/assets/fonts/Card*.ttf` nặng tổng cộng khoảng 0,8 MB, chỉ giữ Kana và những Kanji hay gặp. Chữ nào không có thì máy dùng font hệ thống.
- **Thêm thành phố mới:** thêm vào `packages/contracts/src/cities.ts`, rồi thêm tên tiếng Nhật và hình con dấu vào `apps/mobile/src/lib/stamps/city-names.ts`. Thiếu thì typecheck báo lỗi.

### Giấy phép hình vẽ

Code DiceBear là MIT, nhưng mỗi kiểu vẽ có [giấy phép riêng](https://www.dicebear.com/licenses/). Một số kiểu bắt buộc ghi tên tác giả, nên màn Diện mạo có mục "Nguồn hình", đừng xoá nó. Khi thêm hình, font hoặc dữ liệu của người khác, phải thêm vào `apps/mobile/src/components/credits.ts`.

Hình trên con dấu thành phố cũng lấy từ Fluent Emoji (MIT). 5 font trên danh thiếp dùng giấy phép OFL, ghi trong `apps/mobile/assets/fonts/OFL.txt`.

### Đã xem và không chọn

- **Các bộ khung "Discord decoration" trên GitHub và npm (gồm decoprofile):** hình là của Discord. Người đăng ghi MIT hoặc CC0 không có nghĩa là họ có quyền cho dùng.
- **rn-customize-avatar:** không có bản mới từ tháng 4/2024 và phụ thuộc bản Skia rất cũ (0.1).
- **react-native-bigheads, react-native-peeps:** không có bản mới từ 2022.

### Có thể làm tiếp

- Mở Cung trăng và tầng bí mật: thêm tầng vào `CLIMB_RULES`, vẽ cảnh và đặt quà mới.
- Khung avatar mở bằng thành tích, ví dụ chuỗi ngày học hoặc số con dấu.
- Lời chào bằng giọng, câu mở lời, kệ trưng bày kết quả game, đổi danh thiếp bằng QR.

## Cần nhóm quyết định

1. Giữ cả bốn điều kiện lọc hiện có, hay bỏ bớt hoặc thêm điều kiện khác?
2. Lọc vị trí theo thành phố và theo nước như hiện tại, hay thêm lọc theo khoảng cách?
3. 46 khung có từ trước vẫn dùng tự do, 7 khung mới phải leo mới có. Có nên khóa thêm khung nào không?
4. Số điểm và số đèn của từng tầng có vừa sức không? Với khoảng 100 điểm mỗi tuần thì qua Phú Sĩ mất hơn một tuần, còn chín tầng dưới Long Cung mất khoảng một năm.
5. Tuổi tối thiểu đang ghi là 13, dưới 16 thì cần phụ huynh đồng ý. Nhóm có muốn đổi không?
