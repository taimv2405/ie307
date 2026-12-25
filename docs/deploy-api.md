# API trên Azure

Merge PR có đổi API, `packages/contracts` hoặc file cài đặt chung vào `main` thì workflow `Deploy API` tự build image, chạy migration, rồi thay bản đang chạy. Build hoặc migration lỗi thì bản cũ vẫn chạy.

Mọi thứ nằm trong resource group `ie307`, khu vực Malaysia West. Đừng chuyển API sang East Asia (Hong Kong), Gemini không hỗ trợ ở đó.

| Tên             | Là gì                                       |
| --------------- | ------------------------------------------- |
| `ie307-api`     | API, luôn chạy đúng 1 bản                   |
| `ie307-migrate` | Job chạy migration, dùng cùng image với API |
| `ie307-db-*`    | PostgreSQL 18                               |
| `ie307acr*`     | Kho image                                   |

## Trước khi merge

- **Có biến môi trường mới** thì thêm vào `ie307-api` trước. Workflow chỉ thay image, không đọc `.env.example`.
- **Migration xoá hoặc đổi tên cột** chạy ngay vào dữ liệu demo, trong khi bản API cũ còn chạy thêm một lúc. Nên tách thành hai PR: PR đầu bỏ chỗ dùng cột, PR sau mới xoá cột.

```bash
az containerapp secret set -g ie307 -n ie307-api --secrets ten-secret=GIA_TRI
az containerapp update -g ie307 -n ie307-api --set-env-vars TEN_BIEN=secretref:ten-secret
```

## Giữ nguyên bản demo

Tắt tự deploy từ tối hôm trước, demo xong thì bật lại và chạy tay một lần để lên bản mới nhất.

```bash
gh workflow disable deploy-api.yml
gh workflow enable deploy-api.yml
gh workflow run deploy-api.yml
```

## Xem lỗi

```bash
az containerapp logs show -g ie307 -n ie307-api --tail 100
az containerapp job execution list -g ie307 -n ie307-migrate -o table
```

## Vì sao Dockerfile viết như vậy

- `public-hoist-pattern=zod`: `packages/contracts` chỉ khai báo `zod` là peer dependency, nên bản cài production không có `zod` cho nó và API không khởi động được.
- `rm -rf expo* react-native*…`: `drizzle-orm` có driver tuỳ chọn cho `expo-sqlite`, kéo theo cả React Native vào image dù API không dùng.
- `rm -rf onnxruntime-node…/win32` và `darwin`: gói nhận diện đồ vật kèm sẵn bản cho Windows và macOS, nặng hơn 200 MB mà image không dùng.
- API chỉ chạy 1 bản vì bộ đếm giới hạn gọi AI, các ván mini game và kết nối chat đều nằm trong RAM, chạy nhiều bản thì mỗi bản giữ riêng.

Game săn đồ vật tải model 42 MB ở lần chơi đầu tiên sau mỗi lần deploy và cần thêm khoảng 360 MB RAM. Nếu API bị khởi động lại lúc có người chơi, kiểm tra RAM của `ie307-api` trước.
