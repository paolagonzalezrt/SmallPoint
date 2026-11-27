import React, { useState, useMemo } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  Plus, Search, Edit3, Trash2, ChevronDown, RotateCcw, CheckSquare, Square
} from 'lucide-react';
import { Coupon, CouponType } from '../types';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

export const CouponsView: React.FC = () => {
  const { 
    coupons, 
    addCoupon, 
    updateCoupon, 
    deleteCoupon, 
    businessConfig, 
    activeLanguage 
  } = usePos();

  const t = translations[activeLanguage];

  // States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);

  // Form states
  const [formCode, setFormCode] = useState('');
  const [formType, setFormType] = useState<CouponType>('percent');
  const [formValue, setFormValue] = useState('');
  const [formMinPurchase, setFormMinPurchase] = useState('0');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState('');

  const filteredCoupons = useMemo(() => {
    return coupons.filter(c => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || c.code.toLowerCase().includes(q);
      
      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = c.isActive;
      if (statusFilter === 'inactive') matchesStatus = !c.isActive;

      let matchesType = true;
      if (typeFilter === 'percent') matchesType = c.type === 'percent';
      if (typeFilter === 'fixed') matchesType = c.type === 'fixed';

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [coupons, searchQuery, statusFilter, typeFilter]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
  };

  // Toggle coupon status instantly
  const handleToggleActive = (c: Coupon) => {
    updateCoupon({
      ...c,
      isActive: !c.isActive
    });
  };

  // Handle open create
  const handleOpenCreate = () => {
    setEditingCoupon(null);
    setFormCode('');
    setFormType('percent');
    setFormValue('');
    setFormMinPurchase('0');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormEndDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setFormIsActive(true);
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle open edit
  const handleOpenEdit = (c: Coupon) => {
    setEditingCoupon(c);
    setFormCode(c.code);
    setFormType(c.type);
    setFormValue(c.value.toString());
    setFormMinPurchase(c.minPurchase ? c.minPurchase.toString() : '0');
    setFormStartDate(c.startDate);
    setFormEndDate(c.endDate);
    setFormIsActive(c.isActive);
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = (c: Coupon) => {
    setCouponToDelete(c);
  };

  const confirmDeleteCoupon = () => {
    if (couponToDelete) {
      deleteCoupon(couponToDelete.id);
      setCouponToDelete(null);
    }
  };

  // Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formCode || !formValue) {
      setFormError(t.requiredFields);
      return;
    }

    const valueNum = parseFloat(formValue);
    if (isNaN(valueNum) || valueNum <= 0) {
      setFormError(activeLanguage === 'es' ? 'Por favor ingrese un valor de descuento numérico positivo.' : 'Please enter a valid positive discount amount.');
      return;
    }

    if (formType === 'percent' && valueNum > 100) {
      setFormError(activeLanguage === 'es' ? 'El porcentaje de descuento no puede ser superior al 100%.' : 'Percentage discount cannot exceed 100%.');
      return;
    }

    const minPurchaseNum = parseFloat(formMinPurchase) || 0;
    if (isNaN(minPurchaseNum) || minPurchaseNum < 0) {
      setFormError(activeLanguage === 'es' ? 'Ingrese un monto de compra mínima válido.' : 'Please enter a valid minimum purchase amount.');
      return;
    }

    if (formStartDate && formEndDate && formStartDate > formEndDate) {
      setFormError(t.validationDateError);
      return;
    }

    // Check code duplicate on create
    if (!editingCoupon) {
      const codeExists = coupons.some(c => c.code.toUpperCase() === formCode.toUpperCase().trim());
      if (codeExists) {
        setFormError(activeLanguage === 'es' ? 'Este código de descuento ya existe.' : 'This promo code already exists.');
        return;
      }
    }

    const couponData = {
      code: formCode.toUpperCase().trim(),
      type: formType,
      value: valueNum,
      minPurchase: minPurchaseNum,
      startDate: formStartDate || new Date().toISOString().split('T')[0],
      endDate: formEndDate || '2099-12-31',
      isActive: formIsActive
    };

    if (editingCoupon) {
      updateCoupon({
        ...editingCoupon,
        ...couponData
      });
    } else {
      addCoupon(couponData);
    }

    setIsModalOpen(false);
  };

  return (
    <div className="p-6 flex flex-col space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {t.couponTitle}
          </h1>
        </div>
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>{formatBtnText(t.newCoupon)}</span>
        </button>
      </div>

      {/* Control row with quick search and filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between w-full">
        <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeLanguage === 'es' ? 'Buscar cupones por código...' : 'Search coupons by code...'}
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

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
            {filteredCoupons.length} {activeLanguage === 'es' ? (filteredCoupons.length === 1 ? 'resultado' : 'resultados') : (filteredCoupons.length === 1 ? 'result' : 'results')}
          </span>

          <div className="relative inline-block">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
            >
              <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los estados' : 'All statuses'}</option>
              <option value="active" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Activos' : 'Active'}</option>
              <option value="inactive" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Inactivos' : 'Inactive'}</option>
            </select>
            <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
          </div>

          <div className="relative inline-block">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
            >
              <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los tipos' : 'All types'}</option>
              <option value="percent" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Porcentaje (%)' : 'Percentage (%)'}</option>
              <option value="fixed" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Monto fijo' : 'Fixed amount'}</option>
            </select>
            <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
          </div>

          <button
            onClick={handleClearFilters}
            className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
            title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-none shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Código' : 'Code'}</th>
                <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Tipo' : 'Type'}</th>
                <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Descuento' : 'Discount'}</th>
                <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Compra Mínima' : 'Min Purchase'}</th>
                <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Vigencia' : 'Validity'}</th>
                <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Estado' : 'Status'}</th>
                <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Acciones' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 bg-white">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500 font-medium">
                    {activeLanguage === 'es' ? 'No se encontraron cupones que coincidan con su búsqueda.' : 'No coupons found matching your search.'}
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((c) => {
                  const today = new Date().toISOString().split('T')[0];
                  const isExpired = today > c.endDate;
                  const isUpcoming = today < c.startDate;
                  const isDateValid = !isExpired && !isUpcoming;

                  return (
                    <tr key={c.id} className="hover:bg-[#f8f8f8] transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-800 tracking-wider">
                          {c.code}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                        {c.type === 'percent' ? t.percentType : t.fixedType}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-800">
                        {c.type === 'percent' ? `${c.value}%` : `${businessConfig.currency}${c.value.toFixed(2)}`}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 font-medium">
                        {c.minPurchase && c.minPurchase > 0 ? `${businessConfig.currency}${c.minPurchase.toFixed(2)}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-medium text-[11px]">
                        <div className="flex items-center space-x-1.5">
                          <span>{c.startDate}</span>
                          <span>&rarr;</span>
                          <span>{c.endDate}</span>
                          {!isDateValid && (
                            <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[8px] font-bold uppercase bg-red-50 text-red-600">
                              {isExpired ? (activeLanguage === 'es' ? 'EXPIRADO' : 'EXPIRED') : (activeLanguage === 'es' ? 'PRÓXIMAMENTE' : 'UPCOMING')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(c)}
                          className={`inline-block px-2 py-0.5 text-[8px] font-bold uppercase transition-all cursor-pointer ${
                            c.isActive 
                              ? 'bg-green-50 text-green-700' 
                              : 'bg-slate-100 text-slate-500'
                          }`}
                          title={activeLanguage === 'es' ? 'Clic para cambiar estado' : 'Click to toggle status'}
                        >
                          {c.isActive ? (activeLanguage === 'es' ? 'ACTIVO' : 'ACTIVE') : (activeLanguage === 'es' ? 'INACTIVO' : 'INACTIVE')}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="p-1 text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                            title={t.editCoupon}
                          >
                            <Edit3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                          <button
                            onClick={() => handleDelete(c)}
                            className="p-1 text-slate-800 hover:text-rose-600 transition-colors cursor-pointer"
                            title={activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COUPON CREATE/EDIT MODAL (Strictly Styled POS Style Modal) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCoupon ? t.editCoupon : t.newCoupon}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {activeLanguage === 'es' ? 'Código de cupón' : 'Coupon code'} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formCode}
              onChange={(e) => setFormCode(e.target.value.replace(/[^A-Za-z0-9]/g, ''))}
              placeholder={activeLanguage === 'es' ? 'Ej. DESCUENTO20, BLACKFRIDAY' : 'e.g. DISCOUNT20, BLACKFRIDAY'}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-bold text-slate-800 uppercase tracking-wider focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {activeLanguage === 'es' ? 'Tipo de descuento' : 'Discount type'} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as CouponType)}
                  className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors cursor-pointer"
                >
                  <option value="percent">{t.percentType}</option>
                  <option value="fixed">{t.fixedType}</option>
                </select>
                <ChevronDown className="h-4 w-4 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {activeLanguage === 'es' ? 'Valor del descuento' : 'Discount value'} {formType === 'percent' ? '(%)' : `(${businessConfig.currency})`} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                required
                min={0}
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                placeholder={activeLanguage === 'es' ? 'Ej. 10, 5' : 'e.g. 10, 5'}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {activeLanguage === 'es' ? 'Compra mínima (opcional)' : 'Minimum purchase (optional)'} ({businessConfig.currency})
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={formMinPurchase}
              onChange={(e) => setFormMinPurchase(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {activeLanguage === 'es' ? 'Fecha de inicio' : 'Start date'}
              </label>
              <input
                type="date"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {activeLanguage === 'es' ? 'Fecha de fin' : 'End date'}
              </label>
              <input
                type="date"
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          {/* Active status check */}
          <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-none">
            <button
              type="button"
              onClick={() => setFormIsActive(!formIsActive)}
              className="text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              {formIsActive ? (
                <CheckSquare className="h-5 w-5 text-indigo-600" />
              ) : (
                <Square className="h-5 w-5 text-slate-300" />
              )}
            </button>
            <div className="text-xs">
              <span className="font-semibold text-slate-800 block">{t.isActive}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.saveCoupon)}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!couponToDelete}
        onClose={() => setCouponToDelete(null)}
        title={activeLanguage === 'es' ? 'Eliminar cupón' : 'Delete coupon'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-500 leading-relaxed">
            {activeLanguage === 'es' ? (
              <>
                ¿Está seguro de que desea eliminar el cupón "{couponToDelete?.code}"?
                <br />
                Esta acción no se puede deshacer.
              </>
            ) : (
              <>
                Are you sure you want to delete coupon "{couponToDelete?.code}"?
                <br />
                This action cannot be undone.
              </>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setCouponToDelete(null)}
              className="w-full py-2.5 rounded-none bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={confirmDeleteCoupon}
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
