import React, { useState } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  Trash2, Edit2, Plus, ChevronDown, FileText, ShieldCheck, Info, ChevronRight, Check
} from 'lucide-react';
import { User, Role } from '../types';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

export const SettingsView: React.FC = () => {
  const { 
    currentUser, 
    businessConfig, 
    categories,
    products,
    users, 
    activeLanguage, 
    updateBusinessConfig, 
    addCategory,
    updateCategory,
    deleteCategory,
    addUser, 
    updateUser, 
    deleteUser, 
    setLanguage
  } = usePos();

  const t = translations[activeLanguage];

  // Active Management Tab (Usuarios vs Categorías)
  const [activeManagementTab, setActiveManagementTab] = useState<'users' | 'categories'>('users');

  // Business Data Modal state
  const [isEditBusinessDataModalOpen, setIsEditBusinessDataModalOpen] = useState(false);
  const [bName, setBName] = useState(businessConfig.name);
  const [bAddress, setBAddress] = useState(businessConfig.address || '');
  const [bPhone, setBPhone] = useState(businessConfig.phone || '');
  const [bTaxId, setBTaxId] = useState(businessConfig.taxId || '');

  // System Config Modal state
  const [isEditSystemConfigModalOpen, setIsEditSystemConfigModalOpen] = useState(false);
  const [bCurrency, setBCurrency] = useState(businessConfig.currency);
  const [bTax, setBTax] = useState(businessConfig.taxRate.toString());
  const [bTaxIncluded, setBTaxIncluded] = useState<boolean>(businessConfig.taxIncluded ?? true);
  const [bReceiptMessage, setBReceiptMessage] = useState(businessConfig.receiptMessage || '');
  const [bLang, setBLang] = useState(activeLanguage);

  // Category Modal state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [catNameInput, setCatNameInput] = useState('');
  const [catError, setCatError] = useState('');

  // User Modal state
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [selfDeleteWarning, setSelfDeleteWarning] = useState(false);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<Role>('cashier');
  const [uPass, setUPass] = useState('');
  const [userError, setUserError] = useState('');

  // Privacy, Terms & About Modal states
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  // Business Data Modal Handlers
  const handleOpenEditBusinessData = () => {
    setBName(businessConfig.name);
    setBAddress(businessConfig.address || '');
    setBPhone(businessConfig.phone || '');
    setBTaxId(businessConfig.taxId || '');
    setIsEditBusinessDataModalOpen(true);
  };

  const handleSaveBusinessData = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessConfig({
      ...businessConfig,
      name: bName.trim(),
      address: bAddress.trim(),
      phone: bPhone.trim(),
      taxId: bTaxId.trim()
    });
    setIsEditBusinessDataModalOpen(false);
  };

  // System Config Modal Handlers
  const handleOpenEditSystemConfig = () => {
    setBCurrency(businessConfig.currency);
    setBTax(businessConfig.taxRate.toString());
    setBTaxIncluded(businessConfig.taxIncluded ?? true);
    setBReceiptMessage(businessConfig.receiptMessage || '');
    setBLang(activeLanguage);
    setIsEditSystemConfigModalOpen(true);
  };

  const handleSaveSystemConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessConfig({
      ...businessConfig,
      currency: bCurrency,
      taxRate: parseFloat(bTax) || 0,
      taxIncluded: bTaxIncluded,
      receiptMessage: bReceiptMessage.trim()
    });
    if (bLang !== activeLanguage) {
      setLanguage(bLang);
    }
    setIsEditSystemConfigModalOpen(false);
  };

  // Category Modal Handlers
  const handleOpenCreateCategory = () => {
    setEditingCategory(null);
    setCatNameInput('');
    setCatError('');
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: string) => {
    setEditingCategory(cat);
    setCatNameInput(cat);
    setCatError('');
    setIsCategoryModalOpen(true);
  };

  const handleDeleteCategory = (cat: string) => {
    setCategoryToDelete(cat);
  };

  const confirmDeleteCategory = () => {
    if (categoryToDelete) {
      deleteCategory(categoryToDelete);
      setCategoryToDelete(null);
    }
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');
    const trimmed = catNameInput.trim();
    if (!trimmed) {
      setCatError(t.requiredFields);
      return;
    }

    if (editingCategory) {
      updateCategory(editingCategory, trimmed);
    } else {
      const success = addCategory(trimmed);
      if (!success) {
        setCatError(activeLanguage === 'es' ? 'La categoría ya existe.' : 'Category already exists.');
        return;
      }
    }
    setIsCategoryModalOpen(false);
  };

  // User Modal Handlers
  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUName('');
    setUEmail('');
    setURole('cashier');
    setUPass('');
    setUserError('');
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (u: User) => {
    setEditingUser(u);
    setUName(u.name);
    setUEmail(u.email);
    setURole(u.role);
    setUPass(u.password || '');
    setUserError('');
    setIsUserModalOpen(true);
  };

  const handleDeleteUser = (u: User) => {
    if (u.id === currentUser?.id) {
      setSelfDeleteWarning(true);
      return;
    }
    setUserToDelete(u);
  };

  const confirmDeleteUser = () => {
    if (userToDelete) {
      deleteUser(userToDelete.id);
      setUserToDelete(null);
    }
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');

    if (!uName || !uEmail || !uPass) {
      setUserError(t.requiredFields);
      return;
    }

    const userData = {
      name: uName,
      email: uEmail,
      role: uRole,
      password: uPass
    };

    if (editingUser) {
      updateUser({
        ...editingUser,
        ...userData
      });
    } else {
      addUser(userData);
    }

    setIsUserModalOpen(false);
  };

  return (
    <div className="p-6 w-full flex flex-col space-y-6">
      
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {t.settingsTitle}
          </h1>
        </div>
      </div>

      {/* ROW 1: DATOS DEL NEGOCIO Y CONFIGURACIÓN DEL SISTEMA (CUADROS SEPARADOS) */}
      <div className="flex flex-col gap-6 w-full">

        {/* DATOS DEL NEGOCIO */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {activeLanguage === 'es' ? 'Datos del Negocio' : 'Business Information'}
            </h3>
            <button
              type="button"
              onClick={handleOpenEditBusinessData}
              className="p-1.5 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              title={activeLanguage === 'es' ? 'Editar' : 'Edit'}
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {/* Nombre del negocio */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.businessName}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.name}
              </span>
            </div>

            {/* Dirección */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.businessAddress}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.address || (activeLanguage === 'es' ? 'No asignada' : 'Not assigned')}
              </span>
            </div>

            {/* Teléfono */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.businessPhone}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.phone || (activeLanguage === 'es' ? 'No asignado' : 'Not assigned')}
              </span>
            </div>

            {/* RFC / Tax ID */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.businessTaxId}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.taxId || (activeLanguage === 'es' ? 'No asignado' : 'Not assigned')}
              </span>
            </div>
          </div>
        </div>

        {/* CONFIGURACIÓN DEL SISTEMA */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {activeLanguage === 'es' ? 'Configuración del Sistema' : 'System Configuration'}
            </h3>
            <button
              type="button"
              onClick={handleOpenEditSystemConfig}
              className="p-1.5 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              title={activeLanguage === 'es' ? 'Editar' : 'Edit'}
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {/* IVA */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                IVA
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.taxRate}%
              </span>
            </div>

            {/* Modalidad de IVA */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.taxIncludedLabel}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.taxIncluded ? t.taxIncludedOption : t.taxAddedOption}
              </span>
            </div>

            {/* Idioma del Sistema */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.languageLabel}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {activeLanguage === 'es' ? 'Español (ES)' : 'English (EN)'}
              </span>
            </div>

            {/* Mensaje de pie de ticket */}
            <div className="p-3.5 bg-white rounded-none shadow-xs flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">
                {t.ticketReceiptMessage}
              </span>
              <span className="text-xs font-bold text-slate-800 truncate">
                {businessConfig.receiptMessage || (activeLanguage === 'es' ? 'No asignado' : 'Not assigned')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 2: TABS (GESTIÓN DE USUARIOS & GESTIÓN DE CATEGORÍAS) */}
      <div className="space-y-4 w-full pt-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          {/* Sub Tabs styled like Catalog & Movements */}
          <div className="inline-flex w-fit items-center space-x-4">
            <button
              type="button"
              onClick={() => setActiveManagementTab('users')}
              className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                activeManagementTab === 'users' 
                  ? 'text-indigo-600 border-b-2 border-indigo-600' 
                  : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
              }`}
            >
              <span>{activeLanguage === 'es' ? 'Gestión de usuarios' : 'User management'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveManagementTab('categories')}
              className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                activeManagementTab === 'categories' 
                  ? 'text-indigo-600 border-b-2 border-indigo-600' 
                  : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
              }`}
            >
              <span>{activeLanguage === 'es' ? 'Gestión de categorías' : 'Category management'}</span>
            </button>
          </div>

          {/* Action button corresponding to active tab */}
          <div>
            {activeManagementTab === 'users' ? (
              <button
                type="button"
                onClick={handleOpenCreateUser}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>{formatBtnText(activeLanguage === 'es' ? 'Nuevo colaborador' : 'New collaborator')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreateCategory}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>{formatBtnText(t.newCategory)}</span>
              </button>
            )}
          </div>
        </div>

        {/* Content based on active tab */}
        {activeManagementTab === 'users' ? (
          <div className="bg-white rounded-none border border-slate-100 shadow-xs overflow-hidden w-full">
            <div className="overflow-x-auto bg-white">
              <table className="min-w-full text-xs">
                <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Nombre' : 'Name'}</th>
                    <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Correo' : 'Email'}</th>
                    <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Rol' : 'Role'}</th>
                    <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Acciones' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="hover:bg-[#f8f8f8] transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {u.name} {isSelf && <span className="text-[10px] text-slate-400 font-normal ml-1">({activeLanguage === 'es' ? 'Tú' : 'You'})</span>}
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {u.email}
                        </td>
                        <td className="px-4 py-3 text-left">
                          <span className={`inline-flex items-center justify-center min-w-[65px] px-2.5 py-0.5 text-[8px] font-bold uppercase ${
                            u.role === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {u.role === 'admin' ? t.roleAdmin : t.roleCashier}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex space-x-2 justify-center">
                            <button
                              onClick={() => handleOpenEditUser(u)}
                              className="text-slate-400 hover:text-slate-800 p-1 transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u)}
                              disabled={isSelf}
                              className={`p-1 transition-colors ${
                                isSelf 
                                  ? 'text-slate-200 cursor-not-allowed' 
                                  : 'text-slate-400 hover:text-rose-600 cursor-pointer'
                              }`}
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-none border border-slate-100 shadow-xs overflow-hidden w-full">
            <div className="overflow-x-auto bg-white">
              <table className="min-w-full text-xs">
                <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left">{t.categoryName}</th>
                    <th className="px-4 py-3 text-center">{t.categoryProductsCount}</th>
                    <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Stock total' : 'Total stock'}</th>
                    <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Acciones' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {categories.map((cat) => {
                    const categoryProducts = products.filter(p => p.category === cat);
                    const productCount = categoryProducts.length;
                    const totalStock = categoryProducts.reduce((sum, p) => sum + (p.stock || 0), 0);
                    return (
                      <tr key={cat} className="hover:bg-[#f8f8f8] transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {cat}
                        </td>
                        <td className="px-4 py-3 text-center text-slate-500 font-medium">
                          {productCount} {activeLanguage === 'es' ? 'prod.' : 'prod.'}
                        </td>
                        <td className="px-4 py-3 text-center text-slate-500 font-medium">
                          {totalStock} {activeLanguage === 'es' ? 'uds.' : 'units'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex space-x-2 justify-center">
                            <button
                              onClick={() => handleOpenEditCategory(cat)}
                              className="text-slate-400 hover:text-slate-800 p-1 transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {categories.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500 font-medium">
                        {t.noCategories}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ROW 3: INFORMACIÓN LEGAL Y SISTEMA (Full Width 3-Column Grid) */}
      <div className="space-y-3 w-full pt-4 pb-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {t.aboutAndLegal}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
          <button
            type="button"
            onClick={() => setIsPrivacyModalOpen(true)}
            className="p-4 bg-white rounded-none border border-slate-100 hover:bg-[#f8f8f8] transition-all cursor-pointer flex items-center justify-between text-left shadow-xs"
          >
            <div className="flex items-center space-x-3">
              <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-800">
                {t.privacyPolicy}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setIsTermsModalOpen(true)}
            className="p-4 bg-white rounded-none border border-slate-100 hover:bg-[#f8f8f8] transition-all cursor-pointer flex items-center justify-between text-left shadow-xs"
          >
            <div className="flex items-center space-x-3">
              <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-800">
                {t.termsAndConditions}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setIsAboutModalOpen(true)}
            className="p-4 bg-white rounded-none border border-slate-100 hover:bg-[#f8f8f8] transition-all cursor-pointer flex items-center justify-between text-left shadow-xs"
          >
            <div className="flex items-center space-x-3">
              <Info className="h-4 w-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-800">
                {t.aboutApp}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* MODAL: EDITAR DATOS DEL NEGOCIO */}
      <Modal
        isOpen={isEditBusinessDataModalOpen}
        onClose={() => setIsEditBusinessDataModalOpen(false)}
        title={activeLanguage === 'es' ? 'Editar Datos del Negocio' : 'Edit Business Information'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveBusinessData} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.businessName}
            </label>
            <input
              type="text"
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.businessAddress}
            </label>
            <input
              type="text"
              value={bAddress}
              onChange={(e) => setBAddress(e.target.value)}
              placeholder="Ej. Av. Principal #123"
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.businessPhone}
            </label>
            <input
              type="tel"
              value={bPhone}
              onChange={(e) => setBPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              placeholder="Ej. (55) 1234-5678"
              maxLength={15}
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.businessTaxId}
            </label>
            <input
              type="text"
              value={bTaxId}
              onChange={(e) => setBTaxId(e.target.value)}
              placeholder="Ej. ABC123456XYZ"
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditBusinessDataModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-none transition-all cursor-pointer"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs"
            >
              {activeLanguage === 'es' ? 'Guardar' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: EDITAR CONFIGURACIÓN DEL SISTEMA */}
      <Modal
        isOpen={isEditSystemConfigModalOpen}
        onClose={() => setIsEditSystemConfigModalOpen(false)}
        title={activeLanguage === 'es' ? 'Configuración del Sistema' : 'System Configuration'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveSystemConfig} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              IVA (%)
            </label>
            <input
              type="number"
              required
              min={0}
              max={100}
              step="0.01"
              value={bTax}
              onChange={(e) => setBTax(e.target.value)}
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-bold text-slate-800 text-center rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.taxIncludedLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBTaxIncluded(true)}
                className={`h-[34px] px-2 text-xs font-semibold rounded-none border transition-all cursor-pointer shadow-xs ${
                  bTaxIncluded 
                    ? 'bg-indigo-600 text-white border-transparent'
                    : 'bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 border-transparent'
                }`}
              >
                {t.taxIncludedOption}
              </button>
              <button
                type="button"
                onClick={() => setBTaxIncluded(false)}
                className={`h-[34px] px-2 text-xs font-semibold rounded-none border transition-all cursor-pointer shadow-xs ${
                  !bTaxIncluded 
                    ? 'bg-indigo-600 text-white border-transparent'
                    : 'bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 border-transparent'
                }`}
              >
                {t.taxAddedOption}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBLang('es')}
                className={`h-[36px] px-2 text-xs font-semibold rounded-none border transition-all cursor-pointer shadow-xs ${
                  bLang === 'es' 
                    ? 'bg-indigo-600 text-white border-transparent' 
                    : 'bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 border-transparent'
                }`}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setBLang('en')}
                className={`h-[36px] px-2 text-xs font-semibold rounded-none border transition-all cursor-pointer shadow-xs ${
                  bLang === 'en' 
                    ? 'bg-indigo-600 text-white border-transparent' 
                    : 'bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 border-transparent'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.ticketReceiptMessage}
            </label>
            <input
              type="text"
              value={bReceiptMessage}
              onChange={(e) => setBReceiptMessage(e.target.value)}
              placeholder="Ej. ¡Gracias por su compra!"
              className="w-full h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditSystemConfigModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-none transition-all cursor-pointer"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs"
            >
              {activeLanguage === 'es' ? 'Guardar' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CATEGORY FORM MODAL */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={editingCategory ? t.editCategory : t.newCategory}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCategorySubmit} className="space-y-4">
          {catError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {catError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.categoryName}
            </label>
            <input
              type="text"
              required
              value={catNameInput}
              onChange={(e) => setCatNameInput(e.target.value)}
              placeholder="e.g. Bebidas, Snacks, Farmacia"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer active:scale-98"
          >
            {formatBtnText(t.saveCategory)}
          </button>
        </form>
      </Modal>

      {/* USER FORM MODAL */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title={editingUser ? t.editUser : t.newUser}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleUserSubmit} className="space-y-4">
          {userError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {userError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.userName}
            </label>
            <input
              type="text"
              required
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              placeholder="e.g. Sandra Gómez"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.adminEmail}
            </label>
            <input
              type="email"
              required
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              placeholder="sandra@comercio.com"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.userRole}
            </label>
            <div className="relative">
              <select
                value={uRole}
                onChange={(e) => setURole(e.target.value as Role)}
                className="appearance-none w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors cursor-pointer"
              >
                <option value="cashier">{t.roleCashier}</option>
                <option value="admin">{t.roleAdmin}</option>
              </select>
              <ChevronDown className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={uPass}
              onChange={(e) => setUPass(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-none shadow-xs transition-all cursor-pointer active:scale-98"
          >
            {formatBtnText(t.saveUser)}
          </button>
        </form>
      </Modal>

      {/* PRIVACY POLICY MODAL */}
      <Modal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        title={activeLanguage === 'es' ? 'Aviso de Privacidad' : 'Privacy Policy'}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs text-slate-600 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
          <p>
            {activeLanguage === 'es' 
              ? 'Small Point es una aplicación de escritorio diseñada para operar de forma local y autónoma en su equipo. Toda la información comercial, transacciones, catálogo de productos, registro de clientes y reportes financieros se almacenan de manera local y confidencial en su computadora.'
              : 'Small Point is a desktop application designed to run locally and independently on your computer. All business data, sales transactions, product catalogs, customer records, and financial reports are stored locally and confidentially on your machine.'}
          </p>
          <p>
            {activeLanguage === 'es'
              ? 'El sistema no envía, transfiere ni comparte sus datos con servidores externos o terceros. Usted mantiene el control total sobre la información de su negocio.'
              : 'The system does not send, transfer, or share your data with external servers or third parties. You maintain full ownership and control over your business data.'}
          </p>
          <p>
            {activeLanguage === 'es'
              ? 'El acceso a las funciones operativas y administrativas está resguardado mediante los usuarios y contraseñas configurados directamente por la administración del negocio.'
              : 'Access to operational and administrative functions is protected by the user accounts and passwords configured directly by the business management.'}
          </p>
          <p className="pt-2 text-[11px] text-slate-400 font-mono">
            {activeLanguage === 'es' ? 'Vigencia: Small Point Desktop' : 'Status: Small Point Desktop'}
          </p>
        </div>
      </Modal>

      {/* TERMS & CONDITIONS MODAL */}
      <Modal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        title={activeLanguage === 'es' ? 'Términos y Condiciones' : 'Terms and Conditions'}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs text-slate-600 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
          <p>
            {activeLanguage === 'es' 
              ? '1. Alcance y Uso: Small Point es un software de escritorio destinado a la administración de ventas, control de inventario, turnos de caja y generación de reportes en establecimientos comerciales.'
              : '1. Scope and Use: Small Point is desktop software intended for point-of-sale management, inventory control, cashier shifts, and report generation in commercial businesses.'}
          </p>
          <p>
            {activeLanguage === 'es'
              ? '2. Verificación de Operaciones: El usuario es responsable de ingresar y revisar correctamente los precios, productos, impuestos y montos cobrados antes de finalizar cada venta.'
              : '2. Operation Accuracy: The user is responsible for entering and reviewing prices, products, taxes, and transaction totals before completing each sale.'}
          </p>
          <p>
            {activeLanguage === 'es'
              ? '3. Respaldo de Información: Dado que el sistema almacena los datos de forma local en el equipo de cómputo, se sugiere realizar exportaciones periódicas en formato CSV desde la sección de Reportes para mantener copias de seguridad externas.'
              : '3. Data Backups: Because data is saved locally on your computer, periodic CSV exports from the Reports section are recommended to keep external backups.'}
          </p>
          <p>
            {activeLanguage === 'es'
              ? '4. Confidencialidad de Accesos: Cada colaborador debe proteger sus credenciales de acceso para garantizar un registro ordenado y seguro de las operaciones.'
              : '4. Account Security: Each team member must safeguard their access credentials to ensure organized and secure transaction logging.'}
          </p>
        </div>
      </Modal>

      {/* ABOUT MODAL */}
      <Modal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
        title={activeLanguage === 'es' ? 'Acerca de Small Point' : 'About Small Point'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs text-slate-600 text-center py-2">
          <div>
            <p className="text-xs font-semibold text-slate-700">
              {activeLanguage === 'es' ? 'Versión 1.0.0 • Aplicación de Escritorio' : 'Version 1.0.0 • Desktop Application'}
            </p>
          </div>
          <p className="text-slate-500 text-xs px-2 leading-relaxed text-left">
            {activeLanguage === 'es'
              ? 'Small Point es una solución de punto de venta de escritorio diseñada para agilizar el cobro, la administración de inventario y el control diario de su negocio con rapidez, claridad y total privacidad.'
              : 'Small Point is a desktop point of sale solution built to streamline billing, inventory management, and daily store operations with speed, clarity, and complete privacy.'}
          </p>
          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 font-mono flex items-center justify-center space-x-2">
            <span>&copy; {new Date().getFullYear()} Small Point</span>
            <span>&bull;</span>
            <span>{activeLanguage === 'es' ? 'Todos los derechos reservados' : 'All rights reserved'}</span>
          </div>
        </div>
      </Modal>

      {/* DELETE CATEGORY CONFIRMATION MODAL */}
      <Modal
        isOpen={!!categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        title={activeLanguage === 'es' ? 'Eliminar categoría' : 'Delete category'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {activeLanguage === 'es' ? (
              <>
                ¿Está seguro de que desea eliminar la categoría "{categoryToDelete}"?
                <br />
                Los productos asignados pasarán a la categoría "General".
              </>
            ) : (
              <>
                Are you sure you want to delete category "{categoryToDelete}"?
                <br />
                Assigned products will revert to "General".
              </>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setCategoryToDelete(null)}
              className="w-full py-2.5 rounded-none bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={confirmDeleteCategory}
              className="w-full py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

      {/* DELETE USER CONFIRMATION MODAL */}
      <Modal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        title={activeLanguage === 'es' ? 'Eliminar usuario' : 'Delete user'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {activeLanguage === 'es' ? (
              <>
                ¿Está seguro de que desea eliminar a "{userToDelete?.name}"?
                <br />
                Esta acción no se puede deshacer.
              </>
            ) : (
              <>
                Are you sure you want to delete "{userToDelete?.name}"?
                <br />
                This action cannot be undone.
              </>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setUserToDelete(null)}
              className="w-full py-2.5 rounded-none bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={confirmDeleteUser}
              className="w-full py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

      {/* SELF DELETE WARNING MODAL */}
      <Modal
        isOpen={selfDeleteWarning}
        onClose={() => setSelfDeleteWarning(false)}
        title={activeLanguage === 'es' ? 'Acción no permitida' : 'Action Not Allowed'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {activeLanguage === 'es'
              ? 'No puede eliminar su propio usuario mientras tiene la sesión activa.'
              : 'You cannot delete your own user account while actively logged in.'}
          </p>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setSelfDeleteWarning(false)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 text-center"
            >
              {activeLanguage === 'es' ? 'Entendido' : 'Got it'}
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
