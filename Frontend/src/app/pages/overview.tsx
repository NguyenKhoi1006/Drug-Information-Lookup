// components/Overview.tsx
import { useState, useMemo } from 'react';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { usePagination } from '../hooks/usePagination';
import { SearchBar } from '../components/SearchBar';
import { AgeFilter } from './AgeFilter';
import { DrugCard } from './DrugCard';
import { DrugDetailModal } from './DrugDetailModal';
import { Pagination } from '../components/Pagination';
import { ScrollToTop, ScrollToTopButton } from '../components/ScrollToTop';

export function Overview() {
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'children' | 'adults' | 'elderly' | 'all'>('all');
  const [selectedDrugId, setSelectedDrugId] = useState<string | null>(null);

  // Lấy data realtime từ Firestore
  const { drugs, loading, error, connected, refetch } = useRealtimeDrugs();

  // Filter drugs dựa trên search và age (useMemo để tối ưu performance)
  const filteredDrugs = useMemo(() => {
    return drugs.filter((drug) => {
      // Advanced search: Tách keyword thành các từ riêng lẻ
      const keyword = searchQuery.toLowerCase().trim();
      
      // Tách keyword thành mảng các từ (split by space)
      const keywords = keyword.split(/\s+/).filter(word => word.length > 0);
      
      // Nếu không có keyword, hiển thị tất cả
      if (keywords.length === 0) {
        const matchesAge = ageFilter === 'all' 
          ? true 
          : (drug.ageGroups && Array.isArray(drug.ageGroups) 
              ? drug.ageGroups.includes(ageFilter)
              : true);
        return matchesAge;
      }
      
      // Tất cả các fields để search
      const searchableFields = [
        drug.name,
        drug.classification,
        drug.suitableFor,
        drug.manufacturer,
        drug.instructions,
        drug.contraindications,
        drug.warning,
      ].filter(field => typeof field === 'string');
      
      // Join tất cả fields thành 1 string để search
      const searchableText = searchableFields.join(' ').toLowerCase();
      
      // Check xem TẤT CẢ keywords có xuất hiện trong text không
      // Ví dụ: "thuốc cúm" -> phải có cả "thuốc" VÀ "cúm"
      const matchesSearch = keywords.every(word => 
        searchableText.includes(word)
      );
      const matchesAge =
        ageFilter === 'all'
          ? true
          : drug.ageGroups && Array.isArray(drug.ageGroups)
            ? drug.ageGroups.includes(ageFilter)
            : true;
        
        return matchesSearch && matchesAge;
      });

  }, [drugs, searchQuery, ageFilter]);

  // Pagination
  const {
    currentPage,
    totalPages,
    currentItems,
    goToPage,
    nextPage,
    prevPage,
    canGoNext,
    canGoPrev,
    startIndex,
    endIndex,
    totalItems,
  } = usePagination({
    items: filteredDrugs,
    itemsPerPage: 9, // 3x3 grid
  });

  return (
    <>
      {/* Auto scroll to top khi chuyển trang */}
      <ScrollToTop currentPage={currentPage} />
      
      {/* Scroll to top button */}
      <ScrollToTopButton />
      

      {/* Search and Filter Section */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-8 sm:mb-12">
        <SearchBar value={searchQuery} onChange={setSearchQuery} />
        <AgeFilter selected={ageFilter} onChange={setAgeFilter} />
      </div>

      {/* Loading State */}
      {loading && drugs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 text-lg font-medium">Đang tải dữ liệu từ Firestore...</p>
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 justify-items-center">
            {currentItems.map((drug) => (
              <DrugCard 
                key={drug.id} 
                drug={drug} 
                onClick={() => setSelectedDrugId(drug.id)}
              />
            ))}
          </div>

          {/* Empty State */}
          {filteredDrugs.length === 0 && drugs.length > 0 && (
            <div className="col-span-full w-full text-center py-12 sm:py-20">
              <div className="text-4xl sm:text-6xl mb-4 sm:mb-6">🔍</div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">
                Không tìm thấy thuốc phù hợp
              </h3>
              <p className="text-sm sm:text-base text-slate-500 mb-4 sm:mb-6">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                <button
                  onClick={() => setSearchQuery('')}
                  className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                  style={{borderRadius: '20px'}}
                >
                  Xóa tìm kiếm
                </button>
                <button
                  onClick={() => setAgeFilter('all')}
                  className="w-full sm:w-auto px-4 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                  style={{borderRadius: '20px'}}
                >
                  Reset bộ lọc
                </button>
              </div>
            </div>
          )}

          {/* Pagination */}
          {filteredDrugs.length > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={goToPage}
              onPrevious={prevPage}
              onNext={nextPage}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
              startIndex={startIndex}
              endIndex={endIndex}
              totalItems={totalItems}
            />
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