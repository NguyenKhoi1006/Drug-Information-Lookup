import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    
      <div className="relative">
      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-base"><Search/></span>
      
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nhập tên thuốc hoặc triệu chứng"
        className="w-[520px] h-[52px] px-5 rounded-[18px] bg-white border-2 border-teal-500 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 transition-colors"
      />
      </div>
    
    
  );
}
