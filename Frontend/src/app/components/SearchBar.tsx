import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    
      <div className="flex border-2 border-teal-500 rounded-[15px] bg-white">
      <Search className="mt-3 ml-5" style={{scale: '1.05'}} />
      
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nhập từ khóa cần tìm kiếm..."
        className="w-[500px] h-[50px] px-4 bg-none  text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 transition-colors"
      />
      </div>
    
    
  );
}
