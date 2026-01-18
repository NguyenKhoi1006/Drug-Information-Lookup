import { useMemo, useState } from 'react';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { Pagination } from '../components/Pagination';
import { ScrollToTop, ScrollToTopButton } from '../components/ScrollToTop';
import { List } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';

// ✅ Import hook để fetch data
interface Drug {
  id: string;
  name: string;
  classification: string;
  safetyLevel: 'safe' | 'caution' | 'warning';
  suitableFor: string;
  instructions: string;
  manufacturer: string;
  contraindications: string;
  warning: string;
  ageGroups: ('children' | 'adults' | 'elderly')[];
}

// Mapping icons
const CLASSIFICATION_ICONS: Record<string, string> = {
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

function getIconForClassification(classification: string): string {
  if (!classification) return CLASSIFICATION_ICONS.default;
  
  const normalized = classification.toLowerCase().trim();
  
  if (CLASSIFICATION_ICONS[normalized]) {
    return CLASSIFICATION_ICONS[normalized];
  }

  for (const [key, icon] of Object.entries(CLASSIFICATION_ICONS)) {
    if (key === 'default') continue;
    if (normalized.includes(key) || key.includes(normalized)) {
      return icon;
    }
  }
  
  return CLASSIFICATION_ICONS.default;
}

function getDescription(classification: string): string {
  const descriptions: Record<string, string> = {
    'giảm đau': 'Thuốc giảm đau, hạ sốt',
    'kháng sinh': 'Điều trị nhiễm khuẩn',
    'kháng nấm': 'Điều trị nhiễm nấm',
    'azole': 'Thuốc kháng nấm nhóm Azole',
    'tim mạch': 'Điều trị bệnh tim mạch',
    'tiêu hóa': 'Điều trị tiêu hóa, dạ dày',
    'dị ứng': 'Thuốc chống dị ứng',
    'kháng histamin': 'Thuốc chống dị ứng',
    'nội tiết': 'Điều trị bệnh nội tiết',
    'tiểu đường': 'Điều trị tiểu đường',
    'vitamin': 'Bổ sung vitamin, khoáng chất',
    'chống viêm': 'Thuốc chống viêm',
    'nsaid': 'Thuốc chống viêm không steroid',
  };

  // const normalized = classification.toLowerCase().trim();
  
  // for (const [key, desc] of Object.entries(descriptions)) {
  //   if (normalized.includes(key)) return desc;
  // }

  return `Thuốc ${classification.toLowerCase()}`;
}

export function DrugCatalog() {
  // ✅ Gọi hook để fetch data ngay trong component
  const { drugs, loading, error, connected } = useRealtimeDrugs();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    if (!Array.isArray(drugs) || drugs.length === 0) {
      return [];
    }

    const classificationMap = new Map<string, Drug[]>();

    drugs.forEach(drug => {
      const classification = drug?.classification?.trim();
      
      if (!classification) return;

      if (!classificationMap.has(classification)) {
        classificationMap.set(classification, []);
      }
      
      classificationMap.get(classification)!.push(drug);
    });

    return Array.from(classificationMap.entries())
      .map(([classification, categoryDrugs]) => ({
        id: classification.toLowerCase().replace(/\s+/g, '-'),
        name: classification,
        icon: getIconForClassification(classification),
        description: getDescription(classification),
        drugCount: categoryDrugs.length,
      }))
      .sort((a, b) => b.drugCount - a.drugCount);
  }, [drugs]);

  // ✅ Loading state
  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-500 text-lg">Đang tải dữ liệu...</p>
        <p className="text-gray-400 text-sm mt-2">
          {connected ? 'Đã kết nối Socket.IO' : 'Đang kết nối...'}
        </p>
      </div>
    );
  }

  // ✅ Error state
  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">❌</div>
        <p className="text-red-500 text-lg">Lỗi tải dữ liệu</p>
        <p className="text-gray-400 text-sm mt-2">{error}</p>
      </div>
    );
  }

  // ✅ Empty state
  if (categories.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📦</div>
        <p className="text-gray-500 text-lg">Chưa có dữ liệu phân loại thuốc</p>
        <p className="text-gray-400 text-sm mt-2">
          {drugs.length === 0 
            ? 'Chưa có thuốc nào trong database' 
            : 'Các thuốc chưa có thông tin phân loại'}
        </p>
        <p className="text-teal-600 text-sm mt-4">
          Socket: {connected ? '✅ Đã kết nối' : '❌ Chưa kết nối'}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div></div>
      <SearchBar
            value={''}
            onChange={() => {}}
          />

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 sm:gap-6 mt-5">
        {categories.map(category => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.name)}
            className="h-[250px] w-[500px] bg-cyan-50 p-4  flex flex-col items-start hover:bg-cyan-100 hover:shadow-md transition-all group"
            style={{borderRadius: "20px"}}
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[32px]">{category.icon}</span>
              <h3 className="font-bold text-slate-900 group-hover:text-teal-700 text-left">
                {category.name}
              </h3>
            </div>

            <p className="text-[15px] mb-2 text-left flex-1">
              • {category.description}
            </p>

            <p className="text-[15px] text-teal-600 font-medium">
              {category.drugCount} loại thuốc →
            </p>
          </button>
        ))}
      </div>

                  {/* Info Section */}
          <div className=" p-6 bg-white rounded-2xl border border-gray-200 w-full h-[350px] text-left mt-5">
            <h1 className=" font-bold text-slate-900 mb-2 ">
              <span><List className="font-bold inline-flex items-center mr-5 w-10 h-10" /></span><span className='text-[30px]'>Danh mục thuốc</span>
            </h1>
            <br></br>
            <div className="space-y-2 text-[17px] leading-relaxed">
              <p>• Khám phá các loại thuốc được phân loại theo nhóm tác dụng</p>
              <p>• Danh mục thuốc được phân loại theo nhóm tác dụng dược lý.</p>
              <p>
                • Nhấp vào từng danh mục để xem danh sách chi tiết các loại thuốc <br></br>
                và thông tin cụ thể về từng sản phẩm.
              </p>
              <p className="text-teal-600 font-medium mt-4">
                Tổng số: {categories.length} danh mục • {drugs.length} loại thuốc
              </p>
            </div>
            <div className="p-6 bg-red-50 rounded-2xl border border-red-200 w-50 ml-150 text-left mt-[-250px] text-center">
            <h3 className="font-semibold text-red-900 mb-3">
              🚨 Trường hợp khẩn cấp
            </h3>
            <p className="text-[15px] text-red-800 mb-3">
              Nếu nghi ngờ ngộ độc hoặc phản ứng nghiêm trọng, gọi ngay:
            </p>
            <div className="space-y-2">
              <p className="text-[16px] font-bold text-red-900">
                📞 115 - Cấp cứu
              </p>
              <p className="text-[16px] font-bold text-red-900">
                📞 114 - Trung tâm chống độc
              </p>
            </div>
          </div>
        </div>

      

      {/* Selected Category Modal (optional) */}
      {selectedCategory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
        onClick={() => setSelectedCategory(null)}>
          <div className="bg-white rounded-2xl p-6 w-[600px] h-[500px]">
            <h2 className="text-2xl font-bold mb-4">{selectedCategory}
                          <button onClick={() => setSelectedCategory(null)} className="float-right">
                <span className="text-[24px] text-gray-500">❌</span>
              </button>
            </h2>

            <p className="text-gray-600 mb-4">Chi tiết danh mục sẽ hiển thị ở đây...</p>
          </div>
        </div>
      )}
    </div>
  );
}