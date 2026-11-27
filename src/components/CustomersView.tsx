import React, { useState, useMemo } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  Users, UserPlus, Search, Edit3, Trash2, Mail, Phone, ShieldCheck, ShoppingBag, Landmark, ArrowRight, History, RotateCcw, Calendar, ChevronDown
} from 'lucide-react';
import { Customer } from '../types';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

export const CustomersView: React.FC = () => {
  const { 
    customers, 
    sales, 
    addCustomer, 
    updateCustomer, 
    deleteCustomer, 
    businessConfig, 
    activeLanguage,
    currentUser 
  } = usePos();

  const t = translations[activeLanguage];
  const isAdmin = currentUser?.role === 'admin';

  // Search & Selector state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [formName, setFormName] = useState('');
  const [formTaxId, setFormTaxId] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formError, setFormError] = useState('');

  // Filter & sort customers list (newest first)
  const filteredCustomers = useMemo(() => {
    return customers
      .filter(c => {
        const q = searchQuery.toLowerCase().trim();
        return (
          c.name.toLowerCase().includes(q) ||
          c.taxId.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [customers, searchQuery]);

  // Active selected customer details
  const activeCustomer = useMemo(() => {
    return customers.find(c => c.id === selectedCustomerId) || null;
  }, [customers, selectedCustomerId]);

  // Customer statistics & ticket search/filtering
  const [ticketSearchQuery, setTicketSearchQuery] = useState('');
  const [ticketPaymentFilter, setTicketPaymentFilter] = useState('all');

  React.useEffect(() => {
    setTicketSearchQuery('');
    setTicketPaymentFilter('all');
  }, [selectedCustomerId]);

  const activeCustomerStats = useMemo(() => {
    if (!selectedCustomerId) return { totalSales: 0, salesCount: 0, history: [] };
    
    // Get all sales belonging to this customer
    const clientSales = sales.filter(s => s.customerId === selectedCustomerId);
    const total = clientSales.reduce((sum, s) => sum + s.total, 0);

    return {
      totalSales: total,
      salesCount: clientSales.length,
      history: clientSales
    };
  }, [sales, selectedCustomerId]);

  const filteredHistory = useMemo(() => {
    return activeCustomerStats.history.filter(sale => {
      const q = ticketSearchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        sale.ticketNumber.toLowerCase().includes(q) || 
        (sale.cashierName && sale.cashierName.toLowerCase().includes(q)) ||
        sale.total.toString().includes(q);

      const matchesPayment = ticketPaymentFilter === 'all' || 
        (sale.paymentMethod && sale.paymentMethod.toLowerCase() === ticketPaymentFilter.toLowerCase());

      return matchesSearch && matchesPayment;
    });
  }, [activeCustomerStats.history, ticketSearchQuery, ticketPaymentFilter]);

  const handleClearTicketFilters = () => {
    setTicketSearchQuery('');
    setTicketPaymentFilter('all');
  };

  // Handle open modal for create
  const handleOpenCreate = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormTaxId('');
    setFormEmail('');
    setFormPhone('');
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle open modal for edit
  const handleOpenEdit = (c: Customer, e: React.MouseEvent) => {
    if (!isAdmin) return;
    e.stopPropagation(); // prevent setting active selection immediately
    setEditingCustomer(c);
    setFormName(c.name);
    setFormTaxId(c.taxId);
    setFormEmail(c.email);
    setFormPhone(c.phone);
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = (c: Customer, e: React.MouseEvent) => {
    if (!isAdmin) return;
    e.stopPropagation();
    setCustomerToDelete(c);
  };

  const confirmDeleteCustomer = () => {
    if (customerToDelete) {
      deleteCustomer(customerToDelete.id);
      if (selectedCustomerId === customerToDelete.id) {
        setSelectedCustomerId(null);
      }
      setCustomerToDelete(null);
    }
  };

  // Submit handler
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formName) {
      setFormError(t.requiredFields);
      return;
    }

    if (editingCustomer) {
      updateCustomer({
        ...editingCustomer,
        name: formName,
        taxId: formTaxId || '-',
        email: formEmail,
        phone: formPhone
      });
    } else {
      addCustomer({
        name: formName,
        taxId: formTaxId || '-',
        email: formEmail,
        phone: formPhone
      });
    }

    setIsModalOpen(false);
  };

  return (
    <div className="p-6 flex flex-col space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {t.customerTitle}
          </h1>
        </div>
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 flex items-center gap-2"
        >
          <UserPlus className="h-4 w-4" />
          <span>{formatBtnText(t.newCustomer)}</span>
        </button>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-grow items-start">
        
        {/* Left Side: Directory List */}
        <div className="lg:col-span-1 space-y-3 flex flex-col max-h-[680px] lg:max-h-[calc(100vh-210px)] min-h-[520px]">
          
          {/* Quick Search */}
          <div className="relative flex items-center h-[34px] mr-2">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeLanguage === 'es' ? 'Buscar cliente...' : 'Search customer...'}
              className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
                title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            )}
          </div>

          {/* Directory Items */}
          <div className="flex-1 overflow-y-auto min-h-0 pr-2">
            {filteredCustomers.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 py-12 font-semibold">
                <span>{t.noCustomers}</span>
              </div>
            ) : (
              <div className="space-y-2.5 pb-12">
                {filteredCustomers.map((c) => {
                  const isSelected = selectedCustomerId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCustomerId(c.id)}
                      className={`
                        h-[60px] p-3 rounded-none transition-all cursor-pointer flex justify-between items-center select-none shadow-xs
                        ${isSelected 
                          ? 'bg-indigo-600 text-white' 
                          : 'bg-white text-slate-600 hover:bg-[#f2f2f2]'
                        }
                      `}
                    >
                      <div className="min-w-0 flex-1">
                        <h4 className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                          {c.name}
                        </h4>
                        <p className={`text-[10px] mt-0.5 truncate font-semibold ${isSelected ? 'text-indigo-150' : 'text-slate-400'}`}>
                          {c.phone ? `${activeLanguage === 'es' ? 'TEL' : 'TEL'}: ${c.phone}` : (activeLanguage === 'es' ? 'Sin teléfono' : 'No phone')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Consumer spending & purchase metrics (POS Kardex-like details) */}
        <div className="lg:col-span-2 space-y-6 flex flex-col">
          
          {/* Detailed profile summary (Tarjeta unificada de datos del cliente) */}
          <div className="bg-white rounded-none shadow-xs px-5 py-3 h-[106px] min-h-[106px] flex flex-col justify-center space-y-2">
            {/* Fila 1: Nombre y acciones */}
            <div className="flex items-center justify-between">
              <span className={`text-[13px] font-semibold truncate ${activeCustomer ? 'text-slate-800' : 'text-slate-500'}`}>
                {activeCustomer 
                  ? activeCustomer.name 
                  : (activeLanguage === 'es' ? 'No hay un cliente seleccionado.' : 'No customer selected.')
                }
              </span>
              {isAdmin && activeCustomer && (
                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => handleOpenEdit(activeCustomer, e)}
                    className="p-1 text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                    title={activeLanguage === 'es' ? 'Editar' : 'Edit'}
                  >
                    <Edit3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                  <button
                    onClick={(e) => handleDelete(activeCustomer, e)}
                    className="p-1 text-slate-800 hover:text-rose-600 transition-colors cursor-pointer"
                    title={activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>
              )}
            </div>

            {/* Filas de datos agrupadas */}
            <div className="space-y-1">
              {/* Fila 2: Fecha de registro y Correo electrónico */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                <div className="flex items-center space-x-1.5 min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {activeLanguage === 'es' ? 'Fecha de registro' : 'Registration date'}:
                  </span>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {activeCustomer ? new Date(activeCustomer.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5 min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {t.customerEmail}:
                  </span>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {activeCustomer ? (activeCustomer.email || '') : ''}
                  </span>
                </div>
              </div>

              {/* Fila 3: Teléfono e Identificación fiscal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                <div className="flex items-center space-x-1.5 min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {t.customerPhone}:
                  </span>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {activeCustomer ? (activeCustomer.phone || '') : ''}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5 min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {t.customerTaxId}:
                  </span>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {activeCustomer ? (activeCustomer.taxId || '') : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Transactions list table (Separado, título sin fondo y debajo la búsqueda/filtros con la tabla) */}
          {isAdmin && activeCustomer && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-0.5">
                {activeLanguage === 'es' ? 'TICKETS ASOCIADOS' : 'ASSOCIATED TICKETS'}
              </h4>
              
              {/* Search, Filter, Results Row */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
                  </div>
                  <input
                    type="text"
                    value={ticketSearchQuery}
                    onChange={(e) => setTicketSearchQuery(e.target.value)}
                    placeholder={activeLanguage === 'es' ? 'Buscar ticket o cajero...' : 'Search ticket or cashier...'}
                    className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
                  />
                  {ticketSearchQuery && (
                    <button
                      onClick={() => setTicketSearchQuery('')}
                      className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
                      title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
                    {filteredHistory.length} {activeLanguage === 'es' ? (filteredHistory.length === 1 ? 'resultado' : 'resultados') : (filteredHistory.length === 1 ? 'result' : 'results')}
                  </span>

                  <div className="relative inline-block">
                    <select
                      value={ticketPaymentFilter}
                      onChange={(e) => setTicketPaymentFilter(e.target.value)}
                      className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
                    >
                      <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los métodos' : 'All methods'}</option>
                      <option value="efectivo" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Efectivo' : 'Cash'}</option>
                      <option value="tarjeta" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Tarjeta' : 'Card'}</option>
                    </select>
                    <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                  </div>

                  <button
                    onClick={handleClearTicketFilters}
                    className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
                    title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-none shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-slate-600">
                    <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Ticket' : 'Ticket'}</th>
                        <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Fecha' : 'Date'}</th>
                        <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Cajero' : 'Cashier'}</th>
                        <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Pago' : 'Payment'}</th>
                        <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Monto' : 'Amount'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 bg-white">
                      {filteredHistory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-500 font-medium">
                            {!activeCustomer
                              ? (activeLanguage === 'es' ? 'No hay un cliente seleccionado.' : 'No customer selected.')
                              : (ticketSearchQuery || ticketPaymentFilter !== 'all')
                                ? (activeLanguage === 'es' ? 'No se encontraron tickets que coincidan con la búsqueda.' : 'No tickets found matching your search.')
                                : (activeLanguage === 'es' ? 'No se registran compras para este cliente en el sistema.' : 'No purchases registered for this customer.')
                            }
                          </td>
                        </tr>
                      ) : (
                        filteredHistory.map((sale) => (
                          <tr key={sale.id} className="hover:bg-[#f8f8f8] transition-colors">
                            <td className="px-4 py-3 font-bold text-slate-800">
                              {sale.ticketNumber}
                            </td>
                            <td className="px-4 py-3 text-slate-500 font-medium">
                              {new Date(sale.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-slate-800 font-medium">
                              {sale.cashierName}
                            </td>
                            <td className="px-4 py-3 text-left uppercase font-semibold text-slate-500 text-[10px]">
                              {sale.paymentMethod}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-slate-800">
                              {businessConfig.currency}{sale.total.toFixed(2)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {activeCustomer && filteredHistory.length > 0 && (
                      <tfoot className="border-t border-slate-100 font-bold">
                        <tr>
                          <td colSpan={3} />
                          <td className="px-4 py-3 text-left font-semibold text-slate-500 uppercase text-[10px]">
                            {activeLanguage === 'es' ? 'Total:' : 'Total:'}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-slate-800 text-xs">
                            {businessConfig.currency}{filteredHistory.reduce((sum, s) => sum + s.total, 0).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* CUSTOMER FORM MODAL (Strictly Styled POS Style Modal) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? t.editCustomer : t.newCustomer}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none font-medium shadow-xs">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Juan Pérez"
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Correo electrónico
            </label>
            <input
              type="email"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              placeholder="e.g. juan@ejemplo.com"
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all shadow-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="e.g. 5512345678"
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all shadow-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Identificación fiscal
              </label>
              <input
                type="text"
                value={formTaxId}
                onChange={(e) => setFormTaxId(e.target.value)}
                placeholder="e.g. ABC123456XYZ"
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all shadow-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.saveCustomer)}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        title={activeLanguage === 'es' ? 'Eliminar cliente' : 'Delete customer'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-600 leading-relaxed">
            {activeLanguage === 'es' ? (
              <>
                ¿Está seguro de que desea eliminar a "{customerToDelete?.name}"?
                <br />
                Esta acción no se puede deshacer.
              </>
            ) : (
              <>
                Are you sure you want to delete "{customerToDelete?.name}"?
                <br />
                This action cannot be undone.
              </>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setCustomerToDelete(null)}
              className="w-full py-2.5 rounded-none bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={confirmDeleteCustomer}
              className="w-full py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
