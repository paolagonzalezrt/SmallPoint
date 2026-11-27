import React, { useState, useMemo } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  ArrowDownLeft, ArrowUpRight, Search, ChevronDown, RotateCcw, LogIn, LogOut, Calendar, Clock
} from 'lucide-react';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

interface ShiftViewProps {
  setActiveTab?: (tab: string) => void;
}

export const ShiftView: React.FC<ShiftViewProps> = ({ setActiveTab }) => {
  const { 
    currentShift, 
    sales, 
    openRegisterShift, 
    closeRegisterShift, 
    addCashTransaction,
    cashTransactions,
    businessConfig, 
    activeLanguage,
    currentUser
  } = usePos();

  const t = translations[activeLanguage];

  // Forms state
  const [initialCashInput, setInitialCashInput] = useState('');
  const [physicalCashInput, setPhysicalCashInput] = useState('');
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isOpenShiftModalOpen, setIsOpenShiftModalOpen] = useState(false);

  // Live clock state for open shift screen
  const [currentTime, setCurrentTime] = useState(() => new Date());

  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Cash Flow states
  const [isCashFlowModalOpen, setIsCashFlowModalOpen] = useState(false);
  const [cashFlowType, setCashFlowType] = useState<'in' | 'out'>('in');
  const [cashFlowAmount, setCashFlowAmount] = useState('');
  const [cashFlowReason, setCashFlowReason] = useState('');
  const [cashFlowError, setCashFlowError] = useState('');
  const [activeShiftTab, setActiveShiftTab] = useState<'sales' | 'transactions'>('sales');
  const [salesSearchQuery, setSalesSearchQuery] = useState('');
  const [salesPaymentMethodFilter, setSalesPaymentMethodFilter] = useState('all');

  const [txSearchQuery, setTxSearchQuery] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('all');

  // Filter sales belonging exclusively to the active shift
  const activeShiftSales = useMemo(() => {
    if (!currentShift) return [];
    return sales.filter(s => s.shiftId === currentShift.id);
  }, [sales, currentShift]);

  // Filter cash transactions belonging to active shift
  const activeShiftTransactions = useMemo(() => {
    if (!currentShift) return [];
    return (cashTransactions || []).filter(tx => tx.shiftId === currentShift.id);
  }, [cashTransactions, currentShift]);

  // Filtered sales based on search query and payment method filter
  const filteredShiftSales = useMemo(() => {
    return activeShiftSales.filter(s => {
      const q = salesSearchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        s.ticketNumber.toLowerCase().includes(q) || 
        s.paymentMethod.toLowerCase().includes(q) ||
        (s.customerName && s.customerName.toLowerCase().includes(q));
      const matchesMethod = salesPaymentMethodFilter === 'all' || s.paymentMethod.toLowerCase() === salesPaymentMethodFilter.toLowerCase();
      return matchesSearch && matchesMethod;
    });
  }, [activeShiftSales, salesSearchQuery, salesPaymentMethodFilter]);

  // Filtered transactions based on search query and type filter
  const filteredShiftTransactions = useMemo(() => {
    return activeShiftTransactions.filter(tx => {
      const q = txSearchQuery.toLowerCase().trim();
      const matchesSearch = !q || tx.reason.toLowerCase().includes(q) ||
        (tx.type === 'in' ? (activeLanguage === 'es' ? 'entrada de dinero' : 'cash in') : (activeLanguage === 'es' ? 'salida de dinero' : 'cash out')).toLowerCase().includes(q);
      const matchesType = txTypeFilter === 'all' || tx.type === txTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [activeShiftTransactions, txSearchQuery, txTypeFilter, activeLanguage]);

  const handleClearSalesFilters = () => {
    setSalesSearchQuery('');
    setSalesPaymentMethodFilter('all');
  };

  const handleClearTxFilters = () => {
    setTxSearchQuery('');
    setTxTypeFilter('all');
  };

  // Handle open cash flow modal
  const handleOpenCashFlowModal = (type: 'in' | 'out') => {
    setCashFlowType(type);
    setCashFlowAmount('');
    setCashFlowReason('');
    setCashFlowError('');
    setIsCashFlowModalOpen(true);
  };

  // Handle cash flow submission
  const handleCashFlowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCashFlowError('');

    const amt = parseFloat(cashFlowAmount);
    if (isNaN(amt) || amt <= 0) {
      setCashFlowError(activeLanguage === 'es' ? 'Ingrese un monto válido mayor a 0.' : 'Please enter a valid amount greater than 0.');
      return;
    }

    if (!cashFlowReason.trim()) {
      setCashFlowError(activeLanguage === 'es' ? 'Ingrese un concepto o motivo.' : 'Please enter a reason.');
      return;
    }

    addCashTransaction(cashFlowType, amt, cashFlowReason.trim());
    setIsCashFlowModalOpen(false);
  };

  // Handle open
  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(initialCashInput);
    if (isNaN(val) || val < 0) return;
    openRegisterShift(val);
    setInitialCashInput('');
    if (setActiveTab) {
      setActiveTab('sales');
    }
  };

  // Handle close preview
  const expectedCash = useMemo(() => {
    if (!currentShift) return 0;
    const cashIn = currentShift.cashInTotal || 0;
    const cashOut = currentShift.cashOutTotal || 0;
    return currentShift.initialCash + currentShift.totalSalesEfectivo + cashIn - cashOut;
  }, [currentShift]);

  const totalSalesAmount = useMemo(() => {
    if (!currentShift) return 0;
    return (currentShift.totalSalesEfectivo || 0) + (currentShift.totalSalesTarjeta || 0) + (currentShift.totalSalesTransferencia || 0);
  }, [currentShift]);

  const liveDiscrepancy = useMemo(() => {
    const val = parseFloat(physicalCashInput) || 0;
    return val - expectedCash;
  }, [physicalCashInput, expectedCash]);

  // Handle close action
  const handleCloseShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(physicalCashInput);
    if (isNaN(val)) return;
    
    closeRegisterShift(val);
    setPhysicalCashInput('');
    setIsCloseModalOpen(false);
  };

  return (
    <div className="p-6 space-y-6 flex flex-col">
      {currentShift ? (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                {t.shiftStatus.charAt(0).toUpperCase() + t.shiftStatus.slice(1).toLowerCase()}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCashFlowModal('in')}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs flex items-center space-x-1.5 active:scale-98 border border-slate-100"
              >
                <ArrowDownLeft className="h-4 w-4 text-indigo-600" />
                <span>{formatBtnText(t.cashIn)}</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenCashFlowModal('out')}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs flex items-center space-x-1.5 active:scale-98 border border-slate-100"
              >
                <ArrowUpRight className="h-4 w-4 text-indigo-600" />
                <span>{formatBtnText(t.cashOut)}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhysicalCashInput(expectedCash.toString());
                  setIsCloseModalOpen(true);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none shadow-xs transition-all cursor-pointer active:scale-98 flex items-center space-x-1.5 justify-center"
              >
                <LogOut className="h-4 w-4 text-white" />
                <span>{formatBtnText(t.closeShiftButton)}</span>
              </button>
            </div>
          </div>

          {/* ARQUEO DE CAJA EN TIEMPO REAL */}
          <div className="space-y-6 w-full">
            
            {/* 4 Columnas de Saldo en una sola fila */}
            <div className="w-full">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                
                {/* 1. Datos del Turno */}
                <div className="space-y-3">
                  {/* Fecha de apertura */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Fecha de apertura' : 'Opening date'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {new Date(currentShift.openedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Hora de apertura */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Hora de apertura' : 'Opening time'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {new Date(currentShift.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* 2. Ventas del turno */}
                <div className="space-y-3">
                  {/* Ventas en efectivo */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Ventas en efectivo' : 'Cash sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {businessConfig.currency}{currentShift.totalSalesEfectivo.toFixed(2)}
                    </span>
                  </div>

                  {/* Ventas con tarjeta */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Ventas con tarjeta' : 'Card sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {businessConfig.currency}{currentShift.totalSalesTarjeta.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* 3. Movimientos de dinero */}
                <div className="space-y-3">
                  {/* Entrada de dinero */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Entrada de dinero' : 'Cash in'}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 shrink-0">
                      +{businessConfig.currency}{(currentShift.cashInTotal || 0).toFixed(2)}
                    </span>
                  </div>

                  {/* Salida de dinero */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Salida de dinero' : 'Cash out'}
                    </span>
                    <span className="text-xs font-bold text-rose-600 shrink-0">
                      -{businessConfig.currency}{(currentShift.cashOutTotal || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* 4. Resumen de efectivo */}
                <div className="space-y-3">
                  {/* Total de ventas del turno */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Total de ventas del turno' : 'Shift total sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {businessConfig.currency}{totalSalesAmount.toFixed(2)}
                    </span>
                  </div>

                  {/* Efectivo esperado */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Efectivo esperado' : 'Expected cash'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">
                      {businessConfig.currency}{expectedCash.toFixed(2)}
                    </span>
                  </div>
                </div>

              </div>
            </div>

            {/* Sub Tabs: Ventas / Movimientos */}
            <div className="inline-flex w-fit items-center space-x-4">
              <button
                onClick={() => setActiveShiftTab('sales')}
                className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                  activeShiftTab === 'sales' 
                    ? 'text-indigo-600 border-b-2 border-indigo-600' 
                    : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
                }`}
              >
                <span>{activeLanguage === 'es' ? 'Ventas' : 'Sales'}</span>
              </button>
              <button
                onClick={() => setActiveShiftTab('transactions')}
                className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                  activeShiftTab === 'transactions' 
                    ? 'text-indigo-600 border-b-2 border-indigo-600' 
                    : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
                }`}
              >
                <span>{activeLanguage === 'es' ? 'Movimientos' : 'Cash flow'}</span>
              </button>
            </div>

            {/* TAB 1: VENTAS (TABLA) */}
            {activeShiftTab === 'sales' && (
              <div className="space-y-4 w-full">
                {/* Control row with quick search and filters */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between w-full">
                  <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
                    </div>
                    <input
                      type="text"
                      value={salesSearchQuery}
                      onChange={(e) => setSalesSearchQuery(e.target.value)}
                      placeholder={activeLanguage === 'es' ? 'Buscar por ticket o cliente...' : 'Search by ticket or customer...'}
                      className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
                    />
                    {salesSearchQuery && (
                      <button
                        onClick={() => setSalesSearchQuery('')}
                        className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
                        title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
                      {filteredShiftSales.length} {activeLanguage === 'es' ? (filteredShiftSales.length === 1 ? 'resultado' : 'resultados') : (filteredShiftSales.length === 1 ? 'result' : 'results')}
                    </span>
                    <div className="relative inline-block">
                      <select
                        value={salesPaymentMethodFilter}
                        onChange={(e) => setSalesPaymentMethodFilter(e.target.value)}
                        className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
                      >
                        <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los métodos de pago' : 'All payment methods'}</option>
                        <option value="efectivo" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Efectivo' : 'Cash'}</option>
                        <option value="tarjeta" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Tarjeta' : 'Card'}</option>
                      </select>
                      <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                    </div>

                    <button
                      onClick={handleClearSalesFilters}
                      className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
                      title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-none shadow-xs overflow-hidden w-full">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Ticket' : 'Ticket'}</th>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Cliente' : 'Customer'}</th>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Método de pago' : 'Payment method'}</th>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Hora' : 'Time'}</th>
                          <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Total' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 bg-white">
                        {filteredShiftSales.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center text-slate-500 font-medium">
                              {(salesSearchQuery || salesPaymentMethodFilter !== 'all') ? (activeLanguage === 'es' ? 'No se encontraron ventas que coincidan con la búsqueda.' : 'No sales found matching your search.') : t.noSalesInShift}
                            </td>
                          </tr>
                        ) : (
                          filteredShiftSales.map(sale => (
                            <tr key={sale.id} className="hover:bg-[#f8f8f8] transition-colors">
                              <td className="px-4 py-3 font-bold text-slate-800">
                                {sale.ticketNumber}
                              </td>
                              <td className="px-4 py-3 text-slate-800 font-medium">
                                {sale.customerName || (activeLanguage === 'es' ? 'Público general' : 'General public')}
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                                  {sale.paymentMethod}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-500 font-medium">
                                {new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-800">
                                {businessConfig.currency}{sale.total.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MOVIMIENTOS (TABLA) */}
            {activeShiftTab === 'transactions' && (
              <div className="space-y-4 w-full">
                {/* Control row with quick search and filters */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between w-full">
                  <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
                    </div>
                    <input
                      type="text"
                      value={txSearchQuery}
                      onChange={(e) => setTxSearchQuery(e.target.value)}
                      placeholder={activeLanguage === 'es' ? 'Buscar movimientos por concepto...' : 'Search cash flow...'}
                      className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
                    />
                    {txSearchQuery && (
                      <button
                        onClick={() => setTxSearchQuery('')}
                        className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
                        title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
                      {filteredShiftTransactions.length} {activeLanguage === 'es' ? (filteredShiftTransactions.length === 1 ? 'resultado' : 'resultados') : (filteredShiftTransactions.length === 1 ? 'result' : 'results')}
                    </span>
                    <div className="relative inline-block">
                      <select
                        value={txTypeFilter}
                        onChange={(e) => setTxTypeFilter(e.target.value)}
                        className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
                      >
                        <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los movimientos' : 'All transactions'}</option>
                        <option value="in" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Entradas (+)' : 'Cash in (+)'}</option>
                        <option value="out" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Salidas (-)' : 'Cash out (-)'}</option>
                      </select>
                      <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                    </div>

                    <button
                      onClick={handleClearTxFilters}
                      className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
                      title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-none shadow-xs overflow-hidden w-full">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Concepto / motivo' : 'Concept / Reason'}</th>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Tipo' : 'Type'}</th>
                          <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Hora' : 'Time'}</th>
                          <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Monto' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 bg-white">
                        {filteredShiftTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-slate-500 font-medium">
                              {(txSearchQuery || txTypeFilter !== 'all') ? (activeLanguage === 'es' ? 'No se encontraron movimientos que coincidan con la búsqueda.' : 'No transactions found matching your search.') : (activeLanguage === 'es' ? 'Sin movimientos de caja.' : 'No cash adjustments.')}
                            </td>
                          </tr>
                        ) : (
                          filteredShiftTransactions.map(tx => (
                            <tr key={tx.id} className="hover:bg-[#f8f8f8] transition-colors">
                              <td className="px-4 py-3 font-bold text-slate-800">
                                {tx.reason}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-block px-2 py-0.5 text-[8px] font-bold uppercase ${
                                  tx.type === 'in' ? 'bg-green-50 text-green-700' : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {tx.type === 'in' ? (activeLanguage === 'es' ? 'ENTRADA' : 'CASH IN') : (activeLanguage === 'es' ? 'SALIDA' : 'CASH OUT')}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-500 font-medium">
                                {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </td>
                              <td className={`px-4 py-3 text-right font-bold ${
                                tx.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                              }`}>
                                {tx.type === 'in' ? '+' : '-'}{businessConfig.currency}{tx.amount.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

          </div>
        </>
      ) : (
        /* CAJA CERRADA — Vista de estado de turno */
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                {t.shiftStatus.charAt(0).toUpperCase() + t.shiftStatus.slice(1).toLowerCase()}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOpenShiftModalOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none shadow-xs transition-all cursor-pointer active:scale-98 flex items-center space-x-1.5 justify-center"
              >
                <LogIn className="h-4 w-4 text-white" />
                <span>{formatBtnText(t.openShiftButton)}</span>
              </button>
            </div>
          </div>

          {/* Tarjetas vacías de estado */}
          <div className="space-y-6 w-full">
            <div className="w-full">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">

                {/* 1. Datos del Turno */}
                <div className="space-y-3">
                  {/* Fecha de apertura */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Fecha de apertura' : 'Opening date'}
                    </span>
                    <span className="text-xs font-bold text-slate-300 shrink-0"> </span>
                  </div>

                  {/* Hora de apertura */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Hora de apertura' : 'Opening time'}
                    </span>
                    <span className="text-xs font-bold text-slate-300 shrink-0"> </span>
                  </div>
                </div>

                {/* 2. Ventas del turno */}
                <div className="space-y-3">
                  {/* Ventas en efectivo */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Ventas en efectivo' : 'Cash sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">{businessConfig.currency}0.00</span>
                  </div>

                  {/* Ventas con tarjeta */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Ventas con tarjeta' : 'Card sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">{businessConfig.currency}0.00</span>
                  </div>
                </div>

                {/* 3. Movimientos de dinero */}
                <div className="space-y-3">
                  {/* Entrada de dinero */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Entrada de dinero' : 'Cash in'}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 shrink-0">+{businessConfig.currency}0.00</span>
                  </div>

                  {/* Salida de dinero */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Salida de dinero' : 'Cash out'}
                    </span>
                    <span className="text-xs font-bold text-rose-600 shrink-0">-{businessConfig.currency}0.00</span>
                  </div>
                </div>

                {/* 4. Resumen de efectivo */}
                <div className="space-y-3">
                  {/* Total de ventas del turno */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Total de ventas del turno' : 'Shift total sales'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">{businessConfig.currency}0.00</span>
                  </div>

                  {/* Efectivo esperado */}
                  <div className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {activeLanguage === 'es' ? 'Efectivo esperado' : 'Expected cash'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 shrink-0">{businessConfig.currency}0.00</span>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </>
      )}

      {/* CIERRE DE CAJA MODAL */}
      <Modal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        title={t.closeShiftTitle}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCloseShiftSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.physicalCashCount}
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={physicalCashInput}
              onChange={(e) => setPhysicalCashInput(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          {/* Theoretical live discrepancy notice */}
          <div className="space-y-1.5 text-xs py-2 bg-slate-50 p-3 rounded-none">
            <div className="flex justify-between font-medium text-slate-500">
              <span>{activeLanguage === 'es' ? 'Efectivo esperado:' : 'Expected cash:'}</span>
              <span className="font-bold text-slate-800">{businessConfig.currency}{expectedCash.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-800 pt-2 border-t border-slate-200">
              <span>{t.discrepancy}:</span>
              <span className={
                liveDiscrepancy === 0 ? 'text-green-600' :
                liveDiscrepancy > 0 ? 'text-amber-600' : 'text-red-500'
              }>
                {liveDiscrepancy >= 0 ? '+' : ''}{businessConfig.currency}{liveDiscrepancy.toFixed(2)} 
                {liveDiscrepancy !== 0 && ` (${liveDiscrepancy > 0 ? t.surplus : t.deficit})`}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer mt-2 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.closeShiftButton)}
          </button>
        </form>
      </Modal>

      {/* ENTRADA/SALIDA DE EFECTIVO MODAL */}
      <Modal
        isOpen={isCashFlowModalOpen}
        onClose={() => setIsCashFlowModalOpen(false)}
        title={cashFlowType === 'in' ? t.cashIn : t.cashOut}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCashFlowSubmit} className="space-y-4">
          {cashFlowError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {cashFlowError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.amountLabel} ({businessConfig.currency})
            </label>
            <input
              type="number"
              step="0.01"
              required
              min={0.01}
              value={cashFlowAmount}
              onChange={(e) => setCashFlowAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.reasonLabel}
            </label>
            <input
              type="text"
              required
              value={cashFlowReason}
              onChange={(e) => setCashFlowReason(e.target.value)}
              placeholder={cashFlowType === 'in' ? (activeLanguage === 'es' ? 'Ej. Cambio inicial adicional' : 'e.g. Additional initial change') : (activeLanguage === 'es' ? 'Ej. Pago a proveedor de bebidas' : 'e.g. Supplier payment')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer mt-2 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(activeLanguage === 'es' ? 'Guardar movimiento' : 'Save adjustment')}
          </button>
        </form>
      </Modal>

      {/* APERTURA DE TURNO MODAL */}
      <Modal
        isOpen={isOpenShiftModalOpen}
        onClose={() => {
          setIsOpenShiftModalOpen(false);
          setInitialCashInput('');
        }}
        title={activeLanguage === 'es' ? 'Abrir turno' : 'Open shift'}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={(e) => { handleOpenShift(e); setIsOpenShiftModalOpen(false); }} className="space-y-4">
          {/* Fecha y Hora */}
          <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 pt-1 mb-4">
            <span className="text-xs font-semibold text-slate-600">
              {activeLanguage === 'es' ? 'Fecha' : 'Date'}
            </span>
            <span className="text-xs font-bold text-slate-800">
              {(() => {
                if (activeLanguage === 'es') {
                  const weekday = currentTime.toLocaleDateString('es-ES', { weekday: 'long' });
                  const day = currentTime.getDate();
                  const month = currentTime.toLocaleDateString('es-ES', { month: 'long' });
                  const year = currentTime.getFullYear();
                  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
                  return `${capWeekday}, ${day} de ${month} de ${year}`;
                } else {
                  return currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                }
              })()}
            </span>

            <span className="text-xs font-semibold text-slate-600">
              {activeLanguage === 'es' ? 'Hora' : 'Time'}
            </span>
            <span className="text-xs font-bold text-slate-800 tabular-nums">
              {(() => {
                if (activeLanguage === 'es') {
                  let hours = currentTime.getHours();
                  const minutes = currentTime.getMinutes().toString().padStart(2, '0');
                  const seconds = currentTime.getSeconds().toString().padStart(2, '0');
                  const ampm = hours >= 12 ? 'p.m.' : 'a.m.';
                  hours = hours % 12;
                  hours = hours ? hours : 12;
                  return `${hours}:${minutes}:${seconds} ${ampm}`;
                } else {
                  return currentTime.toLocaleTimeString('en-US');
                }
              })()}
            </span>
          </div>

          {/* Efectivo inicial */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.initialCashLabel}
            </label>
            <input
              type="number"
              step="0.01"
              required
              min={0}
              placeholder="0.00"
              value={initialCashInput}
              onChange={(e) => setInitialCashInput(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-none shadow-xs transition-all cursor-pointer flex items-center justify-center active:scale-98"
          >
            <span>{formatBtnText(t.openShiftButton)}</span>
          </button>
        </form>
      </Modal>

    </div>
  );
};
