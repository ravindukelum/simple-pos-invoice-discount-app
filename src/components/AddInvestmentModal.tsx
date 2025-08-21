import React, { useState } from 'react';
import { Modal, InputField, SelectField, FormButtons } from './Modal';
import { ValidationUtils } from '../utils/validation';
import { InvestTxn, Partner, uid, today } from '../types';

interface AddInvestmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (txn: InvestTxn) => void;
  partners: Partner[];
}

const AddInvestmentModal: React.FC<AddInvestmentModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  partners
}) => {
  const [formData, setFormData] = useState({
    partnerId: '',
    amount: '',
    note: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    // Validate partner selection
    const partnerValidation = ValidationUtils.validateRequired(formData.partnerId, 'Partner');
    if (!partnerValidation.isValid) {
      newErrors.partnerId = partnerValidation.error!;
    }

    // Validate amount
    const amountValidation = ValidationUtils.validatePositiveNumber(formData.amount, 'Amount');
    if (!amountValidation.isValid) {
      newErrors.amount = amountValidation.error!;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const newTxn: InvestTxn = {
        id: uid('t'),
        date: today(),
        partnerId: formData.partnerId,
        amount: Number(formData.amount),
        note: formData.note.trim() || undefined
      };
      onAdd(newTxn);
      handleClose();
    } catch (error) {
      console.error('Error adding investment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({ partnerId: '', amount: '', note: '' });
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const partnerOptions = partners.map(p => ({ value: p.id, label: p.name }));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Investment">
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <SelectField
          label="Partner"
          value={formData.partnerId}
          onChange={(value) => updateFormData('partnerId', value)}
          options={partnerOptions}
          required
          error={errors.partnerId}
        />

        <InputField
          label="Amount"
          type="number"
          value={formData.amount}
          onChange={(value) => updateFormData('amount', value)}
          placeholder="0.00"
          min={0.01}
          step={0.01}
          required
          error={errors.amount}
        />

        <InputField
          label="Note"
          value={formData.note}
          onChange={(value) => updateFormData('note', value)}
          placeholder="Optional note"
          multiline
          rows={3}
          maxLength={200}
        />

        <FormButtons
          onCancel={handleClose}
          onSubmit={handleSubmit}
          submitLabel="Add Investment"
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
};

export default AddInvestmentModal;