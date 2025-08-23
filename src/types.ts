export type Partner = { id: string; name: string };
export type InvestTxn = { id: string; date: string; partnerId: string; amount: number; note?: string };
export type Item = { id: string; sku: string; name: string; buy: number; sell: number; qtyOnHand: number };
export type Sale = { 
  id: string; 
  date: string; 
  invoice: string; 
  sku: string; 
  qty: number; 
  unitPrice?: number; 
  customer?: string; 
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  status?: "Paid" | "Unpaid"; 
  paymentMethod?: "Cash" | "Card" | "Bank Transfer" | "Digital Wallet" | "Check" | "Other";
  paymentReference?: string;
  shippingAmount?: number;
  taxAmount?: number;
  discountAmount?: number; 
  discountType?: "fixed" | "percentage"; 
  discountValue?: number; 
};

export type BusinessSettings = {
  currency: string;
  businessName?: string;
  businessAddress?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
  invoiceNotes?: string;
  taxRate?: number;
  taxLabel?: string;
  taxNumber?: string;
  currencySymbol?: string;
  currencyPosition?: 'before' | 'after';
  decimalPlaces?: number;
  thousandsSeparator?: string;
  decimalSeparator?: string;
  dateFormat?: string;
  timeFormat?: '12h' | '24h';
  lowStockThreshold?: number;
  defaultPaymentTerms?: string;
  footerText?: string;
  // Shipping settings
  defaultShippingRate?: number;
  freeShippingThreshold?: number;
  shippingLabel?: string;
  // Return policy and footer
  returnPolicy?: string;
  signatureText?: string;
  bankDetails?: string;
  upiId?: string;
};

// Report data types
export type ReportItem = {
  name: string;
  qty: number;
  unitPrice: number;
};

export type InvoiceReport = {
  invoice: string;
  date: string;
  customer: string;
  items: ReportItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
};

export type GroupedSales = {
  [invoice: string]: InvoiceReport;
};

// User management types
export type UserRole = 'admin' | 'manager' | 'cashier' | 'viewer';
export type UserStatus = 'active' | 'inactive' | 'suspended';

// Supabase User type (simplified)
export interface SupabaseUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

// Migration types
export interface MigrationData extends DB {
  _schemaVersion?: number;
}

export interface BackupData {
  timestamp: string;
  schemaVersion: number;
  data: MigrationData;
}

export interface BackupInfo {
  key: string;
  timestamp: string;
  schemaVersion: number;
}

export type DB = {
  partners: Partner[];
  investTxns: InvestTxn[];
  items: Item[];
  sales: Sale[];
  settings: BusinessSettings;
};

export const LS_KEY = "simple-pos-db-v2";
export const uid = (p = "id") => `${p}_${Math.random().toString(36).slice(2, 9)}`;
export const today = () => new Date().toISOString().slice(0, 10);

export function seed(): DB {
  return {
    partners: [{id:uid("p"), name:"Partner A"}, {id:uid("p"), name:"Partner B"}],
    investTxns: [],
    items: [],
    sales: [],
    settings: { 
      currency: "Rs",
      businessName: "Your Business",
      businessAddress: "",
      phone: "",
      email: "",
      website: "",
      logoUrl: "",
      invoiceNotes: "Thank you for your business!",
      taxRate: 0,
      taxLabel: "Tax",
      taxNumber: "",
      currencySymbol: "Rs",
      currencyPosition: "before",
      decimalPlaces: 2,
      thousandsSeparator: ",",
      decimalSeparator: ".",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12h",
      lowStockThreshold: 10,
      defaultPaymentTerms: "Payment due within 30 days",
      footerText: "",
      // Shipping settings
      defaultShippingRate: 0,
      freeShippingThreshold: 0,
      shippingLabel: "Shipping",
      // Return policy and footer
      returnPolicy: "Returns accepted within 30 days with receipt.",
      signatureText: "",
      bankDetails: "",
      upiId: ""
    }
  };
}