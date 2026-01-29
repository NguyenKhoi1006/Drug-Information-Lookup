import { Search, X } from "lucide-react";
import { useCallback } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  const handleClear = useCallback(() => {
    onChange('');
  }, [onChange]);

  return (
    <div className="flex items-center border-2 border-teal-500 rounded-2xl bg-white transition-colors focus-within:border-teal-600 w-full">
      {/* Search Icon */}
      <Search className="w-5 h-5 ml-4 sm:ml-5 text-teal-500 flex-shrink-0" />
      
      {/* Input */}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nhập từ khóa cần tìm kiếm..."
        className="w-full h-12 sm:h-14 px-3 sm:px-4 bg-transparent text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
      />

      {/* Clear Button */}
      {value && (
        <button
          onClick={handleClear}
          className="pr-3 sm:pr-4 flex-shrink-0 hover:opacity-70 transition-opacity"
          aria-label="Clear search"
        >
          <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
        </button>
      )}
    </div>
  );
}