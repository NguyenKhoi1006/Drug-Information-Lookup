import { useMemo, useState } from 'react';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { usePagination } from '../hooks/usePagination';
import { Pagination } from '../components/Pagination';
import { ScrollToTop, ScrollToTopButton } from '../components/ScrollToTop';
import { List, X } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';

// ✅ Import hook để fetch data
export interface DrugInteraction {
  drugId: string;
  drugName: string;
  severityLevel: 'minor' | 'moderate' | 'major' | 'severe';
  effect: string;
  recommendation: string;
}


export interface Drug {
  id: string;             // ID duy nhất của thuốc
  name: string;           // Tên thuốc
  sort: string;           // Nhóm tác dụng hoặc loại thuốc
  classification: string; // Phân loại dược lý
  safetyLevel: "safe" | "caution" | "danger"; // Mức độ an toàn
  suitableFor: string;    // Đối tượng sử dụng (ví dụ: Người lớn, Trẻ em)
  instructions: string;   // Hướng dẫn sử dụng
  warning: string;        // Cảnh báo đặc biệt
  ageGroups: ("children" | "adults" | "elderly")[]; // Nhóm tuổi phù hợp
  organRisks: OrganRisk[]; // Rủi ro theo cơ quan
  interactionTags: string[]; // Các thẻ tương tác thuốc
    interactions?: DrugInteraction[];
  allergens?: string[];
  contraindications?: {
    condition: string;
    severityLevel: 'warning' | 'contraindicated' | 'absolute_contraindicated';
    reason: string;
    recommendation: string;
  }[];
}

export interface OrganRisk {
  organ: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  reason: string;
}

interface DrugCatalogProps {
  onCategorySelect?: (categoryId: string) => void;
}

interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  drugCount: number;
}

// Mapping icons
const sort_ICONS: Record<string, string> = {
  'giảm đau': '💊',
  'hạ sốt': '🌡️',
  'giảm đau – hạ sốt': '💊',
  'thuốc giảm đau': '💊',
  'kháng sinh': '🦠',
  'kháng sinh penicillin': '🦠',
  'penicillin': '🦠',
  'kháng nấm': '🍄',
  'kháng nấm azole': '🍄',
  'azole': '🍄',
  'tim mạch': '❤️',
  'thuốc tim mạch': '❤️',
  'tiêu hóa': '🍽️',
  'tiêu hoá': '🍽️',
  'dạ dày': '🍽️',
  'ức chế bơm proton': '🍽️',
  'thuốc dạ dày': '🍽️',
  'dị ứng': '🌿',
  'kháng histamin': '🌿',
  'chống dị ứng': '🌿',
  'nội tiết': '🩸',
  'tiểu đường': '🩸',
  'điều trị tiểu đường': '🩸',
  'vitamin': '🍊',
  'bổ sung dinh dưỡng': '🍊',
  'chống viêm': '🔥',
  'nsaid': '🔥',
  'ngoài da': '🧴',
  'xoa bóp': '🧴',
  'dầu xoa': '🧴',
  'nhỏ mắt': '👁️',
  'thuốc mắt': '👁️',
  'default': '💊',
};

function getIconForsort(sort: string): string {
  if (!sort) return sort_ICONS.default;
  
  const normalized = sort.toLowerCase().trim();
  
  if (sort_ICONS[normalized]) {
    return sort_ICONS[normalized];
  }

  for (const [key, icon] of Object.entries(sort_ICONS)) {
    if (key === 'default') continue;
    if (normalized.includes(key) || key.includes(normalized)) {
      return icon;
    }
  }
  
  return sort_ICONS.default;
}

function getDescription(classification: string): string {
  if (!classification) return 'Không có mô tả cụ thể cho phân loại này.';
  
  return `Thuốc ${classification.toLowerCase()}.`;
}

export function DrugCatalog({ onCategorySelect }: DrugCatalogProps) {
  // ✅ Gọi hook để fetch data ngay trong component
  const { drugs, loading, error, connected } = useRealtimeDrugs();
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  const categories = useMemo(() => {
    if (!Array.isArray(drugs) || drugs.length === 0) {
      return [];
    }

    const sortMap = new Map<string, Drug[]>();

    drugs.forEach(drug => {
      const sort = drug?.sort?.trim();
      
      if (!sort) return;

      if (!sortMap.has(sort)) {
        sortMap.set(sort, []);
      }
      
      sortMap.get(sort)!.push(drug);
    });

    return Array.from(sortMap.entries())
      .map(([sort, categoryDrugs]) => ({
        id: sort.toLowerCase().replace(/\s+/g, '-'),
        name: sort,
        icon: getIconForsort(sort),
        description: getDescription(categoryDrugs[0].classification),
        drugCount: categoryDrugs.length,
      }))
      .sort((a, b) => b.drugCount - a.drugCount);
  }, [drugs]);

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
    items: categories,
    itemsPerPage: 9,
  });

  // ✅ Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-lg font-medium">Đang tải dữ liệu...</p>
        <p className="text-slate-500 text-sl mt-2">Vui lòng đợi trong giây lát</p>
      </div>
    );
  }

  // ✅ Error state
  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">❌</div>
        <p className="text-red-500 text-lg">Lỗi tải dữ liệu</p>
        <p className="text-gray-400 text-sl mt-2">{error}</p>
      </div>
    );
  }

  // ✅ Empty state
  if (categories.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📦</div>
        <p className="text-gray-500 text-lg">Chưa có dữ liệu phân loại thuốc</p>
        <p className="text-gray-400 text-sl mt-2">
          {drugs.length === 0 
            ? 'Chưa có thuốc nào trong database' 
            : 'Các thuốc chưa có thông tin phân loại'}
        </p>
        <p className="text-teal-600 text-sl mt-4">
          Socket: {connected ? '✅ Đã kết nối' : '❌ Chưa kết nối'}
        </p>
      </div>
    );
  }

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
    onCategorySelect?.(category.id);
  };

  return (
    <div className="w-full">
      {/* Header Section */}
      <div className="mb-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info Section */}
        <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-gray-200 text-left">
          <h1 className="font-bold text-slate-900 mb-4 flex items-center gap-3">
            <List className="w-8 h-8 text-teal-600" />
            <span className="text-2xl">Danh mục thuốc</span>
          </h1>
          
          <div className="space-y-2 text-sl leading-relaxed text-gray-700">
            <p>• Khám phá các loại thuốc được phân loại theo nhóm tác dụng</p>
            <p>• Danh mục thuốc được phân loại theo nhóm tác dụng dược lý.</p>
            <p>• Nhấp vào từng danh mục để xem danh sách chi tiết các loại thuốc và thông tin cụ thể về từng sản phẩm.</p>
            <p className="text-teal-600 font-medium mt-4">
              Tổng số: <span className="font-bold">{categories.length}</span> danh mục • <span className="font-bold">{drugs.length}</span> loại thuốc
            </p>
          </div>
        </div>

        {/* Emergency Section */}
        <div className="p-6 bg-red-50 rounded-2xl border border-red-200 text-center">
          <h3 className="font-semibold text-red-900 mb-3 flex items-center justify-center gap-2">
            🚨 Trường hợp khẩn cấp
          </h3>
          <p className="text-sl text-red-800 mb-4">
            Nếu nghi ngờ ngộ độc hoặc phản ứng nghiêm trọng, gọi ngay:
          </p>
          <div className="space-y-2">
            <div className="text-base font-bold text-red-900">
              📞 115 - Cấp cứu
            </div>
            <div className="text-base font-bold text-red-900">
              📞 114 - Trung tâm chống độc
            </div>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-6">
        {currentItems.map(category => (
          <button
            key={category.id}
            onClick={() => handleCategorySelect(category)}
            className="min-h-[200px] bg-cyan-50 p-4 flex flex-col items-start hover:bg-cyan-100 hover:shadow-lg transition-all duration-200 group border border-cyan-100 hover:border-cyan-300"
            style={{borderRadius: '20px'}}
          >
            <div className="flex items-center gap-3 mb-3 w-full">
              <span className="text-3xl flex-shrink-0">{category.icon}</span>
              <h3 className="font-bold text-slate-900 group-hover:text-teal-700 text-left line-clamp-2">
                {category.name}
              </h3>
            </div>

            <p className="text-sl mb-3 text-left flex-1 text-gray-700">
              {category.description}
            </p>

            <p className="text-sl text-teal-600 font-medium self-end">
              {category.drugCount} loại →
            </p>
          </button>
        ))}
      </div>

      {/* Auto scroll to top khi chuyển trang */}
      <ScrollToTop currentPage={currentPage} />
      
      {/* Scroll to top button */}
      <ScrollToTopButton />

      {/* Pagination */}
      {categories.length > 0 && (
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

      {/* Selected Category Modal */}
      {selectedCategory && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedCategory(null)}
        >
          <div 
            className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{selectedCategory.icon}</span>
                <h2 className="text-2xl font-bold text-slate-900">
                  {selectedCategory.name}
                </h2>
              </div>
              <button 
                onClick={() => setSelectedCategory(null)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sl text-gray-600 mb-2">
                  <span className="font-semibold">Mô tả:</span> {selectedCategory.description}
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sl font-semibold text-blue-900 mb-2">
                  💊 Số loại thuốc: <span className="text-lg">{selectedCategory.drugCount}</span>
                </p>
              </div>

              <div className="text-center pt-4 border-t">
                <p className="text-gray-600 text-sl">
                  Danh sách chi tiết các loại thuốc sẽ hiển thị ở đây...
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}