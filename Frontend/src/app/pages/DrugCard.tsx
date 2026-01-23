import React from 'react';
import type { Drug } from '../hooks/useRealtimeDrugs';
import { 
  ArrowRight, 
  Shield, 
  Pill,
  BookOpen,
  XCircle,
  AlertTriangle,
  CheckCircle,
  AlertOctagon,
  Sparkles
} from 'lucide-react';

interface DrugCardProps {
  drug: Drug;
  onClick: () => void;
}

export function DrugCard({ drug, onClick }: DrugCardProps) {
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

  return (
    <div
      onClick={onClick}
      className={`group relative w-full h-auto bg-white rounded-2xl border-2 transition-all duration-300 ease-out cursor-pointer
        hover:shadow-2xl hover:-translate-y-1 overflow-hidden
        border-gray-200 hover:border-teal-500
      `}
    >
      {/* Background gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Content */}
      <div className="relative p-5 flex flex-col h-full">
        {/* Header - Compact */}
        <div className="mb-4">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold text-slate-900 leading-tight flex-1">{drug.name}</h2>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${safety.bg} ${safety.text} font-semibold text-xs whitespace-nowrap flex-shrink-0 border ${safety.border}`}>
              <SafetyIcon className="w-3.5 h-3.5" />
              <span>{safety.label}</span>
            </div>
          </div>
          <p className="text-xs text-slate-500">{drug.sort}</p>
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
              <p className="text-xs text-slate-900 font-medium line-clamp-1">{drug.contraindications || 'N/A'}</p>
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

        {/* Footer */}
        <div className="border-t border-gray-100 pt-3 flex items-center justify-between group/btn">
          <div className="flex items-center gap-1 text-teal-600 font-semibold text-xs group-hover/btn:text-teal-700 transition-colors">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform duration-300" />
          </div>

          {/* Interaction Tags */}
          {drug.interactionTags && drug.interactionTags.length > 0 && (
            <div className="flex gap-1">
              {drug.interactionTags.slice(0, 1).map((tag, idx) => (
                <span key={idx} className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
              {drug.interactionTags.length > 1 && (
                <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  +{drug.interactionTags.length - 1}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}