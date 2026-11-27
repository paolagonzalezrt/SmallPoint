const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  printReceipt: (data) => ipcRenderer.invoke('print-receipt', data),
  platform: process.platform,
  isElectron: true,

  db: {
    getPath: () => ipcRenderer.invoke('db:get-path'),

    // Seed demo data after onboarding
    seedDemoData: (archetypeId, config) => ipcRenderer.invoke('db:seed-demo-data', { archetypeId, config }),

    // Business Config
    getBusinessConfig: () => ipcRenderer.invoke('db:get-business-config'),
    saveBusinessConfig: (config) => ipcRenderer.invoke('db:save-business-config', config),

    // Users
    getUsers: () => ipcRenderer.invoke('db:get-users'),
    addUser: (user) => ipcRenderer.invoke('db:add-user', user),
    updateUser: (user) => ipcRenderer.invoke('db:update-user', user),
    deleteUser: (id) => ipcRenderer.invoke('db:delete-user', id),

    // Categories
    getCategories: () => ipcRenderer.invoke('db:get-categories'),
    addCategory: (name) => ipcRenderer.invoke('db:add-category', name),
    updateCategory: (data) => ipcRenderer.invoke('db:update-category', data),
    deleteCategory: (name) => ipcRenderer.invoke('db:delete-category', name),

    // Products
    getProducts: () => ipcRenderer.invoke('db:get-products'),
    addProduct: (product) => ipcRenderer.invoke('db:add-product', product),
    updateProduct: (product) => ipcRenderer.invoke('db:update-product', product),
    deleteProduct: (id) => ipcRenderer.invoke('db:delete-product', id),

    // Kardex
    getKardexMovements: () => ipcRenderer.invoke('db:get-kardex-movements'),
    addKardexMovement: (movement) => ipcRenderer.invoke('db:add-kardex-movement', movement),

    // Customers
    getCustomers: () => ipcRenderer.invoke('db:get-customers'),
    addCustomer: (customer) => ipcRenderer.invoke('db:add-customer', customer),
    updateCustomer: (customer) => ipcRenderer.invoke('db:update-customer', customer),
    deleteCustomer: (id) => ipcRenderer.invoke('db:delete-customer', id),

    // Coupons
    getCoupons: () => ipcRenderer.invoke('db:get-coupons'),
    addCoupon: (coupon) => ipcRenderer.invoke('db:add-coupon', coupon),
    updateCoupon: (coupon) => ipcRenderer.invoke('db:update-coupon', coupon),
    deleteCoupon: (id) => ipcRenderer.invoke('db:delete-coupon', id),

    // Shifts
    getShifts: () => ipcRenderer.invoke('db:get-shifts'),
    addShift: (shift) => ipcRenderer.invoke('db:add-shift', shift),
    updateShift: (shift) => ipcRenderer.invoke('db:update-shift', shift),

    // Sales
    getSales: () => ipcRenderer.invoke('db:get-sales'),
    addSale: (sale) => ipcRenderer.invoke('db:add-sale', sale),

    // Cash Transactions
    getCashTransactions: () => ipcRenderer.invoke('db:get-cash-transactions'),
    addCashTransaction: (transaction) => ipcRenderer.invoke('db:add-cash-transaction', transaction),

    // Paused Sales
    getPausedSales: () => ipcRenderer.invoke('db:get-paused-sales'),
    addPausedSale: (pausedSale) => ipcRenderer.invoke('db:add-paused-sale', pausedSale),
    deletePausedSale: (id) => ipcRenderer.invoke('db:delete-paused-sale', id),

    // Reset
    resetAll: () => ipcRenderer.invoke('db:reset-all')
  }
});
