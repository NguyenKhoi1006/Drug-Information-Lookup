// MedicationChartSection.tsx
// ✅ So lieu lay tu medicationHistory (append-only)
// ✅ Merge dailyCheckIns + medicationHistory
// ✅ Moi checkin duoc bo sung thuoc con thieu tu history

import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useUserProfile } from '../hooks/Useuserprofile';
import { 
  BarChart3, 
  PieChart as PieChartIcon,
  TrendingUp,
  Calendar,
  Download,
  RefreshCw,
  Info,
  Sparkles
} from 'lucide-react';

interface MedicationItem {
  name: string;
  time?: string;
}

interface MedicationData {
  date: string;
  medications: Array<string | MedicationItem>;
}

interface ChartData {
  medicationFrequency: { name: string; count: number; percentage: number }[];
  dailyCount: { date: string; count: number; label: string }[];
  weeklyAverage: { week: string; average: number; label: string; total: number }[];
}

const getMedicationName = (med: string | MedicationItem): string =>
  typeof med === 'string' ? med : med.name;

export function MedicationChartSection() {
  const { currentUser } = useAuth();
  const { profile, loading: profileLoading } = useUserProfile();
  const [checkInData, setCheckInData] = useState<Array<{ date: string; medications: any[]; timestamp: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [chartType, setChartType] = useState<'frequency' | 'daily' | 'weekly'>('frequency');
  const [period, setPeriod] = useState(30);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // Realtime checkIn data
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    const ref = collection(db, 'users', currentUser.uid, 'dailyCheckIns');
    const q = query(ref, orderBy('date', 'desc'), limit(period));
    const unsub = onSnapshot(q, (snap) => {
      const data: typeof checkInData = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (d.medications?.length > 0)
          data.push({ date: d.date, medications: d.medications, timestamp: d.timestamp });
      });
      setCheckInData(data);
      setLoading(false);
    });
    return () => unsub();
  }, [currentUser, period]);

  // ===== MERGE: dailyCheckIns + medicationHistory =====
  const data = useMemo((): MedicationData[] => {
    if (!profile) return [];

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - period);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const historySource = profile.medicationHistory?.length > 0
      ? profile.medicationHistory
      : (profile.currentMedications || []).map(med => ({
          drugId: med.drugId,
          name: med.name,
          time: med.time,
          dateAdded: med.dateAdded,
          dateRemoved: undefined as string | undefined,
          status: 'active' as const
        }));

    const historyMap = new Map(historySource.map(h => [h.name.toLowerCase().trim(), h]));

    // Build records tu checkIn, bo sung thuoc con thieu tu history
    const dateMap = new Map<string, MedicationData>();

    checkInData.forEach(d => {
      if (d.date < cutoffStr) return;
      const seen = new Set<string>();
      const meds: MedicationItem[] = [];

      // Thuoc tu checkin
      d.medications.forEach((med: any) => {
        const name = (typeof med === 'string' ? med : med.name || '').trim();
        const key = name.toLowerCase();
        if (!name || seen.has(key)) return;
        seen.add(key);
        const h = historyMap.get(key);
        meds.push({ name, time: h?.time || (typeof med === 'object' ? med.time : '') || '' });
      });

      // Bo sung tu history: thuoc da duoc them truoc hoac dung ngay checkin nay
      historySource.forEach(h => {
        const key = h.name.toLowerCase().trim();
        if (seen.has(key)) return;
        if (!h.dateAdded) return;
        const addedDate = new Date(h.dateAdded).toISOString().split('T')[0];
        if (addedDate > d.date) return; // Chua them vao ngay nay
        seen.add(key);
        meds.push({ name: h.name, time: h.time || '' });
      });

      if (meds.length > 0) dateMap.set(d.date, { date: d.date, medications: meds });
    });

    // Them record cho ngay chi co trong history (khong co checkin)
    const allCheckInNames = new Set<string>();
    checkInData.forEach(d =>
      d.medications.forEach((m: any) =>
        allCheckInNames.add((typeof m === 'string' ? m : m.name || '').toLowerCase().trim())
      )
    );

    historySource.forEach(h => {
      if (!h.dateAdded) return;
      if (allCheckInNames.has(h.name.toLowerCase().trim())) return;
      const date = new Date(h.dateAdded).toISOString().split('T')[0];
      if (date < cutoffStr) return;
      if (!dateMap.has(date))
        dateMap.set(date, { date, medications: [] });
      const record = dateMap.get(date)!;
      const exists = record.medications.some(
        m => getMedicationName(m).toLowerCase().trim() === h.name.toLowerCase().trim()
      );
      if (!exists) record.medications.push({ name: h.name, time: h.time || '' });
    });

    return Array.from(dateMap.values())
      .filter(r => r.medications.length > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [checkInData, profile, period]);

  const chartData = useMemo<ChartData>(() => {
    const medicationCount: Record<string, number> = {};
    let total = 0;
    data.forEach(record => {
      record.medications.forEach(med => {
        const name = getMedicationName(med);
        medicationCount[name] = (medicationCount[name] || 0) + 1;
        total++;
      });
    });

    const medicationFrequency = Object.entries(medicationCount)
      .map(([name, count]) => ({ name, count, percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0 }))
      .sort((a, b) => b.count - a.count).slice(0, 10);

    const dailyCount = data.map(record => {
      const date = new Date(record.date);
      const diffDays = Math.floor((Date.now() - date.getTime()) / 86400000);
      const label = diffDays === 0 ? 'Hôm nay' : diffDays === 1 ? 'Hôm qua' : diffDays <= 7 ? `${diffDays} ngày trước` : date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });
      return { date: record.date, count: record.medications.length, label };
    });

    const weeklyData: Record<string, { total: number; days: number }> = {};
    data.forEach(record => {
      const date = new Date(record.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      if (!weeklyData[weekKey]) weeklyData[weekKey] = { total: 0, days: 0 };
      weeklyData[weekKey].total += record.medications.length;
      weeklyData[weekKey].days += 1;
    });

    const weeklyAverage = Object.entries(weeklyData).map(([week, w]) => {
      const d = new Date(week), end = new Date(d);
      end.setDate(end.getDate() + 6);
      return { week, average: Number((w.total / w.days).toFixed(1)), total: w.total, label: `${d.getDate()}/${d.getMonth()+1} - ${end.getDate()}/${end.getMonth()+1}` };
    });

    return { medicationFrequency, dailyCount, weeklyAverage };
  }, [data]);

  const getColor = (i: number) => ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#14B8A6','#F97316','#06B6D4','#84CC16'][i % 10];

  const exportData = () => {
    const csv = [['Ngày','Số lượng thuốc','Danh sách thuốc'], ...data.map(r => [r.date, r.medications.length, r.medications.map(getMedicationName).join('; ')])].map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF'+csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `thong-ke-thuoc-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 rounded-2xl p-12 text-center">
        <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
          <BarChart3 className="w-10 h-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-bold text-slate-700 mb-2">Chưa có dữ liệu thống kê</h3>
        <p className="text-slate-500 mb-6">Hoàn thành khảo sát hàng ngày hoặc thêm thuốc vào hồ sơ để xem biểu đồ</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                Biểu đồ phân tích <Sparkles className="w-5 h-5 text-purple-500" />
              </h2>
              <p className="text-sm text-slate-500">Phân tích chi tiết sử dụng thuốc</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPeriod(p => p)} disabled={loading} className="p-2.5 hover:bg-slate-100 transition-all duration-200 disabled:opacity-50" style={{borderRadius:"20px"}} title="Làm mới">
              <RefreshCw className="w-5 h-5 text-slate-600" />
            </button>
            <button onClick={exportData} style={{borderRadius:"20px"}} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-medium transition-all duration-200">
              <Download className="w-4 h-4" /><span className="hidden sm:inline">Xuất dữ liệu</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          {(['frequency','daily','weekly'] as const).map((type, i) => (
            <button key={type} onClick={() => setChartType(type)} className={`px-5 py-2.5 font-medium transition-all duration-200 ${chartType === type ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`} style={{borderRadius:"20px"}}>
              {i === 0 && <PieChartIcon className="w-4 h-4 inline mr-2" />}
              {i === 1 && <Calendar className="w-4 h-4 inline mr-2" />}
              {i === 2 && <TrendingUp className="w-4 h-4 inline mr-2" />}
              {['Tần suất','Hàng ngày','Theo tuần'][i]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 font-medium">Khoảng thời gian:</span>
          <select value={period} onChange={e => setPeriod(Number(e.target.value))} className="px-4 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-slate-700 font-medium">
            {[7,14,30,60,90].map(v => <option key={v} value={v}>{v} ngày qua</option>)}
          </select>
        </div>
      </div>

      {/* Chart Display */}
      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        {chartType === 'frequency' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">Top 10 thuốc sử dụng nhiều nhất</h3>
              <div className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">{chartData.medicationFrequency.length} loại</div>
            </div>
            {chartData.medicationFrequency.map((item, index) => (
              <div key={item.name}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg text-white font-bold text-sm shadow-md" style={{ backgroundColor: getColor(index) }}>{index + 1}</div>
                    <span className="font-semibold text-slate-900">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{item.count} lần</p>
                    <p className="text-sm text-slate-500">{item.percentage}%</p>
                  </div>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.percentage}%`, backgroundColor: getColor(index) }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {chartType === 'daily' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">Số lượng thuốc theo ngày</h3>
              <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">{chartData.dailyCount.length} ngày</div>
            </div>
            <div ref={chartRef} className="relative w-full" style={{ height: '400px' }}>
              {(() => {
                const maxCount = Math.max(...chartData.dailyCount.map(d => d.count), 1);
                const pad = { top: 40, right: 40, bottom: 80, left: 60 };
                const W = chartRef.current?.offsetWidth || 800, H = 400;
                const gW = W - pad.left - pad.right, gH = H - pad.top - pad.bottom;
                const pts = chartData.dailyCount.map((item, i) => ({
                  x: pad.left + (i / (chartData.dailyCount.length - 1 || 1)) * gW,
                  y: pad.top + gH - ((item.count / maxCount) * gH),
                  count: item.count, label: item.label, index: i
                }));
                return (
                  <>
                    <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0">
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      {(() => {
                        const step = maxCount <= 5 ? 1 : maxCount <= 10 ? 2 : maxCount <= 20 ? 5 : maxCount <= 50 ? 10 : Math.ceil(maxCount/5);
                        return Array.from({ length: Math.floor(maxCount/step)+1 }, (_,i) => i*step).map(v => {
                          const y = pad.top + gH - ((v/maxCount)*gH);
                          return <g key={v}><line x1={pad.left} y1={y} x2={W-pad.right} y2={y} stroke="#e2e8f0" strokeWidth="1"/><text x={pad.left-10} y={y+4} textAnchor="end" fontSize="12" fill="#64748b" fontWeight="600">{v}</text></g>;
                        });
                      })()}
                      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={H-pad.bottom} stroke="#475569" strokeWidth="2"/>
                      <line x1={pad.left} y1={H-pad.bottom} x2={W-pad.right} y2={H-pad.bottom} stroke="#475569" strokeWidth="2"/>
                      <path d={`M ${pts[0].x} ${H-pad.bottom} L ${pts.map(p=>`${p.x} ${p.y}`).join(' L ')} L ${pts[pts.length-1].x} ${H-pad.bottom} Z`} fill="url(#areaGradient)"/>
                      <path d={`M ${pts.map(p=>`${p.x} ${p.y}`).join(' L ')}`} fill="none" stroke="#3B82F6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                      {pts.map(p => <circle key={p.index} cx={p.x} cy={p.y} r={hoveredIndex===p.index?8:5} fill="white" stroke="#3B82F6" strokeWidth="3" className="cursor-pointer transition-all" onMouseEnter={()=>setHoveredIndex(p.index)} onMouseLeave={()=>setHoveredIndex(null)}/>)}
                      {pts.map((p,i) => {
                        const n = pts.length;
                        if (!(n<=7 || (n<=14&&i%2===0) || (n<=30&&(i%3===0||i===n-1)) || (i%5===0||i===n-1))) return null;
                        return <text key={i} x={p.x} y={H-pad.bottom+20} textAnchor="middle" fontSize="11" fill="#64748b" fontWeight="500">{p.label}</text>;
                      })}
                      <text x={pad.left/2-10} y={H/2} textAnchor="middle" fontSize="13" fill="#475569" fontWeight="700" transform={`rotate(-90,${pad.left/2-10},${H/2})`}>Số lượng thuốc</text>
                      <text x={W/2} y={H-10} textAnchor="middle" fontSize="13" fill="#475569" fontWeight="700">Thời gian</text>
                    </svg>
                    {hoveredIndex !== null && pts[hoveredIndex] && (
                      <div className="absolute bg-slate-900 text-white px-4 py-2 rounded-lg shadow-xl pointer-events-none z-10" style={{left:`${pts[hoveredIndex].x}px`,top:`${pts[hoveredIndex].y-60}px`,transform:'translateX(-50%)'}}>
                        <p className="font-bold text-center">{pts[hoveredIndex].count} thuốc</p>
                        <p className="text-xs opacity-90 text-center">{pts[hoveredIndex].label}</p>
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900"/>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            <div className="flex flex-wrap gap-3 pt-6 border-t-2 border-slate-200">
              <div className="px-4 py-2 bg-blue-50 border border-blue-200 rounded-xl"><span className="text-slate-600 text-sm">Cao nhất: </span><span className="font-bold text-blue-700">{Math.max(...chartData.dailyCount.map(d=>d.count))} thuốc</span></div>
              <div className="px-4 py-2 bg-green-50 border border-green-200 rounded-xl"><span className="text-slate-600 text-sm">Trung bình: </span><span className="font-bold text-green-700">{(chartData.dailyCount.reduce((s,d)=>s+d.count,0)/chartData.dailyCount.length).toFixed(1)} thuốc</span></div>
              <div className="px-4 py-2 bg-purple-50 border border-purple-200 rounded-xl"><span className="text-slate-600 text-sm">Thấp nhất: </span><span className="font-bold text-purple-700">{Math.min(...chartData.dailyCount.map(d=>d.count))} thuốc</span></div>
            </div>
          </div>
        )}

        {chartType === 'weekly' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">Trung bình sử dụng theo tuần</h3>
              <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">{chartData.weeklyAverage.length} tuần</div>
            </div>
            {chartData.weeklyAverage.map((item, index) => {
              const maxAvg = Math.max(...chartData.weeklyAverage.map(w=>w.average), 1);
              return (
                <div key={item.week}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-black font-bold">{index+1}</div>
                      <div><p className="font-semibold text-slate-900">{item.label}</p><p className="text-xs text-slate-500">Tổng: {item.total} lần</p></div>
                    </div>
                    <div className="text-right"><p className="text-2xl font-bold text-green-600">{item.average}</p><p className="text-xs text-slate-500">thuốc/ngày</p></div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-xl overflow-hidden">
                    <div className="h-2 bg-black rounded-xl transition-all duration-700" style={{width:`${(item.average/maxAvg)*100}%`}}/>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Info className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-blue-900 mb-2">Lưu ý về dữ liệu thống kê</h4>
            <p className="text-sm text-blue-800 leading-relaxed">
              Biểu đồ bao gồm dữ liệu từ <strong>khảo sát hàng ngày</strong> và <strong>lịch sử thuốc</strong>. 
              Mỗi ngày checkin được bổ sung đầy đủ các thuốc đang dùng tại thời điểm đó.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}