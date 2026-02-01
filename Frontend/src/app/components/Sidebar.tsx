import { NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '../router/routes';
import { LayoutDashboard, Pill, BriefcaseMedical, ShieldAlert, Tablets, Search, Menu, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Logo from '../../assets/img/logo.png';
import { useState } from 'react';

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
  const [isOpen, setIsOpen] = useState(false);

  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-40 lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Toggle menu"
      >
        {isOpen ? (
           <X  />
        ) : (
          <Menu className="w-4 h-4 text-gray-600" />
        )}
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 lg:w-65 bg-white border-r flex flex-col transition-transform duration-300 z-40 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="mt-4 px-4 flex items-center justify-between">
           <img src={Logo} alt="PK MedLab Logo" style={{scale: '1.15'}} />
          
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 overflow-y-auto">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  className="block"
                  onClick={closeSidebar}
                  style={{ textDecoration: 'none' }}
                >
                  <button
                    className={`
                      flex items-center gap-3 w-full px-4 py-3  transition-all duration-200
                      ${isActive
                        ? 'bg-cyan-50 text-teal-700 font-medium'
                        : 'hover:bg-gray-50 text-gray-600 font-medium'
                      }
                    `}
                    style={{borderRadius: '20px'}}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm lg:text-base truncate">
                      {item.label}
                    </span>
                  </button>
                </NavLink>           
              );
            })}
            <button
            onClick={closeSidebar}
            className="lg:hidden p-1 hover:bg-gray-100 hover:border-2 hover:border-red-500 transition-colors flex mx-auto"
            style={{borderRadius: '20px'}}
          >
            <X className="w-10 h-10 hover:text-red-500" />
          </button>
          </ul>
        </nav>
      </aside>

      {/* Main Content Spacer - Desktop Only */}
      <div className="hidden lg:block w-64 lg:w-65 flex-shrink-0" />
    </>
  );
}