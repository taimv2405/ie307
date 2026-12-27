<p align="center">
  <img src="apps/mobile/assets/images/icon.png" width="112" alt="Icon Mizuchi: rồng nước uốn thành chữ あ" />
</p>

# Mizuchi みずち

App học tiếng Nhật cùng người khác: ghép hai người đang học để trò chuyện, chơi game bằng tiếng Nhật và cùng leo núi. Đồ án môn IE307.

Mizuchi (蛟) là rồng nước trong truyện cổ Nhật. Mã app `io.github.taimv2405.ie307` và link `ie307://` vẫn mang tên cũ, đừng đổi, vì đăng nhập Google và widget dựa vào đó.

## Trong app có gì

| Tab           | Làm được gì                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Xếp hạng**  | Bản đồ leo núi từ Phú Sĩ lên trời hoặc xuống biển, bảng điểm tuần với bạn bè                                                                                                               |
| **Ghép đôi**  | Tìm người đang học theo trình độ, nơi ở, mục đích, sở thích. Chat có ảnh, GIF, tin nhắn thoại, chạm để tra từ, và 5 game: Nối từ, Săn đồ vật, Karuta, Quần vợt câu, Phiến đá hai thứ tiếng |
| **Luyện thi** | Đề thi thử JLPT N5 đến N1, xem lại câu sai, lịch sử điểm                                                                                                                                   |
| **Học JLPT**  | Thẻ từ vựng, Kanji và ngữ pháp, kiểm tra nhanh, phiên học 15 phút, tập viết Kanji từng nét, nhập bài đọc bằng camera                                                                       |
| **Cài đặt**   | Hồ sơ, danh thiếp, thông báo, quyền riêng tư, đổi tài khoản                                                                                                                                |

Ngoài ra có Sổ từ để ôn theo lịch, luyện đọc theo giọng mẫu, và widget ôn thẻ trên màn hình chính Android.

Luật chi tiết của từng phần nằm trong [docs/y-tuong-chinh.md](docs/y-tuong-chinh.md).

## Chạy lần đầu

Cần Git, [Node.js 26](https://nodejs.org) và pnpm 12.18 (`npm install -g pnpm@12.18.0`). Không cần cài PostgreSQL.

**1. Cài package và tạo file cấu hình**

```bash
git clone https://github.com/taimv2405/ie307.git
cd ie307
pnpm install --frozen-lockfile
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
```

**2. Dùng database nhúng.** Trong `apps/api/.env`, sửa dòng đầu thành:

```dotenv
DATABASE_URL=pglite://.pgdata
```

**3. Mở hai terminal.** Chạy API trước, vì lệnh đó build luôn phần dùng chung mà app cần.

```bash
pnpm dev:api
```

```bash
pnpm -F mobile dev
```

API sẵn sàng khi <http://localhost:3000/health> trả về `"status":"ok"`. Mở <http://localhost:8081> bằng trình duyệt để xem bản web, rồi đăng ký một tài khoản bất kỳ. Đừng bấm `w` ở terminal: Expo sẽ đòi cài thêm gói và sửa lockfile.

Lần mở web đầu tiên có thể báo lỗi `Failed to get the SHA-1`, chỉ cần tắt rồi chạy lại `pnpm -F mobile dev`.

Bản web đủ để làm giao diện. Đọc chữ trong ảnh, widget, và cảm giác chạm thì phải thử trên điện thoại.

## Chạy trên điện thoại Android

Expo Go **không chạy được** app này, vì app có phần native riêng. Cài bản dev của nhóm:

1. Mở [Android dev APK](https://github.com/taimv2405/ie307/actions/workflows/android-dev-apk.yml) trên GitHub, chọn lần chạy mới nhất của `main`, tải file APK về máy rồi cài. Máy ảo cần bản `x86_64`: bấm **Run workflow** rồi chọn.
2. Chạy API và app như trên, mở app, chọn máy tính của bạn trong danh sách.

| Kết nối    | Cần làm                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Cùng Wi-Fi | Để trống `EXPO_PUBLIC_API_URL`, app tự tìm API trên máy tính. Cho phép cổng 3000 và 8081 qua tường lửa        |
| Cáp USB    | `adb reverse tcp:8081 tcp:8081` và `adb reverse tcp:3000 tcp:3000`, rồi chạy `pnpm -F mobile dev --localhost` |

Chỉ sửa code TypeScript thì app tự tải lại. Khi `app.json` hoặc thư viện native đổi thì phải cài APK mới.

Muốn tự build thì cần JDK 17 và Android Studio, rồi chạy trong `apps/mobile`:

```bash
pnpm expo prebuild -p android --clean
pnpm expo run:android
```

## Các key trong `.env`

Thiếu key nào thì chỉ phần đó không chạy, app vẫn mở bình thường. Xin key ở nhóm hoặc tự tạo theo link trong `.env.example`.

| Key                                       | File               | Không có thì                                                                     |
| ----------------------------------------- | ------------------ | -------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`                          | `apps/api/.env`    | Bạn tập AI chỉ trả lời câu soạn sẵn, không tra được cụm từ bằng AI trong bài đọc |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | `apps/api/.env`    | Không luyện đọc theo giọng mẫu được                                              |
| `SMTP_USER`, `SMTP_PASS`                  | `apps/api/.env`    | Không đặt lại mật khẩu bằng email được                                           |
| `TEST_ACCOUNT_PASSWORD`                   | `apps/api/.env`    | Không có tài khoản thử đã mở sẵn mọi tầng và quà                                 |
| `EXPO_PUBLIC_GIPHY_API_KEY`               | `apps/mobile/.env` | Ô GIF dùng nguồn OtakuGIFs thay cho GIPHY                                        |

Các mã `GOOGLE_*_CLIENT_ID` có sẵn là của chung cả nhóm, đừng thay.

**Đừng đặt key bí mật ở biến bắt đầu bằng `EXPO_PUBLIC_`**, vì chúng nằm luôn trong app và ai cũng đọc được.

## Database

- **Database nhúng** nằm ở `apps/api/.pgdata`, tự cập nhật bảng mỗi lần API khởi động. Muốn làm lại từ đầu thì tắt API rồi xoá thư mục đó.
- **PostgreSQL thật**, giống bản trên server: giữ nguyên `DATABASE_URL` của `.env.example`, rồi chạy:

  ```bash
  docker compose -f apps/api/compose.yaml up -d
  pnpm -F api db:migrate
  ```

- **Đổi cấu trúc bảng:** sửa trong `apps/api/src/database/schema/`, chạy `pnpm -F api db:generate`, rồi commit cả thư mục mới trong `apps/api/drizzle/`. Đừng sửa migration đã merge.

## Cấu trúc repo

```text
apps/mobile          App Expo SDK 58 (React Native)
  src/app            Mỗi file là một màn hình
  src/features       Code của từng tính năng
  src/components     Thành phần dùng chung
  src/lib            Gọi API, lưu trên máy, ngôn ngữ, giao diện
apps/api             API NestJS 12
  src/<tính năng>    social, climb, games, exam, readings, ...
  drizzle            Migration
packages/contracts   Kiểu dữ liệu và luật chung của app và API
docs                 Tài liệu của nhóm và đề bài
```

App gọi API qua HTTP, riêng chat, ghép đôi và game dùng thêm WebSocket. API lưu vào PostgreSQL, gọi Gemini cho phần AI và Azure Speech cho phần luyện đọc.

Tính năng cần dữ liệu mới thì bắt đầu từ `packages/contracts`, rồi tới API, rồi tới app.

## Quy trình làm việc

1. **Mở issue và tự gán mình** trước khi làm, để không ai làm trùng.
2. Tạo nhánh từ `main` mới nhất: `feat/...`, `fix/...`, `docs/...`, `chore/...`. Mỗi việc một nhánh, một PR.
3. Chạy kiểm tra trước khi push:

   ```bash
   pnpm format:check
   pnpm lint
   pnpm typecheck
   pnpm test
   ```

   Chỉ kiểm tra một phần thì thêm tên, ví dụ `pnpm -F mobile test` hoặc `pnpm -F api test climb`.

4. Mở PR. Phải qua **Check** và **Validate PR title** mới merge được.
5. Merge xong thì đóng issue. PR có đổi API sẽ tự lên server, nên xem [docs/deploy-api.md](docs/deploy-api.md) trước khi merge nếu có biến môi trường mới hoặc migration xoá cột.

**Tiêu đề PR** trở thành tin nhắn commit trên `main`, viết bằng tiếng Anh theo mẫu `loại(phần): mô tả`, chữ đầu của mô tả viết thường, dài tối đa 65 ký tự:

```text
feat(study): practice writing kanji
fix(auth): keep the code step open
```

Loại hay dùng: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`.

## Quy ước chung

- **Thư viện:** không tự sửa `pnpm-lock.yaml` hay chạy `expo install --fix` khi chưa thống nhất với nhóm. Thêm thư viện cho app bằng `pnpm expo install <tên>` trong `apps/mobile`. Chỉ dùng pnpm, không dùng `npm install`.
- **Bí mật:** không commit `.env`, không đưa key hay project ID cá nhân vào repo. Repo này công khai.
- **API mới** phải yêu cầu đăng nhập (`AuthGuard`), vì merge là lên Internet.
- **Thư mục `android/` và `ios/`** do Expo tạo ra, không sửa tay và không commit. Cấu hình trong `app.json`.
- **Chữ trên màn hình** nằm ở `apps/mobile/src/lib/i18n/locales/`, luôn thêm cả tiếng Việt và tiếng Anh.
- **Hình, font, dữ liệu của người khác** phải ghi nguồn trong `apps/mobile/src/components/credits.ts`.
- **Lưu thêm dữ liệu hoặc gọi thêm dịch vụ ngoài** thì cập nhật chính sách trong `apps/mobile/src/features/legal/content/`, cả hai ngôn ngữ.
- **File do script tạo** thì chạy lại script, không sửa tay: `land-mask.ts`, `stroke-data.ts` và các file `.br`.
- **Đổi luật hay cách hoạt động** của một tính năng thì sửa luôn [docs/y-tuong-chinh.md](docs/y-tuong-chinh.md) trong cùng PR.

## Hay gặp

| Hiện tượng                                | Cách xử lý                                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| App báo lỗi mạng trên điện thoại          | Kiểm tra API đang chạy, cùng Wi-Fi, tường lửa mở cổng 3000. Dùng cáp thì chạy lại `adb reverse` |
| Không tìm thấy `@ie307/contracts`         | `pnpm -F @ie307/contracts build`                                                                |
| Báo thiếu native module                   | APK cũ hơn code, tải APK mới                                                                    |
| Kéo `main` về rồi lỗi lạ                  | `pnpm install --frozen-lockfile`, rồi chạy lại API để cập nhật database                         |
| Đổi `.env` của app mà không thấy tác dụng | Tắt rồi chạy lại `pnpm -F mobile dev --clear`                                                   |
| Muốn thử ghép đôi khi chỉ có một mình     | `node apps/api/scripts/simulate-learners.mjs` khi API đang chạy trên máy                        |

## Phần chưa xong

- **Thông báo khi app đã đóng hẳn** chưa chạy, còn thiếu project EAS và Firebase.

## Tài liệu

| File                                              | Nội dung                                                |
| ------------------------------------------------- | ------------------------------------------------------- |
| [docs/y-tuong-chinh.md](docs/y-tuong-chinh.md)    | Ý tưởng, luật từng tính năng, việc cần nhóm quyết định  |
| [docs/deploy-api.md](docs/deploy-api.md)          | API trên Azure, xem lỗi, giữ nguyên bản demo            |
| [docs/ket-qua-tra-tu.md](docs/ket-qua-tra-tu.md)  | Kết quả so sánh các model AI cho phần tra từ            |
| [docs/course](docs/course)                        | Đề bài, cách nộp và cách chấm của môn                   |
| [Nguồn đề thi](apps/api/src/exam/data/SOURCES.md) | Đề lấy từ đâu, cách sửa hoặc thêm đề                    |
| [Từ điển](apps/api/src/dictionary/data/README.md) | Nguồn từ điển, cách sửa nghĩa tiếng Việt                |
| [Dữ liệu game](apps/api/src/games/data/README.md) | Từ và chữ dùng trong các game                           |
| [AGENTS.md](AGENTS.md)                            | Chỉ dẫn cho AI viết code, có thêm file riêng ở từng app |
