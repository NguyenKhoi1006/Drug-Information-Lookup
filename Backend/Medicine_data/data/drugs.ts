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
  id: 'cv-anti-1',
  name: 'Aspirin',
  safetyLevel: 'caution',
  classification: 'Kháng kết tập tiểu cầu',
  suitableFor: 'Phòng huyết khối',
  instructions: 'Uống sau ăn',
  manufacturer: 'Bayer',
  contraindications: 'Loét dạ dày',
  warning: 'Xuất huyết',
  ageGroups: ['adults', 'elderly'],
},
{
  id: 'cv-anti-2',
  name: 'Apixaban',
  safetyLevel: 'warning',
  classification: 'DOAC',
  suitableFor: 'Rung nhĩ',
  instructions: 'Uống 2 lần/ngày',
  manufacturer: 'Bristol-Myers Squibb',
  contraindications: 'Chảy máu đang tiến triển',
  warning: 'Nguy cơ xuất huyết',
  ageGroups: ['adults', 'elderly'],
}
];
