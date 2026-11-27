export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  printReceipt: (data: any) => Promise<{ success: boolean }>;
  platform: string;
  isElectron: boolean;
  db: {
    getPath: () => Promise<string>;
    migrateFromLocalStorage: (data: any) => Promise<{ success: boolean; message: string }>;
    
    // Business Config
    getBusinessConfig: () => Promise<any>;
    saveBusinessConfig: (config: any) => Promise<{ success: boolean }>;
    
    // Users
    getUsers: () => Promise<any[]>;
    addUser: (user: any) => Promise<{ success: boolean }>;
    updateUser: (user: any) => Promise<{ success: boolean }>;
    deleteUser: (id: string) => Promise<{ success: boolean }>;
    
    // Categories
    getCategories: () => Promise<string[]>;
    addCategory: (name: string) => Promise<{ success: boolean }>;
    updateCategory: (data: { oldName: string; newName: string }) => Promise<{ success: boolean }>;
    deleteCategory: (name: string) => Promise<{ success: boolean }>;
    
    // Products
    getProducts: () => Promise<any[]>;
    addProduct: (product: any) => Promise<{ success: boolean }>;
    updateProduct: (product: any) => Promise<{ success: boolean }>;
    deleteProduct: (id: string) => Promise<{ success: boolean }>;
    
    // Kardex
    getKardexMovements: () => Promise<any[]>;
    addKardexMovement: (movement: any) => Promise<{ success: boolean }>;
    
    // Customers
    getCustomers: () => Promise<any[]>;
    addCustomer: (customer: any) => Promise<{ success: boolean }>;
    updateCustomer: (customer: any) => Promise<{ success: boolean }>;
    deleteCustomer: (id: string) => Promise<{ success: boolean }>;
    
    // Coupons
    getCoupons: () => Promise<any[]>;
    addCoupon: (coupon: any) => Promise<{ success: boolean }>;
    updateCoupon: (coupon: any) => Promise<{ success: boolean }>;
    deleteCoupon: (id: string) => Promise<{ success: boolean }>;
    
    // Shifts
    getShifts: () => Promise<any[]>;
    addShift: (shift: any) => Promise<{ success: boolean }>;
    updateShift: (shift: any) => Promise<{ success: boolean }>;
    
    // Sales
    getSales: () => Promise<any[]>;
    addSale: (sale: any) => Promise<{ success: boolean }>;
    
    // Cash Transactions
    getCashTransactions: () => Promise<any[]>;
    addCashTransaction: (transaction: any) => Promise<{ success: boolean }>;
    
    // Paused Sales
    getPausedSales: () => Promise<any[]>;
    addPausedSale: (pausedSale: any) => Promise<{ success: boolean }>;
    deletePausedSale: (id: string) => Promise<{ success: boolean }>;
    
    // Reset
    resetAll: () => Promise<{ success: boolean }>;
  };
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}
