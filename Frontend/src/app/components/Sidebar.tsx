import { NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '../router/routes';
import {
  LayoutDashboard, Pill, ShieldAlert, Tablets, Search,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
// @ts-ignore
import Logo from '../../assets/img/logo.png';

interface NavItem {
  id:    string;
  label: string;
  icon:  LucideIcon;
  path:  string;
  // Item trung tam se duoc nhan manh (pill icon)
  center?: boolean;
}

const navItems: NavItem[] = [
  { id: 'catalog',  label: 'Thuốc',         icon: Pill,            path: ROUTES.CATALOG  },
  { id: 'search',   label: 'Tra cứu',       icon: Search,          path: ROUTES.SEARCH   },
  { id: 'overview', label: 'Tổng quan',     icon: LayoutDashboard, path: ROUTES.OVERVIEW, center: true },
  { id: 'interact', label: 'Tương tác',     icon: Tablets,         path: ROUTES.INTERACT },
  { id: 'warnings', label: 'An toàn',       icon: ShieldAlert,     path: ROUTES.WARNING  },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <>
      {/* ════════════════════════════════════════════════════════════
          DESKTOP — sidebar cố định bên trái (giữ nguyên)
          ════════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-white border-r flex-col z-40">
        {/* Logo */}
        <div className="mt-4 px-4 flex items-center">
          <img src={Logo} alt="PK MedLab Logo" style={{ scale: '1.15' }} />
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 overflow-y-auto mt-2">
          <ul className="space-y-2">
            {navItems.map(item => {
              const Icon     = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  className="block"
                  style={{ textDecoration: 'none' }}
                >
                  <button
                    className={`
                      flex items-center gap-3 w-full px-4 py-3 transition-all duration-200
                      ${isActive
                        ? 'bg-cyan-50 text-teal-700 font-medium'
                        : 'hover:bg-gray-50 text-gray-600 font-medium'}
                    `}
                    style={{ borderRadius: '20px' }}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm lg:text-base truncate">{item.label}</span>
                  </button>
                </NavLink>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Desktop spacer */}
      <div className="hidden lg:block w-64 flex-shrink-0" />

      {/* ════════════════════════════════════════════════════════════
          MOBILE — bottom nav bar (dark pill, giong hinh)
          ════════════════════════════════════════════════════════════ */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-4 pb-5 pt-0"
        style={{ pointerEvents: 'none' }}
      >
        {/* Pill container */}
        <div
          className="flex items-center justify-around px-2 py-2"
          style={{
            background:  'white',
            borderRadius: '28px',
            boxShadow:    '0 8px 32px rgba(0,0,0,0.35)',
            pointerEvents: 'auto',
          }}
        >
          {navItems.map(item => {
            const Icon     = item.icon;
            const isActive = location.pathname === item.path;

            // Item trung tam (Thuoc) - nut noi bat mau tim
            if (item.center) {
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  style={{ textDecoration: 'none' }}
                  className="flex flex-col items-center"
                >
                  <div
                    className="w-14 h-14 flex items-center justify-center transition-all duration-200"
                    style={{
                      background:   isActive
                        ? 'linear-gradient(135deg, #7c3aed, #6d28d9)'
                        : 'linear-gradient(135deg, #6d28d9, #5b21b6)',
                      borderRadius: '50%',
                      boxShadow:    isActive
                        ? '0 0 0 3px rgba(109,40,217,0.35), 0 4px 16px rgba(109,40,217,0.5)'
                        : '0 4px 12px rgba(109,40,217,0.4)',
                    }}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </NavLink>
              );
            }

            return (
              <NavLink
                key={item.id}
                to={item.path}
                style={{ textDecoration: 'none' }}
                className="flex flex-col items-center gap-1 px-2 py-1 min-w-[56px]"
              >
                <div
                  className="w-7 h-7 flex items-center justify-center transition-all duration-200"
                  style={{
                    color: isActive ? '#000000' : '#6b7280',
                  }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span
                  className="text-[10px] font-medium transition-colors duration-200 leading-none"
                  style={{ color: isActive ? '#000000' : '#6b7280' }}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      
    </>
  );
}