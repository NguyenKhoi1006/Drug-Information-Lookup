// components/Overview.tsx
import { useState, useMemo } from 'react';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { SearchBar } from './SearchBar';
import { AgeFilter } from './AgeFilter';
import { DrugCard } from './DrugCard';
import { DrugDetailModal } from './DrugDetailModal';

export function Overview() {
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'children' | 'adults' | 'elderly' | 'all'>('all');
  const [selectedDrugId, setSelectedDrugId] = useState<string | null>(null);

  // Lấy data realtime từ Firestore
  const { drugs, loading, error, connected, refetch } = useRealtimeDrugs();

  // Filter drugs dựa trên search và age (useMemo để tối ưu performance)
  const filteredDrugs = useMemo(() => {
    return drugs.filter((drug) => {
      // Safe check cho các field có thể undefined
      const matchesSearch = 
        searchQuery === '' || 
        (drug.name && drug.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (drug.classification && drug.classification.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesAge =
        ageFilter === 'all'
          ? true
          : drug.ageGroups && Array.isArray(drug.ageGroups)
            ? drug.ageGroups.includes(ageFilter)
            : true;

            
            return matchesSearch && matchesAge;
          });
        }, [drugs, searchQuery, ageFilter]);

  return (
    <>
      {/* Search and Filter Section */}
      <div className="flex items-center justify-between mb-12">
        <SearchBar value={searchQuery} onChange={setSearchQuery} />
        <AgeFilter selected={ageFilter} onChange={setAgeFilter} />
      </div>

      {/* Loading State */}
      {loading && drugs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 text-lg font-medium">Đang tải dữ liệu ...</p>
          <p className="text-slate-500 text-sm mt-2">Vui lòng đợi trong giây lát</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-bold text-red-900 mb-2">Không thể tải dữ liệu</h3>
          <p className="text-red-700 mb-6">{error}</p>
          <button
            onClick={refetch}
            className="px-6 py-3 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 transition-colors"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Drug Cards Grid */}
      {!loading && !error && (
        <>
          <div className="flex flex-wrap gap-5 pl-20">
            {filteredDrugs.map((drug) => (
              <DrugCard 
                key={drug.id} 
                drug={drug} 
                onClick={() => setSelectedDrugId(drug.id)}
              />
            ))}
          </div>

          {/* Empty State */}
          {filteredDrugs.length === 0 && drugs.length > 0 && (
            <div className="w-full text-center py-20">
              <div className="text-6xl mb-6">🔍</div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">
                Không tìm thấy thuốc phù hợp
              </h3>
              <p className="text-slate-500 mb-6">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
              </p>
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                  style={{ borderRadius: '20px' }}
                >
                  Xóa tìm kiếm
                </button>
                <button
                  onClick={() => setAgeFilter('all')}
                  className="px-4 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                  style={{ borderRadius: '20px' }}
                >
                  Reset bộ lọc
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Drug Detail Modal */}
      <DrugDetailModal 
        drugId={selectedDrugId} 
        onClose={() => setSelectedDrugId(null)} 
      />
    </>
  );
}