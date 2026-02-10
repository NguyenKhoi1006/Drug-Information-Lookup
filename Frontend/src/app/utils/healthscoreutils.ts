// healthScoreUtils.ts - Utility functions for health score calculation

export interface DailyCheckIn {
  date: string;
  metrics: {
    sleep: number;
    stress: number;
    activity: number;
  };
  nutrition: {
    properMeals: boolean;
    spicyOily: boolean;
    lateNight: boolean;
  };
  medications: string[];
  timestamp: string;
}

export interface HealthScore {
  totalScore: number; // 0-100
  sleepPenalty: number;
  stressPenalty: number;
  activityPenalty: number;
  trend: 'improving' | 'stable' | 'declining';
  daysAnalyzed: number;
}

export interface HealthWarning {
  id: string;
  level: 'good' | 'caution' | 'danger';
  title: string;
  message: string;
  details: string;
  affectsMedication: boolean;
  recommendations: string[];
  timestamp: string;
  read: boolean;
  category: 'sleep' | 'stress' | 'activity' | 'overall';
}

/**
 * Tính điểm phạt cho chỉ số giấc ngủ
 */
export function calculateSleepPenalty(sleepPercentage: number): number {
  if (sleepPercentage < 30) return 30;
  if (sleepPercentage >= 30 && sleepPercentage < 50) return 20;
  if (sleepPercentage >= 50 && sleepPercentage < 70) return 10;
  return 0; // >= 70%
}

/**
 * Tính điểm phạt cho chỉ số căng thẳng
 */
export function calculateStressPenalty(stressPercentage: number): number {
  if (stressPercentage >= 70) return 30;
  if (stressPercentage >= 50 && stressPercentage < 70) return 20;
  if (stressPercentage > 30 && stressPercentage < 50) return 10;
  return 0; // <= 30%
}

/**
 * Tính điểm phạt cho chỉ số vận động
 */
export function calculateActivityPenalty(activityPercentage: number): number {
  if (activityPercentage < 30) return 30;
  if (activityPercentage >= 30 && activityPercentage < 50) return 20;
  if (activityPercentage >= 50 && activityPercentage < 70) return 10;
  return 0; // >= 70%
}

/**
 * Tính điểm sức khỏe từ dữ liệu check-in của 10 ngày gần nhất
 */
export function calculateHealthScore(checkIns: DailyCheckIn[]): HealthScore {
  const recentCheckIns = checkIns
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  if (recentCheckIns.length === 0) {
    return {
      totalScore: 100,
      sleepPenalty: 0,
      stressPenalty: 0,
      activityPenalty: 0,
      trend: 'stable',
      daysAnalyzed: 0
    };
  }

  let totalSleepPenalty = 0;
  let totalStressPenalty = 0;
  let totalActivityPenalty = 0;

  recentCheckIns.forEach(checkIn => {
    totalSleepPenalty += calculateSleepPenalty(checkIn.metrics.sleep);
    totalStressPenalty += calculateStressPenalty(checkIn.metrics.stress);
    totalActivityPenalty += calculateActivityPenalty(checkIn.metrics.activity);
  });

  const avgSleepPenalty = totalSleepPenalty / recentCheckIns.length;
  const avgStressPenalty = totalStressPenalty / recentCheckIns.length;
  const avgActivityPenalty = totalActivityPenalty / recentCheckIns.length;

  const totalPenalty = avgSleepPenalty + avgStressPenalty + avgActivityPenalty;
  const totalScore = Math.max(0, Math.min(100, 100 - totalPenalty));

  let trend: 'improving' | 'stable' | 'declining' = 'stable';
  if (recentCheckIns.length >= 6) {
    const recent5 = recentCheckIns.slice(0, 5);
    const previous5 = recentCheckIns.slice(5, 10);

    const recent5Penalty = recent5.reduce((sum, ci) => 
      sum + calculateSleepPenalty(ci.metrics.sleep) + 
      calculateStressPenalty(ci.metrics.stress) + 
      calculateActivityPenalty(ci.metrics.activity), 0) / recent5.length;

    const previous5Penalty = previous5.reduce((sum, ci) => 
      sum + calculateSleepPenalty(ci.metrics.sleep) + 
      calculateStressPenalty(ci.metrics.stress) + 
      calculateActivityPenalty(ci.metrics.activity), 0) / previous5.length;

    if (recent5Penalty < previous5Penalty - 5) {
      trend = 'improving';
    } else if (recent5Penalty > previous5Penalty + 5) {
      trend = 'declining';
    }
  }

  return {
    totalScore: Math.round(totalScore),
    sleepPenalty: Math.round(avgSleepPenalty),
    stressPenalty: Math.round(avgStressPenalty),
    activityPenalty: Math.round(avgActivityPenalty),
    trend,
    daysAnalyzed: recentCheckIns.length
  };
}

/**
 * Tạo cảnh báo sức khỏe dựa trên điểm số
 */
export function generateHealthWarnings(
  healthScore: HealthScore,
  checkIns: DailyCheckIn[]
): HealthWarning[] {
  const warnings: HealthWarning[] = [];
  const timestamp = new Date().toISOString();

  if (healthScore.totalScore < 50) {
    warnings.push({
      id: `health-critical-${Date.now()}`,
      level: 'danger',
      title: '⚠️ Tình trạng sức khỏe đáng lo ngại',
      message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Mức nguy hiểm`,
      details: `Trong ${healthScore.daysAnalyzed} ngày qua, các chỉ số sức khỏe đang ở mức báo động. Điều này ảnh hưởng nghiêm trọng đến hiệu quả điều trị và tăng nguy cơ tác dụng phụ của thuốc.`,
      affectsMedication: true,
      recommendations: [
        'Tham khảo bác sĩ về tình trạng sức khỏe',
        'Xem xét điều chỉnh liều lượng thuốc',
        'Cải thiện giấc ngủ và giảm căng thẳng',
        'Tăng cường hoạt động thể chất'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  } else if (healthScore.totalScore < 70) {
    warnings.push({
      id: `health-caution-${Date.now()}`,
      level: 'caution',
      title: '⚠️ Cần cải thiện sức khỏe',
      message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Cần lưu ý`,
      details: `Các chỉ số sức khỏe ở mức trung bình, có thể ảnh hưởng đến hiệu quả hấp thu và tác dụng của thuốc.`,
      affectsMedication: true,
      recommendations: [
        'Duy trì uống thuốc đúng giờ',
        'Cải thiện thói quen sinh hoạt',
        'Tăng cường giấc ngủ chất lượng',
        'Quản lý căng thẳng hiệu quả hơn'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  }

  if (healthScore.sleepPenalty >= 20) {
    warnings.push({
      id: `sleep-warning-${Date.now()}`,
      level: healthScore.sleepPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.sleepPenalty >= 25 ? '😴 Giấc ngủ kém nghiêm trọng' : '😴 Giấc ngủ chưa đủ',
      message: 'Chất lượng giấc ngủ đang ảnh hưởng sức khỏe',
      details: 'Thiếu ngủ giảm khả năng hấp thu thuốc, tăng nguy cơ tác dụng phụ. Một số thuốc có thể gây buồn ngủ hoặc mất ngủ.',
      affectsMedication: true,
      recommendations: [
        'Ngủ đủ 7-8 giờ mỗi đêm',
        'Tránh điện thoại trước khi ngủ',
        'Kiểm tra thuốc có ảnh hưởng giấc ngủ',
        'Gặp bác sĩ nếu mất ngủ kéo dài'
      ],
      timestamp,
      read: false,
      category: 'sleep'
    });
  }

  if (healthScore.stressPenalty >= 20) {
    warnings.push({
      id: `stress-warning-${Date.now()}`,
      level: healthScore.stressPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.stressPenalty >= 25 ? '⚡ Căng thẳng mức độ cao' : '⚡ Căng thẳng đáng chú ý',
      message: 'Mức độ căng thẳng đang cao',
      details: 'Căng thẳng kéo dài tăng huyết áp, giảm miễn dịch, tương tác với thuốc tim mạch, an thần và giảm hiệu quả điều trị.',
      affectsMedication: true,
      recommendations: [
        'Thực hành thư giãn, thiền định',
        'Tập thể dục giảm căng thẳng',
        'Tránh caffeine và rượu bia',
        'Tìm kiếm hỗ trợ tâm lý nếu cần'
      ],
      timestamp,
      read: false,
      category: 'stress'
    });
  }

  if (healthScore.activityPenalty >= 20) {
    warnings.push({
      id: `activity-warning-${Date.now()}`,
      level: healthScore.activityPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.activityPenalty >= 25 ? '🏃 Thiếu vận động nghiêm trọng' : '🏃 Cần tăng vận động',
      message: 'Mức độ hoạt động thể chất quá thấp',
      details: 'Ít vận động giảm lưu thông máu, ảnh hưởng hấp thu và chuyển hóa thuốc, đặc biệt với thuốc tim mạch, tiểu đường.',
      affectsMedication: true,
      recommendations: [
        'Tập nhẹ nhàng 30 phút/ngày',
        'Đi bộ sau bữa ăn',
        'Tránh ngồi quá lâu',
        'Tham khảo bác sĩ về tập luyện'
      ],
      timestamp,
      read: false,
      category: 'activity'
    });
  }

  if (healthScore.trend === 'declining' && healthScore.daysAnalyzed >= 6) {
    warnings.push({
      id: `trend-warning-${Date.now()}`,
      level: 'caution',
      title: '📉 Sức khỏe đang suy giảm',
      message: 'Xu hướng sức khỏe đang đi xuống',
      details: 'Các chỉ số sức khỏe có xu hướng xấu đi. Cần can thiệp kịp thời tránh ảnh hưởng điều trị.',
      affectsMedication: true,
      recommendations: [
        'Xem lại và điều chỉnh lối sống',
        'Đảm bảo uống thuốc đúng giờ',
        'Theo dõi triệu chứng bất thường',
        'Liên hệ bác sĩ nếu không cải thiện'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  }

  return warnings;
}

export function getWarningColor(level: 'good' | 'caution' | 'danger'): {
  bg: string;
  border: string;
  text: string;
  icon: string;
} {
  switch (level) {
    case 'good':
      return {
        bg: 'bg-green-50',
        border: 'border-green-200',
        text: 'text-green-900',
        icon: 'text-green-600'
      };
    case 'caution':
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        text: 'text-amber-900',
        icon: 'text-amber-600'
      };
    case 'danger':
      return {
        bg: 'bg-red-50',
        border: 'border-red-200',
        text: 'text-red-900',
        icon: 'text-red-600'
      };
  }
}

export function sortWarningsByPriority(warnings: HealthWarning[]): HealthWarning[] {
  const priorityOrder = { danger: 3, caution: 2, good: 1 };
  return warnings.sort((a, b) => priorityOrder[b.level] - priorityOrder[a.level]);
}