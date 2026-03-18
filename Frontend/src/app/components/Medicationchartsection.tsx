import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useUserProfile } from '../hooks/useUserProfile';
import { BarChart3, TrendingUp, Download, Activity } from 'lucide-react';

//  Types 

interface MedicationItem { name: string; time?: string; }
interface MedicationData {
  date: string;
  medications: Array<string | MedicationItem>;
}

const PERIOD = 14; // Co dinh 14 ngay

const getMed = (m: string | MedicationItem): string =>
  typeof m === 'string' ? m : m.name;

//  Date helpers (local time, tranh UTC+7 shift) 

function localStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function today(): string { return localStr(new Date()); }
function cutoff(): string {
  const d = new Date();
  d.setDate(d.getDate() - (PERIOD - 1));
  return localStr(d);
}
function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  const cur = new Date(start + 'T00:00:00');
  const fin = new Date(end   + 'T00:00:00');
  while (cur <= fin) { out.push(localStr(cur)); cur.setDate(cur.getDate()+1); }
  return out;
}
function shortLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const diff = Math.round((new Date().setHours(0,0,0,0) - d.setHours(0,0,0,0)) / 86400000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${d.getDate()}/${d.getMonth()+1}`;
}

//  Component 

export function MedicationChartSection() {
  const { currentUser } = useAuth();
  const { profile, loading: profileLoading } = useUserProfile();

  const [checkInData, setCheckInData] = useState<
    Array<{ date: string; medications: any[] }>
  >([]);
  const [loading, setLoading]     = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'daily' | 'frequency'>('daily');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartW, setChartW] = useState(700);

  const chartRef = useRef<HTMLDivElement>(null);

  // Responsive chart width
  useEffect(() => {
    const measure = () => {
      if (chartRef.current) setChartW(chartRef.current.offsetWidth || 700);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (chartRef.current) ro.observe(chartRef.current);
    return () => ro.disconnect();
  }, [activeTab]);

  // Firestore realtime - lay 365 de dam bao du 14 ngay
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    setDataReady(false);
    const ref = collection(db, 'users', currentUser.uid, 'dailyCheckIns');
    const q   = query(ref, orderBy('date', 'desc'), limit(365));
    const unsub = onSnapshot(q, snap => {
      const rows: typeof checkInData = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (d.medications?.length > 0)
          rows.push({ date: d.date, medications: d.medications });
      });
      setCheckInData(rows);
      setLoading(false);
      setDataReady(true);
    });
    return () => unsub();
  }, [currentUser]);

  //  Merge checkIn + medicationHistory 

  const data = useMemo((): MedicationData[] => {
    if (!profile) return [];

    const tod = today();
    const cut = cutoff();
    const allDates = dateRange(cut, tod);

    const histSrc =
      profile.medicationHistory?.length > 0
        ? profile.medicationHistory
        : (profile.currentMedications || []).map(m => ({
            drugId: m.drugId, name: m.name, time: m.time,
            dateAdded: m.dateAdded, dateRemoved: undefined as string|undefined,
            status: 'active' as const,
          }));

    const histMap = new Map(histSrc.map(h => [h.name.toLowerCase().trim(), h]));
    const ciMap   = new Map<string, MedicationData>();

    checkInData.forEach(d => {
      if (d.date < cut || d.date > tod) return;
      const seen = new Set<string>();
      const meds: MedicationItem[] = [];
      d.medications.forEach((m: any) => {
        const name = (typeof m === 'string' ? m : m.name || '').trim();
        const key  = name.toLowerCase();
        if (!name || seen.has(key)) return;
        seen.add(key);
        const h = histMap.get(key);
        meds.push({ name, time: h?.time || (typeof m==='object' ? m.time : '') || '' });
      });
      histSrc.forEach(h => {
        const key = h.name.toLowerCase().trim();
        if (seen.has(key) || !h.dateAdded) return;
        if (localStr(new Date(h.dateAdded)) > d.date) return;
        seen.add(key);
        meds.push({ name: h.name, time: h.time || '' });
      });
      if (meds.length > 0) ciMap.set(d.date, { date: d.date, medications: meds });
    });

    const allCI = new Set<string>();
    checkInData.forEach(d =>
      d.medications.forEach((m: any) =>
        allCI.add((typeof m==='string' ? m : m.name||'').toLowerCase().trim())
      )
    );
    histSrc.forEach(h => {
      if (!h.dateAdded || allCI.has(h.name.toLowerCase().trim())) return;
      const date = localStr(new Date(h.dateAdded));
      if (date < cut || date > tod) return;
      if (!ciMap.has(date)) ciMap.set(date, { date, medications: [] });
      const rec = ciMap.get(date)!;
      if (!rec.medications.some(m => getMed(m).toLowerCase().trim() === h.name.toLowerCase().trim()))
        rec.medications.push({ name: h.name, time: h.time || '' });
    });

    return allDates.map(date => ({
      date,
      medications: ciMap.get(date)?.medications ?? [],
    }));
  }, [checkInData, profile]);

  //  Derived stats 

  const daily = useMemo(() =>
    data.map((r, i) => ({
      date: r.date,
      count: r.medications.length,
      label: shortLabel(r.date),
      isEmpty: r.medications.length === 0,
      idx: i,
    })),
    [data]
  );

  const freqMap = useMemo(() => {
    const map: Record<string, number> = {};
    let total = 0;
    data.forEach(r => r.medications.forEach(m => {
      const n = getMed(m);
      map[n] = (map[n] || 0) + 1;
      total++;
    }));
    return Object.entries(map)
      .map(([name, count]) => ({ name, count, pct: total > 0 ? (count/total*100) : 0 }))
      .sort((a,b) => b.count - a.count)
      .slice(0, 8);
  }, [data]);

  const maxCount  = Math.max(...daily.map(d => d.count), 1);
  const totalDays = daily.filter(d => !d.isEmpty).length;
  const avgCount  = daily.length > 0
    ? (daily.reduce((s,d) => s+d.count, 0) / daily.length).toFixed(1)
    : '0';
  const maxDay    = daily.reduce((a,b) => b.count > a.count ? b : a, daily[0]);

  const COLORS = ['#6366f1','#22c55e','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316'];

  const exportCSV = () => {
    const rows = [
      ['Ngày','Số thuốc','Danh sách'],
      ...data.map(r => [r.date, r.medications.length, r.medications.map(getMed).join('; ')||'(không dùng)']),
    ].map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF'+rows], {type:'text/csv;charset=utf-8;'}));
    a.download = `thuoc-14ngay-${today()}.csv`;
    a.click();
  };

  //  Loading / empty 

  if (loading || profileLoading || !dataReady || !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (!data.some(r => r.medications.length > 0)) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center">
        <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <BarChart3 className="w-8 h-8 text-indigo-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-700 mb-2">Chưa có dữ liệu thống kê</h3>
        <p className="text-sm text-slate-400">Thêm thuốc hoặc hoàn thành khảo sát hàng ngày để xem biểu đồ</p>
      </div>
    );
  }

  //  SVG chart geometry 
  // CH cao hon, pad.l lon hon de co cho tieu de truc Y, pad.b lon hon cho tieu de truc X

  const CH  = 360;                              // tang tu 260 len 360
  const pad = { t: 24, r: 20, b: 70, l: 62 };  // l tang cho nhan Y + tieu de, b tang cho tieu de X
  const gW  = Math.max(chartW - pad.l - pad.r, 1);
  const gH  = CH - pad.t - pad.b;
  const n   = daily.length;

  const pts = daily.map((d, i) => ({
    ...d,
    x: pad.l + (n <= 1 ? gW/2 : (i/(n-1)) * gW),
    y: pad.t + gH - (d.count / maxCount) * gH,
  }));

  const gridVals = Array.from({length: Math.min(maxCount+1, 6)}, (_,i) =>
    Math.round((i / Math.min(maxCount, 5)) * maxCount)
  );

  // Unique id de tranh conflict gradient khi nhieu chart
  const gradId = 'cg_med';

  return (
    <div className="space-y-5">

      {/*  Header card  */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Top gradient strip */}
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                <Activity className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Thống kê sử dụng thuốc</h2>
                <p className="text-xs text-slate-400">14 ngày gần nhất</p>
              </div>
            </div>
            <button
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất CSV
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-indigo-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-indigo-600">{totalDays}</p>
              <p className="text-xs text-indigo-400 mt-0.5">Ngày dùng thuốc</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-emerald-600">{avgCount}</p>
              <p className="text-xs text-emerald-400 mt-0.5">TB thuốc/ngày</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-600">{maxDay?.count ?? 0}</p>
              <p className="text-xs text-amber-400 mt-0.5">Cao nhất/ngày</p>
            </div>
          </div>
        </div>
      </div>

      {/*  Chart card  */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

        {/* Tab bar */}
        <div className="flex border-b border-slate-100">
          {([
            { key: 'daily',     label: 'Theo ngày',   icon: TrendingUp },
            { key: 'frequency', label: 'Tần suất',    icon: BarChart3  },
          ] as const).map(tab => (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setHoveredIdx(null); }}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.key
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5">

          {/*  Daily line chart  */}
          {activeTab === 'daily' && (
            <div>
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

                  {/* Tieu de truc Y - xoay 90 do, nam o ria trai */}
                  <text
                    x={12}
                    y={pad.t + gH / 2}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748b"
                    fontWeight="600"
                    transform={`rotate(-90, 12, ${pad.t + gH / 2})`}
                  >
                    Số  lượng thuốc
                  </text>

                  {/* Grid lines ngang */}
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

                  {/* Truc */}
                  <line
                    x1={pad.l} y1={pad.t - 5}
                    x2={pad.l} y2={CH - pad.b}
                    stroke="#94a3b8" strokeWidth="1.5"
                  />
                  <line
                    x1={pad.l} y1={CH - pad.b}
                    x2={chartW - pad.r} y2={CH - pad.b}
                    stroke="#94a3b8" strokeWidth="1.5"
                  />

                  {/* Area fill */}
                  {pts.length > 1 && (
                    <path
                      d={`M ${pts[0].x} ${CH - pad.b} L ${pts.map(p => `${p.x} ${p.y}`).join(' L ')} L ${pts[n-1].x} ${CH - pad.b} Z`}
                      fill={`url(#${gradId})`}
                    />
                  )}

                  {/* Line thang */}
                  {pts.length > 1 && (
                    <path
                      d={`M ${pts.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                      fill="none"
                      stroke="#3B82F6"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Tat ca dot */}
                  {pts.map(p => (
                    <circle
                      key={`dot-${p.idx}`}
                      cx={p.x} cy={p.y}
                      r={hoveredIdx === p.idx ? 7 : 5}
                      fill="white"
                      stroke={p.isEmpty ? '#94a3b8' : '#3B82F6'}
                      strokeWidth="2.5"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHoveredIdx(p.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  ))}

                  {/* Hit areas - vung rong de de hover */}
                  {pts.map(p => (
                    <rect
                      key={`hit-${p.idx}`}
                      x={p.x - Math.max(4, gW / n / 2)} y={pad.t}
                      width={Math.max(8, gW / n)} height={gH}
                      fill="transparent"
                      style={{ cursor: 'crosshair' }}
                      onMouseEnter={() => setHoveredIdx(p.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  ))}

                  {/* Hover vertical dashed line */}
                  {hoveredIdx !== null && pts[hoveredIdx] && (
                    <line
                      x1={pts[hoveredIdx].x} y1={pad.t}
                      x2={pts[hoveredIdx].x} y2={CH - pad.b}
                      stroke="#3B82F6" strokeWidth="1"
                      strokeDasharray="4 3" opacity="0.5"
                    />
                  )}

                  {/* X labels - moi diem 1 nhan, giãn cach bang cach tang pad.b
                      14 ngay = 14 nhan, gW / 13 khoang ~ 50-60px moi nhan, du rong */}
                  {pts.map((p, i) => (
                    <text
                      key={i}
                      x={p.x}
                      y={CH - pad.b + 20}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#94a3b8"
                    >
                      {p.label}
                    </text>
                  ))}

                  {/* Tieu de truc X - nam o day, giua */}
                  <text
                    x={pad.l + gW / 2}
                    y={CH - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748b"
                    fontWeight="600"
                  >
                    Ngày (14 ngày gần nhất)
                  </text>
                </svg>

                {/* Tooltip */}
                {hoveredIdx !== null && pts[hoveredIdx] && (
                  <div
                    className="absolute pointer-events-none z-20"
                    style={{
                      left: Math.min(Math.max(pts[hoveredIdx].x, 70), chartW - 70),
                      top: Math.max(pts[hoveredIdx].y - 52, 4),
                      transform: 'translateX(-50%)',
                    }}
                  >
                    <div className="bg-slate-900 text-white px-3 py-1.5 rounded-lg shadow-xl text-center">
                      <p className="text-xs font-bold">
                        {pts[hoveredIdx].isEmpty
                          ? 'Không dùng thuốc'
                          : `${pts[hoveredIdx].count} thuốc`}
                      </p>
                      <p className="text-xs opacity-50">{pts[hoveredIdx].date}</p>
                    </div>
                    <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900 mx-auto" />
                  </div>
                )}
              </div>

              
            </div>
          )}

          {/*  Frequency bar chart  */}
          {activeTab === 'frequency' && (
            <div className="space-y-3">
              {freqMap.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">Không có dữ liệu tần suất</p>
              ) : freqMap.map((item, i) => (
                <div key={item.name} className="group">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="text-sm font-medium text-slate-700 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <span className="text-xs text-slate-400">{item.pct.toFixed(0)}%</span>
                      <span className="text-sm font-bold text-slate-700">
                        {item.count} lần
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${item.pct}%`,
                        backgroundColor: COLORS[i % COLORS.length],
                        transitionDelay: `${i * 60}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>

    </div>
  );
}