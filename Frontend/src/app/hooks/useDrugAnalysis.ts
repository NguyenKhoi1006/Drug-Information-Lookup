import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUserProfile } from './useUserProfile';
import type { Drug } from './useRealtimeDrugs';

// Types
export interface DrugInteractionWarning {
  interactingDrugId: string;
  interactingDrugName: string;
  severityLevel: 'minor' | 'moderate' | 'major' | 'severe';
  effect: string;
  recommendation: string;
  shouldAvoid: boolean;
}

export interface AllergyWarning {
  allergen: string;
  userAllergyId: string;
  severityLevel: 'mild' | 'moderate' | 'severe';
  symptoms: string[];
  recommendation: string;
  shouldAvoid: boolean;
}

export interface ContraindicationWarning {
  condition: string;
  userConditionId: string;
  severityLevel: 'warning' | 'contraindicated' | 'absolute_contraindicated';
  reason: string;
  recommendation: string;
  shouldAvoid: boolean;
}

export interface SafetyOverview {
  overallRiskLevel: 'safe' | 'caution' | 'danger' | 'critical';
  canUse: boolean;
  mainConcerns: string[];
  generalRecommendation: string;
  warningCount: {
    interactions: number;
    allergies: number;
    contraindications: number;
  };
}

export interface DrugAnalysisResult {
  drugInteractions: DrugInteractionWarning[];
  allergyWarnings: AllergyWarning[];
  contraindicationWarnings: ContraindicationWarning[];
  safetyOverview: SafetyOverview;
}

const SEVERITY_CONFIG = {
  minor: { label: 'Nhẹ', color: 'yellow', icon: '⚠️', priority: 1 },
  moderate: { label: 'Trung bình', color: 'orange', icon: '⚠️', priority: 2 },
  major: { label: 'Nghiêm trọng', color: 'red', icon: '🚨', priority: 3 },
  severe: { label: 'Rất nghiêm trọng', color: 'red', icon: '🚨', priority: 4 },
  warning: { label: 'Cảnh báo', color: 'yellow', icon: '⚠️', priority: 1 },
  contraindicated: { label: 'Chống chỉ định', color: 'red', icon: '🚫', priority: 3 },
  absolute_contraindicated: { label: 'Tuyệt đối chống chỉ định', color: 'red', icon: '🚫', priority: 4 },
  mild: { label: 'Nhẹ', color: 'yellow', icon: '⚠️', priority: 1 }
};

const DISEASE_SYNONYMS: Record<string, string[]> = {
  'liver': ['gan', 'liver', 'hepatic', 'hepato'],
  'cirrhosis': ['xơ gan', 'cirrhosis', 'gan xơ hóa'],
  'hepatitis': ['viêm gan', 'hepatitis', 'viêm nhiễm gan', 'viem gan'],
  'liver_failure': ['suy gan', 'liver failure', 'gan suy', 'suy chức năng gan'],
  'fatty_liver': ['gan nhiễm mỡ', 'fatty liver', 'gan mỡ', 'steatosis'],
  'kidney': ['thận', 'kidney', 'renal', 'nephro', 'than'],
  'kidney_failure': ['suy thận', 'kidney failure', 'renal failure', 'thận suy'],
  'heart': ['tim', 'heart', 'cardiac', 'cardio'],
  'heart_failure': ['suy tim', 'heart failure', 'cardiac failure', 'tim suy'],
  'hypertension': ['tăng huyết áp', 'hypertension', 'huyết áp cao', 'cao huyết áp', 'cao huyet ap'],
  'stomach': ['dạ dày', 'stomach', 'gastric', 'gastro', 'da day'],
  'gastritis': ['viêm dạ dày', 'gastritis', 'viêm niêm mạc dạ dày', 'viem da day'],
  'peptic_ulcer': ['loét dạ dày', 'peptic ulcer', 'stomach ulcer', 'loét tiêu hóa', 'loet da day'],
  'lung': ['phổi', 'lung', 'pulmonary', 'respiratory', 'phoi'],
  'lungs': ['phổi', 'lungs', 'pulmonary', 'respiratory', 'phoi'],
  'asthma': ['hen suyễn', 'asthma', 'hen phế quản', 'hen', 'hen suyen'],
  'diabetes': ['đái tháo đường', 'diabetes', 'tiểu đường', 'đường huyết cao', 'tieu duong'],
  'hemophilia': ['bệnh máu khó đông', 'hemophilia', 'roi loan dong mau', 'rối loạn đông máu'],
};

const normalizeText = (text: string): string => {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/\s+/g, ' ');
};

const isMatchingCondition = (userCondition: string, drugCondition: string): boolean => {
  if (!userCondition || !drugCondition) return false;
  
  const normalizedUser = normalizeText(userCondition);
  const normalizedDrug = normalizeText(drugCondition);
  
  
  if (normalizedUser.includes(normalizedDrug) || normalizedDrug.includes(normalizedUser)) {
    return true;
  }
  
  for (const [key, synonymGroup] of Object.entries(DISEASE_SYNONYMS)) {
    const userMatches = synonymGroup.some(syn => {
      const normalizedSyn = normalizeText(syn);
      return normalizedUser.includes(normalizedSyn) || normalizedSyn.includes(normalizedUser);
    });
    
    const drugMatches = synonymGroup.some(syn => {
      const normalizedSyn = normalizeText(syn);
      return normalizedDrug.includes(normalizedSyn) || normalizedSyn.includes(normalizedDrug);
    });
    
    if (userMatches && drugMatches) {
      return true;
    }
  }
  
  const userWords = normalizedUser.split(' ').filter(w => w.length > 2);
  const drugWords = normalizedDrug.split(' ').filter(w => w.length > 2);
  
  for (const userWord of userWords) {
    for (const drugWord of drugWords) {
      if (userWord === drugWord || userWord.includes(drugWord) || drugWord.includes(userWord)) {
        return true;
      }
    }
  }
  
  return false;
};

export function useDrugAnalysis(selectedDrug: Drug | null) {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();
  
  const [analysis, setAnalysis] = useState<DrugAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeDrugInteractions = useCallback((drug: Drug): DrugInteractionWarning[] => {
    if (!profile || !profile.currentMedications || profile.currentMedications.length === 0) {
      return [];
    }

    const warnings: DrugInteractionWarning[] = [];

    if (drug.interactions && drug.interactions.length > 0) {
      drug.interactions.forEach(interaction => {
        const isUsingInteractingDrug = profile.currentMedications.some(
          med => med.drugId === interaction.drugId || med.name === interaction.drugName
        );

        if (isUsingInteractingDrug) {
          warnings.push({
            interactingDrugId: interaction.drugId,
            interactingDrugName: interaction.drugName,
            severityLevel: interaction.severityLevel,
            effect: interaction.effect,
            recommendation: interaction.recommendation,
            shouldAvoid: interaction.severityLevel === 'major' || interaction.severityLevel === 'severe'
          });
        }
      });
    }

    return warnings.sort((a, b) => {
      const priorityA = SEVERITY_CONFIG[a.severityLevel]?.priority || 0;
      const priorityB = SEVERITY_CONFIG[b.severityLevel]?.priority || 0;
      return priorityB - priorityA;
    });
  }, [profile]);

  const analyzeAllergies = useCallback((drug: Drug): AllergyWarning[] => {
    if (!profile || !profile.allergies || profile.allergies.length === 0) {
      return [];
    }

    const warnings: AllergyWarning[] = [];

    if (drug.allergens && drug.allergens.length > 0) {
      drug.allergens.forEach(allergen => {
        const userAllergy = profile.allergies.find(allergy =>
          isMatchingCondition(allergy, allergen)
        );

        if (userAllergy) {
          warnings.push({
            allergen: allergen,
            userAllergyId: userAllergy,
            severityLevel: 'severe',
            symptoms: ['Phản ứng dị ứng với thành phần này'],
            recommendation: `Cảnh báo: Bạn có tiền sử dị ứng với ${allergen}. Không nên sử dụng ${drug.name}. Vui lòng tham khảo bác sĩ.`,
            shouldAvoid: true
          });
        }
      });
    }

    const isDrugAllergy = profile.allergies.some(allergy =>
      isMatchingCondition(allergy, drug.name)
    );

    if (isDrugAllergy) {
      warnings.push({
        allergen: drug.name,
        userAllergyId: drug.name,
        severityLevel: 'severe',
        symptoms: ['Phản ứng dị ứng nghiêm trọng'],
        recommendation: `TUYỆT ĐỐI KHÔNG SỬ DỤNG ${drug.name} do bạn đã có tiền sử dị ứng với thuốc này. Vui lòng liên hệ bác sĩ ngay lập tức.`,
        shouldAvoid: true
      });
    }

    return warnings;
  }, [profile]);

  const analyzeContraindications = useCallback((drug: Drug): ContraindicationWarning[] => {
    if (!profile || !profile.healthConditions || profile.healthConditions.length === 0) {
      return [];
    }

    const warnings: ContraindicationWarning[] = [];
    const processedPairs = new Set<string>();

    // TRY TO READ contraindicationDetails FIRST, then fallback to contraindications
    let contraindicationsArray: any[] = [];
    
    // Priority 1: contraindicationDetails (array of objects with full info)
    if ((drug as any).contraindicationDetails && Array.isArray((drug as any).contraindicationDetails)) {
      contraindicationsArray = (drug as any).contraindicationDetails;
    }
    // Priority 2: contraindications as array
    else if (Array.isArray(drug.contraindications)) {
      contraindicationsArray = drug.contraindications;
    }
    // Priority 3: contraindications as object
    else if (drug.contraindications && typeof drug.contraindications === 'object') {
      contraindicationsArray = Object.values(drug.contraindications)
    }
    // Priority 4: contraindications as string - split it
    else if (typeof drug.contraindications === 'string' && (drug.contraindications as string).trim()) {
      const parts = (drug.contraindications as string).split(',').map((s: string) => s.trim()).filter(Boolean);
      contraindicationsArray = parts.map((condition: string) => ({
        condition: condition,
        severityLevel: 'warning' as const,
        reason: `Chống chỉ định với ${condition}`,
        recommendation: 'Tham khảo bác sĩ trước khi sử dụng'
      }));
    }


    if (contraindicationsArray.length > 0) {
      contraindicationsArray.forEach((contraindication: any, index) => {
        const drugCondition = String(contraindication.condition || contraindication || '');
        
        if (!drugCondition) {
          return;
        }

        let foundMatch = false;
        profile.healthConditions.forEach((userCondition: string) => {
          if (isMatchingCondition(userCondition, drugCondition)) {
            const pairKey = `contraindication-${normalizeText(userCondition)}-${normalizeText(drugCondition)}`;
            
            if (!processedPairs.has(pairKey)) {
              processedPairs.add(pairKey);
              foundMatch = true;
              
              
              warnings.push({
                condition: drugCondition, // Hiển thị tên bệnh từ DRUG DATA, không phải user
                userConditionId: userCondition, // Lưu tên bệnh của user để reference
                severityLevel: contraindication.severityLevel || 'warning',
                reason: contraindication.reason || `Chống chỉ định với ${drugCondition}`,
                recommendation: contraindication.recommendation || 'Tham khảo bác sĩ trước khi sử dụng',
                shouldAvoid:
                  contraindication.severityLevel === 'absolute_contraindicated' ||
                  contraindication.severityLevel === 'contraindicated'
              });
            } 
          }
        });
      });
    }

    return warnings.sort((a, b) => {
      const priorityA = SEVERITY_CONFIG[a.severityLevel]?.priority || 0;
      const priorityB = SEVERITY_CONFIG[b.severityLevel]?.priority || 0;
      return priorityB - priorityA;
    });
  }, [profile]);

  const createSafetyOverview = useCallback((
    interactions: DrugInteractionWarning[],
    allergies: AllergyWarning[],
    contraindications: ContraindicationWarning[]
  ): SafetyOverview => {
    const warningCount = {
      interactions: interactions.length,
      allergies: allergies.length,
      contraindications: contraindications.length
    };

    const hasCriticalAllergy = allergies.some(a => a.shouldAvoid);
    const hasCriticalInteraction = interactions.some(i => i.shouldAvoid);
    const hasCriticalContraindication = contraindications.some(c => c.shouldAvoid);

    let overallRiskLevel: SafetyOverview['overallRiskLevel'] = 'safe';
    let canUse = true;
    let mainConcerns: string[] = [];
    let generalRecommendation = '';

    if (hasCriticalAllergy) {
      overallRiskLevel = 'critical';
      canUse = false;
      mainConcerns.push('Nguy cơ dị ứng nghiêm trọng');
      generalRecommendation = 'TUYỆT ĐỐI KHÔNG SỬ DỤNG thuốc này do nguy cơ phản ứng dị ứng nghiêm trọng. Vui lòng tham khảo bác sĩ để được kê đơn thuốc thay thế an toàn.';
    } else if (hasCriticalContraindication) {
      overallRiskLevel = 'critical';
      canUse = false;
      mainConcerns.push('Chống chỉ định tuyệt đối');
      generalRecommendation = 'KHÔNG NÊN SỬ DỤNG thuốc này do tình trạng sức khỏe hiện tại của bạn. Vui lòng tham khảo ý kiến bác sĩ trước khi sử dụng.';
    } else if (hasCriticalInteraction) {
      overallRiskLevel = 'danger';
      canUse = false;
      mainConcerns.push('Tương tác thuốc nghiêm trọng');
      generalRecommendation = 'Cần thận trọng cao độ do có tương tác nghiêm trọng với thuốc bạn đang sử dụng. Tham khảo bác sĩ hoặc dược sĩ trước khi dùng.';
    } else if (contraindications.length > 0) {
      overallRiskLevel = 'caution';
      canUse = true;
      mainConcerns.push('Cần theo dõi chặt chẽ');
      generalRecommendation = 'Có thể sử dụng nhưng cần thận trọng và theo dõi sát sao. Nên tham khảo ý kiến bác sĩ để đảm bảo an toàn.';
    } else if (interactions.length > 0) {
      overallRiskLevel = 'caution';
      canUse = true;
      mainConcerns.push('Tương tác thuốc nhẹ');
      generalRecommendation = 'Có tương tác nhẹ với thuốc đang dùng. Nên tham khảo dược sĩ về cách sử dụng phù hợp.';
    } else {
      overallRiskLevel = 'safe';
      canUse = true;
      generalRecommendation = 'Thuốc này an toàn với hồ sơ sức khỏe hiện tại của bạn. Hãy sử dụng theo đúng hướng dẫn.';
    }

    return {
      overallRiskLevel,
      canUse,
      mainConcerns,
      generalRecommendation,
      warningCount
    };
  }, []);

  const performAnalysis = useCallback(() => {
    if (!selectedDrug || !profile) {
      setAnalysis(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const drugInteractions = analyzeDrugInteractions(selectedDrug);
      const allergyWarnings = analyzeAllergies(selectedDrug);
      const contraindicationWarnings = analyzeContraindications(selectedDrug);

      const safetyOverview = createSafetyOverview(
        drugInteractions,
        allergyWarnings,
        contraindicationWarnings
      );

      setAnalysis({
        drugInteractions,
        allergyWarnings,
        contraindicationWarnings,
        safetyOverview
      });
    } catch (err: any) {
      console.error('Drug analysis error:', err);
      setError(err.message || 'Lỗi khi phân tích thuốc');
    } finally {
      setLoading(false);
    }
  }, [selectedDrug, profile, analyzeDrugInteractions, analyzeAllergies, analyzeContraindications, createSafetyOverview]);

  useEffect(() => {
    performAnalysis();
  }, [performAnalysis]);

  return {
    analysis,
    loading,
    error,
    refetch: performAnalysis,
    hasWarnings: analysis ? (
      analysis.drugInteractions.length > 0 ||
      analysis.allergyWarnings.length > 0 ||
      analysis.contraindicationWarnings.length > 0
    ) : false,
    isSafe: analysis?.safetyOverview.canUse ?? true
  };
}