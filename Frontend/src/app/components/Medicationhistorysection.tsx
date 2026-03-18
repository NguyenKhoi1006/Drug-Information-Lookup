import { useState, useEffect, useRef, useMemo } from 'react';
import { useUserProfile } from '../hooks/useUserProfile';
import type { MedicationHistoryEntry } from '../hooks/useUserProfile';
import {
  Pill, Calendar, Clock, TrendingUp, Filter, Search,
  ChevronDown, CheckCircle2, Info
} from 'lucide-react';

interface DayRecord {
  date: string;
  activeMeds: MedicationHistoryEntry[];
  stoppedMeds: MedicationHistoryEntry[];
}

interface MedicationStats {
  totalDays: number;
  uniqueMedications: string[];
  mostUsedMedication: { name: string; days: number } | null;
  averageActiveMedsPerDay: number;
}

const toDateStr = (iso: string): string =>
  new Date(iso).toISOString().split('T')[0];

const INITIAL_VISIBLE = 4;

export function MedicationHistorySection() {
  const { profile, loading: profileLoading } = useUserProfile();

  const [searchTerm, setSearchTerm] = useState('');
  const [daysFilter, setDaysFilter] = useState<number>(30);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [daysFilter, searchTerm]);

  const allDayRecords = useMemo((): DayRecord[] => {
    if (!profile) return [];

    const history: MedicationHistoryEntry[] = profile.medicationHistory || [];
    if (history.length === 0) return [];

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysFilter);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const eventDates = new Set<string>();
    history.forEach(med => {
      const addedDay = toDateStr(med.dateAdded);
      if (addedDay >= cutoffStr) eventDates.add(addedDay);
      if (med.dateRemoved) {
        const removedDay = toDateStr(med.dateRemoved);
        if (removedDay >= cutoffStr) eventDates.add(removedDay);
      }
    });

    const records: DayRecord[] = [];

    eventDates.forEach(date => {
      const activeMeds = history.filter(med => {
        const addedDay = toDateStr(med.dateAdded);
        const removedDay = med.dateRemoved ? toDateStr(med.dateRemoved) : null;
        return addedDay <= date && (removedDay === null || removedDay > date);
      });

      const stoppedMeds = history.filter(med => {
        if (!med.dateRemoved) return false;
        return toDateStr(med.dateRemoved) === date;
      });

      if (activeMeds.length > 0 || stoppedMeds.length > 0) {
        records.push({ date, activeMeds, stoppedMeds });
      }
    });

    records.sort((a, b) => b.date.localeCompare(a.date));
    return records;
  }, [profile, daysFilter]);

  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return allDayRecords;
    const term = searchTerm.toLowerCase();
    return allDayRecords.filter(r =>
      r.activeMeds.some(m => m.name.toLowerCase().includes(term)) ||
      r.stoppedMeds.some(m => m.name.toLowerCase().includes(term))
    );
  }, [allDayRecords, searchTerm]);

  const visibleRecords = filteredRecords.slice(0, visibleCount);
  const hasMore = filteredRecords.length > visibleCount;

  const stats = useMemo((): MedicationStats | null => {
    if (allDayRecords.length === 0) return null;

    const medDayCount: Record<string, number> = {};
    const uniqueNames = new Set<string>();

    allDayRecords.forEach(r => {
      // Tính cả thuốc active lẫn đã ngừng
      const allMeds = [...r.activeMeds, ...r.stoppedMeds];
      allMeds.forEach(m => {
        uniqueNames.add(m.name);
        medDayCount[m.name] = (medDayCount[m.name] || 0) + 1;
      });
    });

    let mostUsed: { name: string; days: number } | null = null;
    Object.entries(medDayCount).forEach(([name, days]) => {
      if (!mostUsed || days > mostUsed.days) mostUsed = { name, days };
    });

    const totalAll = allDayRecords.reduce(
      (s, r) => s + r.activeMeds.length + r.stoppedMeds.length, 0
    );

    return {
      totalDays: allDayRecords.length,
      uniqueMedications: Array.from(uniqueNames),
      mostUsedMedication: mostUsed,
      averageActiveMedsPerDay: Number((totalAll / allDayRecords.length).toFixed(1)),
    };
  }, [allDayRecords]);

  const formatDate = (dateStr: string): string => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return 'Hôm nay';
    if (dateStr === yesterday) return 'Hôm qua';
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  const handleShowMore = () => {
    setVisibleCount(prev => prev + 7);
    setTimeout(() => {
      timelineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 100);
  };

  if (profileLoading) {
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
          <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 border border-green-200 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs text-green-700 font-medium">Trực tiếp</span>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <p className="text-2xl font-bold text-green-600">{stats.averageActiveMedsPerDay}</p>
              <p className="text-xs text-green-700 mt-1">Thuốc/ngày (trung bình)</p>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-900">Dùng nhiều nhất</span>
              </div>
              <p className="text-base font-bold text-amber-600 truncate">
                {stats.mostUsedMedication?.name || 'N/A'}
              </p>
              <p className="text-xs text-amber-700 mt-1">
                {stats.mostUsedMedication
                  ? `${stats.mostUsedMedication.days} ngày`
                  : 'Chưa có dữ liệu'}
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
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400 flex-shrink-0" />
            <select
              value={daysFilter}
              onChange={e => setDaysFilter(Number(e.target.value))}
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
                : 'Hãy thêm thuốc vào hồ sơ để bắt đầu theo dõi'}
            </p>
          </div>
        ) : (
          <div ref={timelineRef}>
            <div className="space-y-3">
              {visibleRecords.map((record, index) => {
                const isToday = record.date === new Date().toISOString().split('T')[0];
                const activeCount = record.activeMeds.length;
                const stoppedCount = record.stoppedMeds.length;
                const totalCount = activeCount + stoppedCount;

                return (
                  <div
                    key={record.date}
                    className={`border rounded-xl p-4 ${
                      isToday
                        ? 'border-blue-300 bg-blue-50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Timeline dot + line */}
                      <div className="relative flex-shrink-0 pt-1">
                        <div className={`w-4 h-4 rounded-full border-4 ${
                          isToday
                            ? 'bg-blue-500 border-blue-200'
                            : 'bg-slate-400 border-slate-200'
                        }`} />
                        {index < visibleRecords.length - 1 && (
                          <div className="absolute top-6 left-1/2 -translate-x-1/2 w-0.5 h-8 bg-slate-200" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Ngày + badges + số lượng */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`font-semibold text-sm ${
                              isToday ? 'text-blue-900' : 'text-slate-700'
                            }`}>
                              {formatDate(record.date)}
                            </p>
                            {isToday && (
                              <span className="px-2 py-0.5 mb-4 bg-blue-500 text-white text-xs font-bold rounded-full">
                                MỚI
                              </span>
                            )}
                            {stoppedCount > 0 && (
                              <span className="px-2 py-0.5 mb-4 bg-red-100 text-red-600 text-xs font-medium rounded-full">
                                {stoppedCount} ngừng
                              </span>
                            )}
                          </div>
                          {/* Tổng số thuốc đã dùng (kể cả đã ngừng) */}
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            isToday
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}>
                            {totalCount} thuốc
                          </span>
                        </div>

                        {/* Tên thuốc đang dùng */}
                        <div className="flex flex-wrap gap-1.5">
                          {record.activeMeds.map((med, idx) => (
                            <span
                              key={med.id ?? idx}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                                isToday
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-white border border-slate-200 text-slate-700'
                              }`}
                            >
                              {med.name}
                            </span>
                          ))}
                          {/* Tên thuốc vừa ngừng hôm nay - gạch ngang */}
                          {record.stoppedMeds.map((med, idx) => (
                            <span
                              key={`stopped-${med.id ?? idx}`}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 border border-red-200 text-red-400 line-through"
                            >
                              {med.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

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

            {!hasMore && filteredRecords.length > INITIAL_VISIBLE && (
              <div className="mt-4 text-center">
                  <p className="text-xs text-slate-400">
                  Đã hiển thị tất cả {filteredRecords.length} mốc thời gian
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}