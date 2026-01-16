interface AgeFilterProps {
  selected: 'children' | 'adults' | 'elderly' | 'all';
  onChange: (age: 'children' | 'adults' | 'elderly' | 'all') => void;
}

export function AgeFilter({ selected, onChange }: AgeFilterProps) {
  const filters = [
    { id: 'all' as const, label: 'Tất cả độ tuổi', width: 140 },
    { id: 'children' as const, label: 'Trẻ em', width: 96 },
    { id: 'adults' as const, label: 'Người lớn', width: 112 },
    { id: 'elderly' as const, label: 'Người cao tuổi', width: 156 },
  ];

  return (
    <div className="flex items-center gap-2">
      <span className="text-[15px] font-semibold text-slate-900 mr-2">
        Độ tuổi:
      </span>
      {filters.map((filter) => (
        <button
          key={filter.id}
          onClick={() => onChange(filter.id)}
          style={{ width: filter.width, borderRadius: '20px' }}
          className={`h-[40px] text-[13px] transition-all ${
            selected === filter.id
              ? 'bg-teal-500 text-white'
              : 'bg-cyan-50 text-teal-800 border border-teal-200 hover:bg-cyan-100'
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
