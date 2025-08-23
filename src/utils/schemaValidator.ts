import { DB, Partner, InvestTxn, Item, Sale, BusinessSettings } from '../types';

// Schema version for migration handling
export const CURRENT_SCHEMA_VERSION = 3;

// Schema validation errors
export class SchemaValidationError extends Error {
  constructor(message: string, public field?: string, public value?: unknown) {
    super(message);
    this.name = 'SchemaValidationError';
  }
}

// Validation utilities
export class SchemaValidator {
  // Validate Partner object
  static validatePartner(partner: unknown): partner is Partner {
    if (!partner || typeof partner !== 'object') {
      throw new SchemaValidationError('Partner must be an object', 'partner', partner);
    }
    
    const partnerObj = partner as Record<string, unknown>;
    
    if (!partnerObj.id || typeof partnerObj.id !== 'string' || (partnerObj.id as string).trim() === '') {
      throw new SchemaValidationError('Partner ID must be a non-empty string', 'id', partnerObj.id);
    }
    
    if (!partnerObj.name || typeof partnerObj.name !== 'string' || (partnerObj.name as string).trim() === '') {
      throw new SchemaValidationError('Partner name must be a non-empty string', 'name', partnerObj.name);
    }
    
    return true;
  }

  // Validate InvestTxn object
  static validateInvestTxn(txn: unknown): txn is InvestTxn {
    if (!txn || typeof txn !== 'object') {
      throw new SchemaValidationError('Investment transaction must be an object', 'investTxn', txn);
    }
    
    const txnObj = txn as Record<string, unknown>;
    
    if (!txnObj.id || typeof txnObj.id !== 'string' || (txnObj.id as string).trim() === '') {
      throw new SchemaValidationError('Investment transaction ID must be a non-empty string', 'id', txnObj.id);
    }
    
    if (!txnObj.date || typeof txnObj.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(txnObj.date as string)) {
      throw new SchemaValidationError('Investment transaction date must be in YYYY-MM-DD format', 'date', txnObj.date);
    }
    
    if (!txnObj.partnerId || typeof txnObj.partnerId !== 'string' || (txnObj.partnerId as string).trim() === '') {
      throw new SchemaValidationError('Investment transaction partnerId must be a non-empty string', 'partnerId', txnObj.partnerId);
    }
    
    if (typeof txnObj.amount !== 'number' || (txnObj.amount as number) < 0 || !isFinite(txnObj.amount as number)) {
      throw new SchemaValidationError('Investment transaction amount must be a non-negative finite number', 'amount', txnObj.amount);
    }
    
    if (txnObj.note !== undefined && (typeof txnObj.note !== 'string' || (txnObj.note as string).length > 500)) {
      throw new SchemaValidationError('Investment transaction note must be a string with max 500 characters', 'note', txnObj.note);
    }
    
    return true;
  }

  // Validate Item object
  static validateItem(item: unknown): item is Item {
    if (!item || typeof item !== 'object') {
      throw new SchemaValidationError('Item must be an object', 'item', item);
    }
    
    const itemObj = item as Record<string, unknown>;
    
    if (!itemObj.id || typeof itemObj.id !== 'string') {
      throw new SchemaValidationError('Item ID must be a non-empty string', 'id', itemObj.id);
    }
    
    if (!itemObj.sku || typeof itemObj.sku !== 'string' || (itemObj.sku as string).trim() === '') {
      throw new SchemaValidationError('Item SKU must be a non-empty string', 'sku', itemObj.sku);
    }
    
    if (!itemObj.name || typeof itemObj.name !== 'string' || (itemObj.name as string).trim() === '') {
      throw new SchemaValidationError('Item name must be a non-empty string', 'name', itemObj.name);
    }
    
    if (typeof itemObj.buy !== 'number' || (itemObj.buy as number) < 0 || !isFinite(itemObj.buy as number)) {
      throw new SchemaValidationError('Item buy price must be a non-negative finite number', 'buy', itemObj.buy);
    }
    
    if (typeof itemObj.sell !== 'number' || (itemObj.sell as number) < 0 || !isFinite(itemObj.sell as number)) {
      throw new SchemaValidationError('Item sell price must be a non-negative finite number', 'sell', itemObj.sell);
    }
    
    if (typeof itemObj.qtyOnHand !== 'number' || (itemObj.qtyOnHand as number) < 0 || !Number.isInteger(itemObj.qtyOnHand as number)) {
      throw new SchemaValidationError('Item quantity on hand must be a non-negative integer', 'qtyOnHand', itemObj.qtyOnHand);
    }
    
    return true;
  }

  // Validate Sale object
  static validateSale(sale: unknown): sale is Sale {
    if (!sale || typeof sale !== 'object') {
      throw new SchemaValidationError('Sale must be an object', 'sale', sale);
    }
    
    const saleObj = sale as Record<string, unknown>;
    
    if (!saleObj.id || typeof saleObj.id !== 'string' || saleObj.id.trim() === '') {
      throw new SchemaValidationError('Sale ID must be a non-empty string', 'id', saleObj.id);
    }
    
    if (!saleObj.date || typeof saleObj.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saleObj.date)) {
      throw new SchemaValidationError('Sale date must be in YYYY-MM-DD format', 'date', saleObj.date);
    }
    
    if (!saleObj.invoice || typeof saleObj.invoice !== 'string' || saleObj.invoice.trim() === '') {
      throw new SchemaValidationError('Sale invoice must be a non-empty string', 'invoice', saleObj.invoice);
    }
    
    if (!saleObj.sku || typeof saleObj.sku !== 'string' || saleObj.sku.trim() === '') {
      throw new SchemaValidationError('Sale SKU must be a non-empty string', 'sku', saleObj.sku);
    }
    
    if (typeof saleObj.qty !== 'number' || saleObj.qty <= 0 || !Number.isInteger(saleObj.qty)) {
      throw new SchemaValidationError('Sale quantity must be a positive integer', 'qty', saleObj.qty);
    }
    
    if (saleObj.unitPrice !== undefined && (typeof saleObj.unitPrice !== 'number' || saleObj.unitPrice < 0 || !isFinite(saleObj.unitPrice))) {
      throw new SchemaValidationError('Sale unit price must be a non-negative finite number', 'unitPrice', saleObj.unitPrice);
    }
    
    if (saleObj.customer !== undefined && (typeof saleObj.customer !== 'string' || saleObj.customer.length > 200)) {
      throw new SchemaValidationError('Sale customer must be a string with max 200 characters', 'customer', saleObj.customer);
    }
    
    if (saleObj.customerAddress !== undefined && (typeof saleObj.customerAddress !== 'string' || saleObj.customerAddress.length > 500)) {
      throw new SchemaValidationError('Sale customer address must be a string with max 500 characters', 'customerAddress', saleObj.customerAddress);
    }
    
    if (saleObj.customerPhone !== undefined && (typeof saleObj.customerPhone !== 'string' || saleObj.customerPhone.length > 50)) {
      throw new SchemaValidationError('Sale customer phone must be a string with max 50 characters', 'customerPhone', saleObj.customerPhone);
    }
    
    if (saleObj.customerEmail !== undefined && (typeof saleObj.customerEmail !== 'string' || saleObj.customerEmail.length > 200)) {
      throw new SchemaValidationError('Sale customer email must be a string with max 200 characters', 'customerEmail', saleObj.customerEmail);
    }
    
    if (saleObj.status !== undefined && !['Paid', 'Unpaid'].includes(saleObj.status as string)) {
      throw new SchemaValidationError('Sale status must be either "Paid" or "Unpaid"', 'status', saleObj.status);
    }
    
    if (saleObj.paymentMethod !== undefined && !['Cash', 'Card', 'Bank Transfer', 'Digital Wallet', 'Check', 'Other'].includes(saleObj.paymentMethod as string)) {
      throw new SchemaValidationError('Sale payment method must be one of: Cash, Card, Bank Transfer, Digital Wallet, Check, Other', 'paymentMethod', saleObj.paymentMethod);
    }
    
    if (saleObj.paymentReference !== undefined && (typeof saleObj.paymentReference !== 'string' || saleObj.paymentReference.length > 200)) {
      throw new SchemaValidationError('Sale payment reference must be a string with max 200 characters', 'paymentReference', saleObj.paymentReference);
    }
    
    if (saleObj.shippingAmount !== undefined && (typeof saleObj.shippingAmount !== 'number' || saleObj.shippingAmount < 0 || !isFinite(saleObj.shippingAmount))) {
      throw new SchemaValidationError('Sale shipping amount must be a non-negative finite number', 'shippingAmount', saleObj.shippingAmount);
    }
    
    if (saleObj.taxAmount !== undefined && (typeof saleObj.taxAmount !== 'number' || saleObj.taxAmount < 0 || !isFinite(saleObj.taxAmount))) {
      throw new SchemaValidationError('Sale tax amount must be a non-negative finite number', 'taxAmount', saleObj.taxAmount);
    }
    
    if (saleObj.discountAmount !== undefined && (typeof saleObj.discountAmount !== 'number' || saleObj.discountAmount < 0 || !isFinite(saleObj.discountAmount))) {
      throw new SchemaValidationError('Sale discount amount must be a non-negative finite number', 'discountAmount', saleObj.discountAmount);
    }
    
    if (saleObj.discountType !== undefined && !['fixed', 'percentage'].includes(saleObj.discountType as string)) {
      throw new SchemaValidationError('Sale discount type must be either "fixed" or "percentage"', 'discountType', saleObj.discountType);
    }
    
    if (saleObj.discountValue !== undefined && (typeof saleObj.discountValue !== 'number' || (saleObj.discountValue as number) < 0 || !isFinite(saleObj.discountValue as number))) {
      throw new SchemaValidationError('Sale discount value must be a non-negative finite number', 'discountValue', saleObj.discountValue);
    }
    
    // Validate discount consistency
    if (saleObj.discountAmount !== undefined && (saleObj.discountAmount as number) > 0) {
      if (saleObj.discountType === undefined || saleObj.discountValue === undefined) {
        throw new SchemaValidationError('Sale with discount amount must have discount type and value', 'discount', saleObj);
      }
    }
    
    return true;
  }

  // Validate Settings object
  static validateSettings(settings: unknown): settings is BusinessSettings {
    if (!settings || typeof settings !== 'object') {
      throw new SchemaValidationError('Settings must be an object', 'settings', settings);
    }
    
    const settingsObj = settings as Record<string, unknown>;
    
    if (!settingsObj.currency || typeof settingsObj.currency !== 'string' || settingsObj.currency.trim() === '') {
      throw new SchemaValidationError('Settings currency must be a non-empty string', 'currency', settingsObj.currency);
    }
    
    if (settingsObj.businessName !== undefined && (typeof settingsObj.businessName !== 'string' || settingsObj.businessName.length > 200)) {
      throw new SchemaValidationError('Business name must be a string with max 200 characters', 'businessName', settingsObj.businessName);
    }
    
    if (settingsObj.businessAddress !== undefined && (typeof settingsObj.businessAddress !== 'string' || settingsObj.businessAddress.length > 500)) {
      throw new SchemaValidationError('Business address must be a string with max 500 characters', 'businessAddress', settingsObj.businessAddress);
    }
    
    if (settingsObj.phone !== undefined && (typeof settingsObj.phone !== 'string' || settingsObj.phone.length > 50)) {
      throw new SchemaValidationError('Phone must be a string with max 50 characters', 'phone', settingsObj.phone);
    }
    
    if (settingsObj.logoUrl !== undefined && (typeof settingsObj.logoUrl !== 'string' || settingsObj.logoUrl.length > 500)) {
      throw new SchemaValidationError('Logo URL must be a string with max 500 characters', 'logoUrl', settingsObj.logoUrl);
    }
    
    if (settingsObj.invoiceNotes !== undefined && (typeof settingsObj.invoiceNotes !== 'string' || settingsObj.invoiceNotes.length > 1000)) {
      throw new SchemaValidationError('Invoice notes must be a string with max 1000 characters', 'invoiceNotes', settingsObj.invoiceNotes);
    }
    
    // Validate shipping settings
    if (settingsObj.defaultShippingRate !== undefined && (typeof settingsObj.defaultShippingRate !== 'number' || settingsObj.defaultShippingRate < 0 || !isFinite(settingsObj.defaultShippingRate))) {
      throw new SchemaValidationError('Default shipping rate must be a non-negative finite number', 'defaultShippingRate', settingsObj.defaultShippingRate);
    }
    
    if (settingsObj.freeShippingThreshold !== undefined && (typeof settingsObj.freeShippingThreshold !== 'number' || settingsObj.freeShippingThreshold < 0 || !isFinite(settingsObj.freeShippingThreshold))) {
      throw new SchemaValidationError('Free shipping threshold must be a non-negative finite number', 'freeShippingThreshold', settingsObj.freeShippingThreshold);
    }
    
    if (settingsObj.shippingLabel !== undefined && (typeof settingsObj.shippingLabel !== 'string' || settingsObj.shippingLabel.length > 100)) {
      throw new SchemaValidationError('Shipping label must be a string with max 100 characters', 'shippingLabel', settingsObj.shippingLabel);
    }
    
    // Validate return policy and footer fields
    if (settingsObj.returnPolicy !== undefined && (typeof settingsObj.returnPolicy !== 'string' || settingsObj.returnPolicy.length > 1000)) {
      throw new SchemaValidationError('Return policy must be a string with max 1000 characters', 'returnPolicy', settingsObj.returnPolicy);
    }
    
    if (settingsObj.footerText !== undefined && (typeof settingsObj.footerText !== 'string' || settingsObj.footerText.length > 1000)) {
      throw new SchemaValidationError('Footer text must be a string with max 1000 characters', 'footerText', settingsObj.footerText);
    }
    
    if (settingsObj.signatureText !== undefined && (typeof settingsObj.signatureText !== 'string' || settingsObj.signatureText.length > 200)) {
      throw new SchemaValidationError('Signature text must be a string with max 200 characters', 'signatureText', settingsObj.signatureText);
    }
    
    if (settingsObj.bankDetails !== undefined && (typeof settingsObj.bankDetails !== 'string' || settingsObj.bankDetails.length > 500)) {
      throw new SchemaValidationError('Bank details must be a string with max 500 characters', 'bankDetails', settingsObj.bankDetails);
    }
    
    if (settingsObj.upiId !== undefined && (typeof settingsObj.upiId !== 'string' || settingsObj.upiId.length > 100)) {
      throw new SchemaValidationError('UPI ID must be a string with max 100 characters', 'upiId', settingsObj.upiId);
    }
    
    return true;
  }

  // Validate complete DB object
  static validateDB(db: unknown): db is DB {
    if (!db || typeof db !== 'object') {
      throw new SchemaValidationError('Database must be an object', 'db', db);
    }
    
    const dbObj = db as Record<string, unknown>;
    
    // Validate partners array
    if (!Array.isArray(dbObj.partners)) {
      throw new SchemaValidationError('Partners must be an array', 'partners', dbObj.partners);
    }
    dbObj.partners.forEach((partner: unknown, index: number) => {
      try {
        this.validatePartner(partner);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid partner at index ${index}: ${errorMessage}`, `partners[${index}]`, partner);
      }
    });
    
    // Validate investTxns array
    if (!Array.isArray(dbObj.investTxns)) {
      throw new SchemaValidationError('Investment transactions must be an array', 'investTxns', dbObj.investTxns);
    }
    dbObj.investTxns.forEach((txn: unknown, index: number) => {
      try {
        this.validateInvestTxn(txn);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid investment transaction at index ${index}: ${errorMessage}`, `investTxns[${index}]`, txn);
      }
    });
    
    // Validate items array
    if (!Array.isArray(dbObj.items)) {
      throw new SchemaValidationError('Items must be an array', 'items', dbObj.items);
    }
    dbObj.items.forEach((item: unknown, index: number) => {
      try {
        this.validateItem(item);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid item at index ${index}: ${errorMessage}`, `items[${index}]`, item);
      }
    });
    
    // Validate sales array
    if (!Array.isArray(dbObj.sales)) {
      throw new SchemaValidationError('Sales must be an array', 'sales', dbObj.sales);
    }
    dbObj.sales.forEach((sale: unknown, index: number) => {
      try {
        this.validateSale(sale);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new SchemaValidationError(`Invalid sale at index ${index}: ${errorMessage}`, `sales[${index}]`, sale);
      }
    });
    
    // Validate settings
    try {
      this.validateSettings(dbObj.settings);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new SchemaValidationError(`Invalid settings: ${errorMessage}`, 'settings', dbObj.settings);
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
  static validate(db: unknown): db is DB {
    // Basic structure validation
    this.validateDB(db);
    
    // After validateDB passes, we can safely cast to DB
    const validDB = db as DB;
    
    // Referential integrity validation
    this.validateReferentialIntegrity(validDB);
    
    // Uniqueness validation
    this.validateUniqueness(validDB);
    
    return true;
  }
}