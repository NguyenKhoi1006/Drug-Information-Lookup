export interface Drug {
  id: string;
  name: string;
  safetyLevel: 'safe' | 'caution' | 'warning';
  classification: string;
  suitableFor: string;
  instructions: string;
  manufacturer: string;
  contraindications: string;
  warning: string;
  ageGroups: ('children' | 'adults' | 'elderly')[];
}

export const mockDrugs: Drug[] = [
   {
    id: 'D001',
    name: 'Hydrocortisone (Bôi ngoài da)',
    safetyLevel: 'safe',
    classification: 'Corticosteroid bôi nhẹ',
    suitableFor: 'Trẻ em, Người lớn',
    instructions: 'Bôi 1–2 lần/ngày, lớp mỏng',
    manufacturer: 'GSK',
    contraindications: 'Không dùng đơn độc trên tổn thương da nghi ngờ nhiễm trùng',
    warning: 'Ức chế miễn dịch tại chỗ, có thể làm nặng nhiễm khuẩn/nấm/virus nếu dùng không đúng',
    ageGroups: ['children', 'adults'],
  },
  {
    id: 'D002',
    name: 'Betamethasone (Bôi ngoài da)',
    safetyLevel: 'caution',
    classification: 'Corticosteroid bôi trung bình–mạnh',
    suitableFor: 'Người lớn',
    instructions: 'Bôi 1–2 lần/ngày',
    manufacturer: 'MSD',
    contraindications: 'Viêm da quanh miệng (Perioral dermatitis), trứng cá, rosacea',
    warning: 'Có thể gây viêm da do steroid, giãn mạch, rebound nặng khi ngưng',
    ageGroups: ['adults'],
  },
  {
    id: 'D003',
    name: 'Clobetasol',
    safetyLevel: 'warning',
    classification: 'Corticosteroid bôi rất mạnh',
    suitableFor: 'Người lớn',
    instructions: 'Bôi tối đa 2 tuần',
    manufacturer: 'Leo Pharma',
    contraindications: 'Trẻ em, vùng mặt',
    warning: 'Không dùng kéo dài',
    ageGroups: ['adults'],
  },
   {
    id: 'D004',
    name: 'Benzoyl Peroxide',
    safetyLevel: 'safe',
    classification: 'Thuốc trị mụn – diệt khuẩn',
    suitableFor: 'Thanh thiếu niên, Người lớn',
    instructions: 'Bôi 1 lần/ngày',
    manufacturer: 'Galderma',
    contraindications: 'Da quá nhạy cảm',
    warning: 'Có thể gây khô, bong da',
    ageGroups: ['adults'],
  },
  {
    id: 'D005',
    name: 'Adapalene',
    safetyLevel: 'caution',
    classification: 'Retinoid bôi ngoài',
    suitableFor: 'Người lớn',
    instructions: 'Bôi buổi tối',
    manufacturer: 'Galderma',
    contraindications: 'Mang thai',
    warning: 'Tránh ánh nắng',
    ageGroups: ['adults'],
  },
  {
    id: 'D006',
    name: 'Isotretinoin',
    safetyLevel: 'warning',
    classification: 'Retinoid đường uống – mụn nặng',
    suitableFor: 'Người lớn',
    instructions: 'Uống theo liều bác sĩ',
    manufacturer: 'Roche',
    contraindications: 'Mang thai tuyệt đối',
    warning: 'Quái thai – cần tránh thai nghiêm ngặt',
    ageGroups: ['adults'],
  },
    {
    id: 'D007',
    name: 'Clotrimazole',
    safetyLevel: 'safe',
    classification: 'Kháng nấm nhóm Imidazole',
    suitableFor: 'Mọi lứa tuổi',
    instructions: 'Bôi 2–3 lần/ngày',
    manufacturer: 'Bayer',
    contraindications: 'Quá mẫn',
    warning: 'Dùng đủ liệu trình',
    ageGroups: ['children', 'adults', 'elderly'],
  },
  {
    id: 'D008',
    name: 'Ketoconazole',
    safetyLevel: 'caution',
    classification: 'Kháng nấm da',
    suitableFor: 'Người lớn',
    instructions: 'Bôi 1–2 lần/ngày',
    manufacturer: 'Janssen',
    contraindications: 'Viêm da tiết bã nặng',
    warning: 'Không dùng kéo dài',
    ageGroups: ['adults'],
  },
  {
    id: 'D009',
    name: 'Terbinafine',
    safetyLevel: 'caution',
    classification: 'Kháng nấm Allylamine',
    suitableFor: 'Người lớn',
    instructions: 'Bôi hoặc uống theo chỉ định',
    manufacturer: 'Novartis',
    contraindications: 'Bệnh gan',
    warning: 'Theo dõi men gan nếu uống',
    ageGroups: ['adults'],
  },
];
