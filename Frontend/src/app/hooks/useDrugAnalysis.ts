import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useUserProfile } from './Useuserprofile';
import type { Drug } from './useRealtimeDrugs';

// Types cho analysis results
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

// Cấu hình mức độ nghiêm trọng
const SEVERITY_CONFIG = {
  minor: {
    label: 'Nhẹ',
    color: 'yellow',
    icon: '⚠️',
    priority: 1
  },
  moderate: {
    label: 'Trung bình',
    color: 'orange',
    icon: '⚠️',
    priority: 2
  },
  major: {
    label: 'Nghiêm trọng',
    color: 'red',
    icon: '🚨',
    priority: 3
  },
  severe: {
    label: 'Rất nghiêm trọng',
    color: 'red',
    icon: '🚨',
    priority: 4
  },
  warning: {
    label: 'Cảnh báo',
    color: 'yellow',
    icon: '⚠️',
    priority: 1
  },
  contraindicated: {
    label: 'Chống chỉ định',
    color: 'red',
    icon: '🚫',
    priority: 3
  },
  absolute_contraindicated: {
    label: 'Tuyệt đối chống chỉ định',
    color: 'red',
    icon: '🚫',
    priority: 4
  },
  mild: {
    label: 'Nhẹ',
    color: 'yellow',
    icon: '⚠️',
    priority: 1
  }
};

export function useDrugAnalysis(selectedDrug: Drug | null) {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();
  
  const [analysis, setAnalysis] = useState<DrugAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phân tích tương tác thuốc
  const analyzeDrugInteractions = useCallback((drug: Drug): DrugInteractionWarning[] => {
    if (!profile || !profile.currentMedications || profile.currentMedications.length === 0) {
      return [];
    }

    const warnings: DrugInteractionWarning[] = [];

    // Lấy danh sách tương tác từ drug data
    if (drug.interactions && drug.interactions.length > 0) {
      drug.interactions.forEach(interaction => {
        // Kiểm tra xem người dùng có đang dùng thuốc tương tác này không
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

    // Sắp xếp theo mức độ nghiêm trọng
    return warnings.sort((a, b) => {
      const priorityA = SEVERITY_CONFIG[a.severityLevel]?.priority || 0;
      const priorityB = SEVERITY_CONFIG[b.severityLevel]?.priority || 0;
      return priorityB - priorityA;
    });
  }, [profile]);

  // Phân tích cảnh báo dị ứng
  const analyzeAllergies = useCallback((drug: Drug): AllergyWarning[] => {
    if (!profile || !profile.allergies || profile.allergies.length === 0) {
      return [];
    }

    const warnings: AllergyWarning[] = [];

    // Kiểm tra thành phần gây dị ứng
    if (drug.allergens && drug.allergens.length > 0) {
      drug.allergens.forEach(allergen => {
        // Tìm xem người dùng có dị ứng với thành phần này không
        const userAllergy = profile.allergies.find(
          allergy => allergy.toLowerCase().includes(allergen.toLowerCase()) ||
                     allergen.toLowerCase().includes(allergy.toLowerCase())
        );

        
      });
    }

    // Kiểm tra tên thuốc trực tiếp
    const isDrugAllergy = profile.allergies.some(
      allergy => drug.name.toLowerCase().includes(allergy.toLowerCase()) ||
                 allergy.toLowerCase().includes(drug.name.toLowerCase())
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

  // Phân tích chống chỉ định với bệnh lý
  const analyzeContraindications = useCallback((drug: Drug): ContraindicationWarning[] => {
    if (!profile || !profile.healthConditions || profile.healthConditions.length === 0) {
      return [];
    }

    const warnings: ContraindicationWarning[] = [];

    // Kiểm tra chống chỉ định từ drug data
    const contraindicationsArray = Array.isArray(drug.contraindications)
    ? drug.contraindications
    : drug.contraindications
        ? Object.values(drug.contraindications)
        : [];

    contraindicationsArray.forEach((contraindication: any) => {
    const drugCondition = String(contraindication.condition || '').toLowerCase();

    const hasCondition = profile.healthConditions.some((condition) => {
    const userCondition = String(condition || '').toLowerCase();
    if (!userCondition || !drugCondition) return false;

    return (
        userCondition.includes(drugCondition) ||
        drugCondition.includes(userCondition)
    );
    });

    if (hasCondition) {
        warnings.push({
        condition: contraindication.condition,
        userConditionId: contraindication.condition,
        severityLevel: contraindication.severityLevel,
        reason: contraindication.reason,
        recommendation: contraindication.recommendation,
        shouldAvoid:
            contraindication.severityLevel === 'absolute_contraindicated' ||
            contraindication.severityLevel === 'contraindicated'
        });
    }
    });


    // Phân tích dựa trên organ risks và health conditions
    if (drug.organRisks && drug.organRisks.length > 0) {
      // Map organ risks với health conditions
      const organConditionMap: Record<string, string[]> = {
        liver: ['suy gan', 'viêm gan', 'xơ gan', 'gan nhiễm mỡ'],
        kidney: ['suy thận', 'viêm thận', 'sỏi thận', 'thận mãn'],
        heart: ['suy tim', 'nhồi máu cơ tim', 'rối loạn nhịp tim', 'tim mạch'],
        stomach: ['viêm dạ dày', 'loét dạ dày', 'trào ngược'],
        lungs: ['hen suyễn', 'bpoc', 'lao phổi', 'viêm phổi'],
        brain: ['động kinh', 'parkinson', 'alzheimer', 'đột quỵ']
      };

      drug.organRisks.forEach(risk => {
        const relatedConditions = organConditionMap[risk.organ.toLowerCase()] || [];
        
        relatedConditions.forEach(conditionKeyword => {
          const hasRelatedCondition = profile.healthConditions.some(
            condition => condition.toLowerCase().includes(conditionKeyword)
          );

          if (hasRelatedCondition && risk.riskLevel !== 'safe') {
            const severityMap: Record<string, ContraindicationWarning['severityLevel']> = {
              'caution': 'warning',
              'danger': 'contraindicated'
            };

            warnings.push({
              condition: conditionKeyword,
              userConditionId: conditionKeyword,
              severityLevel: severityMap[risk.riskLevel] || 'warning',
              reason: `${drug.name} có nguy cơ ${risk.riskLevel === 'danger' ? 'cao' : 'trung bình'} đối với ${risk.organ}. ${risk.reason}`,
              recommendation: risk.riskLevel === 'danger' 
                ? `Cần tham khảo ý kiến bác sĩ trước khi sử dụng do bạn có tiền sử bệnh ${conditionKeyword}.`
                : `Sử dụng thận trọng và theo dõi chặt chẽ. Tham khảo bác sĩ nếu có triệu chứng bất thường.`,
              shouldAvoid: risk.riskLevel === 'danger'
            });
          }
        });
      });
    }

    // Loại bỏ duplicates và sắp xếp
    const uniqueWarnings = warnings.filter((warning, index, self) =>
      index === self.findIndex(w => w.condition === warning.condition)
    );

    return uniqueWarnings.sort((a, b) => {
      const priorityA = SEVERITY_CONFIG[a.severityLevel]?.priority || 0;
      const priorityB = SEVERITY_CONFIG[b.severityLevel]?.priority || 0;
      return priorityB - priorityA;
    });
  }, [profile]);

  // Tạo safety overview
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

    // Kiểm tra có cảnh báo nghiêm trọng không
    const hasCriticalAllergy = allergies.some(a => a.shouldAvoid);
    const hasCriticalInteraction = interactions.some(i => i.shouldAvoid);
    const hasCriticalContraindication = contraindications.some(c => c.shouldAvoid);

    let overallRiskLevel: SafetyOverview['overallRiskLevel'] = 'safe';
    let canUse = true;
    let mainConcerns: string[] = [];
    let generalRecommendation = '';

    // Xác định mức độ rủi ro tổng thể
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

  // Thực hiện phân tích
  const performAnalysis = useCallback(() => {
    if (!selectedDrug || !profile) {
      setAnalysis(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Phân tích từng loại cảnh báo
      const drugInteractions = analyzeDrugInteractions(selectedDrug);
      const allergyWarnings = analyzeAllergies(selectedDrug);
      const contraindicationWarnings = analyzeContraindications(selectedDrug);

      // Tạo safety overview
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

  // Auto analyze khi drug hoặc profile thay đổi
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