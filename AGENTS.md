# Giám sát vết mổ: hướng dẫn cho AI sửa mã

Web app tĩnh, chạy trên điện thoại, đọc PDF bệnh án (EMR) ngay trên máy. Người dùng là nhân viên kiểm soát nhiễm khuẩn, không biết lập trình. Trả lời bằng tiếng Việt, ngắn, dễ hiểu.

## Bắt buộc
- Kho công khai. Không thêm bệnh án, ảnh, tên, mã bệnh nhân, khoá API. Kiểm tra chỉ dùng dữ liệu giả.
- Không gửi dữ liệu ra ngoài: không thêm máy chủ, CDN, thống kê, API AI. Không nới Content-Security-Policy trong `index.html`.
- Không đổi tên cơ sở dữ liệu IndexedDB `vetmo`, kho `cases`/`meta`, khoá `id`, hay tên trường đã lưu. Ca cũ và tệp sao lưu cũ phải mở được. Thêm trường mới thì phải chạy được khi trường đó chưa có.
- Trước khi xong: `node kiem-tra/kiem-tra.mjs` phải đạt. Sửa quy tắc đọc thì thêm tình huống giả tương ứng. Không xoá hay sửa kết quả mong đợi chỉ để cho đạt.
- Giữ HTML, CSS, JavaScript thuần. Không chuyển sang React, Vite, TypeScript, Tailwind. Không thêm thư viện, máy chủ, Gemini API, cơ sở dữ liệu đám mây. Không tạo lại app từ đầu, chỉ sửa đúng chỗ được yêu cầu.
- Xem trước: `npm run dev` (cổng 3000, `xem-truoc.mjs`). Không sửa `xem-truoc.mjs`, `kiem-tra/dong-goi.mjs`, `.github/`.
- Mỗi lần lưu vào `main`, GitHub tự kiểm tra. Đạt thì app trên điện thoại được cập nhật, không đạt thì giữ bản cũ.
- Lần sửa nào cũng tăng `PHIEN_BAN` trong `quy-tac.js`, kể cả khi người dùng không nhắc.
- Giao diện: chữ ngắn, chuyên nghiệp, không emoji, dùng tốt ở màn hình rộng 375px. Mọi chữ từ PDF phải qua `h()` trước khi đưa vào HTML.

## File
- `quy-tac.js`: danh sách từ ngữ. Ưu tiên sửa ở đây.
- `reader.js`: tách chữ (`readPdf`) và đọc trường (`parseRecord`). Hàm thuần, không đụng giao diện.
- `app.js`: giao diện, lưu, thống kê, sao lưu, xuất CSV, nhận chữ trên ảnh xét nghiệm.
- `sw.js`: chạy ngoại tuyến. Thêm file mới thì phải thêm vào `CODE` hoặc `FIXED`.
- `vendor/`: pdf.js, tesseract. Nằm ở nhánh `thu-vien`, không có trong mã này. Khi xem trước, `xem-truoc.mjs` tự lấy từ app đang chạy.

## Quy tắc nghiệp vụ đã thống nhất
- Chỉ đọc 6 loại phiếu: Hành chính, Chăm sóc, Phẫu thuật, Tờ điều trị, Xét nghiệm, Tiền mê.
- Loại vết mổ: ưu tiên loại ghi trong phiếu phẫu thuật. Không có thì "vết mổ khô / không đỏ" là Sạch (I). Có mủ, toác, nhiễm khuẩn thì để trống. Mổ vào đường tự nhiên thì tô vàng.
- Hậu phẫu: từ lần ghi đầu tiên sau mổ đến tờ điều trị "cho ra viện". Số ngày = kết thúc trừ bắt đầu.
- Dẫn lưu: bắt đầu ở tờ điều trị đầu tiên ghi "dẫn lưu ra dịch". Kết thúc khi rút hoặc "không ra thêm dịch", lấy ngày sớm hơn. "Chưa ra thêm dịch" không phải kết thúc. **Không bao giờ lấy ngày ra viện thay thế**: thiếu thì để trống, tô vàng.
- Kháng sinh có 3 nhóm: trước mổ, dự phòng, sau mổ. Một thuốc có thể ở hai nhóm. Ngày mổ có y lệnh cả trước và sau mổ. Chỉ nhận tên thuốc có kèm liều.
- Không nhận kháng sinh theo đuôi "-mycin", vì trùng thuốc hoá trị (Bleomycin, Mitomycin).
- Kết luận theo CDC chỉ là gợi ý, kèm căn cứ. Người dùng bấm Lưu mới là chốt. Gợi ý không được ghi đè kết luận đã lưu.
- Không chắc thì để trống hoặc tô vàng (`low`), không đoán.
