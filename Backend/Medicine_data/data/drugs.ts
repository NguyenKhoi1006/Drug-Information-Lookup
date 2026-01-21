export interface Drug {
  id: string;             // ID duy nhất của thuốc
  name: string;           // Tên thuốc
  sort: string;           // Nhóm tác dụng hoặc loại thuốc
  classification: string; // Phân loại dược lý
  safetyLevel: "safe" | "caution" | "danger"; // Mức độ an toàn
  suitableFor: string;    // Đối tượng sử dụng (ví dụ: Người lớn, Trẻ em)
  instructions: string;   // Hướng dẫn sử dụng
  contraindications: string; // Chống chỉ định
  warning: string;        // Cảnh báo đặc biệt
  ageGroups: ("children" | "adults" | "elderly")[]; // Nhóm tuổi phù hợp
  organRisks: OrganRisk[]; // Rủi ro theo cơ quan
  interactionTags: string[]; // Các thẻ tương tác thuốc
}

export interface OrganRisk {
  organ: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  reason: string;
}

export const mockDrugs: Drug[] = [

];
