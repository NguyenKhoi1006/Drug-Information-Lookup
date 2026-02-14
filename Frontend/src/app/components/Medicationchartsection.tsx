// MedicationChartSection.tsx - Line Chart Fixed Version
// ✅ FIXED: Merge dữ liệu từ dailyCheckIns VÀ currentMedications (thuốc thêm thủ công)

import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useUserProfile } from '../hooks/Useuserprofile';
import { 
  BarChart3, 
  PieChart as PieChartIcon,
  TrendingUp,
  Calendar,
  Download,
  RefreshCw,
  Activity,
  Info,
  Sparkles,
  Award,
  Target
} from 'lucide-react';

// Helper để lấy tên thuốc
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

const getMedicationName = (med: string | MedicationItem): string => {
  return typeof med === 'string' ? med : med.name;
};

export function MedicationChartSection() {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile(); // ✅ NEW: Lấy profile để có currentMedications
  const [data, setData] = useState<MedicationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartType, setChartType] = useState<'frequency' | 'daily' | 'weekly'>('frequency');
  const [period, setPeriod] = useState(30);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, [currentUser, period, profile]); // ✅ Thêm profile dependency

  const loadData = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      const checkInsRef = collection(db, 'users', currentUser.uid, 'dailyCheckIns');
      const q = query(checkInsRef, orderBy('date', 'desc'), limit(period));
      
      const snapshot = await getDocs(q);
      const records: MedicationData[] = [];

      snapshot.forEach(doc => {
        const docData = doc.data();
        if (docData.medications && docData.medications.length > 0) {
          records.push({
            date: docData.date,
            medications: docData.medications
          });
        }
      });

      // ✅ Merge với currentMedications từ profile
      // CHỈ merge vào ĐÚNG NGÀY dateAdded (ngày thêm thuốc)
      if (profile && profile.currentMedications && profile.currentMedications.length > 0) {
        const manualMeds = profile.currentMedications;
        
        // Duyệt qua các record đã có từ survey
        records.forEach((record, index) => {
          const existingMedNames = record.medications.map(m => getMedicationName(m));
          
          // Filter thuốc thủ công ĐÚNG ngày này
          const applicableMeds = manualMeds.filter(med => {
            // Nếu thuốc đã có trong survey record thì bỏ qua
            if (existingMedNames.includes(med.name)) return false;
            
            // Kiểm tra dateAdded
            if (!med.dateAdded) return false;
            const medDate = new Date(med.dateAdded).toISOString().split('T')[0];
            
            // ✅ FIX: CHỈ thêm nếu record.date === dateAdded (ĐÚNG ngày)
            return record.date === medDate;
          });

          // Nếu có thuốc áp dụng, merge vào record
          if (applicableMeds.length > 0) {
            records[index] = {
              ...record,
              medications: [
                ...record.medications,
                ...applicableMeds.map(med => ({
                  name: med.name,
                  time: med.time || 'Thêm thủ công'
                }))
              ]
            };
          }
        });

        // ✅ Tạo record mới cho các ngày KHÔNG có survey nhưng có thêm thuốc
        const existingDates = new Set(records.map(r => r.date));
        
        manualMeds.forEach(med => {
          if (!med.dateAdded) return;
          
          const medDate = new Date(med.dateAdded).toISOString().split('T')[0];
          
          // Nếu ngày này chưa có record, tạo mới
          if (!existingDates.has(medDate)) {
            records.push({
              date: medDate,
              medications: [{
                name: med.name,
                time: med.time || 'Thêm thủ công'
              }]
            });
            existingDates.add(medDate);
          }
        });

        // Sắp xếp lại theo ngày giảm dần
        records.sort((a, b) => b.date.localeCompare(a.date));
      }

      setData(records.reverse());
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = useMemo<ChartData>(() => {
    const medicationCount: Record<string, number> = {};
    let totalMedications = 0;

    data.forEach(record => {
      record.medications.forEach(med => {
        const medName = getMedicationName(med);
        medicationCount[medName] = (medicationCount[medName] || 0) + 1;
        totalMedications++;
      });
    });

    const medicationFrequency = Object.entries(medicationCount)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalMedications > 0 ? Number(((count / totalMedications) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const dailyCount = data.map(record => {
      const date = new Date(record.date);
      const today = new Date();
      const diffDays = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      
      let label = '';
      if (diffDays === 0) label = 'Hôm nay';
      else if (diffDays === 1) label = 'Hôm qua';
      else if (diffDays <= 7) label = `${diffDays} ngày trước`;
      else label = date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });

      return {
        date: record.date,
        count: record.medications.length,
        label
      };
    });

    const weeklyData: Record<string, { total: number; days: number }> = {};
    
    data.forEach(record => {
      const date = new Date(record.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = { total: 0, days: 0 };
      }
      weeklyData[weekKey].total += record.medications.length;
      weeklyData[weekKey].days += 1;
    });

    const weeklyAverage = Object.entries(weeklyData).map(([week, weekData]) => {
      const weekDate = new Date(week);
      const weekEnd = new Date(weekDate);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      return {
        week,
        average: Number((weekData.total / weekData.days).toFixed(1)),
        total: weekData.total,
        label: `${weekDate.getDate()}/${weekDate.getMonth() + 1} - ${weekEnd.getDate()}/${weekEnd.getMonth() + 1}`
      };
    });

    return { medicationFrequency, dailyCount, weeklyAverage };
  }, [data]);

  const getColor = (index: number): string => {
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#EC4899', '#14B8A6', '#F97316', '#06B6D4', '#84CC16'
    ];
    return colors[index % colors.length];
  };

  const exportData = () => {
    const csvContent = [
      ['Ngày', 'Số lượng thuốc', 'Danh sách thuốc'],
      ...data.map(record => {
        const medNames = record.medications.map(med => getMedicationName(med));
        return [
          record.date,
          record.medications.length.toString(),
          medNames.join('; ')
        ];
      })
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `thong-ke-thuoc-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-purple-200 rounded-full"></div>
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Đang tải dữ liệu thống kê...</p>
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
        <p className="text-slate-500 mb-6">
          Hoàn thành khảo sát hàng ngày hoặc thêm thuốc vào hồ sơ để xem biểu đồ và phân tích chi tiết
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                Biểu đồ phân tích
                <Sparkles className="w-5 h-5 text-purple-500" />
              </h2>
              <p className="text-sm text-slate-500">Phân tích chi tiết sử dụng thuốc</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="p-2.5 hover:bg-slate-100 transition-all duration-200 disabled:opacity-50"
              style={{borderRadius: "20px"}}
              title="Làm mới"
            >
              <RefreshCw className={`w-5 h-5 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={exportData}
              style={{borderRadius: "20px"}}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-medium  transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Xuất dữ liệu</span>
            </button>
          </div>
        </div>

        {/* Chart Type Selector */}
        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={() => setChartType('frequency')}
            className={`px-5 py-2.5 font-medium transition-all duration-200 ${
              chartType === 'frequency'
                ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            style={{borderRadius: "20px"}}
          >
            <PieChartIcon className="w-4 h-4 inline mr-2" />
            Tần suất
          </button>
          <button
            onClick={() => setChartType('daily')}
            className={`px-5 py-2.5 font-medium transition-all duration-200 ${
              chartType === 'daily'
                ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            style={{borderRadius: "20px"}}
          >
            <Calendar className="w-4 h-4 inline mr-2" />
            Hàng ngày
          </button>
          <button
            onClick={() => setChartType('weekly')}
            className={`px-5 py-2.5 font-medium transition-all duration-200 ${
              chartType === 'weekly'
                ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            style={{borderRadius: "20px"}}
          >
            <TrendingUp className="w-4 h-4 inline mr-2" />
            Theo tuần
          </button>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 font-medium">Khoảng thời gian:</span>
          <select
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
            className="px-4 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-slate-700 font-medium"
          >
            <option value={7}>7 ngày qua</option>
            <option value={14}>14 ngày qua</option>
            <option value={30}>30 ngày qua</option>
            <option value={60}>60 ngày qua</option>
            <option value={90}>90 ngày qua</option>
          </select>
        </div>
      </div>

      {/* Chart Display */}
      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        {/* Frequency Chart */}
        {chartType === 'frequency' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">
                Top 10 thuốc sử dụng nhiều nhất
              </h3>
              <div className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                {chartData.medicationFrequency.length} loại
              </div>
            </div>
            {chartData.medicationFrequency.map((item, index) => (
              <div key={item.name}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div 
                      className="flex items-center justify-center w-8 h-8 rounded-lg text-white font-bold text-sm shadow-md"
                      style={{ backgroundColor: getColor(index) }}
                    >
                      {index + 1}
                    </div>
                    <span className="font-semibold text-slate-900">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{item.count} lần</p>
                    <p className="text-sm text-slate-500">{item.percentage}%</p>
                  </div>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: getColor(index)
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Daily Chart - FIXED VERSION */}
        {chartType === 'daily' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">
                Số lượng thuốc theo ngày
              </h3>
              <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {chartData.dailyCount.length} ngày
              </div>
            </div>
            
            {/* Chart Container */}
            <div ref={chartRef} className="relative w-full" style={{ height: '400px' }}>
              {(() => {
                const maxCount = Math.max(...chartData.dailyCount.map(d => d.count), 1);
                const padding = { top: 40, right: 40, bottom: 80, left: 60 };
                const chartWidth = chartRef.current?.offsetWidth || 800;
                const chartHeight = 400;
                const graphWidth = chartWidth - padding.left - padding.right;
                const graphHeight = chartHeight - padding.top - padding.bottom;

                // Calculate points
                const points = chartData.dailyCount.map((item, index) => {
                  const x = padding.left + (index / (chartData.dailyCount.length - 1 || 1)) * graphWidth;
                  const y = padding.top + graphHeight - ((item.count / maxCount) * graphHeight);
                  return { x, y, count: item.count, label: item.label, index };
                });

                return (
                  <>
                    {/* SVG Chart */}
                    <svg 
                      width="100%" 
                      height="100%" 
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="absolute inset-0"
                    >
                      {/* Grid Lines với Y-axis labels - Fixed calculation */}
                      {(() => {
                        // Tính step size phù hợp
                        const maxVal = maxCount;
                        let stepSize = 1;
                        
                        // Determine appropriate step size
                        if (maxVal <= 5) stepSize = 1;
                        else if (maxVal <= 10) stepSize = 2;
                        else if (maxVal <= 20) stepSize = 5;
                        else if (maxVal <= 50) stepSize = 10;
                        else stepSize = Math.ceil(maxVal / 5);
                        
                        // Generate tick values
                        const numTicks = Math.floor(maxVal / stepSize) + 1;
                        const ticks = Array.from({ length: numTicks }, (_, i) => i * stepSize);
                        
                        return ticks.map((value, i) => {
                          // Y position: bottom to top
                          const y = padding.top + graphHeight - ((value / maxVal) * graphHeight);
                          
                          return (
                            <g key={`grid-${value}`}>
                              {/* Horizontal grid line */}
                              <line
                                x1={padding.left}
                                y1={y}
                                x2={chartWidth - padding.right}
                                y2={y}
                                stroke="#e2e8f0"
                                strokeWidth="1"
                                strokeDasharray={value === 0 ? "0" : "none"}
                              />
                              {/* Y-axis label */}
                              <text
                                x={padding.left - 10}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="12"
                                fill="#64748b"
                                fontWeight="600"
                              >
                                {value}
                              </text>
                            </g>
                          );
                        });
                      })()}

                      {/* Axes */}
                      <line
                        x1={padding.left}
                        y1={padding.top}
                        x2={padding.left}
                        y2={chartHeight - padding.bottom}
                        stroke="#475569"
                        strokeWidth="2"
                      />
                      <line
                        x1={padding.left}
                        y1={chartHeight - padding.bottom}
                        x2={chartWidth - padding.right}
                        y2={chartHeight - padding.bottom}
                        stroke="#475569"
                        strokeWidth="2"
                      />

                      {/* Area under line */}
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      <path
                        d={`
                          M ${points[0].x} ${chartHeight - padding.bottom}
                          L ${points.map(p => `${p.x} ${p.y}`).join(' L ')}
                          L ${points[points.length - 1].x} ${chartHeight - padding.bottom}
                          Z
                        `}
                        fill="url(#areaGradient)"
                      />

                      {/* Line */}
                      <path
                        d={`M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Points */}
                      {points.map((point) => (
                        <g key={point.index}>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r={hoveredIndex === point.index ? 8 : 5}
                            fill="white"
                            stroke="#3B82F6"
                            strokeWidth="3"
                            className="cursor-pointer transition-all"
                            onMouseEnter={() => setHoveredIndex(point.index)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          />
                        </g>
                      ))}

                      {/* X-axis labels */}
                      {points.map((point, index) => {
                        let showLabel = false;
                        const total = points.length;
                        
                        if (total <= 7) showLabel = true;
                        else if (total <= 14) showLabel = index % 2 === 0;
                        else if (total <= 30) showLabel = index % 3 === 0 || index === total - 1;
                        else showLabel = index % 5 === 0 || index === total - 1;

                        if (!showLabel) return null;

                        return (
                          <text
                            key={`label-${index}`}
                            x={point.x}
                            y={chartHeight - padding.bottom + 20}
                            textAnchor="middle"
                            fontSize="11"
                            fill="#64748b"
                            fontWeight="500"
                          >
                            {point.label}
                          </text>
                        );
                      })}

                      {/* Axis titles */}
                      <text
                        x={padding.left / 2 - 10}
                        y={chartHeight / 2}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#475569"
                        fontWeight="700"
                        transform={`rotate(-90, ${padding.left / 2 - 10}, ${chartHeight / 2})`}
                      >
                        Số lượng thuốc
                      </text>
                      <text
                        x={chartWidth / 2}
                        y={chartHeight - 10}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#475569"
                        fontWeight="700"
                      >
                        Thời gian
                      </text>
                    </svg>

                    {/* Tooltip */}
                    {hoveredIndex !== null && points[hoveredIndex] && (
                      <div
                        className="absolute bg-slate-900 text-white px-4 py-2 rounded-lg shadow-xl pointer-events-none z-10"
                        style={{
                          left: `${points[hoveredIndex].x}px`,
                          top: `${points[hoveredIndex].y - 60}px`,
                          transform: 'translateX(-50%)'
                        }}
                      >
                        <p className="font-bold text-center">{points[hoveredIndex].count} thuốc</p>
                        <p className="text-xs opacity-90 text-center">{points[hoveredIndex].label}</p>
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900" />
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-3 pt-6 border-t-2 border-slate-200">
              <div className="px-4 py-2 bg-blue-50 border border-blue-200 rounded-xl">
                <span className="text-slate-600 text-sm">Cao nhất: </span>
                <span className="font-bold text-blue-700">{Math.max(...chartData.dailyCount.map(d => d.count))} thuốc</span>
              </div>
              <div className="px-4 py-2 bg-green-50 border border-green-200 rounded-xl">
                <span className="text-slate-600 text-sm">Trung bình: </span>
                <span className="font-bold text-green-700">
                  {(chartData.dailyCount.reduce((sum, d) => sum + d.count, 0) / chartData.dailyCount.length).toFixed(1)} thuốc
                </span>
              </div>
              <div className="px-4 py-2 bg-purple-50 border border-purple-200 rounded-xl">
                <span className="text-slate-600 text-sm">Thấp nhất: </span>
                <span className="font-bold text-purple-700">{Math.min(...chartData.dailyCount.map(d => d.count))} thuốc</span>
              </div>
            </div>
          </div>
        )}

        {/* Weekly Chart */}
        {chartType === 'weekly' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">
                Trung bình sử dụng theo tuần
              </h3>
              <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                {chartData.weeklyAverage.length} tuần
              </div>
            </div>
            {chartData.weeklyAverage.map((item, index) => {
              const maxAvg = Math.max(...chartData.weeklyAverage.map(w => w.average), 1);
              const widthPercentage = (item.average / maxAvg) * 100;
              
              return (
                <div key={item.week}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white font-bold shadow-lg">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{item.label}</p>
                        <p className="text-xs text-slate-500">Tổng: {item.total} lần</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-green-600">{item.average}</p>
                      <p className="text-xs text-slate-500">thuốc/ngày</p>
                    </div>
                  </div>
                  <div className="h-10 bg-slate-100 rounded-xl overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-end pr-4 transition-all duration-700"
                      style={{ width: `${widthPercentage}%` }}
                    >
                      <span className="text-white text-sm font-bold">{item.average}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
            <Info className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-blue-900 mb-2">Lưu ý về dữ liệu thống kê</h4>
            <p className="text-sm text-blue-800 leading-relaxed">
              Biểu đồ này bao gồm dữ liệu từ khảo sát hàng ngày VÀ thuốc thêm thủ công từ hồ sơ. 
              Để có thống kê chính xác và đầy đủ nhất, hãy hoàn thành khảo sát mỗi ngày và cập nhật thuốc khi cần.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}