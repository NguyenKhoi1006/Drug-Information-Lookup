// HealthWarningsSection.tsx - Component hiển thị cảnh báo sức khỏe trong profile

import { useState } from 'react';
import { useHealthWarnings } from '../hooks/usehealthwarnings';
import { getWarningColor } from '../utils/Healthscoreutils';
import type { HealthWarning } from '../utils/Healthscoreutils';
import { AlertTriangle, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, Activity, Moon, Zap, Heart } from 'lucide-react';

export function HealthWarningsSection() {
  const { warnings, healthScore, loading, markAsRead } = useHealthWarnings();
  const [expandedWarning, setExpandedWarning] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const getTrendIcon = () => {
    if (!healthScore) return <Minus className="w-5 h-5" />;
    
    switch (healthScore.trend) {
      case 'improving':
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      case 'declining':
        return <TrendingDown className="w-5 h-5 text-red-600" />;
      default:
        return <Minus className="w-5 h-5 text-slate-400" />;
    }
  };

  const getTrendText = () => {
    if (!healthScore) return 'Không có dữ liệu';
    
    switch (healthScore.trend) {
      case 'improving':
        return 'Đang cải thiện';
      case 'declining':
        return 'Đang suy giảm';
      default:
        return 'Ổn định';
    }
  };

  const getTrendColor = () => {
    if (!healthScore) return 'text-slate-600';
    
    switch (healthScore.trend) {
      case 'improving':
        return 'text-green-600';
      case 'declining':
        return 'text-red-600';
      default:
        return 'text-slate-600';
    }
  };

  const toggleWarning = async (warningId: string) => {
    if (expandedWarning === warningId) {
      setExpandedWarning(null);
    } else {
      setExpandedWarning(warningId);
      const warning = warnings.find(w => w.id === warningId);
      if (warning && !warning.read) {
        await markAsRead(warningId);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Health Score Summary */}
      {healthScore && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Đánh giá sức khỏe cá nhân</h3>
            <div className="flex items-center gap-2">
              {getTrendIcon()}
              <span className={`text-sm font-medium ${getTrendColor()}`}>
                {getTrendText()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Total Score */}
            <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl">
              <Heart className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <p className="text-3xl font-bold text-blue-900">{healthScore.totalScore}</p>
              <p className="text-sm text-blue-700 mt-1">Điểm tổng</p>
            </div>

            {/* Sleep Penalty */}
            <div className="text-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <Moon className="w-6 h-6 text-slate-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-slate-900">-{healthScore.sleepPenalty}</p>
              <p className="text-sm text-slate-600 mt-1">Giấc ngủ</p>
            </div>

            {/* Stress Penalty */}
            <div className="text-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <Zap className="w-6 h-6 text-slate-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-slate-900">-{healthScore.stressPenalty}</p>
              <p className="text-sm text-slate-600 mt-1">Căng thẳng</p>
            </div>

            {/* Activity Penalty */}
            <div className="text-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <Activity className="w-6 h-6 text-slate-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-slate-900">-{healthScore.activityPenalty}</p>
              <p className="text-sm text-slate-600 mt-1">Vận động</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-sm text-slate-600 text-center">
              Phân tích dựa trên <span className="font-semibold">{healthScore.daysAnalyzed} ngày</span> dữ liệu gần nhất
            </p>
          </div>
        </div>
      )}

      {/* Warnings List */}
      <div>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          Cảnh báo sức khỏe
          {warnings.filter(w => !w.read).length > 0 && (
            <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
              {warnings.filter(w => !w.read).length} mới
            </span>
          )}
        </h2>

        {warnings.length === 0 ? (
          <div className="text-center py-12 bg-green-50 border border-green-200 rounded-2xl">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-lg font-semibold text-green-900 mb-2">
              Không có cảnh báo sức khỏe
            </p>
            <p className="text-sm text-green-700">
              Các chỉ số sức khỏe của bạn đang ở mức tốt. Hãy duy trì!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {warnings.map((warning) => {
              const colors = getWarningColor(warning.level);
              const isExpanded = expandedWarning === warning.id;

              return (
                <div
                  key={warning.id}
                  className={`border ${colors.border} ${colors.bg} rounded-xl overflow-hidden transition-all ${
                    !warning.read ? 'ring-2 ring-blue-300' : ''
                  }`}
                >
                  <button
                    onClick={() => toggleWarning(warning.id)}
                    className="w-full p-4 text-left hover:bg-opacity-80 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-lg bg-white border-2 ${colors.border} flex items-center justify-center flex-shrink-0`}>
                        <AlertTriangle className={`w-5 h-5 ${colors.icon}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className={`font-semibold ${colors.text} text-base`}>
                            {warning.title}
                          </p>
                          {!warning.read && (
                            <span className="px-2 py-0.5 bg-blue-500 text-white text-xs font-bold rounded-full flex-shrink-0">
                              MỚI
                            </span>
                          )}
                        </div>
                        <p className={`text-sm ${colors.text} opacity-90 mb-2`}>
                          {warning.message}
                        </p>
                        {warning.affectsMedication && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            Ảnh hưởng đến hiệu quả thuốc
                          </span>
                        )}
                      </div>
                      <div className="flex-shrink-0">
                        {isExpanded ? (
                          <ChevronUp className={`w-5 h-5 ${colors.icon}`} />
                        ) : (
                          <ChevronDown className={`w-5 h-5 ${colors.icon}`} />
                        )}
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-current border-opacity-20">
                      <div className="pt-4">
                        <h4 className={`font-semibold ${colors.text} mb-2`}>Chi tiết:</h4>
                        <p className={`text-sm ${colors.text} opacity-90 mb-4`}>
                          {warning.details}
                        </p>

                        <h4 className={`font-semibold ${colors.text} mb-2`}>Khuyến nghị:</h4>
                        <ul className="space-y-2">
                          {warning.recommendations.map((rec, idx) => (
                            <li key={idx} className={`flex items-start gap-2 text-sm ${colors.text} opacity-90`}>
                              <span className="flex-shrink-0 mt-0.5">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>

                        <p className={`text-xs ${colors.text} opacity-70 mt-4 pt-3 border-t border-current border-opacity-20`}>
                          {new Date(warning.timestamp).toLocaleString('vi-VN', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}