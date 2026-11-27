import React from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { 
  ShoppingCart, Wallet, Package, Users, Tag, BarChart3, Settings, Lock, LogOut, Store, Languages
} from 'lucide-react';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const { 
    currentUser, 
    businessConfig, 
    lockScreen, 
    logoutUser, 
    activeLanguage, 
    setLanguage,
    currentShift
  } = usePos();

  const t = translations[activeLanguage];

  const menuItems = [
    { id: 'sales', label: t.navSales, icon: ShoppingCart, adminOnly: false, requiresShift: true },
    { id: 'shift', label: t.navShift, icon: Wallet, adminOnly: false },
    { id: 'products', label: t.navProducts, icon: Package, adminOnly: true },
    { id: 'customers', label: t.navCustomers, icon: Users, adminOnly: false },
    { id: 'coupons', label: t.navCoupons, icon: Tag, adminOnly: true },
    { id: 'reports', label: t.navReports, icon: BarChart3, adminOnly: true },
    { id: 'settings', label: t.navSettings, icon: Settings, adminOnly: true },
  ];

  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="bg-transparent px-4 md:px-6 py-2.5 flex items-center justify-between gap-4 shrink-0 z-40 sticky top-0">
      {/* Left: Logo and Brand */}
      <div className="flex items-center space-x-2 shrink-0 h-8">
        <ShoppingCart className="h-5 w-5 text-indigo-600 shrink-0" strokeWidth={2.2} />
        <span className="text-sm font-bold tracking-tight text-indigo-600 select-none">
          Small Point
        </span>
      </div>

      {/* Center/Left: Tabs (Scrollable on small devices, flex-1) */}
      <div className="flex-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pl-3 pr-6 flex items-center justify-start h-8">
        <nav className="flex items-center justify-start space-x-6 min-w-max h-full">
          {menuItems.map((item) => {
            const isAllowed = !item.adminOnly || isAdmin;
            if (!isAllowed) return null;
            if (item.requiresShift && !currentShift) return null;

            const isSelected = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`
                  inline-flex items-center h-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap bg-transparent
                  ${isSelected 
                    ? 'text-indigo-600 font-bold' 
                    : 'text-slate-600 hover:text-slate-900'
                  }
                `}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Session Actions (User, Lock, Logout) */}
      <div className="flex items-center space-x-2.5 shrink-0 h-8">
        {/* User Badge Info */}
        <div className="flex items-center px-1">
          <span className="text-xs font-semibold text-slate-600 hidden sm:block truncate max-w-[140px] select-none">
            {currentUser?.name}
          </span>
        </div>

        {/* Lock Screen */}
        <button
          onClick={lockScreen}
          className="h-8 w-8 inline-flex items-center justify-center rounded-none hover:bg-slate-100/70 text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
          title="Bloquear"
        >
          <Lock className="h-4 w-4" />
        </button>

        {/* Logout */}
        <button
          onClick={logoutUser}
          className="h-8 w-8 inline-flex items-center justify-center rounded-none hover:bg-slate-100/70 text-slate-600 hover:text-rose-600 transition-all cursor-pointer"
          title="Salir"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
