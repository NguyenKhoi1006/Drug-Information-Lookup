import { useRealtimeDrug } from '../hooks/useRealtimeDrugs';
import { 
  X, 
  CheckCircle, 
  AlertTriangle, 
  AlertOctagon,
  Pill,
  Users,
  BookOpen,
  AlertCircle,
  Shield,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface DrugDetailModalProps {
  drugId: string | null;
  onClose: () => void;
}

export function DrugDetailModal({ drugId, onClose }: DrugDetailModalProps) {
  const { drug, loading, error } = useRealtimeDrug(drugId);

  if (!drugId) return null;

  const safetyConfig = {
    safe: {
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      border: 'border-emerald-300',
      icon: CheckCircle,
      label: 'An toàn',
      headerBg: 'from-emerald-50 to-teal-50',
    },
    caution: {
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      border: 'border-amber-300',
      icon: AlertTriangle,
      label: 'Cần thận trọng',
      headerBg: 'from-amber-50 to-orange-50',
    },
    danger: {
      bg: 'bg-red-100',
      text: 'text-red-700',
      border: 'border-red-300',
      icon: AlertOctagon,
      label: 'Nguy hiểm',
      headerBg: 'from-red-50 to-orange-50',
    },
  };

  const safetyLevel = (drug?.safetyLevel || 'safe') as keyof typeof safetyConfig;
  const safety = safetyConfig[safetyLevel];
  const SafetyIcon = safety.icon;

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className=" text-lg font-medium">Đang tải dữ liệu...</p>
          <p className="text-slate-500 text-sm mt-2">Vui lòng đợi trong giây lát</p>
        </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex flex-col items-center justify-center py-20 px-6">
            <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
            <p className="text-red-700 text-lg font-medium mb-6 text-center">{error}</p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Content */}
        {drug && !loading && !error && (
          <>
            {/* Header with gradient background */}
            <div className={`bg-gradient-to-r ${safety.headerBg} px-8 py-8 border-b border-slate-200`}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-slate-900 mb-3">
                    {drug.name || 'Thông tin thuốc'}
                  </h1>
                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${safety.bg} ${safety.text} font-semibold text-sm border ${safety.border}`}>
                      <SafetyIcon className="w-4 h-4" />
                      <span>{safety.label}</span>
                    </div>
                    <span className="text-sm text-slate-600">
                      Nhóm: <span className="font-semibold">{drug.sort || 'N/A'}</span>
                    </span>
                  </div>
                </div>
                
                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-white/50 rounded-lg transition-colors flex-shrink-0"
                >
                  <X className="w-6 h-6 text-slate-600" />
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto flex-1 px-8 py-8">
              {/* Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Classification */}
                <Section 
                  icon={Pill}
                  title="Phân loại dược lý"
                  content={drug.classification || 'N/A'}
                  color="teal"
                />

                {/* Suitable For */}
                <Section 
                  icon={Users}
                  title="Phù hợp cho"
                  content={drug.suitableFor || 'N/A'}
                  color="blue"
                />

                {/* Instructions */}
                <Section 
                  icon={BookOpen}
                  title="Hướng dẫn sử dụng"
                  content={drug.instructions || 'N/A'}
                  color="indigo"
                  fullWidth
                />

                {/* Contraindications */}
                <Section 
                  icon={AlertCircle}
                  title="Chống chỉ định"
                  content={drug.contraindications || 'N/A'}
                  color="orange"
                  fullWidth
                />
              </div>

              {/* Warning Section - Full width */}
              {drug.warning && (
                <div className="mb-6 p-5 bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-300 rounded-xl">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-bold text-red-900 mb-2 text-lg">Cảnh báo quan trọng</h3>
                      <p className="text-red-800 leading-relaxed">{drug.warning}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Organ Risks */}
              {drug.organRisks && drug.organRisks.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-teal-600" />
                    Ảnh hưởng lên cơ quan
                  </h3>
                  <div className="space-y-2">
                    {drug.organRisks.map((risk, idx) => {
                      const riskColor = risk.riskLevel === 'safe' 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : risk.riskLevel === 'caution'
                        ? 'bg-amber-50 border-amber-300 text-amber-700'
                        : 'bg-red-50 border-red-300 text-red-700';
                      
                      return (
                        <div key={idx} className={`p-3 rounded-lg border ${riskColor}`}>
                          <div className="font-semibold text-sm mb-1">{risk.organ}</div>
                          <p className="text-xs">{risk.reason}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Interaction Tags */}
              {drug.interactionTags && drug.interactionTags.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900 mb-3">🔗 Tương tác thuốc</h3>
                  <div className="flex flex-wrap gap-2">
                    {drug.interactionTags.map((tag, idx) => (
                      <span 
                        key={idx} 
                        className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-full text-sm font-medium hover:bg-slate-200 transition-colors"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Age Groups */}
              {drug.ageGroups && drug.ageGroups.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900 mb-3">👥 Nhóm tuổi phù hợp</h3>
                  <div className="flex flex-wrap gap-2">
                    {drug.ageGroups.map((group, idx) => {
                      const groupLabel = group === 'children' ? '👶 Trẻ em' : group === 'adults' ? '👨 Người lớn' : '👴 Người cao tuổi';
                      return (
                        <span 
                          key={idx} 
                          className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium border border-emerald-300"
                        >
                          {groupLabel}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Disclaimer */}
              <div className="mt-8 pt-6 border-t border-slate-200">
                <div className="bg-blue-50 border border-blue-300 rounded-xl p-4">
                  <div className="flex gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-blue-900 mb-1">Lưu ý quan trọng</h4>
                      <p className="text-blue-800 text-sm leading-relaxed">
                        Thông tin trên chỉ mang tính chất tham khảo và phục vụ mục đích học tập. 
                        <strong> Vui lòng tham khảo ý kiến bác sĩ hoặc dược sĩ</strong> trước khi sử dụng bất kỳ loại thuốc nào.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface SectionProps {
  icon: LucideIcon;
  title: string;
  content: string;
  color: 'teal' | 'blue' | 'indigo' | 'orange';
  fullWidth?: boolean;
}

function Section({ icon: Icon, title, content, color, fullWidth }: SectionProps) {
  const colorConfig = {
    teal: 'from-teal-50 to-emerald-50 border-teal-200',
    blue: 'from-blue-50 to-cyan-50 border-blue-200',
    indigo: 'from-indigo-50 to-blue-50 border-indigo-200',
    orange: 'from-orange-50 to-red-50 border-orange-200',
  };

  const iconColor = {
    teal: 'text-teal-600',
    blue: 'text-blue-600',
    indigo: 'text-indigo-600',
    orange: 'text-orange-600',
  };

  return (
    <div className={`bg-gradient-to-br ${colorConfig[color]} border rounded-xl p-4 ${fullWidth ? 'md:col-span-2' : ''}`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${iconColor[color]} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 mb-1.5 text-sm">
            {title}
          </h3>
          <p className="text-slate-700 text-sm leading-relaxed line-clamp-3">
            {content}
          </p>
        </div>
      </div>
    </div>
  );
}