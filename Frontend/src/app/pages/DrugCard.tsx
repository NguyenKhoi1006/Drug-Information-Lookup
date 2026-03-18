import React from 'react';
import type { Drug } from '../hooks/useRealtimeDrugs';
import { useUserProfile } from '../hooks/useUserProfile';
import { 
  ArrowRight,
  Shield, 
  Pill,
  BookOpen,
  XCircle,
  AlertTriangle,
  CheckCircle,
  AlertOctagon,
  Sparkles,
  Calendar,
  Clock
} from 'lucide-react';

interface DrugCardProps {
  drug: Drug;
  onClick: () => void;
}

const fmtDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function DrugCard({ drug, onClick }: DrugCardProps) {
  const { profile } = useUserProfile();

  const safetyConfig = {
    safe: {
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      border: 'border-emerald-300',
      icon: CheckCircle,
      label: 'An toàn',
      dotColor: 'bg-emerald-500',
    },
    caution: {
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      border: 'border-amber-300',
      icon: AlertTriangle,
      label: 'Cần thận trọng',
      dotColor: 'bg-amber-500',
    },
    danger: {
      bg: 'bg-red-100',
      text: 'text-red-700',
      border: 'border-red-300',
      icon: AlertOctagon,
      label: 'Nguy hiểm',
      dotColor: 'bg-red-500',
    },
  };

  const safetyLevel = (drug.safetyLevel || 'safe') as keyof typeof safetyConfig;
  const safety = safetyConfig[safetyLevel];
  const SafetyIcon = safety.icon;

  // -- Lấy thông tin lịch sử dùng thuốc của user cho drug này --------------
  // Có thể có nhiều entry nếu dùng đi dùng lại nhiều lần
  const historyEntries = (profile?.medicationHistory || []).filter(
    entry => entry.drugId === drug.id || entry.name?.toLowerCase() === drug.name?.toLowerCase()
  );

  // Entry đang active (nếu có)
  const activeEntry = historyEntries.find(e => e.status === 'active');
  // Entry stopped gần nhất (nếu không có active)
  const latestEntry = activeEntry ?? historyEntries.sort(
    (a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
  )[0];

  const hasHistory = !!latestEntry;
  const isStopped = hasHistory && latestEntry.status === 'stopped';

  return (
    <div
      onClick={onClick}
      className={`group w-full h-auto bg-white rounded-2xl border-2 transition-all duration-300 ease-out cursor-pointer
        hover:shadow-2xl overflow-hidden
        border-gray-200 hover:border-teal-500
      `}
    >
      {/* Background gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Content */}
      <div className="flex p-5 flex flex-col h-full">
        {/* Header - Compact */}
        <div className="mb-4">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold text-slate-900 leading-tight flex-1">{drug.name}</h2>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${safety.bg} ${safety.text} font-semibold text-xs whitespace-nowrap flex-shrink-0 border ${safety.border}`}>
              <SafetyIcon className="w-3.5 h-3.5" />
              <span>{safety.label}</span>
            </div>
          </div>
          <p className="text-[15px] text-slate-500">{drug.sort}</p>
        </div>

        {/* Info Grid - 2 columns */}
        <div className="grid grid-cols-2 gap-3 flex-1 mb-3">
          {/* Classification */}
          <div className="flex gap-2">
            <Pill className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-tight">Phân loại</p>
              <p className="text-xs text-slate-900 font-medium line-clamp-1">{drug.classification || 'N/A'}</p>
            </div>
          </div>

          {/* Suitable For */}
          <div className="flex gap-2">
            <Shield className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-tight">Phù hợp</p>
              <p className="text-xs text-slate-900 font-medium line-clamp-1">{drug.suitableFor || 'N/A'}</p>
            </div>
          </div>

          {/* Instructions */}
          <div className="flex gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-tight">Hướng dẫn</p>
              <p className="text-xs text-slate-900 font-medium line-clamp-1">{drug.instructions || 'N/A'}</p>
            </div>
          </div>

          {/* Contraindications */}
          <div className="flex gap-2">
            <XCircle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-tight">Không dùng</p>
              <p className="text-xs text-slate-900 font-medium line-clamp-1">
                {Array.isArray(drug.contraindications)
                  ? drug.contraindications.map(c => c.condition).join(", ")
                  : typeof drug.contraindications === "string"
                    ? drug.contraindications
                    : "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Warning - Full width if exists */}
        {drug.warning && (
          <div className={`flex gap-2 p-2.5 rounded-lg ${safety.bg} border-l-4 ${safety.border} mb-3`}>
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'currentColor' }} />
            <div className="min-w-0">
              <p className="text-xs text-slate-600 font-semibold uppercase tracking-tight">Cảnh báo</p>
              <p className={`text-xs font-medium line-clamp-2 ${safety.text}`}>{drug.warning}</p>
            </div>
          </div>
        )}

        {/* -- Lịch sử dùng thuốc của user (chỉ hiển thị nếu có) ---------- */}
        {hasHistory && (
          <div className={`flex flex-col gap-1 p-2.5 rounded-lg border mb-3 ${
            isStopped
              ? 'bg-slate-50 border-slate-200'
              : 'bg-green-50 border-green-200'
          }`}>
            {/* Status badge */}
            <div className="flex items-center gap-1.5 mb-0.5">
              <Pill className={`w-3.5 h-3.5 ${isStopped ? 'text-slate-400' : 'text-green-600'}`} />
              <span className={`text-xs font-semibold ${isStopped ? 'text-slate-500' : 'text-green-700'}`}>
                {isStopped ? 'Đã ngừng sử dụng' : 'Đang sử dụng'}
              </span>
            </div>

            {/* Ngày thêm */}
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-blue-400 flex-shrink-0" />
              <span className="text-xs text-slate-500">
                Ngày thêm:{' '}
                <span className="font-medium text-blue-600">{fmtDate(latestEntry.dateAdded)}</span>
              </span>
            </div>

            {/* Ngày ngưng -- chỉ hiển thị nếu có */}
            {isStopped && latestEntry.dateRemoved && (
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-red-400 flex-shrink-0" />
                <span className="text-xs text-slate-500">
                  Ngày ngưng:{' '}
                  <span className="font-medium text-red-500">{fmtDate(latestEntry.dateRemoved)}</span>
                </span>
              </div>
            )}

            {/* Thời gian uống -- chỉ hiển thị nếu có */}
            {latestEntry.time && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className="text-xs text-slate-500">
                  Uống lúc:{' '}
                  <span className="font-medium text-slate-700">{latestEntry.time}</span>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-gray-100 pt-3 flex items-center justify-between group/btn">
          <div className="flex items-center gap-1 text-teal-600 font-semibold text-xs group-hover/btn:text-teal-700 transition-colors">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform duration-300" />
          </div>
        </div>
      </div>
    </div>
  );
}