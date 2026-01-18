import React from 'react';
import type { Drug } from '../hooks/useRealtimeDrugs';

interface DrugCardProps {
  drug: Drug;
  onClick: () => void;
}

export function DrugCard({ drug, onClick }: DrugCardProps) {
  const safetyConfig = {
    safe: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      label: '● An toàn',
    },
    caution: {
      bg: 'bg-amber-100',
      text: 'text-amber-900',
      label: '● Thận trọng',
    },
    warning: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      label: '● Cảnh báo',
    },
  };

  const warningColor = {
    safe: 'text-orange-500',
    caution: 'text-red-600',
    warning: 'text-red-700',
  };

  // Safe check cho safetyLevel
  const safetyLevel = drug.safetyLevel || 'N/A';
  const safety = safetyConfig[safetyLevel as keyof typeof safetyConfig];
  const warningColorClass = warningColor[safetyLevel as keyof typeof warningColor];

  return (
    <div 
      onClick={onClick}
      className="w-[500px] h-[500px] bg-white rounded-[20px] border border-gray-200 p-4 flex flex-col cursor-pointer hover:shadow-lg transition-shadow"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-[20px] font-bold text-slate-900">
          {(() => {
            const name = drug.name;

            let parts: string[];

            if (name.includes('/')) {
              parts = name.split('/', 2);
            } else {
              const firstSpaceIndex = name.indexOf(' (');
              if (firstSpaceIndex === -1) {
                parts = [name];
              } else {
                parts = [
                  name.slice(0, firstSpaceIndex),
                  name.slice(firstSpaceIndex + 1),
                ];
              }
            }

            return parts.map((part, index) => (
              <span key={index}>
                {part}
                {index < parts.length - 1 && <br />}
              </span>
            ));
          })()}
        </h3>
        <span className={`px-4 py-1 rounded-[14px] text-[15px] ${safety.bg} ${safety.text} whitespace-nowrap`}>
          {safety.label}
        </span>
      </div>

      {/* Info List */}
      <div className="flex-1 space-y-5">
        <p className="text-[15px]">
          <span className="font-bold">💊 Phân loại:</span> <span>{drug.classification || 'N/A'}</span>
        </p>
        <p className="text-[15px]">
          <span className="font-bold">👤 Phù hợp:</span> {drug.suitableFor || 'N/A'}
        </p>
        <p className="text-[15px]">
          <span className="font-bold">🧾 Hướng dẫn:</span> {drug.instructions || 'N/A'}
        </p>
        <p className="text-[15px]">
          <span className="font-bold">🏭 Nhà sản xuất:</span> {drug.manufacturer || 'N/A'}
        </p>
        <p className="text-[15px]">
          <span className="font-bold">🚫 Không dùng khi:</span> {drug.contraindications || 'N/A'}
        </p>
        <p className="text-[15px] font-bold">
          <span>⚠ Cảnh báo khi sử dụng:</span> <span className={`${warningColorClass}`}>{drug.warning || 'Không có cảnh báo'}</span>
        </p>
      </div>

      {/* Footer */}
      <div className="mt-auto pt-2">
        <span className="text-[15px] text-teal-500 hover:text-teal-600 transition-colors">
          Nhấp để xem chi tiết →
        </span>
      </div>
    </div>
  );
}