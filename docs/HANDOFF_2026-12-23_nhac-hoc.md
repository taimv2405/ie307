# Handoff ngày 23/12/2026: nhắc học bằng thông báo

**Nhánh:** `feat/study-reminders`, tách từ `main` sau #55.

Nút Nhắc học trong Cài đặt giờ đã có tác dụng. Bật lên thì app xin quyền thông báo, rồi mỗi ngày gửi một thông báo đúng giờ đã chọn, kèm số thẻ đến hạn và vài từ cần ôn. Chạm vào thông báo sẽ mở màn Ôn tập. Đã chạy test và thử trên web, **chưa thử trên điện thoại thật**.

> **Báo nhóm trước khi gộp.** Sau khi gộp, ai còn dùng bản app dev cũ sẽ **gặp lỗi ngay khi mở app**, kể cả khi không dùng Nhắc học. Lý do: app tải `expo-notifications` lúc vừa khởi động, mà bản cũ chưa có phần code gốc của gói này. Nên hẹn cả nhóm build lại một lần ngay sau khi gộp.

## Chạy thử sau khi kéo nhánh về

1. `pnpm install`.
2. **Build lại app trên điện thoại**, vì nhánh này thêm gói native `expo-notifications`. Bản app cũ đang cài sẽ báo lỗi thiếu module native ngay khi mở. Cách build xem mục 5 của `MUSTREAD.md`, ví dụ `pnpm exec expo run:android --device` trong `apps/mobile`.
3. Đăng nhập, vào **Cài đặt**, bấm chuông cạnh chữ **Học tập**, bật Nhắc học rồi bấm **Cho phép**.
4. Bấm **Gửi thử sau 5 giây**, thoát ra màn hình chính của máy. Thông báo đến thì chạm vào, app phải mở màn Ôn tập.

## Đã làm

| Phần            | Nội dung                                                                   |
| --------------- | -------------------------------------------------------------------------- |
| Lịch nhắc       | Đặt sẵn 7 lần nhắc cho 7 ngày tới, mỗi lần một nội dung riêng              |
| Nội dung        | Số thẻ đến hạn và tối đa 3 từ. Ngày không có thẻ thì nhắc chung            |
| Chạm mở app     | Có thẻ thì mở Ôn tập, không có thì mở Hôm nay                              |
| Xin quyền       | Chỉ hỏi khi người học bật nhắc. Bị từ chối thì công tắc tắt lại            |
| Chọn giờ        | Hai bánh xe giờ và phút cuộn vòng như báo thức iPhone, chọn được từng phút |
| Gửi thử         | Nút gửi một thông báo sau 5 giây để thử nhanh                              |
| Tiếng Anh, Việt | Nội dung thông báo theo ngôn ngữ của app                                   |

## Cách hoạt động

- **Đặt lại lịch:** mỗi khi bật hoặc tắt, đổi giờ, thẻ thay đổi, sang ngày mới, đổi ngôn ngữ hoặc mở app, app xoá các lần nhắc cũ rồi đặt lại 7 lần mới. Thay đổi liền nhau, như lúc đang ôn, được gom lại sau 1 giây.
- **Vì sao không dùng nhắc lặp lại hằng ngày:** lặp lại thì ngày nào nội dung cũng giống nhau, không ghi được số thẻ của từng ngày.
- **Đăng xuất hoặc tắt nhắc** thì huỷ hết lịch đã đặt.
- **Android:** thông báo đi qua kênh "Nhắc học" có mức ưu tiên cao để hiện banner. Android 13 trở lên phải có kênh trước thì mới hiện hộp xin quyền, nên app tạo kênh trước khi hỏi.
- **App đang mở** thì thông báo vẫn hiện banner.
- **Web** không có thông báo. Hộp Nhắc học ghi "chỉ có trên app điện thoại", và bản web không tải `expo-notifications`.

### File chính

| Việc cần sửa                          | File                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Chọn ngày, giờ và nội dung nhắc       | `apps/mobile/src/lib/reminders/plan.ts`                                                                |
| Gọi `expo-notifications`              | `apps/mobile/src/lib/reminders/notifications.ts`                                                       |
| Bản rỗng cho web                      | `apps/mobile/src/lib/reminders/notifications.web.ts`                                                   |
| Khi nào đặt lại lịch, mở màn khi chạm | `apps/mobile/src/lib/reminders/index.ts`                                                               |
| Hộp Nhắc học trong Cài đặt            | `apps/mobile/src/features/settings/components/reminder-dialog.tsx`                                     |
| Bánh xe chọn giờ                      | `apps/mobile/src/components/wheel-picker.tsx`, `features/settings/components/reminder-time-picker.tsx` |
| Chữ trong thông báo                   | khối `reminders` trong `apps/mobile/src/lib/i18n/locales/*/translation.json`                           |
| Icon và màu thông báo Android         | plugin `expo-notifications` trong `apps/mobile/app.json`                                               |

## Đã kiểm tra

- 82 test app (20 test mới), typecheck, lint và prettier đều qua.
- Thử trên web: đăng nhập, Hôm nay, gói Coffee, Ôn tập, Nhặt, Tình huống, Cài đặt, bật và tắt Nhắc học, cuộn hai bánh xe giờ và phút vòng qua 00. Không còn lỗi hay cảnh báo trong console.
- Thử trên emulator Android (Pixel 9, Android 17), ngày 23/12:
  - Bật nhắc: có 7 lịch báo đúng giờ đã chọn, mỗi ngày một cái.
  - Gửi thử: thông báo tới sau khoảng 5 giây. Chạm vào thì mở màn Ôn tập, cả khi app đang mở, đang chạy nền hay đã bị tắt hẳn.
  - Nhắc thật: đặt giờ nhắc cách hiện tại 4 phút thì thông báo tới, trễ 2 phút rưỡi. Ngày không có thẻ đến hạn, thông báo ghi "Time to study" và chạm vào thì mở tab Hôm nay.
  - Đổi giờ: lịch cũ bị huỷ hết, 7 lịch mới theo giờ mới.
  - Tắt nhắc: không còn lịch nào.
- **Chưa thử:**
  - Máy Android thật và iOS.
  - Nội dung thông báo khi có thẻ đến hạn (số thẻ và tối đa 3 từ); phần này mới có unit test.
  - Đăng xuất thì huỷ lịch.
  - Người dùng từ chối quyền thông báo.

## Hạn chế đã biết

- **Chỉ tính thẻ của ngôn ngữ đang học.** Đang học tiếng Anh thì thẻ tiếng Nhật không được nhắc.
- **Lịch chỉ có 7 ngày.** Không mở app quá 7 ngày thì hết nhắc, mở lại app là lịch được đặt tiếp.
- **Android có thể nhắc trễ tới 1 tiếng.** App không xin quyền báo thức chính xác, nên Android coi lịch nhắc là báo thức không chính xác và được giao muộn hơn giờ đã đặt. Lịch đặt trước càng lâu thì khoảng trễ cho phép càng dài, tối đa 1 tiếng: nhắc lúc 08:00 có thể tới bất kỳ lúc nào từ 08:00 đến 09:00.
  - Xem khoảng trễ của từng lịch bằng `adb shell dumpsys alarm`, dòng `origWhen=… window=+1h0m0s0ms` của gói `io.github.taimv2405.ie307`.
  - Muốn nhắc đúng giờ thì phải xin quyền báo thức chính xác. Android 14 trở lên mặc định không cấp quyền này, và Google Play chỉ cho app báo thức hoặc lịch dùng nó. Chưa xem `expo-notifications` của SDK 58 có hỗ trợ không.
- **Bánh xe chọn giờ trên Android:** một lần vuốt chậm xuống đúng 1 hàng thì bánh xe bật về chỗ cũ. Vuốt nhanh hoặc dài hơn thì bình thường. Mới thấy một lần, bằng thao tác giả lập qua adb.
- **Icon thông báo** dùng `android-icon-monochrome.png`, hiện vẫn là icon mặc định của Expo. Đổi icon app thì đổi cả file này.
- **Kênh Android đã tạo thì không đổi được mức ưu tiên.** Muốn đổi phải đặt id kênh mới.
- **Mục tiêu mỗi ngày** vẫn chưa giới hạn số thẻ, nên số thẻ trong thông báo có thể lớn hơn mục tiêu.

## Cần nhóm quyết định

1. **Đổi `pnpm-lock.yaml`:** thêm `expo-notifications@~58.1.12` kéo theo 4 gói nhỏ, không đổi bản của gói nào đang có. `MUSTREAD.md` yêu cầu thống nhất trước khi đổi lockfile.
2. **Build lại app chung:** ai đang dùng APK của nhóm cần bản build mới có `expo-notifications`, nếu không thì mở app là lỗi. Nên chốt ai build và gửi APK trước khi gộp.
3. **Ngày không có thẻ đến hạn** có nên nhắc không? Hiện vẫn nhắc "Đến giờ học rồi" và mở tab Hôm nay.

## Ghi chú khi chạy trên máy

- **Thử nhanh trên web** cần `react-dom` và `react-native-web` trong `apps/mobile/node_modules`, mà `package.json` không còn khai báo hai gói này.
- **`pnpm -F api db:seed:speaking` chưa chạy được với PGlite**, nên dùng `DATABASE_URL=pglite://.pgdata` thì phần luyện nói không có câu.
- **Trên web, mở luyện nói** làm Metro báo lỗi `wa-sqlite.wasm` của `expo-sqlite`. Lỗi này có từ trước nhánh này.

## Việc tiếp theo, theo thứ tự đề xuất

1. Thử trên máy Android thật và iOS, cùng các phần chưa thử ở trên: nội dung thông báo khi có thẻ đến hạn, đăng xuất, từ chối quyền.
2. Cho **mục tiêu mỗi ngày** giới hạn số thẻ, rồi ghi đúng số đó trong thông báo.
3. Thêm nút **ôn ngay trên thông báo**, trả lời mà không cần mở app.
