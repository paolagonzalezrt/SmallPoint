import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  User, BusinessConfig, Product, KardexMovement, Customer, Coupon, Shift, Sale, SaleItem, PaymentMethod, Language, KardexType, CashTransaction, PausedSale
} from '../types';

interface PosContextType {
  isConfigured: boolean;
  isLoading: boolean;
  currentUser: User | null;
  isLocked: boolean;
  activeLanguage: Language;
  businessConfig: BusinessConfig;
  categories: string[];
  users: User[];
  products: Product[];
  kardexMovements: KardexMovement[];
  customers: Customer[];
  coupons: Coupon[];
  shifts: Shift[];
  sales: Sale[];
  currentShift: Shift | null;
  cart: { product: Product; quantity: number }[];
  selectedCustomer: Customer | null;
  appliedCoupon: Coupon | null;
  cashTransactions: CashTransaction[];
  pausedSales: PausedSale[];

  // Actions
  completeOnboarding: (config: BusinessConfig, adminUser: User, customCategories: string[], archetypeId: string) => Promise<void>;
  loginUser: (email: string, pass: string) => boolean;
  logoutUser: () => void;
  lockScreen: () => void;
  unlockScreen: (pin: string) => boolean;
  setLanguage: (lang: Language) => void;
  updateBusinessConfig: (config: BusinessConfig) => void;

  // Category Actions
  addCategory: (name: string) => boolean;
  updateCategory: (oldName: string, newName: string) => void;
  deleteCategory: (name: string) => void;

  // User Actions
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;

  // Product Actions
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, type: KardexType, quantity: number, reason: string) => void;
  importProducts: (products: Omit<Product, 'id'>[]) => { added: number; updated: number };

  // Customer Actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (customer: Customer) => void;
  deleteCustomer: (id: string) => void;

  // Coupon Actions
  addCoupon: (coupon: Omit<Coupon, 'id'>) => void;
  updateCoupon: (coupon: Coupon) => void;
  deleteCoupon: (id: string) => void;

  // Shift Actions
  openRegisterShift: (initialCash: number) => void;
  closeRegisterShift: (finalCashPhysical: number) => { difference: number; expected: number };

  // Cart Actions
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setSelectedCustomer: (customer: Customer | null) => void;
  applyPromoCode: (code: string, currentSubtotal?: number) => { success: boolean; messageKey: string; minPurchase?: number };
  removePromoCode: () => void;

  // Checkout Actions
  processCheckout: (paymentMethod: PaymentMethod, amountReceived: number) => Sale | null;

  // Cash-in / Cash-out & Paused Sales
  addCashTransaction: (type: 'in' | 'out', amount: number, reason: string) => void;
  pauseCurrentSale: (notes: string) => void;
  resumeSale: (id: string) => void;
  deletePausedSale: (id: string) => void;

  // Reset & Reconfigure
  resetDatabase: () => void;
  restartOnboarding: () => void;
}

const PosContext = createContext<PosContextType | undefined>(undefined);

// ─── Helpers ────────────────────────────────────────────────
const uid = () => Math.random().toString(36).substr(2, 9);

const hasElectron = (): boolean =>
  typeof window !== 'undefined' && !!(window as any).electron?.db;

const edb = (): any => (window as any).electron.db;

// ─── Provider ───────────────────────────────────────────────
export const PosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

  // ── State (pure React — SQLite is the source of truth) ──
  const [isLoading, setIsLoading]         = useState(true);
  const [isConfigured, setIsConfigured]   = useState(false);
  const [currentUser, setCurrentUser]     = useState<User | null>(null);
  const [isLocked, setIsLocked]           = useState(false);
  const [activeLanguage, setActiveLanguage] = useState<Language>('es');

  const [businessConfig, setBusinessConfig] = useState<BusinessConfig>({
    name: 'Mi Negocio',
    currency: '$',
    taxRate: 16,
    taxIncluded: true
  });

  const [categories, setCategories]           = useState<string[]>([]);
  const [users, setUsers]                     = useState<User[]>([]);
  const [products, setProducts]               = useState<Product[]>([]);
  const [kardexMovements, setKardexMovements] = useState<KardexMovement[]>([]);
  const [customers, setCustomers]             = useState<Customer[]>([]);
  const [coupons, setCoupons]                 = useState<Coupon[]>([]);
  const [shifts, setShifts]                   = useState<Shift[]>([]);
  const [sales, setSales]                     = useState<Sale[]>([]);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);
  const [pausedSales, setPausedSales]         = useState<PausedSale[]>([]);

  // Cart — transient, not persisted
  const [cart, setCart]                         = useState<{ product: Product; quantity: number }[]>([]);
  const [selectedCustomer, setSelectedCustomerState] = useState<Customer | null>(null);
  const [appliedCoupon, setAppliedCoupon]       = useState<Coupon | null>(null);

  const currentShift = useMemo(() => {
    if (!currentUser) return null;
    return shifts.find(s => s.isActive && s.openedBy === currentUser.id) || null;
  }, [shifts, currentUser]);

  // ── Load all data from SQLite on mount ──────────────────
  const loadFromDb = useCallback(async () => {
    if (!hasElectron()) { setIsLoading(false); return; }
    try {
      const [config, dbUsers, dbCats, dbProds, dbKardex, dbCusts, dbCoupons, dbShifts, dbSales, dbCash, dbPaused] = await Promise.all([
        edb().getBusinessConfig(),
        edb().getUsers(),
        edb().getCategories(),
        edb().getProducts(),
        edb().getKardexMovements(),
        edb().getCustomers(),
        edb().getCoupons(),
        edb().getShifts(),
        edb().getSales(),
        edb().getCashTransactions(),
        edb().getPausedSales(),
      ]);

      if (config) {
        setBusinessConfig({
          name: config.name,
          currency: config.currency,
          taxRate: config.taxRate,
          taxIncluded: config.taxIncluded,
          address: config.address,
          phone: config.phone,
          taxId: config.taxId,
          receiptMessage: config.receiptMessage
        });
        setIsConfigured(config.isConfigured);
        setActiveLanguage((config.activeLanguage as Language) || 'es');
      }

      // Map users (DB returns raw rows with snake_case)
      const mappedUsers: User[] = (dbUsers || []).map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        password: u.password,
        role: u.role
      }));
      setUsers(mappedUsers);
      setCategories(dbCats || []);
      setProducts(dbProds || []);
      setKardexMovements(dbKardex || []);
      setCustomers(dbCusts || []);
      setCoupons(dbCoupons || []);

      // Map sales to include both timestamp and createdAt
      const mappedSales: Sale[] = (dbSales || []).map((s: any) => ({
        ...s,
        createdAt: s.timestamp,
        cashierId: s.userId,
        cashierName: s.userName,
        changeGiven: s.changeAmount
      }));
      setSales(mappedSales);
      setShifts(dbShifts || []);
      setCashTransactions(dbCash || []);
      setPausedSales((dbPaused || []).map((p: any) => ({
        ...p,
        cart: p.items || [],
        selectedCustomer: null,
        appliedCoupon: null,
        notes: p.notes || '',
        createdAt: p.pausedAt
      })));

    } catch (err) {
      console.error('Error loading from SQLite:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadFromDb(); }, [loadFromDb]);

  // ── Inactivity auto-lock ─────────────────────────────────
  useEffect(() => {
    if (!isConfigured || !currentUser || isLocked) return;
    let timeoutId: NodeJS.Timeout;
    const reset = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => setIsLocked(true), 10 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, reset));
    reset();
    return () => { clearTimeout(timeoutId); events.forEach(e => window.removeEventListener(e, reset)); };
  }, [isConfigured, currentUser, isLocked]);

  // ────────────────────────────────────────────────────────
  // ONBOARDING
  // ────────────────────────────────────────────────────────
  const completeOnboarding = async (
    config: BusinessConfig,
    adminUser: User,
    customCategories: string[],
    archetypeId: string
  ) => {
    const adminWithId: User = {
      ...adminUser,
      id: 'usr_admin_' + uid(),
      role: 'admin'
    };
    const cashierUser: User = {
      id: 'usr_cashier_' + uid(),
      name: 'Cajera Demo',
      email: 'cajera@demo.com',
      role: 'cashier',
      password: 'password'
    };
    const fullConfig = { ...config, isConfigured: true, activeLanguage };

    if (hasElectron()) {
      // 1. Reset DB completely
      await edb().resetAll();
      // 2. Save config
      await edb().saveBusinessConfig(fullConfig);
      // 3. Save users
      await edb().addUser(adminWithId);
      await edb().addUser(cashierUser);
      // 4. Seed categories
      for (const cat of customCategories) {
        await edb().addCategory(cat);
      }
      // 5. Seed demo data (products, customers, historical shifts & sales)
      await edb().seedDemoData(archetypeId, fullConfig);
      // 6. Open a fresh shift for the admin so POS is ready immediately
      const openShift = {
        id: 'shf_' + uid(),
        openedBy: adminWithId.id,
        openedByName: adminWithId.name,
        openedAt: new Date().toISOString(),
        closedAt: null,
        initialCash: 500,
        finalCashPhysical: null,
        totalSalesEfectivo: 0,
        totalSalesTarjeta: 0,
        totalSalesTransferencia: 0,
        cashInTotal: 0,
        cashOutTotal: 0,
        cashDifference: null,
        isActive: true
      };
      await edb().addShift(openShift);
      // 7. Reload everything from DB
      await loadFromDb();
    } else {
      // Fallback (no Electron): just set state
      setBusinessConfig(fullConfig);
      setUsers([adminWithId, cashierUser]);
      setCategories(customCategories);
      setIsConfigured(true);
    }

    setCurrentUser(adminWithId);
    setIsLocked(false);
  };

  // ────────────────────────────────────────────────────────
  // AUTH
  // ────────────────────────────────────────────────────────
  const loginUser = (email: string, pass: string): boolean => {
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
    if (found) { setCurrentUser(found); setIsLocked(false); return true; }
    return false;
  };

  const logoutUser = () => {
    setCurrentUser(null);
    setCart([]);
    setSelectedCustomerState(null);
    setAppliedCoupon(null);
  };

  const lockScreen  = () => setIsLocked(true);
  const unlockScreen = (pass: string): boolean => {
    if (currentUser && currentUser.password === pass) { setIsLocked(false); return true; }
    return false;
  };

  const setLanguage = (lang: Language) => {
    setActiveLanguage(lang);
    if (hasElectron()) {
      edb().saveBusinessConfig({ ...businessConfig, isConfigured, activeLanguage: lang });
    }
  };

  const updateBusinessConfig = (config: BusinessConfig) => {
    setBusinessConfig(config);
    if (hasElectron()) {
      edb().saveBusinessConfig({ ...config, isConfigured, activeLanguage });
    }
  };

  // ────────────────────────────────────────────────────────
  // CATEGORIES
  // ────────────────────────────────────────────────────────
  const addCategory = (name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed || categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) return false;
    setCategories(prev => [...prev, trimmed]);
    if (hasElectron()) edb().addCategory(trimmed);
    return true;
  };

  const updateCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || oldName === trimmed) return;
    setCategories(prev => prev.map(c => c === oldName ? trimmed : c));
    setProducts(prev => prev.map(p => p.category === oldName ? { ...p, category: trimmed } : p));
    if (hasElectron()) edb().updateCategory({ oldName, newName: trimmed });
  };

  const deleteCategory = (name: string) => {
    setCategories(prev => prev.filter(c => c !== name));
    setProducts(prev => prev.map(p => p.category === name ? { ...p, category: 'General' } : p));
    if (hasElectron()) edb().deleteCategory(name);
  };

  // ────────────────────────────────────────────────────────
  // USERS
  // ────────────────────────────────────────────────────────
  const addUser = (u: Omit<User, 'id'>) => {
    const newUser: User = { ...u, id: 'usr_' + uid() };
    setUsers(prev => [...prev, newUser]);
    if (hasElectron()) edb().addUser(newUser);
  };

  const updateUser = (u: User) => {
    setUsers(prev => prev.map(item => item.id === u.id ? u : item));
    if (currentUser && currentUser.id === u.id) setCurrentUser(u);
    if (hasElectron()) edb().updateUser(u);
  };

  const deleteUser = (id: string) => {
    if (currentUser && currentUser.id === id) return;
    setUsers(prev => prev.filter(item => item.id !== id));
    if (hasElectron()) edb().deleteUser(id);
  };

  // ────────────────────────────────────────────────────────
  // PRODUCTS
  // ────────────────────────────────────────────────────────
  const addProduct = (p: Omit<Product, 'id'>) => {
    const newId = 'prod_' + uid();
    const newProduct: Product = { ...p, id: newId };
    setProducts(prev => [...prev, newProduct]);
    if (hasElectron()) edb().addProduct(newProduct);

    if (p.stock > 0) {
      const kdx: KardexMovement = {
        id: 'kdx_' + uid(), productId: newId, productName: p.name,
        type: 'in', quantity: p.stock,
        reason: 'Registro inicial de producto', timestamp: new Date().toISOString()
      };
      setKardexMovements(prev => [kdx, ...prev]);
      if (hasElectron()) edb().addKardexMovement(kdx);
    }
  };

  const updateProduct = (p: Product) => {
    const existing = products.find(item => item.id === p.id);
    if (existing && existing.stock !== p.stock) {
      const stockDiff = p.stock - existing.stock;
      const kdx: KardexMovement = {
        id: 'kdx_' + uid(), productId: p.id, productName: p.name,
        type: stockDiff > 0 ? 'in' : 'out', quantity: Math.abs(stockDiff),
        reason: 'Edición manual de stock', timestamp: new Date().toISOString()
      };
      setKardexMovements(prev => [kdx, ...prev]);
      if (hasElectron()) edb().addKardexMovement(kdx);
    }
    setProducts(prev => prev.map(item => item.id === p.id ? p : item));
    if (hasElectron()) edb().updateProduct(p);
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(item => item.id !== id));
    setKardexMovements(prev => prev.filter(item => item.productId !== id));
    if (hasElectron()) edb().deleteProduct(id);
  };

  const adjustStock = (productId: string, type: KardexType, quantity: number, reason: string) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    let newStock = prod.stock;
    if (type === 'in')         newStock += quantity;
    else if (type === 'out')   newStock = Math.max(0, newStock - quantity);
    else if (type === 'adjustment') newStock = quantity;
    const diff = newStock - prod.stock;
    if (diff === 0) return;

    const updatedProd = { ...prod, stock: newStock };
    setProducts(prev => prev.map(item => item.id === productId ? updatedProd : item));
    if (hasElectron()) edb().updateProduct(updatedProd);

    const kdx: KardexMovement = {
      id: 'kdx_' + uid(), productId, productName: prod.name,
      type: diff > 0 ? 'in' : 'out', quantity: Math.abs(diff),
      reason, timestamp: new Date().toISOString()
    };
    setKardexMovements(prev => [kdx, ...prev]);
    if (hasElectron()) edb().addKardexMovement(kdx);

    setCart(prev => prev.map(item =>
      item.product.id === productId ? { ...item, product: updatedProd } : item
    ));
  };

  const importProducts = (productsToImport: Omit<Product, 'id'>[]): { added: number; updated: number } => {
    let addedCount = 0, updatedCount = 0;
    const newKardex: KardexMovement[] = [];
    const newCategoriesSet = new Set<string>(categories);

    setProducts(prevProducts => {
      let updatedList = [...prevProducts];

      productsToImport.forEach(item => {
        if (item.category?.trim()) newCategoriesSet.add(item.category.trim());
        const barcodeTrimmed = item.barcode?.trim() || '';
        const nameTrimmed = item.name?.trim() || '';
        let existingIndex = -1;
        if (barcodeTrimmed) existingIndex = updatedList.findIndex(p => p.barcode === barcodeTrimmed);
        if (existingIndex < 0 && nameTrimmed) existingIndex = updatedList.findIndex(p => p.name.toLowerCase() === nameTrimmed.toLowerCase());

        if (existingIndex >= 0) {
          const existing = updatedList[existingIndex];
          const stockDiff = item.stock - existing.stock;
          updatedList[existingIndex] = {
            ...existing,
            name: item.name || existing.name,
            description: item.description !== undefined ? item.description : existing.description,
            barcode: barcodeTrimmed || existing.barcode,
            category: item.category || existing.category,
            salePrice: item.salePrice >= 0 ? item.salePrice : existing.salePrice,
            costPrice: item.costPrice >= 0 ? item.costPrice : existing.costPrice,
            stock: item.stock >= 0 ? item.stock : existing.stock,
            minStock: item.minStock >= 0 ? item.minStock : existing.minStock
          };
          if (hasElectron()) edb().updateProduct(updatedList[existingIndex]);
          if (stockDiff !== 0) {
            const kdx: KardexMovement = {
              id: 'kdx_' + uid(), productId: existing.id, productName: item.name || existing.name,
              type: stockDiff > 0 ? 'in' : 'out', quantity: Math.abs(stockDiff),
              reason: 'Actualización por importación CSV', timestamp: new Date().toISOString()
            };
            newKardex.push(kdx);
            if (hasElectron()) edb().addKardexMovement(kdx);
          }
          updatedCount++;
        } else {
          const newId = 'prod_' + uid();
          const newProd: Product = {
            id: newId, name: item.name, description: item.description || '',
            barcode: barcodeTrimmed || Math.floor(100000 + Math.random() * 900000).toString(),
            category: item.category || 'General',
            salePrice: Math.max(0, item.salePrice || 0),
            costPrice: Math.max(0, item.costPrice || 0),
            stock: Math.max(0, item.stock || 0),
            minStock: Math.max(0, item.minStock || 5)
          };
          updatedList.push(newProd);
          if (hasElectron()) edb().addProduct(newProd);
          if (newProd.stock > 0) {
            const kdx: KardexMovement = {
              id: 'kdx_' + uid(), productId: newId, productName: newProd.name,
              type: 'in', quantity: newProd.stock,
              reason: 'Importación masiva desde CSV', timestamp: new Date().toISOString()
            };
            newKardex.push(kdx);
            if (hasElectron()) edb().addKardexMovement(kdx);
          }
          addedCount++;
        }
      });
      return updatedList;
    });

    if (newKardex.length > 0) setKardexMovements(prev => [...newKardex, ...prev]);
    setCategories(Array.from(newCategoriesSet));
    return { added: addedCount, updated: updatedCount };
  };

  // ────────────────────────────────────────────────────────
  // CUSTOMERS
  // ────────────────────────────────────────────────────────
  const addCustomer = (c: Omit<Customer, 'id' | 'createdAt'>): Customer => {
    const newCust: Customer = { ...c, id: 'cust_' + uid(), createdAt: new Date().toISOString() };
    setCustomers(prev => [newCust, ...prev]);
    if (hasElectron()) edb().addCustomer(newCust);
    return newCust;
  };

  const updateCustomer = (c: Customer) => {
    setCustomers(prev => prev.map(item => item.id === c.id ? c : item));
    if (selectedCustomer && selectedCustomer.id === c.id) setSelectedCustomerState(c);
    if (hasElectron()) edb().updateCustomer(c);
  };

  const deleteCustomer = (id: string) => {
    setCustomers(prev => prev.filter(item => item.id !== id));
    if (selectedCustomer && selectedCustomer.id === id) setSelectedCustomerState(null);
    if (hasElectron()) edb().deleteCustomer(id);
  };

  // ────────────────────────────────────────────────────────
  // COUPONS
  // ────────────────────────────────────────────────────────
  const addCoupon = (cp: Omit<Coupon, 'id'>) => {
    const newCoup: Coupon = { ...cp, id: 'coup_' + uid() };
    setCoupons(prev => [...prev, newCoup]);
    if (hasElectron()) edb().addCoupon(newCoup);
  };

  const updateCoupon = (cp: Coupon) => {
    setCoupons(prev => prev.map(item => item.id === cp.id ? cp : item));
    if (hasElectron()) edb().updateCoupon(cp);
  };

  const deleteCoupon = (id: string) => {
    setCoupons(prev => prev.filter(item => item.id !== id));
    if (hasElectron()) edb().deleteCoupon(id);
  };

  // ────────────────────────────────────────────────────────
  // SHIFTS
  // ────────────────────────────────────────────────────────
  const openRegisterShift = (initialCash: number) => {
    if (!currentUser) return;
    const newShift: Shift = {
      id: 'shf_' + uid(),
      openedBy: currentUser.id,
      openedByName: currentUser.name,
      openedAt: new Date().toISOString(),
      closedAt: null,
      initialCash,
      finalCashPhysical: null,
      totalSalesEfectivo: 0,
      totalSalesTarjeta: 0,
      totalSalesTransferencia: 0,
      cashInTotal: 0,
      cashOutTotal: 0,
      cashDifference: null,
      isActive: true
    };
    setShifts(prev => [newShift, ...prev]);
    if (hasElectron()) edb().addShift(newShift);
  };

  const closeRegisterShift = (finalCashPhysical: number) => {
    if (!currentShift) return { difference: 0, expected: 0 };
    const cashIn  = currentShift.cashInTotal || 0;
    const cashOut = currentShift.cashOutTotal || 0;
    const expectedCash = currentShift.initialCash + currentShift.totalSalesEfectivo + cashIn - cashOut;
    const difference = finalCashPhysical - expectedCash;
    const closedShift: Shift = {
      ...currentShift,
      closedAt: new Date().toISOString(),
      finalCashPhysical,
      cashDifference: difference,
      isActive: false
    };
    setShifts(prev => prev.map(shf => shf.id === currentShift.id ? closedShift : shf));
    if (hasElectron()) edb().updateShift(closedShift);
    return { difference, expected: expectedCash };
  };

  // ────────────────────────────────────────────────────────
  // CART
  // ────────────────────────────────────────────────────────
  const addToCart = (product: Product, quantity: number = 1) => {
    if (product.stock <= 0) return;
    setCart(prev => {
      const idx = prev.findIndex(item => item.product.id === product.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: Math.min(updated[idx].quantity + quantity, product.stock) };
        return updated;
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock) }];
    });
  };

  const removeFromCart = (productId: string) =>
    setCart(prev => prev.filter(item => item.product.id !== productId));

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart(prev => {
      const idx = prev.findIndex(item => item.product.id === productId);
      if (idx === -1) return prev;
      const updated = [...prev];
      updated[idx] = { ...updated[idx], quantity: Math.max(1, Math.min(quantity, updated[idx].product.stock)) };
      return updated;
    });
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomerState(null);
    setAppliedCoupon(null);
  };

  const setSelectedCustomer = (customer: Customer | null) => setSelectedCustomerState(customer);

  const applyPromoCode = (code: string, currentSubtotal?: number) => {
    const promo = coupons.find(c => c.code.toUpperCase() === code.trim().toUpperCase());
    if (!promo || !promo.isActive) return { success: false, messageKey: 'invalidCoupon' };
    const today = new Date().toISOString().split('T')[0];
    if (today < promo.startDate || today > promo.endDate) return { success: false, messageKey: 'invalidCoupon' };
    if (promo.minPurchase && promo.minPurchase > 0 && currentSubtotal !== undefined && currentSubtotal < promo.minPurchase) {
      return { success: false, messageKey: 'minPurchaseNotMet', minPurchase: promo.minPurchase };
    }
    setAppliedCoupon(promo);
    return { success: true, messageKey: 'couponApplied' };
  };

  const removePromoCode = () => setAppliedCoupon(null);

  // ────────────────────────────────────────────────────────
  // CHECKOUT
  // ────────────────────────────────────────────────────────
  const processCheckout = (paymentMethod: PaymentMethod, amountReceived: number): Sale | null => {
    if (!currentShift || !currentUser || cart.length === 0) return null;

    let subtotal = 0;
    const saleItems: SaleItem[] = cart.map(item => {
      const linePrice = item.product.salePrice;
      subtotal += linePrice * item.quantity;
      return {
        id: 'sli_' + uid(),
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: linePrice,
        cost: item.product.costPrice
      };
    });

    let discount = 0;
    if (appliedCoupon) {
      const minP = appliedCoupon.minPurchase || 0;
      if (subtotal >= minP) {
        discount = appliedCoupon.type === 'percent'
          ? parseFloat(((subtotal * appliedCoupon.value) / 100).toFixed(2))
          : Math.min(appliedCoupon.value, subtotal);
      }
    }

    const netBeforeTax = subtotal - discount;
    const taxValue = (businessConfig.taxRate || 0) / 100;
    const isTaxIncluded = businessConfig.taxIncluded ?? true;
    let taxAmount = 0, totalAmount = 0;

    if (isTaxIncluded) {
      taxAmount   = parseFloat(((netBeforeTax * taxValue) / (1 + taxValue)).toFixed(2));
      totalAmount = parseFloat(netBeforeTax.toFixed(2));
    } else {
      taxAmount   = parseFloat((netBeforeTax * taxValue).toFixed(2));
      totalAmount = parseFloat((netBeforeTax + taxAmount).toFixed(2));
    }

    const changeGiven = paymentMethod === 'efectivo'
      ? Math.max(0, parseFloat((amountReceived - totalAmount).toFixed(2)))
      : 0;

    const seqNum      = sales.length + 1;
    const ticketNumber = `T-${String(seqNum).padStart(5, '0')}`;
    const now         = new Date().toISOString();

    const newSale: Sale = {
      id: 'sal_' + uid(),
      ticketNumber,
      shiftId: currentShift.id,
      items: saleItems,
      subtotal,
      discount,
      tax: taxAmount,
      total: totalAmount,
      paymentMethod,
      amountReceived: paymentMethod === 'efectivo' ? amountReceived : totalAmount,
      changeGiven,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      couponCode: appliedCoupon?.code,
      createdAt: now,
      cashierId: currentUser.id,
      cashierName: currentUser.name
    };

    // 1. Decrement stock
    const updatedProducts = products.map(p => {
      const cartItem = cart.find(ci => ci.product.id === p.id);
      if (cartItem) {
        const updated = { ...p, stock: Math.max(0, p.stock - cartItem.quantity) };
        if (hasElectron()) edb().updateProduct(updated);
        return updated;
      }
      return p;
    });
    setProducts(updatedProducts);

    // 2. Kardex out entries
    const newKardexes: KardexMovement[] = cart.map(item => ({
      id: 'kdx_' + uid(), productId: item.product.id, productName: item.product.name,
      type: 'out' as KardexType, quantity: item.quantity,
      reason: `Venta ticket ${ticketNumber}`, timestamp: now
    }));
    setKardexMovements(prev => [...newKardexes, ...prev]);
    if (hasElectron()) newKardexes.forEach(k => edb().addKardexMovement(k));

    // 3. Update shift totals
    const updatedShift: Shift = {
      ...currentShift,
      totalSalesEfectivo: currentShift.totalSalesEfectivo + (paymentMethod === 'efectivo' ? totalAmount : 0),
      totalSalesTarjeta: currentShift.totalSalesTarjeta + (paymentMethod === 'tarjeta' ? totalAmount : 0),
      totalSalesTransferencia: (currentShift.totalSalesTransferencia || 0) + (paymentMethod === 'transferencia' ? totalAmount : 0)
    };
    setShifts(prev => prev.map(shf => shf.id === currentShift.id ? updatedShift : shf));
    if (hasElectron()) edb().updateShift(updatedShift);

    // 4. Persist sale
    const dbSale = {
      id: newSale.id,
      ticketNumber: newSale.ticketNumber,
      shiftId: newSale.shiftId,
      userId: newSale.cashierId,
      userName: newSale.cashierName,
      customerId: newSale.customerId || null,
      customerName: newSale.customerName || null,
      subtotal: newSale.subtotal,
      tax: newSale.tax,
      discount: newSale.discount,
      total: newSale.total,
      paymentMethod: newSale.paymentMethod,
      amountReceived: newSale.amountReceived,
      changeAmount: newSale.changeGiven,
      couponCode: newSale.couponCode || null,
      timestamp: newSale.createdAt,
      items: saleItems.map(si => ({
        productId: si.productId,
        productName: si.name,
        quantity: si.quantity,
        unitPrice: si.price,
        lineTotal: parseFloat((si.price * si.quantity).toFixed(2)),
        unitCost: si.cost
      }))
    };
    setSales(prev => [newSale, ...prev]);
    if (hasElectron()) edb().addSale(dbSale);

    clearCart();
    return newSale;
  };

  // ────────────────────────────────────────────────────────
  // CASH TRANSACTIONS
  // ────────────────────────────────────────────────────────
  const addCashTransaction = (type: 'in' | 'out', amount: number, reason: string) => {
    if (!currentShift || !currentUser) return;
    const now = new Date().toISOString();
    const newTx: CashTransaction = {
      id: 'tx_' + uid(), shiftId: currentShift.id, type, amount, reason, timestamp: now,
      cashierId: currentUser.id, cashierName: currentUser.name
    };
    setCashTransactions(prev => [newTx, ...prev]);
    if (hasElectron()) edb().addCashTransaction({ ...newTx });

    const cashInTotal  = (currentShift.cashInTotal  || 0) + (type === 'in'  ? amount : 0);
    const cashOutTotal = (currentShift.cashOutTotal || 0) + (type === 'out' ? amount : 0);
    const updatedShift = { ...currentShift, cashInTotal, cashOutTotal };
    setShifts(prev => prev.map(shf => shf.id === currentShift.id ? updatedShift : shf));
    if (hasElectron()) edb().updateShift(updatedShift);
  };

  // ────────────────────────────────────────────────────────
  // PAUSED SALES
  // ────────────────────────────────────────────────────────
  const pauseCurrentSale = (notes: string) => {
    if (cart.length === 0 || !currentShift || !currentUser) return;
    const now = new Date().toISOString();
    const newPausedSale: PausedSale = {
      id: 'psl_' + uid(),
      cart: [...cart],
      selectedCustomer,
      appliedCoupon,
      createdAt: now,
      notes: notes || `Venta #${pausedSales.length + 1}`
    };
    setPausedSales(prev => [newPausedSale, ...prev]);
    if (hasElectron()) {
      edb().addPausedSale({
        id: newPausedSale.id,
        shiftId: currentShift.id,
        userId: currentUser.id,
        userName: currentUser.name,
        customerId: selectedCustomer?.id || null,
        customerName: selectedCustomer?.name || null,
        items: cart,
        subtotal: cart.reduce((acc, item) => acc + item.product.salePrice * item.quantity, 0),
        notes: newPausedSale.notes,
        pausedAt: now
      });
    }
    clearCart();
  };

  const resumeSale = (id: string) => {
    const target = pausedSales.find(item => item.id === id);
    if (!target) return;
    setCart(target.cart);
    setSelectedCustomerState(target.selectedCustomer);
    setAppliedCoupon(target.appliedCoupon);
    setPausedSales(prev => prev.filter(item => item.id !== id));
    if (hasElectron()) edb().deletePausedSale(id);
  };

  const deletePausedSale = (id: string) => {
    setPausedSales(prev => prev.filter(item => item.id !== id));
    if (hasElectron()) edb().deletePausedSale(id);
  };

  // ────────────────────────────────────────────────────────
  // RESET
  // ────────────────────────────────────────────────────────
  const restartOnboarding = () => {
    setIsConfigured(false);
    setCurrentUser(null);
    setIsLocked(false);
    setCart([]);
    setSelectedCustomerState(null);
    setAppliedCoupon(null);
    setCashTransactions([]);
    setPausedSales([]);
    setUsers([]);
    setProducts([]);
    setKardexMovements([]);
    setCustomers([]);
    setCoupons([]);
    setShifts([]);
    setSales([]);
    setCategories([]);
    if (hasElectron()) edb().resetAll();
  };

  const resetDatabase = () => restartOnboarding();

  // ────────────────────────────────────────────────────────
  return (
    <PosContext.Provider value={{
      isConfigured, isLoading,
      currentUser, isLocked, activeLanguage,
      businessConfig, categories, users, products,
      kardexMovements, customers, coupons, shifts, sales,
      currentShift, cart, selectedCustomer, appliedCoupon,
      cashTransactions, pausedSales,

      completeOnboarding,
      loginUser, logoutUser, lockScreen, unlockScreen,
      setLanguage, updateBusinessConfig,

      addCategory, updateCategory, deleteCategory,
      addUser, updateUser, deleteUser,
      addProduct, updateProduct, deleteProduct, adjustStock, importProducts,
      addCustomer, updateCustomer, deleteCustomer,
      addCoupon, updateCoupon, deleteCoupon,
      openRegisterShift, closeRegisterShift,
      addToCart, removeFromCart, updateCartQuantity, clearCart,
      setSelectedCustomer, applyPromoCode, removePromoCode,
      processCheckout,
      addCashTransaction, pauseCurrentSale, resumeSale, deletePausedSale,
      resetDatabase, restartOnboarding
    }}>
      {children}
    </PosContext.Provider>
  );
};

export const usePos = () => {
  const context = useContext(PosContext);
  if (context === undefined) throw new Error('usePos must be used within a PosProvider');
  return context;
};
