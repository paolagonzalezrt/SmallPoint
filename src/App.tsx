import React, { useState } from 'react';
import { PosProvider, usePos } from './context/PosContext';
import { LoginView } from './components/LoginView';
import { LockScreen } from './components/LockScreen';
import { Navigation } from './components/Navigation';
import { POSView } from './components/POSView';
import { ShiftView } from './components/ShiftView';
import { ProductsView } from './components/ProductsView';
import { CustomersView } from './components/CustomersView';
import { CouponsView } from './components/CouponsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { translations } from './translations';
import { ShieldAlert } from 'lucide-react';

function DashboardLayout() {
  const { currentUser, isLocked, activeLanguage, currentShift } = usePos();
  const [activeTab, setActiveTab] = useState(() => (currentShift ? 'sales' : 'shift'));

  React.useEffect(() => {
    setActiveTab(currentShift ? 'sales' : 'shift');
  }, [currentUser?.id, currentShift?.id]);

  const t = translations[activeLanguage];
  const isAdmin = currentUser?.role === 'admin';

  // Render main content area based on selected navigation tab
  const renderContent = () => {
    switch (activeTab) {
      case 'sales':
        return currentShift ? <POSView setActiveTab={setActiveTab} /> : <ShiftView setActiveTab={setActiveTab} />;
      case 'shift':
        return <ShiftView setActiveTab={setActiveTab} />;
      case 'products':
        return isAdmin ? (
          <ProductsView />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-neutral-50/50">
            <div className="bg-white p-8 rounded-none border border-neutral-100 shadow-sm max-w-sm flex flex-col items-center">
              <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
              <h3 className="text-base font-bold text-neutral-800">{t.accessDenied}</h3>
              <p className="text-xs text-neutral-400 mt-1">{t.accessDeniedSub}</p>
            </div>
          </div>
        );
      case 'customers':
        return <CustomersView />;
      case 'coupons':
        return isAdmin ? (
          <CouponsView />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-neutral-50/50">
            <div className="bg-white p-8 rounded-none border border-neutral-100 shadow-sm max-w-sm flex flex-col items-center">
              <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
              <h3 className="text-base font-bold text-neutral-800">{t.accessDenied}</h3>
              <p className="text-xs text-neutral-400 mt-1">{t.accessDeniedSub}</p>
            </div>
          </div>
        );
      case 'reports':
        return isAdmin ? (
          <ReportsView />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-neutral-50/50">
            <div className="bg-white p-8 rounded-none border border-neutral-100 shadow-sm max-w-sm flex flex-col items-center">
              <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
              <h3 className="text-base font-bold text-neutral-800">{t.accessDenied}</h3>
              <p className="text-xs text-neutral-400 mt-1">{t.accessDeniedSub}</p>
            </div>
          </div>
        );
      case 'settings':
        return isAdmin ? (
          <SettingsView />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-neutral-50/50">
            <div className="bg-white p-8 rounded-none border border-neutral-100 shadow-sm max-w-sm flex flex-col items-center">
              <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
              <h3 className="text-base font-bold text-neutral-800">{t.accessDenied}</h3>
              <p className="text-xs text-neutral-400 mt-1">{t.accessDeniedSub}</p>
            </div>
          </div>
        );
      default:
        return <POSView setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col h-screen overflow-hidden">
      {/* Top Tabs Navigation */}
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main operating viewport */}
      <main className="flex-1 min-h-0 overflow-y-auto flex flex-col bg-neutral-50/20">
        {renderContent()}
      </main>
    </div>
  );
}

function MainAppGate() {
  const { isConfigured, currentUser, isLocked } = usePos();

  // 1. Initial configuration wizard
  if (!isConfigured) {
    return <LoginView />;
  }

  // 2. User login auth screen
  if (!currentUser) {
    return <LoginView />;
  }

  // 3. Locked state PIN block screen
  if (isLocked) {
    return <LockScreen />;
  }

  // 4. Fully operational POS desktop
  return <DashboardLayout />;
}

export default function App() {
  return (
    <PosProvider>
      <MainAppGate />
    </PosProvider>
  );
}
