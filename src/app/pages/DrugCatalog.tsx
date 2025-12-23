interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  drugCount: number;
}

interface DrugCatalogProps {
  onCategorySelect: (categoryId: string) => void;
}

export function DrugCatalog({ onCategorySelect }: DrugCatalogProps) {
  const categories: Category[] = [
    {
      id: 'pain',
      name: 'Giảm đau',
      icon: '💊',
      description: 'Thuốc giảm đau, hạ sốt',
      drugCount: 24,
    },
    {
      id: 'antibiotic',
      name: 'Kháng sinh',
      icon: '🦠',
      description: 'Điều trị nhiễm khuẩn',
      drugCount: 18,
    },
    {
      id: 'cardio',
      name: 'Tim mạch',
      icon: '❤️',
      description: 'Thuốc điều trị tim mạch',
      drugCount: 15,
    },
    {
      id: 'digestive',
      name: 'Tiêu hoá',
      icon: '🍽️',
      description: 'Thuốc điều trị tiêu hóa',
      drugCount: 21,
    },
    {
      id: 'allergy',
      name: 'Dị ứng',
      icon: '🌿',
      description: 'Thuốc kháng histamin',
      drugCount: 12,
    },
    {
      id: 'endocrine',
      name: 'Nội tiết',
      icon: '🩸',
      description: 'Thuốc điều trị nội tiết',
      drugCount: 16,
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-4 gap-6">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onCategorySelect(category.id)}
            style={{borderRadius: '20px',}}
            className="h-[160px] w-90 bg-cyan-50 p-4 flex flex-col items-center hover:bg-cyan-100 hover:shadow-md transition-all text-left group"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[32px]">{category.icon}</span>
              <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                {category.name}
              </h3>
            </div>
            <p className="text-[13px] text-slate-600 mb-2">
              {category.description}
            </p>
            <p className="text-[12px] text-teal-600 font-medium mt-auto">
              {category.drugCount} loại thuốc
            </p>
          </button>
        ))}
      </div>

      {/* Additional Info */}
      <div className="mt-10 p-4 w-50 bg-white rounded-2xl border border-gray-200">
        <h3 className="font-semibold text-slate-900 mb-3">
          📋 Thông tin hữu ích
        </h3>
        <p className="text-[14px] text-slate-600 leading-relaxed">
          Danh mục thuốc được phân loại theo nhóm tác dụng dược lý. <br/>
          Nhấp vào từng danh mục để xem danh sách chi tiết các loại thuốc 
          và thông tin cụ thể về từng sản phẩm.
        </p>
      </div>
    </div>
  );
}
