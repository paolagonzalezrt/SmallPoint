import React, { useState, useMemo, useEffect, useRef } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  Search, ShoppingCart, User, Tag, Trash2, ArrowRight, CheckCircle2, Ticket, Printer, AlertTriangle, Coins, CreditCard, UserPlus, X, Clock, RotateCcw, Wallet, Package
} from 'lucide-react';
import { motion } from 'motion/react';
import { Product, Customer } from '../types';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

export const POSView: React.FC<{ setActiveTab: (tab: string) => void }> = ({ setActiveTab }) => {
  const { 
    products, 
    customers, 
    cart, 
    selectedCustomer, 
    appliedCoupon, 
    currentShift,
    businessConfig, 
    activeLanguage,
    addToCart, 
    removeFromCart, 
    updateCartQuantity, 
    clearCart, 
    setSelectedCustomer, 
    applyPromoCode, 
    removePromoCode,
    processCheckout,
    addCustomer,
    pausedSales,
    pauseCurrentSale,
    resumeSale,
    deletePausedSale
  } = usePos();

  const t = translations[activeLanguage];

  // Search & Categories State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Customer search & dropdown states
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  // New Customer Modal State
  const [isNewCustomerModalOpen, setIsNewCustomerModalOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerTaxId, setNewCustomerTaxId] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerError, setNewCustomerError] = useState('');
  
  // Paused sales states
  const [isPausedSalesModalOpen, setIsPausedSalesModalOpen] = useState(false);
  const [isPauseConfirmModalOpen, setIsPauseConfirmModalOpen] = useState(false);
  const [pauseNotesInput, setPauseNotesInput] = useState('');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Checkout Modal State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'efectivo' | 'tarjeta'>('efectivo');
  const [receivedAmount, setReceivedAmount] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [emptyCartWarning, setEmptyCartWarning] = useState<string | null>(null);

  // Post-checkout Receipt State
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);

  // Active categories list
  const categories = useMemo(() => {
    const list = new Set(products.map(p => p.category));
    return ['ALL', ...Array.from(list)];
  }, [products]);

  // Filter products based on search query, barcode, and selected category
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        p.name.toLowerCase().includes(query) || 
        p.category.toLowerCase().includes(query) || 
        p.barcode.includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // Cart calculations
  const cartSubtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + (item.product.salePrice * item.quantity), 0);
  }, [cart]);

  const cartDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === 'percent') {
      return parseFloat(((cartSubtotal * appliedCoupon.value) / 100).toFixed(2));
    }
    return Math.min(appliedCoupon.value, cartSubtotal);
  }, [appliedCoupon, cartSubtotal]);

  const cartTax = useMemo(() => {
    const rate = (businessConfig.taxRate || 0) / 100;
    const isIncluded = businessConfig.taxIncluded ?? true;
    const netBeforeTax = Math.max(0, cartSubtotal - cartDiscount);
    if (isIncluded) {
      return parseFloat(((netBeforeTax * rate) / (1 + rate)).toFixed(2));
    } else {
      return parseFloat((netBeforeTax * rate).toFixed(2));
    }
  }, [cartSubtotal, cartDiscount, businessConfig.taxRate, businessConfig.taxIncluded]);

  const cartTotal = useMemo(() => {
    const isIncluded = businessConfig.taxIncluded ?? true;
    const netBeforeTax = Math.max(0, cartSubtotal - cartDiscount);
    if (isIncluded) {
      return parseFloat(netBeforeTax.toFixed(2));
    } else {
      return parseFloat((netBeforeTax + cartTax).toFixed(2));
    }
  }, [cartSubtotal, cartDiscount, cartTax, businessConfig.taxIncluded]);

  // Calculated change
  const changeToGive = useMemo(() => {
    if (paymentMethod !== 'efectivo') return 0;
    const received = parseFloat(receivedAmount) || 0;
    return Math.max(0, parseFloat((received - cartTotal).toFixed(2)));
  }, [receivedAmount, cartTotal, paymentMethod]);

  // Handlers
  const handleApplyCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');

    if (!couponInput) return;

    const res = applyPromoCode(couponInput, cartSubtotal);
    if (res.success) {
      setCouponSuccess(t[res.messageKey as keyof typeof t] || 'Cupón aplicado');
      setCouponInput('');
    } else {
      if (res.messageKey === 'minPurchaseNotMet' && res.minPurchase) {
        setCouponError(
          activeLanguage === 'es'
            ? `Requiere compra mínima de ${businessConfig.currency}${res.minPurchase.toFixed(2)}`
            : `Requires minimum purchase of ${businessConfig.currency}${res.minPurchase.toFixed(2)}`
        );
      } else {
        setCouponError(t[res.messageKey as keyof typeof t] || 'Cupón inválido');
      }
    }
  };

  const handlePauseSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setIsPauseConfirmModalOpen(false);
      setEmptyCartWarning(
        activeLanguage === 'es'
          ? 'Debe agregar al menos un producto para pausar la venta.'
          : 'You must have items in the cart to pause the sale.'
      );
      return;
    }
    pauseCurrentSale(pauseNotesInput.trim());
    setPauseNotesInput('');
    setIsPauseConfirmModalOpen(false);
  };

  const handleOpenPauseModal = () => {
    if (cart.length === 0) {
      setEmptyCartWarning(
        activeLanguage === 'es'
          ? 'Debe agregar al menos un producto para pausar la venta.'
          : 'You must have items in the cart to pause the sale.'
      );
      return;
    }
    setPauseNotesInput('');
    setIsPauseConfirmModalOpen(true);
  };

  const handleOpenCheckout = () => {
    if (cart.length === 0) {
      setEmptyCartWarning(
        activeLanguage === 'es'
          ? 'Agregue productos al carrito antes de procesar el pago.'
          : 'Please add products to cart before processing payment.'
      );
      return;
    }
    setReceivedAmount(cartTotal.toString());
    setPaymentMethod('efectivo');
    setCheckoutError('');
    setIsCheckoutOpen(true);
  };

  const handleProcessCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (cart.length === 0) {
      setCheckoutError(activeLanguage === 'es' ? 'El carrito está vacío. Agregue productos antes de cobrar.' : 'The cart is empty. Please add items before checkout.');
      return;
    }

    const received = parseFloat(receivedAmount);
    if (paymentMethod === 'efectivo' && (isNaN(received) || received < cartTotal)) {
      setCheckoutError(activeLanguage === 'es' ? 'El importe recibido debe ser mayor o igual al total de la venta.' : 'Received amount must be greater or equal to total.');
      return;
    }

    // Process sale
    const processedSale = processCheckout(paymentMethod, paymentMethod === 'efectivo' ? received : cartTotal);
    if (processedSale) {
      setLastSale(processedSale);
      setIsCheckoutOpen(false);
      setReceivedAmount('');
      // Open thermal ticket simulation
      setIsReceiptOpen(true);
    } else {
      setCheckoutError(activeLanguage === 'es' ? 'Error al procesar la venta. Verifique los datos.' : 'Error processing checkout. Please check values.');
    }
  };

  // Customer filtering & clicking outside detection
  const filteredSearchCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return [];
    const q = customerSearchQuery.toLowerCase().trim();
    return customers.filter(c => 
      c.name.toLowerCase().includes(q) || 
      c.taxId.toLowerCase().includes(q) || 
      (c.phone && c.phone.includes(q)) || 
      (c.email && c.email.toLowerCase().includes(q))
    );
  }, [customers, customerSearchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (customerSearchRef.current && !customerSearchRef.current.contains(event.target as Node)) {
        setIsCustomerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenNewCustomerModal = () => {
    setNewCustomerName('');
    setNewCustomerTaxId('');
    setNewCustomerEmail('');
    setNewCustomerPhone('');
    setNewCustomerError('');
    setIsNewCustomerModalOpen(true);
  };

  const handleCreateCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNewCustomerError('');

    if (!newCustomerName) {
      setNewCustomerError(t.requiredFields);
      return;
    }

    try {
      const newCust = addCustomer({
        name: newCustomerName,
        taxId: newCustomerTaxId || '-',
        email: newCustomerEmail,
        phone: newCustomerPhone
      });
      setSelectedCustomer(newCust);
      setIsNewCustomerModalOpen(false);
    } catch (err) {
      console.error(err);
      setNewCustomerError(activeLanguage === 'es' ? 'Error al crear el cliente.' : 'Error creating customer.');
    }
  };

  // Mock Thermal Printer notification
  const [printSuccessMsg, setPrintSuccessMsg] = useState('');
  const handlePrintMock = () => {
    setPrintSuccessMsg(activeLanguage === 'es' ? 'Simulando impresión' : 'Simulating print...');
    setTimeout(() => {
      setPrintSuccessMsg('');
    }, 3000);
  };

  // If register shift is NOT open, block terminal access with clean centered screen
  if (!currentShift) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-50/50 h-full w-full">
        <div className="flex flex-col items-center max-w-md space-y-4">
          <p className="text-sm font-semibold text-slate-700">
            {activeLanguage === 'es'
              ? 'Debe abrir un turno de caja antes de realizar ventas.'
              : 'You must open a cash shift before processing sales.'}
          </p>
          <button
            onClick={() => setActiveTab('shift')}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-full transition-all cursor-pointer shadow-md shadow-indigo-100 flex items-center space-x-2 active:scale-98"
          >
            <span>{activeLanguage === 'es' ? 'Ir a caja y turno' : 'Go to cash register & shift'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden bg-slate-50/50 p-4 md:p-6 gap-4 md:gap-5">
      
      {/* 1. Catálogo de Productos */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

        {/* Catalog Search & Filters Header */}
        <div className="space-y-3 shrink-0">
          
          {/* Search bar */}
          <div className="relative flex items-center h-[34px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeLanguage === 'es' ? 'Buscar producto...' : 'Search product...'}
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

          {/* Categories Quick Filter */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`
                  h-[34px] px-3.5 text-xs font-semibold rounded-none whitespace-nowrap cursor-pointer transition-all flex items-center justify-center
                  ${selectedCategory === cat 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-[#f2f2f2] text-slate-700 hover:bg-[#eaeaea] hover:text-slate-900'
                  }
                `}
              >
                {cat === 'ALL' ? (activeLanguage === 'es' ? 'Todas las categorías' : 'All categories') : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Products Scroll Container with dedicated right padding to keep scrollbar separated from cart */}
        <div className={`flex-1 overflow-y-auto mt-4 pr-2 sm:pr-3 ${!currentShift ? 'opacity-40 pointer-events-none' : ''}`}>
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-neutral-400">
              <p className="text-sm font-medium">{t.noProducts}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2.5 content-start pb-4">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stock <= 0;
                const isLowStock = p.stock > 0 && p.stock <= p.minStock;

                return (
                  <div
                    key={p.id}
                    onClick={() => !isOutOfStock && addToCart(p)}
                    className={`
                      bg-white rounded-none border border-slate-100/90 shadow-xs flex flex-col justify-between transition-all select-none overflow-hidden group
                      ${isOutOfStock ? 'opacity-60 cursor-not-allowed' : 'hover:border-indigo-600/50 hover:shadow-md hover:shadow-indigo-950/5 cursor-pointer'}
                    `}
                  >
                    {/* Product Image Box (Square 1:1 Aspect Ratio) */}
                    <div className="relative w-full aspect-square bg-slate-100 overflow-hidden shrink-0">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-300">
                          <Package className="w-7 h-7 stroke-[1.25] text-slate-300" />
                        </div>
                      )}
                      {isOutOfStock && (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center">
                          <span className="text-[9px] font-bold text-white uppercase tracking-wider px-2 py-0.5 bg-red-600">
                            {activeLanguage === 'es' ? 'Agotado' : 'Out of stock'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Product Name, Code & Pricing */}
                    <div className="p-2 sm:p-2.5 flex-1 flex flex-col justify-between min-h-[54px]">
                      <div>
                        <h4 
                          className="text-[11px] font-bold text-neutral-800 tracking-tight truncate leading-tight"
                          title={p.name}
                        >
                          {p.name}
                        </h4>
                        <p className="text-[9px] text-neutral-400 mt-0.5 truncate">
                          {p.barcode}
                        </p>
                      </div>

                      {/* Price (Aligned right) */}
                      <div className="mt-1 pt-0.5 flex items-center justify-end text-right">
                        <span className="text-xs font-bold text-neutral-900">
                          {businessConfig.currency}{p.salePrice.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Carrito de Compras (Panel Lateral Derecho) */}
      <div className={`
        w-full md:w-96 bg-white border border-slate-100 flex flex-col justify-between shrink-0 overflow-hidden shadow-xs h-full
        ${!currentShift ? 'opacity-40 pointer-events-none' : ''}
      `}>
        
        {/* Cart Header (only shown when there are items: shows Número de artículos and Limpiar carrito) */}
        {cart.length > 0 && (
          <div className="p-4 border-b border-slate-100/60 flex items-center justify-between bg-white">
            <div className="text-xs font-semibold text-slate-700">
              <span>{activeLanguage === 'es' ? 'Número de artículos:' : 'Number of items:'}</span>{' '}
              <span className="font-bold text-indigo-700">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>
            <button
              type="button"
              onClick={clearCart}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer transition-colors"
            >
              {t.clearCart}
            </button>
          </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400 space-y-2">
              <ShoppingCart className="h-6 w-6 text-neutral-200" strokeWidth={2} />
              <p className="text-xs font-semibold">{t.cartEmpty}</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="flex items-center justify-between py-1 border-b border-neutral-50 pb-2.5">
                <div className="flex-1 min-w-0 pr-2">
                  <h5 className="text-xs font-bold text-neutral-700 truncate">
                    {item.product.name}
                  </h5>
                  <span className="text-[10px] text-neutral-400">
                    {businessConfig.currency}{item.product.salePrice.toFixed(2)} / u
                  </span>
                </div>

                {/* +/- controls */}
                <div className="flex items-center space-x-2">
                  <div className="flex items-center border border-neutral-200 rounded-none overflow-hidden bg-white">
                    <button
                      onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                      className="px-2 py-1 text-xs font-bold text-neutral-500 hover:bg-neutral-100 cursor-pointer rounded-none"
                    >
                      -
                    </button>
                    <span className="px-2.5 py-1 text-xs font-bold text-neutral-700 bg-white min-w-[28px] text-center rounded-none">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                      className="px-2 py-1 text-xs font-bold text-neutral-500 hover:bg-neutral-100 cursor-pointer rounded-none"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-1 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Customer & Coupon Association Block */}
        <div className="px-4 pt-3 pb-1 border-t border-neutral-100 space-y-2 bg-white" ref={customerSearchRef}>
          
          {/* Customer Selection */}
          <div>
            {selectedCustomer ? (
              <div className="flex items-center justify-between bg-indigo-50/60 border border-indigo-100/50 px-3 py-1.5 rounded-none min-h-[38px]">
                <div className="flex items-center space-x-2 min-w-0">
                  <User className="h-4 w-4 text-indigo-600 shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-xs font-bold text-indigo-900 truncate">
                      {selectedCustomer.name}
                    </p>
                    <p className="text-[10px] text-indigo-500 leading-none">
                      {selectedCustomer.taxId}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1 text-slate-400 hover:text-red-500 rounded-none transition-colors cursor-pointer shrink-0 ml-2"
                  title={t.unassociateCustomer}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={customerSearchQuery}
                      onChange={(e) => {
                        setCustomerSearchQuery(e.target.value);
                        setIsCustomerDropdownOpen(true);
                      }}
                      onFocus={() => setIsCustomerDropdownOpen(true)}
                      placeholder={activeLanguage === 'es' ? "Buscar cliente..." : "Search customer..."}
                      className="w-full pl-8.5 pr-8 py-1.5 bg-white border border-slate-200 rounded-none text-xs focus:outline-none outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    />
                    {customerSearchQuery && (
                      <button
                        onClick={() => setCustomerSearchQuery('')}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNewCustomerModal}
                    className="w-20 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-xs font-semibold rounded-none hover:bg-indigo-100 transition-all cursor-pointer active:scale-95 shrink-0 flex items-center justify-center"
                  >
                    {formatBtnText(activeLanguage === 'es' ? 'Nuevo' : 'New')}
                  </button>
                </div>

                {/* Autocomplete dropdown list */}
                {isCustomerDropdownOpen && customerSearchQuery.trim() !== '' && (
                  <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-none border border-slate-150 bg-white py-1 shadow-lg shadow-indigo-950/10">
                    {filteredSearchCustomers.length === 0 ? (
                      <div className="px-3 py-2 text-center text-xs text-slate-400">
                        {activeLanguage === 'es' ? 'No se encontraron resultados' : 'No results found'}
                      </div>
                    ) : (
                      filteredSearchCustomers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setCustomerSearchQuery('');
                            setIsCustomerDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex flex-col transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-slate-800">{c.name}</span>
                          <span className="text-[10px] text-slate-400">{c.taxId} {c.phone ? `• ${c.phone}` : ''}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Coupon Coupon Field */}
          <div>
            {appliedCoupon ? (
              <div className="space-y-1">
                <div className={`flex items-center justify-between border px-3 py-1.5 rounded-none min-h-[38px] ${
                  appliedCoupon.minPurchase && cartSubtotal < appliedCoupon.minPurchase 
                    ? 'bg-amber-50/70 border-amber-200' 
                    : 'bg-green-50/50 border-green-100'
                }`}>
                  <div className="flex items-center space-x-2 overflow-hidden min-w-0">
                    <Tag className={`h-4 w-4 shrink-0 ${
                      appliedCoupon.minPurchase && cartSubtotal < appliedCoupon.minPurchase 
                        ? 'text-amber-600' 
                        : 'text-green-600'
                    }`} />
                    <div className="text-left min-w-0">
                      <span className={`text-xs font-bold truncate block ${
                        appliedCoupon.minPurchase && cartSubtotal < appliedCoupon.minPurchase 
                          ? 'text-amber-800' 
                          : 'text-green-700'
                      }`}>
                        {appliedCoupon.code} (-{appliedCoupon.type === 'percent' ? `${appliedCoupon.value}%` : `${businessConfig.currency}${appliedCoupon.value}`})
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={removePromoCode}
                    className="p-1 text-slate-400 hover:text-red-500 rounded-none transition-colors cursor-pointer shrink-0 ml-2"
                    title={activeLanguage === 'es' ? "Quitar cupón" : "Remove coupon"}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {appliedCoupon.minPurchase && cartSubtotal < appliedCoupon.minPurchase && (
                  <p className="text-[10px] text-amber-700 font-semibold px-1">
                    {activeLanguage === 'es' 
                      ? `Inactivo: requiere min. ${businessConfig.currency}${appliedCoupon.minPurchase.toFixed(2)}` 
                      : `Inactive: requires min. ${businessConfig.currency}${appliedCoupon.minPurchase.toFixed(2)}`}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleApplyCouponSubmit} className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Ticket className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    placeholder={t.couponCode}
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="w-full pl-8.5 pr-3 py-1.5 bg-white border border-slate-200 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                </div>
                <button
                  type="submit"
                  className="w-20 py-1.5 bg-indigo-600 border border-indigo-700/60 text-white text-xs font-semibold rounded-none hover:bg-indigo-700 transition-all cursor-pointer active:scale-95 shrink-0 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formatBtnText(t.applyCoupon)}
                </button>
              </form>
            )}
            {couponError && <p className="text-[10px] text-red-500 font-semibold mt-1">{couponError}</p>}
            {couponSuccess && <p className="text-[10px] text-green-600 font-semibold mt-1">{couponSuccess}</p>}
          </div>
        </div>

        {/* Checkout Summary Block */}
        <div className="px-4 pt-1.5 pb-3 bg-white space-y-1.5">
          <div className="flex justify-between text-xs text-neutral-500 font-semibold">
            <span>{t.subtotal}</span>
            <span>{businessConfig.currency}{cartSubtotal.toFixed(2)}</span>
          </div>

          {cartDiscount > 0 && (
            <div className="flex justify-between text-xs text-green-600 font-semibold">
              <span>{t.discount}</span>
              <span>-{businessConfig.currency}{cartDiscount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-xs text-neutral-400">
            <span>{t.tax} ({businessConfig.taxRate}%)</span>
            <span>{businessConfig.currency}{cartTax.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-base font-bold text-neutral-800 pt-1">
            <span>{t.total}</span>
            <span>{businessConfig.currency}{cartTotal.toFixed(2)}</span>
          </div>

          {/* Action Row: Checkout Button (Full width, rounded-none) */}
          <div className="space-y-2 mt-2">
            <button
              type="button"
              onClick={handleOpenCheckout}
              className="w-full py-3 px-4 rounded-none text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 border bg-indigo-600 hover:bg-indigo-700 border-indigo-700/60"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>{formatBtnText(t.checkout)}</span>
            </button>

            {/* Secondary Actions: Pause Sale + Resume Sale on the same line */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleOpenPauseModal}
                className="py-2 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-none flex items-center justify-center transition-all active:scale-98 cursor-pointer text-xs font-semibold"
              >
                <span className="truncate">{formatBtnText(t.holdSale)}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPausedSalesModalOpen(true)}
                className="relative py-2 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-none flex items-center justify-center transition-all active:scale-98 cursor-pointer text-xs font-semibold"
              >
                <span className="truncate">{formatBtnText(t.resumeSale)}</span>
                {pausedSales.length > 0 && (
                  <span
                    title={`${pausedSales.length} ${activeLanguage === 'es' ? 'ventas en espera' : 'sales on hold'}`}
                    className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#ff2d55] pointer-events-none shadow-xs"
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CHECKOUT MODAL (Strictly Styled POS Style Modal) */}
      <Modal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        title={t.checkoutModalTitle}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleProcessCheckoutSubmit} className="space-y-4">
          {checkoutError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {checkoutError}
            </div>
          )}

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
              {t.paymentMethod}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'efectivo', label: t.cash, icon: Coins },
                { id: 'tarjeta', label: t.card, icon: CreditCard }
              ].map((m) => {
                const Icon = m.icon;
                const isSel = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`
                      p-3 rounded-none border flex flex-col items-center justify-center text-center cursor-pointer transition-all
                      ${isSel 
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 font-extrabold shadow-xs' 
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }
                    `}
                  >
                    <Icon className="h-5 w-5 mb-1 text-neutral-600" />
                    <span className="text-xs font-semibold">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Total a cobrar */}
          <div className="flex justify-between items-center px-1 py-1">
            <span className="text-xs text-neutral-600 font-semibold">{activeLanguage === 'es' ? 'Total a cobrar' : 'Total due'}</span>
            <span className="text-lg font-extrabold text-neutral-900">
              {businessConfig.currency}{cartTotal.toFixed(2)}
            </span>
          </div>

          {/* 2. Importe recibido y 3. Cambio a entregar (para pago en efectivo) */}
          {paymentMethod === 'efectivo' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">
                  {t.receivedAmount}
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min={cartTotal}
                  placeholder="0.00"
                  value={receivedAmount}
                  onChange={(e) => setReceivedAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-200 bg-slate-50 rounded-none text-sm font-bold text-neutral-800 text-right focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* 3. Cambio a entregar */}
              <div className="flex justify-between items-center py-1 px-0.5">
                <span className="text-xs text-neutral-600 font-semibold">{t.changeAmount}</span>
                <span className="text-base font-extrabold text-neutral-800">
                  {businessConfig.currency}{changeToGive.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.completeSale)}
          </button>
        </form>
      </Modal>

      {/* 4. THERMAL RECEIPT PRINTER SIMULATOR MODAL */}
      <Modal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        title={t.ticketTitle}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          
          {/* Print Success Alert Box */}
          <div className="bg-green-50 border border-green-100 text-green-800 p-3.5 rounded-none flex items-center space-x-2.5">
            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
            <div className="text-xs">
              <p className="font-bold">{t.saleCompletedMsg}</p>
              <p className="text-[10px] text-green-600 mt-0.5">Comprobante generado: {lastSale?.ticketNumber}</p>
            </div>
          </div>

          {/* THERMAL SIMULATED ROLL */}
          <div className="bg-neutral-100 p-4 rounded-none flex justify-center border border-neutral-200">
            <div className="bg-white text-black font-mono text-[11px] p-6 shadow-sm w-full max-w-[300px] border border-neutral-200 rounded-none">
              
              {/* Receipt Header */}
              <div className="text-center space-y-1 pb-4 border-b border-dashed border-neutral-300">
                <h4 className="font-extrabold text-xs uppercase tracking-tight text-neutral-800 leading-tight">
                  {businessConfig.name}
                </h4>
                {businessConfig.taxId && (
                  <p className="text-[9px] text-neutral-500">RFC/ID: {businessConfig.taxId}</p>
                )}
                {businessConfig.address && (
                  <p className="text-[9px] text-neutral-500">{businessConfig.address}</p>
                )}
                {businessConfig.phone && (
                  <p className="text-[9px] text-neutral-500">TEL: {businessConfig.phone}</p>
                )}
              </div>

              {/* Invoice Metadata */}
              <div className="py-3 border-b border-dashed border-neutral-300 space-y-1 text-[10px] text-neutral-500">
                <div className="flex justify-between">
                  <span>Ticket:</span>
                  <span className="font-bold text-neutral-800">{lastSale?.ticketNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fecha:</span>
                  <span>{lastSale ? new Date(lastSale.createdAt).toLocaleString() : ''}</span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span>Cajero:</span>
                  <span className="text-right text-neutral-800 font-medium break-words flex-1">{lastSale?.cashierName}</span>
                </div>
                {lastSale?.customerName && (
                  <div className="flex justify-between items-start gap-2 text-neutral-800 font-bold border-t border-neutral-100 pt-1 mt-1">
                    <span>Cliente:</span>
                    <span className="text-right break-words flex-1">{lastSale.customerName}</span>
                  </div>
                )}
              </div>

              {/* Purchased Items List */}
              <div className="py-3 border-b border-dashed border-neutral-300 space-y-2">
                {lastSale?.items.map((item: any) => (
                  <div key={item.id} className="space-y-0.5 text-neutral-700">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-bold text-left break-words flex-1">{item.name}</span>
                      <span className="shrink-0 font-bold">{businessConfig.currency}{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                    <div className="text-[9px] text-neutral-400">
                      {item.quantity} x {businessConfig.currency}{item.price.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Subtotal, discounts, total */}
              <div className="py-3 space-y-1.5 text-[10px] border-b border-dashed border-neutral-300">
                <div className="flex justify-between text-neutral-500">
                  <span>SUBTOTAL:</span>
                  <span>{businessConfig.currency}{lastSale?.subtotal.toFixed(2)}</span>
                </div>

                {lastSale?.discount > 0 && (
                  <div className="flex justify-between text-neutral-600 font-bold">
                    <span>DESCUENTO:</span>
                    <span>-{businessConfig.currency}{lastSale.discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-neutral-400 text-[9px]">
                  <span>{businessConfig.taxIncluded ?? true ? 'I.V.A. INCLUIDO' : 'I.V.A.'} ({businessConfig.taxRate}%):</span>
                  <span>{businessConfig.currency}{lastSale?.tax.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-xs font-extrabold text-neutral-900 border-t border-neutral-150 pt-1.5">
                  <span>TOTAL NETO:</span>
                  <span>{businessConfig.currency}{lastSale?.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Methods details */}
              <div className="py-3 text-[10px] space-y-1 text-neutral-500 border-b border-dashed border-neutral-300">
                <div className="flex justify-between">
                  <span>Método de pago:</span>
                  <span className="font-bold text-neutral-800">{lastSale?.paymentMethod ? formatBtnText(lastSale.paymentMethod) : ''}</span>
                </div>
                {lastSale?.paymentMethod === 'efectivo' && (
                  <>
                    <div className="flex justify-between">
                      <span>RECIBIDO:</span>
                      <span>{businessConfig.currency}{lastSale.amountReceived.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-neutral-800 font-bold">
                      <span>CAMBIO:</span>
                      <span>{businessConfig.currency}{lastSale.changeGiven.toFixed(2)}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Receipt Footer Msg */}
              <div className="text-center pt-4 space-y-1 text-[9px] text-neutral-400 uppercase">
                <p className="font-bold text-neutral-600">
                  {businessConfig.receiptMessage || t.thanksForBuying}
                </p>
                <p>No se aceptan devoluciones sin ticket</p>
                <p>Conserve su comprobante</p>
              </div>

            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-2 pt-1">
            {printSuccessMsg && (
              <p className="text-[10px] text-center text-neutral-500 font-medium animate-pulse">
                {printSuccessMsg}
              </p>
            )}
            <button
              onClick={handlePrintMock}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer active:scale-98"
            >
              {formatBtnText(t.printTicket)}
            </button>
          </div>
        </div>
      </Modal>

      {/* New Customer Modal */}
      <Modal
        isOpen={isNewCustomerModalOpen}
        onClose={() => setIsNewCustomerModalOpen(false)}
        title={t.newCustomer}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateCustomerSubmit} className="space-y-4">
          {newCustomerError && (
            <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-none text-xs font-semibold">
              {newCustomerError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              placeholder="e.g. Juan Pérez"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Correo electrónico
            </label>
            <input
              type="email"
              value={newCustomerEmail}
              onChange={(e) => setNewCustomerEmail(e.target.value)}
              placeholder="e.g. juan@ejemplo.com"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="e.g. 5512345678"
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Identificación fiscal
              </label>
              <input
                type="text"
                value={newCustomerTaxId}
                onChange={(e) => setNewCustomerTaxId(e.target.value)}
                placeholder="e.g. ABC123456XYZ"
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all shadow-xs cursor-pointer active:scale-98"
          >
            {formatBtnText(t.saveCustomer)}
          </button>
        </form>
      </Modal>

      {/* PAUSE SALE CONFIRMATION MODAL */}
      <Modal
        isOpen={isPauseConfirmModalOpen}
        onClose={() => setIsPauseConfirmModalOpen(false)}
        title={t.holdSale}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handlePauseSaleSubmit} className="space-y-4">
          <p className="text-xs text-neutral-400 leading-normal">
            {activeLanguage === 'es' 
              ? 'Asigne una nota o referencia a esta venta para identificarla fácilmente cuando decida recuperarla.' 
              : 'Assign a note or reference to this sale to identify it easily when you resume it.'}
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {activeLanguage === 'es' ? 'Referencia / Notas' : 'Reference / Notes'}
            </label>
            <input
              type="text"
              required
              value={pauseNotesInput}
              onChange={(e) => setPauseNotesInput(e.target.value)}
              placeholder={activeLanguage === 'es' ? 'Ej. Mesa 4, Cliente Juan, Para llevar...' : 'e.g. Table 4, Customer John, To-go...'}
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm text-slate-850 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer mt-2 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(activeLanguage === 'es' ? 'Poner en pausa' : 'Hold sale')}
          </button>
        </form>
      </Modal>

      {/* PAUSED SALES LIST MODAL */}
      <Modal
        isOpen={isPausedSalesModalOpen}
        onClose={() => setIsPausedSalesModalOpen(false)}
        title={t.pausedSalesTitle || 'Ventas en Espera'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 pt-1">
          <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
            {pausedSales.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 font-semibold bg-slate-50 rounded-none border border-dashed border-slate-200">
                {activeLanguage === 'es' ? 'No hay ventas en espera.' : 'No on-hold sales.'}
              </div>
            ) : (
              pausedSales.map((ps) => (
                <div key={ps.id} className="p-4 bg-slate-50/50 hover:bg-slate-100/30 rounded-none border border-slate-100 flex flex-col justify-between gap-3 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="text-left">
                      <p className="text-xs font-bold text-slate-800">
                        {ps.notes || (activeLanguage === 'es' ? 'Venta sin nota' : 'Untitled Sale')}
                      </p>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        {new Date(ps.createdAt).toLocaleString()}
                      </p>
                      {ps.selectedCustomer && (
                        <p className="text-xs text-indigo-600 font-medium mt-1">
                          Cliente: {ps.selectedCustomer.name}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-slate-800">
                        {businessConfig.currency}{ps.cart.reduce((acc, curr) => acc + (curr.product.salePrice * curr.quantity), 0).toFixed(2)}
                      </span>
                      {(() => {
                        const totalQty = ps.cart.reduce((acc, curr) => acc + curr.quantity, 0);
                        return (
                          <p className="text-xs text-slate-500 font-medium mt-1">
                            {totalQty} {activeLanguage === 'es' ? (totalQty === 1 ? 'artículo' : 'artículos') : (totalQty === 1 ? 'item' : 'items')}
                          </p>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        resumeSale(ps.id);
                        setIsPausedSalesModalOpen(false);
                      }}
                      className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded-none flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs"
                    >
                      <span>{formatBtnText(activeLanguage === 'es' ? 'Recuperar' : 'Resume')}</span>
                    </button>
                    <button
                      onClick={() => deletePausedSale(ps.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-none transition-colors cursor-pointer flex items-center justify-center"
                      title={activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* 6. MODAL ADVERTENCIA CARRITO VACÍO */}
      <Modal
        isOpen={!!emptyCartWarning}
        onClose={() => setEmptyCartWarning(null)}
        title={activeLanguage === 'es' ? 'Carrito vacío' : 'Empty Cart'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-5">
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {emptyCartWarning}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setEmptyCartWarning(null)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer flex items-center justify-center active:scale-98"
            >
              <span>{formatBtnText(activeLanguage === 'es' ? 'Entendido' : 'Got it')}</span>
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
