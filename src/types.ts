export type Role = 'admin' | 'cashier';
export type Language = 'es' | 'en';
export type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia';
export type KardexType = 'in' | 'out' | 'adjustment';
export type CouponType = 'percent' | 'fixed';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // stored locally
  role: Role;
}

export interface BusinessConfig {
  name: string;
  currency: string; // $, €, S/., etc.
  taxRate: number; // default IVA/IGV percentage (e.g., 16 for 16%)
  taxIncluded?: boolean; // true = IVA incluido en precios, false = IVA se suma al total
  address?: string;
  phone?: string;
  taxId?: string; // RFC, RUT, NIF, CIF
  receiptMessage?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  salePrice: number;
  costPrice: number;
  category: string;
  barcode: string;
  stock: number;
  minStock: number;
  image?: string;
}

export interface KardexMovement {
  id: string;
  productId: string;
  productName: string;
  type: KardexType;
  quantity: number;
  reason: string;
  timestamp: string; // ISO String
}

export interface Customer {
  id: string;
  name: string;
  taxId: string; // DNI, RUT, RFC, etc.
  email: string;
  phone: string;
  createdAt: string; // ISO String
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number; // percentage or fixed amount
  minPurchase?: number; // minimum cart total required to apply
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isActive: boolean;
}

export interface Shift {
  id: string;
  openedBy: string; // User ID
  openedByName: string;
  openedAt: string; // ISO string
  closedAt: string | null; // ISO string or null if active
  initialCash: number;
  finalCashPhysical: number | null; // entered by user at close
  totalSalesEfectivo: number;
  totalSalesTarjeta: number;
  totalSalesTransferencia: number;
  cashInTotal?: number;
  cashOutTotal?: number;
  cashDifference: number | null; // physical - (initial + salesEfectivo + cashInTotal - cashOutTotal)
  isActive: boolean;
}

export interface SaleItem {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  price: number; // sale price at time of purchase
  cost: number;  // cost price at time of purchase (for profit reports)
}

export interface Sale {
  id: string;
  ticketNumber: string;
  shiftId: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountReceived: number; // cash received
  changeGiven: number;    // change returned
  customerId?: string;    // associated customer ID (optional)
  customerName?: string;  // snapshot of customer name
  couponCode?: string;    // code used (optional)
  createdAt: string;      // ISO String
  cashierId: string;      // User ID
  cashierName: string;
}

export interface CashTransaction {
  id: string;
  shiftId: string;
  type: 'in' | 'out';
  amount: number;
  reason: string;
  timestamp: string;
  cashierId: string;
  cashierName: string;
}

export interface PausedCartItem {
  product: Product;
  quantity: number;
}

export interface PausedSale {
  id: string;
  cart: PausedCartItem[];
  selectedCustomer: Customer | null;
  appliedCoupon: Coupon | null;
  createdAt: string;
  notes: string;
}
