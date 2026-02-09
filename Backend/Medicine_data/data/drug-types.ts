// Extended Drug Type Definitions
// Cập nhật types cho hệ thống cảnh báo cá nhân hóa

export interface DrugInteraction {
  drugId: string;
  drugName: string;
  severityLevel: 'minor' | 'moderate' | 'major' | 'severe';
  effect: string;
  recommendation: string;
}

export interface DrugContraindication {
  condition: string;
  severityLevel: 'warning' | 'contraindicated' | 'absolute_contraindicated';
  reason: string;
  recommendation: string;
}

export interface OrganRisk {
  organ: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  reason: string;
}

export interface Dosage {
  adult?: string;
  children?: string;
  elderly?: string;
}

// Main Drug interface - Extended
export interface Drug {
  id: string;
  name: string;
  classification: string;
  sort: string;
  safetyLevel: 'safe' | 'caution' | 'danger';
  instructions: string;
  warning?: string;
  
  // Chi tiết thành phần
  activeIngredients?: string[];
  dosage?: Dosage;
  
  // Tác dụng lên cơ quan
  organRisks: OrganRisk[];
  
  // ⭐ MỚI: Tương tác thuốc
  interactions?: DrugInteraction[];
  
  // ⭐ MỚI: Chống chỉ định với bệnh lý
  contraindications?: DrugContraindication[];
  
  // ⭐ MỚI: Thành phần gây dị ứng
  allergens?: string[];
  
  createdAt?: any;
  updatedAt?: any;
}

// User Health Profile Types
export interface HealthCondition {
  id?: string;
  name: string;
  diagnosedDate?: string;
  severity?: 'mild' | 'moderate' | 'severe';
  notes?: string;
}

export interface Medication {
  id?: string;
  drugId: string;
  drugName: string;
  dosage?: string;
  frequency?: string;
  startDate?: string;
  endDate?: string;
  prescribedBy?: string;
  notes?: string;
  time: string; // Backward compatibility
  dateAdded?: string; // Backward compatibility
}

export interface Allergy {
  id?: string;
  allergen: string;
  reactionType?: 'mild' | 'moderate' | 'severe' | 'anaphylaxis';
  symptoms?: string[];
  diagnosedDate?: string;
  notes?: string;
}

export interface UserHealthProfile {
  dateOfBirth?: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  bloodType?: 'A' | 'B' | 'O' | 'AB';
  height?: number;
  weight?: number;
  healthConditions: (HealthCondition | string)[]; // Support both old and new format
  currentMedications: Medication[];
  allergies: (Allergy | string)[]; // Support both old and new format
}