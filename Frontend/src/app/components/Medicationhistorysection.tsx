// MedicationHistorySection.tsx
// ✅ Realtime: onSnapshot thay getDocs
// ✅ Hien thi 4 ngay dau, scroll de xem them

import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useUserProfile } from '../hooks/Useuserprofile';
import { 
  Pill, Calendar, Clock, TrendingUp, Filter, Search,
  ChevronDown, ChevronUp, CheckCircle2, Info, Star
} from 'lucide-react';

interface MedicationItem {
  name: string;
  time?: string;
  status?: 'active' | 'stopped';
  dateAdded?: string;
  dateRemoved?: string;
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

const getMedicationName = (med: string | MedicationItem): string =>
  typeof med === 'string' ? med : med.name;

const getMedicationTime = (med: string | MedicationItem): string | null =>
  typeof med === 'string' ? null : (med.time || null);

const getMedicationStatus = (med: string | MedicationItem): 'active' | 'stopped' =>
  typeof med === 'string' ? 'active' : (med.status || 'active');

const getMedDateAdded = (med: string | MedicationItem): string | null =>
  typeof med === 'string' ? null : (med.dateAdded || null);

const getMedDateRemoved = (med: string | MedicationItem): string | null =>
  typeof med === 'string' ? null : (med.dateRemoved || null);

const fmtDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const INITIAL_VISIBLE = 4; // So ngay hien thi ban dau

export function MedicationHistorySection() {
  const { currentUser } = useAuth();
  const { profile, loading: profileLoading } = useUserProfile();

  // Raw data tu Firestore (realtime)
  const [checkInData, setCheckInData] = useState<Array<{ date: string; medications: any[]; timestamp: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [daysFilter, setDaysFilter] = useState<number>(30);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const timelineRef = useRef<HTMLDivElement>(null);

  // ===== REALTIME: onSnapshot =====
  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    const checkInsRef = collection(db, 'users', currentUser.uid, 'dailyCheckIns');
    const q = query(checkInsRef, orderBy('date', 'desc'), limit(daysFilter));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Array<{ date: string; medications: any[]; timestamp: string }> = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        if (d.medications && d.medications.length > 0) {
          // Dedup theo ten (giu phan tu dau tien)
          const seen = new Set<string>();
          const uniqueMeds = d.medications.filter((med: any) => {
            const name = (typeof med === 'string' ? med : med.name || '').toLowerCase().trim();
            if (seen.has(name)) return false;
            seen.add(name);
            return true;
          });
          data.push({ date: d.date, medications: uniqueMeds, timestamp: d.timestamp });
        }
      });
      setCheckInData(data);
      setLoading(false);
    }, (error) => {
      console.error('Realtime error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser, daysFilter]);

  // Reset visibleCount khi doi filter
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [daysFilter, searchTerm]);

  // Deduplicate mang thuoc theo ten (giu phan tu dau tien)
  const deduplicateMeds = (meds: Array<string | MedicationItem>): Array<string | MedicationItem> => {
    const seen = new Set<string>();
    return meds.filter(med => {
      const name = getMedicationName(med).toLowerCase().trim();
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    });
  };

  // ===== 2 NGUON DOC LAP: dailyCheckIns + medicationHistory thu cong =====
  const allRecords = useMemo((): MedicationRecord[] => {
    // Doi ca profile va checkInData load xong moi tinh
    if (!profile) return [];

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysFilter);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const historySource = profile?.medicationHistory && profile.medicationHistory.length > 0
      ? profile.medicationHistory
      : (profile?.currentMedications || []).map(med => ({
          drugId: med.drugId,
          name: med.name,
          time: med.time,
          dateAdded: med.dateAdded,
          dateRemoved: undefined as string | undefined,
          status: 'active' as const
        }));

    const historyMap = new Map(
      historySource.map(h => [h.name.toLowerCase().trim(), h])
    );



    // ===== NGUON 1: dailyCheckIns — date = ngay checkin =====
    const checkInMap = new Map<string, MedicationRecord>();
    checkInData.forEach(d => {
      if (d.date < cutoffStr) return;
      const seen = new Set<string>();
      const meds: MedicationItem[] = [];
      d.medications.forEach((med: any) => {
        const medName = (typeof med === 'string' ? med : med.name || '').trim();
        const key = medName.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        const histEntry = historyMap.get(key);
        meds.push({
          name: medName,
          time: histEntry?.time || (typeof med === 'object' ? med.time : '') || '',
          status: histEntry?.status || 'active',
          dateAdded: histEntry?.dateAdded || d.date, // ngay dau tien them thuoc (tu history), fallback ngay checkin
          dateRemoved: histEntry?.dateRemoved
        });
      });
      if (meds.length > 0) {
        checkInMap.set(d.date, {
          date: d.date,
          medications: meds,
          timestamp: d.timestamp,
          hasManualMeds: false
        });
      }
    });

    // ===== NGUON 2: medicationHistory — them thuoc con thieu vao tung record checkin =====
    // Voi moi record checkin, kiem tra xem co thuoc nao trong history ma chua co → them vao
    // Neu thuoc chua tung co trong bat ky checkin nao → tao record rieng theo dateAdded

    // Set ten thuoc tung xuat hien trong checkin cua tung ngay
    const checkInNamesByDate = new Map<string, Set<string>>();
    checkInData.forEach(d => {
      const names = new Set<string>();
      d.medications.forEach((m: any) => {
        names.add((typeof m === 'string' ? m : m.name || '').toLowerCase().trim());
      });
      checkInNamesByDate.set(d.date, names);
    });

    // Them thuoc con thieu vao tung record checkIn
    checkInMap.forEach((record, date) => {
      const namesInRecord = new Set(record.medications.map(m => getMedicationName(m).toLowerCase().trim()));
      historySource.forEach(med => {
        const key = med.name.toLowerCase().trim();
        if (namesInRecord.has(key)) return; // Da co roi
        // Chi them neu thuoc nay da duoc dung truoc hoac dung ngay do
        // (dateAdded <= ngay checkin)
        if (!med.dateAdded) return;
        const medAddedDate = new Date(med.dateAdded).toISOString().split('T')[0];
        if (medAddedDate > date) return; // Chua them thuoc vao ngay checkin nay
        record.medications.push({
          name: med.name,
          time: med.time || '',
          status: med.status || 'active',
          dateAdded: med.dateAdded,
          dateRemoved: med.dateRemoved
        });
        namesInRecord.add(key);
        record.hasManualMeds = true;
      });
    });

    // Tao record rieng cho thuoc chi co trong history (khong co trong checkin nao)
    const allCheckInNames = new Set<string>();
    checkInData.forEach(d => {
      d.medications.forEach((m: any) => {
        allCheckInNames.add((typeof m === 'string' ? m : m.name || '').toLowerCase().trim());
      });
    });

    const manualMap = new Map<string, MedicationRecord>();
    historySource.forEach(med => {
      if (!med.dateAdded) return;
      if (allCheckInNames.has(med.name.toLowerCase().trim())) return; // Da co trong checkin
      const date = new Date(med.dateAdded).toISOString().split('T')[0];
      if (date < cutoffStr) return;
      if (!manualMap.has(date)) {
        manualMap.set(date, { date, medications: [], timestamp: med.dateAdded, hasManualMeds: true });
      }
      const record = manualMap.get(date)!;
      const alreadyIn = record.medications.some(
        m => getMedicationName(m).toLowerCase().trim() === med.name.toLowerCase().trim()
      );
      if (!alreadyIn) {
        record.medications.push({
          name: med.name,
          time: med.time || '',
          status: med.status || 'active',
          dateAdded: med.dateAdded,
          dateRemoved: med.dateRemoved
        });
      }
    });

    // Gop manualMap vao dateMap
    const dateMap = new Map<string, MedicationRecord>([...checkInMap]);
    manualMap.forEach((record, date) => {
      if (dateMap.has(date)) {
        const existing = dateMap.get(date)!;
        record.medications.forEach(med => {
          const alreadyIn = existing.medications.some(
            m => getMedicationName(m).toLowerCase().trim() === getMedicationName(med).toLowerCase().trim()
          );
          if (!alreadyIn) {
            existing.medications.push(med);
            existing.hasManualMeds = true;
          }
        });
      } else {
        dateMap.set(date, record);
      }
    });

    const medicationRecords = Array.from(dateMap.values()).filter(r => r.medications.length > 0);
    medicationRecords.sort((a, b) => b.date.localeCompare(a.date));

    return medicationRecords;
  }, [checkInData, profile, daysFilter]);

  // ===== FILTER theo search =====
  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return allRecords;
    return allRecords.filter(record =>
      record.medications.some(med =>
        getMedicationName(med).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [allRecords, searchTerm]);

  // Phan chia: hien thi va an
  const visibleRecords = filteredRecords.slice(0, visibleCount);
  const hasMore = filteredRecords.length > visibleCount;
  const hiddenCount = filteredRecords.length - visibleCount;

  // ===== STATS =====
  const stats = useMemo((): MedicationStats | null => {
    if (allRecords.length === 0) return null;
    const medicationCount: Record<string, number> = {};
    const uniqueMeds = new Set<string>();
    allRecords.forEach(record => {
      record.medications.forEach(med => {
        const name = getMedicationName(med);
        uniqueMeds.add(name);
        medicationCount[name] = (medicationCount[name] || 0) + 1;
      });
    });
    let mostUsed: { name: string; count: number } | null = null;
    Object.entries(medicationCount).forEach(([name, count]) => {
      if (!mostUsed || count > mostUsed.count) mostUsed = { name, count };
    });
    const totalMeds = allRecords.reduce((sum, r) => sum + r.medications.length, 0);
    return {
      totalDays: allRecords.length,
      uniqueMedications: Array.from(uniqueMeds),
      mostUsedMedication: mostUsed,
      averageMedsPerDay: Number((totalMeds / allRecords.length).toFixed(1))
    };
  }, [allRecords]);

  const formatDate = (dateStr: string): string => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return 'Hôm nay';
    if (dateStr === yesterday) return 'Hôm qua';
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const getRelativeTime = (timestamp: string): string =>
    new Date(timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const toggleExpand = (date: string) =>
    setExpandedDate(expandedDate === date ? null : date);

  const handleShowMore = () => {
    setVisibleCount(prev => prev + 7);
    // Scroll xuong sau khi hien them
    setTimeout(() => {
      timelineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 100);
  };

  if (loading || profileLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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
          {/* Realtime indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 border border-green-200 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs text-green-700 font-medium">Trực tiếp</span>
          </div>
        </div>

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
      </div>

      {/* Timeline */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" />
          Dòng thời gian
        </h3>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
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
          <div ref={timelineRef}>
            <div className="space-y-4">
              {visibleRecords.map((record, index) => {
                const isExpanded = expandedDate === record.date;
                const isToday = record.date === new Date().toISOString().split('T')[0];

                return (
                  <div
                    key={record.date}
                    className={`border rounded-xl overflow-hidden transition-all ${
                      isToday ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => toggleExpand(record.date)}
                      className="w-full p-4 hover:bg-opacity-80 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="relative flex-shrink-0 pt-1">
                          <div className={`w-4 h-4 rounded-full border-4 ${
                            isToday ? 'bg-blue-500 border-blue-200' : 'bg-slate-400 border-slate-200'
                          }`} />
                          {index < visibleRecords.length - 1 && (
                            <div className="absolute top-6 left-1/2 -translate-x-1/2 w-0.5 h-12 bg-slate-200" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className={`font-semibold ${isToday ? 'text-blue-900' : 'text-slate-900'}`}>
                                {formatDate(record.date)}
                              </p>
                              {isToday && (
                                <span className="px-2 py-0.5 bg-blue-500 text-white text-xs font-bold rounded-full mb-4">
                                  MỚI
                                </span>
                              )}
                              {record.hasManualMeds && (
                                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full flex items-center gap-1 mb-4">
                                  <Star className="w-3 h-3" />
                                  Có thuốc được thêm thủ công
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-sm ${isToday ? 'text-blue-700' : 'text-slate-500'}`}>
                                {record.medications.length} thuốc
                              </span>
                              {isExpanded
                                ? <ChevronUp className="w-5 h-5 text-slate-400" />
                                : <ChevronDown className="w-5 h-5 text-slate-400" />
                              }
                            </div>
                          </div>

                          {!isExpanded && (
                            <div className="flex flex-wrap gap-2">
                              {record.medications.slice(0, 3).map((med, idx) => (
                                <span
                                  key={idx}
                                  className={`px-3 py-1 rounded-lg text-sm font-medium ${
                                    isToday ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {getMedicationName(med)}
                                </span>
                              ))}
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

                    {isExpanded && (
                      <div className="px-4 pb-4">
                        <div className="pl-8">
                          <div className="space-y-2">
                            <p className="text-sm font-medium text-slate-700 mb-2">
                              Danh sách thuốc đã sử dụng:
                            </p>
                            {record.medications.map((med, idx) => {
                              const medName = getMedicationName(med);
                              const medTime = getMedicationTime(med);
                              const medStatus = getMedicationStatus(med);
                              const isManual = medTime === 'Thêm thủ công';
                              const isStopped = medStatus === 'stopped';
                              return (
                                <div
                                  key={idx}
                                  className={`flex items-center gap-3 p-3 border rounded-lg ${
                                    isStopped ? 'bg-slate-50 border-slate-200 opacity-70'
                                    : isManual ? 'bg-purple-50 border-purple-200'
                                    : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                    isStopped ? 'bg-slate-100' : isManual ? 'bg-purple-100' : 'bg-blue-100'
                                  }`}>
                                    <Pill className={`w-4 h-4 ${isStopped ? 'text-slate-400' : isManual ? 'text-purple-600' : 'text-blue-600'}`} />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className={`font-medium ${isStopped ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{medName}</p>
                                      {isStopped ? (
                                        <span className="px-1.5 py-0.5 bg-red-100 text-red-600 rounded text-xs font-medium">Đã ngừng</span>
                                      ) : (
                                        <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">Đang dùng</span>
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-0.5 mt-1.5">
                                      {medTime && medTime !== 'Thêm thủ công' && (
                                        <div className="flex items-center gap-1.5">
                                          <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                          <span className="text-xs text-slate-500">Thời gian: <span className="font-medium text-slate-700">{medTime}</span></span>
                                        </div>
                                      )}
                                      {getMedDateAdded(med) && (
                                        <div className="flex items-center gap-1.5">
                                          <Calendar className="w-3 h-3 text-blue-400 flex-shrink-0" />
                                          <span className="text-xs text-slate-500">Ngày thêm: <span className="font-medium text-blue-600">{fmtDate(getMedDateAdded(med)!)}</span></span>
                                        </div>
                                      )}
                                      {isStopped && getMedDateRemoved(med) && (
                                        <div className="flex items-center gap-1.5">
                                          <Calendar className="w-3 h-3 text-red-400 flex-shrink-0" />
                                          <span className="text-xs text-slate-500">Ngày ngưng: <span className="font-medium text-red-500">{fmtDate(getMedDateRemoved(med)!)}</span></span>
                                        </div>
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

            {/* Show more button */}
            {hasMore && (
              <div className="mt-4 text-center">
                <p
                  onClick={handleShowMore}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                  Xem thêm
                </p>
              </div>
            )}

            {/* Summary khi da hien thi het */}
            {!hasMore && filteredRecords.length > INITIAL_VISIBLE && (
              <div className="mt-4 text-center">
                <p className="text-xs text-slate-400">
                  Đã hiển thị tất cả {filteredRecords.length} ngày
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}