import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { AgeFilter } from './components/AgeFilter';
import { DrugCard } from './components/DrugCard';
import { DrugDetailModal } from './components/DrugDetailModal';

import { Drug, mockDrugs } from './data/drugs';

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
