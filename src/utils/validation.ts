export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export class ValidationUtils {
  static validateEmail(email: string): ValidationResult {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      return { isValid: false, error: "Email is required" };
    }
    if (!emailRegex.test(email)) {
      return { isValid: false, error: "Please enter a valid email address" };
    }
    return { isValid: true };
  }

  static validatePassword(password: string): ValidationResult {
    if (!password) {
      return { isValid: false, error: "Password is required" };
    }
    if (password.length < 6) {
      return { isValid: false, error: "Password must be at least 6 characters long" };
    }
    return { isValid: true };
  }

  static validateRequired(value: string, fieldName: string): ValidationResult {
    if (!value || !value.trim()) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true };
  }

  static validateNumber(value: string, fieldName: string, min?: number, max?: number): ValidationResult {
    if (!value || !value.trim()) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    
    const num = Number(value);
    if (isNaN(num)) {
      return { isValid: false, error: `${fieldName} must be a valid number` };
    }
    
    if (min !== undefined && num < min) {
      return { isValid: false, error: `${fieldName} must be at least ${min}` };
    }
    
    if (max !== undefined && num > max) {
      return { isValid: false, error: `${fieldName} must not exceed ${max}` };
    }
    
    return { isValid: true };
  }

  static validatePositiveNumber(value: string, fieldName: string): ValidationResult {
    return this.validateNumber(value, fieldName, 0.01);
  }

  static validateInteger(value: string, fieldName: string, min?: number): ValidationResult {
    const result = this.validateNumber(value, fieldName, min);
    if (!result.isValid) return result;
    
    const num = Number(value);
    if (!Number.isInteger(num)) {
      return { isValid: false, error: `${fieldName} must be a whole number` };
    }
    
    return { isValid: true };
  }

  static validateSKU(sku: string, existingSKUs: string[]): ValidationResult {
    const requiredResult = this.validateRequired(sku, "SKU");
    if (!requiredResult.isValid) return requiredResult;
    
    if (existingSKUs.includes(sku.trim())) {
      return { isValid: false, error: "SKU already exists" };
    }
    
    return { isValid: true };
  }

  static validateInventoryQuantity(requestedQty: number, availableQty: number, itemName: string): ValidationResult {
    if (requestedQty <= 0) {
      return { isValid: false, error: "Quantity must be greater than 0" };
    }
    
    if (requestedQty > availableQty) {
      return { isValid: false, error: `Not enough stock for ${itemName}. Only ${availableQty} available.` };
    }
    
    return { isValid: true };
  }

  static validateDiscount(discount: number, lineTotal: number): ValidationResult {
    if (discount < 0) {
      return { isValid: false, error: "Discount cannot be negative" };
    }
    
    if (discount > lineTotal) {
      return { isValid: false, error: "Discount cannot exceed line total" };
    }
    
    return { isValid: true };
  }

  static validateDiscountValue(value: string, type: 'fixed' | 'percentage', lineTotal: number): ValidationResult {
    if (!value || !value.trim()) {
      return { isValid: true }; // Discount is optional
    }

    const num = Number(value);
    if (isNaN(num)) {
      return { isValid: false, error: "Discount must be a valid number" };
    }

    if (num < 0) {
      return { isValid: false, error: "Discount cannot be negative" };
    }

    if (type === 'percentage') {
      if (num > 100) {
        return { isValid: false, error: "Percentage discount cannot exceed 100%" };
      }
    } else if (type === 'fixed') {
      if (num > lineTotal) {
        return { isValid: false, error: "Fixed discount cannot exceed line total" };
      }
    }

    return { isValid: true };
  }

  static calculateDiscountAmount(discountValue: number, discountType: 'fixed' | 'percentage', lineTotal: number): number {
    if (!discountValue || discountValue <= 0) return 0;
    
    if (discountType === 'percentage') {
      return (lineTotal * discountValue) / 100;
    } else {
      return discountValue;
    }
  }
}

export class ErrorHandler {
  static showError(message: string): void {
    alert(message); // For now, using alert. Can be replaced with toast notifications
  }

  static showSuccess(message: string): void {
    alert(message); // For now, using alert. Can be replaced with toast notifications
  }

  static handleAsyncError(error: any, context: string): void {
    console.error(`Error in ${context}:`, error);
    const message = error?.message || `An error occurred in ${context}`;
    this.showError(message);
  }

  static confirm(message: string): boolean {
    return window.confirm(message);
  }
}