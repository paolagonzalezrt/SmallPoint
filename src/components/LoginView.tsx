import React, { useState } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { 
  Store, 
  UtensilsCrossed, 
  HeartPulse, 
  Sparkles, 
  ShoppingCart,
  ArrowRight, 
  ArrowLeft, 
  Plus, 
  X, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type BusinessArchetypeId = 'retail' | 'food' | 'pharma' | 'boutique';

interface ArchetypeOption {
  id: BusinessArchetypeId;
  titleKey: 'archetypeRetail' | 'archetypeFood' | 'archetypePharma' | 'archetypeBoutique';
  descKey: 'archetypeRetailDesc' | 'archetypeFoodDesc' | 'archetypePharmaDesc' | 'archetypeBoutiqueDesc';
  icon: React.ElementType;
  defaultNameEs: string;
  defaultNameEn: string;
  defaultCategoriesEs: string[];
  defaultCategoriesEn: string[];
  defaultTax: string;
}

const ARCHETYPES: ArchetypeOption[] = [
  {
    id: 'retail',
    titleKey: 'archetypeRetail',
    descKey: 'archetypeRetailDesc',
    icon: Store,
    defaultNameEs: 'Minimarket & Abarrotes',
    defaultNameEn: 'Downtown Minimarket',
    defaultCategoriesEs: ['Abarrotes', 'Bebidas', 'Snacks', 'Lácteos', 'Limpieza'],
    defaultCategoriesEn: ['Groceries', 'Beverages', 'Snacks', 'Dairy', 'Cleaning'],
    defaultTax: '16'
  },
  {
    id: 'food',
    titleKey: 'archetypeFood',
    descKey: 'archetypeFoodDesc',
    icon: UtensilsCrossed,
    defaultNameEs: 'Café & Restaurante Gourmet',
    defaultNameEn: 'Gourmet Café & Restaurant',
    defaultCategoriesEs: ['Cafetería', 'Bebidas', 'Platos Fuertes', 'Postres', 'Panadería'],
    defaultCategoriesEn: ['Coffee', 'Beverages', 'Main Courses', 'Desserts', 'Bakery'],
    defaultTax: '16'
  },
  {
    id: 'pharma',
    titleKey: 'archetypePharma',
    descKey: 'archetypePharmaDesc',
    icon: HeartPulse,
    defaultNameEs: 'Farmacia & Salud Integral',
    defaultNameEn: 'Health & Wellness Pharmacy',
    defaultCategoriesEs: ['Medicamentos', 'Cuidado Personal', 'Higiene', 'Primeros Auxilios', 'Vitaminas'],
    defaultCategoriesEn: ['Medicines', 'Personal Care', 'Hygiene', 'First Aid', 'Vitamins'],
    defaultTax: '0'
  },
  {
    id: 'boutique',
    titleKey: 'archetypeBoutique',
    descKey: 'archetypeBoutiqueDesc',
    icon: Sparkles,
    defaultNameEs: 'Boutique & Moda Urbana',
    defaultNameEn: 'Urban Fashion Boutique',
    defaultCategoriesEs: ['Ropa Dama', 'Ropa Caballero', 'Calzado', 'Accesorios', 'Temporada'],
    defaultCategoriesEn: ['Womenswear', 'Menswear', 'Footwear', 'Accessories', 'Seasonal'],
    defaultTax: '16'
  }
];

export const LoginView: React.FC = () => {
  const { 
    isConfigured, 
    completeOnboarding, 
    loginUser, 
    activeLanguage, 
    setLanguage,
    users,
    resetDatabase
  } = usePos();

  const t = translations[activeLanguage];

  // Wizard Step State: 1 to 5
  // Step 1: Configuración inicial (Idioma)
  // Step 2: Tipo de negocio
  // Step 3: Datos del negocio (Nombre, Dirección, Teléfono, RFC, Impuestos)
  // Step 4: Categorías (5 sugeridas)
  // Step 5: Cuenta de administrador (con confirmar contraseña)
  const [step, setStep] = useState<number>(1);
  const [direction, setDirection] = useState<number>(1);

  // Step 2: Selected Archetype
  const [selectedArchetype, setSelectedArchetype] = useState<BusinessArchetypeId>('retail');

  // Step 3: Business & Ticket Info
  const [businessName, setBusinessName] = useState('Minimarket & Abarrotes');
  const [businessAddress, setBusinessAddress] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessTaxId, setBusinessTaxId] = useState('');
  const [receiptMessage, setReceiptMessage] = useState('¡Gracias por su compra!');
  const [taxRate, setTaxRate] = useState('16');

  // Step 4: Categories (5 initial suggested)
  const [categories, setCategories] = useState<string[]>([
    'Abarrotes', 'Bebidas', 'Snacks', 'Lácteos', 'Limpieza'
  ]);
  const [newCatInput, setNewCatInput] = useState('');

  // Step 5: Admin Account & Password Confirmation
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation Error
  const [errorMessage, setErrorMessage] = useState('');

  // Login View States (when isConfigured is true)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Handle language switch
  const handleSelectLanguage = (lang: 'es' | 'en') => {
    setLanguage(lang);
    const arch = ARCHETYPES.find(a => a.id === selectedArchetype) || ARCHETYPES[0];
    if (lang === 'en') {
      setBusinessName(arch.defaultNameEn);
      setCategories([...arch.defaultCategoriesEn]);
      setReceiptMessage('Thank you for your purchase!');
    } else {
      setBusinessName(arch.defaultNameEs);
      setCategories([...arch.defaultCategoriesEs]);
      setReceiptMessage('¡Gracias por su compra!');
    }
  };

  // Handle archetype selection and auto-configure suggestions
  const handleSelectArchetype = (arch: ArchetypeOption) => {
    setSelectedArchetype(arch.id);
    setBusinessName(activeLanguage === 'es' ? arch.defaultNameEs : arch.defaultNameEn);
    setCategories(activeLanguage === 'es' ? [...arch.defaultCategoriesEs] : [...arch.defaultCategoriesEn]);
    setTaxRate(arch.defaultTax);
  };

  // Add Category Chip
  const handleAddCategory = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCatInput.trim();
    if (trimmed && !categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategories(prev => [...prev, trimmed]);
      setNewCatInput('');
    }
  };

  // Remove Category Chip
  const handleRemoveCategory = (catToRemove: string) => {
    if (categories.length <= 1) return;
    setCategories(prev => prev.filter(c => c !== catToRemove));
  };

  // Step Navigation Validation
  const handleNextStep = () => {
    setErrorMessage('');

    if (step === 1) {
      setDirection(1);
      setStep(2);
    } else if (step === 2) {
      setDirection(1);
      setStep(3);
    } else if (step === 3) {
      if (!businessName.trim()) {
        setErrorMessage(t.requiredFields);
        return;
      }
      const taxNum = parseFloat(taxRate);
      if (isNaN(taxNum) || taxNum < 0 || taxNum > 100) {
        setErrorMessage(activeLanguage === 'es' ? 'El porcentaje de impuesto debe ser un número entre 0 y 100.' : 'Tax rate must be a number between 0 and 100.');
        return;
      }
      if (businessPhone && !/^[0-9+\-\s()]{7,15}$/.test(businessPhone.trim())) {
        setErrorMessage(activeLanguage === 'es' ? 'El teléfono solo puede contener números, espacios, guiones y paréntesis (7-15 caracteres).' : 'Phone number can only contain digits, spaces, dashes and parentheses (7-15 chars).');
        return;
      }
      setDirection(1);
      setStep(4);
    } else if (step === 4) {
      if (categories.length === 0) {
        setErrorMessage(activeLanguage === 'es' ? 'Debe tener al menos una categoría.' : 'You must have at least one category.');
        return;
      }
      setDirection(1);
      setStep(5);
    } else if (step === 5) {
      if (!adminName.trim() || !adminEmail.trim() || !adminPassword.trim() || !confirmPassword.trim()) {
        setErrorMessage(t.requiredFields);
        return;
      }
      
      // Validar formato de email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(adminEmail.trim())) {
        setErrorMessage(activeLanguage === 'es' 
          ? 'Por favor ingresa un correo electrónico válido' 
          : 'Please enter a valid email address');
        return;
      }
      
      if (adminPassword.length < 6) {
        setErrorMessage(t.passMinLength);
        return;
      }
      if (adminPassword !== confirmPassword) {
        setErrorMessage(t.passwordsDoNotMatch);
        return;
      }

      const numericTax = parseFloat(taxRate) || 0;

      completeOnboarding(
        {
          name: businessName.trim(),
          currency: '$',
          taxRate: numericTax,
          taxIncluded: true,
          address: businessAddress.trim(),
          phone: businessPhone.trim(),
          taxId: businessTaxId.trim(),
          receiptMessage: receiptMessage.trim() || '¡Gracias por su compra!'
        },
        {
          id: '',
          name: adminName.trim(),
          email: adminEmail.trim(),
          password: adminPassword,
          role: 'admin'
        },
        categories,
        selectedArchetype
      );
    }
  };

  const handlePrevStep = () => {
    setErrorMessage('');
    if (step > 1) {
      setDirection(-1);
      setStep(step - 1);
    }
  };

  // Login submission
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail || !loginPass) {
      setLoginError(t.requiredFields);
      return;
    }

    const success = loginUser(loginEmail, loginPass);
    if (!success) {
      setLoginError(t.invalidCredentials);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f8f9fa] selection:bg-indigo-600 selection:text-white font-sans">
      
      {/* ========================================================================= */}
      {/* LEFT COLUMN: SOLID INDIGO SALES HERO BANNER (1/3 OF SCREEN)                 */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-1/3 bg-indigo-600 text-white flex flex-col justify-between p-8 sm:p-10 lg:p-12 relative shrink-0 min-h-[300px] lg:min-h-screen">
        
        {/* Top Left Brand: Small Point */}
        <div className="relative z-10 flex items-center h-8">
          <span className="text-base sm:text-lg font-bold tracking-tight text-white select-none">
            Small Point
          </span>
        </div>

        {/* Hero Central Content: Title "Todo tu negocio / en un solo lugar." + Subtitle */}
        <div className="relative z-10 max-w-sm space-y-4 mt-12 sm:mt-16 lg:mt-20 mb-auto">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
            {activeLanguage === 'es' ? (
              <>
                Todo tu negocio
                <br />
                en un solo lugar.
              </>
            ) : (
              <>
                All your business
                <br />
                in one place.
              </>
            )}
          </h1>
          
          <p className="text-sm sm:text-base text-indigo-100 font-normal leading-relaxed">
            {activeLanguage === 'es' 
              ? 'Lleva el control de tu negocio con un punto de venta rápido, confiable y fácil de usar.' 
              : 'Take control of your business with a fast, reliable, and easy-to-use point of sale.'}
          </p>
        </div>

        {/* Bottom spacer with application version */}
        <div className="relative z-10 text-xs text-indigo-200/80 font-medium">
          {activeLanguage === 'es' ? 'Versión 1.0.0' : 'Version 1.0.0'}
        </div>

      </div>

      {/* ========================================================================= */}
      {/* RIGHT COLUMN: STEP-BY-STEP CONFIGURATION WIZARD / LOGIN (2/3 OF SCREEN)   */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-2/3 flex flex-col justify-between p-8 sm:p-10 lg:p-12 overflow-y-auto bg-neutral-50 min-h-screen">
        
        {/* ========================================================================= */}
        {/* WIZARD CONTENT CONTAINER (STEP 1 TO 5)                                     */}
        {/* ========================================================================= */}
        <div className="max-w-xl w-full mx-auto flex flex-col justify-between flex-1">
          
          {/* Top Header matching the left brand bar height & vertical alignment */}
          <div className="h-8 flex items-center justify-between text-xs font-semibold text-slate-400">
            {!isConfigured ? (
              <span>
                {t.stepCount} {step} {t.ofStep} 5
              </span>
            ) : (
              <div />
            )}
          </div>

          <div className="mt-12 sm:mt-16 lg:mt-20 mb-auto w-full">
            {!isConfigured ? (
              <AnimatePresence mode="wait" custom={direction}>
              
              {/* ------------------------------------------------------------- */}
              {/* STEP 1: CONFIGURACIÓN INICIAL (IDIOMA)                         */}
              {/* ------------------------------------------------------------- */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: direction * 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {t.step1Title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {t.step1Sub}
                    </p>
                  </div>

                  {/* Clean Language Options */}
                  <div className="space-y-2.5 pt-1">
                    
                    {/* Español */}
                    <div
                      onClick={() => handleSelectLanguage('es')}
                      className={`
                        p-3.5 rounded-none cursor-pointer transition-all border text-sm font-semibold
                        ${activeLanguage === 'es'
                          ? 'bg-indigo-50/80 border-indigo-600 text-indigo-950 font-bold shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 shadow-2xs'
                        }
                      `}
                    >
                      Español
                    </div>

                    {/* English */}
                    <div
                      onClick={() => handleSelectLanguage('en')}
                      className={`
                        p-3.5 rounded-none cursor-pointer transition-all border text-sm font-semibold
                        ${activeLanguage === 'en'
                          ? 'bg-indigo-50/80 border-indigo-600 text-indigo-950 font-bold shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 shadow-2xs'
                        }
                      `}
                    >
                      English
                    </div>

                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 2: TIPO DE NEGOCIO                                       */}
              {/* ------------------------------------------------------------- */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: direction * 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {t.step2Title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {t.step2Sub}
                    </p>
                  </div>

                  {/* Archetype Option Cards (Sentence case text, no capitalize CSS) */}
                  <div className="space-y-2.5 pt-1">
                    {ARCHETYPES.map((arch) => {
                      const isSelected = selectedArchetype === arch.id;
                      const IconComponent = arch.icon;

                      return (
                        <div
                          key={arch.id}
                          onClick={() => handleSelectArchetype(arch)}
                          className={`
                            p-3.5 rounded-none cursor-pointer transition-all flex items-center space-x-3.5 border
                            ${isSelected
                              ? 'bg-indigo-50/80 border-indigo-600 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-2xs'
                            }
                          `}
                        >
                          <IconComponent 
                            className={`w-5 h-5 shrink-0 transition-colors ${
                              isSelected ? 'text-indigo-600' : 'text-slate-500'
                            }`} 
                            strokeWidth={1.8} 
                          />

                          <div>
                            <h3 className={`text-xs sm:text-sm font-semibold ${
                              isSelected ? 'text-indigo-950 font-bold' : 'text-slate-800'
                            }`}>
                              {t[arch.titleKey]}
                            </h3>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {t[arch.descKey]}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 3: DATOS DEL NEGOCIO                                     */}
              {/* ------------------------------------------------------------- */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: direction * 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {t.step3Title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {t.step3Sub}
                    </p>
                  </div>

                  {/* Form fields (Receipt footer message removed as requested) */}
                  <div className="space-y-3.5 pt-1">
                    
                    {/* Business Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.businessName}
                      </label>
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder={t.businessNamePlaceholder}
                        className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                    </div>

                    {/* Address & Phone in 2 cols */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {t.businessAddress}
                        </label>
                        <input
                          type="text"
                          value={businessAddress}
                          onChange={(e) => setBusinessAddress(e.target.value)}
                          placeholder={t.businessAddressPlaceholder}
                          className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {t.businessPhone}
                        </label>
                        <input
                          type="tel"
                          value={businessPhone}
                          onChange={(e) => setBusinessPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
                          placeholder={t.businessPhonePlaceholder}
                          maxLength={15}
                          className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* Tax ID (RFC/RUT) & Tax Rate */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {t.businessTaxId}
                        </label>
                        <input
                          type="text"
                          value={businessTaxId}
                          onChange={(e) => {
                            setErrorMessage('');
                            setBusinessTaxId(e.target.value);
                          }}
                          placeholder={t.businessTaxIdPlaceholder}
                          className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {t.defaultTaxRate}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={taxRate}
                          onChange={(e) => setTaxRate(e.target.value)}
                          placeholder="16"
                          className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* Warning below Step 3 fields */}
                    {errorMessage && (
                      <motion.p 
                        initial={{ opacity: 0, y: -2 }} 
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs font-medium text-red-600 mt-2"
                      >
                        {errorMessage}
                      </motion.p>
                    )}

                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 4: CATEGORÍAS (5 SUGERIDAS)                              */}
              {/* ------------------------------------------------------------- */}
              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: direction * 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {t.step4Title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {t.step4Sub}
                    </p>
                  </div>

                  <div className="space-y-4 pt-1">
                    
                    {/* Add Category Form */}
                    <form onSubmit={handleAddCategory} className="flex gap-2">
                      <input
                        type="text"
                        value={newCatInput}
                        onChange={(e) => setNewCatInput(e.target.value)}
                        placeholder={t.newCategoryPlaceholder}
                        className="flex-1 h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCategory()}
                        className="h-10 px-4 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200 text-slate-800 font-semibold text-xs rounded-none shadow-2xs transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 active:bg-indigo-50/80 active:border-indigo-600 active:text-indigo-950"
                      >
                        <Plus className="w-4 h-4 text-slate-500" />
                        <span>{t.addCategoryBtn}</span>
                      </button>
                    </form>

                    {/* Active Categories Chip List */}
                    <div>
                      <div className="mb-2.5">
                        <span className="text-xs font-semibold text-slate-500">
                          {categories.length} {activeLanguage === 'es' ? 'categorías activas' : 'active categories'}
                        </span>
                      </div>

                      {/* Clean flat chips with white background and subtle border */}
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 rounded-none shadow-2xs transition-colors"
                          >
                            <span>{cat}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(cat)}
                              className="text-slate-400 hover:text-rose-600 p-0.5 transition-colors cursor-pointer"
                              title="Eliminar categoría"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 5: CUENTA DE ADMINISTRADOR CON CONFIRMAR CONTRASEÑA      */}
              {/* ------------------------------------------------------------- */}
              {step === 5 && (
                <motion.div
                  key="step5"
                  initial={{ opacity: 0, x: direction * 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {t.step5Title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {t.step5Sub}
                    </p>
                  </div>

                  {/* Clean Form without prefilled values */}
                  <div className="space-y-3 pt-1">
                    
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.adminName}
                      </label>
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder={t.adminNamePlaceholder}
                        className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.adminEmail}
                      </label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder={t.adminEmailPlaceholder}
                        className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.adminPassword}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full h-10 px-3 pr-10 bg-white hover:border-slate-300 focus:bg-white text-xs font-bold text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {t.adminPasswordSub}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.confirmPassword}
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => {
                            setErrorMessage('');
                            setConfirmPassword(e.target.value);
                          }}
                          placeholder="••••••••"
                          className="w-full h-10 px-3 pr-10 bg-white hover:border-slate-300 focus:bg-white text-xs font-bold text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Warning below Confirm Password */}
                    {errorMessage && (
                      <motion.p 
                        initial={{ opacity: 0, y: -2 }} 
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs font-medium text-red-600 mt-2"
                      >
                        {errorMessage}
                      </motion.p>
                    )}

                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          ) : (
            /* ========================================================================= */
            /* LOGIN SCREEN WHEN APP IS ALREADY CONFIGURED                               */
            /* ========================================================================= */
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {t.loginTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  {t.loginSub}
                </p>
              </div>

              <div className="space-y-4 pt-1">
                {loginError && (
                  <p className="text-xs font-medium text-red-600 text-center">
                    {loginError}
                  </p>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {t.adminEmail}
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        autoFocus
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginError('');
                          setLoginEmail(e.target.value);
                        }}
                        placeholder="admin@comercio.com"
                        className="w-full h-10 pl-9 pr-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-medium text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {activeLanguage === 'es' ? 'Contraseña' : 'Password'}
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPass ? 'text' : 'password'}
                        required
                        value={loginPass}
                        onChange={(e) => {
                          setLoginError('');
                          setLoginPass(e.target.value);
                        }}
                        placeholder="••••••••"
                        className="w-full h-10 pl-9 pr-10 bg-white hover:border-slate-300 focus:bg-white text-xs font-bold text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass(!showLoginPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      >
                        {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-10 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-none shadow-xs transition-all cursor-pointer flex items-center justify-center space-x-2 active:scale-98"
                  >
                    <span>{t.loginButton}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>


              </div>
            </motion.div>
          )}
          </div>

          {/* ========================================================================= */}
          {/* WIZARD NAVIGATION BUTTONS (ELEVATED DIRECTLY BELOW FORM)                 */}
          {/* ========================================================================= */}
          {!isConfigured && (
            <div className="mt-5 pt-3 flex items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="h-10 px-2 text-slate-500 hover:text-slate-900 font-semibold text-xs transition-colors cursor-pointer flex items-center space-x-1.5 active:scale-98"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={handleNextStep}
                className="h-10 px-6 rounded-none bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all cursor-pointer flex items-center space-x-2 shadow-xs active:scale-98 ml-auto"
              >
                <span>{step === 5 ? t.completeSetup : t.nextBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
