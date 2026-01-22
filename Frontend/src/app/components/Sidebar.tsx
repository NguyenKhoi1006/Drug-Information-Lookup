import { NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '../router/routes';
import { LayoutDashboard, Pill, BriefcaseMedical, ShieldAlert, Tablets, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
}

const navItems: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard, path: ROUTES.OVERVIEW },
  { id: 'search', label: 'Tra cứu thuốc', icon: Search, path: ROUTES.SEARCH },
  { id: 'catalog', label: 'Danh mục thuốc', icon: Pill, path: ROUTES.CATALOG },
  { id: 'medicine-effects', label: 'Tác dụng thuốc', icon: BriefcaseMedical, path: ROUTES.EFFECTS },
  { id: 'interact', label: 'Tương tác thuốc', icon: Tablets, path: ROUTES.INTERACT },
  { id: 'warnings', label: 'Lưu ý an toàn', icon: ShieldAlert, path: ROUTES.WARNING },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-screen w-65 bg-white border-r flex flex-col">
      {/* Logo */}
      <div className="px-8 py-6 border-gray-200 mt-12">
        <h2 className="font-bold pl-4" style={{ color: '#04ac0cff', scale: '1.25' }}>
          PK MedLab
        </h2>
      </div>

      {/* Navigation */}
      <nav className="p-2">
        <ul className="space-y-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.id}
                to={item.path}
                style={{ textDecoration: 'none' }}
              >
                <button
                  style={{ borderRadius: '20px', height: '48px', marginLeft: '-10px' }}
                  className={`
                    flex items-center gap-10 py-4 transition-all duration-200 w-55 my-4
                    ${isActive
                      ? 'bg-[#E0FDFA] text-[#0F766E] font-normal'
                      : 'hover:bg-gray-50 text-gray-600 font-normal'
                    }
                  `}
                >
                  <span className="text-2xl px-4"><Icon /></span>
                  <span
                    style={{ marginLeft: '-50px' }}
                    className={`text-base font-medium whitespace-pre-line ${
                      isActive ? 'text-teal-700' : 'text-gray-600'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              </NavLink>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
