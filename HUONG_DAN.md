# Hướng dẫn sửa app Giám sát vết mổ trên điện thoại

- App để dùng hằng ngày: https://ksnkbvubkh2026-max.github.io/giam-sat-vet-mo/
- Chỗ chat để sửa app: https://aistudio.google.com/apps/79ccac09-723b-41c8-b9ca-7c5e5221e5ef

Mở cả hai bằng Chrome, không mở trong Zalo. Chỗ chat cần đăng nhập Google bằng tài khoản của khoa. Nếu báo **Page not found**, máy đang dùng tài khoản khác, hãy đổi sang tài khoản của khoa.

**Quan trọng:** chỗ chat chỉ để sửa app. Không tải bệnh án thật lên đó, không gửi tên hay mã bệnh nhân. Nhập ca bệnh thì dùng app hằng ngày.

## Sửa app bằng chat

1. Mở chỗ chat, bấm biểu tượng **Chat** ở góc dưới bên trái.
2. Viết yêu cầu, ví dụ:

   > Bệnh án ghi "vết mổ khô, không rỉ dịch". App đang để trống phân loại vết mổ. Đúng phải là Sạch (I). Sửa giúp tôi, thêm tình huống này vào phần kiểm tra rồi chạy kiểm tra.

3. Đợi trả lời xong, bấm biểu tượng con mắt để xem trước.
4. Bấm bánh răng ở góc trên bên phải, chọn **GitHub** (vuốt hàng nút trên cùng sang trái nếu chưa thấy). Bấm **Push changes to GitHub** ở cuối trang. Hiện khung xanh **currently in sync** là đã lưu.
5. Đợi khoảng 2 phút, đóng app hằng ngày rồi mở lại. Vào **Sao lưu**, xem số phiên bản ở cuối trang đã đổi chưa.

Nếu số phiên bản không đổi, bản sửa chưa đạt kiểm tra và app vẫn giữ bản cũ. Quay lại chat, viết: "Chạy node kiem-tra/kiem-tra.mjs và sửa các lỗi." Sau đó lưu lại như bước 4.

Mục GitHub có thể báo có thay đổi mới cần lấy về (**Pull**). Khi đó bấm **Pull changes to Google AI Studio** trước rồi mới sửa.

**Không bấm** Publish, Remix, hay Sync to a new repository. Các nút đó tạo ra app khác, không cập nhật app đang dùng.

## Sau khi sửa

Thử lại 1–2 bệnh án đã biết chắc kết quả trên app hằng ngày trước khi dùng cho ca mới. Phần kiểm tra tự động chỉ thử các tình huống mẫu, không bảo đảm đúng với mọi bệnh án.

## Khi sửa xong bị sai

Viết trong chat: "Bỏ lần sửa vừa rồi, trả lại như trước, tăng số phiên bản." Xem trước, rồi lưu như bước 4.

Ca bệnh nằm trên điện thoại, không nằm trong mã, nên sửa app không xoá ca. Vẫn nên bấm **Sao lưu** trước khi sửa.

## Không cần sửa app

Khi app hỏi "Thuốc khác. Chạm vào nếu là kháng sinh", chỉ cần chạm vào tên thuốc. Máy đó sẽ nhớ.
