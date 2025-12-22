export interface Drug {
  id: string;
  name: string;
  category: string;
  dosage: string;
  contraindications: string[];
  sideEffects: string[];
  interactions: string[];
  warnings?: string[];
  mechanism?: string;
  pharmacokinetics?: string;
}

export const drugsData: Drug[] = [
  {
    id: '1',
    name: 'Paracetamol',
    category: 'Giảm đau – Hạ sốt',
    dosage: 'Liều dùng: 500–1000mg mỗi 6 giờ, tối đa 4g/ngày',
    mechanism: 'Ức chế enzym cyclooxygenase (COX) ở thần kinh trung ương, làm giảm tổng hợp prostaglandin gây đau và sốt.',
    pharmacokinetics: 'Hấp thu nhanh qua đường tiêu hóa, đạt nồng độ đỉnh sau 30-60 phút. Chuyển hóa qua gan, thải trừ qua thận.',
    contraindications: [
      'Suy gan nặng',
      'Dị ứng với paracetamol',
      'Thiếu hụt G6PD nặng',
    ],
    sideEffects: [
      'Hiếm gặp: phát ban, buồn nôn',
      'Quá liều: tổn thương gan nghiêm trọng',
      'Ngứa, mề đay (hiếm)',
    ],
    interactions: [
      'Warfarin: tăng nguy cơ chảy máu nếu dùng liều cao kéo dài',
      'Rượu: tăng nguy cơ tổn thương gan',
      'Thuốc kích thích enzym gan (phenytoin, carbamazepine): giảm hiệu quả',
    ],
    warnings: [
      'Không vượt quá liều khuyến cáo',
      'Thận trọng với người có bệnh gan',
    ],
  },
  {
    id: '2',
    name: 'Ibuprofen',
    category: 'Giảm đau – Kháng viêm',
    dosage: 'Liều dùng: 200–400mg mỗi 4-6 giờ, tối đa 1200mg/ngày (không kê đơn)',
    mechanism: 'NSAID ức chế COX-1 và COX-2 không chọn lọc, làm giảm prostaglandin gây viêm và đau.',
    pharmacokinetics: 'Hấp thu nhanh, liên kết protein cao (>90%), chuyển hóa ở gan, bài tiết qua thận.',
    contraindications: [
      'Loét dạ dày – tá tràng đang hoạt động',
      'Suy tim nặng',
      'Dị ứng aspirin hoặc NSAID khác',
      'Thai kỳ 3 tháng cuối',
    ],
    sideEffects: [
      'Đau dạ dày, khó tiêu',
      'Buồn nôn, tiêu chảy',
      'Chóng mặt, đau đầu',
      'Hiếm: xuất huyết tiêu hóa, suy thận',
    ],
    interactions: [
      'Aspirin: giảm tác dụng bảo vệ tim mạch của aspirin',
      'Thuốc chống đông máu: tăng nguy cơ chảy máu',
      'Lợi tiểu, thuốc hạ áp: giảm hiệu quả',
      'Lithium: tăng nồng độ lithium trong máu',
    ],
    warnings: [
      'Thận trọng với bệnh nhân có tiền sử loét dạ dày',
      'Uống sau bữa ăn để giảm kích ứng dạ dày',
      'Tránh dùng kéo dài không có chỉ định',
    ],
  },
  {
    id: '3',
    name: 'Amoxicillin',
    category: 'Kháng sinh – Nhóm Penicillin',
    dosage: 'Liều dùng: 250–500mg mỗi 8 giờ hoặc 500–875mg mỗi 12 giờ',
    mechanism: 'Kháng sinh β-lactam ức chế tổng hợp thành tế bào vi khuẩn, gây ly giải và diệt khuẩn.',
    pharmacokinetics: 'Hấp thu tốt qua đường uống, phân bố rộng, thải trừ chủ yếu qua thận dưới dạng không đổi.',
    contraindications: [
      'Dị ứng với penicillin hoặc β-lactam',
      'Bệnh đơn nhân cầu (mononucleosis)',
    ],
    sideEffects: [
      'Tiêu chảy, buồn nôn',
      'Phát ban da',
      'Nhiễm nấm âm đạo (ở nữ)',
      'Hiếm: phản ứng dị ứng nặng (anaphylaxis)',
    ],
    interactions: [
      'Thuốc tránh thai uống: có thể giảm hiệu quả',
      'Allopurinol: tăng nguy cơ phát ban',
      'Methotrexate: tăng độc tính của methotrexate',
    ],
    warnings: [
      'Hoàn thành đủ liệu trình kháng sinh theo chỉ định',
      'Báo ngay nếu có phát ban hoặc khó thở',
      'Không tự ý dùng kháng sinh',
    ],
  },
  {
    id: '4',
    name: 'Omeprazole',
    category: 'Ức chế bơm proton (PPI)',
    dosage: 'Liều dùng: 20mg một lần mỗi sáng, uống trước bữa ăn',
    mechanism: 'Ức chế bơm H+/K+ ATPase trong tế bào thành dạ dày, giảm tiết acid mạnh và kéo dài.',
    pharmacokinetics: 'Hấp thu nhanh, chuyển hóa mạnh qua gan (CYP2C19), tác dụng kéo dài do liên kết không hồi phục.',
    contraindications: [
      'Dị ứng với omeprazole hoặc PPI khác',
      'Dùng đồng thời với nelfinavir',
    ],
    sideEffects: [
      'Đau đầu',
      'Đau bụng, buồn nôn',
      'Tiêu chảy hoặc táo bón',
      'Hiếm: thiếu vitamin B12, loãng xương (dùng lâu dài)',
    ],
    interactions: [
      'Clopidogrel: giảm hiệu quả chống đông máu',
      'Warfarin: tăng nguy cơ chảy máu',
      'Ketoconazole, itraconazole: giảm hấp thu thuốc kháng nấm',
    ],
    warnings: [
      'Không dùng quá 14 ngày liên tục mà không có chỉ định bác sĩ',
      'Có thể che giấu triệu chứng ung thư dạ dày',
    ],
  },
  {
    id: '5',
    name: 'Metformin',
    category: 'Thuốc hạ đường huyết – Biguanide',
    dosage: 'Liều dùng: Bắt đầu 500mg x2 lần/ngày, tăng dần tối đa 2000-2550mg/ngày',
    mechanism: 'Giảm sản xuất glucose ở gan, tăng độ nhạy insulin ở mô ngoại vi, giảm hấp thu glucose ở ruột.',
    pharmacokinetics: 'Hấp thu chậm ở ruột non, không chuyển hóa, thải trừ qua thận dưới dạng nguyên vẹn.',
    contraindications: [
      'Suy thận nặng (eGFR < 30 ml/phút/1.73m²)',
      'Nhiễm toan chuyển hóa cấp (nhiễm toan lactic, nhiễm toan do đái tháo đường)',
      'Suy tim mất bù cần điều trị',
      'Sốc, nhiễm trùng huyết',
    ],
    sideEffects: [
      'Buồn nôn, nôn, tiêu chảy (thường)',
      'Đau bụng, chướng hơi',
      'Vị kim loại trong miệng',
      'Hiếm: nhiễm toan lactic (nguy hiểm)',
      'Thiếu vitamin B12 (dùng lâu dài)',
    ],
    interactions: [
      'Thuốc cản quang có iod: tăng nguy cơ suy thận cấp (cần ngừng tạm thời)',
      'Rượu: tăng nguy cơ nhiễm toan lactic',
      'Thuốc lợi tiểu, corticoid: có thể ảnh hưởng kiểm soát đường huyết',
    ],
    warnings: [
      'Cần theo dõi chức năng thận định kỳ',
      'Ngừng thuốc trước khi phẫu thuật hoặc chụp CT có thuốc cản quang',
      'Báo ngay nếu có triệu chứng: khó thở, đau cơ, mệt bất thường',
    ],
  },
  {
    id: '6',
    name: 'Atorvastatin',
    category: 'Thuốc hạ lipid máu – Statin',
    dosage: 'Liều dùng: 10–80mg một lần mỗi tối',
    mechanism: 'Ức chế enzym HMG-CoA reductase, làm giảm tổng hợp cholesterol trong gan và tăng số lượng thụ thể LDL.',
    pharmacokinetics: 'Hấp thu nhanh, chuyển hóa mạnh qua CYP3A4, chu kỳ tuần hoàn gan-mật.',
    contraindications: [
      'Bệnh gan hoạt động hoặc tăng men gan dai dẳng',
      'Thai kỳ và cho con bú',
      'Dị ứng với atorvastatin',
    ],
    sideEffects: [
      'Đau cơ, yếu cơ',
      'Đau đầu',
      'Buồn nôn, khó tiêu',
      'Hiếm: rhabdomyolysis (tiêu cơ vân), tổn thương gan',
    ],
    interactions: [
      'Thuốc ức chế CYP3A4 (clarithromycin, itraconazole, cyclosporine): tăng nồng độ atorvastatin, tăng nguy cơ tác dụng phụ',
      'Gemfibrozil: tăng nguy cơ rhabdomyolysis',
      'Warfarin: tăng tác dụng chống đông',
    ],
    warnings: [
      'Theo dõi enzym gan trước và trong quá trình điều trị',
      'Báo ngay nếu có đau cơ không rõ nguyên nhân',
      'Tránh uống nước ép bưởi (ức chế CYP3A4)',
    ],
  },
  {
    id: '7',
    name: 'Cetirizine',
    category: 'Thuốc kháng histamin H1 thế hệ 2',
    dosage: 'Liều dùng: 10mg một lần mỗi ngày',
    mechanism: 'Chặn thụ thể histamin H1, làm giảm các triệu chứng dị ứng như ngứa, sổ mũi, mày đay.',
    pharmacokinetics: 'Hấp thu nhanh, ít bị chuyển hóa, thải trừ chủ yếu qua thận.',
    contraindications: [
      'Dị ứng với cetirizine hoặc hydroxyzine',
      'Suy thận giai đoạn cuối',
    ],
    sideEffects: [
      'Buồn ngủ (ít hơn thế hệ 1)',
      'Đau đầu',
      'Khô miệng',
      'Mệt mỏi',
    ],
    interactions: [
      'Rượu, thuốc ức chế thần kinh trung ương: tăng buồn ngủ',
      'Theophylline: giảm thanh thải cetirizine',
    ],
    warnings: [
      'Thận trọng khi lái xe hoặc vận hành máy móc',
      'Giảm liều ở người suy thận',
    ],
  },
  {
    id: '8',
    name: 'Amlodipine',
    category: 'Thuốc hạ huyết áp – Chẹn kênh canxi',
    dosage: 'Liều dùng: 5–10mg một lần mỗi ngày',
    mechanism: 'Chặn kênh canxi type L, làm giãn mạch ngoại biên, giảm sức cản mạch máu và huyết áp.',
    pharmacokinetics: 'Hấp thu chậm nhưng hoàn toàn, chuyển hóa ở gan, bán thải dài (30-50 giờ).',
    contraindications: [
      'Sốc tim',
      'Hẹp động mạch chủ nặng',
      'Dị ứng với amlodipine',
    ],
    sideEffects: [
      'Phù mắt cá chân',
      'Đau đầu',
      'Mệt mỏi, chóng mặt',
      'Đỏ mặt (flushing)',
    ],
    interactions: [
      'Simvastatin: tăng nồng độ simvastatin',
      'Thuốc ức chế CYP3A4: tăng nồng độ amlodipine',
    ],
    warnings: [
      'Thận trọng với bệnh nhân suy gan',
      'Theo dõi huyết áp thường xuyên',
    ],
  },
];
