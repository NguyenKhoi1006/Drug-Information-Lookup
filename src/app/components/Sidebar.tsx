interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', icon: '📘' },
  { id: 'drugs', label: 'Danh mục thuốc', icon: '💊' },
  { id: 'learning', label: 'Học tập', icon: '📚' },
  { id: 'warnings', label: 'Lưu ý an toàn', icon: '⚠️' },
];

export function Sidebar({ activeSection, onSectionChange }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-70 bg-white border-r  flex flex-col">
      {/* Logo */}
      <div className="px-8 py-6 border-b border-gray-200">
        <h2 className="font-bold" style={{ color: '#04ac0cff' }}>
          PK MedLab
        </h2>
      </div>

      {/* Navigation */}
      <nav className=" p-2">
        <ul className="space-y-4">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => onSectionChange(item.id)}
                style={{ borderRadius: '20px', height: '48px', marginLeft: '-10px', }}
                className={`
                   flex items-center gap-10 py-3 transition-all duration-200 w-60 
                  ${
                    activeSection === item.id
                      ? 'bg-[#E0FDFA] text-[#0F766E]  text-teal-700 font-normal'
                      : 'hover:bg-gray-50 text-gray-600 font-normal'
                  }
                `}
              >
                <span className="text-2xl px-4">{item.icon}</span>
                <span style={{ marginLeft: '-45px' }} className={`text-base font-medium whitespace-pre-line ${
                  activeSection === item.id
                    ? 'text-teal-700'
                    : 'text-gray-600'
                }`}>
                  {item.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}