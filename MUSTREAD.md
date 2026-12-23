# MUST READ — Speaking Practice (IE307)

Hướng dẫn cho thành viên nhóm chạy Speaking từ source code. Milestone local-first: commit `587880f` trên nhánh `feat/speaking-practice`. Chưa tích hợp authentication.

## 1. Tính năng và kiến trúc

- 4 nhóm, 30 chủ đề, 150 câu tiếng Anh có bản dịch và mức độ.
- Nghe mẫu (5 WAV có sẵn, các câu khác dùng TTS của thiết bị), ghi âm, phát lại, chấm phát âm bằng OpenPronounce.
- Điểm overall, accuracy, fluency, prosody; phản hồi nhận diện từ/âm vị và Smart Retry (word → chunk → sentence). Kết quả không đáng tin cậy không được coi là điểm 0.
- Lưu một bản ghi mỗi câu trên thiết bị; lịch sử SQLite và thống kê 30 lượt gần nhất. Chưa đồng bộ theo tài khoản.
- PostgreSQL chứa catalog và schema/service lưu assessment; service lưu assessment chưa được nối với HTTP endpoint có auth.

```text
Android/iOS (Expo + Metro)
  | HTTP :3000
NestJS API -------- PostgreSQL (port tùy máy)
  | HTTP :8001 (loopback)
OpenPronounce supervisor -> 1 CPU inference worker + Piper
```

EAS chỉ build ứng dụng mobile, không chạy NestJS, PostgreSQL hay OpenPronounce.

## 2. Chuẩn bị

Khuyến nghị Windows + WSL2 Ubuntu 24.04, hoặc Linux cho inference; Android thật để tránh tốn RAM chạy emulator. Cài Git, Node.js 26 (đề xuất theo @types/node của repo, kiểm tra tương thích Expo), pnpm 12.18.0 theo root package.json, PostgreSQL, Python 3.12, FFmpeg. Android SDK/platform-tools cần cho ADB; Android Studio và JDK phù hợp Expo SDK 58 cần nếu tự build native. Có thể dùng EAS thay cho bộ công cụ build native. Không cần GPU hoặc API key dịch vụ chấm điểm.

Từ root repository (sau khi checkout nhánh chứa Speaking, hoặc main sau merge):

```bash
node --version
pnpm --version
pnpm install --frozen-lockfile
```

Nếu thiếu pnpm: `npm install -g pnpm@12.18.0`. Không tự ý sửa lockfile hay chạy expo install --fix nếu chưa thống nhất với nhóm. Trên Windows chạy Node/Metro/ADB trong PowerShell; Python inference trong WSL. Không dùng chung node_modules giữa Windows và Linux.

## 3. PostgreSQL và NestJS

Dùng database development riêng; không chạy migration/test trên production. Có thể dùng PostgreSQL sẵn có của nhóm. Ví dụ cài PostgreSQL trong Ubuntu WSL nếu chưa có:

```bash
sudo apt update
sudo apt install -y postgresql
sudo service postgresql start
sudo -u postgres psql
```

Trong psql, nếu chưa có database/user tương ứng:

```sql
CREATE ROLE ie307_dev LOGIN;
\password ie307_dev
CREATE DATABASE ie307 OWNER ie307_dev;
\q
```

Kiểm tra port thực tế bằng `pg_lsclusters`. Port mặc định thường là 5432; máy đã test dùng WSL port 5433 để tránh trùng PostgreSQL Windows. Không đổi port hoặc dừng database của thành viên khác một cách tùy tiện.

Tạo hoặc bổ sung file `apps/api/.env` (không ghi đè cấu hình khác của nhóm):

```dotenv
DATABASE_URL=postgresql://ie307_dev:YOUR_PASSWORD@127.0.0.1:5432/ie307
SPEAKING_ASSESSMENT_PROVIDER=openpronounce
OPENPRONOUNCE_URL=http://127.0.0.1:8001
OPENPRONOUNCE_TIMEOUT_MS=60000
PORT=3000
```

Thay password, port và host thực tế; URL-encode ký tự đặc biệt trong password. Không commit .env. Nếu API chạy Windows và DB trong WSL, kiểm tra kết nối localhost forwarding trước.

Drizzle config đọc DATABASE_URL từ process.env, nên export biến này trước khi migrate. Ví dụ PowerShell (thay URL bằng giá trị development của mình):

```powershell
cd apps/api
$env:DATABASE_URL = "postgresql://ie307_dev:YOUR_PASSWORD@127.0.0.1:5432/ie307"
pnpm run db:migrate
pnpm run build
pnpm run db:seed:speaking
cd ../..
```

Linux/macOS: dùng `export DATABASE_URL='postgresql://...'` thay cho cú pháp PowerShell, các lệnh pnpm giữ nguyên. Migration đã commit, không cần db:generate. Seed có thể chạy lại, giữ nguyên các ID đã tồn tại (không cập nhật nội dung cũ). Kỳ vọng catalog 4/30/150.

Terminal API tại root:

```bash
pnpm dev:api
```

Kiểm tra `http://127.0.0.1:3000/speaking/groups` bằng browser hoặc curl. Phải trả JSON danh sách nhóm. Nếu chỉ muốn test UI/catalog/recording mà chưa cài model, đặt `SPEAKING_ASSESSMENT_PROVIDER=mock` rồi restart API. Mock không chấm thật, không có điểm.

## 4. OpenPronounce — cài lần đầu

Chạy trong WSL/Linux, tại root repo (Windows ví dụ /mnt/d/.../ie307). Không dùng Python Windows cho supervisor vì sử dụng process group POSIX.

```bash
sudo apt update
sudo apt install -y python3.12 python3.12-venv ffmpeg
python3.12 -m venv ~/ie307-openpronounce
source ~/ie307-openpronounce/bin/activate
python -m pip install --upgrade pip
python -m pip install torch==2.16.0+cpu --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r tools/openpronounce/requirements.txt
python -m pip check
```

Các phiên bản trên là môi trường đã sử dụng khi phát triển, requirements chỉ pin dependency trực tiếp, chưa phải lockfile đầy đủ. Quy trình cài mới chưa được kiểm chứng trên máy thứ hai. Nếu pip không tìm thấy bản pin, báo lại nhóm thay vì tự thay version hàng loạt. Lần đầu cần Internet và dung lượng cache model; một model đã tải khoảng 1.26 GB, tổng dung lượng có thể lớn hơn. Worker thực tế từng dùng khoảng 3.3 GiB RAM; nên có tối thiểu khoảng 8 GiB RAM khả dụng cho môi trường phát triển, tùy các tiến trình khác.

### Provision cache online (một lần)

Launcher start.sh mặc định offline. Trước lần chạy đầu, tải model và Piper voice bằng warm-up thật, dưới cùng Linux user/venv sẽ chạy service:

```bash
cd tools/openpronounce
unset HF_HUB_OFFLINE TRANSFORMERS_OFFLINE
export OPENPRONOUNCE_DEVICE=cpu
export OPENPRONOUNCE_TTS=piper
export OPENPRONOUNCE_TTS_VOICE=en_US-lessac-medium
python -c 'from worker import warmup; warmup(); print("Warm-up OK")'
cd ../..
```

Đây là cách provision đề xuất dựa trên worker hiện tại; chưa chạy lại từ cache trống. Nếu lỗi tải model/voice, kiểm tra Internet, cache và traceback. Không chuyển sang gTTS làm mặc định: từng gặp HTTPS hang. Không xóa cache khi service đang chạy.

### Chạy hằng ngày

Terminal WSL riêng, tại root:

```bash
source ~/ie307-openpronounce/bin/activate
bash tools/openpronounce/start.sh
```

Đợi worker warm-up. Terminal WSL khác:

```bash
curl -f http://127.0.0.1:8001/health
curl -f http://127.0.0.1:8001/ready
```

Health 200 chỉ cho biết HTTP process sống; ready 200 mới cho biết worker sẵn sàng. Busy có thể xuất hiện khi đang inference. Từ Windows kiểm tra thêm `curl.exe http://127.0.0.1:8001/ready`. Nếu không kết nối được, kiểm tra WSL localhost forwarding hoặc chạy API cùng môi trường Linux (cài dependencies riêng).

Smoke test từ root WSL:

```bash
curl -f -F "file=@apps/mobile/assets/audio/speaking/say-that-again.wav" \
  -F "expected_text=Could you say that again?" -F "lang=en" \
  http://127.0.0.1:8001/pronunciation
```

Test qua NestJS:

```bash
curl -f -F "audio=@apps/mobile/assets/audio/speaking/say-that-again.wav" \
  -F "referenceText=Could you say that again?" \
  http://127.0.0.1:3000/speaking/assess
```

Giữ service loopback, không public port 8001. Mỗi lần chỉ xử lý một inference; 503 nghĩa là busy/chưa ready, 504 là timeout, worker tự recovery. Đợi ready rồi thử lại, không spam. Idle warm-up mặc định 600 giây, có thể tạm tắt bằng OPENPRONOUNCE_IDLE_WARMUP_SECONDS=0 nhưng latency sau idle có thể tăng. Audio WAV/M4A, tối đa 10 MiB và 30 giây decoded, reference tối đa 500 ký tự. Dừng bằng Ctrl+C.

## 5. Mobile — chọn một cách build

Repo đã có expo-dev-client, expo-audio, expo-sqlite, expo-notifications, react-native-mmkv và react-native-nitro-modules. Không coi Expo Go là môi trường test đầy đủ vì native module riêng. Script dev mặc định là expo start. Tại milestone này eas.json và EAS project ID chỉ tồn tại local, không thuộc commit; chưa xác nhận nhóm trưởng dùng EAS. Không copy project ID/credentials cá nhân.

### A. Android development build local (không cần Expo account)

Cài Android Studio, SDK, JDK theo tài liệu Expo; thêm adb vào PATH. Bật Developer options và USB debugging trên điện thoại, cắm cáp và chấp nhận RSA prompt.

```powershell
adb devices
cd apps/mobile
pnpm exec expo run:android --device
```

Lệnh build native và cài app lên máy thật, có thể mất thời gian lần đầu. Không cần emulator. Nếu nhóm đã có APK development tương thích với native dependencies hiện tại thì bỏ qua build, cài APK tin cậy của nhóm. Không commit thư mục native generated nếu nhóm dùng Expo CNG; không chạy prebuild --clean nếu có native code cần giữ.

#### Build lỗi ở phần C++ trên Windows

Trên Windows, `expo run:android` có thể lỗi ở các module C++ như react-native-screens, react-native-nitro-modules và react-native-worklets. Đã gặp hai lỗi, cả hai đều do máy chứ không do code:

- **`ninja: error: mkdir(...): No such file or directory`** hoặc **`manifest 'build.ninja' still dirty after 100 tries`**: pnpm tạo đường dẫn file dài khoảng 340 ký tự, mà ninja 1.10.2 đi kèm CMake của Android SDK không xử lý được đường dẫn quá 260 ký tự. Cần ninja 1.12 trở lên. Các bản CMake 3.22.1 và 3.30.5 trong SDK đều đi kèm ninja 1.10.2, nên đổi bản CMake không giải quyết được.
- **`ld.lld: error: undefined symbol: operator new`** (hoặc `operator delete`): Android SDK nằm trong đường dẫn có dấu cách, thường vì tên user Windows có dấu cách. CMake đổi đường dẫn đó sang tên ngắn 8.3, `clang++.exe` thành `CLANG_~1.EXE`, và clang không còn link thư viện C++.

Cách sửa chỉ áp dụng trên máy mình, không commit gì. Tên user không có dấu cách thì bỏ qua bước 1 và dùng thẳng đường dẫn SDK.

1. Kiểm tra Windows đã bật long paths: `(Get-ItemProperty HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem).LongPathsEnabled` phải ra `1`. Nếu ra `0` thì cần quyền admin để bật.
2. Tạo đường dẫn SDK không có dấu cách và một bản CMake 3.22.1 dùng ninja mới. Tải `ninja-win.zip` từ trang phát hành chính thức <https://github.com/ninja-build/ninja/releases> (đã dùng bản 1.13.2) rồi giải nén.

   ```powershell
   New-Item -ItemType Directory C:\Android
   New-Item -ItemType Junction -Path C:\Android\Sdk -Target "$env:LOCALAPPDATA\Android\Sdk"
   Copy-Item C:\Android\Sdk\cmake\3.22.1 C:\Android\cmake-3.22.1-ninja -Recurse
   Copy-Item <thư mục giải nén>\ninja.exe C:\Android\cmake-3.22.1-ninja\bin\ninja.exe -Force
   ```

3. Ghi vào `apps/mobile/android/local.properties`. Thư mục `android/` do Expo sinh ra và không commit, nên mỗi khi nó bị xoá hoặc sinh lại thì phải ghi lại file này.

   ```properties
   sdk.dir=C:/Android/Sdk
   cmake.dir=C:/Android/cmake-3.22.1-ninja
   ```

4. Đặt `ANDROID_HOME=C:\Android\Sdk`. Nếu trước đó đã build hỏng, xoá cache C++ cũ rồi mới chạy lại `pnpm exec expo run:android --device`:

   ```powershell
   Get-ChildItem node_modules\.pnpm -Directory | ForEach-Object { Get-ChildItem "$($_.FullName)\node_modules\*\android\.cxx" -Directory -Force -ErrorAction SilentlyContinue } | ForEach-Object { Remove-Item -LiteralPath ("\\?\" + $_.FullName) -Recurse -Force }
   ```

### B. EAS Cloud Build (máy yếu hoặc chia sẻ APK)

Khuyến nghị nhóm trưởng tạo/quản lý một Expo project chung, cấp quyền thành viên cần build, giữ signing credentials trong tài khoản nhóm. Một người build APK rồi chia sẻ cho nhóm qua link nội bộ; không cần mỗi người build riêng. Không tự relink project đã thuộc nhóm.

Từ apps/mobile (không phải root monorepo):

```bash
pnpm dlx eas-cli login
pnpm dlx eas-cli build:configure
```

Kiểm tra apps/mobile/eas.json có profile tương đương:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    }
  }
}
```

Nếu file đã có profile khác, chỉ bổ sung development, không ghi đè. Nhóm trưởng duyệt project owner/ID và cấu hình trước khi commit. Chạy:

```bash
pnpm dlx eas-cli build --platform android --profile development
```

Cài APK từ link build tin cậy. EAS cần Internet, tài khoản và quota khả dụng; không đảm bảo miễn phí/vô hạn. APK cài từ build khác chữ ký có thể cần gỡ bản cũ (mất dữ liệu local); backup nếu cần. EAS không upload secrets hoặc database/model cache: kiểm tra file được đóng gói, .gitignore/.easignore trước build.

### C. iOS

Local native build cần macOS/Xcode: `pnpm exec expo run:ios --device` từ apps/mobile. EAS iOS trên thiết bị thật cần signing/provisioning và quyền Apple phù hợp; hỏi nhóm trưởng. Không dùng ADB cho iOS. Chưa xác nhận E2E iOS tại milestone này.

### D. Quy ước cho PR đổi phần native

Phần native là code Android/iOS đi kèm app, không phải JavaScript. PR đổi phần native khi thêm, gỡ hoặc đổi phiên bản một gói có code native, như expo-notifications hay expo-sqlite, hoặc khi sửa `plugins`, `android`, `ios` trong app.json. Sau khi PR như vậy được gộp, app dev cũ có thể lỗi ngay khi mở, nên cả nhóm phải cài bản build mới.

- Tách thành PR riêng, không gộp chung với thay đổi chỉ có JavaScript.
- Dòng đầu nội dung PR ghi "⚠️ Cần build lại app dev", kèm tên gói và lý do thêm.
- Thêm gói bằng `pnpm expo install <tên gói>` trong apps/mobile để đúng phiên bản của SDK. PR làm đổi lockfile thì xin nhóm đồng ý trước, như mục 2.
- Trước khi gộp, chốt người build APK development theo mục A hoặc B. Gộp xong thì build ngay, gửi link cho nhóm và báo trong nhóm chat.
- Có nhiều gói native sắp thêm thì gom vào cùng một lần build, để mọi người chỉ phải cài lại một lần.

## 6. Kết nối điện thoại với API và Metro

### Android USB (khuyến nghị, đã dùng khi test)

PowerShell, tại máy chạy API và Metro:

```powershell
adb devices
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3000 tcp:3000
adb reverse --list
cd apps/mobile
$env:EXPO_PUBLIC_API_URL = "http://127.0.0.1:3000"
pnpm exec expo start --dev-client --localhost --clear
```

Mở development app đã cài, chọn Metro server (localhost:8081) hoặc nhấn a trong terminal nếu phù hợp. Nếu run:android đã mở Metro thì dừng Metro cũ trước khi chạy lệnh này. Không cần reverse 8001: điện thoại chỉ gọi NestJS. ADB reverse cần thiết lập lại khi ngắt kết nối/reboot nếu mapping mất.

### Wi-Fi LAN (Android/iOS)

Điện thoại và máy dev cùng mạng tin cậy, lấy IP LAN máy dev (ipconfig trên Windows). Ví dụ IP 192.168.1.20, thay bằng IP thực:

```powershell
cd apps/mobile
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.20:3000"
pnpm exec expo start --dev-client --lan --clear
```

Linux/macOS dùng export EXPO_PUBLIC_API_URL=... thay cú pháp PowerShell. Mở QR bằng development client. Kiểm tra URL /speaking/groups trên browser điện thoại; cho phép firewall port 3000/8081 trên mạng private nếu cần. Không tắt firewall toàn bộ. Nếu API ở WSL, LAN forwarding/bind cần cấu hình riêng; ưu tiên USB trên Android. Nếu iOS chặn HTTP local do native security policy, dùng cấu hình dev được nhóm duyệt hoặc HTTPS. Metro tunnel không tự tunnel API.

Có thể đặt EXPO_PUBLIC_API_URL trong apps/mobile/.env.local thay cho biến terminal. Đây là URL công khai trong JS bundle, không đặt secret ở EXPO_PUBLIC_*. Nếu không đặt, app suy ra host từ Expo hostUri và port 3000; nên đặt rõ để tránh sai khi tunnel/USB. Restart Metro khi đổi URL. Không cần rebuild APK khi chỉ sửa JS/TS; rebuild khi thay native dependencies/plugins/config.

## 7. Kiểm tra trên điện thoại

1. Mở Speaking, chọn group → topic → phrase.
2. Nghe mẫu, cấp quyền microphone, ghi âm ngắn, dừng và nghe lại.
3. Assess, xem transcript/điểm hoặc thông báo không đủ tin cậy.
4. Thử đọc sai và Smart Retry nếu được đề xuất.
5. Save recording, chuyển câu rồi quay lại, load/play/delete bản lưu.
6. Xem history, latest/best; đóng app mở lại, xác nhận dữ liệu local còn.
7. Xóa lịch sử một câu, xác nhận không ảnh hưởng câu khác.

## 8. Troubleshooting

| Triệu chứng             | Kiểm tra                                                         |
| ----------------------- | ---------------------------------------------------------------- |
| Catalog trống           | DATABASE_URL, migrate, seed, GET /speaking/groups                |
| Network request failed  | API URL, adb reverse, LAN/firewall, API đang chạy                |
| Metro không kết nối     | Dev client đúng SDK/native build, port 8081, USB/LAN             |
| Native module missing   | Không dùng Expo Go; rebuild dev client tương thích               |
| Build C++ lỗi (Windows) | Đường dẫn quá dài hoặc có dấu cách, xem mục 5.A                  |
| Không có điểm           | Mock provider, unreliable result hoặc model chưa ready           |
| 503/504                 | /ready, worker log, đợi recovery; không chạy nhiều inference     |
| 502                     | Nest log, OpenPronounce URL, response schema, worker log         |
| 400/422                 | WAV/M4A hợp lệ, audio không rỗng, giới hạn file/thời lượng       |
| Model cache missing     | Provision online cùng Linux user/venv trước offline startup      |
| Không nghe được         | Quyền mic, media volume, TTS English voice, audio route          |
| Port đã dùng            | Xác định process đang chiếm port, không kill DB/service của nhóm |

## 9. Test và trạng thái bàn giao

Từ root: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`. API build: `pnpm -F api run build`. Python fake-worker tests (Linux/WSL, không cần model): từ tools/openpronounce chạy `python3 -m unittest -v test_supervisor`.

Database integration scripts ở apps/api/test/speaking-attempt-db.sql và speaking-attempt-concurrent.sh. Script concurrent hardcode database development ie307, postgres, port 5433; chỉ chạy nếu đúng môi trường test hoặc điều chỉnh bản local phù hợp. Không chạy production.

Kết quả local được báo cáo: 50 API + 19 mobile + 7 supervisor tests PASS; 10/10 mobile checklist; DB constraints và concurrent duplicate PASS; 50/50 inference stress, P95 5.025s trước hardening cuối; 30 phút idle với warm-up, request 3.801s. Đây không phải benchmark độ chính xác phát âm người thật. GitHub CI, cài mới trên máy thứ hai, license OpenPronounce/model/voice và production deployment cần xác minh riêng.

Auth chưa được sửa. Sau khi nhóm có auth: nối verified user identity vào persistence service, thêm endpoint lịch sử/assessment, kiểm tra ownership/idempotency và chính sách guest-to-account sync. Không nhận userId tùy ý từ client. Không đưa endpoint chưa auth lên Internet.

## 10. Tài liệu tham khảo

- [OpenPronounce service trong repo](tools/openpronounce/README.md)
- [Expo local development build](https://docs.expo.dev/guides/local-app-development/)
- [Expo Android cloud development build](https://docs.expo.dev/tutorial/eas/android-development-build/)
- [Expo monorepo EAS](https://docs.expo.dev/build-reference/build-with-monorepos/)
- [Expo development client](https://docs.expo.dev/develop/development-builds/use-development-builds/)
