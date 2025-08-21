import React, { useState } from 'react';
import { Modal, InputField, SelectField, FormButtons } from './Modal';
import { ValidationUtils } from '../utils/validation';
import { Item } from '../types';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdjust: (itemId: string, newQuantity: number, reason: string) => void;
  items: Item[];
}

const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  isOpen,
  onClose,
  onAdjust,
  items
}) => {
  const [formData, setFormData] = useState({
    itemId: '',
    adjustmentType: 'set' as 'set' | 'add' | 'subtract',
    quantity: '',
    reason: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedItem = items.find(item => item.id === formData.itemId);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.itemId) {
      newErrors.itemId = 'Please select an item';
    }

    const qtyValidation = ValidationUtils.validateInteger(formData.quantity, 'Quantity', 0);
    if (!qtyValidation.isValid) {
      newErrors.quantity = qtyValidation.error!;
    } else if (selectedItem) {
      const qty = Number(formData.quantity);
      if (formData.adjustmentType === 'subtract' && qty > selectedItem.qtyOnHand) {
        newErrors.quantity = `Cannot subtract more than current stock (${selectedItem.qtyOnHand})`;
      }
    }

    const reasonValidation = ValidationUtils.validateRequired(formData.reason, 'Reason');
    if (!reasonValidation.isValid) {
      newErrors.reason = reasonValidation.error!;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateNewQuantity = (): number => {
    if (!selectedItem) return 0;
    
    const qty = Number(formData.quantity);
    switch (formData.adjustmentType) {
      case 'set':
        return qty;
      case 'add':
        return selectedItem.qtyOnHand + qty;
      case 'subtract':
        return Math.max(0, selectedItem.qtyOnHand - qty);
      default:
        return selectedItem.qtyOnHand;
    }
  };

  const handleSubmit = async () => {
    if (!validateForm() || !selectedItem) return;

    setIsSubmitting(true);
    try {
      const newQuantity = calculateNewQuantity();
      onAdjust(selectedItem.id, newQuantity, formData.reason.trim());
      handleClose();
    } catch (error) {
      console.error('Error adjusting stock:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      itemId: '',
      adjustmentType: 'set',
      quantity: '',
      reason: ''
    });
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const itemOptions = items.map(item => ({
    value: item.id,
    label: `${item.sku} - ${item.name} (Current: ${item.qtyOnHand})`
  }));

  const adjustmentTypeOptions = [
    { value: 'set', label: 'Set to specific quantity' },
    { value: 'add', label: 'Add to current stock' },
    { value: 'subtract', label: 'Remove from current stock' }
  ];

  const newQuantity = selectedItem ? calculateNewQuantity() : 0;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Stock Adjustment">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <SelectField
          label="Item"
          value={formData.itemId}
          onChange={(value) => updateFormData('itemId', value)}
          options={itemOptions}
          required
          error={errors.itemId}
        />
        
        {selectedItem && (
          <div className="mb-4 p-3 bg-blue-50 rounded-md">
            <p className="text-sm text-blue-800">
              <strong>{selectedItem.name}</strong><br />
              Current Stock: {selectedItem.qtyOnHand} units
            </p>
          </div>
        )}
        
        <SelectField
          label="Adjustment Type"
          value={formData.adjustmentType}
          onChange={(value) => updateFormData('adjustmentType', value)}
          options={adjustmentTypeOptions}
          required
        />
        
        <InputField
          label="Quantity"
          type="number"
          value={formData.quantity}
          onChange={(value) => updateFormData('quantity', value)}
          placeholder="Enter quantity"
          min={0}
          step={1}
          required
          error={errors.quantity}
        />
        
        {selectedItem && formData.quantity && (
          <div className="mb-4 p-3 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              New Stock Level: <span className="font-medium">{newQuantity} units</span>
              <br />
              Change: <span className={`font-medium ${
                newQuantity > selectedItem.qtyOnHand ? 'text-green-600' : 
                newQuantity < selectedItem.qtyOnHand ? 'text-red-600' : 'text-gray-600'
              }`}>
                {newQuantity > selectedItem.qtyOnHand ? '+' : ''}
                {newQuantity - selectedItem.qtyOnHand}
              </span>
            </p>
          </div>
        )}
        
        <InputField
          label="Reason for Adjustment"
          value={formData.reason}
          onChange={(value) => updateFormData('reason', value)}
          placeholder="e.g., Damaged goods, Restock, Inventory count correction"
          required
          error={errors.reason}
        />
        
        <FormButtons
          onCancel={handleClose}
          onSubmit={handleSubmit}
          submitLabel="Adjust Stock"
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
};

export default StockAdjustmentModal;