import React, { useState } from 'react';
import { Modal, InputField, FormButtons } from './Modal';
import { ValidationUtils } from '../utils/validation';
import { Item, uid } from '../types';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: Item) => void;
  existingItems: Item[];
}

const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  existingItems
}) => {
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    buy: '',
    sell: '',
    qtyOnHand: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    // Validate SKU
    const skuValidation = ValidationUtils.validateSKU(
      formData.sku,
      existingItems.map(item => item.sku)
    );
    if (!skuValidation.isValid) {
      newErrors.sku = skuValidation.error!;
    }

    // Validate name
    const nameValidation = ValidationUtils.validateRequired(formData.name, 'Item name');
    if (!nameValidation.isValid) {
      newErrors.name = nameValidation.error!;
    }

    // Validate buy price
    const buyValidation = ValidationUtils.validatePositiveNumber(formData.buy, 'Buy price');
    if (!buyValidation.isValid) {
      newErrors.buy = buyValidation.error!;
    }

    // Validate sell price
    const sellValidation = ValidationUtils.validatePositiveNumber(formData.sell, 'Sell price');
    if (!sellValidation.isValid) {
      newErrors.sell = sellValidation.error!;
    } else {
      const buyPrice = Number(formData.buy);
      const sellPrice = Number(formData.sell);
      if (buyPrice > 0 && sellPrice <= buyPrice) {
        newErrors.sell = 'Sell price should be higher than buy price';
      }
    }

    // Validate quantity
    const qtyValidation = ValidationUtils.validateInteger(formData.qtyOnHand, 'Quantity', 0);
    if (!qtyValidation.isValid) {
      newErrors.qtyOnHand = qtyValidation.error!;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const newItem: Item = {
        id: uid('i'),
        sku: formData.sku.trim().toUpperCase(),
        name: formData.name.trim(),
        buy: Number(formData.buy),
        sell: Number(formData.sell),
        qtyOnHand: Number(formData.qtyOnHand)
      };
      onAdd(newItem);
      handleClose();
    } catch (error) {
      console.error('Error adding item:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      sku: '',
      name: '',
      buy: '',
      sell: '',
      qtyOnHand: ''
    });
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const margin = formData.buy && formData.sell ? 
    Number(formData.sell) - Number(formData.buy) : 0;
  const marginPct = formData.buy && formData.sell && Number(formData.buy) > 0 ? 
    ((Number(formData.sell) - Number(formData.buy)) / Number(formData.buy) * 100).toFixed(1) : '0';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Item">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <InputField
          label="SKU"
          value={formData.sku}
          onChange={(value) => updateFormData('sku', value)}
          placeholder="Enter SKU (e.g., PROD-001)"
          required
          error={errors.sku}
        />
        
        <InputField
          label="Item Name"
          value={formData.name}
          onChange={(value) => updateFormData('name', value)}
          placeholder="Enter item name"
          required
          error={errors.name}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <InputField
            label="Buy Price"
            type="number"
            value={formData.buy}
            onChange={(value) => updateFormData('buy', value)}
            placeholder="0.00"
            min={0.01}
            step={0.01}
            required
            error={errors.buy}
          />
          
          <InputField
            label="Sell Price"
            type="number"
            value={formData.sell}
            onChange={(value) => updateFormData('sell', value)}
            placeholder="0.00"
            min={0.01}
            step={0.01}
            required
            error={errors.sell}
          />
        </div>
        
        {formData.buy && formData.sell && (
          <div className="mb-4 p-3 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              Margin: <span className="font-medium">{margin.toFixed(2)} ({marginPct}%)</span>
            </p>
          </div>
        )}
        
        <InputField
          label="Initial Quantity"
          type="number"
          value={formData.qtyOnHand}
          onChange={(value) => updateFormData('qtyOnHand', value)}
          placeholder="0"
          min={0}
          step={1}
          required
          error={errors.qtyOnHand}
        />
        
        <FormButtons
          onCancel={handleClose}
          onSubmit={handleSubmit}
          submitLabel="Add Item"
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
};

export default AddItemModal;