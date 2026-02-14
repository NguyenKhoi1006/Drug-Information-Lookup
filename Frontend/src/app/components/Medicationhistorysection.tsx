// MedicationHistorySection.tsx - Component hiển thị lịch sử sử dụng thuốc
// ✅ FIXED: Merge dữ liệu từ dailyCheckIns VÀ currentMedications (thuốc thêm thủ công)

import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useUserProfile } from '../hooks/Useuserprofile';
import { 
  Pill, 
  Calendar, 
  Clock, 
  TrendingUp, 
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Info,
  Star
} from 'lucide-react';

// ✅ CẬP NHẬT: Hỗ trợ cả format cũ (string) và mới (object)
interface MedicationItem {
  name: string;
  time?: string;
}

interface MedicationRecord {
  date: string;
  medications: Array<string | MedicationItem>;
  timestamp: string;
  hasManualMeds?: boolean;
}

interface MedicationStats {
  totalDays: number;
  uniqueMedications: string[];
  mostUsedMedication: { name: string; count: number } | null;
  averageMedsPerDay: number;
}

// ✅ Helper function để lấy tên thuốc
const getMedicationName = (med: string | MedicationItem): string => {
  return typeof med === 'string' ? med : med.name;
};

// ✅ Helper function để lấy thời gian uống
const getMedicationTime = (med: string | MedicationItem): string | null => {
  return typeof med === 'string' ? null : (med.time || null);
};

export function MedicationHistorySection() {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile(); // ✅ NEW: Lấy profile để có currentMedications
  const [records, setRecords] = useState<MedicationRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<MedicationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<MedicationStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [daysFilter, setDaysFilter] = useState<number>(30);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  useEffect(() => {
    loadMedicationHistory();
  }, [currentUser, daysFilter, profile]); // ✅ Thêm profile dependency

  useEffect(() => {
    filterRecords();
  }, [records, searchTerm]);

  const loadMedicationHistory = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      
      // Tính ngày bắt đầu dựa trên filter
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysFilter);
      const startDateStr = startDate.toISOString().split('T')[0];

      const checkInsRef = collection(db, 'users', currentUser.uid, 'dailyCheckIns');
      const q = query(
        checkInsRef,
        orderBy('date', 'desc'),
        limit(daysFilter)
      );

      const snapshot = await getDocs(q);
      const medicationRecords: MedicationRecord[] = [];

      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.medications && data.medications.length > 0) {
          medicationRecords.push({
            date: data.date,
            medications: data.medications,
            timestamp: data.timestamp,
            hasManualMeds: false
          });
        }
      });

      // ✅ Merge với currentMedications từ profile
      // CHỈ merge vào ĐÚNG NGÀY dateAdded (ngày thêm thuốc)
      if (profile && profile.currentMedications && profile.currentMedications.length > 0) {
        const manualMeds = profile.currentMedications;
        
        // Duyệt qua các record đã có từ survey
        medicationRecords.forEach((record, index) => {
          const existingMedNames = record.medications.map(m => getMedicationName(m));
          
          // Filter thuốc thủ công ĐÚNG ngày này
          const applicableMeds = manualMeds.filter(med => {
            // Nếu thuốc đã có trong survey record thì bỏ qua
            if (existingMedNames.includes(med.name)) return false;
            
            // Kiểm tra dateAdded
            if (!med.dateAdded) return false;
            const medDate = new Date(med.dateAdded).toISOString().split('T')[0];
            
            // ✅ FIX: CHỈ thêm nếu record.date === dateAdded (ĐÚNG ngày)
            // VD: thuốc thêm 14/2 → CHỈ hiện ở ngày 14/2, KHÔNG hiện ở 15/2, 16/2...
            return record.date === medDate;
          });

          // Nếu có thuốc áp dụng, merge vào record
          if (applicableMeds.length > 0) {
            medicationRecords[index] = {
              ...record,
              medications: [
                ...record.medications,
                ...applicableMeds.map(med => ({
                  name: med.name,
                  time: med.time || 'Thêm thủ công'
                }))
              ],
              hasManualMeds: true
            };
          }
        });

        // ✅ Tạo record mới cho các ngày KHÔNG có survey nhưng có thêm thuốc
        const existingDates = new Set(medicationRecords.map(r => r.date));
        
        manualMeds.forEach(med => {
          if (!med.dateAdded) return;
          
          const medDate = new Date(med.dateAdded).toISOString().split('T')[0];
          
          // Nếu ngày này chưa có record, tạo mới
          if (!existingDates.has(medDate)) {
            medicationRecords.push({
              date: medDate,
              medications: [{
                name: med.name,
                time: med.time || 'Thêm thủ công'
              }],
              timestamp: new Date(medDate).toISOString(),
              hasManualMeds: true
            });
            existingDates.add(medDate); // Đánh dấu đã tạo
          }
        });

        // Sắp xếp lại theo ngày giảm dần
        medicationRecords.sort((a, b) => b.date.localeCompare(a.date));
      }

      setRecords(medicationRecords);
      calculateStats(medicationRecords);
    } catch (error) {
      console.error('Error loading medication history:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterRecords = () => {
    if (!searchTerm.trim()) {
      setFilteredRecords(records);
      return;
    }

    const filtered = records.filter(record =>
      record.medications.some(med => {
        const medName = getMedicationName(med);
        return medName.toLowerCase().includes(searchTerm.toLowerCase());
      })
    );
    setFilteredRecords(filtered);
  };

  const calculateStats = (recordsList: MedicationRecord[]) => {
    if (recordsList.length === 0) {
      setStats(null);
      return;
    }

    // Đếm số lần xuất hiện của mỗi thuốc
    const medicationCount: Record<string, number> = {};
    const uniqueMeds = new Set<string>();

    recordsList.forEach(record => {
      record.medications.forEach(med => {
        const medName = getMedicationName(med);
        uniqueMeds.add(medName);
        medicationCount[medName] = (medicationCount[medName] || 0) + 1;
      });
    });

    // Tìm thuốc được sử dụng nhiều nhất
    let mostUsed: { name: string; count: number } | null = null;
    Object.entries(medicationCount).forEach(([name, count]) => {
      if (!mostUsed || count > mostUsed.count) {
        mostUsed = { name, count };
      }
    });

    // Tính số thuốc trung bình mỗi ngày
    const totalMeds = recordsList.reduce((sum, r) => sum + r.medications.length, 0);
    const avgMedsPerDay = totalMeds / recordsList.length;

    setStats({
      totalDays: recordsList.length,
      uniqueMedications: Array.from(uniqueMeds),
      mostUsedMedication: mostUsed,
      averageMedsPerDay: Number(avgMedsPerDay.toFixed(1))
    });
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateOnly = dateStr.split('T')[0];
    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateOnly === todayStr) return 'Hôm nay';
    if (dateOnly === yesterdayStr) return 'Hôm qua';

    return date.toLocaleDateString('vi-VN', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getRelativeTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const toggleExpand = (date: string) => {
    setExpandedDate(expandedDate === date ? null : date);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải lịch sử...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Pill className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Lịch sử sử dụng thuốc</h2>
              <p className="text-sm text-slate-500">Theo dõi thuốc đã sử dụng qua thời gian</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">Số ngày</span>
              </div>
              <p className="text-2xl font-bold text-blue-600">{stats.totalDays}</p>
              <p className="text-xs text-blue-700 mt-1">Ngày có dùng thuốc</p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Pill className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-medium text-purple-900">Loại thuốc</span>
              </div>
              <p className="text-2xl font-bold text-purple-600">{stats.uniqueMedications.length}</p>
              <p className="text-xs text-purple-700 mt-1">Thuốc khác nhau</p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-900">Trung bình</span>
              </div>
              <p className="text-2xl font-bold text-green-600">{stats.averageMedsPerDay}</p>
              <p className="text-xs text-green-700 mt-1">Thuốc/ngày</p>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-900">Dùng nhiều</span>
              </div>
              <p className="text-base font-bold text-amber-600 truncate">
                {stats.mostUsedMedication?.name || 'N/A'}
              </p>
              <p className="text-xs text-amber-700 mt-1">
                {stats.mostUsedMedication ? `${stats.mostUsedMedication.count} lần` : 'Chưa có dữ liệu'}
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm thuốc..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400 flex-shrink-0" />
            <select
              value={daysFilter}
              onChange={(e) => setDaysFilter(Number(e.target.value))}
              className="px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={7}>7 ngày</option>
              <option value={14}>14 ngày</option>
              <option value={30}>30 ngày</option>
              <option value={60}>60 ngày</option>
              <option value={90}>90 ngày</option>
            </select>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" />
          Dòng thời gian
        </h3>

        {filteredRecords.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Info className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-lg font-medium text-slate-600 mb-2">
              {searchTerm ? 'Không tìm thấy kết quả' : 'Chưa có lịch sử sử dụng thuốc'}
            </p>
            <p className="text-sm text-slate-500">
              {searchTerm 
                ? 'Thử tìm kiếm với từ khóa khác'
                : 'Hãy hoàn thành khảo sát hàng ngày hoặc thêm thuốc vào hồ sơ'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRecords.map((record, index) => {
              const isExpanded = expandedDate === record.date;
              const isToday = record.date === new Date().toISOString().split('T')[0];

              return (
                <div
                  key={record.date}
                  className={`border rounded-xl overflow-hidden transition-all ${
                    isToday 
                      ? 'border-blue-300 bg-blue-50' 
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  {/* Timeline Node & Header */}
                  <button
                    onClick={() => toggleExpand(record.date)}
                    className="w-full p-4 hover:bg-opacity-80 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      {/* Timeline Dot */}
                      <div className="relative flex-shrink-0 pt-1">
                        <div className={`w-4 h-4 rounded-full border-4 ${
                          isToday
                            ? 'bg-blue-500 border-blue-200'
                            : 'bg-slate-400 border-slate-200'
                        }`} />
                        {index < filteredRecords.length - 1 && (
                          <div className="absolute top-6 left-1/2 -translate-x-1/2 w-0.5 h-12 bg-slate-200" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <p className={`font-semibold ${
                              isToday ? 'text-blue-900' : 'text-slate-900'
                            }`}>
                              {formatDate(record.date)}
                            </p>
                            {isToday && (
                              <p className="px-2 py-0.5 bg-blue-500 text-white text-xs font-bold rounded-full">
                                MỚI
                              </p>
                            )}
                            {record.hasManualMeds && (
                              <p className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full flex items-center gap-1">
                                <Star className="w-3 h-3" />
                                Có thuốc thủ công
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm ${
                              isToday ? 'text-blue-700' : 'text-slate-500'
                            }`}>
                              {record.medications.length} thuốc
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-5 h-5 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {/* Preview (collapsed) */}
                        {!isExpanded && (
                          <div className="flex flex-wrap gap-2">
                            {record.medications.slice(0, 3).map((med, idx) => {
                              const medName = getMedicationName(med);
                              
                              return (
                                <span
                                  key={idx}
                                  className={`px-3 py-1 rounded-lg text-sm font-medium ${
                                    isToday
                                      ? 'bg-blue-100 text-blue-700'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {medName}
                                </span>
                              );
                            })}
                            {record.medications.length > 3 && (
                              <span className="px-3 py-1 bg-slate-200 text-slate-600 rounded-lg text-sm font-medium">
                                +{record.medications.length - 3} thuốc khác
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-4 pb-4">
                      <div className="pl-8 pt-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Clock className="w-4 h-4 text-slate-500" />
                          <span className="text-sm text-slate-600">
                            Ghi nhận lúc {getRelativeTime(record.timestamp)}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm font-medium text-slate-700 mb-2">
                            Danh sách thuốc đã sử dụng:
                          </p>
                          {record.medications.map((med, idx) => {
                            const medName = getMedicationName(med);
                            const medTime = getMedicationTime(med);
                            const isManual = medTime === 'Thêm thủ công';

                            return (
                              <div
                                key={idx}
                                className={`flex items-center gap-3 p-3 border rounded-lg ${
                                  isManual
                                    ? 'bg-purple-50 border-purple-200'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                  isManual ? 'bg-purple-100' : 'bg-blue-100'
                                }`}>
                                  <Pill className={`w-4 h-4 ${isManual ? 'text-purple-600' : 'text-blue-600'}`} />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-slate-900">{medName}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    {medTime && (
                                      <>
                                        {isManual ? (
                                          <Star className="w-3 h-3 text-purple-500" />
                                        ) : (
                                          <Clock className="w-3 h-3 text-slate-500" />
                                        )}
                                        <span className={`text-xs ${
                                          isManual ? 'text-purple-600 font-medium' : 'text-slate-500'
                                        }`}>
                                          {medTime}
                                        </span>
                                      </>
                                    )}
                                    {!medTime && (
                                      <span className="text-xs text-slate-500">
                                        Thuốc số {idx + 1} trong ngày
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info Box */}
      {filteredRecords.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-900 mb-1">Lưu ý</p>
              <p className="text-sm text-blue-800">
                Lịch sử này bao gồm thuốc từ khảo sát hàng ngày VÀ thuốc thêm thủ công từ hồ sơ. 
                Để có dữ liệu chính xác nhất, hãy hoàn thành khảo sát mỗi ngày và cập nhật thuốc khi cần.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}