import { useMemo, useRef, useState, useEffect } from 'react';
import { useUserProfile } from '../hooks/useUserProfile';
import type { MedicationHistoryEntry } from '../hooks/useUserProfile';
import { Download, Activity } from 'lucide-react';

const PERIOD = 14;

// Copy y het tu MedicationHistorySection
const toDateStr = (iso: string): string =>
  new Date(iso).toISOString().split('T')[0];

function dayLabel(dateStr: string): string {
  const today     = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (dateStr === today)     return 'Hom nay';
  if (dateStr === yesterday) return 'Hom qua';
  const d = new Date(dateStr + 'T00:00:00Z');
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

export function MedicationChartSection() {
  const { profile, loading: profileLoading } = useUserProfile();

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartW,     setChartW]     = useState(700);
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const measure = () => {
      if (chartRef.current) setChartW(chartRef.current.offsetWidth || 700);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (chartRef.current) ro.observe(chartRef.current);
    return () => ro.disconnect();
  }, []);

  // ── Copy y het logic allDayRecords tu MedicationHistorySection ───────────
  // Chi thay daysFilter = PERIOD (14 ngay)
  // daily[i].count = activeMeds.length + stoppedMeds.length (tong so thuoc ngay do)

  const daily = useMemo(() => {
    if (!profile) return [];

    const history: MedicationHistoryEntry[] = profile.medicationHistory || [];
    if (history.length === 0) return [];

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - PERIOD);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    // Thu thap cac ngay co su kien (y het MedicationHistorySection)
    const eventDates = new Set<string>();
    history.forEach(med => {
      const addedDay = toDateStr(med.dateAdded);
      if (addedDay >= cutoffStr) eventDates.add(addedDay);
      if (med.dateRemoved) {
        const removedDay = toDateStr(med.dateRemoved);
        if (removedDay >= cutoffStr) eventDates.add(removedDay);
      }
    });

    const records: Array<{
      date:       string;
      count:      number;
      names:      string[];
      label:      string;
      isEmpty:    boolean;
      idx:        number;
    }> = [];

    let idx = 0;
    // Sort eventDates tang dan de ve chart tu trai sang phai
    Array.from(eventDates).sort().forEach(date => {
      // activeMeds: y het MedicationHistorySection
      const activeMeds = history.filter(med => {
        const addedDay   = toDateStr(med.dateAdded);
        const removedDay = med.dateRemoved ? toDateStr(med.dateRemoved) : null;
        return addedDay <= date && (removedDay === null || removedDay > date);
      });

      // stoppedMeds: y het MedicationHistorySection
      const stoppedMeds = history.filter(med => {
        if (!med.dateRemoved) return false;
        return toDateStr(med.dateRemoved) === date;
      });

      if (activeMeds.length > 0 || stoppedMeds.length > 0) {
        const allMeds = [...activeMeds, ...stoppedMeds];
        records.push({
          date,
          // totalCount = activeMeds + stoppedMeds, giong badge trong history
          count:   allMeds.length,
          names:   allMeds.map(m => m.name),
          label:   dayLabel(date),
          isEmpty: false,
          idx:     idx++,
        });
      }
    });

    return records;
  }, [profile]);

  // ── Stats ─────────────────────────────────────────────────────────────────

  const maxCount  = Math.max(...daily.map(d => d.count), 1);
  const totalDays = daily.length;
  const avgCount  = totalDays > 0
    ? (daily.reduce((s, d) => s + d.count, 0) / totalDays).toFixed(1)
    : '0';
  const maxDay = daily.reduce(
    (a, b) => b.count > a.count ? b : a,
    daily[0] ?? { count: 0, names: [], label: '', date: '', isEmpty: true, idx: 0 }
  );

  const exportCSV = () => {
    const rows = [
      ['Ngay', 'So thuoc', 'Danh sach'],
      ...daily.map(r => [r.date, r.count, r.names.join('; ')]),
    ].map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\uFEFF' + rows], { type: 'text/csv;charset=utf-8;' })
    );
    a.download = `thuoc-${PERIOD}ngay-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // ── Loading / empty ───────────────────────────────────────────────────────

  if (profileLoading || !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (daily.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center">
        <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Activity className="w-8 h-8 text-indigo-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-700 mb-2">Chưa có dữ liệu thống kê</h3>
        <p className="text-sm text-slate-400">Thêm thuốc vào hồ sơ để bắt đầu theo dõi</p>
      </div>
    );
  }

  // ── SVG geometry ─────────────────────────────────────────────────────────

  const CH  = 360;
  const pad = { t: 24, r: 20, b: 70, l: 62 };
  const gW  = Math.max(chartW - pad.l - pad.r, 1);
  const gH  = CH - pad.t - pad.b;
  const n   = daily.length;

  const pts = daily.map((d, i) => ({
    ...d,
    x: pad.l + (n <= 1 ? gW / 2 : (i / (n - 1)) * gW),
    y: pad.t + gH - (d.count / maxCount) * gH,
  }));

  const gridVals = Array.from(
    { length: Math.min(maxCount + 1, 6) },
    (_, i) => Math.round((i / Math.min(maxCount, 5)) * maxCount)
  );

  const gradId = 'med_grad';

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="" />
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                <Activity className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Thống kê sử dụng thuốc</h2>
                <p className="text-xs text-slate-400">{PERIOD} ngày gần nhất</p>
              </div>
            </div>
            <p
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất file
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-indigo-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-indigo-600">{totalDays}</p>
              <p className="text-xs text-indigo-400 mt-0.5">Ngày có thuốc</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-emerald-600">{avgCount}</p>
              <p className="text-xs text-emerald-400 mt-0.5">Trung bình thuốc/ngày</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-600">{maxDay.count}</p>
              <p className="text-xs text-amber-400 mt-0.5">Cao nhất/ngày</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div
          ref={chartRef}
          className="relative select-none"
          style={{ height: CH }}
        >
          <svg
            width={chartW}
            height={CH}
            viewBox={`0 0 ${chartW} ${CH}`}
            preserveAspectRatio="none"
            style={{ display: 'block', width: '100%', height: '100%' }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#3B82F6" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            {/* Tieu de truc Y */}
            <text
              x={12} y={pad.t + gH / 2}
              textAnchor="middle" fontSize="11"
              fill="#64748b" fontWeight="600"
              transform={`rotate(-90, 12, ${pad.t + gH / 2})`}
            >
              Số  thuốc đã dùng
            </text>

            {/* Grid lines + Y labels */}
            {gridVals.map(v => {
              const y = pad.t + gH - (v / maxCount) * gH;
              return (
                <g key={v}>
                  <line
                    x1={pad.l} y1={y} x2={chartW - pad.r} y2={y}
                    stroke="#e2e8f0" strokeWidth="1"
                    strokeDasharray={v === 0 ? '0' : '4 3'}
                  />
                  <text
                    x={pad.l - 10} y={y + 4}
                    textAnchor="end" fontSize="11"
                    fill="#94a3b8" fontWeight="500"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* Truc toa do */}
            <line
              x1={pad.l} y1={pad.t - 5} x2={pad.l} y2={CH - pad.b}
              stroke="#94a3b8" strokeWidth="1.5"
            />
            <line
              x1={pad.l} y1={CH - pad.b} x2={chartW - pad.r} y2={CH - pad.b}
              stroke="#94a3b8" strokeWidth="1.5"
            />

            {/* Area fill */}
            {pts.length > 1 && (
              <path
                d={`M ${pts[0].x} ${CH - pad.b} L ${pts
                  .map(p => `${p.x} ${p.y}`)
                  .join(' L ')} L ${pts[n - 1].x} ${CH - pad.b} Z`}
                fill={`url(#${gradId})`}
              />
            )}

            {/* Line */}
            {pts.length > 1 && (
              <path
                d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                fill="none" stroke="#3B82F6"
                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
              />
            )}

            {/* Dots */}
            {pts.map(p => (
              <circle
                key={`dot-${p.idx}`}
                cx={p.x} cy={p.y}
                r={hoveredIdx === p.idx ? 7 : 5}
                fill="white" stroke="#3B82F6" strokeWidth="2.5"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIdx(p.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}

            {/* Hit areas */}
            {pts.map(p => (
              <rect
                key={`hit-${p.idx}`}
                x={p.x - Math.max(4, gW / n / 2)} y={pad.t}
                width={Math.max(8, gW / n)} height={gH}
                fill="transparent" style={{ cursor: 'crosshair' }}
                onMouseEnter={() => setHoveredIdx(p.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}

            {/* Hover line */}
            {hoveredIdx !== null && pts[hoveredIdx] && (
              <line
                x1={pts[hoveredIdx].x} y1={pad.t}
                x2={pts[hoveredIdx].x} y2={CH - pad.b}
                stroke="#3B82F6" strokeWidth="1"
                strokeDasharray="4 3" opacity="0.5"
              />
            )}

            {/* X labels */}
            {pts.map((p, i) => (
              <text
                key={i}
                x={p.x} y={CH - pad.b + 20}
                textAnchor="middle" fontSize="11" fill="#94a3b8"
              >
                {p.label}
              </text>
            ))}

            {/* Tieu de truc X */}
            <text
              x={pad.l + gW / 2} y={CH - 6}
              textAnchor="middle" fontSize="11"
              fill="#64748b" fontWeight="600"
            >
              Ngày ({PERIOD} ngày gần nhất)
            </text>
          </svg>

          {/* Tooltip */}
          {hoveredIdx !== null && pts[hoveredIdx] && (
            <div
              className="absolute pointer-events-none z-20"
              style={{
                left:      Math.min(Math.max(pts[hoveredIdx].x, 70), chartW - 70),
                top:       Math.max(pts[hoveredIdx].y - 60, 4),
                transform: 'translateX(-50%)',
              }}
            >
              <div className="bg-slate-900 text-white px-3 py-2 rounded-lg shadow-xl text-center whitespace-nowrap">
                <p className="text-sm font-bold">
                  {pts[hoveredIdx].count} thuốc
                </p>
                <p className="text-xs opacity-60 mt-0.5">{pts[hoveredIdx].date}</p>
                <p className="text-xs opacity-75 mt-1 max-w-xs truncate">
                  {pts[hoveredIdx].names.join(', ')}
                </p>
              </div>
              <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900 mx-auto" />
            </div>
          )}
        </div>
      </div>

    </div>
  );
}