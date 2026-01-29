import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface AgeFilterProps {
  selected: 'children' | 'adults' | 'elderly' | 'all';
  onChange: (age: 'children' | 'adults' | 'elderly' | 'all') => void;
}

export function AgeFilter({ selected, onChange }: AgeFilterProps) {
  const [isOpen, setIsOpen] = useState(false);

  const filters = [
    { id: 'all' as const, label: 'Tất cả độ tuổi' },
    { id: 'children' as const, label: 'Trẻ em' },
    { id: 'adults' as const, label: 'Người lớn' },
    { id: 'elderly' as const, label: 'Người cao tuổi' },
  ];

  const selectedLabel = filters.find(f => f.id === selected)?.label || 'Tất cả độ tuổi';

  return (
    <>
      {/* Mobile: Horizontal scrollable buttons */}
      <div className="flex items-center gap-2 md:hidden overflow-x-auto pb-2 -mb-2">
        <span className="text-sm font-semibold text-slate-900 flex-shrink-0 mr-1">
          Độ tuổi:
        </span>
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => onChange(filter.id)}
            className={`px-3 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-all flex-shrink-0 ${
              selected === filter.id
                ? 'bg-teal-500 text-white'
                : 'bg-cyan-50 text-teal-800 border border-teal-200 hover:bg-cyan-100'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Desktop: Original grid layout */}
      <div className="hidden md:flex items-center gap-4">
        <span className="text-sm font-semibold text-slate-900 flex-shrink-0">
          Độ tuổi:
        </span>
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => onChange(filter.id)}
            className={`h-12 px-6 text-sm font-medium transition-all whitespace-nowrap ${
              selected === filter.id
                ? 'bg-teal-500 text-white'
                : 'bg-cyan-50 text-teal-800 border border-teal-200 hover:bg-cyan-100'
            }`}
            style={{borderRadius: '20px'}}
          >
            {filter.label}
          </button>
        ))}
      </div>
    </>
  );
}