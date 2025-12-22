import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { AgeFilter } from './components/AgeFilter';
import { DrugCard, Drug } from './components/DrugCard';
import { DrugDetailModal } from './components/DrugDetailModal';

const mockDrugs: Drug[] = [
  {
    id: '1',
    name: 'Paracetamol',
    safetyLevel: 'safe',
    classification: 'Giảm đau – Hạ sốt',
    suitableFor: 'Trẻ ≥ 6 tuổi, Người lớn, Người cao tuổi',
    instructions: 'Uống sau ăn, cách 6–8 giờ',
    manufacturer: 'DHG Pharma',
    contraindications: 'Bệnh gan nặng',
    warning: 'Không vượt quá 4g/ngày',
    ageGroups: ['children', 'adults', 'elderly'],
  },
  {
    id: '2',
    name: 'Ibuprofen',
    safetyLevel: 'caution',
    classification: 'NSAID',
    suitableFor: 'Người lớn',
    instructions: 'Uống sau ăn, không quá 3 lần/ngày',
    manufacturer: 'Abbott',
    contraindications: 'Loét dạ dày, suy thận',
    warning: 'Nguy cơ xuất huyết tiêu hóa',
    ageGroups: ['adults'],
  },
  {
    id: '3',
    name: 'Amoxicillin',
    safetyLevel: 'safe',
    classification: 'Kháng sinh Penicillin',
    suitableFor: 'Trẻ em, Người lớn, Người cao tuổi',
    instructions: 'Uống trước hoặc sau ăn, 3 lần/ngày',
    manufacturer: 'Teva Pharmaceutical',
    contraindications: 'Dị ứng với Penicillin',
    warning: 'Cần hoàn thành liệu trình điều trị',
    ageGroups: ['children', 'adults', 'elderly'],
  },
  {
    id: '4',
    name: 'Cetirizine',
    safetyLevel: 'safe',
    classification: 'Kháng histamin',
    suitableFor: 'Trẻ ≥ 2 tuổi, Người lớn',
    instructions: 'Uống 1 lần/ngày, tối trước khi ngủ',
    manufacturer: 'UCB Pharma',
    contraindications: 'Suy thận nặng',
    warning: 'Có thể gây buồn ngủ, tránh lái xe',
    ageGroups: ['children', 'adults'],
  },
  {
    id: '5',
    name: 'Metformin',
    safetyLevel: 'caution',
    classification: 'Thuốc điều trị tiểu đường',
    suitableFor: 'Người lớn, Người cao tuổi',
    instructions: 'Uống cùng hoặc sau bữa ăn',
    manufacturer: 'Merck',
    contraindications: 'Suy thận, suy gan, suy tim',
    warning: 'Theo dõi chức năng thận định kỳ',
    ageGroups: ['adults', 'elderly'],
  },
  {
    id: '6',
    name: 'Omeprazole',
    safetyLevel: 'safe',
    classification: 'Ức chế bơm proton',
    suitableFor: 'Người lớn, Người cao tuổi',
    instructions: 'Uống trước bữa ăn sáng 30 phút',
    manufacturer: 'AstraZeneca',
    contraindications: 'Dị ứng với thành phần thuốc',
    warning: 'Không dùng quá 8 tuần liên tục',
    ageGroups: ['adults', 'elderly'],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'children' | 'adults' | 'elderly'>('adults');
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);

  // Filter drugs based on search query and age filter
  const filteredDrugs = mockDrugs.filter((drug) => {
    const matchesSearch = 
      searchQuery === '' || 
      drug.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      drug.classification.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAge = drug.ageGroups.includes(ageFilter);
    
    return matchesSearch && matchesAge;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar activeSection={activeTab} onSectionChange={setActiveTab} />
      <Header userName="Phương Khôi" userRole="Người dùng học thuật" />

      {/* Main Content */}
      <main className="ml-[260px] pt-[72px]">
        <div className="p-10">
          {/* Search and Filter Section */}
          <div className="flex items-center justify-between mb-12">
            <SearchBar value={searchQuery} onChange={setSearchQuery} />
            <AgeFilter selected={ageFilter} onChange={setAgeFilter} />
          </div>

          {/* Drug Cards Grid */}
          <div className="flex flex-wrap gap-5">
            {filteredDrugs.map((drug) => (
              <DrugCard 
                key={drug.id} 
                drug={drug} 
                onClick={() => setSelectedDrug(drug)}
              />
            ))}
            {filteredDrugs.length === 0 && (
              <div className="w-full text-center py-20">
                <p className="text-slate-500">
                  Không tìm thấy thuốc phù hợp với bộ lọc hiện tại.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Drug Detail Modal */}
      <DrugDetailModal 
        drug={selectedDrug} 
        onClose={() => setSelectedDrug(null)} 
      />
    </div>
  );
}
