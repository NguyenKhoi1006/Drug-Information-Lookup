// components/DrugDetailModal.tsx
import { useRealtimeDrug } from '../hooks/useRealtimeDrugs';

interface DrugDetailModalProps {
  drugId: string | null;
  onClose: () => void;
}

export function DrugDetailModal({ drugId, onClose }: DrugDetailModalProps) {
  const { drug, loading, error } = useRealtimeDrug(drugId);

  if (!drugId) return null;

  const safetyConfig = {
    safe: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      label: 'An toàn',
    },
    caution: {
      bg: 'bg-amber-100',
      text: 'text-amber-900',
      label: 'Thận trọng',
    },
    warning: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      label: 'Cảnh báo',
    },
  };

  // Safe check cho safetyLevel
  const safetyLevel = drug?.safetyLevel || 'safe';
  const safety = safetyConfig[safetyLevel as keyof typeof safetyConfig];

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-[20px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 text-base">Đang tải thông tin...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8 text-center">
            <div className="text-5xl mb-4">❌</div>
            <p className="text-red-700 text-lg font-medium mb-6">{error}</p>
            <button
              onClick={onClose}
              className="px-8 py-3 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 transition-colors"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Content - Tự động update realtime */}
        {drug && !loading && !error && (
          <>
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-[28px] font-bold text-slate-900 mb-2">
                  {drug.name || 'Unknown Drug'}
                </h2>
            {/* Realtime indicator */}
              <div className="absolute top-6 right-16 flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-full">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-green-700">Realtime</span>
              </div>
                <span className={`inline-block px-4 py-2 rounded-[14px] text-[14px] ${safety.bg} ${safety.text}`}>
                  ● {safety.label}
                </span>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 hover:bg-gray-100 flex items-center justify-center transition-colors"
                style={{borderRadius: '20px'}}
              >
                <span className="text-[24px] text-gray-500">❌</span>
              </button>
            </div>

            {/* Details */}
            <div className="space-y-6">
              <Section title="💊 Phân loại" content={drug.classification || 'N/A'} />
              <Section title="👶👨👴 Phù hợp cho" content={drug.suitableFor || 'N/A'} />
              <Section title="🧾 Hướng dẫn sử dụng" content={drug.instructions || 'N/A'} />
              <Section title="🏭 Nhà sản xuất" content={drug.manufacturer || 'N/A'} />
              <Section title="🚫 Chống chỉ định" content={drug.contraindications || 'N/A'} />
              <Section 
                title="⚠️ Cảnh báo quan trọng" 
                content={drug.warning || 'Không có cảnh báo'}
                highlight
              />
              
              {/* Disclaimer */}
              <div className="pt-6 mt-6 border-t-2 border-gray-100">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                  <p className="text-[20px] text-blue-900 leading-relaxed">
                    <strong className="font-semibold">📌 Lưu ý quan trọng:</strong> Thông tin trên chỉ mang tính chất tham khảo. 
                    Vui lòng tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi sử dụng thuốc.
                  </p>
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
  title: string;
  content: string;
  highlight?: boolean;
}

function Section({ title, content, highlight }: SectionProps) {
  return (
    <div className={`
      p-5 rounded-2xl transition-all
      ${highlight 
        ? 'bg-gradient-to-br from-orange-50 to-red-50 border-2 border-orange-200' 
        : 'bg-gray-50 hover:bg-gray-100'
      }
    `}>
      <h3 className="font-semibold text-[16px] text-slate-900 mb-3">
        {title}
      </h3>
      <p className={`
        text-[15px] leading-relaxed
        ${highlight ? 'text-orange-800 font-medium' : 'text-slate-700'}
      `}>
        {content}
      </p>
    </div>
  );
}