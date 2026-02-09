// Merged Drug Type Definitions
// Kết hợp cấu trúc hiện tại với hệ thống cảnh báo cá nhân hóa

export interface OrganRisk {
  organ: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  reason: string;
}

// ⭐ MỚI: Tương tác thuốc chi tiết
export interface DrugInteraction {
  drugId: string;              // ID thuốc tương tác
  drugName: string;            // Tên thuốc tương tác
  severityLevel: 'minor' | 'moderate' | 'major' | 'severe';
  effect: string;              // Mô tả tác dụng tương tác
  recommendation: string;      // Khuyến nghị xử lý
}

// ⭐ MỚI: Chống chỉ định theo bệnh lý cụ thể
export interface ContraindicationDetail {
  condition: string;           // Tên bệnh lý (VD: "Suy gan", "Cao huyết áp")
  severityLevel: 'warning' | 'contraindicated' | 'absolute_contraindicated';
  reason: string;              // Lý do chống chỉ định chi tiết
  recommendation: string;      // Khuyến nghị cụ thể
}

// ⭐ MỚI: Liều lượng theo nhóm tuổi
export interface Dosage {
  adult?: string;
  children?: string;
  elderly?: string;
}

// Main Drug Interface - MERGED
export interface Drug {
  id: string;                  // ID duy nhất của thuốc
  name: string;                // Tên thuốc
  sort: string;                // Nhóm tác dụng hoặc loại thuốc
  classification: string;      // Phân loại dược lý
  safetyLevel: "safe" | "caution" | "danger"; // Mức độ an toàn
  suitableFor: string;         // Đối tượng sử dụng (ví dụ: Người lớn, Trẻ em)
  instructions: string;        // Hướng dẫn sử dụng
  contraindications: string;   // Chống chỉ định (text chung)
  warning: string;             // Cảnh báo đặc biệt
  ageGroups: ("children" | "adults" | "elderly")[]; // Nhóm tuổi phù hợp
  organRisks: OrganRisk[];     // Rủi ro theo cơ quan
  interactionTags: string[];   // Các thẻ tương tác thuốc
  
  // ⭐ THÊM MỚI cho hệ thống cảnh báo cá nhân hóa
  activeIngredients?: string[];        // Thành phần hoạt chất
  dosage?: Dosage;                     // Liều lượng theo nhóm tuổi
  interactions?: DrugInteraction[];    // Tương tác thuốc chi tiết
  contraindicationDetails?: ContraindicationDetail[]; // Chống chỉ định chi tiết
  allergens?: string[];                // Thành phần có thể gây dị ứng
  
  // Metadata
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
  time?: string;          // Backward compatibility
  dateAdded?: string;     // Backward compatibility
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
  healthConditions: (HealthCondition | string)[]; // Support both formats
  currentMedications: Medication[];
  allergies: (Allergy | string)[]; // Support both formats
}

// Mock/Sample data structure
export const mockDrugs: Drug[] = [
  // Sample data sẽ được thêm vào đây
];

// Helper function để convert old format sang new format
export function normalizeDrug(drug: any): Drug {
  return {
    id: drug.id,
    name: drug.name,
    sort: drug.sort,
    classification: drug.classification,
    safetyLevel: drug.safetyLevel,
    suitableFor: drug.suitableFor,
    instructions: drug.instructions,
    contraindications: drug.contraindications,
    warning: drug.warning,
    ageGroups: drug.ageGroups || [],
    organRisks: drug.organRisks || [],
    interactionTags: drug.interactionTags || [],
    
    // New fields with fallbacks
    activeIngredients: drug.activeIngredients || [],
    dosage: drug.dosage || {},
    interactions: drug.interactions || [],
    contraindicationDetails: drug.contraindicationDetails || [],
    allergens: drug.allergens || [drug.name], // Default to drug name
    
    createdAt: drug.createdAt,
    updatedAt: drug.updatedAt
  };
}

// Helper function để check compatibility
export function isDrugCompatible(
  drug: Drug, 
  userProfile: UserHealthProfile
): {
  compatible: boolean;
  warnings: string[];
  severity: 'safe' | 'caution' | 'danger' | 'critical';
} {
  const warnings: string[] = [];
  let maxSeverity: 'safe' | 'caution' | 'danger' | 'critical' = 'safe';
  
  // Check allergies
  if (drug.allergens && userProfile.allergies) {
    const allergyMatches = drug.allergens.filter(allergen => 
      userProfile.allergies.some(userAllergy => {
        const allergyStr = typeof userAllergy === 'string' 
          ? userAllergy 
          : userAllergy.allergen;
        return allergyStr.toLowerCase().includes(allergen.toLowerCase()) ||
               allergen.toLowerCase().includes(allergyStr.toLowerCase());
      })
    );
    
    if (allergyMatches.length > 0) {
      warnings.push(`Cảnh báo dị ứng: ${allergyMatches.join(', ')}`);
      maxSeverity = 'critical';
    }
  }
  
  // Check drug interactions
  if (drug.interactions && userProfile.currentMedications) {
    const interactionMatches = drug.interactions.filter(interaction =>
      userProfile.currentMedications.some(med => 
        med.drugId === interaction.drugId || 
        med.drugName === interaction.drugName
      )
    );
    
    if (interactionMatches.length > 0) {
      interactionMatches.forEach(match => {
        warnings.push(`Tương tác với ${match.drugName}: ${match.effect}`);
        if (match.severityLevel === 'severe' || match.severityLevel === 'major') {
          if (maxSeverity !== 'critical') maxSeverity = 'danger';
        } else if (match.severityLevel === 'moderate') {
          if (maxSeverity === 'safe') maxSeverity = 'caution';
        }
      });
    }
  }
  
  // Check contraindications
  if (drug.contraindicationDetails && userProfile.healthConditions) {
    const contraindicationMatches = drug.contraindicationDetails.filter(contra =>
      userProfile.healthConditions.some(condition => {
        const conditionStr = typeof condition === 'string' 
          ? condition 
          : condition.name;
        return conditionStr.toLowerCase().includes(contra.condition.toLowerCase()) ||
               contra.condition.toLowerCase().includes(conditionStr.toLowerCase());
      })
    );
    
    if (contraindicationMatches.length > 0) {
      contraindicationMatches.forEach(match => {
        warnings.push(`Chống chỉ định với ${match.condition}: ${match.reason}`);
        if (match.severityLevel === 'absolute_contraindicated') {
          maxSeverity = 'critical';
        } else if (match.severityLevel === 'contraindicated') {
          if (maxSeverity !== 'critical') maxSeverity = 'danger';
        } else if (match.severityLevel === 'warning') {
          if (maxSeverity === 'safe') maxSeverity = 'caution';
        }
      });
    }
  }
  
  return {
    compatible: maxSeverity !== 'critical',
    warnings,
    severity: maxSeverity
  };
}