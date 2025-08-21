import { BusinessSettings } from '../types';

export class CurrencyFormatter {
  private settings: BusinessSettings;

  constructor(settings: BusinessSettings) {
    this.settings = settings;
  }

  /**
   * Format a number as currency based on business settings
   */
  format(amount: number): string {
    const {
      currencySymbol = '$',
      currencyPosition = 'before',
      decimalPlaces = 2,
      thousandsSeparator = ',',
      decimalSeparator = '.'
    } = this.settings;

    // Handle negative numbers
    const isNegative = amount < 0;
    const absoluteAmount = Math.abs(amount);

    // Format the number
    const formattedNumber = this.formatNumber(absoluteAmount, decimalPlaces, thousandsSeparator, decimalSeparator);

    // Add currency symbol
    let result = currencyPosition === 'before' 
      ? `${currencySymbol}${formattedNumber}`
      : `${formattedNumber}${currencySymbol}`;

    // Handle negative sign
    if (isNegative) {
      result = `-${result}`;
    }

    return result;
  }

  /**
   * Format a number without currency symbol
   */
  formatNumber(amount: number, decimalPlaces?: number, thousandsSeparator?: string, decimalSeparator?: string): string {
    const dp = decimalPlaces ?? this.settings.decimalPlaces ?? 2;
    const ts = thousandsSeparator ?? this.settings.thousandsSeparator ?? ',';
    const ds = decimalSeparator ?? this.settings.decimalSeparator ?? '.';

    // Round to specified decimal places
    const rounded = Math.round(amount * Math.pow(10, dp)) / Math.pow(10, dp);
    
    // Split into integer and decimal parts
    const parts = rounded.toFixed(dp).split('.');
    const integerPart = parts[0];
    const decimalPart = parts[1];

    // Add thousands separators
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ts);

    // Combine parts
    if (dp > 0 && decimalPart) {
      return `${formattedInteger}${ds}${decimalPart}`;
    } else {
      return formattedInteger;
    }
  }

  /**
   * Parse a formatted currency string back to a number
   */
  parse(formattedAmount: string): number {
    const {
      currencySymbol = '$',
      thousandsSeparator = ',',
      decimalSeparator = '.'
    } = this.settings;

    // Remove currency symbol and whitespace
    let cleaned = formattedAmount.replace(new RegExp(`\\${currencySymbol}`, 'g'), '').trim();
    
    // Handle negative sign
    const isNegative = cleaned.startsWith('-');
    if (isNegative) {
      cleaned = cleaned.substring(1);
    }

    // Replace thousands separators
    cleaned = cleaned.replace(new RegExp(`\\${thousandsSeparator}`, 'g'), '');
    
    // Replace decimal separator with standard dot
    if (decimalSeparator !== '.') {
      cleaned = cleaned.replace(new RegExp(`\\${decimalSeparator}`, 'g'), '.');
    }

    const result = parseFloat(cleaned) || 0;
    return isNegative ? -result : result;
  }

  /**
   * Calculate tax amount based on settings
   */
  calculateTax(amount: number): number {
    const taxRate = this.settings.taxRate || 0;
    return (amount * taxRate) / 100;
  }

  /**
   * Calculate total with tax
   */
  calculateTotalWithTax(amount: number): number {
    return amount + this.calculateTax(amount);
  }

  /**
   * Format tax information
   */
  formatTax(amount: number): { taxAmount: string; totalWithTax: string; taxLabel: string } {
    const taxAmount = this.calculateTax(amount);
    const totalWithTax = this.calculateTotalWithTax(amount);
    const taxLabel = this.settings.taxLabel || 'Tax';

    return {
      taxAmount: this.format(taxAmount),
      totalWithTax: this.format(totalWithTax),
      taxLabel
    };
  }

  /**
   * Get currency symbol
   */
  getCurrencySymbol(): string {
    return this.settings.currencySymbol || '$';
  }

  /**
   * Check if tax is enabled
   */
  isTaxEnabled(): boolean {
    return (this.settings.taxRate || 0) > 0;
  }
}

/**
 * Create a currency formatter instance
 */
export const createCurrencyFormatter = (settings: BusinessSettings): CurrencyFormatter => {
  return new CurrencyFormatter(settings);
};

/**
 * Default currency formatter with basic settings
 */
export const defaultCurrencyFormatter = new CurrencyFormatter({
  currency: 'USD',
  currencySymbol: '$',
  currencyPosition: 'before',
  decimalPlaces: 2,
  thousandsSeparator: ',',
  decimalSeparator: '.'
});