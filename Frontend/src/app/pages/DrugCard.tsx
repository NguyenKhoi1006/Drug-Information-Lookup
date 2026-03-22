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
  Clock,
} from 'lucide-react';

interface DrugCardProps {
  drug: Drug;
  onClick: () => void;
}

const fmtDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });

const SAFETY = {
  safe: {
    bg:     'bg-emerald-50',
    text:   'text-emerald-700',
    border: 'border-emerald-200',
    dot:    'bg-emerald-500',
    icon:   CheckCircle,
    label:  'An toàn',
  },
  caution: {
    bg:     'bg-amber-50',
    text:   'text-amber-700',
    border: 'border-amber-200',
    dot:    'bg-amber-400',
    icon:   AlertTriangle,
    label:  'Thận trọng',
  },
  danger: {
    bg:     'bg-red-50',
    text:   'text-red-700',
    border: 'border-red-200',
    dot:    'bg-red-500',
    icon:   AlertOctagon,
    label:  'Nguy hiểm',
  },
} as const;

export function DrugCard({ drug, onClick }: DrugCardProps) {
  const { profile } = useUserProfile();

  const safetyLevel = (drug.safetyLevel || 'safe') as keyof typeof SAFETY;
  const s           = SAFETY[safetyLevel];
  const SafetyIcon  = s.icon;

  // Lich su dung thuoc
  const historyEntries = (profile?.medicationHistory || []).filter(
    e => e.drugId === drug.id || e.name?.toLowerCase() === drug.name?.toLowerCase()
  );
  const activeEntry = historyEntries.find(e => e.status === 'active');
  const latestEntry = activeEntry ?? historyEntries.sort(
    (a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
  )[0];
  const hasHistory = !!latestEntry;
  const isStopped  = hasHistory && latestEntry.status === 'stopped';

  const contraText = Array.isArray(drug.contraindications)
    ? drug.contraindications.map((c: any) => c.condition).join(', ')
    : typeof drug.contraindications === 'string'
    ? drug.contraindications
    : 'N/A';

  return (
    <div
      onClick={onClick}
      className="group relative bg-white rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden flex flex-col"
    >
      {/* Safety accent strip on top */}
      <div className={`h-2 w-full ${
        safetyLevel === 'safe'    ? 'bg-emerald-400' :
        safetyLevel === 'caution' ? 'bg-amber-400'   :
                                    'bg-red-400'
      }`} />

      <div className="p-5 flex flex-col flex-1 gap-4">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 leading-snug truncate">
              {drug.name}
            </h2>
            {drug.sort && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">{drug.sort}</p>
            )}
          </div>

          {/* Safety badge */}
          <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full border flex-shrink-0 ${s.bg} ${s.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
            <span className={`text-xs font-semibold ${s.text}`}>{s.label}</span>
          </div>
        </div>

        {/* ── Info rows ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          <InfoRow icon={<Pill      className="w-3.5 h-3.5 text-teal-500" />}   label="Phân loại"  value={drug.classification || 'N/A'} />
          <InfoRow icon={<Shield    className="w-3.5 h-3.5 text-blue-500" />}   label="Phù hợp"    value={drug.suitableFor    || 'N/A'} />
          <InfoRow icon={<BookOpen  className="w-3.5 h-3.5 text-violet-500" />} label="Hướng dẫn"  value={drug.instructions   || 'N/A'} />
          <InfoRow icon={<XCircle   className="w-3.5 h-3.5 text-orange-500" />} label="Không dùng" value={contraText}                  />
        </div>



        {/* ── User history ───────────────────────────────────────────── */}
        {hasHistory && (
          <div className={`rounded-xl border px-3 py-2.5 flex flex-col gap-1.5 ${
            isStopped ? 'bg-slate-50 border-slate-200' : 'bg-green-50 border-green-200'
          }`}>
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isStopped ? 'bg-slate-400' : 'bg-green-500'}`} />
              <span className={`text-xs font-semibold ${isStopped ? 'text-slate-500' : 'text-green-700'}`}>
                {isStopped ? 'Đã ngừng sử dụng' : 'Đang sử dụng'}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="w-3 h-3 text-slate-400" />
                Thêm: <span className="font-medium text-slate-700 ml-0.5">{fmtDate(latestEntry.dateAdded)}</span>
              </span>
              {isStopped && latestEntry.dateRemoved && (
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="w-3 h-3 text-red-400" />
                  Ngừng: <span className="font-medium text-red-500 ml-0.5">{fmtDate(latestEntry.dateRemoved)}</span>
                </span>
              )}
              {latestEntry.time && (
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span className="font-medium text-slate-700">{latestEntry.time}</span>
                </span>
              )}
            </div>
          </div>
        )}


        {/* ── Footer ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between pt-1 mt-auto border-t border-slate-100">
          <span className="text-xs text-slate-400">
            {drug.classification || ''}
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold text-teal-600 group-hover:text-teal-700 transition-colors">
            <Sparkles className="w-3.5 h-3.5" />
            Chi tiết
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
          </span>
        </div>

      </div>
    </div>
  );
}

// ── Sub-component: info row ─────────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  value,
}: {
  icon:  React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-1.5 min-w-0">
      <span className="flex-shrink-0 mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 leading-none mb-0.5">{label}</p>
        <p className="text-xs font-medium text-slate-800 truncate">{value}</p>
      </div>
    </div>
  );
}