// QUY TẮC ĐỌC BỆNH ÁN - Kiên sửa ở file này.
// Mỗi từ nằm giữa hai dấu nháy đơn và có dấu phẩy phía sau: 'Oramycin',
// Không phân biệt chữ hoa, chữ thường. Đừng xoá các dấu [ ] ;

// Tăng số này mỗi lần sửa. Số hiện ở cuối trang Sao lưu trong app.
export const PHIEN_BAN = '1.3.1';

// Tên thuốc là kháng sinh
export const KHANG_SINH = [
  'Biofazolin', 'Oramycin', 'Fordamet', 'Curam', 'Biocemet', 'Klamentin',
  'Amoxiclav', 'Zinnat', 'Zinacef', 'Rocephin', 'Tienam', 'Invanz',
  'Sulperazon', 'Ofloxacin', 'Cephalexin', 'Cefdinir', 'Cefpodoxim', 'Cefadroxil',
  'Tobramycin', 'Teicoplanin', 'Colistin', 'Cefotaxim', 'Clindamycin', 'Ceftriaxon',
  'Cefazolin', 'Cefuroxim', 'Metronidazol', 'Levofloxacin', 'Ciprofloxacin', 'Moxifloxacin',
  'Amoxicillin', 'Augmentin', 'Ampicillin', 'Unasyn', 'Vancomycin', 'Gentamicin',
  'Amikacin', 'Meropenem', 'Imipenem', 'Ertapenem', 'Cefoperazon', 'Ceftazidim',
  'Cefixim', 'Cefepim', 'Piperacillin', 'Tazocin', 'Linezolid', 'Doxycyclin',
  'Azithromycin', 'Clarithromycin', 'Erythromycin', 'Roxithromycin', 'Spiramycin', 'Oxacillin',
  'Penicillin', 'Sultamicillin', 'Cefoxitin', 'Doripenem', 'Tigecyclin', 'Fosfomycin',
  'Polymyxin', 'Aztreonam', 'Ciprobay', 'Tavanic', 'Avelox', 'Tarivid',
  'Norfloxacin', 'Flagyl', 'Dalacin', 'Zithromax', 'Klacid', 'Bactrim',
  'Trimethoprim', 'Sulfamethoxazol', 'Bidiclav', 'Medoclav', 'Ofmantine', 'Tobrex',
  'Meronem', 'Tedizolid', 'Dalbavancin',
];

// Thuốc không phải kháng sinh: app sẽ không hỏi lại
export const KHONG_PHAI_KHANG_SINH = [
  'cammic', 'medsamic', 'tranexamic', 'atisolu', 'prednisolon', 'medrol',
  'dexa', 'paracetamol', 'ultradol', 'tramadol', 'ketorolac', 'algesin',
  'nefopam', 'morphin', 'fentanyl', 'ibuprofen', 'diclofenac', 'coxib',
  'prazol', 'nexium', 'ondansetron', 'vincomid', 'metoclopramid', 'vitamin',
  'calci', 'natri', 'sodium', 'kali', 'magne', 'nước cất',
  'glucos', 'glucolyte', 'ringer', 'furosemid', 'heparin', 'enoxaparin',
  'lidocain', 'bupivacain', 'propofol', 'fresofol', 'midazolam', 'zodalan',
  'diazepam', 'atropin', 'neostigmin', 'suopinchon', 'rocuronium', 'sevofluran',
  'oxy dược', 'insulin', 'albumin', 'povidon', 'captohasan', 'amlodipin',
  'losartan', 'levothyrox', 'chymotrypsin', 'alphachoay', 'cồn', 'oxy già',
];

// Có cụm này thì vết mổ là Sạch (I)
export const VET_MO_SACH = [
  'vết mổ khô', 'vết mổ không đỏ', 'vết mổ không sưng đỏ',
];

// Phẫu thuật vào các đường này: vẫn điền Sạch nhưng tô vàng để xem lại
export const MO_DUONG_TU_NHIEN = [
  'thực quản', 'dạ dày', 'ruột', 'tràng', 'hậu môn', 'túi mật',
  'đường mật', 'tụy', 'phổi', 'phế quản', 'thanh quản', 'họng',
  'hầu', 'miệng', 'lưỡi', 'amidan', 'xoang', 'tử cung',
  'âm đạo', 'bàng quang', 'niệu', 'thận', 'tiền liệt',
];

// Có cụm này thì kết thúc dẫn lưu (ngoài "rút dẫn lưu")
export const KET_THUC_DAN_LUU = [
  'không ra thêm dịch', 'không còn ra dịch', 'không còn ra máu', 'dẫn lưu hết dịch',
];

// Có cụm này thì kết thúc hậu phẫu
export const CHO_RA_VIEN = [
  'cho ra viện', 'chờ ra viện', 'cho xuất viện', 'cho bệnh nhân xuất viện', 'cho bệnh nhân ra viện',
];

// Dấu hiệu dùng để gợi ý kết luận theo CDC. App tự bỏ qua câu phủ định như "không sưng".
export const NKVM_CO_QUAN = [
  'viêm phúc mạc', 'viêm trung thất', 'mủ màng phổi', 'áp xe tồn lưu', 'áp xe ổ bụng', 'áp xe trong ổ bụng',
  'áp xe gan', 'áp xe dưới hoành', 'áp xe hố chậu', 'áp xe trung thất',
];
export const TOAC_VET_MO = [
  'toác', 'hở vết mổ', 'hở mép', 'vết mổ hở', 'tách mép', 'bung chỉ', 'bung vết mổ',
];
export const VIEM_TAI_CHO = [
  'sưng', 'phù nề', 'nề đỏ', 'nề', 'tấy đỏ', 'ửng đỏ', 'đỏ da', 'quầng đỏ', 'vết mổ đỏ', 'nóng đỏ',
];
