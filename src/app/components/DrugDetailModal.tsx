import type { Drug } from '../data/drugs';

interface DrugDetailModalProps {
  drug: Drug | null;
  onClose: () => void;
}

export function DrugDetailModal({ drug, onClose }: DrugDetailModalProps) {
  if (!drug) return null;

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

  const safety = safetyConfig[drug.safetyLevel];

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-[24px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-[28px] font-bold text-slate-900 mb-2">
              {drug.name}
            </h2>
            <span className={`inline-block px-4 py-2 rounded-[14px] text-[14px] ${safety.bg} ${safety.text}`}>
              ● {safety.label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <span className="text-[24px] text-gray-500">×</span>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6">
          <Section title="💊 Phân loại" content={drug.classification} />
          <Section title="👶👨👴 Phù hợp cho" content={drug.suitableFor} />
          <Section title="🧾 Hướng dẫn sử dụng" content={drug.instructions} />
          <Section title="🏭 Nhà sản xuất" content={drug.manufacturer} />
          <Section title="🚫 Chống chỉ định" content={drug.contraindications} />
          <Section 
            title="⚠️ Cảnh báo quan trọng" 
            content={drug.warning}
            highlight
          />
          
          <div className="pt-4 border-t border-gray-200">
            <p className="text-[13px] text-slate-600">
              <strong>Lưu ý:</strong> Thông tin trên chỉ mang tính chất tham khảo. 
              Vui lòng tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi sử dụng thuốc.
            </p>
          </div>
        </div>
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
    <div className={`p-4 rounded-xl ${highlight ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
      <h3 className="font-semibold text-slate-900 mb-2">{title}</h3>
      <p className={`text-[15px] ${highlight ? 'text-orange-700' : 'text-slate-700'}`}>
        {content}
      </p>
    </div>
  );
}
