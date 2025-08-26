import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Item } from '../types';
import { ValidationUtils } from '../utils/validation';

interface LineForm {
  sku: string;
  qty: string;
  unitPrice: string;
  discountType: 'percentage' | 'fixed';
  discountValue: string;
}

interface AddSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (sale: any) => Promise<{ invoiceNumber?: string } | void>;
  items: Item[];
  existingSales: any[];
}

const AddSaleModal: React.FC<AddSaleModalProps> = ({ isOpen, onClose, onAdd, items, existingSales }) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [isCustomerInfoCollapsed, setIsCustomerInfoCollapsed] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [lines, setLines] = useState<LineForm[]>([{
    sku: '',
    qty: '',
    unitPrice: '',
    discountType: 'percentage',
    discountValue: ''
  }]);

  // Extract unique customers from existing sales
  const uniqueCustomers = React.useMemo(() => {
    const customerMap = new Map();
    existingSales.forEach(sale => {
      if (sale.customerName && sale.customerName.trim()) {
        const key = sale.customerName.toLowerCase();
        if (!customerMap.has(key)) {
          customerMap.set(key, {
            name: sale.customerName,
            phone: sale.customerPhone || '',
            email: sale.customerEmail || '',
            address: sale.customerAddress || '',
            lastSaleDate: sale.date
          });
        } else {
          // Update with most recent sale data
          const existing = customerMap.get(key);
          if (sale.date > existing.lastSaleDate) {
            customerMap.set(key, {
              name: sale.customerName,
              phone: sale.customerPhone || existing.phone,
              email: sale.customerEmail || existing.email,
              address: sale.customerAddress || existing.address,
              lastSaleDate: sale.date
            });
          }
        }
      }
    });
    return Array.from(customerMap.values()).sort((a, b) => b.lastSaleDate.localeCompare(a.lastSaleDate));
  }, [existingSales]);
  const [discountAmount, setDiscountAmount] = useState('');
  const [shippingAmount, setShippingAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [lastInvoiceNumber, setLastInvoiceNumber] = useState<string | null>(null);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle shortcuts when modal is open
      if (!isOpen) return;

      // Ctrl+S: Save sale
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (!isSubmitting) {
          const form = document.querySelector('form');
          if (form) {
            form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
          }
        }
      }

      // Ctrl+P: Print invoice (placeholder for future implementation)
      if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        console.log('Print invoice shortcut pressed');
        // TODO: Implement print functionality
      }

      // Enter: Add new item line (when not in input field)
      if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey) {
        const target = e.target as HTMLElement;
        // Only add item if not in an input/select/textarea
        if (!['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
          e.preventDefault();
          addLine();
        }
      }

      // Escape: Close modal
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting]);

  // Handle customer search and suggestions
  const handleCustomerSearch = (value: string, field: 'name' | 'phone' | 'email') => {
    if (value.length < 2) {
      setCustomerSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const filtered = uniqueCustomers.filter(customer => {
      switch (field) {
        case 'name':
          return customer.name.toLowerCase().includes(value.toLowerCase());
        case 'phone':
          return customer.phone.includes(value);
        case 'email':
          return customer.email.toLowerCase().includes(value.toLowerCase());
        default:
          return false;
      }
    }).slice(0, 5); // Limit to 5 suggestions

    setCustomerSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
    setActiveSuggestionIndex(-1);
  };

  // Fill customer data from suggestion
  const fillCustomerData = (customer: any) => {
    setCustomerName(customer.name);
    setCustomerPhone(customer.phone);
    setCustomerEmail(customer.email);
    setCustomerAddress(customer.address);
    setShowSuggestions(false);
    setCustomerSuggestions([]);
  };

  // Handle keyboard navigation in suggestions
  const handleSuggestionKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || customerSuggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev < customerSuggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : customerSuggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (activeSuggestionIndex >= 0) {
          fillCustomerData(customerSuggestions[activeSuggestionIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        break;
    }
  };

  // Reset form to initial state
  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerAddress('');
    setIsCustomerInfoCollapsed(false);
    setCustomerSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
    setLines([{
      sku: '',
      qty: '',
      unitPrice: '',
      discountType: 'percentage',
      discountValue: ''
    }]);
    setDiscountAmount('');
    setShippingAmount('');
    setErrors({});
    setLastInvoiceNumber(null);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      handleCloseAndReset();
    }
  };

  const addLine = () => {
    setLines(prev => [...prev, {
      sku: '',
      qty: '',
      unitPrice: '',
      discountType: 'percentage',
      discountValue: ''
    }]);
  };

  const removeLine = (index: number) => {
    setLines(prev => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof LineForm, value: string) => {
    setLines(prev => prev.map((line, i) => {
      if (i === index) {
        const updatedLine = { ...line, [field]: value };
        
        // Auto-fill unit price when SKU is selected
         if (field === 'sku' && value) {
           const selectedItem = items.find(item => item.sku === value);
           if (selectedItem) {
             updatedLine.unitPrice = selectedItem.sell.toString();
           }
         }
        
        return updatedLine;
      }
      return line;
    }));
  };

  const calculateLineTotal = (line: LineForm) => {
    const qty = parseFloat(line.qty) || 0;
    const unitPrice = parseFloat(line.unitPrice) || 0;
    const discountValue = parseFloat(line.discountValue) || 0;
    
    const subtotal = qty * unitPrice;
    
    let discountAmount = 0;
    if (line.discountType === 'percentage') {
      discountAmount = (subtotal * discountValue) / 100;
    } else {
      discountAmount = discountValue;
    }
    
    return Math.max(0, subtotal - discountAmount);
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'Customer name is required';
    }

    // Validate email format if provided
    if (customerEmail && customerEmail.trim()) {
      const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
      if (!emailRegex.test(customerEmail.trim())) {
        newErrors.customerEmail = 'Please enter a valid email address';
      }
    }

    if (lines.length === 0) {
      newErrors['lines'] = 'At least one item is required';
    }

    lines.forEach((line, idx) => {
      if (!line.sku) {
        newErrors[`lines.${idx}.sku`] = 'Please select an item';
      } else {
        // Check stock availability
        const selectedItem = items.find(item => item.sku === line.sku);
        if (selectedItem) {
          const requestedQty = parseFloat(line.qty) || 0;
          if (selectedItem.qtyOnHand === 0) {
            newErrors[`lines.${idx}.sku`] = 'Item is out of stock';
          } else if (requestedQty > selectedItem.qtyOnHand) {
            newErrors[`lines.${idx}.qty`] = `Only ${selectedItem.qtyOnHand} units available in stock`;
          }
        }
      }
      if (!line.qty || parseFloat(line.qty) <= 0) {
        newErrors[`lines.${idx}.qty`] = 'Quantity must be greater than 0';
      }
      if (!line.unitPrice || parseFloat(line.unitPrice) <= 0) {
        newErrors[`lines.${idx}.unitPrice`] = 'Unit price must be greater than 0';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      const saleData = {
        customerName,
        customerPhone,
        customerEmail,
        customerAddress,
        lines: lines.map(line => ({
          sku: line.sku,
          qty: parseFloat(line.qty),
          unitPrice: parseFloat(line.unitPrice),
          discountType: line.discountType,
          discountValue: parseFloat(line.discountValue) || 0
        })),
        discountAmount: parseFloat(discountAmount) || 0,
        shippingAmount: parseFloat(shippingAmount) || 0
      };
      
      const result = await onAdd(saleData);
      
      // Extract invoice number from the result
      if (result && result.invoiceNumber) {
        setLastInvoiceNumber(result.invoiceNumber);
      } else {
        // Fallback if no invoice number is returned
        const invoiceNumber = `INV-${Date.now()}`;
        setLastInvoiceNumber(invoiceNumber);
      }
      
      // Auto-clear form for next sale
      resetForm();
      
    } catch (error) {
      console.error('Error submitting sale:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle adding another sale
  const handleAddAnother = () => {
    resetForm();
  };

  // Handle close and reset
  const handleCloseAndReset = () => {
    resetForm();
    onClose();
  };

  // Calculate totals
  const invoiceSubtotal = lines.reduce((sum, line) => {
    return sum + calculateLineTotal(line);
  }, 0);
  const invoiceDiscount = parseFloat(discountAmount) || 0;
  const invoiceShipping = parseFloat(shippingAmount) || 0;
  const invoiceTotal = Math.max(0, invoiceSubtotal - invoiceDiscount + invoiceShipping);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Sale (Multiple Items)" size="2xl">
      {/* Success Notification */}
      {lastInvoiceNumber && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">
                  Sale added successfully!
                </h3>
                <div className="mt-1 text-sm text-green-700">
                  Invoice #{lastInvoiceNumber} has been generated.
                </div>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={handleAddAnother}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                Add Another Sale
              </button>
              <button
                type="button"
                onClick={handleCloseAndReset}
                className="px-3 py-1 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Left Column - Customer Information & Items */}
          <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
            {/* Customer Information Card */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg shadow-sm">
              <div className="px-4 py-3 border-b border-gray-200 cursor-pointer" onClick={() => setIsCustomerInfoCollapsed(!isCustomerInfoCollapsed)}>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-gray-700">Customer Information</h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500">Optional</span>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isCustomerInfoCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
              {!isCustomerInfoCollapsed && (
                <div className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Customer Name <span className="text-red-500">*</span>
                        {uniqueCustomers.length > 0 && (
                          <span className="text-xs text-blue-500 ml-1">(Type to search existing customers)</span>
                        )}
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          handleCustomerSearch(e.target.value, 'name');
                        }}
                        onKeyDown={handleSuggestionKeyDown}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="John Doe"
                        autoComplete="off"
                      />
                      {showSuggestions && customerSuggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {customerSuggestions.map((customer, index) => (
                            <div
                              key={index}
                              className={`px-3 py-2 cursor-pointer hover:bg-blue-50 ${
                                index === activeSuggestionIndex ? 'bg-blue-100' : ''
                              }`}
                              onClick={() => fillCustomerData(customer)}
                            >
                              <div className="font-medium text-sm">{customer.name}</div>
                              <div className="text-xs text-gray-500">
                                {customer.phone && `📞 ${customer.phone}`}
                                {customer.phone && customer.email && ' • '}
                                {customer.email && `📧 ${customer.email}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {errors.customerName && (
                        <div className="text-red-600 text-sm mt-1">{errors.customerName}</div>
                      )}
                    </div>
                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number <span className="text-gray-400 text-xs">(optional)</span>
                        {uniqueCustomers.length > 0 && (
                          <span className="text-xs text-blue-500 ml-1">(Auto-suggest)</span>
                        )}
                      </label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          handleCustomerSearch(e.target.value, 'phone');
                        }}
                        onKeyDown={handleSuggestionKeyDown}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="+1 (555) 123-4567"
                        autoComplete="off"
                      />
                      {showSuggestions && customerSuggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {customerSuggestions.map((customer, index) => (
                            <div
                              key={index}
                              className={`px-3 py-2 cursor-pointer hover:bg-blue-50 ${
                                index === activeSuggestionIndex ? 'bg-blue-100' : ''
                              }`}
                              onClick={() => fillCustomerData(customer)}
                            >
                              <div className="font-medium text-sm">{customer.name}</div>
                              <div className="text-xs text-gray-500">
                                {customer.phone && `📞 ${customer.phone}`}
                                {customer.phone && customer.email && ' • '}
                                {customer.email && `📧 ${customer.email}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address <span className="text-gray-400 text-xs">(optional)</span>
                        {uniqueCustomers.length > 0 && (
                          <span className="text-xs text-blue-500 ml-1">(Auto-suggest)</span>
                        )}
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => {
                          setCustomerEmail(e.target.value);
                          handleCustomerSearch(e.target.value, 'email');
                        }}
                        onKeyDown={handleSuggestionKeyDown}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        className={`w-full px-3 py-2 border ${errors.customerEmail ? 'border-red-500' : 'border-gray-300'} rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm`}
                        placeholder="john@example.com"
                        autoComplete="off"
                      />
                      {errors.customerEmail && (
                        <div className="text-red-600 text-sm mt-1">{errors.customerEmail}</div>
                      )}
                      {showSuggestions && customerSuggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {customerSuggestions.map((customer, index) => (
                            <div
                              key={index}
                              className={`px-3 py-2 cursor-pointer hover:bg-blue-50 ${
                                index === activeSuggestionIndex ? 'bg-blue-100' : ''
                              }`}
                              onClick={() => fillCustomerData(customer)}
                            >
                              <div className="font-medium text-sm">{customer.name}</div>
                              <div className="text-xs text-gray-500">
                                {customer.phone && `📞 ${customer.phone}`}
                                {customer.phone && customer.email && ' • '}
                                {customer.email && `📧 ${customer.email}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Address <span className="text-gray-400 text-xs">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="123 Main St, City, State 12345"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Items Section */}
            <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
              <div className="px-4 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Items</h3>
                  <button
                    type="button"
                    onClick={addLine}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                    title="Add Item (Enter)"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Item
                    <span className="ml-2 text-xs text-blue-500 opacity-75">Enter</span>
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                {/* Table Header */}
                <div className="hidden sm:grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-700 uppercase tracking-wider">
                  <div className="col-span-4">Item</div>
                  <div className="col-span-1 text-center">Qty</div>
                  <div className="col-span-2 text-right">Unit Price</div>
                  <div className="col-span-1 text-center">Disc Type</div>
                  <div className="col-span-2 text-right">Discount</div>
                  <div className="col-span-2 text-right">Subtotal</div>
                </div>
                
                {/* Table Body */}
                <div className="divide-y divide-gray-100">
                  {lines.map((line, idx) => (
                    <div key={idx} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-25'} hover:bg-blue-25 transition-colors group`}>
                      {/* Desktop View */}
                      <div className="hidden sm:grid grid-cols-12 gap-2 px-4 py-3 items-center">
                        <div className="col-span-4">
                          <select
                            value={line.sku}
                            onChange={(e) => updateLine(idx, 'sku', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                          >
                            <option value="">Select item...</option>
                            {items.map(item => {
                              const isLowStock = item.qtyOnHand <= 5;
                              const isOutOfStock = item.qtyOnHand === 0;
                              return (
                                <option 
                                  key={item.sku} 
                                  value={item.sku}
                                  disabled={isOutOfStock}
                                  style={{
                                    color: isOutOfStock ? '#ef4444' : isLowStock ? '#f59e0b' : '#374151'
                                  }}
                                >
                                  {item.name} - Rs {item.sell} (Stock: {item.qtyOnHand})
                                  {isOutOfStock ? ' - OUT OF STOCK' : isLowStock ? ' - LOW STOCK' : ''}
                                </option>
                              );
                            })}
                          </select>
                          {line.sku && (() => {
                            const selectedItem = items.find(item => item.sku === line.sku);
                            if (selectedItem) {
                              const isLowStock = selectedItem.qtyOnHand <= 5;
                              const isOutOfStock = selectedItem.qtyOnHand === 0;
                              const requestedQty = parseInt(line.qty) || 0;
                              const insufficientStock = requestedQty > selectedItem.qtyOnHand;
                              
                              return (
                                <div className="mt-1 text-xs">
                                  <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                    isOutOfStock ? 'bg-red-100 text-red-800' :
                                    isLowStock ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-green-100 text-green-800'
                                  }`}>
                                    📦 Stock: {selectedItem.qtyOnHand}
                                    {isOutOfStock ? ' (Out of Stock)' : isLowStock ? ' (Low Stock)' : ''}
                                  </div>
                                  {insufficientStock && requestedQty > 0 && (
                                    <div className="text-red-600 mt-1">
                                      ⚠️ Insufficient stock! Available: {selectedItem.qtyOnHand}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {errors[`lines.${idx}.sku`] && (
                            <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.sku`]}</div>
                          )}
                        </div>
                        <div className="col-span-1">
                          <input
                            type="number"
                            value={line.qty}
                            onChange={(e) => updateLine(idx, 'qty', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-center"
                            placeholder="1"
                            min="1"
                            step="1"
                          />
                          {errors[`lines.${idx}.qty`] && (
                            <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.qty`]}</div>
                          )}
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            value={line.unitPrice}
                            onChange={(e) => updateLine(idx, 'unitPrice', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-right"
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                          />
                          {errors[`lines.${idx}.unitPrice`] && (
                            <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.unitPrice`]}</div>
                          )}
                        </div>
                        <div className="col-span-1">
                          <select
                            value={line.discountType}
                            onChange={(e) => updateLine(idx, 'discountType', e.target.value as 'percentage' | 'fixed')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-center"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">₹</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            value={line.discountValue}
                            onChange={(e) => updateLine(idx, 'discountValue', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-right"
                            placeholder={line.discountType === 'percentage' ? '0-100' : '0.00'}
                            min="0"
                            step="0.01"
                          />
                        </div>
                        <div className="col-span-2 flex items-center justify-between">
                          <div className="text-sm font-medium text-gray-900 text-right flex-1">
                            Rs {calculateLineTotal(line).toLocaleString()}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="ml-2 p-1 text-red-600 hover:bg-red-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                            disabled={lines.length === 1}
                            title="Remove item"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      
                      {/* Mobile View */}
                      <div className="sm:hidden px-4 py-3 space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Item</label>
                            <select
                              value={line.sku}
                              onChange={(e) => updateLine(idx, 'sku', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            >
                              <option value="">Select item...</option>
                              {items.map(item => {
                                const isLowStock = item.qtyOnHand <= 5;
                                const isOutOfStock = item.qtyOnHand === 0;
                                return (
                                  <option 
                                    key={item.sku} 
                                    value={item.sku}
                                    disabled={isOutOfStock}
                                    style={{
                                      color: isOutOfStock ? '#ef4444' : isLowStock ? '#f59e0b' : '#374151'
                                    }}
                                  >
                                    {item.name} - Rs {item.sell} (Stock: {item.qtyOnHand})
                                    {isOutOfStock ? ' - OUT OF STOCK' : isLowStock ? ' - LOW STOCK' : ''}
                                  </option>
                                );
                              })}
                            </select>
                            {line.sku && (() => {
                              const selectedItem = items.find(item => item.sku === line.sku);
                              if (selectedItem) {
                                const isLowStock = selectedItem.qtyOnHand <= 5;
                                const isOutOfStock = selectedItem.qtyOnHand === 0;
                                const requestedQty = parseInt(line.qty) || 0;
                                const insufficientStock = requestedQty > selectedItem.qtyOnHand;
                                
                                return (
                                  <div className="mt-1 text-xs">
                                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                      isOutOfStock ? 'bg-red-100 text-red-800' :
                                      isLowStock ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-green-100 text-green-800'
                                    }`}>
                                      📦 Stock: {selectedItem.qtyOnHand}
                                      {isOutOfStock ? ' (Out of Stock)' : isLowStock ? ' (Low Stock)' : ''}
                                    </div>
                                    {insufficientStock && requestedQty > 0 && (
                                      <div className="text-red-600 mt-1">
                                        ⚠️ Insufficient stock! Available: {selectedItem.qtyOnHand}
                                      </div>
                                    )}
                                  </div>
                                );
                              }
                              return null;
                            })()}
                            {errors[`lines.${idx}.sku`] && (
                              <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.sku`]}</div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="ml-2 p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            disabled={lines.length === 1}
                            title="Remove item"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                            <input
                              type="number"
                              value={line.qty}
                              onChange={(e) => updateLine(idx, 'qty', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-center"
                              placeholder="1"
                              min="1"
                              step="1"
                            />
                            {errors[`lines.${idx}.qty`] && (
                              <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.qty`]}</div>
                            )}
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Unit Price</label>
                            <input
                              type="number"
                              value={line.unitPrice}
                              onChange={(e) => updateLine(idx, 'unitPrice', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-right"
                              placeholder="0.00"
                              min="0"
                              step="0.01"
                            />
                            {errors[`lines.${idx}.unitPrice`] && (
                              <div className="text-red-600 text-xs mt-1">{errors[`lines.${idx}.unitPrice`]}</div>
                            )}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Discount</label>
                            <div className="flex gap-1">
                              <select
                                value={line.discountType}
                                onChange={(e) => updateLine(idx, 'discountType', e.target.value as 'percentage' | 'fixed')}
                                className="w-16 px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                              >
                                <option value="percentage">%</option>
                                <option value="fixed">₹</option>
                              </select>
                              <input
                                type="number"
                                value={line.discountValue}
                                onChange={(e) => updateLine(idx, 'discountValue', e.target.value)}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-right"
                                placeholder={line.discountType === 'percentage' ? '0-100' : '0.00'}
                                min="0"
                                step="0.01"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal</label>
                            <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-900 text-right">
                              Rs {calculateLineTotal(line).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                 }
                 </div>
                
                {errors['lines'] && (
                  <div className="text-red-600 text-sm mt-2 mx-4 mb-2 font-medium">{errors['lines']}</div>
                )}
              </div>
            </div>
          </div>
          
          {/* Right Column - Invoice Summary */}
          <div className="lg:col-span-1 space-y-4 order-1 lg:order-2">
            {/* Invoice Summary */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg p-4 shadow-sm sticky top-4">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">Invoice Summary</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium text-gray-900">Rs {invoiceSubtotal.toLocaleString()}</span>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount Amount <span className="text-gray-400 text-xs">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Enter amount or %"
                    min="0"
                    step="0.01"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shipping Amount <span className="text-gray-400 text-xs">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={shippingAmount}
                    onChange={(e) => setShippingAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>
                
                <div className="border-t-2 border-blue-200 pt-4 mt-4 bg-gradient-to-r from-blue-50 to-indigo-50 -mx-4 px-4 py-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-gray-800">Grand Total:</span>
                    <span className="text-3xl font-bold text-blue-700 bg-white px-4 py-2 rounded-lg border-2 border-blue-300 shadow-sm">Rs {invoiceTotal.toLocaleString()}</span>
                  </div>
                </div>
                
                {/* Action Buttons - Moved here */}
                <div className="pt-4 space-y-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-sm"
                    title="Add Sale (Ctrl+S)"
                  >
                    <div className="flex items-center justify-center">
                      <span>{isSubmitting ? 'Processing...' : 'Add Sale'}</span>
                      {!isSubmitting && (
                        <span className="ml-2 text-xs text-blue-200 opacity-75">Ctrl+S</span>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    className="w-full px-4 py-2 text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-medium text-sm"
                    onClick={() => console.log('Save as Draft')}
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    className="w-full px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-medium text-sm"
                    onClick={handleClose}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

      </form>
    </Modal>
  );
};

export default AddSaleModal;