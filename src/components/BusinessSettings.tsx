import React, { useState, useEffect } from 'react';
import { BusinessSettings as BusinessSettingsType } from '../types';
import { InputField, SelectField, FormButtons } from './Modal';
import { useErrorHandler } from '../hooks/useErrorHandler';

interface BusinessSettingsProps {
  settings: BusinessSettingsType;
  onUpdate: (settings: BusinessSettingsType) => void;
}

const BusinessSettings: React.FC<BusinessSettingsProps> = ({ settings, onUpdate }) => {
  const [formData, setFormData] = useState<BusinessSettingsType>(settings);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const { showSuccess, showError } = useErrorHandler();

  useEffect(() => {
    setFormData(settings);
    setHasChanges(false);
  }, [settings]);

  const updateFormData = (field: keyof BusinessSettingsType, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validate required fields
      if (!formData.currency) {
        showError('Currency is required');
        return;
      }

      if (formData.taxRate && (formData.taxRate < 0 || formData.taxRate > 100)) {
        showError('Tax rate must be between 0 and 100');
        return;
      }

      if (formData.decimalPlaces && (formData.decimalPlaces < 0 || formData.decimalPlaces > 4)) {
        showError('Decimal places must be between 0 and 4');
        return;
      }

      if (formData.lowStockThreshold && formData.lowStockThreshold < 0) {
        showError('Low stock threshold must be 0 or greater');
        return;
      }

      onUpdate(formData);
      setHasChanges(false);
      showSuccess('Business settings updated successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Failed to update business settings:', errorMessage);
      showError('Failed to update business settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(settings);
    setHasChanges(false);
  };

  const currencyOptions = [
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'GBP', label: 'GBP - British Pound' },
    { value: 'INR', label: 'INR - Indian Rupee' },
    { value: 'Rs', label: 'Rs - Rupees' },
    { value: 'CAD', label: 'CAD - Canadian Dollar' },
    { value: 'AUD', label: 'AUD - Australian Dollar' },
    { value: 'JPY', label: 'JPY - Japanese Yen' },
    { value: 'CNY', label: 'CNY - Chinese Yuan' },
  ];

  const currencyPositionOptions = [
    { value: 'before', label: 'Before amount ($100)' },
    { value: 'after', label: 'After amount (100$)' },
  ];

  const dateFormatOptions = [
    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (31/12/2023)' },
    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (12/31/2023)' },
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2023-12-31)' },
    { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY (31-12-2023)' },
  ];

  const timeFormatOptions = [
    { value: '12h', label: '12 Hour (2:30 PM)' },
    { value: '24h', label: '24 Hour (14:30)' },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Business Settings</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Business Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Business Information</h3>
          
          <InputField
            label="Business Name"
            value={formData.businessName || ''}
            onChange={(value) => updateFormData('businessName', value)}
            placeholder="Enter your business name"
          />
          
          <InputField
            label="Business Address"
            value={formData.businessAddress || ''}
            onChange={(value) => updateFormData('businessAddress', value)}
            placeholder="Enter your business address"
            multiline
            rows={3}
          />
          
          <InputField
            label="Phone Number"
            value={formData.phone || ''}
            onChange={(value) => updateFormData('phone', value)}
            placeholder="Enter phone number"
          />
          
          <InputField
            label="Email Address"
            type="email"
            value={formData.email || ''}
            onChange={(value) => updateFormData('email', value)}
            placeholder="Enter email address"
          />
          
          <InputField
            label="Website"
            type="url"
            value={formData.website || ''}
            onChange={(value) => updateFormData('website', value)}
            placeholder="https://www.example.com"
          />
          
          <InputField
            label="Logo URL"
            type="url"
            value={formData.logoUrl || ''}
            onChange={(value) => updateFormData('logoUrl', value)}
            placeholder="https://example.com/logo.png"
          />
        </div>

        {/* Tax & Financial Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Tax & Financial Settings</h3>
          
          <SelectField
            label="Currency"
            value={formData.currency}
            onChange={(value) => updateFormData('currency', value)}
            options={currencyOptions}
            required
          />
          
          <InputField
            label="Currency Symbol"
            value={formData.currencySymbol || ''}
            onChange={(value) => updateFormData('currencySymbol', value)}
            placeholder="$, €, £, ₹, etc."
          />
          
          <SelectField
            label="Currency Position"
            value={formData.currencyPosition || 'before'}
            onChange={(value) => updateFormData('currencyPosition', value as 'before' | 'after')}
            options={currencyPositionOptions}
          />
          
          <InputField
            label="Tax Rate (%)"
            type="number"
            value={formData.taxRate?.toString() || '0'}
            onChange={(value) => updateFormData('taxRate', parseFloat(value) || 0)}
            placeholder="0"
            min={0}
            max={100}
            step={0.01}
          />
          
          <InputField
            label="Tax Label"
            value={formData.taxLabel || ''}
            onChange={(value) => updateFormData('taxLabel', value)}
            placeholder="VAT, GST, Sales Tax, etc."
          />
          
          <InputField
            label="Tax Number"
            value={formData.taxNumber || ''}
            onChange={(value) => updateFormData('taxNumber', value)}
            placeholder="Enter tax registration number"
          />
        </div>

        {/* Display & Format Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Display & Format Settings</h3>
          
          <InputField
            label="Decimal Places"
            type="number"
            value={formData.decimalPlaces?.toString() || '2'}
            onChange={(value) => updateFormData('decimalPlaces', parseInt(value) || 2)}
            min={0}
            max={4}
          />
          
          <InputField
            label="Thousands Separator"
            value={formData.thousandsSeparator || ','}
            onChange={(value) => updateFormData('thousandsSeparator', value)}
            placeholder=", or . or space"
            maxLength={1}
          />
          
          <InputField
            label="Decimal Separator"
            value={formData.decimalSeparator || '.'}
            onChange={(value) => updateFormData('decimalSeparator', value)}
            placeholder=". or ,"
            maxLength={1}
          />
          
          <SelectField
            label="Date Format"
            value={formData.dateFormat || 'DD/MM/YYYY'}
            onChange={(value) => updateFormData('dateFormat', value)}
            options={dateFormatOptions}
          />
          
          <SelectField
            label="Time Format"
            value={formData.timeFormat || '12h'}
            onChange={(value) => updateFormData('timeFormat', value as '12h' | '24h')}
            options={timeFormatOptions}
          />
        </div>

        {/* Inventory & Invoice Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Inventory & Invoice Settings</h3>
          
          <InputField
            label="Low Stock Threshold"
            type="number"
            value={formData.lowStockThreshold?.toString() || '10'}
            onChange={(value) => updateFormData('lowStockThreshold', parseInt(value) || 10)}
            placeholder="10"
            min={0}
          />
          
          <InputField
            label="Default Payment Terms"
            value={formData.defaultPaymentTerms || ''}
            onChange={(value) => updateFormData('defaultPaymentTerms', value)}
            placeholder="Payment due within 30 days"
          />
          
          <InputField
            label="Invoice Notes"
            value={formData.invoiceNotes || ''}
            onChange={(value) => updateFormData('invoiceNotes', value)}
            placeholder="Thank you for your business!"
            multiline
            rows={3}
          />
          
          <InputField
            label="Footer Text"
            value={formData.footerText || ''}
            onChange={(value) => updateFormData('footerText', value)}
            placeholder="Additional footer information"
            multiline
            rows={2}
          />
        </div>

        {/* Shipping Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Shipping Settings</h3>
          
          <InputField
            label="Default Shipping Rate"
            type="number"
            value={formData.defaultShippingRate?.toString() || '0'}
            onChange={(value) => updateFormData('defaultShippingRate', parseFloat(value) || 0)}
            placeholder="0.00"
            min={0}
            step={0.01}
          />
          
          <InputField
            label="Free Shipping Threshold"
            type="number"
            value={formData.freeShippingThreshold?.toString() || '0'}
            onChange={(value) => updateFormData('freeShippingThreshold', parseFloat(value) || 0)}
            placeholder="0.00"
            min={0}
            step={0.01}
          />
          
          <InputField
            label="Shipping Label"
            value={formData.shippingLabel || ''}
            onChange={(value) => updateFormData('shippingLabel', value)}
            placeholder="Shipping & Handling"
          />
        </div>

        {/* Return Policy & Signature */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Return Policy & Signature</h3>
          
          <InputField
            label="Return Policy"
            value={formData.returnPolicy || ''}
            onChange={(value) => updateFormData('returnPolicy', value)}
            placeholder="Returns accepted within 30 days with receipt"
            multiline
            rows={3}
          />
          
          <InputField
            label="Signature Text"
            value={formData.signatureText || ''}
            onChange={(value) => updateFormData('signatureText', value)}
            placeholder="Authorized Signature"
          />
          
          <InputField
            label="Bank Details"
            value={formData.bankDetails || ''}
            onChange={(value) => updateFormData('bankDetails', value)}
            placeholder="Bank: ABC Bank, Account: 1234567890"
            multiline
            rows={2}
          />
          
          <InputField
            label="UPI ID"
            value={formData.upiId || ''}
            onChange={(value) => updateFormData('upiId', value)}
            placeholder="yourname@upi"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 pt-6 border-t">
        <FormButtons
          onCancel={handleReset}
          onSubmit={handleSubmit}
          submitLabel="Save Settings"
          cancelLabel="Reset Changes"
          isSubmitting={isSubmitting}
        />
      </div>

      {/* Preview Section */}
      {formData.currencySymbol && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Currency Format Preview:</h4>
          <p className="text-lg">
            {formData.currencyPosition === 'before' 
              ? `${formData.currencySymbol}1${formData.thousandsSeparator}234${formData.decimalSeparator}${Array(formData.decimalPlaces || 2).fill('0').join('')}`
              : `1${formData.thousandsSeparator}234${formData.decimalSeparator}${Array(formData.decimalPlaces || 2).fill('0').join('')}${formData.currencySymbol}`
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default BusinessSettings;