import { Drug, mockDrugs } from '../data/drugs';
import { SearchBar } from './SearchBar';
import { AgeFilter } from './AgeFilter';
import { DrugCard } from './DrugCard';
import { DrugDetailModal } from './DrugDetailModal';
import { useState } from 'react';

export function Overview() { // Tên component nên viết hoa
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'children' | 'adults' | 'elderly'>('adults');
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);

  const filteredDrugs = mockDrugs.filter((drug) => {
    const matchesSearch = 
      searchQuery === '' || 
      drug.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      drug.classification.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAge = drug.ageGroups.includes(ageFilter);
    
    return matchesSearch && matchesAge;
  });

  return (
    <>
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

      {/* Drug Detail Modal */}
      <DrugDetailModal 
        drug={selectedDrug} 
        onClose={() => setSelectedDrug(null)} 
      />
    </>
  );
}
