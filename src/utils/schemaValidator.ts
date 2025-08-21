import { DB, Partner, InvestTxn, Item, Sale } from '../types';

// Schema version for migration handling
export const CURRENT_SCHEMA_VERSION = 3;

// Schema validation errors
export class SchemaValidationError extends Error {
  constructor(message: string, public field?: string, public value?: any) {
    super(message);
    this.name = 'SchemaValidationError';
  }
}

// Validation utilities
export class SchemaValidator {
  // Validate Partner object
  static validatePartner(partner: any): partner is Partner {
    if (!partner || typeof partner !== 'object') {
      throw new SchemaValidationError('Partner must be an object', 'partner', partner);
    }
    
    if (!partner.id || typeof partner.id !== 'string' || partner.id.trim() === '') {
      throw new SchemaValidationError('Partner ID must be a non-empty string', 'id', partner.id);
    }
    
    if (!partner.name || typeof partner.name !== 'string' || partner.name.trim() === '') {
      throw new SchemaValidationError('Partner name must be a non-empty string', 'name', partner.name);
    }
    
    return true;
  }

  // Validate InvestTxn object
  static validateInvestTxn(txn: any): txn is InvestTxn {
    if (!txn || typeof txn !== 'object') {
      throw new SchemaValidationError('Investment transaction must be an object', 'investTxn', txn);
    }
    
    if (!txn.id || typeof txn.id !== 'string' || txn.id.trim() === '') {
      throw new SchemaValidationError('Investment transaction ID must be a non-empty string', 'id', txn.id);
    }
    
    if (!txn.date || typeof txn.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(txn.date)) {
      throw new SchemaValidationError('Investment transaction date must be in YYYY-MM-DD format', 'date', txn.date);
    }
    
    if (!txn.partnerId || typeof txn.partnerId !== 'string' || txn.partnerId.trim() === '') {
      throw new SchemaValidationError('Investment transaction partnerId must be a non-empty string', 'partnerId', txn.partnerId);
    }
    
    if (typeof txn.amount !== 'number' || txn.amount < 0 || !isFinite(txn.amount)) {
      throw new SchemaValidationError('Investment transaction amount must be a non-negative finite number', 'amount', txn.amount);
    }
    
    if (txn.note !== undefined && (typeof txn.note !== 'string' || txn.note.length > 500)) {
      throw new SchemaValidationError('Investment transaction note must be a string with max 500 characters', 'note', txn.note);
    }
    
    return true;
  }

  // Validate Item object
  static validateItem(item: any): item is Item {
    if (!item || typeof item !== 'object') {
      throw new SchemaValidationError('Item must be an object', 'item', item);
    }
    
    if (!item.id || typeof item.id !== 'string' || item.id.trim() === '') {
      throw new SchemaValidationError('Item ID must be a non-empty string', 'id', item.id);
    }
    
    if (!item.sku || typeof item.sku !== 'string' || item.sku.trim() === '') {
      throw new SchemaValidationError('Item SKU must be a non-empty string', 'sku', item.sku);
    }
    
    if (!item.name || typeof item.name !== 'string' || item.name.trim() === '') {
      throw new SchemaValidationError('Item name must be a non-empty string', 'name', item.name);
    }
    
    if (typeof item.buy !== 'number' || item.buy < 0 || !isFinite(item.buy)) {
      throw new SchemaValidationError('Item buy price must be a non-negative finite number', 'buy', item.buy);
    }
    
    if (typeof item.sell !== 'number' || item.sell < 0 || !isFinite(item.sell)) {
      throw new SchemaValidationError('Item sell price must be a non-negative finite number', 'sell', item.sell);
    }
    
    if (typeof item.qtyOnHand !== 'number' || item.qtyOnHand < 0 || !Number.isInteger(item.qtyOnHand)) {
      throw new SchemaValidationError('Item quantity on hand must be a non-negative integer', 'qtyOnHand', item.qtyOnHand);
    }
    
    return true;
  }

  // Validate Sale object
  static validateSale(sale: any): sale is Sale {
    if (!sale || typeof sale !== 'object') {
      throw new SchemaValidationError('Sale must be an object', 'sale', sale);
    }
    
    if (!sale.id || typeof sale.id !== 'string' || sale.id.trim() === '') {
      throw new SchemaValidationError('Sale ID must be a non-empty string', 'id', sale.id);
    }
    
    if (!sale.date || typeof sale.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sale.date)) {
      throw new SchemaValidationError('Sale date must be in YYYY-MM-DD format', 'date', sale.date);
    }
    
    if (!sale.invoice || typeof sale.invoice !== 'string' || sale.invoice.trim() === '') {
      throw new SchemaValidationError('Sale invoice must be a non-empty string', 'invoice', sale.invoice);
    }
    
    if (!sale.sku || typeof sale.sku !== 'string' || sale.sku.trim() === '') {
      throw new SchemaValidationError('Sale SKU must be a non-empty string', 'sku', sale.sku);
    }
    
    if (typeof sale.qty !== 'number' || sale.qty <= 0 || !Number.isInteger(sale.qty)) {
      throw new SchemaValidationError('Sale quantity must be a positive integer', 'qty', sale.qty);
    }
    
    if (sale.unitPrice !== undefined && (typeof sale.unitPrice !== 'number' || sale.unitPrice < 0 || !isFinite(sale.unitPrice))) {
      throw new SchemaValidationError('Sale unit price must be a non-negative finite number', 'unitPrice', sale.unitPrice);
    }
    
    if (sale.customer !== undefined && (typeof sale.customer !== 'string' || sale.customer.length > 200)) {
      throw new SchemaValidationError('Sale customer must be a string with max 200 characters', 'customer', sale.customer);
    }
    
    if (sale.customerAddress !== undefined && (typeof sale.customerAddress !== 'string' || sale.customerAddress.length > 500)) {
      throw new SchemaValidationError('Sale customer address must be a string with max 500 characters', 'customerAddress', sale.customerAddress);
    }
    
    if (sale.customerPhone !== undefined && (typeof sale.customerPhone !== 'string' || sale.customerPhone.length > 50)) {
      throw new SchemaValidationError('Sale customer phone must be a string with max 50 characters', 'customerPhone', sale.customerPhone);
    }
    
    if (sale.customerEmail !== undefined && (typeof sale.customerEmail !== 'string' || sale.customerEmail.length > 200)) {
      throw new SchemaValidationError('Sale customer email must be a string with max 200 characters', 'customerEmail', sale.customerEmail);
    }
    
    if (sale.status !== undefined && !['Paid', 'Unpaid'].includes(sale.status)) {
      throw new SchemaValidationError('Sale status must be either "Paid" or "Unpaid"', 'status', sale.status);
    }
    
    if (sale.paymentMethod !== undefined && !['Cash', 'Card', 'Bank Transfer', 'Digital Wallet', 'Check', 'Other'].includes(sale.paymentMethod)) {
      throw new SchemaValidationError('Sale payment method must be one of: Cash, Card, Bank Transfer, Digital Wallet, Check, Other', 'paymentMethod', sale.paymentMethod);
    }
    
    if (sale.paymentReference !== undefined && (typeof sale.paymentReference !== 'string' || sale.paymentReference.length > 200)) {
      throw new SchemaValidationError('Sale payment reference must be a string with max 200 characters', 'paymentReference', sale.paymentReference);
    }
    
    if (sale.shippingAmount !== undefined && (typeof sale.shippingAmount !== 'number' || sale.shippingAmount < 0 || !isFinite(sale.shippingAmount))) {
      throw new SchemaValidationError('Sale shipping amount must be a non-negative finite number', 'shippingAmount', sale.shippingAmount);
    }
    
    if (sale.taxAmount !== undefined && (typeof sale.taxAmount !== 'number' || sale.taxAmount < 0 || !isFinite(sale.taxAmount))) {
      throw new SchemaValidationError('Sale tax amount must be a non-negative finite number', 'taxAmount', sale.taxAmount);
    }
    
    if (sale.discountAmount !== undefined && (typeof sale.discountAmount !== 'number' || sale.discountAmount < 0 || !isFinite(sale.discountAmount))) {
      throw new SchemaValidationError('Sale discount amount must be a non-negative finite number', 'discountAmount', sale.discountAmount);
    }
    
    if (sale.discountType !== undefined && !['fixed', 'percentage'].includes(sale.discountType)) {
      throw new SchemaValidationError('Sale discount type must be either "fixed" or "percentage"', 'discountType', sale.discountType);
    }
    
    if (sale.discountValue !== undefined && (typeof sale.discountValue !== 'number' || sale.discountValue < 0 || !isFinite(sale.discountValue))) {
      throw new SchemaValidationError('Sale discount value must be a non-negative finite number', 'discountValue', sale.discountValue);
    }
    
    // Validate discount consistency
    if (sale.discountAmount !== undefined && sale.discountAmount > 0) {
      if (sale.discountType === undefined || sale.discountValue === undefined) {
        throw new SchemaValidationError('Sale with discount amount must have discount type and value', 'discount', sale);
      }
    }
    
    return true;
  }

  // Validate Settings object
  static validateSettings(settings: any): boolean {
    if (!settings || typeof settings !== 'object') {
      throw new SchemaValidationError('Settings must be an object', 'settings', settings);
    }
    
    if (!settings.currency || typeof settings.currency !== 'string' || settings.currency.trim() === '') {
      throw new SchemaValidationError('Settings currency must be a non-empty string', 'currency', settings.currency);
    }
    
    if (settings.businessName !== undefined && (typeof settings.businessName !== 'string' || settings.businessName.length > 200)) {
      throw new SchemaValidationError('Business name must be a string with max 200 characters', 'businessName', settings.businessName);
    }
    
    if (settings.businessAddress !== undefined && (typeof settings.businessAddress !== 'string' || settings.businessAddress.length > 500)) {
      throw new SchemaValidationError('Business address must be a string with max 500 characters', 'businessAddress', settings.businessAddress);
    }
    
    if (settings.phone !== undefined && (typeof settings.phone !== 'string' || settings.phone.length > 50)) {
      throw new SchemaValidationError('Phone must be a string with max 50 characters', 'phone', settings.phone);
    }
    
    if (settings.logoUrl !== undefined && (typeof settings.logoUrl !== 'string' || settings.logoUrl.length > 500)) {
      throw new SchemaValidationError('Logo URL must be a string with max 500 characters', 'logoUrl', settings.logoUrl);
    }
    
    if (settings.invoiceNotes !== undefined && (typeof settings.invoiceNotes !== 'string' || settings.invoiceNotes.length > 1000)) {
      throw new SchemaValidationError('Invoice notes must be a string with max 1000 characters', 'invoiceNotes', settings.invoiceNotes);
    }
    
    // Validate shipping settings
    if (settings.defaultShippingRate !== undefined && (typeof settings.defaultShippingRate !== 'number' || settings.defaultShippingRate < 0 || !isFinite(settings.defaultShippingRate))) {
      throw new SchemaValidationError('Default shipping rate must be a non-negative finite number', 'defaultShippingRate', settings.defaultShippingRate);
    }
    
    if (settings.freeShippingThreshold !== undefined && (typeof settings.freeShippingThreshold !== 'number' || settings.freeShippingThreshold < 0 || !isFinite(settings.freeShippingThreshold))) {
      throw new SchemaValidationError('Free shipping threshold must be a non-negative finite number', 'freeShippingThreshold', settings.freeShippingThreshold);
    }
    
    if (settings.shippingLabel !== undefined && (typeof settings.shippingLabel !== 'string' || settings.shippingLabel.length > 100)) {
      throw new SchemaValidationError('Shipping label must be a string with max 100 characters', 'shippingLabel', settings.shippingLabel);
    }
    
    // Validate return policy and footer fields
    if (settings.returnPolicy !== undefined && (typeof settings.returnPolicy !== 'string' || settings.returnPolicy.length > 1000)) {
      throw new SchemaValidationError('Return policy must be a string with max 1000 characters', 'returnPolicy', settings.returnPolicy);
    }
    
    if (settings.footerText !== undefined && (typeof settings.footerText !== 'string' || settings.footerText.length > 1000)) {
      throw new SchemaValidationError('Footer text must be a string with max 1000 characters', 'footerText', settings.footerText);
    }
    
    if (settings.signatureText !== undefined && (typeof settings.signatureText !== 'string' || settings.signatureText.length > 200)) {
      throw new SchemaValidationError('Signature text must be a string with max 200 characters', 'signatureText', settings.signatureText);
    }
    
    if (settings.bankDetails !== undefined && (typeof settings.bankDetails !== 'string' || settings.bankDetails.length > 500)) {
      throw new SchemaValidationError('Bank details must be a string with max 500 characters', 'bankDetails', settings.bankDetails);
    }
    
    if (settings.upiId !== undefined && (typeof settings.upiId !== 'string' || settings.upiId.length > 100)) {
      throw new SchemaValidationError('UPI ID must be a string with max 100 characters', 'upiId', settings.upiId);
    }
    
    return true;
  }

  // Validate complete DB object
  static validateDB(db: any): db is DB {
    if (!db || typeof db !== 'object') {
      throw new SchemaValidationError('Database must be an object', 'db', db);
    }
    
    // Validate partners array
    if (!Array.isArray(db.partners)) {
      throw new SchemaValidationError('Partners must be an array', 'partners', db.partners);
    }
    db.partners.forEach((partner: any, index: number) => {
      try {
        this.validatePartner(partner);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid partner at index ${index}: ${errorMessage}`, `partners[${index}]`, partner);
      }
    });
    
    // Validate investTxns array
    if (!Array.isArray(db.investTxns)) {
      throw new SchemaValidationError('Investment transactions must be an array', 'investTxns', db.investTxns);
    }
    db.investTxns.forEach((txn: any, index: number) => {
      try {
        this.validateInvestTxn(txn);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid investment transaction at index ${index}: ${errorMessage}`, `investTxns[${index}]`, txn);
      }
    });
    
    // Validate items array
    if (!Array.isArray(db.items)) {
      throw new SchemaValidationError('Items must be an array', 'items', db.items);
    }
    db.items.forEach((item: any, index: number) => {
      try {
        this.validateItem(item);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid item at index ${index}: ${errorMessage}`, `items[${index}]`, item);
      }
    });
    
    // Validate sales array
    if (!Array.isArray(db.sales)) {
      throw new SchemaValidationError('Sales must be an array', 'sales', db.sales);
    }
    db.sales.forEach((sale: any, index: number) => {
      try {
        this.validateSale(sale);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid sale at index ${index}: ${errorMessage}`, `sales[${index}]`, sale);
      }
    });
    
    // Validate settings
    try {
      this.validateSettings(db.settings);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new SchemaValidationError(`Invalid settings: ${errorMessage}`, 'settings', db.settings);
    }
    
    return true;
  }

  // Validate referential integrity
  static validateReferentialIntegrity(db: DB): boolean {
    const partnerIds = new Set(db.partners.map(p => p.id));
    const itemSkus = new Set(db.items.map(i => i.sku));
    
    // Check if all investment transactions reference valid partners
    db.investTxns.forEach((txn, index) => {
      if (!partnerIds.has(txn.partnerId)) {
        throw new SchemaValidationError(
          `Investment transaction at index ${index} references non-existent partner ID: ${txn.partnerId}`,
          `investTxns[${index}].partnerId`,
          txn.partnerId
        );
      }
    });
    
    // Check if all sales reference valid item SKUs
    db.sales.forEach((sale, index) => {
      if (!itemSkus.has(sale.sku)) {
        throw new SchemaValidationError(
          `Sale at index ${index} references non-existent item SKU: ${sale.sku}`,
          `sales[${index}].sku`,
          sale.sku
        );
      }
    });
    
    return true;
  }

  // Check for duplicate IDs and SKUs
  static validateUniqueness(db: DB): boolean {
    // Check partner ID uniqueness
    const partnerIds = db.partners.map(p => p.id);
    const duplicatePartnerIds = partnerIds.filter((id, index) => partnerIds.indexOf(id) !== index);
    if (duplicatePartnerIds.length > 0) {
      throw new SchemaValidationError(`Duplicate partner IDs found: ${duplicatePartnerIds.join(', ')}`, 'partners', duplicatePartnerIds);
    }
    
    // Check investment transaction ID uniqueness
    const txnIds = db.investTxns.map(t => t.id);
    const duplicateTxnIds = txnIds.filter((id, index) => txnIds.indexOf(id) !== index);
    if (duplicateTxnIds.length > 0) {
      throw new SchemaValidationError(`Duplicate investment transaction IDs found: ${duplicateTxnIds.join(', ')}`, 'investTxns', duplicateTxnIds);
    }
    
    // Check item ID uniqueness
    const itemIds = db.items.map(i => i.id);
    const duplicateItemIds = itemIds.filter((id, index) => itemIds.indexOf(id) !== index);
    if (duplicateItemIds.length > 0) {
      throw new SchemaValidationError(`Duplicate item IDs found: ${duplicateItemIds.join(', ')}`, 'items', duplicateItemIds);
    }
    
    // Check item SKU uniqueness
    const skus = db.items.map(i => i.sku);
    const duplicateSkus = skus.filter((sku, index) => skus.indexOf(sku) !== index);
    if (duplicateSkus.length > 0) {
      throw new SchemaValidationError(`Duplicate item SKUs found: ${duplicateSkus.join(', ')}`, 'items', duplicateSkus);
    }
    
    // Check sale ID uniqueness
    const saleIds = db.sales.map(s => s.id);
    const duplicateSaleIds = saleIds.filter((id, index) => saleIds.indexOf(id) !== index);
    if (duplicateSaleIds.length > 0) {
      throw new SchemaValidationError(`Duplicate sale IDs found: ${duplicateSaleIds.join(', ')}`, 'sales', duplicateSaleIds);
    }
    
    return true;
  }

  // Complete validation
  static validate(db: any): db is DB {
    // Basic structure validation
    this.validateDB(db);
    
    // Referential integrity validation
    this.validateReferentialIntegrity(db);
    
    // Uniqueness validation
    this.validateUniqueness(db);
    
    return true;
  }
}