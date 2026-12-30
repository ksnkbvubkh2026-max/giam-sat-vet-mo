# Hướng dẫn sửa app Giám sát vết mổ trên điện thoại

- App: https://ksnkbvubkh2026-max.github.io/giam-sat-vet-mo/
- Mã nguồn: https://github.com/ksnkbvubkh2026-max/giam-sat-vet-mo
- Cần đăng nhập GitHub bằng tài khoản của khoa: `ksnkbvubkh2026-max`

**Quan trọng:** trang mã nguồn này ai cũng xem được. Không đưa bệnh án, ảnh, tên hay mã bệnh nhân lên đây. Không gửi bệnh án thật cho AI.

## Không cần sửa mã

Khi app hỏi "Thuốc khác. Chạm vào nếu là kháng sinh", chỉ cần chạm vào tên thuốc. Máy đó sẽ nhớ. Muốn mọi máy đều nhớ thì làm theo Cách 1.

## Cách 1: Thêm hoặc bớt từ ngữ (miễn phí)

Dùng khi cần thêm tên kháng sinh, hoặc thêm câu bác sĩ hay ghi về vết mổ khô, hết dẫn lưu, cho ra viện, dấu hiệu nhiễm khuẩn.

1. Mở https://github.com/ksnkbvubkh2026-max/giam-sat-vet-mo/edit/main/quy-tac.js
2. Tìm đúng nhóm rồi thêm từ mới, ví dụ `'Tên thuốc',` (có hai dấu nháy đơn và dấu phẩy).
3. Tăng số ở dòng `PHIEN_BAN`, ví dụ `1.3.0` thành `1.3.1`.
4. Bấm **Commit changes**, chọn **Create a new branch**, bấm **Propose changes**, rồi **Create pull request**.
5. Đợi khoảng 1 phút:
   - Dấu xanh: bấm **Merge pull request**, rồi **Confirm merge**.
   - Dấu đỏ: **không bấm Merge**. Bấm vào dấu đỏ để xem dòng ghi `LỖI`, sửa lại, hoặc bấm **Close pull request** để bỏ.
6. Đợi 1–2 phút, mở lại app. Vào **Sao lưu**, xem số phiên bản ở cuối trang đã đổi chưa.

## Cách 2: Nhờ AI sửa hoặc thêm tính năng

Dùng khi cần thay đổi lớn hơn, ví dụ thêm mục mới, thêm báo cáo. Cần một công cụ AI sửa được mã trên GitHub, thường là gói trả phí. Ví dụ ứng dụng Claude (gói Pro trở lên):

1. Mở ứng dụng Claude, vào **Code**, kết nối GitHub của khoa, chọn `giam-sat-vet-mo`.
2. Dán yêu cầu theo mẫu:

   > Đọc AGENTS.md trước. Tôi cần sửa: (mô tả).
   > Bệnh án ghi: "(chép câu đó, bỏ tên và mã bệnh nhân)".
   > App đang ra: (…). Đúng phải là: (…).
   > Thêm một tình huống giả vào phần kiểm tra, chạy kiểm tra, rồi tạo pull request. Không tự merge.

3. Mở pull request trên GitHub, làm tiếp từ bước 5 của Cách 1.

## Sau khi cập nhật

Thử lại 1–2 bệnh án đã biết chắc kết quả trước khi dùng cho ca mới. Dấu xanh chỉ cho biết các tình huống mẫu vẫn đúng, không bảo đảm đúng với mọi bệnh án.

## Quay về bản cũ khi bị hỏng

1. Vào https://github.com/ksnkbvubkh2026-max/giam-sat-vet-mo/pulls?q=is%3Amerged
2. Mở lần sửa gần nhất, bấm **Revert**, rồi **Create pull request**.
3. Đợi dấu xanh, bấm **Merge pull request**.

Ca bệnh nằm trên điện thoại, không nằm ở đây, nên sửa hay quay về bản cũ không xoá ca. Vẫn nên bấm **Sao lưu** trước khi cập nhật.
